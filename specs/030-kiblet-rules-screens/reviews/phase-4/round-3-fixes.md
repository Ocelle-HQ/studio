# Phase 4, round 3: fixes

Tested candidate: `06ff9b4a0e6af923b95b93e84fb0d3bd61194f80`. The red tests are in `9cdfedd`, their run on that commit in `red-fix-3.log`. The model
of the random sequences was corrected before them. The design is in 9a99087 and a5d3ae5.

Paths are under `packages/studio-rules/`. Tests: TC = `test/browser/to-come.test.mjs`, SA = `test/browser/says.test.mjs`,
SU = `test/browser/says-public.test.mjs`, AN = `test/browser/answers.test.mjs`, AU = `test/browser/announce.test.mjs`,
LM = `test/logic/session-messages.test.mjs`, LR = `test/logic/session-rule.test.mjs`. "Random" is the comparison with the
model, in LR and `test/logic/session-answers.test.mjs`. Code: `parts/` = `src/elements/studio-rules-screen/`.

The three blocking findings had one cause: what Studio says about an approved rule did not look at the last result. A
message now says little and is cut for good as soon as anything else is known of its rule. It no longer stores what is
known. The tile and the modals ask `saysYet()`, which looks at answers and results too.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| ARCH-012 | fixed: after the question about public projects the message is always short. The message of a closed modal is cut by any other answer to the rule, and by newer data that say otherwise; nothing brings a sentence back | LM "after …: however the question about public projects ends…" and "…the question is closed while its yes is on its way…" (four each), "the message of a closed modal …: each thing that says otherwise cuts it…" (four), "an answer that was sent after the approval cuts its message…" (two); TC "the message after …" (four), "messages about approvals that stand while newer data come…"; Random | `src/logic/tocome.ts`, `cutMessages()`; `src/logic/results.ts`, `takeStored()`, `settle()`; `parts/mosaic-parts.ts`, `doneSays()` |
| ARCH-013 | fixed: `unread` with a greater number than the result gives row 10. The older number is host duty 1 and 11 | LR "details and preview, in each state and for each modal…", "after the yes for public projects reading the rule fails…"; TC "after a stored yes for public projects…" (two); Random | `src/logic/offers.ts`, `commonRow()`; `intents.md` |
| R3-01 | fixed: from an answer until its result decides no longer, and after a stored yes, the tile and the modal do not say who does not get the rule yet | LR "an approved rule …: from an answer until its result decides no longer…", "…after a stored yes for public projects…" (two each); TC "an approved rule for …, after each result…" (two), "after a stored yes for public projects…" (two); Random | `src/logic/tocome.ts`, `saysYet()`; `parts/mosaic-parts.ts`, `tagsOf()`; `parts/rule-parts.ts`, `content()` |
| R3-02 | fixed: rows 4 and 5 say that the details could not be read, and it is announced | SA `"Read it again" says that it is being read…`, `"Read it again" fails after a loss…` | `parts/answer-parts.ts`, `rowSays()`, `rowKey()` |
| R3-03 | fixed: "Approved for public projects." is the only sentence after that yes | TC "the message about a yes for public projects says only that…"; AU "a rule was stopped, and one was given to public projects…" | `parts/mosaic-parts.ts`, `doneSays()` |
| R3-04 | fixed: details from before the result count for no message | TC "the yes for public projects did not count, and the host still has the details of the waiting rule…"; LM "an answer that did not count…" | `src/logic/tocome.ts`, `isOver()` |
| R3-05 | fixed: there is no store that can be forgotten; a list and details that the host takes away cut nothing | the same tests | the same |
| R3-06 | fixed in the design, 9a99087 | none | `intents.md`, host duty 1 |
| R3-07 | decided in the design, 9a99087: these two refusals belong to an approval or a save; no code | none | `intents.md`, host duty 2 |
| ARCH-014 | fixed: the list and the details are both asked, and what one of them once said is not taken back | LM "the message of a closed modal …: each thing that says otherwise cuts it…"; TC "messages about approvals that stand while newer data come…" | `src/logic/tocome.ts`, `isOver()` |
| ARCH-015 | fixed in the design, 9a99087: T052, T057, T058 and `plan.md` name it; the code follows in phase 5 | none | `tasks.md`, `plan.md` |

## Decided while fixing

These are in `data-model.md` too, a5d3ae5.

| What | Test | Where |
|------|------|-------|
| After a stored yes for public projects only newer details with content that show no such yes bring "yet" back | red: LR "…after a stored yes for public projects…" (two) | `src/logic/tocome.ts`, `saysYet()`; `src/logic/results.ts`, `takeResult()` |
| A refusal that names a newer version counts for both versions while it decides | red: LR "…a refusal names a newer version…" (two); TC "an approved rule for …, after each result…" (two) | `src/logic/tocome.ts`, `saysYet()` |
| What the person can do also goes with a state that does not wait or is not in force | red: LM "an answer that did not count: what the person can do goes for good…" | `src/logic/tocome.ts`, `isOver()` |
| After a yes for public projects it also goes when the own project is private or not in the list | red: LM "an answer that did not count, about a rule for one project…" | the same |
| After an approval, newer details of the same version as a waiting rule count if they have content, not if they are `gone` | red: LM "the message of a closed modal …: each thing that says otherwise cuts it…"; guard: the four tests named below | `src/logic/tocome.ts`, `readOf()` |
| Row 7 of a waiting rule follows the same rule as the tile | red: TC "row 7 of a waiting rule that was approved…" | `parts/answer-parts.ts`, `rowSays()` |

Four tests are guards, the code before this fix passes them too: LM "the message of a closed modal …: what does not speak
of this version, or says nothing, leaves it as it is".

## Changed expectations

They follow the design.

| Where | Before | Now |
|-------|--------|-----|
| TC, the message after the question about public projects, nothing was decided there | it says who does not have the rule yet | only that it was approved |
| TC, the same after the question ended because nobody needs the yes | "Your agents get it from now on" was allowed | only that it was approved |
| TC, messages that stand while newer data come | some still said that agents get it | only that it was approved, also after data that would allow more |
| TC, the message about a yes for public projects | it changed when the rule ended or was gone | always "Approved for public projects." |
| TC "approved and given…", SU (two tests), AN, AU | "Public projects get it from now on." | "Approved for public projects." |
| SU, a lost approval that was stored, after the question | it says who does not have the rule yet | only who approved it and when |
| SA, "Read it again" that fails | only the action is back | also "The details could not be read" |

The model has row 10 for an approved rule that could not be read after the yes for public projects. It also knows now
which message is short, and when an approved rule may say who does not get it yet.
