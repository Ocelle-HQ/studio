---
analyzed_at: 2026-12-21T17:28:52Z
input_digest: sha256:c0b60486da9d6c0e98781e8e0ad26dd7038c1e4293028620087a4487840d9799
critical: 0
high: 1
medium: 0
low: 1
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups` (spec.md, plan.md, tasks.md, with research.md, data-model.md,
contracts/rust-api.md, quickstart.md and the squad records). Re-analysis at commit `1d34821`, which addressed the
previous report (C1, I1, C2, U1, U2, I2, I3, U3) with these operator decisions: C1 is folded into mission 014, and
006 depends on 014 landing, with a merge of `main` before phase 1. I1 takes option (a): the `Cargo.toml`/`Cargo.lock`
staleness rule is dropped and the manifest-only gap is documented. No `before_analyze` or `after_analyze` hooks are
registered in `.specify/extensions.yml`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I4 | Inconsistency | HIGH | tasks.md:L340-348 (T043), L352-355, L389-396 (T047), L563-569 (Notes, C2); plan.md:L170-173, L205, L229-233; research.md:L199-202 (R10 "Phase 4 scaffold"); `.specify/extensions/story/scripts/tdd-check.sh` check 3; `.specify/extensions/story/scripts/common.sh`:L93-97 (`story_test_changes`), L111-142 (`story_run_tests_at`); `.specify/extensions/story/story-config.yml` (`test_pathspec`); `crates/kitty-core/tests/supervision.rs`:L16, `host_exit.rs`:L13, `tests/common/mod.rs`:L8, L757, L777 (base tree, pre-rename) | **The new phase 4 scaffold does not give the assertion red that the C1 resolution relies on.** The "final tests on scaffold" check takes HEAD's version of every file that matches `test_pathspec` (`crates/*/tests/**`) and changed base..HEAD (deletions excluded), checks them out on top of the scaffold commit, and runs `cargo test --workspace`. `examples/` does not match `test_pathspec`, so that run sees the scaffold's `examples/support/claims.rs`, which holds only the `check_claim_dir` and `create_fresh` stubs (T043). After T047, HEAD's `tests/common/mod.rs` includes `claims` through `#[path]` from `examples/support/claims.rs` and uses `claims::ClaimingPorts`. The integration tests use `common::claims::{claim_listener, claim_path, release_port, unique_port}` (supervision.rs, host_exit.rs), and none of these exist in the scaffold file. Every test target that includes `common` then fails to compile. `story-test.sh` L54 exits 2 ("unusable (build error)"), and check 3 records `final tests on scaffold: unusable red evidence (exit 2 …)`. Mission 014's rule, as the operator decision states it (tasks.md Notes, plan § Phases), accepts the build failure on the base only when the scaffold check gives an assertion red (exit 1). So in phase 4 both check 2 and check 3 report a problem, and `tdd-check.sh 4` reports `fail`, a blocking finding for the phase 4 review. Three statements are wrong as a result: tasks.md L563-565 ("the scaffold check gives an assertion red for `test_dirs` and … `packaging`"), research.md L201-202 ("the scaffold check applies to phase 4 too") and plan.md L205 ("nothing references it yet", which holds for the scaffold commit but not for the overlay). Phases 1–3 are not affected: their final test files compile on their scaffolds (T002, T014 with T018, T028 with T033). No constitution MUST is broken (VIII red commits stay test-only and fail on assertions), so this is not CRITICAL. | Before phase 4, make the scaffold a superset of what HEAD's test files need from `examples/support/claims.rs`. For example: T043 *copies* (does not move) the existing claim code of `tests/common/claims.rs` into `examples/support/claims.rs`, beside the two `unimplemented!` stubs. That is still no behaviour change: nothing references the file at the scaffold. T047 then deletes `tests/common/claims.rs` and wires the references. With that, the overlay compiles, and the tests fail on assertions or panics (the stubs, and the locator finding no example-built fake). Alternatively, scope mission 014 to also accept this case, or record an operator decision for phase 4. Correct the tasks.md Notes, research.md R10 and plan.md § Phases/§ Risks to match. |
| U4 | Underspecification | LOW | tasks.md:L360-363 (T044), L340-344 (T043), L393-395 (T047); data-model.md:L72-75; research.md R10 "Claim and scratch tests" | T044 asserts that "a missing claim directory is created with mode 0700 and a conforming one is reused", but the only claim-directory function the tests can reach is `check_claim_dir(path, euid)`. T043 defines it as a check that panics on refusal. The function that creates the directory (today the private `claim_dir()`) is not named in T043, T047 or data-model.md ("Created with mode 0700 when missing", no owner). So it is open whether `check_claim_dir` creates the directory or a third public function is needed. If a third function is needed, it must be in the T043 scaffold, or the red test does not compile there. | State in T043 and data-model.md which function creates a missing claim directory (for example, `check_claim_dir` creates it with `DirBuilder::mode(0o700)` when it is missing, then checks it), so the red test and the scaffold signature agree. |

### Previous findings (report at `631d625`)

| ID | Status | Evidence |
|----|--------|----------|
| C1 (HIGH) | Resolved by operator decision, as documentation | T001 (L61-66) checks that mission 014 is on the phase base. The prerequisites (L11-14), the scaffold rule (L31-37), the Notes (L553-562), the plan's VIII caveat and the plan's § Phases precondition and § Risks all record the dependency. The quickstart prerequisites match. Mission 014 is not on any local branch, so its behaviour cannot be verified here; T001 stops if it is missing. Phase 4 does not yet meet the condition this resolution relies on (I4). |
| I1 (HIGH) | Resolved | data-model.md (Fake-service locator), research.md R10, plan.md § Risks and § Crate README, T045, T048, T051 and the quickstart `packaging` row all agree: `src/` and `examples/` are compared, `Cargo.toml`/`Cargo.lock` are not, and this is documented as a known limit. No red assertion remains for the dropped rule. |
| C2 (MEDIUM) | Partly resolved | A phase 4 scaffold (T043) and the red-to-HEAD diff of the test files in T053 were added, and the Notes explain why the helpers in `tests/common/mod.rs` cannot be seen. The scaffold as specified gives a build failure, not an assertion red, in the scaffold check (I4). |
| U1 (MEDIUM) | Resolved | T044 asserts different names, no decimal pid, at least 16 hex digits of random component and mode 0700. That the key is per process is a review check of T048, matching R10 and the quickstart `test_dirs` row. |
| U2 (LOW) | Resolved | T050 (b) uses the existing `never-ready` mode. The base fake writes `launch-<n>.json` before it branches on the mode (`src/bin/kitty-fake-service.rs` L140-152), so (b) and (c) need no new mode. |
| I2 (LOW) | Resolved | T030 numbers cases 1–4, including compact same-line nesting as case 3. The R11 rows and the quickstart `parse_bound` row use the same numbering, and T041 records one row per case. |
| I3 (LOW) | Resolved (spec.md intentionally unchanged) | The drain-to-publish window is recorded at T029, T036, in the Traceability FR-006 row, plan.md § Risks and R5, and is marked as not tested. |
| U3 (LOW) | Resolved | tasks.md § Studio #31 items maps all 15 items to FRs and tasks. `Core::timings()` is out of scope in tasks.md and plan.md § Summary. |

Task renumbering check: phase 4 is now T043 (scaffold) to T053. Every phase 4 ID in tasks.md is consistent: the
Traceability table, the item table, task prerequisites, parallel opportunities, Notes, and the cross-references
T045↔T048, T048↔T051 and T044→T048. plan.md, research.md, quickstart.md and data-model.md cite no phase 4 task ID,
so no stale ID remains.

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
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | see I4, U4 |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053 | |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T053 | phase 4: see I4 |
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
| Scratch directory, Port-claim directory | data-model.md:L70-76 | T043, T047, T048 | cited by section; mode 0700, symlink, owner, mode and 64-bit name checks match; which function creates a missing claim dir is unnamed (U4) |
| Fake-service locator | data-model.md:L77-79 | T045, T048 | cited; `src/` + `examples/` only, `Cargo.toml`/`Cargo.lock` not compared, matching (I1 resolved) |

**Constitution Alignment Issues:** none. The plan's Constitution Check holds. The VIII row now carries the mission 014
caveat. Red commits stay test-only and fail on assertions, nothing is skipped or weakened, and commits are signed
off. I4 is a tooling-evidence gap in phase 4, not a violation of a MUST.

**Unmapped Tasks:** none (T001 serves FR-018 and the spec's "Depends on").

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 53 (T001 to T053)
- Coverage %: 100 (26 of 26 requirements have at least one task)
- Ambiguity Count: 0 (no placeholders, no unmeasured vague attributes)
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL findings. Phases 1–3 can start once T001's preconditions hold (rename, op 004 and mission 014 on
  `main`, merged in).
- **I4 blocks phase 4 in practice**: as specified, `tdd-check.sh 4` will report `fail`, even with mission 014. Before
  phase 4, change T043, and with it the Notes, research.md R10 and plan.md § Phases/§ Risks, so that the scaffold
  holds everything HEAD's test files need from `examples/support/claims.rs`, for example a copy of the existing
  claim code. Otherwise take an operator decision for phase 4. Use a manual tasks/design edit or a `/speckit-plan`
  refinement.
- U4: name the function that creates a missing claim directory, in T043 and data-model.md. Optional, can land with
  the I4 edit.
