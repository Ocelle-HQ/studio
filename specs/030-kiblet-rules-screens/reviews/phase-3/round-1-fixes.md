# Phase 3, round 1: fixes

Tested candidate: `23fe99d48ebe434d24b8ee326a805c6511fdee96`. The red tests are in 3e67e2e, their run in `red-fix-1.log`.

Paths are under `packages/studio-rules/`. Tests: SP = `test/logic/session-proposal.test.mjs`, AN =
`test/browser/announce.test.mjs`, CO = `test/browser/covered.test.mjs`, PR = `test/browser/proposal.test.mjs`, EX =
`test/browser/exact-text.test.mjs`. Code: `parts/` = `src/elements/studio-rules-screen/`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-001 | fixed: a new message waits until the tabs are on the screen, and then stands together with the others that waited | SP "a result that closes its modal keeps…" and the random sequences; AN "a result for a rule behind the open one…" | `src/logic/session.ts`, `present()` |
| ARCH-002 | fixed: each part of the preview has its warning, unless the rule itself has the same one | CO "a hidden character in a preview…", "a field of a preview that only Kiblet names…" | `parts/proposal-parts.ts`, `hiddenFields()`, `elsewhere()` |
| R1-01 | fixed: only messages that were on the screen are replaced | SP "two results in one update…", "results one after the other…"; AN "two results…" | `src/logic/session.ts`, `present()` |
| R1-02 | fixed: "Close this message" names its message by the number of the result | SP and PR "Close this message…" | `src/logic/session.ts`, `parts/mosaic-parts.ts` |
| R1-03 | fixed: said only after the result `signed-out` | PR "US7-6…", after `stored` and after `lost`; the other two passed before | `parts/proposal-parts.ts`, `says()` |
| R1-04 | fixed: silent behind a modal, announced once when it has closed; the same for the reading state of a list | AN "while a modal is open…" | `parts/studio-rules-screen.ts`, `#announcer()`; `parts/mosaic-parts.ts`; `parts/state-parts.ts` |
| R1-05 | fixed: projects, whose part it is, and links are shown. A change without a visible part says so | CO "the projects of a preview…", "two parts of a preview…", "a link that only the preview has…", "each part that the comparison counts…". The sentence came with this fix; its test fails without it | `parts/proposal-parts.ts`, `whose()`, `elsewhere()`, `isVisible()` |
| R1-06 | fixed: the test has every other field with both values, and the public flag alone | none: the code was right, the test is stronger | PR "US2-7…" |
| R1-07 | fixed: only the result of the open item counts, and the number of the details for row 10 | AN "a result for another rule…", "details that could not be read for the second time…" | `parts/proposal-parts.ts`, `stateKey()` |
| R1-08 | fixed: the text comes from the modal, the tile or the details | SP "the message names the rule when…" | `src/logic/session.ts`, `textOf()` |
| R1-09 | fixed: Enter that is held sends one event; two separate presses may send two | PR "Enter that is held…" | `parts/studio-rules-screen.ts` |
| R1-10 | fixed: the newest text that was shown stays; no answer reads it | PR "the newest text that was shown stays…" | `src/logic/session.ts`, `last` |
| R1-11 | deferred: decided by the orchestrator, the spec holds; data-model.md and code follow at the start of phase 4 | none | `src/logic/publicreach.ts` |
| R1-12 | fixed in part: messages held back, order of results, "Public projects do not get it yet", "is private now.", the fields of a preview, "may be out of date" for each list. deferred to phase 4: the preview kept while the details are read again, the tiles kept for the focus, the dropped sentence of an ended sign-in | SP "two results in one update…"; the others passed before | SP, AN, CO |
| R1-13 | fixed: the mark of a hidden character has the status `warning`; marks of spaces and tabs stay grey (FR-011) | EX "the mark of a hidden character is a warning…" | `parts/exact-text.ts` |
| ARCH-003 | deferred: to the start of phase 4, with the first cut of plan D10 | none | plan D10 |
| ARCH-004 | deferred: to phase 5 | none | `parts/studio-rules-screen.ts` |
