---
analyzed_at: 2026-12-31T21:10:06Z
input_digest: sha256:945b6e6f3476139e2ba99a3b2c8e3a05ce54ca9159775d1827089a4d219c65e5
critical: 0
high: 0
medium: 5
low: 8
coverage: 100
---

## Specification Analysis Report

Feature: `specs/034-apps-story-suites`, analysed at HEAD `26876e19`. That commit edits tasks.md to address the
previous report (`04ba9824`, written against `ef6482cd`: 1 critical, 4 high). Artifacts read: spec.md, plan.md,
tasks.md, data-model.md, research.md, quickstart.md and contracts/selection.md, contracts/legs-record.md and
contracts/exit-mapping.md. They were checked against constitution 1.2.0. `.specify/extensions.yml` registers no
`before_analyze` or `after_analyze` hooks. Also read: 016 at `46a422ba` (tasks T031 and T044), the flow's `red.sh` and
`common.sh` (`story_run_tests_at`, `test_pathspec`), the node suite's module-error rule in `story-test.sh`, and the
existing `tdd-check.test.mjs` and `phase-paths.test.mjs`.

**State of the previous findings.** Resolved: X1, with red commits T004, T018, T027, T037 and T044 holding only
`tooling/speckit/test/**` and the list entries moved to T005, T019, T028 and T038. Also resolved: I1, because the
tasks now use plan D3's argv `tsc --noEmit -p tsconfig.json --pretty false` and say where the re-pin record lives;
C2 (citations in T019, T021, T022 and T039); C5 (FR-017 assertions in T017, T025 and T035); I2; I3; and D1. The
C1 citation is resolved in T038, but the test half remains (C4 below). C3 is resolved for
`STORY_TEST_DESKTOP_TYPECHECK` (T018) and remains for `STORY_TEST_LEG_ONLY` (C1 below). The C4 cases are resolved
(T025, T032, T035, T044). U1 is reduced: the texts are now fixed, but the handoff to 016 remains (U1 below). I4 and
U2 remain as LOW (I4 and U4 below).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Coverage | MEDIUM | spec.md:L437-438 (FR-008 "the tests MUST … pin on a fixture phase that the phase HEAD's fact decides in a worktree whose own tree differs"), L265-275 (US4-12, US4-13), L279-283 (US4-15); tasks.md:L206-212 (T018), L301-306 (T032), L311-322 (T035), L335-340 (T039) | T018 now pins that `red.sh` and `tdd-check.sh` compute `STORY_TEST_DESKTOP_TYPECHECK` once from the phase HEAD and pass it to every worktree run. No test pins the same for `STORY_TEST_LEG_ONLY`, which decides the cargo scope (operator answer 2-01c). T035 tests only the runner with the variable already set, and T032 covers only `legs.json`. T039 implements the flow-side computation with no red test. FR-008's fixture-phase pin, and US4-12, US4-13 and US4-15 at the `tdd-check` level, stay unproven. | In phase 5's red commit, add to `tdd-check.test.mjs` (in the manner of T018) a fixture phase whose HEAD is leg-only and whose base is not, plus the reverse. Assert that `red.sh` uses the red commit's fact, and that `tdd-check` passes `STORY_TEST_LEG_ONLY` from HEAD to the base, scaffold, red-commit and HEAD runs. |
| C2 | Coverage | MEDIUM | plan.md:L165-167 (D3: "A tooling test holds each pair's argv equal to the expected script apart from the machine-output flag (for the wrapper, equal to the `tsc` argv the wrapper's recorded copy in the fixture runs)"); tasks.md:L48-60 (re-pin pairs), L185-190 (T014), L198-205 (T017), L251-253 (T023) | No task writes D3's pair-consistency test. T017 pins that a differing script gives 2, but nothing holds the runner's `svelte-check` argv equal to 017's script apart from `--output`. Nothing holds the desktop argv equal to what a recorded copy of the `typecheck.mjs` wrapper runs, and T014's fixture contains no such copy. A drift between the encoded pairs would then pass all tests. | Add to T015 or T017 (and T025 for `dashboard-web`) the D3 pair test, and add a recorded `scripts/typecheck.mjs` stand-in to T014's fixture. |
| C3 | Coverage | MEDIUM | plan.md:L163-168, L175-178 (script check and coverage check, "for svelte-check, its `--tsconfig`"); contracts/exit-mapping.md:L10 (typecheck row, both suites); tasks.md:L258-265 (T025), L276-277 (T029) | The script check and coverage check apply to `dashboard-web` too: script absent, differing, or carrying `&&`/`--noCheck`/`--listFilesOnly` gives 2, and a test-root file the tsconfig does not cover gives 2. T025 tests none of these for `dashboard-web`, and T029 says only "typecheck (fixed argv)", with no script check or coverage check. Only `desktop` is tested and named (T017, T021). | Add these cases to T025, with stub `svelte-check` and a stub `tsc --showConfig`. Name the script check and `--tsconfig` coverage check in T029. |
| C4 | Coverage | MEDIUM | data-model.md:L49-50 (`prerequisites: {webkit2gtk, build_minimal, bundle, stub_build, xvfb_run}`, each `"ok" \| "missing" \| "failed" \| "skipped"`); tasks.md:L311-322 (T035), L330-334 (T038) | T038 now cites the field, but no test pins its values. T035 asserts exit 2 "with the cause" per missing prerequisite. It does not assert the `prerequisites` object, including `"skipped"` for `webkit2gtk`/`build_minimal` in a not-leg-only worktree (FR-009) or `"failed"` versus `"missing"`. | In T035, assert the `prerequisites` record for each missing-prerequisite case, for the not-leg-only skip case and for the all-present case. |
| U1 | Underspecification | MEDIUM | tasks.md:L42-57 (re-pin record: "the 016 lane adopts them as a precondition of its T044 and T031", "016's T031 check names this pair"), L377-379 (T046), L385-387 (T049); 016 at `46a422ba` tasks.md L324-333 (T031), L431-434 (T044); plan.md:L161-163; spec.md:L560 (SC-005) | This mission now chooses the desktop pairs, including a new 016 file name, `apps/desktop/tsconfig.full.json`. The plan expected the names "taken from 016". The tasks say 016's T031 names this pair, but at the pin 016's T031 checks only the suite and the legs, and its T044 describes a wrapper with no per-variant tsconfig. No task states the pairs in the docs (T046 lists suites, legs, opt-in, reverse case, CI scope and FR-016 limits only) or lists them as an item in T049's FR-018 mapping. If 016 lands other texts, every 016 desktop run fails closed (2) and 016 cannot answer the precondition from the documented rules (SC-005). | Name the two pairs and the tsconfig precondition in T046 (header and `docs/development-workflow.md`) and as a row of T049's mapping. Have the orchestrator relay the precondition to the 016 lane, and change "016's T031 check names this pair" to "is sent to the 016 lane for its T031". |
| I1 | Inconsistency | LOW | plan.md:L170-173 ("A fixture that defines both scripts pins both cases"); tasks.md:L185-190 (T014), L198-205 (T017) | T014's stand-in package lists `tsconfig.json` but no `tsconfig.full.json` and no `src/main.ts` case, although T017 pins the `typecheck:full` variant and its coverage check runs `tsc --showConfig -p tsconfig.full.json`. | Add `tsconfig.full.json` and a `src/main.ts` variant to T014's fixture. |
| I2 | Inconsistency | LOW | tasks.md:L153-155 (T011) | Every other red commit now requires `"tests_only":true` from `red.sh`. Phase 2's T011 requires only `"red":true`. | Add `"tests_only":true` to T011. |
| I3 | Inconsistency | LOW | plan.md:L434 (`story-test-fixtures.test.mjs (story-flow: real pnpm, real-tool measurement)`); tasks.md:L323-325 (T036), L330-331 (T038) | The plan puts the real-pnpm case in the existing `story-test-fixtures.test.mjs`. T036 creates a new `story-legs-pnpm.test.mjs` instead. | Keep either one, and note the choice in T036 so plan and tasks name the same file. |
| I4 | Inconsistency | LOW | tasks.md:L62-64 (Terms), L377-379 (T046); spec.md:L386-388 (FR-003 "unit leg", "integration leg") | The tasks now reserve "leg" for the opt-in cargo runs, but T046 (header and docs) does not say which term the docs use. The spec still calls the dashboard tools "legs". | State in T046 that the header and docs use "tool" for the dashboard's unit and integration runs. |
| U2 | Underspecification | LOW | tasks.md:L91 (red evidence "`story-ts-map.mjs` does not exist"), L97-102 (T002); `tooling/speckit/bin/story-test.sh` L18-19 (a module-not-found error is 2); `tooling/speckit/test/phase-paths.test.mjs` L18-23 | T002's test imports a module that does not exist yet. A static import makes the node suite classify the file as 2 (module-not-found), so `red.sh 1 phase` reports `"red":false`. The tasks do not name the repository's pattern, `await import(url).catch(() => null)` followed by an assertion. | In T002, say that the test loads `story-ts-map.mjs` dynamically so that a missing module is a failing assertion. Phases 2–6 should do the same for new exports. |
| U3 | Underspecification | LOW | tasks.md:L206-212 (T018: "a stub runner on `PATH` records the environment it receives"); `.specify/extensions/story/scripts/common.sh` L279-322 | The flow does not reach the runner through `PATH`. It runs `test_command` from `story-config.yml` with `STORY_TOOLING` set to the main checkout's tooling, and `tdd-check.test.mjs` already uses a stub `test_command`. | Say "a stub `test_command`" in T018 (and in the C1 test). |
| U4 | Underspecification | LOW | tasks.md:L72-78 (T001); spec.md:L63-66 (Sequencing); approvals.md | T001 has an agent run `git merge --no-edit origin/main` on the orchestrator's confirmation. The operator's direction exists only as spec prose, "relayed by the orchestrator", with no gate row in approvals.md. This was carried from the previous report. | Have the orchestrator record the merge-in decision with `record-gate.sh` before T001, or have T001 name the row it relies on. |
| C5 | Coverage | LOW | spec.md:L93-94 (US1-3 "imports a package not installed"); data-model.md:L31 (`STORY_TEST_SHARED_ONLY` newline-separated); tasks.md:L198-205 (T017) | Two small SC-001 gaps. T017 has no case for a desktop test importing a package that is not installed (US1-3's first cause). It sets `STORY_TEST_SHARED_ONLY` to one value only, so the newline separator with two suites is untested. | Add both cases to T017: a missing bare package gives 2, and `STORY_TEST_SHARED_ONLY=$'desktop\ndashboard-web'` with both packages absent gives two not-run records. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit contract | Yes | T017, T025, T035 | |
| FR-002 desktop suite | Yes | T014–T017, T019–T021 | Pair test missing (C2); handoff (U1) |
| FR-003 dashboard-web suite | Yes | T023, T025, T028, T029 | Typecheck guards untested (C3) |
| FR-004 integration tool | Yes | T025, T026, T029 | |
| FR-005 dormant e2e spec | Yes | T024, T025, T029 | |
| FR-006 test_pathspec | Yes | T016, T020, T024, T028 | |
| FR-007 shared fixtures | Yes | T016, T024, T028 | |
| FR-008 cargo scope, leg-only | Yes | T008, T012, T035, T038, T039 | Flow-side pin missing (C1) |
| FR-009 opt-in legs | Yes | T031, T035, T036, T038 | `prerequisites` values untested (C4) |
| FR-010 opt-in record | Yes | T032–T035, T039, T040 | |
| FR-011 FR-018 extension | Yes | T043, T045 | |
| FR-012 absent package | Yes | T042, T045 | |
| FR-013 problems[] | Yes | T002, T003, T005, T006, T015 | |
| FR-014 amend 014 and docs | Yes | T007, T013, T046, T047 | |
| FR-015 no CI change, sync | Yes | T007, T013, T022, T030, T041, T049 | Constraint; sync per phase |
| FR-016 no new dependency, fixtures | Yes | T014, T023, T031 | |
| FR-017 no absolute path | Yes | T017, T025, T035 | |
| FR-018 pins and mapping | Yes | T049 | Typecheck pairs not an item (U1) |
| FR-019 not-run record | Yes | T010, T017, T018, T020–T022, T025 | |
| FR-020 e2e-faults inputs | Yes | T009, T012, T035 | |
| SC-001 every case tested | Yes | T017, T025, T026, T035, T042–T044 | Gaps C1, C3, C4, C5 |
| SC-002 never uncovered | Yes | T016, T024 | |
| SC-003 main unchanged | Yes | T002, T003, T017 | |
| SC-004 cost measured | Yes | T048 | |
| SC-005 016/017 checks answerable | Yes | T046, T049 | U1 |
| SC-006 no CI change, no dependency | Yes | T049 (phase 6 Covers) | Constraint |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| Selection output.`shared_only` | data-model.md:L18-19 | T012 (cites "Selection output") | Covered; invariant pinned by T011 |
| Selection output.`leg_inputs` | data-model.md:L20-23 | T012 | Covered |
| Runner environment.`STORY_TEST_SHARED_ONLY` | data-model.md:L31 | T022 (cited, newline-separated) | Covered; multi-value case untested (C5) |
| Runner environment.`STORY_TEST_LEG_INPUTS` | data-model.md:L32 | T039 (cited, JSON) | Covered |
| Runner environment.`STORY_TEST_LEGS` | data-model.md:L33 | T039 (cited, comma-separated, set even empty) | Covered |
| Runner environment.`STORY_TEST_LEG_ONLY` | data-model.md:L34 | T039 (cited) | Covered; flow-side computation untested (C1) |
| Runner environment.`STORY_TEST_DESKTOP_TYPECHECK` | data-model.md:L35 | T022, T018 (cited) | Covered |
| Run result.`suites.desktop` | data-model.md:L39 | T021 | Covered |
| Run result.`suites["dashboard-web"]` | data-model.md:L39-40 | T029 | Covered |
| Run result.not-run record `{"not_run": "package absent"}` | data-model.md:L41-42 | T017, T020 | Covered |
| Run result.`V.problems` | data-model.md:L43-44 | T002, T007 | Covered |
| Run result.`T.tool`, `T.variant` | data-model.md:L45 | T019, T021 (cited) | Covered; values consistent (`"tsc"`, `typecheck`/`typecheck:full`) |
| Run result.`T.suppressed` | data-model.md:L45-48 | T015, T019 | Covered |
| Run result.legs entry `prerequisites` | data-model.md:L49-50 | T038 (cited, keys and values match) | Covered; values untested (C4) |
| Run result.`legs`, `leg_only`, `leg_only_source` | data-model.md:L51 | T038 | Covered; `legs` pinned by T035 |
| tdd-check.json.`legs`, `legs_differ_at` | data-model.md:L71-73 | T039 | Covered |
| Leg opt-in record.`legs` (sorted, duplicate-free subset) | contracts/legs-record.md:L9-10 | T032, T039 | Covered; duplicate and invalid-record cases in T032 |

No task-stated constraint contradicts data-model.md.

**Constitution Alignment Issues:** none. Every red commit (T004, T011, T018, T027, T037, T044) holds only
`tooling/speckit/test/**` (VIII). Evidence is redacted and worktree-relative (VII). `legs.json` is written by the
orchestrator's script and denied to the implement role (IX). U4 is a gap in recording, not a conflict.

**Unmapped Tasks:** none. T001 (Phase 0 prerequisite) maps to the spec's Sequencing note, and T040 (ocelle-run
step) maps to FR-010.

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-020, SC-001 to SC-006)
- Total Tasks: 49 (T001 to T049)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL or HIGH issues remain, so the tasks may go to the tasks gate. The MEDIUM items are best fixed in one
  tasks edit before `/speckit-implement`, because each one is a missing red test that cannot be added once its
  phase's red commit exists:
  - C1: add to phase 5 a `tdd-check.test.mjs` fixture phase for `STORY_TEST_LEG_ONLY`, in the manner of T018.
  - C2: add D3's pair test and a recorded wrapper stand-in to T014, T015 and T017.
  - C3: add the `dashboard-web` script and coverage checks to T025, and name them in T029.
  - C4: assert the `prerequisites` record in T035.
  - U1: name the typecheck pairs in T046 and T049. The orchestrator relays the tsconfig precondition to the 016 lane.
- The LOW items (I1–I4, U2–U4, C5) can be fixed in the same edit. U4 needs the orchestrator to record the operator's
  merge-in decision.
- Then re-run `/speckit-squad-analyze`. Any edit to spec, plan, design or tasks makes this report stale.
