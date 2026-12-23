---
verify: 4
input_digest: sha256:cc5add69e6bb42fb78d5f75f36daa3b355970c6f38910ee9797ca1e5ba6fa25d
---

# Squad round 1: verify 4

This checks every confirmed finding again, against the design as it stands at 64a6bce. Since verify 3 (59027fc), two
commits changed the feature. 8863c73 changes only analysis-report.md. 64a6bce changes research.md R6 (count 3
wording, the conservative-counter paragraph, the shapes to measure in Leftover work), R10 "Layout (FR-014)", the R11
leftover-parse row, the plan.md tree comment for `examples/support/claims.rs`, and tasks.md T030 case 3 and T041.
spec.md, data-model.md, contracts/rust-api.md and quickstart.md are byte-identical to verify 3. Rows whose evidence
lies outside the edited passages are carried over. The rows those passages touch were read again: PLAN-RUST-HOST-1-001,
PLAN-CI-PERF-1-004, PLAN-CORRECTNESS-1-002, PLAN-DOCS-HYGIENE-1-002, and the R6 rows PLAN-CORRECTNESS-1-001,
PLAN-RUST-HOST-1-003 and PLAN-TESTABILITY-1-001, whose Deadline, BOM and Tests text 64a6bce does not change.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-CI-PERF-1-001 | resolved | Unchanged since verify 3. In research.md R8, the real ETXTBSY test copies the fake into its own fresh scratch directory and holds only that copy open for writing. The quickstart `spawn_transient` row matches. |
| PLAN-CI-PERF-1-003 | resolved | Unchanged since verify 3. The quickstart builds the examples and gets the test executable with `--no-run` before every filtered loop. The locator refuses a fake that is missing or stale (R10, data-model.md, plan.md § Risks). The `Cargo.toml`/`Cargo.lock` known limit from operator decision I1 (a) is still recorded the same way in each place. |
| PLAN-CI-PERF-1-004 | resolved | R11 is edited by 64a6bce only in the leftover-parse row, which now names the admitted shapes to measure and asks for the worst shape beside the value. Every timing assertion still has its threshold and a measured-worst-case-under-load column, and the repeat runs are still taken beside a concurrent full gate (R11 lead, quickstart). |
| PLAN-CI-PERF-1-005 | resolved | Option (b), unchanged since verify 2. plan.md § Technical Context and § Risks, and the quickstart prerequisites, say only Linux is verified. |
| PLAN-CORRECTNESS-1-001 | resolved | R6 Deadline is unchanged: a late parse becomes `Transport(TransportFailure::Timeout)` and the attempt ends as `BudgetSpent`. `Unparseable` keeps its meaning (data-model.md § Actual). The test is now numbered 4 in the R6 Tests list, matching R11, the quickstart and tasks.md T030. The numbering conflict verify 2 noted is gone. |
| PLAN-CORRECTNESS-1-002 | resolved | Unchanged in substance. The claim directory is per user (`<tmp>/studio-core-test-ports-<euid>`) with the symlink, owner and mode checks, and the cross-user note stays. The rewritten plan.md tree comment for `examples/support/claims.rs` still says per-user dir (FR-012) and now matches T043 and R10 "Phase 4 scaffold": a copy of the claim code, the old file deleted by T047. |
| PLAN-CORRECTNESS-1-003 | resolved | Option (a), unchanged since verify 2. R10 (c) waits for "`Z` or no `/proc/<pid>` entry". "Scope of (c)" leaves the same-moment tie to the unit tests. |
| PLAN-CORRECTNESS-1-004 | resolved | Unchanged since verify 3. There is a single `#[doc(hidden)] pub hooks: SupervisorHooks` field with a production `Default`. The facade and the two `tests/supervision.rs` literals are listed as mechanical, semver-exempt edits. |
| PLAN-CORRECTNESS-1-005 | resolved | Unchanged since verify 3. In R7, `match_verdict` stays sync, the async probe runs only after the exit guard passes, and the exit is checked again afterwards. |
| PLAN-CORRECTNESS-1-006 | resolved | Option (a), unchanged since verify 2. R5 has the deterministic gated-discovery test and the scenario 7 companion case. The accepted drain→publish window is recorded in R5 and in plan.md § Risks (untouched by 2d3545c). |
| PLAN-CORRECTNESS-1-007 | resolved | Unchanged since verify 3. R2 Alternatives gives the real reasons for reusing `Stopped`. |
| PLAN-CORRECTNESS-1-008 | resolved | Unchanged since verify 3. R9 and Technical Context count 11 calls and 2 doc comments, and name the production caller in `endpoint.rs`. |
| PLAN-DOCS-HYGIENE-1-001 | resolved | Unchanged since verify 3. plan.md § Project Structure and phases 1–2 still list the root README core-section changes. |
| PLAN-DOCS-HYGIENE-1-002 | resolved | Unchanged in substance. plan.md lists the crate README sections. R6 Leftover work and plan.md § Risks still name the crate README's Known limits as the place for the measured leftover-parse worst case, and R6 now also records the shape that gave it. |
| PLAN-DOCS-HYGIENE-1-003 | resolved | Unchanged since verify 3. The "References to the issue" note and the "Studio #31" first mentions are in place. 2d3545c adds no bare issue reference. |
| PLAN-RUST-HOST-1-001 | resolved | Option (a). 64a6bce keeps the three-count pre-pass (flow nesting, block indentation stack, compact same-line indicators) and the refusal above 128, and so leaves the finding's hours-long parse impossible. It does not weaken the bound. It states the bound accurately: R6 now says the sum is a conservative counter, not the true depth, and that an admitted document can nest deeper than 128. The verify-3 staircase (about 128 lines, line i carrying about 128 − i indicators over an indentation stack of i) keeps the count at or below 128, with real nesting of about 128·129/2 ≈ 8 Ki at roughly 1.4 MB, so it fits `DOCUMENT_CAP`. The claim "bounds real nesting to ≈8 Ki within 4 MiB" holds and lies in the probe's sub-second range (4 Ki ≈ 35 ms, 16 Ki ≈ 432 ms). plan.md § Risks still says "bounds that work" with no "at most 128" claim. data-model.md § Actual's "deeper than 128" names the refusal detail and stays accurate. The A1 wording (128 `- ` admitted on a column-0 line with no other indicator, 129 refused wherever the line starts) is correct under count 2. It matches T030 case 3, and the quickstart's "128 not refused" does not contradict it. The R6 Leftover work, the R11 row and T041 name the same three shapes to measure. Non-blocking wording note: R6 calls the counter "a lower bound on true YAML depth" one sentence after saying it "over-counts some plain documents". Neither sentence changes the refusal, the bound or a test, but the phrase could say "not an upper bound on true depth". |
| PLAN-RUST-HOST-1-003 | resolved | R6 still strips a leading UTF-8 BOM from the bytes given to `serde_json` on the JSON-only path. The BOM-prefixed pinned bundle case is now explicitly the unnumbered regression case, consistent with the quickstart row and tasks.md T035. The stale number "4" that verify 2 noted is gone. |
| PLAN-RUST-HOST-1-005 | resolved | Unchanged since verify 3. The default probe is the procfs scan on Linux and `None` elsewhere, and behavioural cover replaces the identity test. |
| PLAN-RUST-HOST-1-006 | resolved | Unchanged since verify 3. The `spawn_fault` injector (default `None`) is consulted before every real spawn on the spawner thread. |
| PLAN-RUST-HOST-1-010 | resolved | Unchanged since verify 3. `LastStatus` starts at generation 1, and panic_status case (1) is a `Discovery` that panics before any publish. |
| PLAN-TESTABILITY-1-001 | resolved | The non-JSON-led deadline case is R6 case 4. It is measured first, sized above the budget, and ends as budget spent within budget + 100 ms. It carries the same number in R11, the quickstart and T030, and it runs on a runtime ended with `shutdown_background`. The numbering mismatch noted in verify 2 is resolved. |
| PLAN-TESTABILITY-1-003 | resolved | Unchanged since verify 3. `check_claim_dir(path, euid)` and `create_fresh(path)` take the path and the uid. `test_dirs.rs` works only under a private scratch directory. |
| PLAN-TESTABILITY-1-004 | resolved | Unchanged since verify 3. R1 Tests and the quickstart `routes_classify` row list the targets that fail `http::Uri` parsing, plus `?x={`. |
| PLAN-TESTABILITY-1-005 | resolved | Unchanged since verify 3. The design uses `#[doc(hidden)] routes::all_operations()` and the recorded stream target, with no tdd-exempt. |
| PLAN-TESTABILITY-1-006 | resolved | Unchanged since verify 3. The panic hook is dropped, and the FR-005 tests use a panicking `Discovery` and `PortPicker` in their own binary. |
| PLAN-TESTABILITY-1-009 | resolved | Unchanged since verify 3. Attempts are counted only through the injector, and the real ETXTBSY test is a regression check. |
| PLAN-TESTABILITY-1-010 | resolved | Unchanged since verify 3. The SC-005 listing comes from a fresh `CARGO_TARGET_DIR`, and the `packaging` row asserts no `[[bin]]` for the fake and no `requests-*.log`. |
