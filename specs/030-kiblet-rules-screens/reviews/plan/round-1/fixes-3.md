# Squad round 1: fixes 3

The 15 findings of `analysis-report.md`, with the decisions given for them. Nothing is disputed. `spec.md` is not
changed, and nothing that `fixes-1.md` and `fixes-2.md` resolved is undone.

| ID | Resolution | Where |
|----|------------|-------|
| C1 | fixed | tasks.md: "Fields" in the format; T010 cites every constrained field; T032, T033, T045, T046, T057, T058 cite those they implement |
| E1 | decided | tasks.md: the three notes after phases 3 to 5 (light, dark, 390 pixels, record in `reviews/pictures.md`), new T071 as first task of phase 6, needed by T062 to T065 and T068; plan.md Phases, Documentation |
| E2 | fixed | tasks.md T029 (each tag, and neither "New" nor "Changes a rule" when it is not known) |
| E3 | fixed | tasks.md T039 (P), T041 (R and U), T053 (Q) |
| E4 | fixed | contracts/story-catalogue.md: 4 new rows, "No project gets it yet" in `mosaic-approved`, now 1, 41, 35 and 35 per phase, 112 in all; tasks.md T044, T056; plan.md Scale/Scope |
| I1 | decided | contracts/story-catalogue.md intro; tasks.md T056 (the check), T065 (without it); plan.md D7, table of phases |
| I2 | fixed | tasks.md T022, T035, T047, T048, T059, T067 |
| A1 | decided | data-model.md row 14 with its note, "What is compared" (tests); contracts/intents.md; plan.md D4; tasks.md T025, T041; the words of two stories |
| U1 | decided | data-model.md `PublicVariant.projects` and the text below it; tasks.md T043 |
| G1 | fixed | tasks.md T070; plan.md Complexity Tracking (first line) |
| I3 | fixed | tasks.md Coverage: one row for each requirement and each success criterion |
| E5 | fixed | tasks.md T029 (assertion), T068 (names FR-027) |
| E6 | fixed | quickstart.md "What must not have changed"; tasks.md T070 |
| A2 | fixed | data-model.md § Rules; tasks.md T028 |
| I4 | fixed | research.md R2 |

## Notes

- **T071 has the next free number**, so no other ID changed. It stands first in phase 6.
- **U1 fits US4-5.** The spec wants a private project listed apart and does not say how it is found. The host supplies
  all projects (FR-024), so an unknown `id` is only a fallback.
- **I1 showed one more gap.** US2-5 (a hidden character in the reason, the source, a file or a link part) had no row.
  The row `fixture-control-character` now shows it too, so the number of rows stays the same.
- **I2 goes further than the report.** T022 and T047 also add words or change the element. T059 lists the parts that
  hold the ways into the form. T048 now needs T047, because both change `mosaic-parts.ts` and `words.ts`.
- **T029, equal digits.** The list of facts is left out of the assertion, because the spec records it as a gap.
- In T070 the path of the dormant list has no code marks, because the routing would take it for a file that the phase
  changes.
