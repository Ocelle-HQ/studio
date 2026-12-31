# Phase 4, round 1: fixes

Tested candidate: `49013231baa43c9b6fca8d1671b65bd08d99de25`. The red tests are in 7bc538f, 579a8f4 and `f0df26f`, their run on `f0df26f` in `red-fix-1.log`.
The model of the random sequences was corrected before them, in f49b2d0 and 7815250, and one name in its runner in
`af354c5`.

Paths are under `packages/studio-rules/`. Tests: SA = `test/browser/says.test.mjs`, SU = `test/browser/says-public.test.mjs`,
FR = `test/browser/frame.test.mjs`, ES = `test/browser/every-story.test.mjs`, LR = `test/logic/session-rule.test.mjs`, LA =
`test/logic/session-answers.test.mjs`, LM = `test/logic/session-messages.test.mjs`, LP = `test/logic/session-proposal.test.mjs`.
Code: `parts/` = `src/elements/studio-rules-screen/`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-001 | fixed: rows 10a, 11a and 12 for the question. An approval for public projects ends it, also in the first details | LR "…the details say that public projects have the rule already…", "…applies to no public project…", "…is not in force…", and the random sequences | `src/logic/offers.ts`, `publicRow()` |
| R1-01 | fixed: helpers that the base does not have are called inside the tests. No expectation is weaker | none: the tests were wrong, not the code. The log of the final tests on base shows a failed assertion for each of the six files | `announce`, `answers`, `covered`, `focus`, `rule` and `publicreach` |
| R1-02 | fixed: in row 7 the details say who, when and how, whatever result stands, and its sentence is gone | SA "a waiting rule after …, rows 7 and 8…" for eight results, "row 7: the details say who answered…" | `parts/answer-parts.ts`, `rowSays()`, `answerState()` |
| R1-03 | fixed: after "Give it to public projects" the preview is being read. A missing one is not here yet, also one that went away | SU `"Give it to public projects" before the host says anything…`, "the preview after an approval…"; SA "…the three states of the preview", "a preview that was there and goes away…"; LR and LP the same | `src/logic/session.ts`, `readingAgain()`; `src/logic/differences.ts`, `newer()` |
| R1-04 | fixed: a version for one project says that only this one gets the new rule, and that the others lose the old one. The question says the same | SA "what public projects get instead of what they lose: …"; SU "public projects lost a rule with the approval…" | `parts/proposal-parts.ts`, `instead()`; `parts/public-parts.ts`, `lostBefore()` |
| R1-05 | fixed: the first line and the title say only what is known in the row; a private or unknown project ends the question | SU "…the first line, the title and the closing button of each row", "the question for one project whose flag is private or not known…" | `parts/public-parts.ts`, `shortLine()`, `publicModal()` |
| R1-06 | fixed: row 8 has no sentence of the result; what the person can do is said only where it is offered; `no-proof` has words that are true with new data | SA the words of each row after each result, `"no-proof" with new data in the same update…` | `parts/answer-parts.ts`, `resultSays()` |
| R1-07 | fixed: three cases for a rule that is gone: a newer version counts, the rule does not count, this version does not count | SU "an approved rule that is gone…" | `parts/answer-parts.ts`, `goneSays()` |
| R1-08 | fixed: 6 pixels between the frame and the line on each side; the line moves by one pixel | FR "…the frame of the focus has room…" at 1280, at 390 and at 200 % | `parts/content-parts.ts`, `modalStyles` |
| R1-09 | fixed: the waiting version has its own box and the new sentence | FR `…in "Stop this rule?" the version that waits has a box of its own…`; ES `approved-confirm-stop-waiting` | `parts/rule-parts.ts` |
| R1-10 | fixed: "This rule has changed" | ES `waiting-changed`, `public-changed`; the changed sentences in `announce`, `covered` and `rule` | `src/defaults/words.ts` |
| R1-11 | fixed: row 14 shows the losses of the yes that needs the preview, after `separate-yes` those of the other yes | SA "while the preview is not there, the losses are…" | `parts/proposal-parts.ts`, `reach()` |
| R1-12 | fixed: a character in a part that is not shown is said to be in such a part | SA "of another rule only the text is shown…" | `parts/content-parts.ts`, `hiddenBeyondText()` |
| R1-13 | fixed: it says that the rule is being read again, and that is announced each time. It lasts until a greater `order` | SA `"Read it again" says that it is being read…`; LA `"Read it again" after …` | `src/logic/session.ts`, `readingAgain()`; `parts/answer-parts.ts` |
| R1-14 | fixed: after a lost stop Studio cannot tell if that answer stopped the rule | SU "an approved rule that is gone…" | `parts/answer-parts.ts`, `goneSays()` |
| R1-15 | fixed: a case for each of (a) to (d) | none: the code was right. Each case fails when its code is changed | LM (a), LR (b), LA (c), SA (d) |
| R1-16 | fixed in the design, b20aa88 | none | `data-model.md` |
| ARCH-002 | fixed with R1-10 | see R1-10 | `src/defaults/words.ts` |
| ARCH-003 | fixed: the version of the result is compared, not the text | SU "two rules with the same text…" | `parts/mosaic-parts.ts`, `isGivenBy()` |
| ARCH-004 | fixed: a lost approval that was stored leads to the question, which names who approved it; after closing a short message says it | LR and SU "a lost approval was stored…"; LM "lost, then approved after all…" | `src/logic/results.ts`, `settle()`, `asking()` |
| ARCH-005 | fixed in the design, b20aa88: the paths of phase 5 and the list of modules | none | `tasks.md`, `plan.md` |
| ARCH-006 | fixed in the design, b20aa88: `stored` and `rule-ended` in the table of what ends a result | none: the code was right | `data-model.md` |

## Decided while fixing

These are in `data-model.md` too.

| What | Test | Where |
|------|------|-------|
| In rows 7 and 8 no heading and no sentence speaks of a yes that can still come. Only this version is shown there, without the one before it, and nothing about public projects but a yes of theirs that is missing | red: SA "rows 7 and 8, …" (three cases), "row 7: an approved version that is not in force any more…" | `parts/proposal-parts.ts`, `contentParts()`, `others()` |
| For the question, rows 7 and 8 do not show what public projects would get | none of its own | `parts/public-parts.ts`, `publicModal()` |
| Row 10a, not in force: only that no public project needs this yes | red: SU "row 10a, and the version is not in force…" | `parts/answer-parts.ts`, `rowSays()`; `parts/public-parts.ts`, `shortLine()` |
| The warning about hidden characters names no refusal that is not shown | red: SA "the warning about a hidden character names no answer…" | `parts/answer-parts.ts`, `answerState()` |
| Row 8 with a list from before the details: this version does not count any more | red: SU "…and the list is from before that…" | `parts/answer-parts.ts`, `goneSays()` |
| A loss from before the screen: row 7 and no message | guard: LR "a loss that was there before the screen…". The code before this fix had it right; it fails without the line in `settle()` | `src/logic/results.ts`, `settle()` |
| A refusal that has ended does not count for row 11 of the question | guard: LR "a refusal for a new state has ended…". The code before this fix had it right: newer details remove such a refusal, and with older ones row 9 comes first | `src/logic/offers.ts` |
| The field that says who approved it is `answer`: the repository keeps the word "approved" for missions | `lint:data-driven` | `src/types.ts` |

The stories `public-given` and `public-project-unknown` are new, and `waiting-preview-missing` shows a preview that is
missing.
