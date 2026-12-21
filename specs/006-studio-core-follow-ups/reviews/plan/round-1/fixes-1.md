# Fixes for plan squad round 1, pass 1

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CI-PERF-1-001 | fixed | research.md R8 (real test uses a private copy of the fake); quickstart.md `spawn_transient` row |
| PLAN-CI-PERF-1-003 | fixed | quickstart.md § Per requirement (example build, `--no-run`, built executable); research.md R10 (locator staleness check); plan.md § Risks; data-model.md § Test-support entities |
| PLAN-CI-PERF-1-004 | fixed | quickstart.md § Per requirement (repeat runs under a concurrent full gate); research.md R11 (new: worst case per timing assertion); plan.md § Constitution Check VIII, § Risks |
| PLAN-CI-PERF-1-005 | decided: (b) | plan.md § Technical Context (non-Linux not verified by this mission), § Risks; quickstart.md prerequisites |
| PLAN-CORRECTNESS-1-001 | fixed | research.md R6 (deadline → `Transport(Timeout)`, parse_bound case 3); data-model.md § Actual; contracts/rust-api.md § Host guidance; quickstart.md `parse_bound` row |
| PLAN-CORRECTNESS-1-002 | fixed | research.md R10 (`<tmp>/studio-core-test-ports-<euid>`); data-model.md § Test-support entities; plan.md § Project Structure (crate README Testing) |
| PLAN-CORRECTNESS-1-003 | decided: (a) | research.md R10 (readiness race (c) "Z or gone", scope of (c)); quickstart.md `readiness_race` row |
| PLAN-CORRECTNESS-1-004 | fixed | data-model.md § SupervisorConfig and SupervisorHooks; contracts/rust-api.md hidden table; plan.md § Semver, § Project Structure, phase 3, § Constitution Check VIII |
| PLAN-CORRECTNESS-1-005 | fixed | research.md R7 (sync exit guard, probe after it, exit re-check, re-check after op 004) |
| PLAN-CORRECTNESS-1-006 | decided: (a) | research.md R5 (gated discovery, scenario 7 companion, accepted drain→publish window); plan.md § Risks; quickstart.md `retry_drain` row |
| PLAN-CORRECTNESS-1-007 | fixed | research.md R2 (Alternatives: real reasons for reusing `Stopped`) |
| PLAN-CORRECTNESS-1-008 | fixed | research.md R9; plan.md § Technical Context (Scale/Scope), phase 2 |
| PLAN-DOCS-HYGIENE-1-001 | fixed | plan.md § Project Structure (root `README.md`), phases 1–2; research.md R3; contracts/rust-api.md § Host guidance |
| PLAN-DOCS-HYGIENE-1-002 | fixed | plan.md § Project Structure (crate README sections); research.md R6 (where the leftover parse is documented) |
| PLAN-DOCS-HYGIENE-1-003 | fixed | plan.md § Project Structure (References to the issue), title and Summary; spec.md title; research.md and data-model.md titles |
| PLAN-RUST-HOST-1-001 | decided: (a) | research.md R6 (nesting pre-pass, leftover work, parse_bound case 2); plan.md § Risks; quickstart.md `parse_bound` row |
| PLAN-RUST-HOST-1-003 | fixed | research.md R6 (BOM stripped for `serde_json`, parse_bound case 4); quickstart.md `parse_bound` row |
| PLAN-RUST-HOST-1-005 | fixed | data-model.md § SupervisorHooks (Linux procfs default, `None` elsewhere); research.md R7; plan.md § Risks (behavioural cover, no identity test) |
| PLAN-RUST-HOST-1-006 | fixed | research.md R8 (`spawn_fault` injector before the real spawn); data-model.md § SupervisorHooks |
| PLAN-RUST-HOST-1-010 | fixed | data-model.md § DegradedReason (`LastStatus` starts at generation 1); research.md R2 (panicking `Discovery` case) |
| PLAN-TESTABILITY-1-001 | fixed | research.md R6 (parse_bound case 3, own runtime with `shutdown_background`); quickstart.md `parse_bound` row |
| PLAN-TESTABILITY-1-003 | fixed | research.md R10 (`check_claim_dir(path, euid)`, `create_fresh(path)`, test_dirs under a private scratch directory); data-model.md; quickstart.md `test_dirs` row |
| PLAN-TESTABILITY-1-004 | fixed | research.md R1 (Tests: `http::Uri` parse-failure targets); quickstart.md `routes_classify` row |
| PLAN-TESTABILITY-1-005 | fixed | research.md R1 (hidden `routes::all_operations`, recorded stream target); contracts/rust-api.md hidden table; data-model.md § RouteMatch; quickstart.md `routes_classify` row |
| PLAN-TESTABILITY-1-006 | fixed | research.md R2 (no panic hook; panicking `Discovery` and `PortPicker` in their own binary); data-model.md § SupervisorHooks; plan.md phase 1, phase 3 (seam commit recommended) |
| PLAN-TESTABILITY-1-009 | fixed | research.md R8 (attempts counted only through the injector; real test is a regression check); quickstart.md `spawn_transient` row |
| PLAN-TESTABILITY-1-010 | fixed | quickstart.md § Packaging evidence (fresh `CARGO_TARGET_DIR`); research.md R10 (packaging.rs checks); quickstart.md `packaging` row |

Duplicates (PLAN-RUST-HOST-1-002, -004, -007, -008, -009, PLAN-TESTABILITY-1-002, -007, -008) are resolved with the
rows they fold into. PLAN-CI-PERF-1-002 was refuted; no change.

PLAN-CI-PERF-1-003: the staleness check compares the fake service with the files under the crate's `src/` and
`examples/`, not with the test executable as the refute row suggested. When only a test file changes, cargo rebuilds
the test executable but not the up-to-date example, so "older than the test executable" would refuse a correct fake
in a normal `cargo test --workspace`.

PLAN-CORRECTNESS-1-003: the operator confirmed that User Story 6 scenario 5 reads as "exit seen before the answer"
for the integration test; the same-moment tie stays with the existing unit tests. spec.md is unchanged.

PLAN-CORRECTNESS-1-006: the drain→publish window is narrower than the letter of FR-006's first sentence; the operator
accepted it with option (a). spec.md is unchanged; research.md R5 and plan.md § Risks record it.
