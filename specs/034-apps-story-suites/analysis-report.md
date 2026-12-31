---
analyzed_at: 2026-12-31T21:32:26Z
input_digest: sha256:f57ff2ad3b226493c563346ab6cf4437e5b3b55fe12633b9191f78e867c5976f
critical: 0
high: 1
medium: 2
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/034-apps-story-suites`, analysed at HEAD `192c3248`. The previous report (`05e320be`, written
against `088f398a`) had 0 critical, 0 high, 2 medium and 3 low findings. Since then one commit changed the inputs:
`192c3248` amends data-model.md "Run result file" (the order of the suite-level checks, and integration
`build_errors`), contracts/exit-mapping.md (a new suite-level row, and the typecheck row trimmed) and tasks.md T025.
`c704a43b` adds an approvals.md row: the plan was re-approved at `088f398a`. spec.md, plan.md, research.md,
quickstart.md, contracts/selection.md and contracts/legs-record.md have not changed since the previous report. The
artifacts were checked against constitution 1.2.0. `.specify/extensions.yml` registers no `before_analyze` or
`after_analyze` hooks.

**State of the previous findings.**

- G1 (MEDIUM) is resolved. approvals.md now has a `plan approve` row at `088f398a` whose note reads "Re-approved as
  amended by 088f398a (I1: suite-level problems, D3 sentences)". This records the operator's acceptance of the Q1 (a)
  amendment. The `192c3248` amendment came after that approval, which is new finding G2.
- U4 (MEDIUM) is resolved in the design. data-model.md L47-49 adds `build_errors?` (the cargo shape `{code, files,
  targets}`) to the integration entry, and T025 pins it. T029 does not cite it, which is new finding C3.
- I2 (LOW) is resolved. exit-mapping L10 no longer lists the script and coverage causes under the typecheck tool, and
  L11 gives them their own suite-level row.
- U5 (LOW) is resolved in the design (data-model.md L43-46) and pinned for `dashboard-web` (T025). It is not pinned
  for `desktop`, which is new finding U6.
- U2 (LOW) is carried unchanged.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C3 | Coverage | HIGH | data-model.md:L47-49 (integration `build_errors?`, `{code, files, targets}`; "V holds `exit: 2` and no files"); tasks.md:L279 (T025, test, cites it); tasks.md:L296-298 (T029, implementation, cites `suites["dashboard-web"]` and "integration tool (plan D4)" only) | The constrained field `suites["dashboard-web"].tools.integration.build_errors` (its shape, when it is present, and that no vitest run follows) is cited only by the test task T025. No implementing task cites it, and a test-only reference does not count as coverage. T029's citation of `suites["dashboard-web"]` points at L39-40, which does not list `build_errors`. | Edit T029's result-entry clause to cite data-model.md "Run result file" integration `build_errors` (cargo `build_errors[]` shape, with no vitest run after a failed build). This is a tasks.md edit only. |
| G2 | Underspecification | MEDIUM | approvals.md (last `plan` row at `088f398a`); commit `192c3248` (data-model.md:L43-49, contracts/exit-mapping.md:L10-11); plan.md:L148-153 (D3 "Suite-level problems"), plan.md:L208-212 (D4: "a build failure is 2 with its errors recorded as the cargo mapping records them; then `vitest run` …") | The design was amended again after the latest plan approval. `192c3248` adds two rules to data-model.md and exit-mapping: membership and the script check run before any tool and leave `tools` empty, and the coverage check runs after the typecheck while the other tools still run. It also adds the integration `build_errors` field and stops the vitest run after a failed build. plan.md was not updated. D3 still says only that "a tool the runner did not start … has no entry", and D4's "then `vitest run`" can be read as running vitest even after a failed build. These amendments have no operator approval row. Constitution VIII and IX keep design acceptance with the operator. This is not a conflict as long as the amendment is approved before the tasks gate. | Align plan D3 (the order rule) and D4 (no vitest run after a failed build, `build_errors`) with data-model.md. Then have the orchestrator record the operator's approval of the `192c3248` amendment with `record-gate.sh`, or name it in the tasks-gate note. |
| U6 | Underspecification | MEDIUM | tasks.md:L206-216 (T017: "script absent or differing, and coverage missing a file, likewise record their strings in the suite's `problems`, with no `typecheck` entry for a script failure"); data-model.md:L43-46 | For `desktop`, T017 pins only that a script failure leaves no `typecheck` entry. It does not pin the new rule that `tools` is empty, so no `vitest` entry exists either. It also does not pin that `vitest` still runs and is recorded after a coverage-check failure. T025 pins both rules for `dashboard-web`. Without them, a `desktop` implementation that runs vitest after a script failure, or skips it after a coverage failure, passes the red tests but contradicts the data model. | Extend T017 as T025 was extended: "script-check or membership failure → `tools` empty; coverage-check failure → 2 with `vitest` still run and recorded". |
| U7 | Underspecification | LOW | data-model.md:L47-49 ("`V` holds `exit: 2` and no files"); data-model.md:L52-53, L67-68 (`V` fields, the vitest closed list) | After a failed binary build, the integration entry's other `V` fields are not given. The values of `unhandled` and `outside` are not stated, and neither is whether `problems` holds a string. No string of the vitest closed list obviously fits, apart from `could not start`. An implementer has to choose, and T025 cannot pin the choice. | State the full entry for a failed build in data-model.md, for example `{exit: 2, unhandled: 0, files: [], outside: [], build_errors: [...]}` with or without `problems: ["could not start: binary build failed"]`. Then let T025 pin it. |
| D1 | Duplication | LOW | contracts/exit-mapping.md:L9 (root row: "manifest present but not a pnpm workspace package"), L11 (suite-level row: "not a workspace member") | Workspace membership is now listed as a 2 cause in two rows. The exit is the same in both, so this affects only reading. | Keep it in the suite-level row (L11), where data-model.md places its string, and drop it from the root row, or have the root row refer to the suite-level row. |
| U2 | Underspecification | LOW | tasks.md:L72-78 (T001); spec.md:L63-66 (Sequencing, "relayed by the orchestrator"); approvals.md (no merge-in row) | Carried from the previous reports. T001 has an agent merge `origin/main` on the orchestrator's confirmation. The operator's direction exists only as spec prose, with no gate row in approvals.md. | Have the orchestrator record the merge-in decision with `record-gate.sh` before T001, or have T001 name the row it relies on. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit contract | Yes | T017, T025, T035 | |
| FR-002 desktop suite | Yes | T014–T017, T019–T021 | Suite-level check order not pinned for desktop (U6) |
| FR-003 dashboard-web suite | Yes | T023, T025, T028, T029 | Check order pinned (T025) |
| FR-004 integration tool | Yes | T025, T026, T029 | `build_errors` pinned by T025, not cited by T029 (C3) |
| FR-005 dormant e2e spec | Yes | T024, T025, T029 | |
| FR-006 test_pathspec | Yes | T016, T020, T024, T028 | |
| FR-007 shared fixtures | Yes | T016, T024, T028 | |
| FR-008 cargo scope, leg-only | Yes | T008, T012, T018, T032, T035, T038, T039 | |
| FR-009 opt-in legs | Yes | T031, T035, T036, T038 | |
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
| SC-003 main unchanged | Yes | T002, T003, T017, T025 | |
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
| Runner environment.`STORY_TEST_LEGS` | data-model.md:L33 | T039 (cited, comma-separated, set even when empty) | Covered |
| Runner environment.`STORY_TEST_LEG_ONLY` | data-model.md:L34 | T039 (cited); test T032 (cited) | Covered |
| Runner environment.`STORY_TEST_DESKTOP_TYPECHECK` | data-model.md:L35 | T022; test T018 (cited) | Covered |
| Run result.`suites.desktop` | data-model.md:L39 | T021 (cited) | Covered; the check order is not pinned in T017 (U6) |
| Run result.`suites["dashboard-web"]` | data-model.md:L39-40 | T029 (cited) | Covered |
| Run result.suite-level `problems` (and check order) | data-model.md:L41-46, L73-75 | T021, T029 (cited); tests T017, T025 (cited) | Covered; strings match the closed list word for word; order pinned by T025 only (U6) |
| Run result.integration `build_errors` | data-model.md:L47-49 | none (test T025 only) | **Uncovered by an implementing task (C3)**; T025's statement agrees with the canonical text |
| Run result.not-run record `{"not_run": "package absent"}` | data-model.md:L50-51 | T017, T020 | Covered |
| Run result.`V.problems` | data-model.md:L52-53 | T002, T007 | Covered |
| Run result.`T.tool`, `T.variant` | data-model.md:L54 | T019, T021 (cited) | Covered |
| Run result.`T.suppressed` | data-model.md:L55-57 | T015, T019 | Covered |
| Run result.`T.problems` | data-model.md:L54, L71-72 | T015, T019 | Covered |
| Run result.legs entry `prerequisites` | data-model.md:L58-59 | T038 (cited); test T035 (cited) | Covered |
| Run result.`legs`, `leg_only`, `leg_only_source` | data-model.md:L60 | T038 | Covered |
| tdd-check.json.`legs`, `legs_differ_at` | data-model.md:L81-83 | T039 | Covered |
| Leg opt-in record.`legs` (sorted, duplicate-free subset) | contracts/legs-record.md:L9-10 | T032, T039 | Covered |

One field has no implementing-task citation (C3). No task-stated constraint contradicts data-model.md: T025's
`build_errors` clause, "no vitest run" and the `tools` empty / still-run cases match data-model.md L43-49.

**Constitution Alignment Issues:** none.

- Every red commit (T004, T011, T018, T027, T037, T044) holds only `tooling/speckit/test/**` and requires
  `"tests_only":true` (VIII).
- A check that did not run is never a pass. Suite-level check failures are 2, a failed integration build is 2, and
  not-run and skipped records are neutral, never a pass.
- Evidence is redacted and worktree-relative (VII).
- `legs.json` is written by the orchestrator's script and denied to the implement role (IX).
- G2 is a gap in the approval record, not a conflict: an operator approval of the `192c3248` amendment before the
  tasks gate meets VIII and IX.

**Unmapped Tasks:** none. T001 (Phase 0 prerequisite) maps to the spec's Sequencing note, and T040 (ocelle-run
step) maps to FR-010.

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-020, SC-001 to SC-006)
- Total Tasks: 49 (T001 to T049)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 1
- Critical Issues Count: 0

### Next Actions

- There are no CRITICAL findings. Resolve the one HIGH finding (C3) before `/speckit-implement` and the tasks gate.
- C3 (HIGH): in tasks.md, T029 cites data-model.md "Run result file" integration `build_errors`. This is a one-clause
  edit to tasks.md.
- G2 (MEDIUM): align plan D3 and D4 with data-model.md L43-49 (this is a `/speckit-plan` amendment). Then the
  orchestrator records the operator's approval of the `192c3248` amendment, or names it in the tasks-gate note.
- U6 (MEDIUM): extend T017 with the `desktop` check-order cases, as T025 does for `dashboard-web`.
- U7, D1 and U2 (LOW): state the full integration entry after a failed build, keep membership in one exit-mapping
  row, and have the orchestrator record the merge-in decision before T001.
- After any of these edits, re-run `/speckit-squad-analyze`. Any edit to spec, plan, design or tasks makes this
  report stale.
