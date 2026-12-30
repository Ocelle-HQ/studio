---
analyzed_at: 2026-12-30T22:02:27Z
input_digest: sha256:37446869698887c94bffa05bad95e855e75395a5fccb6132ea910677cd827e87
critical: 0
high: 3
medium: 6
low: 11
coverage: 96
---

## Specification Analysis Report

Feature: `specs/032-mission-ui-story-suite` (tasks at 4e10b682). Artifacts read: spec.md, plan.md, tasks.md,
data-model.md, contracts/story-suites.md, contracts/exit-mapping.md, quickstart.md, approvals.md and
reviews/spec/check-4.md. They are checked against constitution 1.1.0. Repository facts used: the current
`tooling/speckit/bin/story-suites.mjs`, `tooling/speckit/extensions/story/story-config.yml` (`test_pathspec`),
`package.json` (`test:scripts`, `test:story-flow`), `tooling/speckit/test/story-suites.test.mjs` (drift guard) and
spec 014 US1 scenario 7. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks.

Operator note for this run: the six notes of spec check 4 (SPEC-4-01 to SPEC-4-06) are carried into tasks.md
(L26-35) and into this analysis as rows L1 to L6. SPEC-4-02's spec line "031 itself changes no tooling" is outdated
by operator decision D-1, under which 031's phase 1 flips the flag line. The tasks follow D-1 (T011, T030). This
analysis treats D-1 as binding and the spec line as stale wording, not as a conflict.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| E1 | Coverage | HIGH | spec.md SC-003 L591-595; plan.md D5 L277-283 ("Each check has an SC-003 test"); data-model.md L18-21; tasks.md T006 L89-93, T020 L166-169, T010 L110-113 | Two runner checks have no test task: (a) SC-003's "a required browser package named in neither variable in a flow run" (D5: a required `mission-ui` named in neither `STORY_TEST_BROWSER` nor `STORY_TEST_BROWSER_SKIPPED`); (b) D5's "a malformed `STORY_TEST_BROWSER_SKIPPED` line". T010 still implements both. T006 also says "a malformed `STORY_TEST_BROWSER` entry", while D5, SC-003 and data-model say "unknown `<suite>:<tool>`". In a test-first feature (constitution VIII), a check that is built without a red test lacks the evidence the plan promises. | Add (a) and (b) to T006's red tests, and word T006's first case as "an unknown `<suite>:<tool>` in `STORY_TEST_BROWSER`". |
| E2 | Coverage | HIGH | data-model.md "Runner environment" L7-10; tasks.md T009 L105-108, T010 L110-113, T012 L118-121, T030 L195-198 | Constrained fields of the runner environment have no explicit `data-model.md` + field citation in any implementing task. These are `STORY_BROWSER_CACHE` (only default `PLAYWRIGHT_BROWSERS_PATH`; logged by name, never by value), `STORY_TEST_BROWSER` (enum `mission-ui:unit`, `mission-ui:perf`, `mission-shell:unit`), `STORY_TEST_BROWSER_SKIPPED` (reason enum `source-only` / `shared input only`) and `STORY_TEST_GATES` (`1` or empty). T010's "result file additions (data-model.md)" is a generic document reference and does not count. No task-stated constraint contradicts data-model.md. | In T010, T012 and T030, cite e.g. "data-model.md Runner environment `STORY_TEST_BROWSER_SKIPPED` (reason enum)" for each variable each task implements. |
| E3 | Coverage | HIGH | data-model.md "Run result file additions" L36-57; tasks.md T009 L105-108, T010 L110-113, T036 L237-239 | Constrained fields of the run result have no explicit `data-model.md` + field citation in an implementing task. These are `browser.cause` (enum `null`, `no-browser`, `launch-failed`, `disconnected`), `browser.pinned`/`browser.launched` (build numbers, never paths), `tools.<tool>.unhandled` (array, required; a reader refuses missing or non-array), file signal `disconnected`, and verdict keys `<suite>.<tool>`. T009 lists `{started, pinned, launched, cause}` and T036 says "`unhandled` must be an array", which agree with data-model.md but do not cite it. Test tasks T002 and T032 do not count. | Add the data-model.md field citations to T009, T010 and T036. |
| E4 | Coverage | MEDIUM | spec.md SC-001 L574-575, US1 Independent Test L119-120; plan.md D10 L373-374; tasks.md T007 L94-99, T023 L175-177 | SC-001 needs, per browser project, `red.sh` recording exit 1 and the matching phase passing `tdd-check`. D10 budgets "SC-001's three red-then-green" real-browser `tdd-check` fixture runs. T007 and T023 say only "red and green" runner results, and no task names a `red.sh` + `tdd-check` fixture run for mission-ui `unit`, mission-ui `perf` or mission-shell `unit`. (T033 covers only FR-018's base-rule case.) | State in T007 (mission-ui `unit`, `perf`) and T023 (mission-shell `unit`) that each red/green pair runs through `red.sh` and `tdd-check` and asserts exit 1 and `pass`. |
| E5 | Coverage | MEDIUM | spec.md US8 scenario 3 L372-374, FR-018 L551-552, SC-003 L595-596; plan.md D7 L311-312; tasks.md T032 L223-227, T036 L237-239 | FR-018's mission-shell `unit` accepted case requires svelte-check's TS2307 for the same import to count too, so that the mission-shell suite counts as 1 (SC-003: "with svelte-check's TS2307 counted for the mission-shell case"). Neither T032 (tests) nor T036 (implementation) mentions TS2307 or a failed `unit` assertion counting as red for svelte-check's conditions. | Add to T032 a `mission-shell.unit` accepted case whose recorded result also holds the TS2307 diagnostic, with the suite counting 1. Name the TS2307 rule in T036. |
| E6 | Coverage | MEDIUM | spec.md FR-008 L457-458; plan.md D3 L179 vs L223-224; tasks.md T003, T018 | FR-008 says "the drift test that holds the mission-shell owned set to the manifests MUST cover the new mapping". The plan says both "`owners()` and the drift test stay as they are" (L179) and "The drift test covers the mapping" (L223-224). No task names the drift guard (`story-suites.test.mjs` "drift guard", L155-180). | Add to T003/T018 (and T011/T030) an explicit step that extends or asserts the drift guard for the mission-ui browser test set and the `gates/` owner, or record in the tasks why the unchanged guard already meets FR-008. |
| U1 | Underspecification | MEDIUM | tasks.md T018 L157-162; plan.md D3 L185-186, Phasing L547-548 | T018 tests the flag-on cases (US5 9-11) "with the flag read from the constant, off and on". But `BROWSER_SELECTS_SOURCE` is a committed `false` constant, "the only place it lives". No task says how a test exercises the flag-on rules without editing that line, for example a `select()` option defaulted from the constant. An environment override would contradict "the only place it lives". | Name the seam in T018/T030, e.g. `select(paths, { browserSelectsSource })` defaulting to the constant, plus one test that asserts the constant's committed value is `false`. |
| U2 | Underspecification | MEDIUM | tasks.md T001 L60, T008 L100-101, Phase 1 Red evidence L51-52; spec 014 US1 scenario 7 (a red commit's missing relative module is 2, never 1) | Phase 1's red tests target `tooling/speckit/bin/story-browser.mjs`, which does not exist at the red commit. A static import of it gives `ERR_MODULE_NOT_FOUND`, which `red.sh` records as 2, not the exit 1 that T008 requires. No phase has a scaffold commit. The repository's practice is a guarded dynamic import (`story-suites.test.mjs` L23: `await import(...).catch(() => ({}))`), but no task says so. | State in T001 (and in any phase-1 to phase-4 test that imports a module not yet written) that the module is loaded by a guarded dynamic import, so its absence is an assertion failure. Or add a scaffold task. |
| U3 | Underspecification | MEDIUM | plan.md D5 L281-283; data-model.md L20-21; tasks.md T010 L110-113 (phase 1), T020 L166-167 (phase 2) | D5 replaces `STORY_TEST_SVELTE_ONLY` with `STORY_TEST_BROWSER` and `STORY_TEST_BROWSER_SKIPPED` in the list that `STORY_TEST_NODE_FILES` refuses. Both variables arrive in phase 1, but the only test is T020 in phase 2, "refused with flow variables as before". Either phase 1 builds the refusal without a red test, or phase 1 leaves `STORY_TEST_NODE_FILES` + `STORY_TEST_BROWSER` unrefused until phase 2. | Put the refusal of the two phase-1 variables in T006 (phase 1). Make T020 cover `STORY_TEST_GATES` and name the variables. |
| E7 | Coverage | LOW | spec.md FR-016 L509-512, SC-005 L604-605; tasks.md "Out of scope" L297-300 | FR-016 and SC-005's "`ci.yml` and `gates/dormant.json` byte-identical to `main` at the base" have no task that checks them. They appear only as an out-of-scope list. | Add a final-checkpoint step (e.g. `git diff --exit-code <base> -- .github/workflows/ci.yml gates/dormant.json`) and the committed-tree grep for an absolute cache path. |
| E8 | Coverage | LOW | spec.md SC-004 L600-601; tasks.md T017, T031, T038 | SC-004 passes only if every figure above a budget is reported to the operator at the phase gate. The measurement tasks record figures "against SC-004's targets" but none says the over-budget figures go into the phase-gate report. | Add "list every figure above its budget in the phase-gate summary" to T017, T031 and T038. |
| U4 | Underspecification | LOW | tasks.md T037 L241-246; plan.md Phasing L573-574 | T037 changes the story-config prose in phase 3, but phase 3 has no sync task for `.specify/extensions/story/story-config.yml`, unlike T015 and T030. The checkpoint's sync-check would catch it. | Add "sync the `.specify` copy; sync-check exits 0" to T037. |
| I1 | Inconsistency | LOW | tasks.md T027 L185-186 vs T028 L187 | T027 (a probe, no test file) sits under "Tests (red commit)" with a `[P]` marker, but T028 commits only T018-T026 and T031 writes its result. | Move T027 to the implementation section before T031, or note that it is not part of the red commit. |
| I2 | Inconsistency | LOW | plan.md L10 vs approvals.md (spec and plan approved 2026-12-30T21:57:39Z) | The plan's input line still says "the spec re-gate is pending". The spec re-approval and plan approval are recorded. | Update the wording when plan.md is next edited. No implementation impact. |
| L1 | Underspecification | LOW | spec.md SC-003 L591-594; plan.md D5; tasks.md L27-28, T006, T020 | Carried SPEC-4-01: the runner checks of fork PLAN-ARCHITECTURE-2-004 are in the spec only in SC-003, in terms the spec does not define. plan.md D5 and contracts/story-suites.md define them, and T006/T020 test them (see E1 for the two that are missing). | None needed for implementation. A later spec edit may name the checks in an FR. |
| L2 | Inconsistency | LOW | spec.md Context L37-38 vs D-1 L70-75 and FR-012 L482-484; tasks.md L29-30, T011, T030; plan.md "Interface for 031" L444-452 | Carried SPEC-4-02: "031 itself changes no tooling" is outdated. Under operator decision D-1, 031's phase 1 flips `BROWSER_SELECTS_SOURCE`. Plan, contracts, quickstart and tasks follow D-1 consistently. | None for implementation. When the spec is next edited, add "except the transition-flag line (D-1)" at L38. |
| L3 | Coverage | LOW | spec.md FR-008 L453-454; tasks.md L31, T025 L180-181, T022 | Carried SPEC-4-03: the "gate self-tests not run, logged" case when `gates/**` is untouched is in no US5 scenario or SC-003 case. T025 tests it (and T022 tests the `STORY_TEST_NODE_FILES` variant). | Covered by tasks. No action. |
| L4 | Inconsistency | LOW | spec.md US6 L291-292; plan.md D9 L360 and "Effect on other lanes" L428; tasks.md L32, T038 L248 | Carried SPEC-4-04: the worktree count is N + 3 with a scaffold and N + 2 without. Spec and plan say N + 3 only. T038 records which applies. | Covered by T038. Spec/plan wording can follow at the next edit. |
| L5 | Underspecification | LOW | spec.md FR-013 L496, US6 scenario 2, SC-004 L602-603; tasks.md L33-34, T031 L199-201, T038 L249-250 | Carried SPEC-4-05: while #203 is open, mission-shell `unit` cannot start on the real tree. T031 measures the fixture, and T031/T038 record the real tree as "not started (#203)" with the cause, not as a time against the 60 s budget. | Covered by tasks. Report it at the phase gate under SC-004 (see E8). |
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
| FR-008 selection-mapping | Yes | T003, T011, T012, T018, T024, T025, T030 | drift guard not named (E6) |
| FR-009 no-shared-state-no-retry | Yes | T007, T010 | concurrency run in T007 |
| FR-010 clear-caller-vars | Yes | T004, T010, T012, T013 | |
| FR-011 result-file-browser-tools | Yes | T002, T010 | field citations missing (E3) |
| FR-012 browser-selected-by-own-tests | Yes | T003, T006, T011, T012, T018, T030 | flag-on seam (U1) |
| FR-013 cost-measured | Yes | T017, T031, T038 | |
| FR-014 spec-014-and-docs-amended | Yes | T014, T029, T037, T043 | |
| FR-015 sync-and-tests-first | Yes | T015, T030, T036 | phase 3 prose sync (U4) |
| FR-016 ci-untouched | No | (none) | constraint only; out-of-scope list (E7) |
| FR-017 workspace-deep-red | Yes | T039, T040, T042, T043 | |
| FR-018 relative-module-red-browser-gates | Yes | T032, T033, T034, T036 | TS2307 for mission-shell (E5) |
| SC-001 red-and-pass-per-browser-project | Yes | T007, T008, T023, T028 | `red.sh` + `tdd-check` not explicit (E4) |
| SC-002 missing-package-fixture-and-evidence | Yes | T002, T005, T016 | |
| SC-003 every-new-mapping-tested | Yes | T001-T007, T018-T026, T032 | two runner checks untested (E1) |
| SC-004 cost-recorded-and-reported | Yes | T017, T031, T038 | gate reporting (E8) |
| SC-005 no-abs-path-sync-ci-identical | Yes | T001, T015, T030 | ci.yml/dormant.json check missing (E7) |
| SC-006 workspace-deep-fixtures | Yes | T039, T040 | |
| SC-007 no-0-or-1-without-run | Yes | T002, T006 | no-browser shape and no-tool-ran cases |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `RunnerEnvironment.STORY_BROWSER_CACHE` | data-model.md L7 | T009, T010, T012, T013 | no citation (E2); T001/T004 agree (only default `PLAYWRIGHT_BROWSERS_PATH`, logged by name) |
| `RunnerEnvironment.STORY_TEST_BROWSER` | data-model.md L8 | T010, T012 | no citation (E2); no contradiction |
| `RunnerEnvironment.STORY_TEST_BROWSER_SKIPPED` | data-model.md L9 | T010, T012 | no citation (E2); reasons agree with T003 |
| `RunnerEnvironment.STORY_TEST_GATES` | data-model.md L10 | T029, T030 | no citation (E2); no contradiction |
| `RunResult.browser.cause` | data-model.md L36, L54 | T009, T010 | no citation (E3); causes in T001 agree |
| `RunResult.browser.pinned` / `.launched` | data-model.md L36, L54-55 | T009, T010 | no citation (E3); "build numbers, never paths" agrees with T001 |
| `RunResult.tools.<tool>.unhandled` | data-model.md L38-39, L52-53 | T010, T036 | no citation (E3); array rule agrees with T002/T032/T036 |
| `RunResult.files.<file>.signals` (`disconnected`) | data-model.md L56 | T010 | no citation (E3); agrees with T002 |
| verdict keys `<suite>.<tool>` | data-model.md L57-58 | T030, T036 | no citation (E3); agrees with T002, T032 |

**Constitution Alignment Issues:** none at CRITICAL. Every phase starts with a red commit of tests only (VIII).
Source-only, shared-input-only, gates-not-run and hand-run omissions are all logged, never silent (VIII). Evidence and
measurements are redacted, including the cache path (VII). `perf` ceilings are unchanged and no run is retried (IX).
`ci.yml` and `gates/dormant.json` are left alone (quality gates). 031 flipping the flag line is operator decision D-1,
recorded with the operator's id. E1 and U3 would become a VIII problem if the untested checks were built as written.
Close them before phase 1's red commit.

**Unmapped Tasks:** none. T008, T028, T035 and T041 are red-commit tasks. T015 is the sync task. T027 is a probe
for T031 (I1).

**Metrics:**

- Total Requirements: 25 (18 FR, 7 SC)
- Total Tasks: 44 (T001-T044)
- Coverage % (requirements with >=1 task): 96 (24 of 25; FR-016 is a constraint with no task)
- Ambiguity Count: 3 (U1, U2, U3)
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL issue. The three HIGH findings are task-list gaps, and none blocks the design. Resolve them in tasks.md
  before `/speckit-implement` phase 1: add E1's two runner-check tests to T006, and add the data-model.md field
  citations of E2/E3 to T009, T010, T012, T030 and T036.
- MEDIUM, worth fixing in the same tasks edit: E4 (`red.sh` + `tdd-check` for SC-001 in T007/T023), E5 (TS2307 in
  T032/T036), E6 (drift guard), U1 (flag-on seam), U2 (guarded import of not-yet-written modules), U3 (move the
  `STORY_TEST_NODE_FILES` refusal of the phase-1 variables into T006).
- LOW: optional (E7, E8, U4, I1, I2). L1-L6 are the carried spec-check-4 notes. The spec wording of L2 (SPEC-4-02),
  L4 and L6 can follow at the next spec edit. Per the operator note, D-1 governs.
- Suggested command: edit tasks.md by hand (or re-run `/speckit-tasks`) for E1-E6 and U1-U3, then re-run
  `/speckit-squad-analyze`. No `/speckit-specify` or `/speckit-plan` change is required.
