//! Measures the leftover parse of research.md R6 and R11: how long `digest_of` runs on the documents its pre-pass (the
//! token scan and the events pass) admits, and how fast it refuses the ones it does not (Studio #31, FR-007; review
//! round 2, R2-01 and R2-02). Not a test; its output is the evidence behind the figures in the crate README ("Known
//! limits") and research.md R11. Run it in both profiles:
//!
//! ```text
//! cargo run -p studio-core --example leftover_parse --frozen
//! cargo run -p studio-core --example leftover_parse --frozen --release
//! ```
//!
//! Every shape is parsed `RUNS` times and the slowest run is printed with its size and outcome (`parsed` or the refusal
//! detail). The largest admitted alias expansions, the `%TAG` duplicate-check shapes and the default-handle tag shape
//! each run in a child process of their own, so the peak resident size (`VmHWM`, Linux) printed after them belongs to
//! them; a child that runs past its time limit is killed. A shape whose outcome is not the expected one fails the
//! measurement: the run then exits with status 1.

use std::process::{Command, ExitCode};
use std::time::{Duration, Instant};

use studio_core::contract::{digest_of, DOCUMENT_CAP};

const RUNS: usize = 5;
const PARSED: &str = "parsed";
const TOO_DEEP: &str = "nesting deeper than 128";
const EVENTS: &str = "alias expansion over 6291456 events";
const BYTES: &str = "alias expansion over 4194304 bytes";
const TAGS: &str = "%TAG directive";
/// How long one `%TAG` duplicate-check child may run.
const TAG_LIMIT: Duration = Duration::from_secs(60);
/// How long one alias-expansion or tag-copy child may run (the search parses many documents).
const CHILD_LIMIT: Duration = Duration::from_secs(900);

/// The outcome of one parse.
fn outcome(document: &[u8]) -> String {
    match digest_of(document) {
        Ok(_) => PARSED.to_owned(),
        Err(error) => error.detail,
    }
}

/// The slowest of `RUNS` parses, and the outcome of the last.
fn measure(document: &[u8]) -> (Duration, String) {
    let mut worst = Duration::ZERO;
    let mut last = String::new();
    for _ in 0..RUNS {
        let began = Instant::now();
        last = outcome(document);
        worst = worst.max(began.elapsed());
    }
    (worst, last)
}

/// Measures `document` and prints it. `Err` when `expected` is given and the outcome differs.
fn report(shape: &str, document: &[u8], expected: Option<&str>) -> Result<(), String> {
    let (worst, got) = measure(document);
    println!(
        "measure: {shape}: {} bytes, worst of {RUNS} {worst:?}: {got}",
        document.len()
    );
    match expected {
        Some(want) if want != got => Err(format!("{shape}: expected {want:?}, got {got:?}")),
        _ => Ok(()),
    }
}

/// The peak resident size of this process, from `/proc/self/status` (Linux).
fn peak() -> String {
    std::fs::read_to_string("/proc/self/status")
        .ok()
        .and_then(|status| {
            status
                .lines()
                .find(|line| line.starts_with("VmHWM:"))
                .map(|line| line.trim_start_matches("VmHWM:").trim().to_owned())
        })
        .unwrap_or_else(|| "n/a".to_owned())
}

/// `line` repeated while it fits in `DOCUMENT_CAP` after `head` and before `tail`.
fn repeated(head: &str, line: &str, tail: &str) -> Vec<u8> {
    let mut document = head.as_bytes().to_vec();
    while document.len() + line.len() + tail.len() <= DOCUMENT_CAP {
        document.extend_from_slice(line.as_bytes());
    }
    document.extend_from_slice(tail.as_bytes());
    document
}

/// `head` followed by `byte` up to `DOCUMENT_CAP`.
fn filled(head: &str, byte: u8) -> Vec<u8> {
    let mut document = head.as_bytes().to_vec();
    document.resize(DOCUMENT_CAP, byte);
    document
}

/// The staircase of verify-3: 128 lines, each indented past the previous line's last indicator (so it is that entry's
/// content) and carrying 128 − i of them; the real nesting is about 8 Ki. Only the last line ends in a scalar.
fn staircase() -> String {
    let mut text = String::new();
    let mut column = 0;
    for i in 0..128 {
        let indicators = 128 - i;
        text.push_str(&" ".repeat(column));
        text.push_str(&"- ".repeat(indicators));
        text.push_str(if i == 127 { "x\n" } else { "\n" });
        column += 2 * indicators;
    }
    text
}

/// The R2-01 shape: an anchor on `n` copies of `item`, then `n` aliases to it.
fn anchor_and_aliases(item: &str, n: usize) -> Vec<u8> {
    format!(
        "a: &a [{}]\nb: [{}]\n",
        vec![item; n].join(","),
        vec!["*a"; n].join(",")
    )
    .into_bytes()
}

/// One 4,096-byte plain scalar, then `n` aliases to it.
fn long_scalar_and_aliases(n: usize) -> Vec<u8> {
    format!(
        "a: &a {}\nb: [{}]\n",
        "x".repeat(4096),
        vec!["*a"; n].join(",")
    )
    .into_bytes()
}

/// The largest `n` whose document is `parsed`, found by doubling `n` until the outcome becomes a refusal and then
/// halving the gap. Measures it and the refusal at `n + 1`, which must be `refusal`.
fn largest_admitted(shape: &str, build: fn(usize) -> Vec<u8>, refusal: &str) -> Result<(), String> {
    let mut parsed = 0;
    let mut refused = 1;
    loop {
        let got = outcome(&build(refused));
        if got == PARSED {
            parsed = refused;
            refused *= 2;
        } else if got == refusal {
            break;
        } else {
            return Err(format!("{shape}: n = {refused} gave {got:?}"));
        }
    }
    while refused - parsed > 1 {
        let middle = parsed + (refused - parsed) / 2;
        let got = outcome(&build(middle));
        if got == PARSED {
            parsed = middle;
        } else if got == refusal {
            refused = middle;
        } else {
            return Err(format!("{shape}: n = {middle} gave {got:?}"));
        }
    }
    let n = parsed;
    report(&format!("{shape}, n = {n}"), &build(n), Some(PARSED))?;
    println!("peak: {shape}, n = {n}: VmHWM {}", peak());
    report(
        &format!("{shape}, n = {}", n + 1),
        &build(n + 1),
        Some(refusal),
    )
}

/// The handles of the blank-lead duplicate-check shape: the distinct words over `[0-9a-zA-Z_-]`, in shortlex order.
fn shortlex(index: usize) -> String {
    const ALPHABET: &[u8] = b"0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_-";
    let base = ALPHABET.len();
    let (mut length, mut rest, mut count) = (1, index, base);
    while rest >= count {
        rest -= count;
        length += 1;
        count *= base;
    }
    let mut word = vec![0u8; length];
    for slot in word.iter_mut().rev() {
        *slot = ALPHABET[rest % base];
        rest /= base;
    }
    String::from_utf8(word).unwrap_or_default()
}

/// `head`, then `%TAG` lines with distinct handles and the one-byte prefix `p` while they fit before `tail`; and their
/// number.
fn directives(head: &str, handle: fn(usize) -> String, tail: &str) -> (Vec<u8>, usize) {
    let mut document = head.as_bytes().to_vec();
    let mut n = 0;
    loop {
        let line = format!("%TAG !{}! p\n", handle(n));
        if document.len() + line.len() + tail.len() > DOCUMENT_CAP {
            break;
        }
        document.extend_from_slice(line.as_bytes());
        n += 1;
    }
    document.extend_from_slice(tail.as_bytes());
    (document, n)
}

/// One `%TAG` duplicate-check shape at 4 MiB, which the token scan must refuse.
fn duplicate_check(shape: &str) -> Result<(), String> {
    let (document, n) = match shape {
        "blank" => directives("\n", shortlex, "---\na: 1\n"),
        "yaml" => directives("%YAML 1.2\n", |i| format!("h{}", i + 1), "---\na: 1\n"),
        "comment" => directives("# c\n\n", shortlex, "---\na: 1\n"),
        "second" => directives("a: 1\n...\n\n", shortlex, "---\nb: 1\n"),
        _ => return Err(format!("unknown shape {shape}")),
    };
    let label = format!("`%TAG` duplicate check never reached ({shape}), {n} directives");
    let result = report(&label, &document, Some(TAGS));
    println!("peak: {label}: VmHWM {}", peak());
    result
}

/// The densest default-handle tag shape at 4 MiB, which must be parsed.
fn default_handle_tags() -> Result<(), String> {
    let document = repeated("k: [", "!!a,", "a]\n");
    let label = "default-handle tags `k: [!!a,…,a]`";
    let result = report(label, &document, Some(PARSED));
    println!("peak: {label}: VmHWM {}", peak());
    result
}

/// What a child process runs, by its argument.
fn child(shape: &str) -> Result<(), String> {
    match shape {
        "events" => largest_admitted(
            "largest admitted event expansion `a: &a ['',…]` / `b: [*a,…]`",
            |n| anchor_and_aliases("''", n),
            EVENTS,
        ),
        "bytes-short" => largest_admitted(
            "largest admitted byte expansion, short strings `a: &a [x,…]` / `b: [*a,…]`",
            |n| anchor_and_aliases("x", n),
            BYTES,
        ),
        "bytes-long" => largest_admitted(
            "largest admitted byte expansion, one 4,096-byte scalar and n aliases",
            long_scalar_and_aliases,
            BYTES,
        ),
        "tags" => default_handle_tags(),
        other => match other.strip_prefix("tag-") {
            Some(shape) => duplicate_check(shape),
            None => Err(format!("unknown child {other}")),
        },
    }
}

/// Runs `shape` in a child process of this example, killed after `limit`.
fn in_child(shape: &str, limit: Duration) -> Result<(), String> {
    let exe = std::env::current_exe().map_err(|e| format!("{shape}: {e}"))?;
    let mut process = Command::new(exe)
        .arg(shape)
        .spawn()
        .map_err(|e| format!("{shape}: spawn: {e}"))?;
    let began = Instant::now();
    loop {
        match process.try_wait() {
            Ok(Some(status)) if status.success() => return Ok(()),
            Ok(Some(status)) => return Err(format!("{shape}: the child ended with {status}")),
            Ok(None) if began.elapsed() > limit => {
                let _ = process.kill();
                let _ = process.wait();
                return Err(format!("{shape}: past the {limit:?} limit, killed"));
            }
            Ok(None) => std::thread::sleep(Duration::from_millis(20)),
            Err(e) => return Err(format!("{shape}: wait: {e}")),
        }
    }
}

/// A billion laughs, seven levels of 10 aliases over the 3-byte `lol`.
fn laughs() -> String {
    let names = ["a", "b", "c", "d", "e", "g", "h", "i"];
    let mut text = String::from("l0: &a lol\n");
    for k in 1..=7 {
        let aliases = vec![format!("*{}", names[k - 1]); 10].join(", ");
        text.push_str(&format!("l{k}: &{} [{aliases}]\n", names[k]));
    }
    text
}

fn parent() -> Vec<String> {
    let profile = if cfg!(debug_assertions) {
        "test profile (unoptimised)"
    } else {
        "release profile"
    };
    println!("profile: {profile}");
    let mut failures = Vec::new();
    let mut check = |result: Result<(), String>| {
        if let Err(failure) = result {
            println!("FAILED: {failure}");
            failures.push(failure);
        }
    };

    // The largest admitted alias expansions (analysis C5, U15), each in its own process.
    for shape in ["events", "bytes-short", "bytes-long"] {
        check(in_child(shape, CHILD_LIMIT));
    }

    // The events pass's own cost: the densest alias-free shape, 16,384 lines of 128 compact `?` (6,275,074 events).
    let questions = format!("{}?\n", "? ".repeat(127));
    check(report(
        "densest alias-free shape, 128 compact `?` per line",
        &repeated("", &questions, ""),
        None,
    ));

    // Refused blowups.
    // `a: &a [` + n items + `]\nb: [` + n aliases + `]\n` is 13 + 5n bytes.
    let n = (DOCUMENT_CAP - 13) / 5;
    check(report(
        &format!("R2-01 shape with `1` items grown to 4 MiB, n = {n}"),
        &anchor_and_aliases("1", n),
        Some(BYTES),
    ));
    let mut p33 = format!("a: &a {}\nb: [*a", "x".repeat(2 * 1024 * 1024));
    while p33.len() + 3 + 2 <= DOCUMENT_CAP {
        p33.push_str(",*a");
    }
    p33.push_str("]\n");
    check(report(
        "P33, a 2 MiB scalar and aliases to it filling 4 MiB",
        p33.as_bytes(),
        Some(BYTES),
    ));
    check(report(
        "seven-level billion laughs",
        laughs().as_bytes(),
        Some(BYTES),
    ));

    // `%TAG`: P36c at byte 0 and behind `%YAML 1.2`.
    for head in ["", "%YAML 1.2\n"] {
        let start = format!("{head}%TAG !e! tag:{}\n---\n", "a".repeat(2 * 1024 * 1024));
        check(report(
            &format!("P36c, a 2 MiB `%TAG` prefix and `- !e!x 1` lines (lead {head:?})"),
            &repeated(&start, "- !e!x 1\n", ""),
            Some(TAGS),
        ));
    }

    // The `%TAG` duplicate check is never reached (analysis U19): each shape in its own process, 60 s limit.
    for shape in ["tag-blank", "tag-yaml", "tag-comment", "tag-second"] {
        check(in_child(shape, TAG_LIMIT));
    }

    // The token scan's own cost: content held at flow depth 127.
    check(report(
        "content at flow depth 127 (`x: ` + 127 `[`, `a,` repeated)",
        &repeated(
            &format!("x: {}", "[".repeat(127)),
            "a,",
            &format!("a{}", "]".repeat(127)),
        ),
        Some(PARSED),
    ));

    // Nesting under real depth (U18 (b)): refused.
    let one = staircase();
    check(report("one staircase", one.as_bytes(), Some(TOO_DEEP)));
    check(report(
        "the staircase repeated while it fits in 4 MiB",
        &repeated("", &one, ""),
        Some(TOO_DEEP),
    ));
    for head in [
        "a: b\n  \"\nc: ",
        "- |\n \"\n- ",
        "a: |1\n  x\n \"\nb: ",
        "k: [#,\"\n",
        "k: {\"a\":\",\"}\nc: ",
    ] {
        check(report(
            &format!("U18 shape {head:?} and `[` up to 4 MiB"),
            &filled(head, b'['),
            Some(TOO_DEEP),
        ));
    }
    // Tag copies stay linear without a directive: the densest default-handle shape, in its own process.
    check(in_child("tags", CHILD_LIMIT));

    // Admitted nesting shapes.
    let flow = format!("- {}{}\n", "[".repeat(127), "]".repeat(127));
    check(report(
        "flow nesting held at 128 (`- ` and 127 `[`), repeated",
        &repeated("", &flow, ""),
        Some(PARSED),
    ));
    let compact = format!("{}x\n", "- ".repeat(128));
    check(report(
        "128 compact levels per line, repeated",
        &repeated("", &compact, ""),
        None,
    ));
    let marker_entry = format!("{}{},", "[".repeat(127), "]".repeat(127));
    check(report(
        "document marker, then one flow sequence of entries nested 127 deep (`--- [[[…]]],…]`)",
        &repeated("--- [", &marker_entry, "]"),
        None,
    ));
    // YAML skips the mark as one column, so the lines after it are indented one space to stay in the same sequence.
    let bom_compact = format!("{}x\n", "- ".repeat(127));
    check(report(
        "byte-order mark, then 127 compact levels per line at column 1, repeated",
        &repeated(
            &format!("\u{FEFF}{bom_compact}"),
            &format!(" {bom_compact}"),
            "",
        ),
        None,
    ));
    let pairs = format!("- {}x{}\n", "[a: ".repeat(63), "]".repeat(63));
    check(report(
        "implicit pairs in flow sequences (`- [a: [a: …`, 63 deep), repeated",
        &repeated("", &pairs, ""),
        None,
    ));
    let key = format!("openapi: {}{}\n", "[".repeat(127), "]".repeat(127));
    check(report(
        "duplicate keys holding flow nesting at 128 (`openapi: [[…]]`), repeated",
        &repeated("", &key, ""),
        None,
    ));
    failures
}

fn main() -> ExitCode {
    if let Some(shape) = std::env::args().nth(1) {
        return match child(&shape) {
            Ok(()) => ExitCode::SUCCESS,
            Err(failure) => {
                println!("FAILED: {failure}");
                ExitCode::FAILURE
            }
        };
    }
    let failures = parent();
    if failures.is_empty() {
        println!("all measurements as expected");
        ExitCode::SUCCESS
    } else {
        println!("{} measurement(s) failed", failures.len());
        ExitCode::FAILURE
    }
}
