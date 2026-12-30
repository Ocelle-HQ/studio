---
analyzed_at: 2026-12-30T13:31:33Z
input_digest: sha256:87e57388aceef3e99f2c81221b43afc0257ed30caea502c3b6d3d103345b24ae
critical: 0
high: 1
medium: 5
low: 6
coverage: 100
---

## Specification Analysis Report

Feature: `specs/030-kiblet-rules-screens` (spec.md, plan.md, tasks.md, data-model.md, research.md, quickstart.md,
contracts/; constitution 1.1.0), as of commit cc281c5. It replaces the analysis of commit 45f0495; the IDs are new.
`.specify/extensions.yml` has no `before_analyze` or `after_analyze` hooks.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Coverage | HIGH | data-model.md:L195, L197 (`Modal.rule`), L107, L114-116 (`PublicVariant.projects`); tasks.md: T010 L62, T033 L113, T046 L146, T048 L148, T057 L180 | Two constrained fields have no citation in an implementing task. `Modal.rule` is nullable (`null` is a new rule) in the item and the form modal, but only `Modal.is`, `.step` and `.after` are cited. `PublicVariant.projects` has rules of its own (empty means public projects made later; a private project is found by `id`, never by name), but only the test task T043 names them. All other constrained fields are cited. | Add both to the Fields of T010, `Modal.rule` also to T033 and T057, and `PublicVariant.projects` also to T048. |
| E1 | Coverage | MEDIUM | spec.md:L214-219 (US5-2, US5-3), L380-381 (FR-036); tasks.md: T051 L171, T052 L172, T054 L174, T056 L176; contracts/story-catalogue.md:L128-129 | Before saving, the form must show every version that ends or goes away with its full text: other rules that end, what waits in them, and a waiting version of the changed approved rule. No red task of phase 5 names this (T051 names only what public projects lose), although the coverage table gives T051 for FR-036. The catalogue has no row for it either: `form-change-waiting` and `form-change-approved` show only the plain cases, while stopping has `approved-confirm-stop-waiting`. | Name these cases in T054 (and the missing text, row 13, in T052). Add two rows, for example `form-ends-others` and `form-change-approved-waiting`, and correct the counts (35 and 112) in the catalogue, T056 and plan.md. |
| E2 | Coverage | MEDIUM | spec.md:L392-395 (FR-009); tasks.md: T043 L140, T055 L175, L242; contracts/story-catalogue.md phases 4 and 5 | FR-009 also wants the warning and the marks for a question (title, text, earlier text, reasons, file), for public previews and for approved rules. The red tasks and stories for hidden characters cover only the waiting rule and, in T051, the form. T043 and T055 do not name them and no row shows them. A yes to a question or to public projects could thus be offered without the warning and no test would fail. | Add the warning and the marks to T043 (approved rule, preview) and T055 (each field of a question), with these tasks and T048 and T060 in the row of FR-009. |
| E3 | Coverage | MEDIUM | spec.md:L284-293 (US7-2, US7-3, US7-5), L419; tasks.md:L12-13, T025 L102, T029 L106, T036 L116, T065 L210 | Phase 3 builds "Try again", "Check the address" and "Sign in again", but no red task of phase 3 asserts their intents (`studio-rules-retry`, `studio-rules-check-address`, `studio-rules-sign-in`). T025 names exact content only for P, T029 is about the waiting rule. They are first tested by T065 in phase 6, against the rule of tasks.md that every behaviour has a red test in the same phase. | Name the three intents in T025 (step function) or T029 (browser). |
| I1 | Inconsistency | MEDIUM | spec.md:L438-440 (FR-017), L193-195 (US4-5); data-model.md:L114, L189-193, L202; plan.md:L123-129 (D4); tasks.md: T026 L103, T041 L138 | Whether a project of a public preview is private is read from `view.projects`, but `Snapshot.project` is only for forms. If a private project becomes public while the public-projects modal is open and the preview stays the same, the project moves from the list "would get this if it became public" to those that get it, `sameItem` sees no difference, and the yes stays offered. FR-017 wants all answers withheld after a difference in the public reach. | Put the public flags of the preview's projects into the snapshot (or into `PublicVariant.projects`), and add this case for U to T041. |
| G1 | Constitution | MEDIUM | constitution VIII ("operator decisions with the operator's id"); tasks.md:L121-122, L152-153, L187-188, T071 L203; plan.md:L333-335 | The record of the operator's answers to the pictures is to have the answer and the commit, but not the operator's id. T071 would accept a record that does not say who answered. This is an omission, not a conflict. | Say in the three notes and in T071 that each answer has the operator's id and the time, as in approvals.md. |
| G2 | Constitution | LOW | approvals.md (plan, 2026-12-30T13:18:09Z, HEAD 3208736); plan.md, data-model.md, contracts/ at cc281c5 | The approved plan was changed after the operator's approval: D4, D7, the phases, the type `PublicVariant.projects`, the events of row 14 and four stories. The five decisions the operator was asked for are the same. | Tell the operator about these changes at the tasks gate, or record the plan gate again. |
| I2 | Inconsistency | LOW | contracts/story-catalogue.md:L16-19; plan.md:L196-197; tasks.md: T056 L176, T061 L184 | The completeness check is weaker than "every state named in this spec" (FR-029). Its list has only scenarios and the FR-029 fixtures, not the Edge Cases, the refusals of FR-020 or the states of FR-021, and one row is enough for a scenario with several states, which is how E1 gets through. A missing state is to get a row in the catalogue, but the catalogue is in the paths of no task. | List the states of a scenario one by one, add FR-020, FR-021 and the Edge Cases, and add the catalogue to the paths of T056 or T061. |
| U1 | Underspecification | LOW | tasks.md: T063 L208, T064 L209; contracts/story-catalogue.md:L16; spec.md:L328-330 | T064 needs one word and a project name of 10,000 characters and 50 kinds, paths and links. No story shows them, phase 6 adds none, and the tasks do not say how the tests supply this data or which story is "the longest modal". | Say that the tests supply the data through the page, and name the story of the longest modal. |
| U2 | Underspecification | LOW | quickstart.md:L25-30; tasks.md: T011 L63; contracts/story-catalogue.md | By hand, step 1 relies on a list of sent events in the gallery, which T011 and plan D7 do not build. The story names ("Mosaic, five waiting", "Changed while open") are not the ids of the catalogue (`mosaic-waiting`, `waiting-changed`). | Add the list of events to T011 and use the ids in quickstart.md. |
| A1 | Ambiguity | LOW | spec.md:L410, L414 (FR-013), L343-344; data-model.md:L293-295; contracts/intents.md:L9, L13 | FR-013 gives "read the preview again" the fact "version". For a waiting rule in row 14 the design sends `studio-rules-open-item` with kind and id instead. The id is that of the same version, so no fact is lost, but the two tables read differently. | Say in contracts/intents.md that this is "read an item again" of FR-013, or that FR-013 means the public-projects modal. |
| I3 | Inconsistency | LOW | plan.md:L42, L324, L357-373; tasks.md: T029 L106, T068 L219 | Two facts of plan.md are out of date. It says "about 13 source modules", but its own structure lists 20 without fixtures and stories. Its phase 2 has FR-027, which tasks.md tests in phase 3 and records in phase 6. | Correct the number and move FR-027 to phases 3 and 6. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 three-tabs-with-numbers | Yes | T029, T031, T034, T048, T060 | |
| FR-002 waiting-count-for-host | Yes | T027, T032 | |
| FR-003 one-tile-one-modal-order | Yes | T028, T034 | |
| FR-004 waiting-tile-content | Yes | T029, T034 | |
| FR-005 high-priority-two-columns | Yes | T028, T034, T068 | |
| FR-006 modal-shows-everything | Yes | T029, T035 | |
| FR-007 literal-text | Yes | T014, T021 | |
| FR-008 what-counts-as-hidden | Yes | T012, T019 | |
| FR-009 warning-and-mark-per-field | Yes | T012, T014, T029, T035 | Only waiting rule and form tested (E2) |
| FR-010 warning-from-either-source | Yes | T031, T035 | |
| FR-011 rows-of-spaces-and-tabs | Yes | T012, T019, T021 | |
| FR-012 marks-readable-copy-exact | Yes | T014, T021 | |
| FR-013 one-intent-per-action | Yes | T025, T029, T033, T036, T041, T046, T048, T052, T053, T059, T060, T065 | Three intents tested late (E3); A1 |
| FR-014 public-statement-in-approve | Yes | T027, T032, T051, T057 | |
| FR-015 separate-yes-refusal | Yes | T039, T045, T047, T052, T057 | |
| FR-016 confirm-reject-and-stop | Yes | T025, T033, T041, T046 | |
| FR-017 withhold-after-difference | Yes | T026, T032, T033 | Public flag of a preview's project (I1) |
| FR-018 answer-states | Yes | T039, T040, T045, T047, T052, T057 | |
| FR-019 no-password-field | Yes | T042, T047 | |
| FR-020 refusal-sentences-and-actions | Yes | T039, T042, T045, T047, T052, T053, T057, T058 | |
| FR-021 form-fields | Yes | T051, T054, T057, T059 | |
| FR-022 save-intent-content | Yes | T051, T052, T057, T059 | |
| FR-023 field-problems | Yes | T051, T052, T054, T057, T059 | |
| FR-024 all-data-from-host-no-io | Yes | T010, T013, T019, T023 | |
| FR-025 library-elements-only | Yes | T021, T023, T068 | |
| FR-026 words | Yes | T013, T019 | |
| FR-027 no-equal-width-digits | Yes | T029, T068 | |
| FR-028 widths-keyboard-announce | Yes | T016, T028, T030, T036, T042, T063, T064, T067 | |
| FR-029 story-per-state-and-fixtures | Yes | T016, T022, T031, T037, T044, T049, T056, T061 | E1, I2 |
| FR-030 manifest-check-prefix | Yes | T017, T020 | |
| FR-031 own-show-and-test-way | Yes | T001 to T011, T015, T062, T066, T069 | |
| FR-032 forbidden-paths-unchanged | Yes | T070 | |
| FR-033 older-screens-unchanged | Yes | T017, T020, T070 | |
| FR-034 focus-after-result | Yes | T030, T036, T042, T047, T054, T059 | |
| FR-035 approved-and-question-content | Yes | T043, T048, T055, T060 | |
| FR-036 show-what-ends-before-stop-and-save | Yes | T041, T043, T046, T048, T051, T059 | Not named for the form (E1) |
| FR-037 ask-about-public-projects | Yes | T041, T043, T046, T048 | |
| FR-038 form-keeps-what-was-written | Yes | T051, T052, T057 | |
| FR-039 whole-screen-states | Yes | T022, T025, T031, T033, T034 | |
| FR-040 what-public-projects-lose | Yes | T027, T032, T035, T041, T048, T051, T059 | |
| SC-001 keyboard-only-approve | Yes | T029, T036 | |
| SC-002 exact-intents | Yes | T025, T029, T041, T052, T053, T065 | E3 |
| SC-003 fixtures-show-every-character | Yes | T012, T014, T031, T037 | |
| SC-004 no-yes-for-unseen-version | Yes | T025, T026, T039, T041, T052, T053 | |
| SC-005 axe-clean-both-themes | Yes | T011, T016, T031, T044, T056 | |
| SC-006 no-sideways-scroll | Yes | T011, T016, T063, T067 | |
| SC-007 manifest-check-and-wrong-examples | Yes | T017, T020, T070 | |
| SC-008 operator-saw-pictures | Yes | T071 | G1 |
| SC-009 changed-files-list | Yes | T070 | |

**Constrained-Field Coverage:**

tasks.md defines its "Fields" lists as constrained fields of data-model.md, so each entry counts as a citation. No task
states a value that contradicts data-model.md.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `studio-rules-screen.status` | data-model.md:L11 | T010, T032, T033 | Covered |
| `studio-rules-screen.view` | data-model.md:L12 | T010, T032, T033 | Covered |
| `List.state` | data-model.md:L27-31 | T010, T032, T033 | Covered |
| `RulesView.now` | data-model.md:L16 | T010 | Covered |
| `RulesView.timeZone` | data-model.md:L17 | T010 | Covered |
| `RuleVersion.state` | data-model.md:L53 | T010, T033, T046 | Covered |
| `RuleVersion.priority` | data-model.md:L54, L68 | T010 | Covered |
| `RuleVersion.project` | data-model.md:L55 | T010, T032 | Covered |
| `RuleVersion.source` | data-model.md:L57 | T010, T057 | Covered |
| `RuleVersion.answer` | data-model.md:L59 | T010, T045, T046 | Covered |
| `RuleVersion.publicApproval` | data-model.md:L60 | T010, T032, T046 | Covered |
| `RuleLink.rule` | data-model.md:L64 | T010, T057 | Covered |
| `RuleLink.version` | data-model.md:L64 | T010, T057 | Covered |
| `RuleLink.part` | data-model.md:L64 | T010, T057 | Covered |
| `Proposal.hasVersionInForce` | data-model.md:L65 | T010 | Covered |
| `Detail.kind` | data-model.md:L75 | T010, T033, T046, T058 | Covered |
| `Detail.content` | data-model.md:L76-98 | T010, T032, T033, T045, T046, T058 | Covered |
| `Detail.order` | data-model.md:L75, L151-165 | T010, T032, T033, T045, T058 | Covered |
| `ProposalDetail.inForce` | data-model.md:L85 | T010, T032, T033, T057 | Covered |
| `ProposalDetail.clashes[].other` | data-model.md:L87 | T010, T033 | Covered |
| `ProposalDetail.partly[].other` | data-model.md:L88 | T010, T033 | Covered |
| `Ending.version` | data-model.md:L90 | T010, T032, T033, T057 | Covered |
| `Ending.waiting` | data-model.md:L90 | T010, T033 | Covered |
| `Waiting.version` | data-model.md:L91 | T010, T033, T046, T057 | Covered |
| `RuleDetail.waiting` | data-model.md:L92 | T010, T046, T057 | Covered |
| `QuestionDetail.earlierText` | data-model.md:L96 | T010 | Covered |
| `QuestionDetail.reasons[].decision` | data-model.md:L95 | T010 | Covered |
| `QuestionDetail.reasons[].sentence` | data-model.md:L95 | T010 | Covered |
| `Preview.content` | data-model.md:L105 | T010, T032, T033, T046 | Covered |
| `Preview.order` | data-model.md:L105, L151-165 | T010, T032, T033, T045, T046 | Covered |
| `Result.subject` | data-model.md:L122 | T010, T033, T045, T046, T057, T058 | Covered |
| `Result.action` | data-model.md:L123 | T010, T033, T045, T046, T057, T058 | Covered |
| `Result.outcome` | data-model.md:L125-135 | T010, T033, T045, T057, T058 | Covered |
| `Result.order` | data-model.md:L124, L151-165 | T010, T033, T045 | Covered |
| `Refusal.why` | data-model.md:L137-143 | T010, T045, T057, T058 | Covered |
| `FieldProblem.problem` | data-model.md:L144-145 | T010, T057 | Covered |
| `Session.tab` | data-model.md:L171 | T010, T033 | Covered |
| `Session.modal` | data-model.md:L172 | T010, T033, T045 | Covered |
| `Session.shown` | data-model.md:L173 | T010, T033 | Covered |
| `Session.agreed` | data-model.md:L174 | T010, T033, T045, T058 | Covered |
| `Session.opener` | data-model.md:L181 | T010, T033 | Covered |
| `Sent.state` | data-model.md:L186 | T010, T033, T045 | Covered |
| `Snapshot.detail` | data-model.md:L190 | T010, T032, T033, T045, T046, T057, T058 | Covered |
| `Snapshot.preview` | data-model.md:L191 | T010, T032, T033, T045, T046 | Covered |
| `Snapshot.project` | data-model.md:L192 | T010, T032, T057 | Only for forms (I1) |
| `Modal.is` | data-model.md:L195-197 | T010, T033, T046, T057, T058 | Covered |
| `Modal.step` | data-model.md:L195, L197 | T010, T033, T046, T057 | Covered |
| `Modal.after` | data-model.md:L196 | T010, T046 | Covered |
| `Draft.project` | data-model.md:L368 | T010, T057 | Covered |
| `Draft.source` | data-model.md:L369 | T010, T057 | Covered |
| `Draft.seenVersion` | data-model.md:L369 | T010, T057 | Covered |
| `Modal.rule` (nullable) | data-model.md:L195, L197 | none | Uncovered (C1) |
| `PublicVariant.projects` (empty list, match by `id`) | data-model.md:L107, L114-116 | none | Uncovered; only the test task T043 (C1) |

**Constitution Alignment Issues:** no conflict. The exceptions to principles IV, V and VIII are in plan.md with scope and
end, the operator approved them with the plan, and T070 carries them to the pull request. G1 and G2 are about records.

**Unmapped Tasks:** T018, T024, T038 and T050 are not in the coverage table of tasks.md, but none is without a purpose:
T018 proves the style exception of T021 (FR-007, FR-025), T024 and T050 are stubs for their phases, T038 is a check.

**Metrics:**

- Total Requirements: 49 (40 FR, 9 SC)
- Total Tasks: 71
- Coverage: 100 % (49 of 49 have at least one task)
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 0

Counted again: the catalogue has 1, 41, 35 and 35 rows with 112 different ids, as plan.md and tasks.md say. The rows of the
answer table that T025, T039, T041, T052 and T053 name fit the column "For". Every path that a task modifies exists or
is added by an earlier task, and no added path exists yet. No product test was run; there is no code yet.

### Next Actions

- No CRITICAL finding. Resolve C1 before `/speckit-implement`: a small edit of the Fields lists in tasks.md.
- Edit tasks.md for E2, E3 and G1 at the same time.
- Decide I1 before phase 2, because the types are written there. I1 and E1 touch data-model.md, plan.md and contracts/,
  which belong to the approved plan (see G2).
- The LOW findings do not block and can be fixed along the way.
- Run `/speckit-squad-analyze` again after any edit; this report is then stale.
