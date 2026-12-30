---
analyzed_at: 2026-12-30T13:23:13Z
input_digest: sha256:a40f97061ce6e0d64bef3737cc7abe4f1adfb4269ee4db386186151128d136b6
critical: 0
high: 1
medium: 9
low: 5
coverage: 98
---

## Specification Analysis Report

Feature: `specs/030-kiblet-rules-screens` (spec.md, plan.md, tasks.md, data-model.md, research.md, quickstart.md,
contracts/; constitution 1.1.0). First analysis. `.specify/extensions.yml` has no `before_analyze` or `after_analyze`
hooks.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Coverage | HIGH | tasks.md:L61 (T010), L111-115, L143-145, L175-178; data-model.md:L9-193, L360-362 | No implementing task cites a constrained field of data-model.md as `Entity.field`. T010 cites "the view and intent types of data-model.md" as a whole; T039 refers to its cases but is a test task. Enums, nullable fields and rules such as `RuleVersion.answer`, `Detail.order` or `Result.outcome` are therefore not tied to the task that implements them. All rows of the field table below are uncovered. | In T010 cite each constrained field ("data-model.md: `RuleVersion.answer`, ..."). Cite fields with behaviour also where they are used (T032, T033, T045, T057). |
| E1 | Coverage | MEDIUM | spec.md:L539 (SC-008); plan.md:L332; tasks.md:L119-120, L148, L181-182, L231 | SC-008 has no task. The pictures are notes "After the review (orchestrator)" without an ID, a way to make them, a place for them, or a record that the operator saw them. The condition for starting phase 6 cannot be checked afterwards (constitution VIII wants operator decisions recorded). Light, dark and 390 pixels are named only after phase 3. | Give the pictures of phases 3, 4 and 5 a task ID each, with themes and width, and say where the operator's answer is recorded. Make T062 to T065 need it. |
| E2 | Coverage | MEDIUM | spec.md:L363-366 (FR-004); data-model.md:L65; tasks.md:L104-107 (T028, T029, T031), L113 (T034) | No red task of phase 3 names the tags of a waiting tile: "New", "Changes a rule", public project, high priority, "Check the text", and neither "New" nor "Changes a rule" when `Proposal.hasVersionInForce` is `null`. The row `mosaic-waiting` asserts only the tab, the number and five tiles. tasks.md:L13 promises a red test in the same phase for every behaviour of a green task. | Add the tags and the not-known case to T029, or add their words to the catalogue row. |
| E3 | Coverage | MEDIUM | data-model.md:L268-284, L312 ("Tests: each row"); plan.md Risks; tasks.md:L133 (T039), L135 (T041), L168 (T053) | The answer table applies most rows to several kinds of modal, but the test tasks name rows only for P (T025) and F (T052). T039 gives rows without saying for which kind. For an approved rule, rows 9, 10, 12 and 13 are not named; for a question, rows 2, 3, 9 and 10 are not named; for U, rows 1 to 3 are not named. | Name the rows for R and U in T041 and for Q in T053, as T025 and T052 do. |
| E4 | Coverage | MEDIUM | spec.md:L117-118 (US2-15), L177-179 (US4-1), L493 (FR-029); contracts/story-catalogue.md phases 4 and 5 | FR-029 wants a story for every state named in the spec. US2-15 applies "being read" and "could not be read" also to approved rules and questions, but the catalogue has these stories only for a waiting rule (`waiting-details-reading`, `waiting-details-unread`). The tile text "No project gets it yet" (US4-1) has no row either; `approved-one-public-project` is the modal. | Add the rows, and correct the numbers in the catalogue, in T044 and T056, and in plan.md (108 stories). |
| I1 | Inconsistency | MEDIUM | contracts/story-catalogue.md intro; tasks.md:L198 (T065), L206 (T067) | The catalogue says that phase 6 adds no story, and also that a missing state gets a row and a story "in the same phase". T065 tests in phase 6 that "every state of the spec has a row", but T067, which fixes what T065 finds, lists no stories, fixtures, `every-story.test.mjs` or catalogue. How a test knows every state of the spec is not said, so this part of T065 may be vacuous. | Say what T065 compares (for example a fixed list of scenario numbers). Do the completeness check at the end of phase 5, or add those files to T067 and drop "phase 6 adds no story". |
| I2 | Inconsistency | MEDIUM | tasks.md:L20 (Paths), L114 (T035), L145 (T048), L206 (T067); plan.md D13 | Path lists are incomplete. T035 and T048 add sentences but do not list `src/defaults/words.ts`, where D13 puts all of them. T048 builds "Approved rules", whose tiles are in `mosaic-parts.ts`, but does not list it. T067 lists three files, while its tests can find faults in any part file, for example `exact-text.ts` (forced colours of marks) or `mosaic-parts.ts` (selected tab). | Add the missing paths to T035 and T048. List all part files in T067. |
| A1 | Ambiguity | MEDIUM | data-model.md:L283 (row 14); contracts/intents.md (`studio-rules-open-item`, `studio-rule-read-public-preview`); spec.md:L183-186 (US4-3), L405 onward (FR-013) | "Read it again" in row 14 can send either event: intents.md gives "Read it again" to `studio-rules-open-item`, and "reading a preview again" to `studio-rule-read-public-preview`. T025 and T041 must assert exact content. Row 14 also offers the action while the preview is still being read, but US4-3 offers it only after a failure. | Name the event of row 14 for P and for U. Say whether the action is offered while the preview is being read, in line with US4-3. |
| U1 | Underspecification | MEDIUM | data-model.md:L104, L111; spec.md:L192-195 (US4-5) | A private project in a public preview is found by comparing names (`PublicVariant.projects` holds only names). Names are not said to be unique. With a private and a public project of the same name, the modal could say before a yes that the wrong project gets the rule. | Let `PublicVariant.projects` carry the project's `id` (and name), or state that names are unique and what is shown when a name matches no project or two. |
| G1 | Constitution | MEDIUM | constitution, Governance ("Exceptions are recorded in the pull request with scope, rationale and sunset criteria"); plan.md Complexity Tracking; tasks.md:L205-209 | The operator approved the exceptions at the plan gate, so nothing conflicts. But no task puts the four exceptions of Complexity Tracking (E-47, no pixel baselines, the two packages in the flow, unchecked browser bytes) into the pull request. | Add to T070, or to a note for the orchestrator, that the pull request text carries the four exceptions with scope, reason and end. |
| I3 | Inconsistency | LOW | tasks.md:L218-231 (Coverage) | The table groups requirements so widely that it misleads: FR-002 is implemented by T027 and T032, which its row leaves out; the form parts of FR-015, FR-018 and FR-020 are in T052 and T057, also left out; the nine success criteria share one list without saying which task proves which. | One row per requirement, or correct these rows. |
| E5 | Coverage | LOW | spec.md:L486-487 (FR-027); tasks.md:L227 | The table maps FR-027 to T010, T013, T023 and T068, but none of them names digits of equal width except, indirectly, the gap record. The layout-only stylelint rule prevents it in project CSS; a library element that does it would be noticed only by eye. | Name FR-027 in T068, and add an assertion on rule text and dates to T014 or T029 if it is cheap. |
| E6 | Coverage | LOW | spec.md:L507 (FR-033); quickstart.md "What must not have changed"; tasks.md:L209 (T070) | The final check covers the paths of FR-032 and mission-ui, but not `gates/dormant.json`, which FR-033 also keeps unchanged. | Add `gates/dormant.json` to the command. |
| A2 | Ambiguity | LOW | spec.md:L361 (FR-003); data-model.md:L54 | High-priority items come first and "within one priority" the order of the data is kept, but the place of an unknown priority relative to P2 is not said. | Say that only P0 is moved to the front and everything else keeps the order of the data. |
| I4 | Inconsistency | LOW | research.md:L28-29 | A line break puts "1." at the start of a line, so "never 1" is rendered as a list and the sentence is cut. | Join the line, or write "exit 1". |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 three-tabs-with-numbers | Yes | T029, T031, T034, T048, T060 | |
| FR-002 waiting-count-for-host | Yes | T027, T032 | Missing in its row of tasks.md (I3) |
| FR-003 one-tile-one-modal-order | Yes | T028, T034 | A2 |
| FR-004 waiting-tile-content | Yes | T034 | Tags have no named red test (E2) |
| FR-005 high-priority-two-columns | Yes | T028, T034, T068 | |
| FR-006 modal-shows-everything | Yes | T029, T035 | |
| FR-007 literal-text | Yes | T014, T021 | |
| FR-008 what-counts-as-hidden | Yes | T012, T019 | |
| FR-009 warning-and-mark-per-field | Yes | T012, T014, T029, T035 | |
| FR-010 warning-from-either-source | Yes | T031, T035 | `fixture-kiblet-names-field` |
| FR-011 rows-of-spaces-and-tabs | Yes | T012, T019, T021 | |
| FR-012 marks-readable-copy-exact | Yes | T014, T021 | |
| FR-013 one-intent-per-action | Yes | T025, T033, T036, T041, T046, T052, T053, T065 | A1 |
| FR-014 public-statement-in-approve | Yes | T027, T032, T051, T057 | |
| FR-015 separate-yes-refusal | Yes | T039, T045, T047, T052, T057 | |
| FR-016 confirm-reject-and-stop | Yes | T025, T033, T041, T046 | |
| FR-017 withhold-after-difference | Yes | T026, T032, T033 | |
| FR-018 answer-states | Yes | T039, T040, T045, T047, T052, T057 | E3 |
| FR-019 no-password-field | Yes | T042, T047 | |
| FR-020 refusal-sentences-and-actions | Yes | T039, T042, T045, T047, T052, T053 | |
| FR-021 form-fields | Yes | T051, T054, T057, T059 | |
| FR-022 save-intent-content | Yes | T051, T052, T057, T059 | |
| FR-023 field-problems | Yes | T051, T052, T054, T059 | |
| FR-024 all-data-from-host-no-io | Yes | T010, T013, T023 | |
| FR-025 library-elements-only | Yes | T021, T023, T068 | |
| FR-026 words | Yes | T013, T019 | |
| FR-027 no-equal-width-digits | Yes | T068 | Gap record only (E5) |
| FR-028 widths-keyboard-announce | Yes | T016, T028, T030, T036, T063, T067 | |
| FR-029 story-per-state-and-fixtures | Yes | T022, T031, T037, T044, T049, T056, T061 | E4, I1 |
| FR-030 manifest-check-prefix | Yes | T017, T020 | |
| FR-031 own-show-and-test-way | Yes | T001 to T011, T015, T062, T066, T069 | |
| FR-032 forbidden-paths-unchanged | Yes | T070 | |
| FR-033 older-screens-unchanged | Yes | T017, T020, T070 | E6 |
| FR-034 focus-after-result | Yes | T030, T036, T042, T054 | |
| FR-035 approved-and-question-content | Yes | T043, T048, T055, T060 | |
| FR-036 show-what-ends-before-stop-and-save | Yes | T041, T043, T048, T051, T059 | |
| FR-037 ask-about-public-projects | Yes | T041, T043, T046, T048 | |
| FR-038 form-keeps-what-was-written | Yes | T051, T052, T057 | |
| FR-039 whole-screen-states | Yes | T022, T025, T031, T034 | |
| FR-040 what-public-projects-lose | Yes | T027, T032, T035, T041, T048, T051, T059 | |
| SC-001 keyboard-only-approve | Yes | T029, T036 | |
| SC-002 exact-intents | Yes | T025, T029, T041, T052, T053, T065 | |
| SC-003 fixtures-show-every-character | Yes | T012, T014, T031, T037 | |
| SC-004 no-yes-for-unseen-version | Yes | T025, T026, T039, T052 | |
| SC-005 axe-clean-both-themes | Yes | T011, T016, T031, T044, T056 | |
| SC-006 no-sideways-scroll | Yes | T016, T063, T067 | |
| SC-007 manifest-check-and-wrong-examples | Yes | T017, T020, T070 | |
| SC-008 operator-saw-pictures | No | none | Untracked notes for the orchestrator (E1) |
| SC-009 changed-files-list | Yes | T070 | |

**Constrained-Field Coverage:**

"None" means that no implementing task cites the field by name (C1). Fields that share a constraint and an entity are
in one row. No task states a value that contradicts data-model.md.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `studio-rules-screen.status` (enum), `.view` (nullable) | data-model.md:L11-12 | none | Uncovered (C1) |
| `List.state` (enum) | data-model.md:L27-31 | none | Uncovered (C1) |
| `RulesView.now` (ISO), `.timeZone` (IANA) | data-model.md:L16-17 | none | Uncovered (C1) |
| `RuleVersion.state`, `.priority` (known values, others shown as they are) | data-model.md:L53-54 | none | Uncovered (C1) |
| `RuleVersion.project`, `.source`, `.answer`, `.publicApproval` (nullable) | data-model.md:L55-60 | none | Uncovered (C1) |
| `RuleLink.rule`, `.version`, `.part` (nullable) | data-model.md:L64 | none | Uncovered (C1) |
| `Proposal.hasVersionInForce` (nullable) | data-model.md:L65 | none | Uncovered (C1) |
| `Detail.kind`, `.content` (enum), `.order` (rules) | data-model.md:L71-73, L145-160 | none | Uncovered (C1) |
| `ProposalDetail.inForce`, `.clashes[].other`, `.partly[].other` (nullable) | data-model.md:L82-85 | none | Uncovered (C1) |
| `Ending.version`, `.waiting`, `Waiting.version`, `RuleDetail.waiting` (nullable) | data-model.md:L87-89 | none | Uncovered (C1) |
| `QuestionDetail.earlierText`, `.reasons[].decision`, `.reasons[].sentence` (nullable) | data-model.md:L92-93 | none | Uncovered (C1) |
| `Preview.content` (enum), `.order` (rules) | data-model.md:L102, L145-160 | none | Uncovered (C1) |
| `Result.subject`, `.action`, `.outcome` (enums), `.order` (rules) | data-model.md:L117-129, L145-160 | none | Uncovered (C1) |
| `Refusal.why` (enum), `FieldProblem.problem` (enum) | data-model.md:L132-140 | none | Uncovered (C1) |
| `Session.tab` (enum), `.modal`, `.shown`, `.agreed`, `.opener` (nullable) | data-model.md:L166-176 | none | Uncovered (C1) |
| `Sent.state`, `Snapshot.detail`, `.preview`, `.project` (nullable) | data-model.md:L181-187 | none | Uncovered (C1) |
| `Modal.is`, `.step`, `.after` (enums) | data-model.md:L190-192 | none | Uncovered (C1) |
| `Draft.project`, `.source`, `.seenVersion` (nullable) | data-model.md:L360-361 | none | Uncovered (C1) |

**Constitution Alignment Issues:** no conflict. The exceptions to principles IV and V are in plan.md with scope and end,
and the operator approved them with the plan (approvals.md). G1 is about where they are recorded.

**Unmapped Tasks:** none. T010, T011, T024 and T050 prepare the package for the phase's requirements; T038 and T070 are
checks.

**Metrics:**

- Total Requirements: 49 (40 FR, 9 SC)
- Total Tasks: 70
- Coverage: 98 % (48 of 49 have at least one task)
- Ambiguity Count: 2
- Duplication Count: 0
- Critical Issues Count: 0

The catalogue's numbers were counted again: 1, 41, 33 and 33 rows, 108 different ids, as plan.md and tasks.md say. Every
path that a task modifies exists or is added by an earlier task, and no added path exists yet. No product test was run;
there is no code yet.

### Next Actions

- No CRITICAL finding. Resolve C1 before `/speckit-implement`: edit tasks.md so that T010 and the tasks for the logic cite
  the fields.
- Edit tasks.md for E1, E2, E3, I2, G1 and I3 at the same time. Each is a small addition.
- E4, I1, A1 and U1 touch contracts/ or data-model.md, which belong to the approved plan: change them through the planner
  and the plan gate's rules, before phase 2, because the types are written there.
- E5, E6, A2 and I4 can be fixed along the way.
- Run `/speckit-squad-analyze` again after any edit; this report is then stale.
