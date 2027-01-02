# Phase 4, round 2: fixes

Tested candidate: `78d8a21754986a01241fb9e186b39c015432a4d3`. The red tests are in `8b01cb6` and, for the last correction (row 11 says the state), in
`fdd31a3`; `red-fix-2.log` is the run on the second one. The model of the random sequences was corrected before them,
in `054a838`. The design is in 1fb628b, 1f8a808, 290e94e and fbdaf33.

Paths are under `packages/studio-rules/`. Tests: TC = `test/browser/to-come.test.mjs`, SU =
`test/browser/says-public.test.mjs`, CO = `test/browser/covered.test.mjs`, LR = `test/logic/session-rule.test.mjs`, LP =
`test/logic/session-proposal.test.mjs`, LA = `test/logic/session-answers.test.mjs`. Code: `parts/` =
`src/elements/studio-rules-screen/`.

The round found one mistake in many places: a sentence spoke of a yes, or of something to come, where that cannot come.
`src/logic/tocome.ts` now decides this for every modal, message and tile. TC has a list of all sentences of this kind and
fails if `src/defaults/words.ts` gets another one.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-007 | fixed: a read that was under way ends under its own number, with content or a failure | LR `"Give it to public projects" while the preview is being read…`, and the random sequences in LR and LA | `src/logic/session.ts`, `readingAgain()` |
| R2-01 | fixed: a message says only what the newest data allow, when it appears and as long as it stands. A sentence that goes is not announced again, and closing one message brings none back into another | TC "the message after an approval…" and "…after a lost approval that was stored…", each for one project and for all; "messages about approvals that stand while newer data come…"; "approved and given to public projects, and the message about the second is closed…" | `src/logic/tocome.ts`, `noteNewest()`; `parts/mosaic-parts.ts`, `doneSays()` |
| R2-02 | fixed: row 7 uses the own flag; without a preview that gave it, the one of `view.projects` | TC "row 7 of a rule for one project…" (two tests) | `parts/answer-parts.ts`, `rowSays()` |
| R2-03 | fixed: rows 6, 7, 8 and 12 of P, R and U, and each row with a version that does not wait or is not in force. U has the line for rows 1 to 8 in row 11 then | TC "a waiting rule …" (four), "an approved rule for …" (two), "the question about public projects for …" (two); SU "…the first line, the title and the closing button of each row" (four) | `src/logic/tocome.ts`, `canCome()`; `parts/proposal-parts.ts`, `parts/rule-parts.ts`, `parts/public-parts.ts` |
| R2-04 | fixed: a test of its own for rows 6, 7, 8 and 12 with a preview that is there | TC "the question about public projects for …" | the same |
| R2-05 (a) | fixed: "Read it again" in a waiting rule waits for its preview too | LP `row 10: "Read it again" asks for the preview too…`, and the random sequences | `src/logic/session.ts`, `readingAgain()` |
| R2-05 (b) | decided, no code: opening is not "Read it again"; the host says `reading` at once (`intents.md`, host duty 1) | none | `data-model.md`, `README.md` |
| R2-06 | fixed: what the person can do is said only while the rule can still be answered | TC "messages about answers that did not count…" | `src/logic/tocome.ts`; `parts/mosaic-parts.ts`, `message()` |
| R2-07 | decided, no code: an approved rule shows what its details say; the host supplies them again when a flag changes (`intents.md`, host duty 10) | none | `intents.md`, `README.md` |
| R2-08 | fixed: for one project the sentence speaks only of the other public projects | SU "public projects lost a rule with the approval…" | `parts/public-parts.ts`, `lostBefore()` |
| ARCH-008 | fixed: a lost yes for public projects counts as done only if the version is in force; the message about it goes when it is not | LR "the same, and the version with that yes is not in force…"; TC `"Public projects get it from now on" goes…` | `src/logic/results.ts`, `settle()` |
| ARCH-009 | fixed in the design, 1fb628b: 119 stories | none | `story-catalogue.md`, `plan.md`, `tasks.md` |
| ARCH-010 | decided in the design, 1fb628b: six test files side by side, before the red tests of phase 5 | none | `plan.md`, D10 |
| ARCH-011 | recorded in the design, 1fb628b, for the list of gaps in T068; the comment now says that the line moves by one pixel | none | `plan.md`, D12; `parts/content-parts.ts` |

## Decided while fixing

These are in `data-model.md` too.

| What | Test | Where |
|------|------|-------|
| Row 11 of the question with a project that is not in the list: no preview and no sentence about a yes | red: SU "the question for one project whose flag is private or not known…" | `src/logic/tocome.ts`, `canCome()` |
| Row 11 of P, R and U says the state if the version does not wait or is not in force, in the words of row 12, and then not that the change is in details that are not shown | red: TC "row 11 of …" (six) | `parts/answer-parts.ts`, `stateSays()` |
| In the question, a state with a hidden character gets the warning in rows 11 and 12; it had only the mark in row 12 | red: TC "a state with a hidden character in the question…" | `parts/answer-parts.ts`, `hiddenHere()` |
| A listed rule that is not in force has no tag "Private projects only" or "No project gets it yet"; "Public project" stays | red: TC "the tile of an approved rule…" | `parts/mosaic-parts.ts`, `tagsOf()` |
| A loss that is settled after closing, with a project that is private or not known: only who approved it and when | red: TC "a loss that is settled after closing…" | `src/logic/tocome.ts` |
| A waiting rule that is gone or answered, and nothing more is known of it: its title is "Rule" | red: TC "a waiting rule of which nothing more was read…" | `parts/proposal-parts.ts`, `title()` |
| Known limit: if data change a message within about 0.3 seconds after it appeared, it can stay unannounced | none | `data-model.md` |

Three tests are guards, the code before this fix passes them too: TC "every sentence with …", LP "row 10: a preview that
is being read when…", LR `"Read it again" in the question: the read that follows…`.

## Changed expectations

They are in SU and, the last one, in CO, and follow the design.

| Where | Before | Now |
|-------|--------|-----|
| Row 11 of the question, not in force | the question and who has the rule | "Rule for …", the title "Public projects", no preview |
| What was lost, one project, rows 10a (b) and 11a | "Public projects stay without the rule they lost." | "Other public projects that lost a rule stay without it." |
| The same in row 11 with a project that is not in the list | the sentence with "Your yes gives it only to this project" | "Other public projects that lost a rule stay without it." |
| A waiting rule whose state changes, hidden characters | its state is a text that is not shown | its state is shown in row 11, so it needs its mark and the warning |

The model no longer closes the question after a loss when the version has the yes but is not in force.
