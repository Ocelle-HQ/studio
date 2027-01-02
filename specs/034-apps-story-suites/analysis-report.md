---
analyzed_at: 2027-01-02T12:44:42Z
input_digest: sha256:bd05cc534f57511d1bdce1df4694d228f06967ffdb06db627b6f1be9bf3932f3
critical: 0
high: 0
medium: 2
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/034-apps-story-suites`, analysed at HEAD `2fde0689`. The previous report (`920819f1`, written
against `e6bc4120`) had 0 critical, 0 high, 1 medium (I4) and 1 low (U2) finding. Since then:

- `df527f9e` recorded the tasks gate (`tasks approve`, HEAD `cb4a0b24`, note "G1 a stricter frontendDist clear
  approved; G2 a document in T046; G3 main-merge row at T001; G4 a").
- `5d16b0ce` merged `origin/main` `191b6a26` (with 032, `748b21d3`) into the branch, and `726b5ca1` recorded
  `main-merge accept` for it. `origin/main` is still `191b6a26`.
- `2fde0689` moved T001 unchanged from a "Phase 0" heading to a "Precondition" heading at the top of phase 1
  (tasks.md L83-91) and changed the Dependencies line (L476). That is the only change to an analysed file.

spec.md, plan.md, data-model.md, research.md, quickstart.md and the three contracts are unchanged since `7abb8e27`.
The artifacts were checked against constitution 1.2.0 (unchanged). `.specify/extensions.yml` registers no
`before_analyze` or `after_analyze` hooks.

**State of the previous findings.**

- I4 (MEDIUM) is resolved. The operator approved the stricter `frontendDist` clear at the tasks gate (G1). That was
  the second remedy the previous report offered. Plan D7, plan row VII and the exit-mapping leg row still name only
  "outside `apps/desktop`". That is now an approved gap, not an open one.
- U2 (LOW) is resolved. The `main-merge accept` row (HEAD `5d16b0ce`) records the operator's merge-in decision, and
  the tasks-gate note ties it to T001 (G3).

**Check of the moved T001.** `story_phase_table` now reads six phases (1: 7 tasks T001-T007, 2: 6, 3: 9, 4: 8, 5: 11,
6: 8; 49 tasks in all). `story_require_phase` accepts only `^[1-9][0-9]*$`, so the old Phase 0 heading would have
made `base.sh 1` call `units.sh --require-phase 0` and fail. The move fixes that. `units.sh` counts T001 as a task of
phase 1, so phase 1 is complete only once T001 is ticked. T001's record goes to `reviews/phase-1/notes.md`, a
review-only path, so the red commit T004 stays tests-only (VIII). The move creates no ordering contradiction. The
findings below come from the 032 merge and the tasks-gate note, which are evidence the earlier reports did not have.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Coverage Gap | MEDIUM | tasks.md:L450-454 (T046); tasks.md:L390-407 (T038); approvals.md tasks row (note "G2 a document in T046"); reviews/execution/architecture-2.json ARCH-003 | The tasks gate answered ARCH-003 with "G2 a document in T046". Read against ARCH-003's remedy, that means the docs state that the `frontendDist` clear removes whatever untracked directory `frontendDist` names below `apps/desktop`, such as `../node_modules` or a target under `src-tauri`. T046's text is unchanged since the gate. It lists the suites, legs, opt-in wording, reverse case, CI scope, FR-016 limits and typecheck pairs, but not this. T038 sends only the `"skipped"` meaning to T046's docs. An implementer following T046 would not write the operator's chosen remedy. | Add the clear's removal scope to T046 (and the runner header in T038), in the words of the G2 answer. If G2 meant something else, have the orchestrator name it in tasks.md. |
| U11 | Underspecification | MEDIUM | plan.md:L117-119 (D2, "aligned with 032's landed `STORY_TEST_BROWSER_SKIPPED` form if that is the shape on `main` (one mechanism, not two)"); data-model.md:L31 (`STORY_TEST_SHARED_ONLY`); tasks.md:L85-91 (T001 "align `shared_only` with them"), L245-249 (T022); tooling/speckit/bin/story-test.sh:L155-156, L273 on HEAD | After the 032 merge, `main`'s runner has `STORY_TEST_BROWSER_SKIPPED` as newline-separated `<package><TAB><reason>` lines. Its regex admits only the packages `mission-ui` and `mission-shell` and the reasons `source-only` or `shared input only`. Its meaning is that a browser tool is not run, whether or not the package exists. Plan D2's condition ("if that is the shape on `main`") now holds on its face. But data-model.md L31 and T022 pin a separate `STORY_TEST_SHARED_ONLY` (suites, not packages, and not-run only when the manifest is absent). T001 says only "align". The tasks say implementation never edits data-model.md. So the implementer cannot tell whether to reuse 032's variable (which means widening its regex and changing its line form) or keep the second variable the data model defines. Either choice contradicts one approved artifact. | Before T010, settle it: the orchestrator or Planner states in tasks.md (T001 or T022) which form wins. If it is 032's variable, amend plan D2 or data-model.md with the operator's approval. If it is `STORY_TEST_SHARED_ONLY`, strike the "one mechanism" clause of D2 as not applicable, since the meanings differ. |
| I5 | Inconsistency | LOW | tasks.md:L83-91 (T001); approvals.md `main-merge accept` row (HEAD `5d16b0ce`) | T001 still tells its executor to confirm with the orchestrator and run `git merge --no-edit origin/main`. That merge was done (`5d16b0ce`) and accepted by the operator, but the task is unticked and does not name the row. If `origin/main` moves before T001 is worked, doing T001 as written merges commits that the accepted row (`191b6a26`) does not cover. The merge would also land after `base.sh 1` if phase 1 is already started, and enter the phase-1 review diff. The notes record (032's keys and skip variable) is still open. | Reword T001 to cite the `main-merge accept` row and `5d16b0ce` as the merge, leaving only the checks and the notes record. Any further merge of main goes through its own gate. |
| I6 | Inconsistency | LOW | tasks.md:L450-451 (T046: rewrite "four suites", "runs all four"); docs/development-workflow.md:L297 on HEAD ("It has five suites (specs 014 and 032)") | After the 032 merge, the strings T046 tells the implementer to rewrite no longer exist. The doc says "five suites", and "runs all four" does not occur. Plan L365 already allows "or the count as it stands after 032", so the intent is clear. | Update T046's quoted strings to the wording on HEAD. |
| I7 | Inconsistency | LOW | approvals.md tasks row (HEAD `cb4a0b24`); reviews/execution/architecture-2.json (`head` `920819f1`, `input_digest` `sha256:7ecc33f2...`); commit `2fde0689` | The tasks approval and post-task architecture receipt 2 are bound to tasks.md as it was before `2fde0689`. `architecture-check.sh execution-status` now exits 2: "stale architecture execution receipt: the tasks digest changed". The change moves a heading only, and T001's text is byte-identical. But the gate records no longer describe the current tasks.md, and the run's fail-closed checks read the receipt. | The orchestrator runs a fresh post-task architecture receipt (`execution-input`, then `execution-status`) on this tasks.md. The operator decides whether the tasks gate needs a new row. |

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
| FR-009 opt-in legs | Yes | T031, T035, T036, T038 | `frontendDist` clear pinned (T035, T038), including the symlinked-parent green case; stricter clear approved at the tasks gate (G1) |
| FR-010 opt-in record | Yes | T032–T035, T039, T040 | |
| FR-011 FR-018 extension | Yes | T043, T045 | |
| FR-012 absent package | Yes | T042, T045 | |
| FR-013 problems[] | Yes | T002, T003, T005, T006, T015 | |
| FR-014 amend 014 and docs | Yes | T007, T013, T046, T047 | See I6 (T046 quotes pre-032 wording) and C1 (G2 not in T046) |
| FR-015 no CI change, sync | Yes | T007, T013, T022, T030, T041, T049 | Constraint; sync, `pnpm hygiene` and `pnpm lint` per phase |
| FR-016 no new dependency, fixtures | Yes | T014, T023, T031 | Fixtures declare no dependencies (T014, T023) or only exact ones (T031) |
| FR-017 no absolute path | Yes | T017, T025, T035, T038 | Refusal strings never carry the configured value or the resolved path |
| FR-018 pins and mapping | Yes | T049 | Cross-lane items listed (ARCH-003) |
| FR-019 not-run record | Yes | T010, T017, T018, T020–T022, T025 | See U11 (variable alignment with 032) |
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
| Runner environment.`STORY_TEST_SHARED_ONLY` | data-model.md:L31 | T022 (cited, newline-separated) | Covered; plan D2 L118-119 makes its form conditional on 032's landed variable (U11) |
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
`frontendDist` refusal causes go beyond plan D7 and the exit-mapping leg row, not beyond data-model.md; the operator
approved that stricter clear at the tasks gate (G1).

**Constitution Alignment Issues:** none.

- Every red commit (T004, T011, T018, T027, T037, T044) holds only `tooling/speckit/test/**` and requires
  `"tests_only":true` (VIII). T001 is in phase 1 now, but it writes only a review-only notes file.
- A check that did not run is never a pass. Suite-level check failures are 2. A failed integration build is 2 with a
  fixed problem string. A `frontendDist` refusal is 2 before anything is removed. Not-run and skipped records are
  neutral, never a pass (VIII).
- Evidence is redacted and worktree-relative. Refusal strings and log lines never carry the configured value or the
  resolved path (VII, FR-017).
- The merge of `origin/main` into this branch was the operator's decision (`main-merge accept`). "Agents never
  merge" governs landing on `main`, which stays with the operator (IX). The stricter `frontendDist` clear is approved
  at the tasks gate (IX). I7 concerns gate currency, not a principle conflict.
- `legs.json` is written by the orchestrator's script and denied to the implement role (IX).

**Unmapped Tasks:** none. T001 (phase 1 precondition) maps to the spec's Sequencing note (spec.md L63-66), and T040
(ocelle-run step) maps to FR-010.

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-020, SC-001 to SC-006)
- Total Tasks: 49 (T001 to T049)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- There are no CRITICAL or HIGH findings. The feature may proceed to `/speckit-implement` once I7's receipt is
  current.
- U11 (MEDIUM): before phase 2 (T010, T012) and phase 3 (T022), decide whether `shared_only` reuses 032's
  `STORY_TEST_BROWSER_SKIPPED` or keeps `STORY_TEST_SHARED_ONLY`. Record the decision in tasks.md. Amend plan D2 or
  data-model.md (Planner, then operator approval) only if 032's form wins.
- C1 (MEDIUM): add the G2 documentation item to T046 (and T038's header), by manual edit to tasks.md through the
  planner scope.
- I5, I6 (LOW): reword T001 to cite the `main-merge accept` row, and update T046's quoted doc strings.
- I7 (LOW): the orchestrator runs `architecture-check.sh execution-input`, then `execution-status`, on the current
  tasks.md. The operator decides whether the tasks gate needs a fresh row.
- After any edit to spec, plan, design or tasks, re-run `/speckit-squad-analyze`. Such an edit makes this report
  stale.
