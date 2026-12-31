---
analyzed_at: 2026-12-31T21:44:23Z
input_digest: sha256:61be15b2ccbcf2d2137efbfaee6ce70b10df2a2097b948dc2f693561e94f9e84
critical: 0
high: 0
medium: 1
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/034-apps-story-suites`, analysed at HEAD `7abb8e27`. The previous report (`f95eed7e`, written
against `b936d230`) had 0 critical, 0 high, 1 medium and 1 low finding. Since then, `1eadfe9c` added a `plan approve`
row at HEAD `b936d230`, `4c0921fd` added the architecture execution receipt (`reviews/execution/architecture-1.json`,
ARCH-001 blocking, ARCH-002 to ARCH-004 notes), and `7abb8e27` amended tasks.md: T014, T022, T023, T030, T031 and T041
for ARCH-002 (the fixtures fit the repository gates; `pnpm hygiene` and `pnpm lint` at each phase sync), T035 and T038
for ARCH-001 (the exact `frontendDist` clear), and T049 for ARCH-003 (the items the 016 and 017 lanes must change).
spec.md, plan.md, data-model.md, research.md, quickstart.md and the three contracts have not changed. The artifacts
were checked against constitution 1.2.0. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze`
hooks.

**State of the previous findings.**

- G2 (MEDIUM) is resolved. The `plan approve` row of 2026-12-31T21:35:29Z (approvals.md L17) is bound to HEAD
  `b936d230`, so it covers the `192c3248`, `1b092d7f` and `b936d230` design amendments (ARCH-004 agrees).
- U2 (LOW) is carried unchanged. ARCH-004 raises the same gap.

**New in `7abb8e27`.** ARCH-002 and ARCH-003 are met in the tasks as their remedies ask (T014 L194-197, T023
L272-274, T031 L332-336, T022 L250-251, T030 L309-310, T041 L414-415; T049 L462-468). ARCH-001 is met in T035
(L356-369) and T038 (L396-405). The new rule lives only in tasks.md, though: plan D7 and the exit-mapping contract
still describe the weaker rule (I4). One part of the new rule is underspecified (U9).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I4 | Inconsistency | MEDIUM | tasks.md:L351 (T035 cites "contracts/exit-mapping.md cargo and leg rows"), tasks.md:L356-369, tasks.md:L396-405; plan.md:L274-275 (D7); plan.md:L78 (Constitution Check VII); contracts/exit-mapping.md:L17; research.md:L88-99 (R7) | T035 and T038 now refuse four `frontendDist` cases (outside `apps/desktop`, a symlinked component, `apps/desktop` itself, a directory holding tracked files), each with its own `could not start: frontendDist refused: <cause>` string, and they require `lstat`, `realpath` and `git ls-files` checks before the `rm -rf`. The design still says only "resolved inside `apps/desktop` (a path outside it is 2)" in plan D7, the leg row of exit-mapping.md lists only "`frontendDist` outside `apps/desktop`", and plan's Constitution Check row VII says the clear "refuses any path outside `apps/desktop`". T035 cites the contract row as its source but pins more than that row holds. The tasks are stricter than the design, so nothing conflicts at run time, but a safety rule (the runner deleting files named by the judged tree) is defined only in tasks.md and is not part of any approved design, and 016 T031, which quotes the runner's wording, reads the contract. The new strings fit data-model.md L78 (`could not start: <detail>`), and refusal giving `build_minimal: "failed"` matches the existing T035 mapping. | Amend plan D7 (and the row VII text) and the `studio-desktop` leg row of contracts/exit-mapping.md to state the four refusal causes and their strings as T038 does, and seek the operator's plan approval of that amendment; or have the orchestrator name the `7abb8e27` design change in the tasks-gate note so that the operator approves it there. |
| U9 | Underspecification | LOW | tasks.md:L399-400 (T038) | T038 requires "the `realpath` of the deepest existing component to equal its lexical path inside the worktree", but `lstat` checks only the components from the worktree root down. If the worktree root itself lies under a symlinked ancestor (for example a temporary directory reached through a link, as on some hosts), a comparison of absolute paths refuses every `frontendDist`, including T035's green case, unless the lexical side is built from the worktree root's own `realpath`. The failure would be closed (2), not silent, so this is LOW. | State in T038 that the comparison is relative to the worktree root (`realpath(root)` joined with the checked relative path, or `path.relative(realpath(root), realpath(dir))` equal to the lexical relative path). |
| U2 | Underspecification | LOW | tasks.md:L72-78 (T001); spec.md:L63-66 (Sequencing, "relayed by the orchestrator"); approvals.md (no merge-in row) | Carried from the previous reports (and ARCH-004). T001 has an agent merge `origin/main` on the orchestrator's confirmation. The operator's direction exists only as spec prose, with no gate row in approvals.md. | Have the orchestrator record the merge-in decision with `record-gate.sh` before T001, or have T001 name the row it relies on. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit contract | Yes | T017, T025, T035 | |
| FR-002 desktop suite | Yes | T014–T017, T019–T021 | Check order pinned (T017) |
| FR-003 dashboard-web suite | Yes | T023, T025, T028, T029 | Check order pinned (T025) |
| FR-004 integration tool | Yes | T025, T026, T029 | `build_errors` and the entry after a failed build pinned (T025) |
| FR-005 dormant e2e spec | Yes | T024, T025, T029 | |
| FR-006 test_pathspec | Yes | T016, T020, T024, T028 | |
| FR-007 shared fixtures | Yes | T016, T024, T028 | |
| FR-008 cargo scope, leg-only | Yes | T008, T012, T018, T032, T035, T038, T039 | |
| FR-009 opt-in legs | Yes | T031, T035, T036, T038 | `frontendDist` clear pinned (T035, T038); see I4, U9 |
| FR-010 opt-in record | Yes | T032–T035, T039, T040 | |
| FR-011 FR-018 extension | Yes | T043, T045 | |
| FR-012 absent package | Yes | T042, T045 | |
| FR-013 problems[] | Yes | T002, T003, T005, T006, T015 | |
| FR-014 amend 014 and docs | Yes | T007, T013, T046, T047 | |
| FR-015 no CI change, sync | Yes | T007, T013, T022, T030, T041, T049 | Constraint; sync, `pnpm hygiene` and `pnpm lint` per phase |
| FR-016 no new dependency, fixtures | Yes | T014, T023, T031 | Fixtures declare no dependencies (T014, T023) or only exact ones (T031) |
| FR-017 no absolute path | Yes | T017, T025, T035, T038 | Refusal strings never carry the configured value or the resolved path |
| FR-018 pins and mapping | Yes | T049 | Cross-lane items listed (ARCH-003) |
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
| Run result.suite-level `problems` (and check order) | data-model.md:L41-46, L74-76 | T021, T029 (cited); tests T017, T025 (cited) | Covered; strings match the closed list word for word |
| Run result.integration `build_errors` (and the entry after a failed build) | data-model.md:L47-50 | T029 (cited); test T025 (cited) | Covered; T025 pins the full entry word for word |
| Run result.not-run record `{"not_run": "package absent"}` | data-model.md:L51-52 | T017, T020 | Covered |
| Run result.`V.problems` | data-model.md:L53-54 | T002, T007 | Covered |
| Run result.`T.tool`, `T.variant` | data-model.md:L55 | T019, T021 (cited) | Covered |
| Run result.`T.suppressed` | data-model.md:L56-58 | T015, T019 | Covered |
| Run result.`T.problems` | data-model.md:L55, L72-73 | T015, T019 | Covered |
| Run result.legs entry `prerequisites` | data-model.md:L59-60 | T038 (cited); test T035 (cited) | Covered; a `frontendDist` refusal gives `build_minimal: "failed"`, later keys `"skipped"`, consistent with the value set |
| Run result.legs entry `problems` (leg causes) | data-model.md:L60, L78 | T035, T038 | Covered; the four `could not start: frontendDist refused: <cause>` strings fit `could not start: <detail>` |
| Run result.`legs`, `leg_only`, `leg_only_source` | data-model.md:L61 | T038 | Covered |
| tdd-check.json.`legs`, `legs_differ_at` | data-model.md:L82-84 | T039 | Covered |
| Leg opt-in record.`legs` (sorted, duplicate-free subset) | contracts/legs-record.md:L9-10 | T032, T039 | Covered |

Every constrained field has an implementing-task citation. No task-stated constraint contradicts data-model.md. The
`frontendDist` refusal causes go beyond plan D7 and the exit-mapping leg row, not beyond data-model.md (I4).

**Constitution Alignment Issues:** none.

- Every red commit (T004, T011, T018, T027, T037, T044) holds only `tooling/speckit/test/**` and requires
  `"tests_only":true` (VIII).
- A check that did not run is never a pass. Suite-level check failures are 2, a failed integration build is 2 with a
  fixed problem string, a `frontendDist` refusal is 2 before anything is removed, and not-run and skipped records are
  neutral, never a pass (VIII).
- Evidence is redacted and worktree-relative; refusal strings and log lines never carry the configured value or the
  resolved path (VII, FR-017).
- The committed fixtures now meet the hygiene gate (licence field, no dependency ranges, no changed-files mode, no
  committed symbolic link, `pnpm lint`), and each phase sync runs `pnpm hygiene` (VII: the hygiene gate passes on
  every commit that lands). The symbolic links T035 needs are created at run time, never committed.
- `legs.json` is written by the orchestrator's script and denied to the implement role (IX).
- I4 is a gap between the tasks and the approved design, not a conflict: the tasks are stricter, and the operator
  approves the tasks at the tasks gate (IX).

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

- There are no CRITICAL or HIGH findings. The feature may proceed to the tasks gate and `/speckit-implement`.
- I4 (MEDIUM): amend plan D7, plan's row VII and the `studio-desktop` leg row of contracts/exit-mapping.md to state
  the four `frontendDist` refusal causes (Planner, then a plan re-approval), or have the orchestrator name the
  `7abb8e27` design change in the tasks-gate note.
- U9 (LOW): make T038's `realpath` comparison relative to the worktree root's own `realpath` (manual edit of
  tasks.md).
- U2 (LOW): the orchestrator records the merge-in decision with `record-gate.sh` before T001.
- After any edit to spec, plan, design or tasks, re-run `/speckit-squad-analyze`; such an edit makes this report
  stale.
