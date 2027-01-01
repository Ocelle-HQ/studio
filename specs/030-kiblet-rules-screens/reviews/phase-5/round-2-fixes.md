# Phase 5, round 2: fixes

Tested candidate: `8e05a699766e1a2dc45f10521f02df40b7bf792d`. The red tests are in `e563a82` (their helper in `e1df35f`), their run on that commit in
`red-fix-2.log`. The design is in aba5962; one exception was added after the code.

Paths are under `packages/studio-rules/`. Tests: NS = `test/browser/new-state.test.mjs` (new), FS =
`test/browser/form-states.test.mjs`. Code: `parts/` = `src/elements/studio-rules-screen/`.

The findings had one cause: each part of a modal decided for itself what a refusal that still stands changes. Now `described()`
in `src/logic/offers.ts` decides it once: row 11 describes the next row, without the refusal.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-030 | fixed: "No version of this rule counts now.", also beside other changes; every part is compared | FS "the version in force does not count any more…", "the version in force has the yes for public projects now…"; NS, the property | `parts/change-parts.ts`, `parts/form-parts.ts` |
| R2-01 | fixed: row 11 shows what saving does, also after this refusal | NS, the property | `src/logic/offers.ts`, `described()`; `parts/form-parts.ts` |
| R2-02 | fixed in F and P: row 11 describes the save or the yes with the statement | FS "a separate yes is needed…"; NS, the property | the same; `parts/proposal-parts.ts` |
| R2-03 | fixed: the two details are compared, whatever the lists say | FS "the version that waited is gone…" | `parts/form-parts.ts`; `parts/rule-parts.ts`, `isVisible()` |
| ARCH-031 | fixed | FS "a form that was left for a kept draft and opens again…" | `src/logic/formstep.ts` |
| R2-05 | tested, no code | FS, the warning of row 11 for a field that only Kiblet names | none |
| ARCH-032, ARCH-033 | in the design, aba5962. No code | none | `intents.md`, `data-model.md` |
| ARCH-034, R2-04 | no change: notes that the reviewers accept | none | none |
| ARCH-029 | deferred: phase 6 | none | none |

## Also closed

R said "not shown here" falsely after `no-proof` when the rule no longer needs the yes for public projects. `parts/rule-parts.ts`,
`isVisible()`.

## The property test

For P, R, U and F after the refusals that lead to row 11, and for Q: what is there after "Go on" was there before it, and "not
shown here" stands only if nothing else differs. Not every change is played after every refusal: `no-proof` and `reach` share
the changes in F and P, and pairs run only after some refusals.

## Time

`to-come`, `says`, `says-public` and one test each of `covered` and `answers` play their sequences inside one page (`playHere()` and
`playAll()` in `test/support/screen.mjs`; first a file of its own, moved in `2efea73` because the proof on the scaffold needs a support
file that the scaffold has; no test changed).
`announce` runs three tests at a time; its expectations are the same. 19 deliberate breaks of the code for the five
files: every test that failed before fails now. 8 of 17 breaks in `known.ts` and `tocome.ts` are seen by neither the old nor the
new version of these files. The package check took 120 s in a fresh clone.

## Not done

The reviewer's scan of 3,731 cases and the random host ran before the last change in `isVisible()`, not after it.
