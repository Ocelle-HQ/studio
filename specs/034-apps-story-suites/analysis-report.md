---
analyzed_at: 2026-12-31T21:12:30Z
input_digest: sha256:f252365f45d4f2555774ca54e6e94d69ad8c17e8c04097e62df6d59ac782b6c0
critical: 0
high: 1
medium: 2
low: 1
coverage: 100
---

## Specification Analysis Report

Feature: `specs/034-apps-story-suites`, analysed at HEAD `0844332b`. That commit edits tasks.md to address the
previous report (`1145eb33`, written against `26876e19`: 0 critical, 0 high, 5 medium, 8 low). Artifacts read:
spec.md, plan.md, tasks.md, data-model.md, contracts/exit-mapping.md, contracts/legs-record.md and approvals.md. They
were checked against constitution 1.2.0. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze`
hooks. Also read: `package.json` (`test:story-flow` already lists `story-test-fixtures.test.mjs`),
`tooling/speckit/test/phase-paths.test.mjs` (the dynamic `import(url).catch(() => null)` pattern T002 now names) and
the header of `tooling/speckit/test/tdd-check.test.mjs` (stub `test_command`).

**State of the previous findings.** Resolved: C2 (T014 adds the wrapper stand-in and `tsconfig.full.json`, and T015
pins D3's pair test); C3 for the cases (T025 tests the dashboard-web script and coverage checks, and T029 names them),
although the strings those cases use raise I2 below; C5 (T017); U1 (re-pin record L57, T046, T049); I1 (T014); I2
(T011); I3 (T036 now uses `story-test-fixtures.test.mjs`, which is already in `test:story-flow`); I4 (T046); U2
(T002); and U3 (T018 uses a stub `test_command`). C1 is addressed in substance, but in the wrong phase (I1 below). C4
is partly addressed (U1 below). U4 is carried unchanged (U2 below).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | HIGH | tasks.md:L215-224 (T018, phase 3 red: "and the same for `STORY_TEST_LEG_ONLY` … give `studio-desktop` in every run"), L241-244 (T022, phase 3: computes only `STORY_TEST_SHARED_ONLY` and `STORY_TEST_DESKTOP_TYPECHECK`), L353-358 (T039, phase 5: `common.sh`, `red.sh`, `tdd-check.sh` pass `STORY_TEST_LEG_ONLY`); plan.md:L454 (phase 3: "D9 wiring of `STORY_TEST_SHARED_ONLY` and `STORY_TEST_DESKTOP_TYPECHECK`"), L462 (phase 5: "D9 leg variables") | Task ordering contradiction. Phase 3's red commit now pins that `red.sh` and `tdd-check.sh` compute `STORY_TEST_LEG_ONLY` from the phase HEAD and pass it to every worktree run. No phase 3 implementation task makes that pass, because the flow-side computation is T039 in phase 5, as plan Phasing assigns it. The new `tdd-check.test.mjs` case would therefore still fail at phase 3's HEAD. Either `tdd-check.sh 3` cannot pass, or the implementer must do phase 5 work in phase 3 that no task lists. The previous report's C1 recommendation placed this test in phase 5's red commit. | Move the `STORY_TEST_LEG_ONLY` half of T018 to phase 5's red commit (beside T032, in `tdd-check.test.mjs`), keeping its fixture phase (base without a `tauri` key, HEAD with one) and the stub `test_command`. Alternatively, add the `STORY_TEST_LEG_ONLY` computation (with `legOnly` from T012) to T022 and narrow T039 to the remaining variables. In that case, note the move against plan Phasing. |
| I2 | Inconsistency | MEDIUM | tasks.md:L270-274 (T025: dashboard-web script check "→ 2 with the `tsc`-style `could not start` string"; coverage "→ 2 with `could not start: typecheck does not cover <relative path>`"); data-model.md:L45-48 ("svelte-check's entry is unchanged"), L55-67 (three closed vocabularies; svelte-check "unchanged" without `could not start`); plan.md:L143-147, L162-165, L175-178 | Plan D3 applies the script check and coverage check to the `dashboard-web` svelte-check typecheck, and T025 now pins their `could not start: …` strings. Those strings belong only to the closed `tsc` vocabulary. data-model.md declares svelte-check's vocabulary closed and its entry unchanged, and it does not say where a dashboard-web script-check or coverage failure is recorded: in `tools.typecheck.problems` (which would extend the svelte-check vocabulary) or as a suite-level `could not start: <detail>` (L66). The implementer has to pick a location the tests will then fix. | Have T025 and T029 name the record's location: for example, the suite-level `problems` under the data-model.md L66 rule, or `tools.typecheck.problems` as a stated dashboard-web-only addition to the svelte-check vocabulary that leaves mission-shell's svelte-check strings unchanged (FR-013, SC-003). Keep T015's vocabulary pin consistent with that choice. |
| U1 | Underspecification | MEDIUM | tasks.md:L327-340 (T035: `prerequisites` "`\"ok\"` for those checked before it and `\"skipped\"` for those after it"; "not leg-only in this tree → skip line and cargo alone"); data-model.md:L49-50 (`prerequisites: {webkit2gtk, build_minimal, bundle, stub_build, xvfb_run}`, values only); plan.md:L262-275 (D7: `xvfb-run` "required in every worktree", then webkit2gtk, `build:minimal`, bundle, stub build, with no stated check order for `xvfb-run`) | T035 now asserts the `prerequisites` values per failing case, but "checked before" and "after" depend on a check order that no artifact fixes. data-model.md lists `xvfb_run` last, D7 states it first, and `frontendDist` outside `apps/desktop` and a pnpm failure have no named key or value (`build_minimal` `"failed"` or `bundle`?). T035 still does not assert the record for the not-leg-only skip case (`webkit2gtk`, `build_minimal` and `bundle` as `"skipped"`, FR-009), which was the remaining half of the previous C4. Using `"skipped"` both for "not checked after an earlier failure" and for "skipped by the 2-01c rule" is not stated in data-model.md. | In T035, name the check order (for example D7's: `xvfb_run`, `webkit2gtk`, `build_minimal`, `bundle`, `stub_build`), map `frontendDist`-outside and a pnpm failure to a key and value, and add the not-leg-only case's expected record. Say in T038 that both meanings of `"skipped"` are recorded as such. |
| U2 | Underspecification | LOW | tasks.md:L72-78 (T001); spec.md:L63-66 (Sequencing, "relayed by the orchestrator"); approvals.md (no merge-in row) | Carried from the previous report (U4). T001 has an agent merge `origin/main` on the orchestrator's confirmation. The operator's direction exists only as spec prose, with no gate row in approvals.md. | Have the orchestrator record the merge-in decision with `record-gate.sh` before T001, or have T001 name the row it relies on. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit contract | Yes | T017, T025, T035 | |
| FR-002 desktop suite | Yes | T014–T017, T019–T021 | Pair test now in T015 |
| FR-003 dashboard-web suite | Yes | T023, T025, T028, T029 | Strings of the script/coverage check (I2) |
| FR-004 integration tool | Yes | T025, T026, T029 | |
| FR-005 dormant e2e spec | Yes | T024, T025, T029 | |
| FR-006 test_pathspec | Yes | T016, T020, T024, T028 | |
| FR-007 shared fixtures | Yes | T016, T024, T028 | |
| FR-008 cargo scope, leg-only | Yes | T008, T012, T018, T035, T038, T039 | Flow-side pin in the wrong phase (I1) |
| FR-009 opt-in legs | Yes | T031, T035, T036, T038 | `prerequisites` order and skip case (U1) |
| FR-010 opt-in record | Yes | T032–T035, T039, T040 | |
| FR-011 FR-018 extension | Yes | T043, T045 | |
| FR-012 absent package | Yes | T042, T045 | |
| FR-013 problems[] | Yes | T002, T003, T005, T006, T015 | |
| FR-014 amend 014 and docs | Yes | T007, T013, T046, T047 | |
| FR-015 no CI change, sync | Yes | T007, T013, T022, T030, T041, T049 | Constraint; sync per phase |
| FR-016 no new dependency, fixtures | Yes | T014, T023, T031 | |
| FR-017 no absolute path | Yes | T017, T025, T035 | |
| FR-018 pins and mapping | Yes | T049 | Now includes the typecheck precondition |
| FR-019 not-run record | Yes | T010, T017, T018, T020–T022, T025 | |
| FR-020 e2e-faults inputs | Yes | T009, T012, T035 | |
| SC-001 every case tested | Yes | T017, T025, T026, T035, T042–T044 | U1 |
| SC-002 never uncovered | Yes | T016, T024 | |
| SC-003 main unchanged | Yes | T002, T003, T017 | |
| SC-004 cost measured | Yes | T048 | |
| SC-005 016/017 checks answerable | Yes | T046, T049 | |
| SC-006 no CI change, no dependency | Yes | T049 (phase 6 Covers) | Constraint |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| Selection output.`shared_only` | data-model.md:L18-19 | T012 (cites "Selection output") | Covered; invariant pinned by T011 |
| Selection output.`leg_inputs` | data-model.md:L20-23 | T012 | Covered |
| Runner environment.`STORY_TEST_SHARED_ONLY` | data-model.md:L31 | T022 (cited, newline-separated) | Covered; multi-value case pinned in T017 |
| Runner environment.`STORY_TEST_LEG_INPUTS` | data-model.md:L32 | T039 (cited, JSON) | Covered |
| Runner environment.`STORY_TEST_LEGS` | data-model.md:L33 | T039 (cited, comma-separated, set even empty) | Covered |
| Runner environment.`STORY_TEST_LEG_ONLY` | data-model.md:L34 | T039 (cited); test T018 (cited) | Covered; test phase precedes implementation phase (I1) |
| Runner environment.`STORY_TEST_DESKTOP_TYPECHECK` | data-model.md:L35 | T022, T018 (cited) | Covered |
| Run result.`suites.desktop` | data-model.md:L39 | T021 | Covered |
| Run result.`suites["dashboard-web"]` | data-model.md:L39-40 | T029 | Covered |
| Run result.not-run record `{"not_run": "package absent"}` | data-model.md:L41-42 | T017, T020 | Covered |
| Run result.`V.problems` | data-model.md:L43-44 | T002, T007 | Covered |
| Run result.`T.tool`, `T.variant` | data-model.md:L45 | T019, T021 (cited) | Covered; values consistent |
| Run result.`T.suppressed` | data-model.md:L45-48 | T015, T019 | Covered |
| Run result.`T.problems` (svelte-check vocabulary) | data-model.md:L45-48, L60-61 | T025, T029 | Location of the dashboard-web script/coverage strings unstated (I2) |
| Run result.legs entry `prerequisites` | data-model.md:L49-50 | T038 (cited, keys and values match); test T035 | Covered; order and skip case unstated (U1) |
| Run result.`legs`, `leg_only`, `leg_only_source` | data-model.md:L51 | T038 | Covered; `legs` pinned by T035 |
| tdd-check.json.`legs`, `legs_differ_at` | data-model.md:L71-73 | T039 | Covered |
| Leg opt-in record.`legs` (sorted, duplicate-free subset) | contracts/legs-record.md:L9-10 | T032, T039 | Covered |

No task-stated constraint contradicts a data-model.md value. I2 and U1 are gaps in what data-model.md states, not
contradictions.

**Constitution Alignment Issues:** none. Every red commit (T004, T011, T018, T027, T037, T044) holds only
`tooling/speckit/test/**` and requires `"tests_only":true` (VIII). Evidence is redacted and worktree-relative (VII).
`legs.json` is written by the orchestrator's script and denied to the implement role (IX). I1 is an ordering defect
that would make phase 3's green check fail. It does not weaken a principle: the check would report the failure, not
pass it.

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

- Resolve I1 (HIGH) in tasks.md before the tasks gate. As written, phase 3 cannot reach a green `tdd-check.sh 3`
  without phase 5 work. Moving the `STORY_TEST_LEG_ONLY` case to phase 5's red commit is the smaller edit and keeps
  plan Phasing intact.
- In the same edit, fix the two MEDIUM items, which are cheap now and cannot be added once the phase's red commit
  exists:
  - I2: name where the dashboard-web script-check and coverage-check strings are recorded (T025, T029, T015).
  - U1: fix the prerequisite check order, map `frontendDist`-outside and a pnpm failure, and add the not-leg-only
    `prerequisites` record to T035.
- U2 (LOW) needs the orchestrator to record the operator's merge-in decision with `record-gate.sh` before T001.
- Then re-run `/speckit-squad-analyze`. Any edit to spec, plan, design or tasks makes this report stale.
