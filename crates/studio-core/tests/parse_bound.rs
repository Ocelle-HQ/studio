//! FR-007 (Studio #31, User Story 5 scenario 1, SC-003; research.md R6): parsing a served contract document is bounded
//! by the remaining start budget. A JSON-led document is never retried as YAML, a YAML-led document nested deeper than
//! 128 is refused by a linear pre-pass before `yaml_serde` sees it, and a parse that outlives the budget ends the start
//! attempt as budget spent, not as a contract mismatch.
//!
//! Every start goes through `spawn_supervisor_with_hooks` with the production hooks. The document is served by this
//! test from a listener whose descriptor the launched service (`never-ready`, which never binds) inherits, so the
//! production ownership check finds the listener in the launched process group and the served answer counts as the
//! service's own. Every case runs on a runtime the test builds and ends with `shutdown_background`, so a parse that
//! is still running when the case ends cannot hang the test. The case numbers are those of tasks.md T030, research.md
//! R11 and the quickstart `parse_bound` row.
#![cfg(unix)]

mod common;

use std::future::Future;
use std::io;
use std::net::TcpListener as StdListener;
use std::os::fd::AsRawFd as _;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use common::*;
use studio_core::contract::{digest_of, Actual, ContractPin, DOCUMENT_CAP};
use studio_core::status::{CoreStatus, DegradedReason, SupervisionState};
use studio_core::supervisor::{spawn_supervisor_with_hooks, SupervisorHooks};
use studio_core::supervisor::{
    PortPicker, StatusSink, SupervisorConfig, CAUSE_BUDGET, CAUSE_BUDGET_503,
};
use tokio::io::{AsyncReadExt as _, AsyncWriteExt as _};

/// SC-003: how far past the start budget an outcome may come.
const SLACK: Duration = Duration::from_millis(100);
/// The pre-pass refusal's detail.
const TOO_DEEP: &str = "nesting deeper than 128";
/// Review round 2, R2-01: alias expansion over the event cap (`DOCUMENT_CAP / 2 * 3`), or an alias to an open node.
const BUDGET: &str = "alias expansion over 6291456 events";
/// Review round 2, R2-01 (U15): alias expansion over the replayed scalar byte cap (`DOCUMENT_CAP`).
const BYTES: &str = "alias expansion over 4194304 bytes";
/// Review round 2, R2-01 (I23): an anchor that takes over a slot an alias already resolved to.
const REUSED: &str = "alias expansion through a reused anchor name";
/// Review round 2, R2-02 (U16): any `%TAG` directive.
const TAGS: &str = "%TAG directive";

fn lock<T>(m: &Mutex<T>) -> std::sync::MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|poisoned| poisoned.into_inner())
}

/// Runs `case` on a runtime of its own and ends that runtime with `shutdown_background`, also when the case panics,
/// so a leftover parse on the blocking pool is never waited for.
fn on_own_runtime<T>(case: impl Future<Output = T>) -> T {
    let runtime = tokio::runtime::Builder::new_multi_thread()
        .worker_threads(2)
        .enable_all()
        .build()
        .expect("a runtime");
    let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| runtime.block_on(case)));
    runtime.shutdown_background();
    match result {
        Ok(value) => value,
        Err(panic) => std::panic::resume_unwind(panic),
    }
}

/// Hands out one port, always: the port this test serves the document on.
struct FixedPort(u16);

impl PortPicker for FixedPort {
    fn pick(&self, _exclude: &[u16]) -> io::Result<u16> {
        Ok(self.0)
    }
}

/// A listener on `127.0.0.1:0` whose descriptor a launched child inherits (no close-on-exec), so the launched
/// process group holds the listening socket.
fn inheritable_listener() -> (StdListener, u16) {
    let listener = StdListener::bind(("127.0.0.1", 0)).expect("bind the document server");
    let port = listener.local_addr().expect("server address").port();
    let fd = listener.as_raw_fd();
    // SAFETY: plain fcntl calls on a descriptor this function owns.
    let cleared = unsafe {
        let flags = libc::fcntl(fd, libc::F_GETFD);
        flags >= 0 && libc::fcntl(fd, libc::F_SETFD, flags & !libc::FD_CLOEXEC) == 0
    };
    assert!(cleared, "clear FD_CLOEXEC: {}", io::Error::last_os_error());
    (listener, port)
}

/// Serves `document` as a `200` to every `GET` on `listener` until the returned task is aborted.
fn serve(listener: StdListener, document: Arc<Vec<u8>>) -> tokio::task::JoinHandle<()> {
    listener.set_nonblocking(true).expect("non-blocking");
    let listener = tokio::net::TcpListener::from_std(listener).expect("tokio listener");
    let reply = Arc::new(http_ok("application/yaml", &document));
    tokio::spawn(async move {
        let mut connections = tokio::task::JoinSet::new();
        loop {
            let Ok((mut stream, _)) = listener.accept().await else {
                return;
            };
            let reply = reply.clone();
            connections.spawn(async move {
                let mut head = Vec::new();
                let mut buf = [0u8; 1024];
                while !head.windows(4).any(|w| w == b"\r\n\r\n") {
                    match stream.read(&mut buf).await {
                        Ok(0) | Err(_) => return,
                        Ok(n) => head.extend_from_slice(&buf[..n]),
                    }
                }
                let _ = stream.write_all(&reply).await;
                let _ = stream.shutdown().await;
            });
            while connections.try_join_next().is_some() {}
        }
    })
}

#[derive(Default)]
struct RecordingSink(Mutex<Vec<(Instant, CoreStatus)>>);

impl StatusSink for RecordingSink {
    fn publish(&self, status: CoreStatus) {
        lock(&self.0).push((Instant::now(), status));
    }
}

/// How the first start attempt ended, and when (from the call that started the supervisor).
struct Outcome {
    status: CoreStatus,
    after: Duration,
    failures: Vec<String>,
}

/// Serves `document`, starts the supervisor with `budget` as the start budget and waits at most `budget` + 100 ms
/// for the first `Ready`, `Crashed` or `Stopped`. `None` when none came in time.
async fn first_start(document: Vec<u8>, budget: Duration) -> Option<Outcome> {
    let rig = CoreRig::new(&["never-ready"], None);
    let (listener, port) = inheritable_listener();
    let server = serve(listener, Arc::new(document));
    let defaults = rig.config(Arc::new(FixedDiscovery(fake_service())));
    let mut timings = defaults.timings;
    timings.start_timeout = budget;
    let config = SupervisorConfig {
        project_root: defaults.project_root,
        discovery: defaults.discovery,
        contract: ContractPin::embedded(),
        timings,
        policy: defaults.policy,
        ports: Arc::new(FixedPort(port)),
        clock: defaults.clock,
        sleeper: defaults.sleeper,
        env_passthrough: defaults.env_passthrough,
    };
    let sink = Arc::new(RecordingSink::default());
    let started = Instant::now();
    let handle = spawn_supervisor_with_hooks(
        config,
        SupervisorHooks::default(),
        sink.clone(),
        &tokio::runtime::Handle::current(),
    );
    let limit = started + budget + SLACK;
    let outcome = loop {
        let first = lock(&sink.0).iter().find_map(|(at, s)| {
            matches!(
                s.state,
                SupervisionState::Ready { .. }
                    | SupervisionState::Crashed
                    | SupervisionState::Stopped
            )
            .then(|| (*at, s.clone()))
        });
        if let Some((at, status)) = first {
            break Some(Outcome {
                status,
                after: at.saturating_duration_since(started),
                failures: lock(&handle.failure_log()).clone(),
            });
        }
        if Instant::now() >= limit {
            break None;
        }
        tokio::time::sleep(Duration::from_millis(2)).await;
    };
    // Bounded: the stop may wait for nothing longer than the grace period, but never for a running parse.
    let _ = tokio::time::timeout(HARNESS_DEADLINE, handle.stop()).await;
    server.abort();
    drop(handle);
    #[cfg(target_os = "linux")]
    kill_fakes_of(&rig.root);
    outcome
}

/// Fails unless the outcome came within `budget` + 100 ms.
fn timely(case: &str, outcome: Option<Outcome>, budget: Duration) -> Outcome {
    let outcome = outcome
        .unwrap_or_else(|| panic!("{case}: no outcome within the budget {budget:?} + 100 ms"));
    // The measured time, for the repeat evidence of research.md R11.
    eprintln!(
        "timing: {case}: outcome after {:?}, budget {budget:?}",
        outcome.after
    );
    assert!(
        outcome.after <= budget + SLACK,
        "{case}: the outcome came {:?} after the start (budget {budget:?} + 100 ms)",
        outcome.after
    );
    outcome
}

/// The `Actual` of a `Stopped` + `ContractMismatch` status.
fn mismatch_actual(case: &str, status: &CoreStatus) -> Actual {
    assert_eq!(
        status.state,
        SupervisionState::Stopped,
        "{case}: {status:?}"
    );
    match &status.degraded {
        DegradedReason::ContractMismatch(m) => m.actual.clone(),
        other => panic!("{case}: expected a contract mismatch, got {other:?}"),
    }
}

fn unparseable_detail(case: &str, status: &CoreStatus) -> String {
    match mismatch_actual(case, status) {
        Actual::Unparseable { detail } => detail,
        other => panic!("{case}: expected Actual::Unparseable, got {other:?}"),
    }
}

fn budget() -> Duration {
    test_timings().start_timeout
}

/// Case 1: 4 MiB of `[` is JSON-led, so it fails in `serde_json` and is not retried as YAML (SC-003).
#[test]
fn case_1_a_json_led_4_mib_document_fails_as_unparseable_within_the_budget() {
    let document = vec![b'['; DOCUMENT_CAP];
    let outcome = on_own_runtime(first_start(document, budget()));
    let outcome = timely("case 1", outcome, budget());
    let detail = unparseable_detail("case 1", &outcome.status);
    assert!(
        !detail.contains("YAML"),
        "case 1: a JSON-led document was tried as YAML: {detail}"
    );
    assert_no_panics();
}

/// Case 2: `x: ` and then 4 MiB of `[` is YAML-led flow nesting, refused by the nesting pre-pass.
#[test]
fn case_2_yaml_led_flow_nesting_is_refused_by_the_pre_pass_within_the_budget() {
    let mut document = b"x: ".to_vec();
    document.resize(DOCUMENT_CAP, b'[');
    let outcome = on_own_runtime(first_start(document, budget()));
    let outcome = timely("case 2", outcome, budget());
    let detail = unparseable_detail("case 2", &outcome.status);
    assert!(detail.contains(TOO_DEEP), "case 2: {detail}");
    assert_no_panics();
}

/// Review round 1, R1-01: `--- ` and then `[` up to `DOCUMENT_CAP` (before the fix admitted, and 13 to 117 s in
/// `yaml_serde`), and a byte-order mark and then `- ` up to `DOCUMENT_CAP`, are refused by the pre-pass within the
/// budget.
#[test]
fn nesting_after_a_document_marker_or_a_byte_order_mark_is_refused_within_the_budget() {
    let (marker, bom) = on_own_runtime(async {
        let mut marker = b"--- ".to_vec();
        marker.resize(DOCUMENT_CAP, b'[');
        let marker = first_start(marker, budget()).await;
        let mut bom = b"\xEF\xBB\xBF".to_vec();
        while bom.len() + 2 <= DOCUMENT_CAP {
            bom.extend_from_slice(b"- ");
        }
        let bom = first_start(bom, budget()).await;
        (marker, bom)
    });
    let marker = timely("`--- ` and 4 MiB of `[`", marker, budget());
    let detail = unparseable_detail("`--- ` and 4 MiB of `[`", &marker.status);
    assert_eq!(detail, TOO_DEEP, "`--- ` and 4 MiB of `[`");
    let bom = timely("a byte-order mark and 4 MiB of `- `", bom, budget());
    let detail = unparseable_detail("a byte-order mark and 4 MiB of `- `", &bom.status);
    assert_eq!(detail, TOO_DEEP, "a byte-order mark and 4 MiB of `- `");
    assert_no_panics();
}

/// `levels` compact block-sequence indicators on one line at column 0, then a scalar: `- - … - x`.
fn compact(levels: usize) -> Vec<u8> {
    let mut document = "- ".repeat(levels).into_bytes();
    document.push(b'x');
    document
}

/// Case 3: compact same-line block nesting. 129 levels on one line are refused by the pre-pass, 128 are not, and a
/// 4 MiB line of `- ` indicators is refused within the budget.
#[test]
fn case_3_compact_same_line_block_nesting_is_counted_by_the_pre_pass() {
    let (deep, admitted, huge) = on_own_runtime(async {
        let deep = first_start(compact(129), budget()).await;
        let admitted = first_start(compact(128), budget()).await;
        let mut huge = "- ".repeat(DOCUMENT_CAP / 2).into_bytes();
        huge.truncate(DOCUMENT_CAP);
        let huge = first_start(huge, budget()).await;
        (deep, admitted, huge)
    });

    let deep = timely("case 3, 129 levels", deep, budget());
    let detail = unparseable_detail("case 3, 129 levels", &deep.status);
    assert!(detail.contains(TOO_DEEP), "case 3, 129 levels: {detail}");

    // 128 compact levels pass the pre-pass and parse: the served document is simply not the pinned one.
    let admitted = timely("case 3, 128 levels", admitted, budget());
    match mismatch_actual("case 3, 128 levels", &admitted.status) {
        Actual::Digest(_) => {}
        other => panic!("case 3, 128 levels: expected a digest mismatch, got {other:?}"),
    }

    let huge = timely("case 3, 4 MiB of `- `", huge, budget());
    let detail = unparseable_detail("case 3, 4 MiB of `- `", &huge.status);
    assert!(detail.contains(TOO_DEEP), "case 3, 4 MiB of `- `: {detail}");
    assert_no_panics();
}

/// Case 4's start budget: fixed, so the margin below the parse does not rest on a timing taken in the same run.
const CASE_4_BUDGET: Duration = Duration::from_millis(150);
/// How many times longer than `CASE_4_BUDGET` the fastest of the measured parses must be.
const CASE_4_FACTOR: u32 = 5;
/// How many times case 4 parses its document before the start, to take the fastest.
const CASE_4_RUNS: usize = 3;

/// The pinned bundle in YAML form, `size` bytes at most, slow to parse by construction. Before it come lines
/// `openapi: [[…]]` (127 `[`, then as many `]`): flow nesting at the pre-pass limit, which is what makes `yaml_serde`
/// slow (research.md R6), under a key the bundle has. Each line is a duplicate of the bundle's own `openapi` key,
/// and the last value of a duplicated key wins, so the digest is the pin's.
fn slow_matching_yaml_bundle(size: usize) -> Vec<u8> {
    let pinned = std::fs::read(fixtures_dir().join("mission-status.openapi.json"))
        .expect("read the pinned bundle");
    let value: serde_json::Value = serde_json::from_slice(&pinned).expect("the bundle is JSON");
    let bundle = yaml_serde::to_string(&value).expect("the bundle serialises as YAML");
    let line = format!("openapi: {}{}\n", "[".repeat(127), "]".repeat(127));
    let mut document = Vec::with_capacity(size);
    while document.len() + line.len() + bundle.len() <= size {
        document.extend_from_slice(line.as_bytes());
    }
    document.extend_from_slice(bundle.as_bytes());
    document
}

/// Case 4: a matching document that is not JSON-led and whose parse outlives the budget ends the first start attempt
/// as budget spent, not as a contract mismatch and not ready late. The budget is fixed and the document is slow by
/// construction: the fastest of several parses, measured first, must take `CASE_4_FACTOR` times the budget, so a
/// contended measurement can only widen the margin. The document is half of `DOCUMENT_CAP` in the unoptimised
/// test profile and the whole of it in an optimised build, where `yaml_serde` is several times faster.
#[test]
fn case_4_a_matching_parse_that_outlives_the_budget_spends_the_budget() {
    let size = if cfg!(debug_assertions) {
        DOCUMENT_CAP / 2
    } else {
        DOCUMENT_CAP
    };
    let document = slow_matching_yaml_bundle(size);
    assert!(
        !matches!(document.first(), Some(b'{' | b'[')),
        "positive control: the document is not JSON-led"
    );
    let pinned = ContractPin::embedded()
        .digest()
        .expect("the pin is readable");
    let budget = CASE_4_BUDGET;
    let mut fastest = Duration::MAX;
    for _ in 0..CASE_4_RUNS {
        let began = Instant::now();
        let parsed = digest_of(&document);
        fastest = fastest.min(began.elapsed());
        assert_eq!(
            parsed.as_ref().ok(),
            Some(&pinned),
            "positive control: the slow YAML bundle matches the pin ({parsed:?})"
        );
    }
    eprintln!(
        "timing: case 4: fastest parse of {CASE_4_RUNS} {fastest:?} ({} bytes), budget {budget:?}",
        document.len()
    );
    assert!(
        fastest >= budget * CASE_4_FACTOR,
        "positive control: the fastest parse ({fastest:?}) must take {CASE_4_FACTOR} times the budget {budget:?}"
    );

    let outcome = on_own_runtime(first_start(document, budget));
    let outcome = timely("case 4", outcome, budget);
    assert_eq!(
        outcome.status.state,
        SupervisionState::Crashed,
        "case 4: expected the attempt to end as budget spent (fastest parse {fastest:?}, budget {budget:?}), got {:?}",
        outcome.status
    );
    assert_eq!(
        outcome.failures.first().map(String::as_str),
        Some(CAUSE_BUDGET),
        "case 4: fastest parse {fastest:?}, budget {budget:?}"
    );
    assert!(!outcome.failures.iter().any(|f| f == CAUSE_BUDGET_503));
    assert_no_panics();
}

/// Regression (T035, PLAN-RUST-HOST-1-003): a UTF-8 byte-order mark before the pinned bundle (JSON) still matches.
/// The JSON-only path strips the mark, which `serde_json` refuses; before the shape rule the YAML retry matched it.
#[test]
fn a_byte_order_mark_before_the_pinned_bundle_still_matches() {
    let pinned = std::fs::read(fixtures_dir().join("mission-status.openapi.json"))
        .expect("read the pinned bundle");
    let mut marked = b"\xEF\xBB\xBF".to_vec();
    marked.extend_from_slice(&pinned);
    assert!(
        serde_json::from_slice::<serde_json::Value>(&marked).is_err(),
        "positive control: serde_json refuses a byte-order mark"
    );
    let expected = ContractPin::embedded()
        .digest()
        .expect("the pin is readable");
    assert_eq!(digest_of(&marked), Ok(expected));
    // So does whitespace between the mark and the JSON. No tab: the base's YAML retry refuses a tab there, and this
    // case must match on the base as well.
    let mut spaced = b"\xEF\xBB\xBF \r\n".to_vec();
    spaced.extend_from_slice(&pinned);
    assert_eq!(digest_of(&spaced), Ok(expected));
}

/// `n` copies of `unit`.
fn times(unit: &str, n: usize) -> String {
    unit.repeat(n)
}

/// Review round 1, R1-01: nesting that follows a document marker (`---` or `...` at column 0 and a blank), with or
/// without directives, tags or anchors before it, and block nesting after a UTF-8 byte-order mark, is counted as it
/// is at the start of a line. So are the other shapes the re-check of the pre-pass found counted too low on one line:
/// implicit single-pair mappings in a flow sequence (`[a: b]`, `["a":b]`, `[? a]`), the block indicators before a flow
/// collection that continues on the next line, and a column-0 block sequence under a column-0 key. Each document is
/// refused by the pre-pass itself ("nesting deeper than 128"), not by `yaml_serde`'s own depth limit, so the same
/// shapes repeated to 4 MiB never reach `yaml_serde`.
///
/// Review round 2 (analysis U18): depth is real collection depth, counted on libyaml's events. Five documents are ones
/// libyaml stops on with an error before the 129th collection, so they keep `yaml_serde`'s own detail: each must be
/// refused, with a detail other than the depth refusal.
#[test]
fn nesting_after_a_document_marker_or_a_byte_order_mark_is_refused_by_the_pre_pass() {
    let flow = times("[", 129);
    let compact = format!("{}x", times("- ", 129));
    let bom = "\u{FEFF}";
    let libyaml_errors: Vec<(&str, String)> = vec![
        ("`--- - - …`", format!("--- {compact}")),
        ("`... [`", format!("a: 1\n... {flow}")),
        (
            "`--- [` after an unclosed quoted scalar",
            format!("'text\n--- {flow}"),
        ),
        (
            "`--- [` after an unclosed flow collection",
            format!("a: [\n--- {flow}"),
        ),
        (
            "a byte-order mark on a later line, then `- - …`",
            format!("a: 1\n{bom}{compact}"),
        ),
    ];
    let cases: Vec<(&str, String)> = vec![
        ("`--- [`", format!("--- {flow}")),
        ("`---`, a tab, then `[`", format!("---\t{flow}")),
        ("`--- {`", format!("--- {}", times("{", 129))),
        ("`--- !!seq [`", format!("--- !!seq {flow}")),
        ("`--- &a [`", format!("--- &a {flow}")),
        ("`%YAML 1.2` then `--- [`", format!("%YAML 1.2\n--- {flow}")),
        ("a second document `--- [`", format!("a: 1\n--- {flow}")),
        ("a byte-order mark, then `- - …`", format!("{bom}{compact}")),
        (
            "a byte-order mark, then `- [`",
            format!("{bom}- {}", times("[", 128)),
        ),
        (
            "implicit pairs in a flow sequence `[a: [a: …`",
            format!("x: {}", times("[a: ", 64)),
        ),
        (
            "JSON-like pairs in a flow sequence `[\"a\":[…`",
            format!("x: {}", times("[\"a\":", 64)),
        ),
        (
            "explicit keys in a flow sequence `[? [? …`",
            format!("x: {}", times("[? ", 64)),
        ),
        (
            "a flow collection opened after `- ` and continued on the next line",
            format!("- {}\n{}", times("[", 64), times("[", 64)),
        ),
        (
            "a column-0 block sequence under a column-0 key",
            format!("a:\n{}x", times("- ", 128)),
        ),
    ];
    for (case, document) in &libyaml_errors {
        assert!(document.len() < 300, "{case}: {} bytes", document.len());
    }
    let wrong: Vec<String> = cases
        .into_iter()
        .filter_map(|(case, document)| match digest_of(document.as_bytes()) {
            Err(error) if error.detail == TOO_DEEP => None,
            Err(error) => Some(format!("{case}: {}", error.detail)),
            Ok(digest) => Some(format!("{case}: admitted and parsed ({digest:?})")),
        })
        .collect();
    assert!(
        wrong.is_empty(),
        "not refused by the pre-pass:\n{}",
        wrong.join("\n")
    );
    let wrong: Vec<String> = libyaml_errors
        .into_iter()
        .filter_map(|(case, document)| match digest_of(document.as_bytes()) {
            Err(error) if error.detail != TOO_DEEP => None,
            Err(error) => Some(format!("{case}: {}", error.detail)),
            Ok(digest) => Some(format!("{case}: admitted and parsed ({digest:?})")),
        })
        .collect();
    assert!(
        wrong.is_empty(),
        "libyaml stops on these before the 129th collection, so they keep yaml_serde's own detail:\n{}",
        wrong.join("\n")
    );
}

/// Review round 1, R1-01, the admitted side: 128 levels after a document marker are not refused by the pre-pass, nor
/// are 127 compact levels after a byte-order mark (YAML skips the mark as one column, so the line counts as indented;
/// research.md R6: an indented line adds one to the count) or under a column-0 key. `---` after a byte-order mark is
/// not a document marker: YAML reads the line as a plain scalar, so the `[` in it open nothing.
#[test]
fn nesting_of_128_after_a_document_marker_or_a_byte_order_mark_is_admitted() {
    let cases: Vec<(&str, String)> = vec![
        (
            "`--- ` and 128 `[`",
            format!("--- {}{}", times("[", 128), times("]", 128)),
        ),
        (
            "a byte-order mark and 127 `- `",
            format!("\u{FEFF}{}x", times("- ", 127)),
        ),
        (
            "`a:` and then 127 `- ` at column 0",
            format!("a:\n{}x", times("- ", 127)),
        ),
        (
            "a byte-order mark, then `--- ` and 129 `[` (a plain scalar)",
            format!("\u{FEFF}--- {}", times("[", 129)),
        ),
    ];
    for (case, document) in cases {
        if let Err(error) = digest_of(document.as_bytes()) {
            assert_ne!(error.detail, TOO_DEEP, "{case}: refused by the pre-pass");
        }
    }
}

// Review round 2 (R2-01, R2-02; tasks.md T030-R2): alias expansion, `%TAG` directives and real collection depth.
// Every document below is small, and none holds a large anchor with several aliases to it: on a build without the
// budget, `yaml_serde` stops each of them by its own repetition or recursion limit within milliseconds.

/// The refusal detail of `digest_of(document)`, or `None` when it parses.
fn detail_of(document: &[u8]) -> Option<String> {
    digest_of(document).err().map(|error| error.detail)
}

/// Fails unless `document` is under 1 kB.
fn small(case: &str, document: &str) {
    assert!(
        document.len() < 1024,
        "{case}: {} bytes, not under 1 kB",
        document.len()
    );
}

/// Fails unless `document` (under 1 kB) is refused with exactly `detail`.
fn refused(case: &str, document: &str, detail: &str) {
    small(case, document);
    assert_eq!(
        detail_of(document.as_bytes()).as_deref(),
        Some(detail),
        "{case}"
    );
}

/// Fails if `document` (under 1 kB) is refused with any of `details`; `Ok` or another refusal passes.
fn not_refused_by(case: &str, document: &str, details: &[&str]) {
    small(case, document);
    if let Some(detail) = detail_of(document.as_bytes()) {
        assert!(
            !details.contains(&detail.as_str()),
            "{case}: refused with {detail:?}"
        );
    }
}

/// Fails unless `document` parses with the digest of `equivalent`.
fn same_digest(case: &str, document: &str, equivalent: &str) {
    small(case, document);
    let expected = digest_of(equivalent.as_bytes())
        .unwrap_or_else(|error| panic!("{case}: the equivalent does not parse: {error}"));
    assert_eq!(digest_of(document.as_bytes()), Ok(expected), "{case}");
}

/// `n` comma-separated aliases to `name`.
fn aliases(name: &str, n: usize) -> String {
    vec![format!("*{name}"); n].join(", ")
}

/// Seven lines: `l0: &a0 x`, then `l<k>: &a<k> [*a<k-1>, …]` with 8 aliases each, k = 1 to 6. `a6` is 636,634 events
/// and 262,144 bytes; the lines total 727,512 events and 299,592 bytes.
fn head() -> String {
    let mut text = String::from("l0: &a0 x\n");
    for k in 1..=6 {
        text.push_str(&format!(
            "l{k}: &a{k} [{}]\n",
            aliases(&format!("a{}", k - 1), 8)
        ));
    }
    text
}

/// `head()` and `l7: &f [*a6 ×6]`: `f` is 3,819,812 events and 1,572,864 bytes; the definitions total 4,547,316 events
/// (72 % of the event cap), so one alias to `f` takes the events over their cap.
fn defs() -> String {
    format!("{}l7: &f [{}]\n", head(), aliases("a6", 6))
}

/// A billion laughs, seven levels of 10 aliases over the 3-byte `lol`: the bytes cross their cap first, at the first
/// alias of `l7` (4,925,842 events, 6,333,330 bytes).
fn laughs() -> String {
    let names = ["a", "b", "c", "d", "e", "g", "h", "i"];
    let mut text = String::from("l0: &a lol\n");
    for k in 1..=7 {
        text.push_str(&format!(
            "l{k}: &{} [{}]\n",
            names[k],
            aliases(names[k - 1], 10)
        ));
    }
    text
}

/// 64 × `x`.
fn long_x() -> String {
    "x".repeat(64)
}

/// Six lines: `l0: &b0 <v>`, then `l<k>: &b<k> [*b<k-1>, …]` with 8 aliases each, k = 1 to 5. With `v` = 64 × `x`,
/// `b4` is 262,144 bytes, `b5` 2,097,152 and the lines total 2,396,672 bytes.
fn long_head(v: &str) -> String {
    let mut text = format!("l0: &b0 {v}\n");
    for k in 1..=5 {
        text.push_str(&format!(
            "l{k}: &b{k} [{}]\n",
            aliases(&format!("b{}", k - 1), 8)
        ));
    }
    text
}

fn tag() -> &'static str {
    "%TAG !e! tag:example.com,2026:\n"
}

fn deep() -> String {
    format!("z: {}\n", times("[", 129))
}

/// R2-01 (option (b) refined and weighted): alias expansion is counted on libyaml's events, in replayed node events
/// and replayed scalar bytes, and refused over either cap, or at an alias to an open node, before `yaml_serde` builds
/// anything. A bundle that shares objects through aliases is admitted.
#[test]
fn alias_expansion_over_the_budget_is_refused_by_the_pre_pass() {
    refused("laughs()", &laughs(), BYTES);

    let budget_cases: Vec<(String, String)> = vec![
        ("a self-reference".into(), "a: &a [1, *a]\n".into()),
        (
            "the root after a marker".into(),
            "--- &r\nl0: x\nz: *r\n".into(),
        ),
        (
            "the root anchored without `---`".into(),
            "&r\nl0: x\nz: *r\n".into(),
        ),
        (
            "an anchor alone before an implicit key".into(),
            "&k\na: *k\n".into(),
        ),
        (
            "a reused name whose id the open `c` takes (P8b)".into(),
            "a: &a 1\nb: &a 2\nc: &c\n  k: [1]\n  z: *a\n".into(),
        ),
        (
            "a reused name meeting its open slot (I25)".into(),
            "x: &a 1\ny: &a [*a, &g 5]\n".into(),
        ),
        ("`p: *f`".into(), format!("{}p: *f\n", defs())),
        ("a merge key".into(), format!("{}p:\n  <<: *f\n", defs())),
        ("a block entry".into(), format!("{}p:\n  - *f\n", defs())),
        (
            "a compact nested entry".into(),
            format!("{}p:\n- - *f\n", defs()),
        ),
        ("an explicit key".into(), format!("{}? *f\n: 2\n", defs())),
        (
            "an implicit block key".into(),
            format!("{}*f : 1\n", defs()),
        ),
        ("a flow sequence".into(), format!("{}p: [1, *f]\n", defs())),
        (
            "a flow continuation".into(),
            format!("{}p: [1,\n  *f]\n", defs()),
        ),
        ("a flow mapping".into(), format!("{}p: {{k: *f}}\n", defs())),
        (
            "(a) a multi-line block mapping anchor".into(),
            format!(
                "{}l7: &f\n{}p: *f\n",
                head(),
                (1..=6)
                    .map(|i| format!("  k{i}: *a6\n"))
                    .collect::<String>()
            ),
        ),
        (
            "(b) a sequence at its key's column".into(),
            format!("{}l7: &f\n{}p: *f\n", head(), times("- *a6\n", 6)),
        ),
        (
            "(c) after an explicit key".into(),
            format!("{}? &f\n{}: v\np: *f\n", head(), times("- *a6\n", 6)),
        ),
        (
            "(c) after a line-leading `:`".into(),
            format!("{}? k\n: &f\n{}p: *f\n", head(), times("- *a6\n", 6)),
        ),
        (
            "(d) a column-0 flow continuation".into(),
            format!(
                "{}l7: &f\n  k: [*a6,\n*a6, *a6, *a6, *a6, *a6]\np: *f\n",
                head()
            ),
        ),
        (
            "(d) a column-0 quoted continuation".into(),
            format!(
                "{}l7: &f\n  q: \"abc\nzzz\"\n  k: [{}]\np: *f\n",
                head(),
                aliases("a6", 6)
            ),
        ),
        (
            "(e) the anchor alone on its line".into(),
            format!(
                "{}l7:\n  &f\n{}p: *f\n",
                head(),
                (1..=6)
                    .map(|i| format!("  k{i}: *a6\n"))
                    .collect::<String>()
            ),
        ),
        (
            "(e) `!!map &f` alone on its line".into(),
            format!(
                "{}l7:\n  !!map &f\n{}p: *f\n",
                head(),
                (1..=6)
                    .map(|i| format!("  k{i}: *a6\n"))
                    .collect::<String>()
            ),
        ),
        (
            "(e) the anchor alone under a sequence entry".into(),
            format!(
                "{}l7:\n-\n  &f\n{}p: *f\n",
                head(),
                (1..=6)
                    .map(|i| format!("  k{i}: *a6\n"))
                    .collect::<String>()
            ),
        ),
        (
            "(f) a tab before the anchor and the alias".into(),
            format!("{}l7:\t&f [{}]\np:\t*f\n", head(), aliases("a6", 6)),
        ),
        (
            "(f) a tab after the anchor".into(),
            format!("{}l7: &f\t[{}]\np: {{q:\t*f}}\n", head(), aliases("a6", 6)),
        ),
        (
            "a reused name taken over by a later anchor (P8)".into(),
            format!(
                "{}r1: &a0 1\nr2: &g [{}]\np: *a0\n",
                head(),
                aliases("a6", 5)
            ),
        ),
        (
            "an unknown alias after the over-budget one (I21)".into(),
            format!("{}p: *f\nq: *undefined\n", defs()),
        ),
    ];
    for (case, document) in &budget_cases {
        refused(case, document, BUDGET);
    }

    let all = [BUDGET, BYTES, REUSED, TOO_DEEP];
    let guards: Vec<(String, String)> = vec![
        ("defs() alone".into(), defs()),
        (
            "a double-quoted `*f`".into(),
            format!("{}p: \"*f\"\n", defs()),
        ),
        (
            "a single-quoted `*f`".into(),
            format!("{}p: '*f'\n", defs()),
        ),
        ("`x*f`".into(), format!("{}p: x*f\n", defs())),
        ("`x *f`".into(), format!("{}p: x *f\n", defs())),
        ("a comment".into(), format!("{}p: 1 # *f\n", defs())),
        ("a block scalar".into(), format!("{}p: |\n  *f\n", defs())),
        (
            "a plain-scalar continuation".into(),
            format!("{}p: foo\n  *f\n", defs()),
        ),
        (
            "an unknown alias".into(),
            format!("{}p: *undefined\n", defs()),
        ),
        (
            "an unknown alias before `*f` (I21)".into(),
            format!("{}q: *undefined\np: *f\n", defs()),
        ),
        (
            "an alias in a second document".into(),
            format!("{}--- *f\n", defs()),
        ),
        (
            "a reused name resolved to the scalar (727,513)".into(),
            format!("{}r1: &a0 1\np: *a0\n", head()),
        ),
        (
            "a reused name taken over, no alias after it (3,910,682)".into(),
            format!("{}r1: &a0 1\nr2: &g [{}]\n", head(), aliases("a6", 5)),
        ),
    ];
    for (case, document) in &guards {
        not_refused_by(case, document, &all);
    }
    same_digest(
        "an anchor on a key scalar, already closed",
        "&k a: *k\n",
        "a: a\n",
    );

    let shared = concat!(
        "problem: &p {type: object, properties: {title: {type: string}}}\n",
        "actor: &id001\n",
        "  kind: human\n",
        "  handle: someone\n",
        "history:\n",
        "- actor: *id001\n",
        "- actor: *id001\n",
        "base: &b {k: 1}\n",
        "m:\n",
        "  <<: *b\n",
        "  n: 2\n",
        "paths:\n",
        "  a: {responses: {'400': *p, '500': *p}}\n",
        "  b:\n",
        "  - *p\n",
    );
    let expanded = concat!(
        "problem: {type: object, properties: {title: {type: string}}}\n",
        "actor:\n",
        "  kind: human\n",
        "  handle: someone\n",
        "history:\n",
        "- actor: {kind: human, handle: someone}\n",
        "- actor: {kind: human, handle: someone}\n",
        "base: {k: 1}\n",
        "m:\n",
        "  <<: {k: 1}\n",
        "  n: 2\n",
        "paths:\n",
        "  a: {responses: {'400': {type: object, properties: {title: {type: string}}}, ",
        "'500': {type: object, properties: {title: {type: string}}}}}\n",
        "  b:\n",
        "  - {type: object, properties: {title: {type: string}}}\n",
    );
    same_digest("a shared-ref bundle", shared, expanded);
}

/// R2-02 (U16, U19 (a)): every `%TAG` directive in the first two documents is refused, at its token, whatever line
/// break comes before it. `%TAG` text that libyaml does not read as a directive is not refused.
#[test]
fn a_tag_directive_is_refused_by_the_pre_pass() {
    let t = tag();
    let mut cases: Vec<(String, String)> = vec![
        ("one directive, used".into(), format!("{t}---\na: !e!x 1\n")),
        ("declared, not used".into(), format!("{t}---\na: 1\n")),
        (
            "after `%YAML 1.2`".into(),
            format!("%YAML 1.2\n{t}---\na: 1\n"),
        ),
        (
            "in a second document".into(),
            format!("---\na: 1\n...\n{t}---\nb: 1\n"),
        ),
        (
            "after a top-level block scalar with indented content".into(),
            format!("--- |\n  text\n{t}---\nb: 1\n"),
        ),
    ];
    for prefix in [
        "a: b\n  \"\n",
        "- |\n \"\n",
        "a: |1\n  x\n \"\n",
        "k: [#,\"\n",
        "k: {\"a\":\",\"}\n",
    ] {
        assert!(prefix.len() < 60, "{prefix:?}");
        let document = format!("{prefix}{t}---\na: !e!x 1\n");
        assert!(document.len() < 600, "{document:?}");
        cases.push((format!("behind the U18 shape {prefix:?}"), document));
    }
    cases.push((
        "the U16 shape at small size".into(),
        format!(
            "%TAG !e! tag:{}\n---\n{}",
            "a".repeat(256),
            times("- !e!x 1\n", 64)
        ),
    ));
    for br in ["\r", "\u{85}", "\u{2028}", "\u{2029}"] {
        let document = format!("# c{br}%TAG !e! tag:example.com,2026:{br}---{br}a: !e!x 1{br}");
        assert!(document.len() < 60, "{document:?}");
        cases.push((format!("after the line break {br:?}"), document));
    }
    for (case, document) in &cases {
        refused(case, document, TAGS);
    }

    same_digest("a `%YAML` directive", "%YAML 1.2\n---\na: 1\n", "a: 1\n");
    for (case, document) in [
        ("a tag through `!!`", "a: !!str 1\n".to_owned()),
        (
            "column-0 `%TAG` text in a quoted scalar (C4)",
            "--- \"abc\n%TAG !e! x\n\"\n".to_owned(),
        ),
        (
            "`%TAG` text in a block scalar",
            "a: |\n  %TAG !e! x\nb: 1\n".to_owned(),
        ),
        (
            "`%TAG` text in a comment",
            "# %TAG !e! x\nb: 1\n".to_owned(),
        ),
    ] {
        not_refused_by(case, &document, &[TAGS]);
    }
    let plain = format!("--- |\ntext\n{t}---\nb: 1\n");
    small("`%TAG` read as a plain-scalar continuation", &plain);
    let detail = detail_of(plain.as_bytes());
    assert!(
        detail
            .as_deref()
            .is_some_and(|d| d.contains("more than one document")),
        "`%TAG` read as a plain-scalar continuation: {detail:?}"
    );
}

/// R2-01, R2-02 and U18 (b), U19 (a): a `%TAG` directive the token scan reaches decides first; then the first refusing
/// event in stream order decides. Depth is real collection depth, as libyaml reads it.
#[test]
fn the_first_refusal_in_stream_order_decides() {
    let t = tag();
    refused(
        "deep() + laughs()",
        &format!("{}{}", deep(), laughs()),
        TOO_DEEP,
    );
    refused(
        "laughs() + deep()",
        &format!("{}{}", laughs(), deep()),
        BYTES,
    );
    refused("tag() + laughs()", &format!("{t}---\n{}", laughs()), TAGS);
    refused(
        "laughs() + a second document with a directive",
        &format!("{}...\n{t}---\nb: 1\n", laughs()),
        TAGS,
    );
    refused(
        "deep() + a second document with a directive",
        &format!("{}...\n{t}---\nb: 1\n", deep()),
        TOO_DEEP,
    );
    refused("tag() + deep()", &format!("{t}---\n{}", deep()), TAGS);

    let flow = times("[", 129);
    let mut deep_cases: Vec<(String, String)> = vec![(
        "a `\\r` line break".into(),
        format!("# c\r{}x\r", times("- ", 129)),
    )];
    for prefix in [
        "a: b\n  \"\nc: ",
        "- |\n \"\n- ",
        "a: |1\n  x\n \"\nb: ",
        "k: [#,\"\n",
        "k: {\"a\":\",\"}\nc: ",
    ] {
        deep_cases.push((
            format!("behind the U18 shape {prefix:?}"),
            format!("{prefix}{flow}\n"),
        ));
    }
    deep_cases.push((
        "a two-line staircase".into(),
        format!(
            "{}\n{}{}x\n",
            times("- ", 64),
            " ".repeat(128),
            times("- ", 65)
        ),
    ));
    for (case, document) in &deep_cases {
        assert!(document.len() < 600, "{case}: {} bytes", document.len());
        refused(case, document, TOO_DEEP);
    }

    for (case, document) in [
        (
            "128 levels after a `\\r` line break",
            format!("# c\r{}x\r", times("- ", 128)),
        ),
        (
            "the staircase's twin at depth 128",
            format!(
                "{}\n{}{}x\n",
                times("- ", 64),
                " ".repeat(128),
                times("- ", 64)
            ),
        ),
        (
            "a `:` inside a plain scalar at depth 128",
            format!("x: {}http://x{}\n", times("[", 127), times("]", 127)),
        ),
    ] {
        assert!(document.len() < 600, "{case}: {} bytes", document.len());
        not_refused_by(case, &document, &[TOO_DEEP]);
    }
}

/// R2-01 (U15 (a), I23): the bytes of every replayed scalar count, keys included, and an anchor that takes over a slot
/// an alias already resolved to is refused, because `yaml_serde` binds an alias to its node only when it replays it.
#[test]
fn replayed_bytes_and_rebound_aliases_are_refused_by_the_pre_pass() {
    let x = long_x();
    let sequence = format!("[{x}]");
    let mapping = format!("{{{x}: 1}}");
    for (case, v) in [
        ("a scalar anchor", x.as_str()),
        ("a string inside a sequence anchor", sequence.as_str()),
        ("a mapping key", mapping.as_str()),
    ] {
        let document = format!("{}p: *b5\n", long_head(v));
        assert!(document.len() < 340, "{case}: {} bytes", document.len());
        refused(case, &document, BYTES);
    }

    refused(
        "P30",
        "x: &a 1\ny: &a 2\np: [*a, *a]\nw: &g [1, 2, 3, 4, 5]\n",
        REUSED,
    );
    refused(
        "P32",
        &format!(
            "{}r1: &a0 1\np: [*a0, *a0]\nr2: &g [{}]\n",
            head(),
            aliases("a6", 5)
        ),
        REUSED,
    );

    let budget = [BUDGET, BYTES, REUSED];
    for (case, document) in [
        ("long_head(X) alone", long_head(&x)),
        ("long_head(X) + `*b4`", format!("{}p: *b4\n", long_head(&x))),
        (
            "long_head({X: 1}) + `*b4`",
            format!("{}p: *b4\n", long_head(&mapping)),
        ),
    ] {
        not_refused_by(case, &document, &budget);
    }

    same_digest(
        "a reused name, no later anchor",
        "x: &a 1\ny: &a 2\np: [*a, *a]\n",
        "x: 1\ny: 2\np: [2, 2]\n",
    );
    same_digest(
        "an alias resolved before the reuse",
        "x: &a 1\np: *a\ny: &a 2\nw: &g [1]\n",
        "x: 1\np: 1\ny: 2\nw: [1]\n",
    );

    let d = "A problem details object as defined by RFC 9457 and returned with every 4xx and 5xx response.";
    let shared_text = format!(
        "problem: &p {{type: object, description: {d}}}\nerrors: {{'400': *p, '404': *p, '409': *p, '500': *p}}\n"
    );
    let object = format!("{{type: object, description: {d}}}");
    let expanded_text = format!(
        "problem: {object}\nerrors: {{'400': {object}, '404': {object}, '409': {object}, '500': {object}}}\n"
    );
    same_digest(
        "a shared-ref bundle with modest strings",
        &shared_text,
        &expanded_text,
    );
}

/// U19 (a): many `%TAG` directives after a blank line are refused at the first directive's token, before libyaml's
/// parser compares every handle with every earlier one. The detail is the primary assertion; the wall-time bound,
/// on the fastest of three calls, tells the token scan from a refusal after the duplicate check.
#[test]
fn many_tag_directives_after_a_blank_line_are_refused_before_the_duplicate_check() {
    let mut document = String::from("\n");
    for i in 0..8_192 {
        document.push_str(&format!("%TAG !h{i}! p\n"));
    }
    document.push_str("---\na: 1\n");
    assert_eq!(document.len(), 121_780);
    assert!(document.len() < 128 * 1024);
    let mut times = Vec::new();
    for run in 0..3 {
        let began = Instant::now();
        let detail = detail_of(document.as_bytes());
        let took = began.elapsed();
        assert_eq!(detail.as_deref(), Some(TAGS), "run {run}");
        times.push(took);
    }
    let fastest = times.iter().min().copied().unwrap_or(Duration::MAX);
    eprintln!("timing: 8,192 `%TAG` directives after a blank line: {times:?}");
    assert!(
        fastest < Duration::from_millis(250),
        "the fastest of three refusals took {fastest:?} (all: {times:?}), bound 250 ms"
    );
}
