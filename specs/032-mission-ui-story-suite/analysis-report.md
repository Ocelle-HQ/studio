---
analyzed_at: 2026-12-30T22:17:57Z
input_digest: sha256:6522d834e550c8493425625b8b80380a738121255629c929a58a407202c81016
critical: 0
high: 0
medium: 0
low: 8
coverage: 100
---

## Specification Analysis Report

Feature: `specs/032-mission-ui-story-suite` (tasks at 2356c138, "fold analysis E4, E7, E8, I1, I3 and ARCH-001 to
ARCH-005 into 032 tasks"). Artifacts read: spec.md, plan.md, tasks.md, data-model.md, contracts/story-suites.md,
contracts/exit-mapping.md, quickstart.md, approvals.md, reviews/spec/check-4.md and
reviews/execution/architecture-1.json. They are checked against constitution 1.1.0. Only tasks.md changed since the
previous analysis (dd478774); spec, plan, data-model, contracts and quickstart are unchanged, so their line references
below are the same as in that analysis. Repository facts used: `tooling/speckit/bin/lib/phase-paths.mjs` (task first
lines only, `TASK_LINE` L22; feature records under `specs/` and `ops/` dropped, L16),
`.specify/extensions/story/scripts/base.sh` (writes `reviews/phase-N/base.sha`, L9-20), and
`node tooling/speckit/bin/route-implementer.mjs N` for N = 1..4 (exit 0, rule `unmatched`, nothing written).
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks.

Operator note for this run: the six notes of spec check 4 (SPEC-4-01 to SPEC-4-06) are carried into tasks.md
(L26-35) and into this analysis as rows L1 to L6. SPEC-4-02's spec line "031 itself changes no tooling" (spec.md L38)
is outdated by operator decision D-1, under which 031's phase 1 flips the flag line. The tasks follow D-1 (T011,
T030). This analysis treats D-1 as binding and the spec line as stale wording, not as a conflict.

Status of the previous findings:

- E4 resolved: T023 (L195-198) now records the mission-shell `unit` red/green pair through `red.sh` (exit 1) and
  passes it through `tdd-check` on a fixture phase (SC-001).
- E7 resolved: the phase 3 checkpoint (L285-289) defines the mission base as `reviews/phase-1/base.sha` (the file
  `base.sh` writes) and adds a `git grep -nF` of the committed tree for the expanded cache path. Together with the
  evidence-file rule (L20-24), this covers SC-005's "no absolute browser-cache path".
- E8 resolved: T017 (L148) and T031 (L229-230) now list any figure above a SC-004 target for the phase gate, as T038
  does.
- I1 resolved: T027 is in the implementation section (L224-226), marked as not part of the red commit, and phase 2's
  Test-first line (L164-165) says the same. It now sits after T030 out of numeric order, with "done before T031"
  stated, so execution order is clear.
- I3 resolved: T018 opens with "flag off (the constant's default) and on (passed as a parameter)" (L173-174).
- I2 unchanged (plan.md not edited).
- Architecture receipt 1 notes, all folded in: ARCH-001 into T006a (L98-101). ARCH-002 by first-line paths (T007,
  T012, T013, T014, T023, T030, T037, T043) and T025's `gates/**` wording moved off its first line;
  `route-implementer.mjs` now lists phase 1 with `package.json`, `story-config.yml`, `story-browser-real.test.mjs` and
  `fixtures/vitest-browser/**`, phase 2 with `common.sh` and the `.specify` copies and without `gates/**`, and phase 3
  with `docs/ci.md`, `docs/development-workflow.md` and `story-config.yml` (spec 014 paths are dropped by design as
  feature records). ARCH-003 into T018 (L180-181) and T030 (L216-217). ARCH-004 into T030 (L221-222), consistent with
  plan D9 "story-config prose changes with `test_pathspec` (phases 1 and 2)" (plan.md L330-331) and plan § Phasing
  phase 2 paths. ARCH-005 into T030 (L217-219), consistent with plan R-05 (L471-474).
- One new LOW (I4), made visible by the ARCH-002 first-line edit.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I2 | Inconsistency | LOW | plan.md L10 vs approvals.md (spec and plan approved 2026-12-30T21:57:39Z) | The plan's input line still says "the spec re-gate is pending". The spec re-approval and the plan approval are recorded. | Update the wording when plan.md is next edited. No implementation impact. |
| I4 | Inconsistency | LOW | plan.md § Phasing phase 1 paths L533-541 vs tasks.md T013 L135-137 (and tasks.md L11-12, plan.md D10 L384-387) | Tasks extend `tooling/speckit/test/lib/story-env.mjs` in phase 1 (T013 names it on its first line, so the derived phase 1 paths include it), and plan D10 describes the extension. Plan § Phasing's phase 1 path list does not name the file. | None for implementation (tasks and D10 agree). Add the path to plan § Phasing phase 1 when plan.md is next edited. |
| L1 | Underspecification | LOW | spec.md SC-003 L591-594; plan.md D5; tasks.md L27-28, T006 L89-95, T020 L186-189 | Carried SPEC-4-01: the runner checks of fork PLAN-ARCHITECTURE-2-004 appear in the spec only in SC-003, in terms the spec does not define. plan.md D5, data-model.md L18-22 and contracts/story-suites.md define them, and T006 and T020 test all of them. | None needed for implementation. A later spec edit may name the checks in an FR. |
| L2 | Inconsistency | LOW | spec.md Context L37-38 vs D-1 L70-75 and FR-012 L482-484; tasks.md L29-30, T011 L127-130, T030 L214-223; plan.md "Interface for 031" L431-455 | Carried SPEC-4-02: "031 itself changes no tooling" is outdated. Under operator decision D-1, 031's phase 1 flips `BROWSER_SELECTS_SOURCE`. Plan, contracts, quickstart and tasks follow D-1 consistently. | None for implementation. When the spec is next edited, add "except the transition-flag line (D-1)" at L38. |
| L3 | Coverage | LOW | spec.md FR-008 L453-454; tasks.md L31, T025 L201-202, T022 L193-194 | Carried SPEC-4-03: no US5 scenario or SC-003 case covers "gate self-tests not run, logged" when `gates/**` is untouched. T025 tests it, and T022 tests the `STORY_TEST_NODE_FILES` variant. | Covered by tasks. No action. |
| L4 | Inconsistency | LOW | spec.md US6 L291-292; plan.md D9 L360 and "Effect on other lanes" L428; tasks.md L32, T038 L280-283 | Carried SPEC-4-04: the worktree count is N + 3 with a scaffold and N + 2 without. Spec and plan say only N + 3. T038 records which one applies. | Covered by T038. The spec and plan wording can follow at the next edit. |
| L5 | Underspecification | LOW | spec.md FR-013 L496, US6 scenario 2, SC-004 L602-603; tasks.md L33-34, T031 L227-230, T038 L280-283 | Carried SPEC-4-05: while #203 is open, mission-shell `unit` cannot start on the real tree. T031 measures the fixture, and T031 and T038 record the real tree as "not started (#203)" with the cause, not as a time against the 60 s budget. Both now report over-target figures at the phase gate. | Covered by tasks. No action. |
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
| FR-008 selection-mapping | Yes | T003, T011, T012, T018, T024, T025, T030 | drift guard extended in T018; story-config prose in T012/T030 |
| FR-009 no-shared-state-no-retry | Yes | T007, T010 | concurrency run in T007 |
| FR-010 clear-caller-vars | Yes | T004, T010, T012, T013 | |
| FR-011 result-file-browser-tools | Yes | T002, T009, T010 | data-model.md fields cited in T009/T010 |
| FR-012 browser-selected-by-own-tests | Yes | T003, T006, T011, T012, T018, T030 | flag only on exported `select()`, CLI follows the constant (T018/T030) |
| FR-013 cost-measured | Yes | T017, T031, T038 | |
| FR-014 spec-014-and-docs-amended | Yes | T014, T029, T037, T043 | |
| FR-015 sync-and-tests-first | Yes | T006a, T015, T030, T036, T037 | |
| FR-016 ci-untouched | Yes | Phase 3 checkpoint | checkpoint step against `reviews/phase-1/base.sha`; out-of-scope list |
| FR-017 workspace-deep-red | Yes | T039, T040, T042, T043 | |
| FR-018 relative-module-red-browser-gates | Yes | T032, T033, T034, T036 | TS2307 for mission-shell in T032/T036 |
| SC-001 red-and-pass-per-browser-project | Yes | T007, T008, T023, T028 | `red.sh` + `tdd-check` explicit for all three projects |
| SC-002 missing-package-fixture-and-evidence | Yes | T002, T005, T016 | |
| SC-003 every-new-mapping-tested | Yes | T001-T007, T018-T026, T032 | all D5 runner checks in T006/T020 |
| SC-004 cost-recorded-and-reported | Yes | T017, T031, T038 | over-target figures listed at every phase gate |
| SC-005 no-abs-path-sync-ci-identical | Yes | T001, T015, T030, Phase 3 checkpoint | committed-tree grep and mission base now defined |
| SC-006 workspace-deep-fixtures | Yes | T039, T040 | |
| SC-007 no-0-or-1-without-run | Yes | T002, T006 | no-browser shape and no-tool-ran cases |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `RunnerEnvironment.STORY_BROWSER_CACHE` | data-model.md L7 | T009, T010, T012, T013 | cited in T009 (L114) and T010 (L123-124); agrees (only default `PLAYWRIGHT_BROWSERS_PATH`, logged by name) |
| `RunnerEnvironment.STORY_TEST_BROWSER` | data-model.md L8 | T010, T012 | cited in T010 and T006; enum agrees with T006 |
| `RunnerEnvironment.STORY_TEST_BROWSER_SKIPPED` | data-model.md L9 | T010, T012 | cited in T010; reasons agree with T003 |
| `RunnerEnvironment.STORY_TEST_GATES` | data-model.md L10 | T029, T030 | cited in T030 (L220-221); no contradiction |
| `RunResult.browser.started` | data-model.md L36 | T009, T010, T036 | cited in T009 and T010 |
| `RunResult.browser.cause` | data-model.md L36, L54 | T009, T010 | cited in T009 and T010; causes in T001 agree |
| `RunResult.browser.pinned` / `.launched` | data-model.md L36, L54-55 | T009, T010 | cited in T009 and T010; "build numbers, never paths" agrees with T001 |
| `RunResult.tools.<tool>.unhandled` | data-model.md L38-39, L52-53 | T010, T036 | cited in T010 ("as an array"); agrees with T002, T032 and T036 |
| `RunResult.tools.<tool>.exit` / `.files` / `.outside` | data-model.md L38-39 | T010 | cited in T010 |
| `RunResult.files.<file>.signals` (`disconnected`, `missing-package`) | data-model.md L38, L56 | T010 | cited in T010; agrees with T002 |
| verdict keys `<suite>.<tool>` | data-model.md L57-58 | T010, T030, T036 | cited in T010; agrees with T002, T032 |

**Constitution Alignment Issues:** none. Every phase starts with a red commit of tests only (VIII). T006a now also
keeps module-not-found text out of the red output, so `red.sh` records 1, not 2 (ARCH-001). Source-only,
shared-input-only, gates-not-run and hand-run omissions are all logged, never silent (VIII). Evidence and measurements
are redacted, including the cache path, and the committed tree is grepped for it (VII). `perf` ceilings are unchanged
and no run is retried (IX). `ci.yml` and `gates/dormant.json` are left alone and checked against the mission base at
the phase 3 checkpoint (quality gates). The transition flag has one switch only: the tracked constant, with no CLI
option or environment variable (T030). 031 flipping it is operator decision D-1, recorded with the operator's id.

**Unmapped Tasks:** none. T008, T028, T035 and T041 are red-commit tasks. T006a is a red-test convention for every
phase (FR-015, constitution VIII), not a file of its own. T015 is the sync task. T027 is the gate self-test probe
recorded by T031 (FR-013, plan D11).

**Metrics:**

- Total Requirements: 25 (18 FR, 7 SC)
- Total Tasks: 45 (T001-T044 and T006a)
- Coverage % (requirements with >=1 task): 100 (25 of 25; FR-016 through the phase 3 checkpoint step)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL, HIGH or MEDIUM finding. `/speckit-implement` phase 1 may proceed.
- LOW: I2 and I4 are plan.md wording, for the next plan edit. They have no task or implementation impact.
- L1-L6 are the carried spec-check-4 notes. The spec wording of L2 (SPEC-4-02), L4 and L6 can follow at the next spec
  edit. Per the operator note, D-1 governs.
- No `/speckit-specify`, `/speckit-plan` or tasks.md change is required before implementation.
