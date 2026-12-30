# Squad round 1: fixes 4

The 12 findings of the second `analysis-report.md`, with the decisions given for them. The operator allowed this one
pass beyond the cap (approvals.md, `squad-extra-pass`). Nothing is disputed. `spec.md` is not changed, and nothing that
`fixes-1.md` to `fixes-3.md` resolved is undone.

| ID | Resolution | Where |
|----|------------|-------|
| C1 | fixed | tasks.md: `Modal.rule` in T010, T033, T057; `PublicVariant.projects` in T010, T048 |
| E1 | fixed | contracts/story-catalogue.md (`form-ends-others`, `form-change-approved-waiting`); tasks.md T052 (row 13), T054, Coverage FR-036 |
| E2 | fixed | contracts/story-catalogue.md (`approved-characters`, `public-characters`, `question-characters`); tasks.md T043, T048, T055, T060, Coverage FR-009 |
| E3 | fixed | tasks.md T025, T029 |
| I1 | decided | data-model.md `Snapshot.reach`, "What is compared"; plan.md D4; contracts/intents.md host duties 3 and 4; contracts/story-catalogue.md `public-changed`; tasks.md T025, T026, T041, Fields of T010, T032, T033, T046, Coverage FR-017 |
| G1 | fixed | tasks.md: the three notes after phases 3 to 5, T071; plan.md Phases |
| G2 | no change | the orchestrator tells the operator |
| I2 | fixed | contracts/story-catalogue.md intro; tasks.md T056 with the catalogue in its paths; plan.md D7 |
| U1 | fixed | tasks.md T011, T063, T064; plan.md D7 |
| U2 | fixed | tasks.md T011; plan.md D7; quickstart.md "By hand" |
| A1 | fixed | contracts/intents.md (reading an item again) |
| I3 | fixed | plan.md Scale/Scope (20 modules), table of phases (FR-027 in phases 3 and 6) |

The catalogue now has 1, 41, 37 and 38 rows per phase, 117 in all (1, 42, 79, 117 after each phase). These numbers are
in the catalogue, T044, T056 and plan.md.

## Notes

- **I1, how the host knows the flag that was shown.** `shown` has only numbers. So duty 4 ties the flags to the number
  of the preview: the host compares with what it supplied with that preview, and supplies the preview again under a new
  number. Without the new number, every later yes would name the old state and be refused again.
- **I1, `false` in `reach`.** The list of private projects is made from `shown.reach`, so what is compared is also what
  is shown. A project that is not in `view.projects` stays in the ordinary list, as decided in `fixes-3.md`.
- **I2, more states found.** The states one by one showed that US2-12 has a sentence of its own for one public project.
  The row `waiting-public-later` now shows it. An unknown priority "as it is" had no test; T029 has it now.
- **I2, reasons.** Some Edge Cases, such as 50 links or a Persian text, are conditions and not states. Their entry
  names the test file that covers them.
