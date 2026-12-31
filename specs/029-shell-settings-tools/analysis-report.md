---
analyzed_at: 2026-12-31T00:44:52Z
input_digest: sha256:342507d7012be3fd1299a2ba46f7665401dc4cf4a47d7b70de3811489ae1bf32
critical: 0
high: 0
medium: 0
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/029-shell-settings-tools`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/settings-routes.md, contracts/external-tools-screen.md, contracts/shell-options.md, quickstart.md and
research.md (the digest set), plus approvals.md for context, checked against constitution 1.2.0.
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks. `node scripts/check-hygiene.mjs`
reports 0 findings.

This is the eighth analysis. The seventh (5659e917) had 0 critical, 0 high and 3 low findings (I3, I7, I8). Commit
2a773dd8 changed only wording in plan.md (Testing, Constitution Check VIII row, "Phases" scaffold paragraph, phase
table red-evidence column header), research.md (R9 red-evidence bullet, R9 "Scaffolds and import specifiers") and
tasks.md (header "Tests" paragraph, header "Story tooling rules", T053 heading). spec.md, data-model.md, the
contracts and quickstart.md did not change. No task ID, order, prerequisite or path changed, so the coverage and
constrained-field mappings of the seventh analysis carry over. Every detection pass was re-run, with attention to
the edited passages and to the places that repeat them.

What the fix resolves:

- **I7 resolved.** T053's heading now says "signatures only for the new feature modules, plus the
  behaviour-preserving extraction of the manifest rules, research R12; ... no behaviour change". The tasks header
  "Story tooling rules", plan.md "Phases" and research.md R9 now allow a scaffold to carry a behaviour-preserving
  extraction that a red test needs as its seam, with the behaviour change still landing in green. This agrees with
  T053's body, T044 and R12 "Test seam for the gate". `scaffold.sh` still enforces only "no test file", which T053
  meets.
- **I8 mostly resolved.** The tasks header, plan.md Testing, the Constitution Check VIII row, the phase table's
  column header and research.md R9 now name both CI-gated Node suites: mission-shell's `logic` project and the story
  tooling's `node` suite for root `scripts/*.test.mjs`. Two places that repeat the old, narrower sentence were not
  updated (I9 below).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I3 | Inconsistency | LOW | spec.md Assumptions (L679-680) vs FR-003, contracts/settings-routes.md (Diagnostics row), data-model.md L34 | Carried forward (first analysis I5, analyses two to seven I3). The route-prefix Assumption mentions an optional tool segment only "under External tools". FR-003, the route contract, data-model `Destination.tool` ("allowed only for `tools` and `diagnostics`") and T002 also allow one under Diagnostics. | At the next spec amendment, add "and Diagnostics" to the Assumption. Nothing in the tasks depends on it. |
| I9 | Inconsistency | LOW | quickstart.md L19 ("Red evidence for every phase is the `test:logic` set named in the plan's phase table"); plan.md D13 (L195-196, "CI-gated Node logic tests are the red evidence") vs tasks.md header L9-12, plan.md Testing (L38-40), phase table header (L223), research.md R9 (L343-347) | Remainder of I8. The 2a773dd8 fix widened the main statements, but quickstart.md and plan.md decision D13 still describe red evidence as only the `test:logic` / Node logic tests. Phase 4's `scripts/check-manifest.test.mjs` is red evidence from the story tooling's `node` suite (T040, phase 4 Test-first). The tasks and the phase 4 row are correct, so execution is not affected. | At the next edit, change quickstart.md L19 to "the CI-gated Node tests named in the plan's phase table (mission-shell `test:logic`, and phase 4's `scripts/check-manifest.test.mjs` in the story tooling's `node` suite)" and drop "logic" from D13's sentence. No task changes. |
| I10 | Inconsistency | LOW | plan.md Project Structure (L135, root scripts line) vs plan.md phase 4 row (L228 Touches), tasks.md T053 Adds (L640), T044 Modifies (L796), research.md R12 (L524) | The Project Structure tree lists `scripts/check-manifest.mjs`, `scripts/check-manifest.test.mjs` and `scripts/settings-story-catalogue.test.mjs` but not the new `scripts/manifest-rules.mjs` that the U3 fix (a7d62116) added. The phase 4 row, T053, T044 and R12 all name it. Missed by the seventh analysis. | Add `scripts/manifest-rules.mjs` (NEW, rules extracted from `check-manifest.mjs`, R12) to the root scripts line of the tree. No task changes. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T002, T009 | |
| FR-002 | Yes | T002, T003, T011 | |
| FR-003 | Yes | T002, T011, T012 | |
| FR-004 | Yes | T007, T011, T014 | |
| FR-005 | Yes | T003, T011, T017, T020, T023 | Focus restore through the mounted shell "not run" (handoff item 15) |
| FR-006 | Yes | T003, T011 | |
| FR-007 | Yes | T003, T011 | |
| FR-008 | Yes | T004, T005, T011, T022 | |
| FR-009 | Yes | T016, T021, T022, T023 | Toggle and layout frame tests are handed to #14 (handoff §§ A, B) |
| FR-010 | Yes | T016, T022, T023 | |
| FR-011 | Yes | T004, T010, T013 | |
| FR-012 | Yes | T009, T021, T043 | Frame changes with no test in this mission (Complexity Tracking, option b) |
| FR-013 | Yes | T032, T043 | |
| FR-014 | Yes | T027, T038, T043, T046 | |
| FR-015 | Yes | T038, T043, T045, T046 | |
| FR-016 | Yes | T027, T037, T038, T043 | |
| FR-017 | Yes | T037, T043 | |
| FR-018 | Yes | T028, T033, T037, T038, T043 | |
| FR-019 | Yes | T037, T040, T043, T046 | Manifest plants through `scripts/manifest-rules.mjs` (T053, T040, T044) |
| FR-020 | Yes | T028, T033 | |
| FR-021 | Yes | T028, T033 | |
| FR-022 | Yes | T027, T043, T046 | |
| FR-023 | Yes | T029, T037 | |
| FR-024 | Yes | T028, T033 | |
| FR-025 | Yes | T043, T014 (`lint:no-io`) | |
| FR-026 | Yes | T001, T005, T012 | |
| FR-027 | Yes | T024, T045 | Story review "not run" |
| FR-028 | Yes | T002, T003, T037, T023, T046 | |
| FR-029 | Yes | T014, T025, T035, T047 | |
| FR-030 | Yes | T001, T014, T025, T035, T047 | |
| FR-031 | Yes | T003, T011, T016, T022, T023 | |
| FR-032 | Yes | T003, T017, T020 | |
| FR-033 | Yes | T003, T005, T011, T013 | |
| FR-034 | Yes | T022 | |
| FR-035 | Yes | T027, T033, T034, T038, T046 | |
| FR-036 | Yes | T027, T033 | |
| FR-037 | Yes | T037, T042 | |
| FR-038 | Yes | T028, T038, T046 | |
| FR-039 | Yes | T039, T044 | |
| FR-040 | Yes | T028, T033 | |
| FR-041 | Yes | T027, T037 | |
| SC-001 | Yes | T002, T003 | |
| SC-002 | Yes | T003, T017, T023 | Focus part through the mounted shell "not run" |
| SC-003 | Yes | T007, T014 | |
| SC-004 | Yes | T028, T046, T047 | Story measurement "not run" |
| SC-005 | Yes | T028, T029, T037 | |
| SC-006 | Yes | T027, T046 | |
| SC-007 | Yes | T016, T023, T025 | Layout part "not run" (handoff item 12) |
| SC-008 | Yes | T014, T025, T035, T047 | |
| SC-009 | Yes | T028, T038, T046 | |

User story acceptance scenarios: every scenario has at least one task (US2 AS6 through T005).

**Constrained-Field Coverage:** data-model.md (unchanged) has two explicit constraints: the tool-segment syntax
`^[a-z][a-z0-9-]{0,63}$` on `Destination.tool`, and the cap of 16 on `ExternalToolsView.announcements`. The tasks
cite both consistently.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Destination.tool` | data-model.md L34-35 | T002, T009 | The syntax matches contracts/settings-routes.md. Membership goes through `isKnownTool` (T010, T012). |
| `ExternalToolsView.announcements` | data-model.md L150 | T027, T033 | At most 16, emptied on entry. T027 states both. |

**Constitution Alignment Issues:** no conflict found.

- VIII and Governance (the C1 exception): `approvals.md` still holds only the tasks-gate row of 2026-12-30 with
  option c (HEAD 91b97505). The option b row, which plan.md Complexity Tracking and the tasks header name as the
  amendment's approval evidence, is not recorded yet. tasks.md makes it a prerequisite of T008, and T009 and T021 come
  after T008, so no frame change can land without it. That gating is correct, so this is not a finding.
- VIII (test-first): the new scaffold rule allows only a behaviour-preserving extraction, requires every
  pre-existing check to pass on the scaffold and keeps the behaviour change in green. In phase 4 the only behaviour
  change, `studio-` acceptance, lands in T044 after the red `studio-x` case (T040, T041). "Behaviour changes start
  with a failing test" therefore still holds.
- VI: `studio-` acceptance beside `sk-` (T044) follows the naming principle. During the migration, existing `sk-` names
  are kept.
- IV: the frame toggle's event and the frame's keyboard and focus behaviour have no interaction test in this mission.
  This is inside the exception's scope (handoff items 6 to 11). T009 lists every § A removal.
- V: the toggle is an `ocelle-button`. The mixed `sk-button` frame is recorded for #14 (T025, handoff notes).
- I, II, III, VII and X: as in the plan's Constitution Check. Hygiene is clean.

**Unmapped Tasks:** none. The tasks without a requirement are T000, T001, T008, T014, T015, T019, T025, T026, T031,
T035, T036, T041, T047 and T050 to T053. They are the merge, the entry check, the base, scaffold, red and verify steps,
and they carry the gates, the SC-008 diff and the evidence. T048 and T049 are removed, and their IDs are not reused.

**Metrics:**

- Total Requirements: 50 (41 FR, 9 SC)
- Total Tasks: 52 active (T000 to T047 and T050 to T053; T048 and T049 removed)
- Coverage %: 100 (50 of 50 requirements have at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- There are no CRITICAL, HIGH or MEDIUM findings, so implementation may proceed. I7 is resolved and I8 is resolved
  except for the two leftover sentences in I9.
- I9 and I10 (LOW) are wording fixes. Make them by hand in quickstart.md (L19) and plan.md (D13, Project Structure)
  at the next edit. Neither one blocks a phase.
- I3 (LOW) waits for the next spec amendment (`/speckit-specify` refinement of the Assumptions).
- The orchestrator still has two actions from the amendment: record the option b tasks-gate row with
  `record-gate.sh` (T008 waits for it) and post `handoff-14.md` on #14.
- State note: the merge of `main` with 030 and phase 1's `base.sha` already exist, while T000 and T001 are still
  unchecked. T001's `base.sh 1` step is already done and should not be rerun.
- After any edit to these artifacts, run `/speckit-squad-analyze` again, because this report's `input_digest` will
  then be stale.
