# Phase 3, round 2: fixes

Tested candidate: `df8e8e6eaa5bdd2747c0afbe18cb6cb33e48e5c3`. The red tests are in 66ee1c3, their run in `red-fix-2.log`. Tests marked "added" came
with the fix; no committed test was changed.

Paths are under `packages/studio-rules/`. Tests: SP = `test/logic/session-proposal.test.mjs`, AN =
`test/browser/announce.test.mjs`, CO = `test/browser/covered.test.mjs`, PR = `test/browser/proposal.test.mjs`. Code:
`parts/` = `src/elements/studio-rules-screen/`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-005 | fixed: the names of the projects of a preview count for its warning, which stands before them | CO "the name of a … project in a preview…", "each text from Kiblet in the modal…" | `parts/proposal-parts.ts`, `hiddenInPreview()` |
| ARCH-006 | fixed: a project of the rule that is not known to be public any more counts as private (FR-014). After "Go on" nothing in the modal says that it is public, and the yes has no statement and names no preview. If it is not in the list any more, only its name is shown | SP and CO "the project of the rule…"; SP "in random sequences the statement goes out only…". Added: CO "…already before going on the modal shows the new state" | `src/logic/publicreach.ts`, `flagNow()`, `asNow()`; used by `src/logic/session.ts` and `parts/proposal-parts.ts` |
| ARCH-007 | orchestrator: the deferred points open phases 4 and 5 by name | none | see below |
| R2-01 | fixed: (a) links that are left out count for the warning of the preview, once if the rule has the same link; (b) the confirmation of a rejection has the warning for the text | CO "a link that is left out: the warning…"; PR "FR-009: the confirmation of a rejection…" | `parts/proposal-parts.ts`, `hiddenInPreview()`, `proposalModal()` |
| R2-02 | fixed: a new message replaces only those that were there when the person last did something, and stands beside the others. Known limit below | SP "results one after the other…", "an answer that closes its modal…", "messages that waited…", the random sequences; AN "two results, one right after the other…", "with motion…". Added: SP "Try again while Kiblet is away…" | `src/logic/session.ts`, `present()`, `step()` |
| R2-03 | fixed: each message keeps its own element | AN "closing the first of two messages…" | `parts/mosaic-parts.ts` |
| R2-04 | fixed: a state of the whole screen is announced once in total, by the modal or after it has closed | AN "Kiblet stops answering while an answer is on its way…", "… that the modal said is not announced again…". Added: AN "Kiblet stops answering while the modal still says…", and "the sign-in ended with the answer, and then the whole screen…", which was red before its fix: the modal said it twice | `parts/studio-rules-screen.ts`, `#announcer()`; `parts/state-parts.ts`; `parts/proposal-parts.ts`, `stateKey()` |
| R2-05 | fixed: the state counts for the warning. The warning stands after the state | PR "FR-009: an unknown state…" | `parts/proposal-parts.ts`, `textsIn()`; `src/defaults/words.ts` |
| R2-06 | fixed: links are compared as in `differences.ts` | CO "a link that is left out is the same link…" | `src/logic/differences.ts`, `equal()`; `parts/proposal-parts.ts`, `elsewhere()` |
| R2-07 | fixed: all six places have a test; they passed before | CO "a preview with another text…", "whose a part of a preview is…"; SP "the message has the text…"; AN "a second result of the same kind…". Added: CO "…also when Kiblet names it for the rule" | tests only |
| R1-09 | stays: two presses may send two events | none | `parts/studio-rules-screen.ts` |

## Known limit

The library needs about 0.3 s before it announces a new message. If the person opens a tile within that time after a
message appears, the next result can replace the message before it was announced.

## Still deferred

| ID | To |
|----|----|
| R1-11 | start of phase 4 |
| ARCH-003 | start of phase 4, with the first cut of plan D10 |
| R1-12, the rest | phase 4 |
| ARCH-004 | phase 5 |
