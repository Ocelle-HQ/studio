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

/// The pinned bundle in YAML form, padded towards `DOCUMENT_CAP` with comment lines, which leave its digest unchanged.
fn padded_yaml_bundle() -> Vec<u8> {
    let pinned = std::fs::read(fixtures_dir().join("mission-status.openapi.json"))
        .expect("read the pinned bundle");
    let value: serde_json::Value = serde_json::from_slice(&pinned).expect("the bundle is JSON");
    let mut document = yaml_serde::to_string(&value)
        .expect("the bundle serialises as YAML")
        .into_bytes();
    let line = format!("# {}\n", "padding ".repeat(9));
    while document.len() + line.len() <= DOCUMENT_CAP {
        document.extend_from_slice(line.as_bytes());
    }
    document
}

/// Case 4: a matching document that is not JSON-led and whose parse outlives the budget ends the first start attempt
/// as budget spent, not as a contract mismatch and not ready late.
#[test]
fn case_4_a_matching_parse_that_outlives_the_budget_spends_the_budget() {
    let document = padded_yaml_bundle();
    let pinned = ContractPin::embedded()
        .digest()
        .expect("the pin is readable");
    // The parse time, measured first: the budget is set below it.
    let began = Instant::now();
    let parsed = digest_of(&document);
    let parse_time = began.elapsed();
    assert_eq!(
        parsed.as_ref().ok(),
        Some(&pinned),
        "positive control: the padded YAML bundle matches the pin ({parsed:?})"
    );
    assert!(
        !matches!(document.first(), Some(b'{' | b'[')),
        "positive control: the document is not JSON-led"
    );
    let budget = parse_time / 2;
    assert!(
        budget > Duration::from_millis(50),
        "the parse took only {parse_time:?}; too fast to set a budget below it"
    );

    let outcome = on_own_runtime(first_start(document, budget));
    let outcome = timely("case 4", outcome, budget);
    assert_eq!(
        outcome.status.state,
        SupervisionState::Crashed,
        "case 4: expected the attempt to end as budget spent (parse {parse_time:?}, budget {budget:?}), got {:?}",
        outcome.status
    );
    assert_eq!(
        outcome.failures.first().map(String::as_str),
        Some(CAUSE_BUDGET),
        "case 4: parse {parse_time:?}, budget {budget:?}"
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
#[test]
fn nesting_after_a_document_marker_or_a_byte_order_mark_is_refused_by_the_pre_pass() {
    let flow = times("[", 129);
    let compact = format!("{}x", times("- ", 129));
    let bom = "\u{FEFF}";
    let cases: Vec<(&str, String)> = vec![
        ("`--- [`", format!("--- {flow}")),
        ("`---`, a tab, then `[`", format!("---\t{flow}")),
        ("`--- {`", format!("--- {}", times("{", 129))),
        ("`--- !!seq [`", format!("--- !!seq {flow}")),
        ("`--- &a [`", format!("--- &a {flow}")),
        ("`%YAML 1.2` then `--- [`", format!("%YAML 1.2\n--- {flow}")),
        ("`--- - - …`", format!("--- {compact}")),
        ("a second document `--- [`", format!("a: 1\n--- {flow}")),
        ("`... [`", format!("a: 1\n... {flow}")),
        (
            "`--- [` after an unclosed quoted scalar",
            format!("'text\n--- {flow}"),
        ),
        (
            "`--- [` after an unclosed flow collection",
            format!("a: [\n--- {flow}"),
        ),
        ("a byte-order mark, then `- - …`", format!("{bom}{compact}")),
        (
            "a byte-order mark, then `- [`",
            format!("{bom}- {}", times("[", 128)),
        ),
        (
            "a byte-order mark on a later line, then `- - …`",
            format!("a: 1\n{bom}{compact}"),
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
