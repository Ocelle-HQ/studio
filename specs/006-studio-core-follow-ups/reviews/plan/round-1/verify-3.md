---
verify: 3
input_digest: sha256:654fa75f046c398a809bf72dae9759f89f72f4c4ff4f506e27153a934c1b0492
---

# Squad round 1: verify 3

This checks every confirmed finding again, against the design as it stands after 2d3545c. Since verify 2 (1b2fea2),
that commit is the only change to the feature. It touches only research.md R6 (the nesting pre-pass and the Tests
list) and the "Leftover parse thread" bullet in plan.md § Risks. spec.md, data-model.md, contracts/rust-api.md and
quickstart.md are byte-identical to verify 2. So every row whose evidence lies outside those two passages is carried
over unchanged, and the rows that mention R6 were read again.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-CI-PERF-1-001 | resolved | Unchanged since verify 2. In research.md R8, the real ETXTBSY test copies the fake into its own fresh scratch directory and holds only that copy open for writing. The quickstart `spawn_transient` row matches. |
| PLAN-CI-PERF-1-003 | resolved | Unchanged since verify 2. The quickstart builds the examples and gets the test executable with `--no-run` before every filtered loop. The locator refuses a fake that is missing or stale (R10, data-model.md, plan.md § Risks). The `Cargo.toml`/`Cargo.lock` known limit from operator decision I1 (a) is still recorded the same way in each place. |
| PLAN-CI-PERF-1-004 | resolved | Unchanged since verify 2. Repeat and timing runs are taken under load beside a concurrent full gate. R11 lists each timing assertion with its threshold and a column for the measured worst case. R11 is untouched by 2d3545c. |
| PLAN-CI-PERF-1-005 | resolved | Option (b), unchanged since verify 2. plan.md § Technical Context and § Risks, and the quickstart prerequisites, say only Linux is verified. |
| PLAN-CORRECTNESS-1-001 | resolved | R6 Deadline is unchanged: a late parse becomes `Transport(TransportFailure::Timeout)` and the attempt ends as `BudgetSpent`. `Unparseable` keeps its meaning (data-model.md § Actual). The test is now numbered 4 in the R6 Tests list, matching R11, the quickstart and tasks.md T030. The numbering conflict verify 2 noted is gone. |
| PLAN-CORRECTNESS-1-002 | resolved | Unchanged since verify 2. The claim directory is per user (`<tmp>/studio-core-test-ports-<euid>`) and keeps the symlink, owner and mode checks. The cross-user note is kept. |
| PLAN-CORRECTNESS-1-003 | resolved | Option (a), unchanged since verify 2. R10 (c) waits for "`Z` or no `/proc/<pid>` entry". "Scope of (c)" leaves the same-moment tie to the unit tests. |
| PLAN-CORRECTNESS-1-004 | resolved | Unchanged since verify 2. There is a single `#[doc(hidden)] pub hooks: SupervisorHooks` field with a production `Default`. The facade and the two `tests/supervision.rs` literals are listed as mechanical, semver-exempt edits. |
| PLAN-CORRECTNESS-1-005 | resolved | Unchanged since verify 2. In R7, `match_verdict` stays sync, the async probe runs only after the exit guard passes, and the exit is checked again afterwards. |
| PLAN-CORRECTNESS-1-006 | resolved | Option (a), unchanged since verify 2. R5 has the deterministic gated-discovery test and the scenario 7 companion case. The accepted drain→publish window is recorded in R5 and in plan.md § Risks (untouched by 2d3545c). |
| PLAN-CORRECTNESS-1-007 | resolved | Unchanged since verify 2. R2 Alternatives gives the real reasons for reusing `Stopped`. |
| PLAN-CORRECTNESS-1-008 | resolved | Unchanged since verify 2. R9 and Technical Context count 11 calls and 2 doc comments, and name the production caller in `endpoint.rs`. |
| PLAN-DOCS-HYGIENE-1-001 | resolved | Unchanged since verify 2. plan.md § Project Structure and phases 1–2 still list the root README core-section changes. |
| PLAN-DOCS-HYGIENE-1-002 | resolved | Unchanged in substance. plan.md lists the crate README sections. R6 and the rewritten plan.md § Risks bullet still name the crate README's Known limits as the place for the measured leftover-parse worst case. |
| PLAN-DOCS-HYGIENE-1-003 | resolved | Unchanged since verify 2. The "References to the issue" note and the "Studio #31" first mentions are in place. 2d3545c adds no bare issue reference. |
| PLAN-RUST-HOST-1-001 | resolved | Option (a). R6 now defines the pre-pass depth as the sum of three counts, refused above 128: (1) flow nesting; (2) the block indentation stack; (3) compact same-line block indicators (`- `, `? `, `: ` outside flow collections, reset at each line end). So `- - - … - x` with 129 indicators on one line is refused, and the "every document shape" claim in R6 and plan.md § Risks no longer leaves compact block nesting out. The R6 Tests list now numbers cases 1–4 the way R11, the quickstart `parse_bound` row and tasks.md T030/T034 do (3 = compact, 4 = deadline). The BOM case is an unnumbered regression case (T035) with no R11 row. The R11 row for case 3 matches the new R6 case 3, and data-model.md § Actual's "deeper than 128" wording is still accurate. Non-blocking note for phase 3: compact levels carried onto deeper-indented following lines add only one count per line. A "staircase" document (about 128 lines, each indented past the previous line's indicators and carrying about 128 − i indicators) is admitted with a real nesting of roughly 8 Ki within 4 MiB. That is still bounded, and within the probe's sub-second range (4 Ki ≈ 35 ms, 16 Ki ≈ 432 ms), so the finding's hours-long parse cannot happen. But R6's "the depth at any point is the sum" is a conservative counter, not the true YAML depth, and the R11 "slowest admitted 4 MiB document" measurement should include that shape. |
| PLAN-RUST-HOST-1-003 | resolved | R6 still strips a leading UTF-8 BOM from the bytes given to `serde_json` on the JSON-only path. The BOM-prefixed pinned bundle case is now explicitly the unnumbered regression case, consistent with the quickstart row and tasks.md T035. The stale number "4" that verify 2 noted is gone. |
| PLAN-RUST-HOST-1-005 | resolved | Unchanged since verify 2. The default probe is the procfs scan on Linux and `None` elsewhere, and behavioural cover replaces the identity test. |
| PLAN-RUST-HOST-1-006 | resolved | Unchanged since verify 2. The `spawn_fault` injector (default `None`) is consulted before every real spawn on the spawner thread. |
| PLAN-RUST-HOST-1-010 | resolved | Unchanged since verify 2. `LastStatus` starts at generation 1, and panic_status case (1) is a `Discovery` that panics before any publish. |
| PLAN-TESTABILITY-1-001 | resolved | The non-JSON-led deadline case is R6 case 4. It is measured first, sized above the budget, and ends as budget spent within budget + 100 ms. It carries the same number in R11, the quickstart and T030, and it runs on a runtime ended with `shutdown_background`. The numbering mismatch noted in verify 2 is resolved. |
| PLAN-TESTABILITY-1-003 | resolved | Unchanged since verify 2. `check_claim_dir(path, euid)` and `create_fresh(path)` take the path and the uid. `test_dirs.rs` works only under a private scratch directory. |
| PLAN-TESTABILITY-1-004 | resolved | Unchanged since verify 2. R1 Tests and the quickstart `routes_classify` row list the targets that fail `http::Uri` parsing, plus `?x={`. |
| PLAN-TESTABILITY-1-005 | resolved | Unchanged since verify 2. The design uses `#[doc(hidden)] routes::all_operations()` and the recorded stream target, with no tdd-exempt. |
| PLAN-TESTABILITY-1-006 | resolved | Unchanged since verify 2. The panic hook is dropped, and the FR-005 tests use a panicking `Discovery` and `PortPicker` in their own binary. |
| PLAN-TESTABILITY-1-009 | resolved | Unchanged since verify 2. Attempts are counted only through the injector, and the real ETXTBSY test is a regression check. |
| PLAN-TESTABILITY-1-010 | resolved | Unchanged since verify 2. The SC-005 listing comes from a fresh `CARGO_TARGET_DIR`, and the `packaging` row asserts no `[[bin]]` for the fake and no `requests-*.log`. |
