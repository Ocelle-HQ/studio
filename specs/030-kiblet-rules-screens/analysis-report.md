---
analyzed_at: 2026-12-30T13:52:01Z
input_digest: sha256:31346bb6cdb09f6309b0e0cb020ab73e989fcd7f7d9bd946adc07f872820063a
critical: 0
high: 0
medium: 0
low: 1
coverage: 100
---

## Specification Analysis Report

Feature: `specs/030-kiblet-rules-screens` (spec.md, plan.md, tasks.md, data-model.md, research.md, quickstart.md,
contracts/; constitution 1.1.0), as of commit 00632f1. It replaces the analysis of commit f4b2f98.
The recommendation says if the finding must be settled in the design before phase 1.
`.specify/extensions.yml` has no `before_analyze` or `after_analyze` hooks.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| G1 | Constitution | LOW | approvals.md (plan, HEAD 3208736; squad-extra-pass, HEAD 06a6093; squad-batch, HEAD 90aac94); plan.md, data-model.md, contracts/ at 7053b8e | The approved plan was changed after the operator's approval: the public flags in the snapshot, host duties 1, 3 and 4, the events of row 14, the ids in `PublicVariant.projects` and nine more stories (108 to 117). The five decisions the operator was asked for are the same, and the operator allowed both extra passes. | No change of the design is needed before phase 1. The orchestrator tells the operator at the tasks gate. |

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
| FR-009 warning-and-mark-per-field | Yes | T012, T014, T029, T035, T043, T048, T051, T055, T059, T060 | |
| FR-010 warning-from-either-source | Yes | T031, T035 | |
| FR-011 rows-of-spaces-and-tabs | Yes | T012, T019, T021 | |
| FR-012 marks-readable-copy-exact | Yes | T014, T021 | |
| FR-013 one-intent-per-action | Yes | T025, T029, T033, T036, T041, T046, T048, T052, T053, T059, T060, T065 | |
| FR-014 public-statement-in-approve | Yes | T027, T032, T051, T057 | |
| FR-015 separate-yes-refusal | Yes | T039, T045, T047, T052, T057 | |
| FR-016 confirm-reject-and-stop | Yes | T025, T033, T041, T046 | |
| FR-017 withhold-after-difference | Yes | T025, T026, T032, T033, T041, T046 | |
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
| FR-029 story-per-state-and-fixtures | Yes | T016, T022, T031, T037, T044, T049, T056, T061 | |
| FR-030 manifest-check-prefix | Yes | T017, T020 | |
| FR-031 own-show-and-test-way | Yes | T001 to T011, T015, T062, T066, T069 | |
| FR-032 forbidden-paths-unchanged | Yes | T070 | |
| FR-033 older-screens-unchanged | Yes | T017, T020, T070 | |
| FR-034 focus-after-result | Yes | T030, T036, T042, T047, T054, T059 | |
| FR-035 approved-and-question-content | Yes | T043, T048, T055, T060 | |
| FR-036 show-what-ends-before-stop-and-save | Yes | T041, T043, T046, T048, T052, T054, T057, T059 | |
| FR-037 ask-about-public-projects | Yes | T041, T043, T046, T048 | |
| FR-038 form-keeps-what-was-written | Yes | T051, T052, T057 | |
| FR-039 whole-screen-states | Yes | T022, T025, T031, T033, T034 | |
| FR-040 what-public-projects-lose | Yes | T027, T032, T035, T041, T048, T051, T059 | |
| SC-001 keyboard-only-approve | Yes | T029, T036 | |
| SC-002 exact-intents | Yes | T025, T029, T041, T052, T053, T065 | |
| SC-003 fixtures-show-every-character | Yes | T012, T014, T031, T037 | |
| SC-004 no-yes-for-unseen-version | Yes | T025, T026, T039, T041, T052, T053 | |
| SC-005 axe-clean-both-themes | Yes | T011, T016, T031, T044, T056 | |
| SC-006 no-sideways-scroll | Yes | T011, T016, T063, T067 | |
| SC-007 manifest-check-and-wrong-examples | Yes | T017, T020, T070 | |
| SC-008 operator-saw-pictures | Yes | T071 | |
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
| `Detail.order` | data-model.md:L75, L151-167 | T010, T032, T033, T045, T058 | Covered |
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
| `Preview.order` | data-model.md:L105, L151-167 | T010, T032, T033, T045, T046 | Covered |
| `Result.subject` | data-model.md:L122 | T010, T033, T045, T046, T057, T058 | Covered |
| `Result.action` | data-model.md:L123 | T010, T033, T045, T046, T057, T058 | Covered |
| `Result.outcome` | data-model.md:L125-135 | T010, T033, T045, T057, T058 | Covered |
| `Result.order` | data-model.md:L124, L151-167 | T010, T033, T045 | Covered |
| `Refusal.why` | data-model.md:L137-143 | T010, T045, T057, T058 | Covered |
| `FieldProblem.problem` | data-model.md:L144-145 | T010, T057 | Covered |
| `Session.tab` | data-model.md:L173 | T010, T033 | Covered |
| `Session.modal` | data-model.md:L174 | T010, T033, T045 | Covered |
| `Session.shown` | data-model.md:L175 | T010, T033 | Covered |
| `Session.agreed` | data-model.md:L176 | T010, T033, T045, T058 | Covered |
| `Session.opener` | data-model.md:L183 | T010, T033 | Covered |
| `Sent.state` | data-model.md:L188 | T010, T033, T045 | Covered |
| `Snapshot.detail` | data-model.md:L192 | T010, T032, T033, T045, T046, T057, T058 | Covered |
| `Snapshot.preview` | data-model.md:L193 | T010, T032, T033, T045, T046 | Covered |
| `Snapshot.project` | data-model.md:L194 | T010, T032, T057 | Covered |
| `Modal.is` | data-model.md:L198-200 | T010, T033, T046, T057, T058 | Covered |
| `Modal.step` | data-model.md:L198, L200 | T010, T033, T046, T057 | Covered |
| `Modal.after` | data-model.md:L199 | T010, T046 | Covered |
| `Draft.project` | data-model.md:L381 | T010, T057 | Covered |
| `Draft.source` | data-model.md:L382 | T010, T057 | Covered |
| `Draft.seenVersion` | data-model.md:L382 | T010, T057 | Covered |
| `Snapshot.publicNow` | data-model.md:L195, L216-224 | T010, T032, T033, T046 | Covered |
| `Modal.rule` | data-model.md:L198, L200 | T010, T033, T057 | Covered |
| `PublicVariant.projects` | data-model.md:L107, L114-116 | T010, T048 | Covered |

**Public flags of a preview:** checked again by reading, with data-model.md § Order and "What is compared", plan.md D3 and
D4, contracts/intents.md duties 1, 3 and 4, T025, T026 and T041. Each change of a flag gives the preview a new number, so
a yes for an older state is not sent, also if the flag changes twice; a yes after "Go on with the new state" names the
new number and is not refused for this. The screen compares the flags itself as well. The documents agree.

**Red on the scaffold (constitution VIII; ARCH-001 of the first execution receipt):** checked by reading against `moduleRed`
in `tooling/speckit/bin/story-suites.mjs`. The self-tests of the support are now in `every-story.test.mjs`, which fails on
the scaffold because its story is missing, and `words.test.mjs` also asserts sentences that the stub does not have. So
no new test file of phase 2 passes on the scaffold as the tasks are written. T015 and T016 share a file and are not
marked [P]. The rule fits plan.md "Phases". It was not run: there is no package yet.

**Constitution Alignment Issues:** no conflict. The exceptions to principles IV, V and VIII are in plan.md with scope and
end, the operator approved them with the plan, and T070 carries them to the pull request. G1 is about telling the operator.

**Unmapped Tasks:** T018, T024, T038 and T050 are not in the coverage table of tasks.md, but none is without a purpose:
T018 proves the style exception of T021 (FR-007, FR-025), T024 and T050 are stubs for their phases, T038 is a check.

**Metrics:**

- Total Requirements: 49 (40 FR, 9 SC)
- Total Tasks: 71
- Coverage: 100 % (49 of 49 have at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

Counted again: the catalogue has 1, 41, 37 and 38 rows with 117 different ids, as plan.md and tasks.md say. The rows of the
answer table that T025, T039, T041, T052 and T053 name fit the column "For". Every path that a task modifies exists or
is added by an earlier task, and no added path exists yet. No product test was run; there is no code yet.

### Next Actions

- No CRITICAL, HIGH or MEDIUM finding. Nothing must be settled in the design before phase 1.
- `/speckit-implement` may start after the tasks gate, where the operator hears of the changed plan (G1).
- Run `/speckit-squad-analyze` again after any edit of the artifacts; this report is then stale.
