---
analyzed_at: 2026-12-31T21:34:57Z
input_digest: sha256:64769ab8c1713cf473c6d2b978ab975c29087656a89e2c77f1eb3921b94bbf33
critical: 0
high: 0
medium: 1
low: 1
coverage: 100
---

## Specification Analysis Report

Feature: `specs/034-apps-story-suites`, analysed at HEAD `b936d230`. The previous report (`7f88eb54`, written
against `1b092d7f`) had 0 critical, 0 high, 2 medium and 2 low findings. One commit changed the inputs since then:
`b936d230` amends contracts/exit-mapping.md L9 and L11 (workspace membership moved from the root row to the
suite-level row) and tasks.md T025 (L280, the full integration entry after a failed binary build). spec.md, plan.md,
data-model.md, research.md, quickstart.md, contracts/selection.md, contracts/legs-record.md and approvals.md have not
changed. The artifacts were checked against constitution 1.2.0. `.specify/extensions.yml` registers no
`before_analyze` or `after_analyze` hooks.

**State of the previous findings.**

- U8 (MEDIUM) is resolved. T025 (tasks.md L280) now pins the integration entry after a failed build as exactly
  `exit: 2`, `files: []`, `outside: []`, `unhandled: 0`, `problems: ["could not start: integration binaries did not
  build"]`, with `build_errors` present and no vitest run. This matches data-model.md L47-50 word for word.
- I3 (LOW) is resolved. exit-mapping L11 (suite-level row) now lists "not a pnpm workspace package" together with the
  script check under "no tool of the suite runs", and the root row L9 keeps only the manifest causes. This matches
  data-model.md L41-46, plan D3 (plan.md L148-155) and the problem-string paragraph (exit-mapping L25-27).
- G2 (MEDIUM) is carried, with one more amendment in scope: `b936d230` changes a contract (exit-mapping L9, L11)
  after the latest `plan approve` row (`088f398a`), in addition to `192c3248` and `1b092d7f`.
- U2 (LOW) is carried unchanged.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| G2 | Underspecification | MEDIUM | approvals.md (last `plan` row at `088f398a`); commits `192c3248`, `1b092d7f` and `b936d230` (data-model.md:L41-50, contracts/exit-mapping.md:L9-11, plan.md:L153-155, plan.md:L212-214) | The design was amended three times after the latest plan approval: the suite-level check order (membership and script check before any tool, `tools` empty; coverage check after the typecheck, other tools still run), the integration `build_errors` field, no vitest run after a failed build, the fixed problem string for that case, and the move of membership into the suite-level exit row. The artifacts now agree with one another, but no operator approval row covers these amendments. Constitution VIII and IX keep design acceptance with the operator. This is not a conflict as long as the amendments are approved before the tasks gate. | Have the orchestrator record the operator's approval of the `192c3248`, `1b092d7f` and `b936d230` amendments with `record-gate.sh`, or name them in the tasks-gate note. |
| U2 | Underspecification | LOW | tasks.md:L72-78 (T001); spec.md:L63-66 (Sequencing, "relayed by the orchestrator"); approvals.md (no merge-in row) | Carried from the previous reports. T001 has an agent merge `origin/main` on the orchestrator's confirmation. The operator's direction exists only as spec prose, with no gate row in approvals.md. | Have the orchestrator record the merge-in decision with `record-gate.sh` before T001, or have T001 name the row it relies on. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit contract | Yes | T017, T025, T035 | |
| FR-002 desktop suite | Yes | T014–T017, T019–T021 | Check order pinned (T017) |
| FR-003 dashboard-web suite | Yes | T023, T025, T028, T029 | Check order pinned (T025) |
| FR-004 integration tool | Yes | T025, T026, T029 | `build_errors` and the full entry after a failed build pinned (T025) and implemented (T029) |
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
| Run result.`suites.desktop` | data-model.md:L39 | T021 (cited) | Covered |
| Run result.`suites["dashboard-web"]` | data-model.md:L39-40 | T029 (cited) | Covered |
| Run result.suite-level `problems` (and check order) | data-model.md:L41-46, L74-76 | T021, T029 (cited); tests T017, T025 (cited) | Covered; strings match the closed list word for word; order pinned for both suites |
| Run result.integration `build_errors` (and the entry after a failed build) | data-model.md:L47-50 | T029 (cited); test T025 (cited) | Covered; T025 pins the full entry word for word |
| Run result.not-run record `{"not_run": "package absent"}` | data-model.md:L51-52 | T017, T020 | Covered |
| Run result.`V.problems` | data-model.md:L53-54 | T002, T007 | Covered |
| Run result.`T.tool`, `T.variant` | data-model.md:L55 | T019, T021 (cited) | Covered |
| Run result.`T.suppressed` | data-model.md:L56-58 | T015, T019 | Covered |
| Run result.`T.problems` | data-model.md:L55, L72-73 | T015, T019 | Covered |
| Run result.legs entry `prerequisites` | data-model.md:L59-60 | T038 (cited); test T035 (cited) | Covered |
| Run result.`legs`, `leg_only`, `leg_only_source` | data-model.md:L61 | T038 | Covered |
| tdd-check.json.`legs`, `legs_differ_at` | data-model.md:L82-84 | T039 | Covered |
| Leg opt-in record.`legs` (sorted, duplicate-free subset) | contracts/legs-record.md:L9-10 | T032, T039 | Covered |

Every constrained field has an implementing-task citation. No task-stated constraint contradicts data-model.md:
T017's and T025's check-order cases and T025's failed-build entry match data-model.md L43-50, and exit-mapping L9-11
now places membership where data-model.md and plan D3 do.

**Constitution Alignment Issues:** none.

- Every red commit (T004, T011, T018, T027, T037, T044) holds only `tooling/speckit/test/**` and requires
  `"tests_only":true` (VIII).
- A check that did not run is never a pass. Suite-level check failures are 2, a failed integration build is 2 with a
  fixed problem string, and not-run and skipped records are neutral, never a pass.
- Evidence is redacted and worktree-relative (VII).
- `legs.json` is written by the orchestrator's script and denied to the implement role (IX).
- G2 is a gap in the approval record, not a conflict: an operator approval of the `192c3248`, `1b092d7f` and
  `b936d230` amendments before the tasks gate meets VIII and IX.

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

- There are no CRITICAL or HIGH findings. The feature may proceed to the tasks gate and `/speckit-implement` once G2
  is settled.
- G2 (MEDIUM): the orchestrator records the operator's approval of the `192c3248`, `1b092d7f` and `b936d230` design
  amendments with `record-gate.sh`, or names them in the tasks-gate note.
- U2 (LOW): the orchestrator records the merge-in decision before T001.
- After any edit to spec, plan, design or tasks, re-run `/speckit-squad-analyze`; such an edit makes this report
  stale.
