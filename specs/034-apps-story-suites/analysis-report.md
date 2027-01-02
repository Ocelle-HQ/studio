---
analyzed_at: 2027-01-02T12:50:59Z
input_digest: sha256:7e1dbab3e24e1526572f5d63e28f6d6c618c2c9f95dee76e407d08dc8d1b2397
critical: 0
high: 0
medium: 0
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/034-apps-story-suites`, analysed at HEAD `7ac7fdd4`. The previous report (`dc581800`, written
against `2fde0689`) had 0 critical, 0 high, 2 medium (C1, U11) and 3 low (I5, I6, I7) findings. Since then:

- `fae63bf3` added post-task architecture receipt 3 (`reviews/execution/architecture-3.json`, head `dc581800`,
  `input_digest` `sha256:bd05cc53...`). Its findings ARCH-001 to ARCH-004 match U11, C1, I5 and I6.
- `7ac7fdd4` changed tasks.md only: T001 (L85-100), T010 (L159-162), T012 (L169-173), T021 (L252-257),
  T022 (L258-264), T038 (L405-424) and T046 (L468-476).

spec.md, plan.md, data-model.md, research.md, quickstart.md and the three contracts are unchanged since `7abb8e27`.
`tooling/speckit/bin/story-test.sh` and `docs/development-workflow.md` are unchanged between `5d16b0ce` and HEAD.
The artifacts were checked against constitution 1.2.0 (unchanged). `.specify/extensions.yml` registers no
`before_analyze` or `after_analyze` hooks. There are still 49 tasks in six phases.

**State of the previous findings.**

- C1 (MEDIUM) is resolved. T038 (L421-424) now says the runner header states the clear's removal scope, and T046
  (L473-475) puts the same text in the docs: whatever untracked directory strictly below `apps/desktop`
  `frontendDist` names, once it passes the four refusals. The examples are right. `frontendDist` resolves against
  `apps/desktop/src-tauri` (plan.md L274, receipt 2), so `../node_modules` is `apps/desktop/node_modules`. "The four
  refusals" are T035's four causes (L373-380).
- U11 (MEDIUM) is resolved. T001 records that plan D2's one-mechanism condition is not met on `main`: the two
  variables differ in unit, in condition and in outcome. `STORY_TEST_SHARED_ONLY` stays as data-model.md L31
  defines it. 032's `STORY_TEST_BROWSER_SKIPPED` is not changed (T010, T012, T021, T022). These are the second
  remedy the previous report offered. It needs no plan or data-model edit, because D2's alignment clause is
  conditional. T001's description of 032's variable matches `story-test.sh` on HEAD: L155-156 (header), L270-276
  (regex `^(mission-ui|mission-shell)\t(source-only|shared input only)$`) and L277-286 (a required `mission-ui`
  named only in the skip list runs no tool). See I8 for the wording left in D2.
- I5 (LOW) is resolved. T001 cites merge `5d16b0ce` (parents `df527f9e`, `191b6a26`) and the `main-merge accept`
  row. It forbids a further merge without its own gate row, and keeps only the ancestry, `SUITES`,
  `BROWSER_SUITES` and `KNOWN` checks and the notes record.
- I6 (LOW) is resolved. T046 quotes "It has five suites (specs 014 and 032)" (docs L297), "runs every non-browser
  suite" (L320) and "`cargo test --workspace`" (L303), all of which are present on HEAD.
- I7 (LOW) is replaced by I9. Receipt 3 now exists, but `7ac7fdd4` made it stale in turn.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I8 | Inconsistency | LOW | plan.md:L117-119 (D2: "This is 032's "shared input only" skip, applied to two more suites; at tasks the variable is aligned with 032's landed `STORY_TEST_BROWSER_SKIPPED` form if that is the shape on `main` (one mechanism, not two)"); tasks.md:L85-100 (T001: "Plan D2's one-mechanism condition is not met on `main`") | The tasks now settle D2's conditional clause against alignment, which is correct. D2 still calls 034's record "032's skip, applied to two more suites", but T001 shows the two differ in unit, condition and outcome. A reader of the plan alone would expect one mechanism. This does not change execution, because the tasks and data-model.md agree. | At the next plan amendment, reword the D2 sentence to say the record borrows 032's wording, not its mechanism, and cite T001. No action is needed before implementation. |
| I9 | Inconsistency | LOW | approvals.md tasks row (HEAD `cb4a0b24`); reviews/execution/architecture-3.json (`head` `dc581800`, `input_digest` `sha256:bd05cc53...`); commit `7ac7fdd4` | `architecture-check.sh execution-status` reports "stale architecture execution receipt: the tasks digest changed" for receipt 3. The tasks approval row is bound to `cb4a0b24`, which predates `2fde0689` and `7ac7fdd4`. The `7ac7fdd4` edits carry out the gate's own answers (G2 into T038 and T046, G3 into T001). They also add content the operator has not seen: the "own gate row" rule for further merges, and the decision to keep two variables (U11). | The orchestrator runs a fresh post-task architecture receipt (`execution-input`, then `execution-status`) on this tasks.md. The operator decides whether the tasks gate needs a new row for the U11 decision. |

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
| FR-014 amend 014 and docs | Yes | T007, T013, T046, T047 | T046 now quotes the post-032 strings and carries the G2 removal scope (C1, I6 resolved) |
| FR-015 no CI change, sync | Yes | T007, T013, T022, T030, T041, T049 | Constraint; sync, `pnpm hygiene` and `pnpm lint` per phase |
| FR-016 no new dependency, fixtures | Yes | T014, T023, T031 | Fixtures declare no dependencies (T014, T023) or only exact ones (T031) |
| FR-017 no absolute path | Yes | T017, T025, T035, T038 | Refusal strings never carry the configured value or the resolved path |
| FR-018 pins and mapping | Yes | T049 | Cross-lane items listed (ARCH-003) |
| FR-019 not-run record | Yes | T010, T017, T018, T020–T022, T025 | `STORY_TEST_SHARED_ONLY` kept as its own variable (T001, T021, T022); U11 resolved |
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
| Runner environment.`STORY_TEST_SHARED_ONLY` | data-model.md:L31 | T022 (cited, newline-separated suite names) | Covered; T022 now states "newline-separated suite names", matching data-model.md L31; T001 records D2's alignment condition as not met (I8) |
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
  `"tests_only":true` (VIII). T001 writes only the review-only `reviews/phase-1/notes.md`.
- A check that did not run is never a pass. 034's not-run record stays neutral only when the package manifest is
  absent. 032's browser skip keeps its own exit (a required `mission-ui` with no tool is 2), so no existing 2
  becomes neutral (VIII, SC-003).
- Evidence is redacted and worktree-relative. Refusal strings and log lines never carry the configured value or the
  resolved path (VII, FR-017). The documented removal scope (G2) is bounded to the judged worktree.
- Merges of `main` into this branch need the operator's gate row. T001 now says so, and the one merge done
  (`5d16b0ce`) has its `main-merge accept` row. Landing on `main` stays with the operator (IX). I9 concerns gate
  currency, not a principle conflict.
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

- There are no CRITICAL, HIGH or MEDIUM findings. The feature may proceed to `/speckit-implement` once I9's
  receipt is current.
- I9 (LOW): the orchestrator runs `architecture-check.sh execution-input`, then `execution-status`, on the current
  tasks.md. The operator decides whether the tasks gate needs a fresh row for the `7ac7fdd4` decisions.
- I8 (LOW): reword plan D2's "032's skip, applied to two more suites" sentence at the next plan amendment
  (Planner, then operator approval). It does not block implementation.
- After any edit to spec, plan, design or tasks, re-run `/speckit-squad-analyze`. Such an edit makes this report
  stale.
