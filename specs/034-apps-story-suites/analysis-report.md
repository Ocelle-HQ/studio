---
analyzed_at: 2026-12-31T21:29:44Z
input_digest: sha256:0d35562301a87fc5f18be011d519d9d6c8f3f4aead7a255402e930067f02583e
critical: 0
high: 0
medium: 2
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/034-apps-story-suites`, analysed at HEAD `088f398a`. Since the previous report (`5cc2f5f0`, written
against `23957cfa`: 0 critical, 1 high, 1 medium, 1 low), two commits changed the inputs. `54b7ecd7` edits tasks.md
(T023, T025, T029: dashboard-web workspace membership). `088f398a` amends data-model.md, plan D3 and
contracts/exit-mapping.md, which add suite-level `problems` ("operator Q1 (a)"), and aligns T017, T021, T025 and T029.
Artifacts read: spec.md, plan.md, tasks.md, data-model.md, contracts/exit-mapping.md, contracts/selection.md,
contracts/legs-record.md, quickstart.md and approvals.md, checked against constitution 1.2.0. research.md is unchanged
since the previous report. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks.

**State of the previous findings.**

- I1 (HIGH) is resolved. data-model.md L39-44 and L68-70, plan D3 L148-153 and exit-mapping L106-108 now define a
  suite-level `problems?` for `desktop` and `dashboard-web`. That entry holds the script, coverage and
  workspace-membership strings. The `tsc` vocabulary and svelte-check's vocabulary now keep tool output only, and
  tools that did not start have no entry. T017, T021, T025 and T029 record the strings in that entry, so the tasks
  and the design agree.
- C2 (MEDIUM) is resolved. T023's fixture workspace lists the stand-in package as a member. T025 pins the non-member
  case, and T029 implements the membership check.
- U2 (LOW) is carried unchanged.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| G1 | Underspecification | MEDIUM | plan.md:L148 ("amended at the tasks stage, operator answer Q1 (a)"); data-model.md:L41, L68; contracts/exit-mapping.md:L106; approvals.md (last `plan` row at `8114a0b1`, no Q1 row); commit `088f398a` | The approved plan and design were amended after the plan gate. The plan was approved at `8114a0b1`, and `088f398a` is the only later change to plan.md, data-model.md and contracts/. The amendment cites an operator answer, "Q1 (a)", that has no row in approvals.md and no other record in the feature directory. Constitution VIII judges acceptance on "operator decisions with the operator's id", and IX keeps plan approval with the operator. The decision itself may be valid, but the repository has no evidence of it. This is not a constitution conflict as long as the decision is recorded before the tasks gate. | Before the tasks gate, the orchestrator records Q1 with `record-gate.sh` (gate id, choice `option-a`, the operator's id). The tasks-gate note should then state that it covers the plan, data-model and contract amendment of `088f398a`. |
| U4 | Underspecification | MEDIUM | plan.md:L208-210 (D4: build failure "is 2 with its errors recorded as the cargo mapping records them"); spec.md FR-004 L389-391 ("build failure is 2 with its errors recorded"); data-model.md:L39-40, L47-48 (`integration: V \| {"skipped": …}`, where `V` is `{exit, unhandled, files, outside, problems?}`); tasks.md:L279 (T025 "build failure → 2 with errors"), L298 (T029) | The data model does not say where the integration tool's binary-build errors go. The cargo mapping's record is 014's `build_errors[]` on a cargo entry (014 data-model L26). The integration entry has the `V` shape, which has no such field, and the build failure is not in the suite-level list or the vitest closed list. An implementer must invent the field, and T025 cannot pin it by name. | Amend data-model.md "Run result file". Either add `build_errors?` (014's shape) to `suites["dashboard-web"].tools.integration` for a failed binary build, or name the problem string (for example `could not start: binary build failed`) together with the field that holds the compiler errors. T025 and T029 should then cite that field. This is a design edit, not an implementation edit. |
| I2 | Inconsistency | LOW | contracts/exit-mapping.md:L92 (typecheck row, column 2: "the package script absent or different from the expected text; the typecheck not covering a test-root file"); data-model.md:L41-44, L68-70; plan.md:L148-153 | After Q1 (a), the script and coverage causes are suite-level. They are recorded in the suite's `problems`, and a script failure leaves no `typecheck` entry. The exit-mapping table still lists them in the typecheck tool's 2 column, beside the tool's own causes. The exit (2) is the same either way, so this affects only where a reader looks. | In the exit-mapping table, move the two causes to the `desktop`, `dashboard-web`: root row (beside workspace membership), or mark them "suite-level, recorded in the suite's `problems`". |
| U5 | Underspecification | LOW | data-model.md:L43-44 ("A tool the runner did not start because a suite-level check failed has no entry"); plan.md:L167-182 (D3: the script check runs before the typecheck and the coverage check after it); tasks.md:L210-213 (T017: no tool entries for membership; "no `typecheck` entry for a script failure"), L273-274 (T025) | The design does not say which tools still run after a suite-level check fails. For membership, T017 says no tool entries. For a script failure, only the `typecheck` entry is said to be absent, and nothing says whether `vitest`, `unit` or `integration` still run (and so build the binaries). For a coverage failure, which comes after the typecheck, nothing says whether the vitest tools run. The suite is 2 in every case, but the result entries and the cost (the integration build) differ. | State the rule once in data-model.md or plan D3, for example: "a failed suite-level check stops the suite's remaining tools", or "only the typecheck depends on the script check". Then have T017 and T025 pin the presence or absence of the other tool entries in each case. |
| U2 | Underspecification | LOW | tasks.md:L72-78 (T001); spec.md:L63-66 (Sequencing, "relayed by the orchestrator"); approvals.md (no merge-in row) | Carried from the previous report. T001 has an agent merge `origin/main` on the orchestrator's confirmation. The operator's direction exists only as spec prose, with no gate row in approvals.md. | Have the orchestrator record the merge-in decision with `record-gate.sh` before T001, or have T001 name the row it relies on. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit contract | Yes | T017, T025, T035 | |
| FR-002 desktop suite | Yes | T014–T017, T019–T021 | Suite-level problems now defined |
| FR-003 dashboard-web suite | Yes | T023, T025, T028, T029 | Membership pinned (T025) and implemented (T029) |
| FR-004 integration tool | Yes | T025, T026, T029 | Build-error record location undefined (U4) |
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
| SC-003 main unchanged | Yes | T002, T003, T017, T025 | svelte-check entry and vocabulary unchanged (T025) |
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
| Run result.`suites.desktop` (`problems?`, `tools.typecheck?`, `tools.vitest?`) | data-model.md:L39 | T021 (cited) | Covered; T017's "no tool entries" for membership matches the optional tools |
| Run result.`suites["dashboard-web"]` | data-model.md:L39-40 | T029 (cited) | Covered; integration build-error field undefined (U4) |
| Run result.suite-level `problems` | data-model.md:L41-44, L68-70 | T021, T029 (cited); tests T017, T025 (cited) | Covered; strings match the closed list word for word |
| Run result.not-run record `{"not_run": "package absent"}` | data-model.md:L45-46 | T017, T020 | Covered |
| Run result.`V.problems` | data-model.md:L47-48 | T002, T007 | Covered |
| Run result.`T.tool`, `T.variant` | data-model.md:L49 | T019, T021 (cited) | Covered |
| Run result.`T.suppressed` | data-model.md:L50-52 | T015, T019 | Covered |
| Run result.`T.problems` | data-model.md:L49, L64-67 | T015, T019 | Covered; tool output only now, consistent with T017 and T025 |
| Run result.legs entry `prerequisites` | data-model.md:L53-54 | T038 (cited); test T035 (cited) | Covered |
| Run result.`legs`, `leg_only`, `leg_only_source` | data-model.md:L55 | T038 | Covered |
| tdd-check.json.`legs`, `legs_differ_at` | data-model.md:L76-78 | T039 | Covered |
| Leg opt-in record.`legs` (sorted, duplicate-free subset) | contracts/legs-record.md:L9-10 | T032, T039 | Covered |

No unresolved field citation remains, and no task-stated constraint contradicts data-model.md.

**Constitution Alignment Issues:** none.

- Every red commit (T004, T011, T018, T027, T037, T044) holds only `tooling/speckit/test/**` and requires
  `"tests_only":true` (VIII).
- A check that did not run is never a pass. Suite-level check failures are 2, and not-run and skipped records are
  neutral, never a pass.
- Evidence is redacted and worktree-relative (VII).
- `legs.json` is written by the orchestrator's script and denied to the implement role (IX).
- G1 is a gap in the decision record, not a conflict: recording Q1 (a) before the tasks gate meets VIII and IX.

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

- There are no CRITICAL or HIGH findings. The tasks gate may proceed once G1 is closed.
- G1 (MEDIUM): the orchestrator records the operator's answer Q1 (a) with `record-gate.sh` before the tasks gate,
  and the tasks-gate note names the plan, data-model and contract amendment of `088f398a`.
- U4 (MEDIUM): add the integration tool's build-error field (or problem string and field) to data-model.md "Run
  result file". This is a design edit for the orchestrator and operator. Then have T025 and T029 cite it.
- I2 and U5 (LOW): move the script and coverage causes to the root row in contracts/exit-mapping.md, and state which
  tools run after a failed suite-level check. These are design edits, followed by the matching T017 and T025 pins.
- U2 (LOW): the orchestrator records the merge-in decision before T001.
- If any of these edits are made, re-run `/speckit-squad-analyze`. Any edit to spec, plan, design or tasks makes this
  report stale.
