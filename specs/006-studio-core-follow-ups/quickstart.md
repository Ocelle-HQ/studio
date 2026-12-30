# Quickstart: validating the studio-core follow-ups

Prerequisites: the crate rename (`specs/005-rust-crate-rename`), op 004 and mission 014 (the `tdd-check.sh` change
the story evidence relies on, plan § Phases) are on `main` and merged into this branch; Rust toolchain from
`rust-toolchain.toml`; Linux for the ownership-scan and readiness-race tests. Only Linux is verified by this mission;
macOS and Windows are not built (plan, Technical Context).

## Whole gate

```sh
cargo fmt --all --check
cargo clippy --workspace --all-targets --frozen -- -D warnings
cargo test --workspace --frozen
```

Expected: all pass; the test count is the base count plus the new tests, none ignored.

## Per requirement

A filtered `--test` run does not build the examples, so build them and the test executable first, at the same
revision, then run the built executable directly. The locator refuses a missing or stale fake service, judged against the dep-info file cargo writes beside it (R10).

```sh
cargo build -p studio-core --examples --frozen
exe_of() {  # prints the absolute path of one integration test executable
  realpath "$(cargo test -p studio-core --frozen --test "$1" --no-run 2>&1 |
    sed -n 's/^ *Executable .*(\(.*\))$/\1/p')"
}
```

Run `exe_of` from the repository root and the executable from `crates/studio-core`, the directory `cargo test` runs
it in (a single run is the loop below with `seq 1`). Repeat runs (SC-002, SC-006, SC-008, and every timing assertion
of R11) are taken **under load**: while they run, a second terminal runs the full gate in a loop
(`while cargo test --workspace --frozen -q; do :; done`), because CI runs one gate with no retry and a timing test
that passes alone can fail under load (`docs/ci.md`, Known flake):

```sh
exe=$(exe_of panic_status)
(cd crates/studio-core && for i in $(seq 100); do "$exe" -q || echo FAIL; done)
```

Record each timing assertion's measured worst case in research.md R11.

| Test (`<name>`) | Runs | Expected |
|---|---|---|
| `routes_classify` | 1 | every table entry (through `routes::all_operations`), the edge-case shapes of the spec and every target `ReadRequest::target` builds and `forward` accepts give the listed result; the stream target recorded by a test server from `ContractClient::open` classifies as `Stream`; `/api/v1/project?x=a b`, `/api/v1/missions/a b` and `/api/v1/project?x="` classify as `NoMatch` and `forward` returns `InvalidParameter("path_and_query")` for each against a closed loopback port; `/api/v1/project?x={` classifies as the project read; no two templates overlap (FR-001, SPEC-3-01) |
| `panic_status` | 100, under load | a panicking `Discovery` (before any publish: generation 1) and a panicking `PortPicker` (after `Starting`: last generation) each give `Stopped` + `SupervisorPanicked` within 1 s, hint `degraded: service-missing`; a later retry runs no discovery; `stop()` returns `SupervisorPanicked`; quit unchanged (SC-002) |
| `pin_unreadable` | 1 | facade and supervisor both report `PinUnreadable` (FR-002/003/010) |
| `stream_generation` | 1 | live and ended streams report their generation; differs after a restart (FR-004) |
| `endpoint_port_zero` | 1 | `loopback(0)` is `Err(ZeroPort)` (FR-011) |
| `retry_drain` | 100, under load | with discovery gated until both retries are queued: exactly one discovery per double retry; one retry after the drained `Stopped` is observed gives exactly one more discovery; the count is read only after `handle.stop()` returns (3 in total; 4 without the drain) (SC-006) |
| `parse_bound` | 100, under load | case numbers as in tasks.md T030 and research.md R11: (1) 4 MiB of `[` fails as `Unparseable` within budget + 100 ms (SC-003); (2) `x: ` + 4 MiB of `[` refused by the pre-pass within budget + 100 ms; (3) compact same-line block nesting: 129 levels of `- ` on one line refused by the pre-pass, 128 not refused, 4 MiB of `- ` refused within budget + 100 ms; (4) a matching non-JSON-led document whose parse outlives the budget ends as budget spent (not a mismatch) within budget + 100 ms, with a fixed 150 ms budget and a document whose fastest of three parses takes at least five times that; a BOM-prefixed pinned bundle still matches; (review round 1) nesting after a document marker or a byte-order mark, and the other refinements of research.md R6, refused by the pre-pass itself (since U18 (b) five of them, on which libyaml stops before the 129th collection, keep `yaml_serde`'s own detail instead), and `--- ` + 4 MiB of `[` and a BOM + 4 MiB of `- ` refused within budget + 100 ms; (review round 2) documents under 1 kB: a bundle sharing small anchors through aliases, and one sharing an object with a 93-byte description, admitted with the digest of their alias-free equivalents; a billion-laughs chain and a chain over a 64-byte scalar (as a scalar, in a sequence, as a key) refused with `"alias expansion over 4194304 bytes"`; an alias resolved before a later anchor takes over its id through a reused name refused with `"alias expansion through a reused anchor name"`; self-references, an over-budget alias in each node position, multi-line anchors (block mapping, PyYAML sequence, after `? ` or `: `, alone on a line, column-0 flow or quoted continuation, tab separator), a reused anchor name and an over-budget alias before an unknown one refused with `"alias expansion over 6291456 events"`; self-references and an alias to an open anchor after a reused name are among the events refusals; one `%TAG` directive (used or not, after `%YAML 1.2`, in a second document, after a top-level block-scalar header with indented content, after a comment line ended by a `\r`, NEL, LS or PS line break, after each of U18's five scanner shapes, a 256-byte prefix used by 64 nodes) refused with `"%TAG directive"`; 8,192 `%TAG` directives after a blank first line (analysis U19) refused with exactly `"%TAG directive"`, and only then the fastest of three calls under 250 ms (the one timing assertion of review round 2, research.md R11); a `*` that is not an alias, the 64-byte chain within the byte cap, a reused name whose alias precedes no later anchor, an anchor on an implicit key, an alias in a second document, an unknown alias before the over-budget one, `%YAML 1.2` alone, a `!!str` tag, `%TAG` text in a column-0 line of a multi-line quoted scalar, an indented block scalar or a comment, and a block-scalar header with column-0 content before the directive (read by libyaml as scalar text) not refused by those checks; a directive the token scan reaches decides first (an alias over the byte cap before a second document's `%TAG` gives `"%TAG directive"`, U19 (a)), otherwise the first refusal in stream order decides (an alias over the byte cap before a 129th collection gives the bytes detail); 129 compact levels on a line after a comment line ended by `\r`, U18's five scanner shapes followed by 129 `[`, and a two-line staircase of real depth 129 are refused with `"nesting deeper than 128"`, while the staircase's depth-128 twin and `x: ` + 127 `[` + `http://x` + 127 `]` are not (no timing, except the U19 case) (FR-007) |
| `owner_scan_blocking` | 100, under load | timer lateness ≤ 50 ms while a 300 ms probe runs (SC-004) |
| `spawn_transient` | 1 | injected `ETXTBSY` or `EAGAIN` on attempt 1 → ready, injector called twice; transient on attempts 1 and 2 → cannot execute, injector called exactly twice; `EACCES` → cannot execute, called once; regression check: a private copy of the fake held open for writing → cannot execute (FR-009) |
| `test_dirs` | 1 | under a private scratch directory: `check_claim_dir` refuses a symlink, a file, a group- or other-writable directory and a foreign owner (simulated `euid`), each with its path named; `create_fresh` refuses an existing directory; `check_claim_dir` on a missing path creates it 0700 and a conforming one is reused; two scratch directories created back to back get different names with no process id and at least 64 random bits (FR-012) |
| `packaging` | 1 | the manifest declares no `[[bin]]` for the fake service; no `requests-*.log` after a supervised run; the locator refuses a missing fake, a missing or unreadable dep-info file beside it (`studio-fake-service.d`) and a fake older than a file that dep-info file lists (a contract fixture or `crates/studio-stub/src/lib.rs` included), each naming `cargo build -p studio-core --examples`, and accepts a fake older only than files the dep-info file does not list (another example, a non-source file under `src/`, `tests/`) (operator decision phase 4 OP-01; `Cargo.toml`/`Cargo.lock` not compared, R10); the two `claims.rs` copies (`tests/common/claims.rs`, `examples/support/claims.rs`) are byte-identical (D3) (FR-013, FR-015) |
| `readiness_race` | 100, under load | (a) `ready` → ready, (b) `never-ready` → budget spent, (c) `exit-at-start`, exit seen before the matching answer → the exit; no failure (SC-008) |

## Packaging evidence (FR-013 to FR-015)

The SC-005 listing comes from a fresh target directory: cargo never deletes stale artifacts, so an old target can
show an earlier fake service (for example the pre-rename `kitty-fake-service`) or hide one still produced.

```sh
t=$(mktemp -d)
CARGO_TARGET_DIR="$t" cargo build --release --workspace --frozen
find "$t/release" -maxdepth 1 -type f -perm -u+x   # no studio-fake-service (SC-005)
CARGO_TARGET_DIR="$t" cargo build -p studio-core --examples --frozen
ls "$t/debug/examples"                             # studio-fake-service present
grep -rn "tests/" crates/studio-core/examples      # no match (FR-014)
rm -rf "$t"
```

Record the outputs, redacted with `tooling/speckit/bin/redact-sandbox-paths.sh`, in the phase 4 evidence.
