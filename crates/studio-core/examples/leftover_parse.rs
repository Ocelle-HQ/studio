//! Measures the leftover parse of research.md R6 and R11: how long `digest_of` runs on documents the nesting pre-pass
//! admits (Studio #31, FR-007). Not a test and asserts nothing; its output is the evidence behind the figures in the
//! crate README ("Known limits") and research.md R11. Run it in both profiles:
//!
//! ```text
//! cargo run -p studio-core --example leftover_parse --frozen
//! cargo run -p studio-core --example leftover_parse --frozen --release
//! ```
//!
//! Every 4 MiB shape is parsed `RUNS` times and the slowest run is printed with the outcome. Two shapes the pre-pass
//! does not bound (it bounds nesting only) are measured at small sizes, twice, to show how they grow: `%TAG`
//! directives and aliases.

use std::time::{Duration, Instant};

use studio_core::contract::{digest_of, DOCUMENT_CAP};

const RUNS: usize = 5;

/// The slowest of `RUNS` parses, and the outcome of the last.
fn measure(document: &[u8]) -> (Duration, String) {
    let mut worst = Duration::ZERO;
    let mut outcome = String::new();
    for _ in 0..RUNS {
        let began = Instant::now();
        let result = digest_of(document);
        worst = worst.max(began.elapsed());
        outcome = match result {
            Ok(_) => "parsed".to_owned(),
            Err(error) => error.detail,
        };
    }
    (worst, outcome)
}

fn report(shape: &str, document: &[u8]) {
    let (worst, outcome) = measure(document);
    println!(
        "measure: {shape}: {} bytes, worst of {RUNS} {worst:?}: {outcome}",
        document.len()
    );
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

/// The staircase of verify-3: 128 lines, each indented past the previous line's last indicator (so it is that entry's
/// content) and carrying 128 − i of them, so the pre-pass count stays at 128 while the real nesting is about 8 Ki. Only
/// the last line ends in a scalar.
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

fn main() {
    let profile = if cfg!(debug_assertions) {
        "test profile (unoptimised)"
    } else {
        "release profile"
    };
    println!("profile: {profile}");

    let one = staircase();
    report("one staircase", one.as_bytes());
    report(
        "the staircase repeated while it fits in 4 MiB",
        &repeated("", &one, ""),
    );

    let flow = format!("- {}{}\n", "[".repeat(127), "]".repeat(127));
    report(
        "flow nesting held at 128 (`- ` and 127 `[`), repeated",
        &repeated("", &flow, ""),
    );

    let compact = format!("{}x\n", "- ".repeat(128));
    report(
        "128 compact levels per line, repeated",
        &repeated("", &compact, ""),
    );

    let marker_entry = format!("{}{},", "[".repeat(127), "]".repeat(127));
    report(
        "document marker, then one flow sequence of entries nested 127 deep (`--- [[[…]]],…]`)",
        &repeated("--- [", &marker_entry, "]"),
    );

    // YAML skips the mark as one column, so the lines after it are indented one space to stay in the same sequence.
    let bom_compact = format!("{}x\n", "- ".repeat(127));
    report(
        "byte-order mark, then 127 compact levels per line at column 1, repeated",
        &repeated(
            &format!("\u{FEFF}{bom_compact}"),
            &format!(" {bom_compact}"),
            "",
        ),
    );

    let pairs = format!("- {}x{}\n", "[a: ".repeat(63), "]".repeat(63));
    report(
        "implicit pairs in flow sequences (`- [a: [a: …`, 63 deep), repeated",
        &repeated("", &pairs, ""),
    );

    let key = format!("openapi: {}{}\n", "[".repeat(127), "]".repeat(127));
    report(
        "duplicate keys holding flow nesting at 128 (`openapi: [[…]]`), repeated",
        &repeated("", &key, ""),
    );

    for directives in [4_000, 8_000] {
        let mut document = String::new();
        for i in 0..directives {
            document.push_str(&format!("%TAG !t{i}! tag:x\n"));
        }
        document.push_str("--- a\n");
        report(
            &format!("not bounded by the pre-pass: {directives} `%TAG` directives"),
            document.as_bytes(),
        );
    }

    for n in [1_000, 2_000] {
        let document = format!("a: &a [{}]\nb: [{}]\n", "1,".repeat(n), "*a,".repeat(n));
        report(
            &format!("not bounded by the pre-pass: an anchor on {n} items and {n} aliases to it"),
            document.as_bytes(),
        );
    }
}
