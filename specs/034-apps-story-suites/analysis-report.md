---
analyzed_at: 2026-12-31T21:04:22Z
input_digest: sha256:bbb59d5c6cac200b6841038b29fb4310467d2cec3552f95347e5c54ee7d062da
critical: 1
high: 4
medium: 3
low: 5
coverage: 100
---

## Specification Analysis Report

Feature: `specs/034-apps-story-suites`, analysed at HEAD `ef6482cd`. Artifacts read: spec.md, plan.md, tasks.md,
data-model.md, research.md, quickstart.md and contracts/selection.md, contracts/legs-record.md and
contracts/exit-mapping.md. They were checked against constitution 1.2.0. `.specify/extensions.yml` registers no
`before_analyze` or `after_analyze` hooks. There is no earlier analysis report for this feature. For the re-pin, the
016 design at `46a422ba` (tasks T031, T035, T044, T072 and T095, and contracts/ci.md) and the flow's own
`red.sh`/`common.sh` (`story_non_test_changes`, `test_pathspec`) were also read.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| X1 | Constitution | CRITICAL | tasks.md:L7-8 (preamble), L87-88 (T004), L184-186 (T018), L290-291 (T037); constitution VIII; `.specify/extensions/story/story-config.yml` L30 (`test_pathspec`); `.specify/extensions/story/scripts/red.sh` L39-46 | T004, T018 and T037 add the new test files to the `package.json` lists and then say to commit everything alone as the phase's red commit. `package.json` is not a test file: no `test_pathspec` entry matches it. So `red.sh` reports `tests_only:false` and does not record the commit. Constitution VIII requires "a failing test committed on its own (red)", and the tasks' own preamble says the red commit holds "only test files under `tooling/speckit/test/`". The node suite runs changed `*.test.mjs` files directly (story-test.sh L184-196), so the red commit does not need the list entries. | Move the `package.json` list additions out of T004, T018 and T037 into the first implementation task of each phase (T005, T019, T038). Each red commit then holds only `tooling/speckit/test/**`. A missing list entry makes the `story-test-lists.test.mjs` guard fail, which is acceptable in a red commit. |
| I1 | Inconsistency | HIGH | tasks.md:L34-45 (re-pin record); plan.md:L151-168 (D3 fixed command table, argv-equality test), L161-163; research.md:L42 (R3), L137 (R11 016 T044 row) | Plan D3 fixes the desktop argv as `tsc --noEmit -p tsconfig.json --pretty false` (and `-p <016's full tsconfig>`). It requires a tooling test that holds each argv "equal to the expected script apart from the machine-output flag", and it says the re-pinned texts are recorded in R3. The tasks re-pin record instead has the runner write `<work>/desktop-<variant>.tsconfig.json` outside the worktree, with its own `include`/`exclude`. It records this in tasks.md and forbids edits to research.md. With that argv, the D3 argv-equality test cannot exist, and no task writes it. R11's precondition for 016 T031 ("the wrapper runs exactly the runner's fixed `tsc` argv") cannot hold, because 016's wrapper cannot run a tsconfig that the runner generates. The plan is approved, so the tasks change an approved design. | Bring the plan in line with the generated-tsconfig design through /speckit-plan, with operator approval because the plan is approved: D3's table, the argv-equality test and R3/R11's precondition to 016. Otherwise revert the tasks to D3's argv. Either way, say in one place where the re-pin record lives. |
| U1 | Underspecification | HIGH | tasks.md:L42-43, L194-195 (T020); 016 at `46a422ba` tasks.md T031 (L324-333), T035 (L356); plan.md:L163-165; spec.md SC-005 | The expected `package.json` script texts for `desktop` stay the placeholders `node scripts/typecheck.mjs` / `--full`. T020 confirms them only "if 016 has written `apps/desktop/package.json` by then". 016 writes that file in its phase 3 (T035), and its T031 stops phase 3 until this mission is on `main`, so the mission will always land with the placeholder. Any other text in 016's T035 makes every 016 phase-3+ desktop run 2 (`typecheck script differs from the runner's fixed command`). 016 T031 checks only the suites and legs, not this text, so SC-005 cannot be met from the documented rules alone. | Make the exact script texts a stated rule now: in plan D3 and the header and docs from T046. Send it to the 016 lane as a T031 check item, and add it to T049's FR-018 mapping as an item of 016 T031 with its test. |
| C1 | Coverage | HIGH | data-model.md:L49-51 (`suites["studio-desktop"]`/`["e2e-faults"]`.`prerequisites`); tasks.md:L295-297 (T038), L278-286 (T035) | The constrained field `prerequisites: {webkit2gtk, build_minimal, bundle, stub_build, xvfb_run}`, each `"ok" \| "missing" \| "failed" \| "skipped"`, has no explicit data-model.md citation. T038 cites "data-model.md legs entries" generically. No test task pins its values: T035 asserts exit 2 "with the cause", not the `prerequisites` record. That includes `"skipped"` for the not-leg-only-in-this-tree skip (FR-009). | Add the `prerequisites` citation to T038. In T035, assert the `prerequisites` object for each missing-prerequisite case and for the skip case (`webkit2gtk` and `build_minimal` `"skipped"`). |
| C2 | Coverage | HIGH | data-model.md:L29-35 (Runner environment), L45-48 (`T.tool`, `T.variant`); tasks.md:L196-201 (T021, T022), L299-301 (T039) | Constrained fields without an explicit `data-model.md` + field citation: `T.tool` (`"tsc" \| "svelte-check"`), `T.variant` (`"typecheck" \| "typecheck:full"`), and the runner variables' formats: `STORY_TEST_SHARED_ONLY` newline-separated, `STORY_TEST_LEGS` comma-separated and "set, even empty, in a flow run", and `STORY_TEST_LEG_ONLY` / `STORY_TEST_DESKTOP_TYPECHECK` "unset in a hand run". T021 cites only `suites.desktop`. T022 and T039 name the variables but no constraint. Two writers (red.sh, tdd-check.sh) and one reader (story-test.sh) could disagree on separator or empty-vs-unset with tests green. | Cite `data-model.md` "Run result file" `T.tool`/`T.variant` in T021 and T029. Cite "Runner environment" per variable in T022 and T039. Pin separator and empty-vs-unset in a test (see C3). |
| C3 | Coverage | MEDIUM | spec.md:L437-438 (FR-008 "pin on a fixture phase that the phase HEAD's fact decides in a worktree whose own tree differs"); tasks.md:L199-201 (T022), L278-286 (T035), L269-273 (T032), L299-301 (T039) | The flow-side computation has no test. Nothing pins that `red.sh` (from the red commit) and `tdd-check.sh` (from HEAD) compute `STORY_TEST_LEG_ONLY` and `STORY_TEST_DESKTOP_TYPECHECK` once and pass them to the base, scaffold and red-commit worktrees. T035 tests only the runner with the variable already set, and T032 covers only `legs.json`. FR-008's fixture-phase pin, and User Story 4 scenarios 12, 13 and 15 at the `tdd-check` level, are therefore unproven. | Add to T032 (or a new red task in phase 5, plus one in phase 3 for the variant) a `tdd-check` fixture phase. Its HEAD is leg-only and its base is not, and the test asserts the variables each worktree run receives. |
| C4 | Coverage | MEDIUM | spec.md SC-001 (L547-548), L182-184 (US3-5), L249-251 (US4-7), L284-287 (US4-16), L471-473 (FR-010 "recorded in the run result"); contracts/legs-record.md L8-10; tasks.md:L227-232 (T025), L278-286 (T035), L328-331 (T044) | SC-001 asks for a test of every User Story 1–4 case. These have none: a type error in `test/e2e/x.spec.ts` gives 1 (US3-5; T025 pins only the log line and non-collection); the `studio-desktop` leg runs `build:minimal`, then the `studio-stub` build, then cargo, in that order (US4-7); an `e2e-faults` compile error on base is accepted by FR-016 (US4-16; T044 has only a `studio-desktop` accepted case); the run result's top-level `legs` (FR-010); a duplicate leg in the `**Legs**:` line; and `red.sh` and `tdd-check` refusing an invalid `legs.json`. | Add these cases to T025, T035, T044 and T032 respectively. |
| C5 | Coverage | MEDIUM | spec.md:L505 (FR-017); tasks.md:L24-25 (preamble), L39-41 (generated tsconfig outside the worktree); plan.md:L175-178 (coverage check via `tsc --showConfig`) | FR-017 (no absolute path in results or logs) is stated only as a preamble rule, and no test task asserts it for the new suites and legs. The re-pin design adds a new risk: the runner points `tsc` and `tsc --showConfig` at a tsconfig outside the worktree, so `--showConfig` reports `files` relative to that directory, and the generated `include` paths point back into the worktree. That output feeds the coverage check and its `could not start: typecheck does not cover <relative path>` string. | In T017, T025 and T035, add an assertion that the result file and log of each new suite and leg contain no absolute path and no temporary-directory prefix. Pin the coverage-check path normalisation in T015. |
| I2 | Inconsistency | LOW | tasks.md:L57 (T001) | T001 says "T009 and T019 align `shared_only` with" 032's skip variable. T009 pins `leg_inputs` and T019 is the `tsc` parser. `shared_only` is pinned by T010 and implemented by T012, T021 and T022. | Change the reference to T010/T012 (selection) and T021/T022 (runner, wiring). |
| I3 | Inconsistency | LOW | tasks.md:L318 (phase 6 "Covers … US4 7"), L233 (T026 `[US2]`) | Phase 6's Covers line claims US4 scenario 7, but no phase 6 task tests it (see C4). T026 tests the 017 T001 (c2) runs, which are User Story 3 scenario 3, yet it is tagged `[US2]`. | Drop US4 7 from phase 6's Covers line (or add the test there), and tag T026 `[US3]`. |
| D1 | Duplication | LOW | tasks.md:L245-247 (T030, phase 4), L342-344 (T048, phase 6); plan.md:L371-376 (D12: the measurement is in phase 6) | The integration build measurement is planned for phase 6 (D12, T048), and T030 also runs it in phase 4, recording it to `reviews/phase-4/notes.md`. That gives two records of one target, and only phase 6's is named as SC-004's evidence. | State that T030's phase 4 run is a preliminary probe and that T048 holds the SC-004 record, or drop T030's measurement. |
| I4 | Inconsistency | LOW | spec.md:L386-388 (FR-003 "unit leg", "integration leg"), L447 (FR-009 "opt-in cargo legs"); plan.md:L20-21 ("two opt-in suites"); data-model.md:L5-12 | "Leg" names two different things: the tools of the `dashboard-web` suite (unit and integration legs) and the opt-in cargo suites (`studio-desktop`, `e2e-faults`). The plan summary also calls the latter "suites". `STORY_TEST_LEGS` and `legs.json` mean only the cargo ones. | In the header and docs (T046), call the dashboard tools "tools" or "unit/integration tool" and reserve "leg" for the opt-in cargo runs. |
| U2 | Underspecification | LOW | tasks.md:L53-59 (T001); spec.md:L63-66 (Sequencing); approvals.md; constitution IX ("every merge" is the operator's) | T001 has an agent run `git merge --no-edit origin/main` on the orchestrator's confirmation. The operator's direction exists only as prose in the spec, "relayed by the orchestrator". approvals.md has no gate row for it, unlike the other operator decisions. | Have the orchestrator record the operator's merge-in decision with `record-gate.sh` before T001, or name in T001 the approval row it relies on. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit contract | Yes | T017, T025, T035 | |
| FR-002 desktop suite | Yes | T014–T017, T019–T021 | Typecheck argv: I1, U1 |
| FR-003 dashboard-web suite | Yes | T023, T025, T028, T029 | |
| FR-004 integration leg | Yes | T025, T026, T029 | |
| FR-005 dormant e2e spec | Yes | T024, T025, T029 | Type error giving 1 untested (C4) |
| FR-006 test_pathspec | Yes | T016, T020, T024, T028 | |
| FR-007 shared fixtures | Yes | T016, T024, T028 | |
| FR-008 cargo scope, leg-only | Yes | T008, T012, T035, T038, T039 | Flow-side pin missing (C3) |
| FR-009 opt-in legs | Yes | T031, T035, T036, T038 | `prerequisites` record (C1); order (C4) |
| FR-010 opt-in record | Yes | T032–T034, T039, T040 | `legs` in run result untested (C4) |
| FR-011 FR-018 extension | Yes | T043, T045 | |
| FR-012 absent package | Yes | T042, T045 | |
| FR-013 problems[] | Yes | T002, T003, T005, T006, T015 | |
| FR-014 amend 014 and docs | Yes | T007, T013, T046, T047 | |
| FR-015 no CI change, sync | Yes | T007, T013, T022, T030, T041, T049 | Constraint; sync per phase |
| FR-016 no new dependency, fixtures | Yes | T014, T023, T031 | |
| FR-017 no absolute path | Yes | T021, T029, T038 (preamble rule) | No test (C5) |
| FR-018 pins and mapping | Yes | T049 | 016 typecheck text (U1) |
| FR-019 not-run record | Yes | T010, T017, T018, T020–T022, T025 | |
| FR-020 e2e-faults inputs | Yes | T009, T012, T035 | |
| SC-001 every case tested | Yes | T017, T025, T026, T035, T042–T044 | Gaps in C4 |
| SC-002 never uncovered | Yes | T016, T024 | |
| SC-003 main unchanged | Yes | T002, T003, T017 | |
| SC-004 cost measured | Yes | T030, T048 | D1 |
| SC-005 016/017 checks answerable | Yes | T046, T049 | U1 |
| SC-006 no CI change, no dependency | Yes | T049 (phase 6 Covers) | Constraint |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| Selection output.`shared_only` | data-model.md:L16-17 | T012 (cites "Selection output") | Covered; invariant pinned by T011 |
| Selection output.`leg_inputs` | data-model.md:L18-21 | T012 | Covered |
| Runner environment.`STORY_TEST_*` (5 variables) | data-model.md:L29-35 | T022, T039 (named, not cited) | Uncited (C2) |
| Run result.`suites.desktop` | data-model.md:L39 | T021 | Covered |
| Run result.`suites["dashboard-web"]` (`integration` skipped record) | data-model.md:L39-40 | T029 | Covered |
| Run result.not-run record `{"not_run": "package absent"}` | data-model.md:L41-42 | T017, T020 | Covered; value pinned in T017 |
| Run result.`V.problems` | data-model.md:L43-44 | T002, T007 (cite "Problem entry") | Covered |
| Run result.`T.tool`, `T.variant` | data-model.md:L45 | none cited | Uncited (C2) |
| Run result.`T.suppressed` | data-model.md:L45-48 | T015 | Covered |
| Run result.legs entry `prerequisites` | data-model.md:L49-50 | none cited | Uncited, untested (C1) |
| Run result.`legs`, `leg_only`, `leg_only_source` | data-model.md:L51 | T038 | Covered; `legs` value untested (C4) |
| tdd-check.json.`legs`, `legs_differ_at` | data-model.md:L69-73 | T039 | Covered |
| Leg opt-in record.`legs` (sorted, duplicate-free subset) | contracts/legs-record.md:L9-11 | T032, T039 | Duplicate case untested (C4) |

**Constitution Alignment Issues:** X1 (VIII: red commits T004, T018 and T037 include `package.json`). U2 is a
recording gap, not a conflict: the operator's sequencing decision is in the approved spec.

**Unmapped Tasks:** none. T001 (Phase 0 prerequisite) maps to the spec's Sequencing note, and T040 (ocelle-run
step) maps to FR-010.

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-020, SC-001 to SC-006)
- Total Tasks: 49 (T001 to T049)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 1
- Critical Issues Count: 1

### Next Actions

- A CRITICAL issue exists, so resolve X1 before `/speckit-implement`. Edit tasks.md so that T004, T018 and T037
  commit only `tooling/speckit/test/**`, and move the `package.json` list edits into T005, T019 and T038. The tasks
  gate is not yet approved, so this is a tasks edit.
- Resolve I1 and U1 together. Run `/speckit-plan` to align D3, R3 and R11 with the generated-tsconfig design, or
  revert the tasks to D3's argv. The plan is approved, so the operator decides. Make the expected 016 script texts a
  stated rule and a T031 check item sent to the 016 lane.
- Edit tasks.md manually for C1 and C2 (data-model citations, the `prerequisites` assertions), C3 (a `tdd-check`
  fixture phase with HEAD and base disagreeing), C4 (the listed SC-001 cases) and C5 (an FR-017 assertion).
- The LOW items (I2, I3, D1, I4, U2) can be fixed in the same tasks edit. U2 needs the orchestrator to record the
  operator's merge-in decision.
- Then re-run `/speckit-squad-analyze`. Any edit to spec, plan, design or tasks makes this report stale.
