---
analyzed_at: 2026-12-31T21:14:13Z
input_digest: sha256:12e8eb1cb8b4ce9617fc507f8124e9f01012d7d9d61abf3c94ec8404865bb031
critical: 0
high: 1
medium: 0
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/034-apps-story-suites`, analysed at HEAD `96114e68`. That commit edits tasks.md (T018, T025, T032,
T035) to address the previous report (`7ad2e031`, written against `0844332b`: 0 critical, 1 high, 2 medium, 1 low).
Artifacts read: spec.md, plan.md, tasks.md, data-model.md, contracts/exit-mapping.md, contracts/legs-record.md,
contracts/selection.md and approvals.md. They were checked against constitution 1.2.0. `.specify/extensions.yml`
registers no `before_analyze` or `after_analyze` hooks. Also read: `specs/014-story-test-ts-suites/data-model.md`
"Run result file", to check where 014 records problem entries (in tool entries only: `svelte_check.problems[]`).

**State of the previous findings.**

- I1 is resolved. T018 keeps only the `STORY_TEST_DESKTOP_TYPECHECK` half and points to phase 5. The
  `STORY_TEST_LEG_ONLY` case is now in T032, which is in phase 5's red commit (T037 commits T031–T036). T039
  implements it, so plan Phasing (D9 leg variables in phase 5) and the tasks agree.
- U1 is resolved in substance. T035 fixes D7's check order (`xvfb_run`, `webkit2gtk`, `build_minimal`, `bundle`,
  `stub_build`, matching plan.md L262-273). It maps `frontendDist` outside the package and a pnpm failure to
  `build_minimal: "failed"`. It also adds the record for the not-leg-only skip case, which matches 2-01c and D7
  L274-275. The remaining part, that `"skipped"` has two meanings and the data model does not say so, is carried
  below as U3 (LOW).
- I2 is answered, but with a location the data model does not define. See C1.
- U2 is carried unchanged.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Coverage | HIGH | tasks.md:L268-274 (T025: the script-check and coverage-check causes are "recorded as suite-level causes in `suites["dashboard-web"].problems` … (data-model.md "Problem entry", suite-level causes)"), L291-293 (T029: "result entry (data-model.md `suites["dashboard-web"]`)", no `problems`); data-model.md:L39-40 (`suites["dashboard-web"]`: `{exit, tools: {…}}`, no `problems`), L49-50 (`problems?` declared only on the leg entries), L66-67 (suite-level causes give the string form but no location); spec.md:L538-540 (Problem entry: "one string in a tool entry's `problems` array") | The citation does not resolve. T025 cites `suites["dashboard-web"].problems`, but data-model.md "Run result file" gives `dashboard-web` no suite-level `problems` key, and spec Key Entities puts problem entries in a tool entry. The same causes for `desktop` (script absent or differing, coverage) are strings of the `tsc` vocabulary, so they are recorded in `tools.typecheck.problems`. One cause is therefore recorded in two places depending on the suite. The gap also affects `desktop`: T017's "not a workspace member → 2" is a suite-level cause (data-model.md L66, `not a pnpm workspace package`), and no artifact names its location. The implementer would add a result-file key that the design does not define, and `tdd-check`/`countBase` (T045) would have to read it without a definition. | Settle the location in the design and cite it: add `problems?: string[]` (suite-level causes, data-model.md L66) to `suites.desktop` and `suites["dashboard-web"]` in data-model.md "Run result file", and note the amendment to spec Key Entities "Problem entry". Then have T021 and T029 cite `suites.<id>.problems`, and have T017 pin the not-a-workspace-member string there. Alternatively, record dashboard-web's script and coverage causes in `tools.typecheck.problems`, as stated dashboard-web-only additions to svelte-check's vocabulary that leave mission-shell's strings unchanged (FR-013, SC-003), and drop "suite-level" from T025. |
| U2 | Underspecification | LOW | tasks.md:L72-78 (T001); spec.md:L63-66 (Sequencing, "relayed by the orchestrator"); approvals.md (no merge-in row) | Carried from the previous report. T001 has an agent merge `origin/main` on the orchestrator's confirmation. The operator's direction exists only as spec prose, with no gate row in approvals.md. | Have the orchestrator record the merge-in decision with `record-gate.sh` before T001, or have T001 name the row it relies on. |
| U3 | Underspecification | LOW | tasks.md:L342-349 (T035: `"skipped"` both for checks after a failing one and for the 2-01c skip), L358-361 (T038: values listed, meaning not stated); data-model.md:L49-50 (values only) | Carried remainder of the previous U1. `"skipped"` now means both "not checked because an earlier prerequisite failed" and "skipped by the not-leg-only rule (2-01c)". T035 pins both uses, but data-model.md and T038 do not say that the value covers both. A reader of the result file cannot tell the two apart without the exit and the log. | In T038 (and the runner header), state the two meanings of `"skipped"`. If the difference matters to a reader, note that the suite's `exit` and the leg's `problems` tell them apart. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit contract | Yes | T017, T025, T035 | |
| FR-002 desktop suite | Yes | T014–T017, T019–T021 | Location of the suite-level cause (C1) |
| FR-003 dashboard-web suite | Yes | T023, T025, T028, T029 | Script and coverage causes cite an undefined key (C1) |
| FR-004 integration tool | Yes | T025, T026, T029 | |
| FR-005 dormant e2e spec | Yes | T024, T025, T029 | |
| FR-006 test_pathspec | Yes | T016, T020, T024, T028 | |
| FR-007 shared fixtures | Yes | T016, T024, T028 | |
| FR-008 cargo scope, leg-only | Yes | T008, T012, T018, T032, T035, T038, T039 | Flow-side pin now in phase 5 (T032) |
| FR-009 opt-in legs | Yes | T031, T035, T036, T038 | Order and skip case pinned; meaning of `"skipped"` (U3) |
| FR-010 opt-in record | Yes | T032–T035, T039, T040 | |
| FR-011 FR-018 extension | Yes | T043, T045 | |
| FR-012 absent package | Yes | T042, T045 | |
| FR-013 problems[] | Yes | T002, T003, T005, T006, T015 | |
| FR-014 amend 014 and docs | Yes | T007, T013, T046, T047 | |
| FR-015 no CI change, sync | Yes | T007, T013, T022, T030, T041, T049 | Constraint; sync per phase |
| FR-016 no new dependency, fixtures | Yes | T014, T023, T031 | |
| FR-017 no absolute path | Yes | T017, T025, T035 | |
| FR-018 pins and mapping | Yes | T049 | |
| FR-019 not-run record | Yes | T010, T017, T018, T020–T022, T025 | |
| FR-020 e2e-faults inputs | Yes | T009, T012, T035 | |
| SC-001 every case tested | Yes | T017, T025, T026, T035, T042–T044 | |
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
| Runner environment.`STORY_TEST_SHARED_ONLY` | data-model.md:L31 | T022 (cited, newline-separated) | Covered |
| Runner environment.`STORY_TEST_LEG_INPUTS` | data-model.md:L32 | T039 (cited, JSON) | Covered |
| Runner environment.`STORY_TEST_LEGS` | data-model.md:L33 | T039 (cited, comma-separated, set even empty) | Covered |
| Runner environment.`STORY_TEST_LEG_ONLY` | data-model.md:L34 | T039 (cited); test T032 (cited) | Covered; test and implementation both in phase 5 |
| Runner environment.`STORY_TEST_DESKTOP_TYPECHECK` | data-model.md:L35 | T022; test T018 (cited) | Covered |
| Run result.`suites.desktop` | data-model.md:L39 | T021 | Covered; suite-level cause location undefined (C1) |
| Run result.`suites["dashboard-web"]` | data-model.md:L39-40 | T029 | Covered |
| Run result.`suites["dashboard-web"].problems` | none (not in data-model.md) | test T025 (cited) | Unresolved citation (C1) |
| Run result.not-run record `{"not_run": "package absent"}` | data-model.md:L41-42 | T017, T020 | Covered |
| Run result.`V.problems` | data-model.md:L43-44 | T002, T007 | Covered |
| Run result.`T.tool`, `T.variant` | data-model.md:L45 | T019, T021 (cited) | Covered |
| Run result.`T.suppressed` | data-model.md:L45-48 | T015, T019 | Covered |
| Run result.`T.problems` (svelte-check vocabulary) | data-model.md:L45-48, L60-61 | T002, T025 | Unchanged, as T025 now states |
| Run result.legs entry `prerequisites` | data-model.md:L49-50 | T038 (cited, keys and values match); test T035 (cited) | Covered; T035's order matches plan D7; meaning of `"skipped"` (U3) |
| Run result.`legs`, `leg_only`, `leg_only_source` | data-model.md:L51 | T038 | Covered |
| tdd-check.json.`legs`, `legs_differ_at` | data-model.md:L71-73 | T039 | Covered |
| Leg opt-in record.`legs` (sorted, duplicate-free subset) | contracts/legs-record.md:L9-10 | T032, T039 | Covered |

No task-stated constraint contradicts a data-model.md value. T025's strings match the closed forms of plan D3 and
data-model.md L62-67 (`no <script> script` with `<script>` = `typecheck`). C1 concerns where the strings are
recorded, not their text.

**Constitution Alignment Issues:** none. Every red commit (T004, T011, T018, T027, T037, T044) holds only
`tooling/speckit/test/**` and requires `"tests_only":true` (VIII). T032's new `tdd-check.test.mjs` case is in phase
5's red commit, and T039 makes it pass in the same phase. Evidence is redacted and worktree-relative (VII).
`legs.json` is written by the orchestrator's script and denied to the implement role (IX).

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

- Resolve C1 (HIGH) before the tasks gate. It needs a design decision on where suite-level causes are recorded:
  - The smaller fix is one line in data-model.md "Run result file" adding `problems?` to `suites.desktop` and
    `suites["dashboard-web"]`, with a matching note on spec Key Entities "Problem entry".
  - Then T021, T029 and T017 cite it.
  - Changing data-model.md or spec.md is a design change for the orchestrator and operator to decide, not for the
    implementer.
- U3 (LOW): one sentence in T038 on the two meanings of `"skipped"`.
- U2 (LOW): the orchestrator records the operator's merge-in decision with `record-gate.sh` before T001.
- Then re-run `/speckit-squad-analyze`. Any edit to spec, plan, design or tasks makes this report stale.
