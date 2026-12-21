---
analyzed_at: 2026-12-21T17:46:04Z
input_digest: sha256:cd999d23614ef28e79fcc76c1d123f325abd49d69afa99a21c18e5619c0869c1
critical: 0
high: 0
medium: 0
low: 1
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups` (spec.md, plan.md, tasks.md, with research.md, data-model.md,
contracts/rust-api.md, quickstart.md and the squad records). Re-analysis at commit `9b31d87`, which addressed the
previous report's I4 (HIGH) and U4 (LOW). In that commit T043 copies the existing claim code into
`examples/support/claims.rs` beside the stubs, and `check_claim_dir` creates a missing directory with mode 0700.
spec.md is unchanged since the previous report. The operator decisions recorded earlier still apply: C1 is folded
into mission 014, merged before phase 1, and I1 option (a) holds. No `before_analyze` or `after_analyze` hooks are
registered in `.specify/extensions.yml`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I5 | Inconsistency | LOW | plan.md:L121-122 (Project Structure tree, `support/claims.rs` comment); research.md:L243-245 (R10 "Layout (FR-014)") | Two summaries still describe the phase 4 scaffold the way it was before the I4 fix. The plan's tree says the scaffold holds the "check_claim_dir, create_fresh signatures" and that "the claim code of tests/common/claims.rs moves in". R10 "Layout" says the claim code "moves to `examples/support/claims.rs` (added by the phase 4 scaffold)". T043 (tasks.md:L340-353), plan.md § Phases item 4 (L204-212), plan.md § Risks (L237-240), R10 "Phase 4 scaffold" (L199-208) and the Notes (tasks.md:L572-584) all say the scaffold holds a verbatim copy (not a move) of the claim code, and that T047 deletes the old file. The end state is the same, so execution is unaffected, but an implementer who reads only the tree could rebuild the scaffold that I4 rejected. | Change the tree comment to "phase 4 scaffold: a copy of the claim code of tests/common/claims.rs plus the check_claim_dir and create_fresh signatures; T047 deletes the old file". In R10 "Layout", say "is copied to ... by the phase 4 scaffold; the green step deletes the old file". |

### Previous findings (report at `d3344f5`)

| ID | Status | Evidence |
|----|--------|----------|
| I4 (HIGH) | Resolved | **Scaffold contents.** T043 (tasks.md:L340-353) adds `examples/support/claims.rs` with a verbatim copy of `claim_path`, `release_port`, `claim_listener`, `unique_port`, `ClaimingPorts` and their private helpers, beside the `check_claim_dir`/`create_fresh` stubs. That covers every public item the final test files use from the module: `ClaimingPorts` in `tests/common/mod.rs` (base L757, L777); `claim_listener`, `claim_path`, `release_port` and `unique_port` in `supervision.rs` L16; `release_port` and `unique_port` in `host_exit.rs` L13; the two new functions in `test_dirs.rs`. T047 (L395-405) changes only bodies and private items (the private `claim_dir()`) and adds, renames or re-signs no public item the tests use. **Why the overlay now compiles.** The base `tests/common/claims.rs` depends only on `std`, `libc` and the crate's `supervisor::PortPicker`, and it carries `#![allow(dead_code)]`. Its copy therefore compiles when HEAD's `tests/common/mod.rs` and the integration tests include it through `#[path]`. **What the scaffold check sees.** The check overlays `story_test_changes` (common.sh L93-97, `--diff-filter=d`), so the deleted `tests/common/claims.rs` stays on the scaffold. The scaffold's `src/bin` fake still includes it there, so the fake builds. **Red result.** The overlay compiles, and `cargo test` fails on assertions or panics: the stubs, the `[[bin]]` manifest case, and the locator finding no example-built fake. `story-test.sh` maps this to exit 1 (`test result: FAILED`, L55), which is the assertion red that mission 014's rule needs. **Scaffold commit itself.** It changes no file under `test_pathspec` (scaffold.sh passes). `examples/support/` has no `main.rs`, so Cargo discovers no new target, and the scaffold commit compiles nothing new (clippy is unaffected). **Documents updated.** The tasks.md Notes (L572-584), R10 "Phase 4 scaffold" (L199-208), plan.md § Phases (L170-173, L204-212) and § Risks (L237-240) now match. Two stale summaries remain (I5, LOW). |
| U4 (LOW) | Resolved | **Who creates the directory.** `check_claim_dir` creates a missing directory itself, with `DirBuilder::new().mode(0o700).create()`, and then checks it. An `AlreadyExists` race falls through to the check, and no other public function creates the directory. This is stated in T043 (L344-345), T044 (L366-369), T047 (L400-403), data-model.md § Test-support entities "Port-claim directory" (L74-78), R10 (L209-212, L222-224), plan.md L207-208 and the quickstart `test_dirs` row (L55). **Red test against the scaffold.** The T044 red assertion now targets a function whose signature is in the scaffold, so the red test compiles there and fails on the `unimplemented!` stub. |
| C1, I1, C2, U1, U2, I2, I3, U3 | Unchanged (resolved or resolved by operator decision, as in the previous report) | 9b31d87 touches none of the text that resolved them except the C2 Notes. The C2 Notes now give the exit 1 path, and the red-to-HEAD diff of `tests/test_dirs.rs`, `tests/packaging.rs` and `tests/common/` in T053 remains. |

Task numbering check: there are still 53 tasks (T001 to T053) and phase 4 is still T043 to T053. 9b31d87 renumbers
nothing and adds no task. The cross-references T043↔T047, T044→T048 and T045↔T048↔T051 are consistent.

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | |
| FR-006 retry-drain | Yes | T029, T036, T041 | accepted window recorded, not tested |
| FR-007 parse-bound | Yes | T030, T034, T035, T040, T041 | |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | I4/U4 resolved |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053 | |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | see I5 (wording only) |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T053 | phase 4 scaffold red now reachable (I4 resolved) |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001–T013 | |
| SC-001 traceability-and-evidence | Yes | item table, T053 | |
| SC-002 panic-terminal-within-1s | Yes | T004, T012 | |
| SC-003 pathological-doc-within-budget | Yes | T030, T041 | |
| SC-004 timer-lateness-50ms | Yes | T031, T041 | |
| SC-005 no-test-binary-in-release | Yes | T045, T053 | |
| SC-006 double-retry-one-discovery | Yes | T029, T041 | |
| SC-007 hosts-copy-no-table | Yes | T003, T006 | |
| SC-008 readiness-race-100-runs | Yes | T050, T052 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `RouteMatch.Read.operation_id` | data-model.md:L5-15 | T002, T006 | cited; rule order matches |
| `DegradedReason.SupervisorPanicked` | data-model.md:L17-29 | T002, T007, T008 | cited; generation 1 and hint value match |
| `Actual.PinUnreadable.detail` | data-model.md:L31-38 | T014, T019, T020 | cited; matches |
| `Digest.is_unavailable` | data-model.md:L40-42 | T014, T019 | cited; matches |
| `ChangeStream.endpoint`, `ChangeStream.generation` | data-model.md:L44-47 | T014, T021 | cited; matches |
| `ServiceEndpoint.loopback` | data-model.md:L49-51 | T014, T022 | cited; `Err(EndpointError::ZeroPort)` matches |
| `SupervisorConfig.hooks` | data-model.md:L53-66 | T028, T033 | cited; three literals match |
| `SupervisorHooks.ownership_probe`, `SupervisorHooks.spawn_fault` | data-model.md:L58-61 | T028, T037, T038 | cited; defaults match |
| Scratch directory, Port-claim directory | data-model.md:L70-78 | T043, T044, T047, T048 | cited by section; mode 0700, `DirBuilder::create`, symlink, owner, mode and 64-bit name checks match; the claim-dir creator (`check_claim_dir`) is named in data-model.md and in T043/T044/T047 alike (U4 resolved) |
| Fake-service locator | data-model.md:L79-81 | T045, T048 | cited; `src/` + `examples/` only, `Cargo.toml`/`Cargo.lock` not compared |

**Constitution Alignment Issues:** none. VIII still holds: red commits change only test files, phase 4's red reaches
the scaffold as an assertion or panic failure, and T053 records the red-to-HEAD test diff. The scaffold copy is never
compiled at the scaffold commit, so the `cargo clippy -- -D warnings` quality gate is unaffected there. After T047 the
copied module keeps `#![allow(dead_code)]`. The plan's Constitution Check holds.

**Unmapped Tasks:** none (T001 serves FR-018 and the spec's "Depends on").

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 53 (T001 to T053)
- Coverage %: 100 (26 of 26 requirements have at least one task)
- Ambiguity Count: 0 (no placeholders, no unmeasured vague attributes)
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL or HIGH findings. I4 and U4 are resolved. Phases 1–4 can proceed once T001's preconditions hold:
  the rename, op 004 and mission 014 on `main`, then merged into this branch.
- I5 (LOW, optional): align the plan.md Project Structure comment (L121-122) and R10 "Layout (FR-014)"
  (L243-245) with T043's "copy, then delete in T047" wording. This is a manual edit, and it can land with any later
  design touch-up.
- Mission 014 is still not on any local branch, so the tooling behaviour the phase-base red relies on cannot be
  checked here. T001 stops if it is missing.
