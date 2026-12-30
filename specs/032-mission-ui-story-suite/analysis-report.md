---
analyzed_at: 2026-12-30T22:06:17Z
input_digest: sha256:4a33bdc76176cd7345ab9068ab75ad0db62329063fc9a12e6b72e4794ef01016
critical: 0
high: 0
medium: 1
low: 11
coverage: 100
---

## Specification Analysis Report

Feature: `specs/032-mission-ui-story-suite` (tasks at 54b7d189, "close analysis gaps E1-E6 and U1-U3"). Artifacts
read: spec.md, plan.md, tasks.md, data-model.md, contracts/story-suites.md, contracts/exit-mapping.md, quickstart.md,
approvals.md and reviews/spec/check-4.md. They are checked against constitution 1.1.0. Only tasks.md changed since
the previous analysis (a8cbae34). Repository facts used: `tooling/speckit/bin/story-suites.mjs` (`MISSION_SHELL_DIRS`,
L41-42), `tooling/speckit/test/story-suites.test.mjs` (drift guard, L155-184),
`tooling/speckit/extensions/story/scripts/tdd-check.sh` (base run judged per suite) and spec 014 US1 scenario 7.
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks.

Operator note for this run: the six notes of spec check 4 (SPEC-4-01 to SPEC-4-06) are carried into tasks.md
(L26-35) and into this analysis as rows L1 to L6. SPEC-4-02's spec line "031 itself changes no tooling" (spec.md L38)
is outdated by operator decision D-1, under which 031's phase 1 flips the flag line. The tasks follow D-1 (T011,
T030). This analysis treats D-1 as binding and the spec line as stale wording, not as a conflict.

Status of the previous findings: E1, E2, E3, E5, E6, U1, U2, U3 and U4 are resolved by the tasks edit (T006, T006a,
T009, T010, T018, T030, T032, T036, T037). E4, E7 and E8 are partly resolved and remain below in narrowed form. I1
and I2 are unchanged. One new LOW (I3) comes from the U1 edit.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| E4 | Coverage | MEDIUM | spec.md SC-001 L574-575; plan.md D10 L373-374; tasks.md T023 L188-190 (T007 L99-105 now resolved) | SC-001 needs, for mission-shell `unit` as well, a fixture red commit recorded by `red.sh` with exit 1 and the matching phase passing `tdd-check`. T007 now states this for mission-ui `unit` and `perf`. T023 still says only "a browser `unit` test red and green through the mission-shell suite". T033 is FR-018's base-rule case, not SC-001's red-then-pass run. | Add to T023: "the red/green pair also recorded through `red.sh` (exit 1) and passed through `tdd-check` on a fixture phase (SC-001)". |
| E7 | Coverage | LOW | spec.md SC-005 L604-605; tasks.md Phase 3 Checkpoint L269-270, Evidence files L20-24 | The checkpoint now checks `ci.yml` and `gates/dormant.json` against the base (FR-016 covered). Two leftovers: (a) SC-005's "`grep` of the committed tree finds no absolute browser-cache path" has no step (the evidence-file check covers only measurement files); (b) `<mission base>` is not defined anywhere in tasks.md (each phase's `base.sha` is per phase). | Add the committed-tree grep to the phase 3 checkpoint, and name the mission base (e.g. phase 1's `base.sha`, which T016 also calls "this mission's base commit"). |
| E8 | Coverage | LOW | spec.md SC-004 L600-601; tasks.md T017 L142-144, T031 L213-215 (T038 L264-267 now resolved) | T038 now lists over-budget figures for the phase gate. T017 (phase 1) and T031 (phase 2) record figures but do not say that a figure above a budget is reported at their phase gates. | Add the same clause to T017 and T031, or state that T038 reports all phases' over-budget figures. |
| I1 | Inconsistency | LOW | tasks.md T027 L198-199 vs T028 L200 | T027 (a probe, no test file) sits under "Tests (red commit)" with a `[P]` marker, but T028 commits only T018-T026 and T031 writes its result. | Move T027 to the implementation section before T031, or note that it is not part of the red commit. |
| I2 | Inconsistency | LOW | plan.md L10 vs approvals.md (spec and plan approved 2026-12-30T21:57:39Z) | The plan's input line still says "the spec re-gate is pending". The spec re-approval and plan approval are recorded. | Update the wording when plan.md is next edited. No implementation impact. |
| I3 | Inconsistency | LOW | tasks.md T018 L167-168 vs L172-173 | T018 opens with "with the flag read from the constant, off and on", and closes with "Flag-on cases call the selection with the flag passed as a parameter (the constant is its default)". The second sentence is the intended seam (U1); the first still reads as if the constant itself were switched. | Reword the opening to "with the flag off (the constant's default) and on (passed as a parameter)". |
| L1 | Underspecification | LOW | spec.md SC-003 L591-594; plan.md D5; tasks.md L27-28, T006, T020 | Carried SPEC-4-01: the runner checks of fork PLAN-ARCHITECTURE-2-004 are in the spec only in SC-003, in terms the spec does not define. plan.md D5, data-model.md L18-22 and contracts/story-suites.md define them; T006 and T020 now test all of them. | None needed for implementation. A later spec edit may name the checks in an FR. |
| L2 | Inconsistency | LOW | spec.md Context L37-38 vs D-1 L70-75 and FR-012 L482-484; tasks.md L29-30, T011, T030; plan.md "Interface for 031" L431-452 | Carried SPEC-4-02: "031 itself changes no tooling" is outdated. Under operator decision D-1, 031's phase 1 flips `BROWSER_SELECTS_SOURCE`. Plan, contracts, quickstart and tasks follow D-1 consistently. | None for implementation. When the spec is next edited, add "except the transition-flag line (D-1)" at L38. |
| L3 | Coverage | LOW | spec.md FR-008 L453-454; tasks.md L31, T025 L193-194, T022 | Carried SPEC-4-03: the "gate self-tests not run, logged" case when `gates/**` is untouched is in no US5 scenario or SC-003 case. T025 tests it (and T022 tests the `STORY_TEST_NODE_FILES` variant). | Covered by tasks. No action. |
| L4 | Inconsistency | LOW | spec.md US6 L291-292; plan.md D9 L360 and "Effect on other lanes" L428; tasks.md L32, T038 L265 | Carried SPEC-4-04: the worktree count is N + 3 with a scaffold and N + 2 without. Spec and plan say N + 3 only. T038 records which applies. | Covered by T038. Spec/plan wording can follow at the next edit. |
| L5 | Underspecification | LOW | spec.md FR-013 L496, US6 scenario 2, SC-004 L602-603; tasks.md L33-34, T031 L213-215, T038 L266-267 | Carried SPEC-4-05: while #203 is open, mission-shell `unit` cannot start on the real tree. T031 measures the fixture, and T031/T038 record the real tree as "not started (#203)" with the cause, not as a time against the 60 s budget. | Covered by tasks. Report it at the phase gate under SC-004 (see E8). |
| L6 | Underspecification | LOW | spec.md Key Entities L561-568; data-model.md, contracts/story-suites.md; tasks.md L35 | Carried SPEC-4-06: Key Entities omit the transition flag and the gate self-tests. data-model.md and the contracts carry both. | None for implementation. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit-contract-unchanged | Yes | T002, T010, T019, T029 | extension to base rule via FR-018 |
| FR-002 mission-ui-suite-unit-then-perf | Yes | T002, T007, T010 | suite id decision in contracts/story-suites.md |
| FR-003 mission-shell-unit-third-tool | Yes | T019, T021, T023, T029, T030 | `STORY_TEST_SVELTE_ONLY` removed in T029/T030 |
| FR-004 offline-browser-from-cache | Yes | T001, T004, T009, T012, T013 | package configs untouched (out-of-scope list) |
| FR-005 browser-failure-is-2 | Yes | T001, T002, T007, T009 | disconnect probe in T007 |
| FR-006 missing-package-is-2 | Yes | T002, T010, T016 | real-tree evidence once, T016 |
| FR-007 no-stand-in | Yes | T005 | |
| FR-008 selection-mapping | Yes | T003, T011, T012, T018, T024, T025, T030 | drift guard extended in T018 |
| FR-009 no-shared-state-no-retry | Yes | T007, T010 | concurrency run in T007 |
| FR-010 clear-caller-vars | Yes | T004, T010, T012, T013 | |
| FR-011 result-file-browser-tools | Yes | T002, T009, T010 | data-model.md fields cited in T009/T010 |
| FR-012 browser-selected-by-own-tests | Yes | T003, T006, T011, T012, T018, T030 | flag as selection parameter (T018/T030) |
| FR-013 cost-measured | Yes | T017, T031, T038 | |
| FR-014 spec-014-and-docs-amended | Yes | T014, T029, T037, T043 | |
| FR-015 sync-and-tests-first | Yes | T006a, T015, T030, T036, T037 | phase 3 sync now in T037 |
| FR-016 ci-untouched | Yes | Phase 3 checkpoint | checkpoint step, not a numbered task; out-of-scope list |
| FR-017 workspace-deep-red | Yes | T039, T040, T042, T043 | |
| FR-018 relative-module-red-browser-gates | Yes | T032, T033, T034, T036 | TS2307 for mission-shell in T032/T036 |
| SC-001 red-and-pass-per-browser-project | Yes | T007, T008, T023, T028 | mission-shell `unit` `red.sh` + `tdd-check` not explicit (E4) |
| SC-002 missing-package-fixture-and-evidence | Yes | T002, T005, T016 | |
| SC-003 every-new-mapping-tested | Yes | T001-T007, T018-T026, T032 | all D5 runner checks now in T006/T020 |
| SC-004 cost-recorded-and-reported | Yes | T017, T031, T038 | gate reporting only in T038 (E8) |
| SC-005 no-abs-path-sync-ci-identical | Yes | T001, T015, T030, Phase 3 checkpoint | committed-tree grep missing (E7) |
| SC-006 workspace-deep-fixtures | Yes | T039, T040 | |
| SC-007 no-0-or-1-without-run | Yes | T002, T006 | no-browser shape and no-tool-ran cases |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `RunnerEnvironment.STORY_BROWSER_CACHE` | data-model.md L7 | T009, T010, T012, T013 | cited in T009 and T010; agrees (only default `PLAYWRIGHT_BROWSERS_PATH`, logged by name) |
| `RunnerEnvironment.STORY_TEST_BROWSER` | data-model.md L8 | T010, T012 | cited in T010 and T006; enum agrees with T006 |
| `RunnerEnvironment.STORY_TEST_BROWSER_SKIPPED` | data-model.md L9 | T010, T012 | cited in T010; reasons agree with T003 |
| `RunnerEnvironment.STORY_TEST_GATES` | data-model.md L10 | T029, T030 | cited in T030; no contradiction |
| `RunResult.browser.started` | data-model.md L36 | T009, T010, T036 | cited in T009 and T010 |
| `RunResult.browser.cause` | data-model.md L36, L54 | T009, T010 | cited in T009 and T010; causes in T001 agree |
| `RunResult.browser.pinned` / `.launched` | data-model.md L36, L54-55 | T009, T010 | cited in T009 and T010; "build numbers, never paths" agrees with T001 |
| `RunResult.tools.<tool>.unhandled` | data-model.md L38-39, L52-53 | T010, T036 | cited in T010 ("as an array"); agrees with T002/T032/T036 |
| `RunResult.tools.<tool>.exit` / `.files` / `.outside` | data-model.md L38-39 | T010 | cited in T010 |
| `RunResult.files.<file>.signals` (`disconnected`, `missing-package`) | data-model.md L38, L56 | T010 | cited in T010; agrees with T002 |
| verdict keys `<suite>.<tool>` | data-model.md L57-58 | T010, T030, T036 | cited in T010; agrees with T002, T032 |

**Constitution Alignment Issues:** none. Every phase starts with a red commit of tests only (VIII), and T006a now makes
the red runs fail on assertions, not on a missing module. Source-only, shared-input-only, gates-not-run and hand-run
omissions are all logged, never silent (VIII). Evidence and measurements are redacted, including the cache path (VII).
`perf` ceilings are unchanged and no run is retried (IX). `ci.yml` and `gates/dormant.json` are left alone and now
checked at the phase 3 checkpoint (quality gates). 031 flipping the flag line is operator decision D-1, recorded with
the operator's id.

**Unmapped Tasks:** none. T008, T028, T035 and T041 are red-commit tasks. T006a is a red-test convention for every
phase (FR-015, constitution VIII), not a file of its own. T015 is the sync task. T027 is a probe for T031 (I1).

**Metrics:**

- Total Requirements: 25 (18 FR, 7 SC)
- Total Tasks: 45 (T001-T044 and T006a)
- Coverage % (requirements with >=1 task): 100 (25 of 25; FR-016 through the phase 3 checkpoint step)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL and no HIGH finding. `/speckit-implement` phase 1 may proceed.
- MEDIUM, worth a one-line tasks edit before phase 2's red commit: E4 (T023: `red.sh` + `tdd-check` for mission-shell
  `unit`, SC-001).
- LOW: optional (E7, E8, I1, I2, I3). L1-L6 are the carried spec-check-4 notes. The spec wording of L2 (SPEC-4-02),
  L4 and L6 can follow at the next spec edit. Per the operator note, D-1 governs.
- Suggested command: edit tasks.md by hand for E4 (and E7/E8/I3 if wanted), then re-run `/speckit-squad-analyze`.
  No `/speckit-specify` or `/speckit-plan` change is required.
