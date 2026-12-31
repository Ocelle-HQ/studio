---
phase: 4
round: 3
reviewer: reviewer-renata
verdict: changes_requested
base: b517e365c93232743d1d8e522bb38eca1c073f94
head: ccfbfe903c9d3a1d36f4a07f46579e36a7f7e448
tdd_check: pass
lenses: [security, lit, a11y, visual, docs-hygiene]
architecture_receipt: architecture-3.json
architecture_digest: sha256:be54f66c9ef9e1e61c037307546e922c8f1a11bd8c3af5e7d76d979636313ef5
---

# Phase 4 review, round 3

The code and the tests under review are those of 78d8a21754986a01241fb9e186b39c015432a4d3. The commits after it, up to
`head`, change only files under `reviews/`. Paths without a folder are in
`packages/studio-rules/src/elements/studio-rules-screen/`. P, R, Q and U are the modals of data-model.md: a waiting rule, an
approved rule, a question, the question about public projects. "Tried" means: in Chromium, on this code, unless it says logic.

## Findings

Three blocking findings and eight notes. **None of them can lead to a wrong yes**: in each of these states the screen offers no
yes that it should not offer. The three blocking ones are false or stuck words. They have one cause: what Studio says about an
approved rule looks at the details and the lists, but not at the last result.

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-012 | blocking | contract-fidelity | architecture | packages/studio-rules/src/logic/tocome.ts:34 | Andy's claim: The short message after an approval still contradicts the question that was on the screen just before, when that question ended with a refusal or a loss. tocome.ts looks at details, lists and a stored yes, but not at any other result. Sequence: approve a rule; stored; the question opens; "Give it to public projects"; the host answers `rule-ended`; the question says "This rule was stopped or replaced"; close it. Now the message appears: "Approved. Public projects do not get it yet. It can be given to them in the tab "Approved"." With `answered` the question says "Approved by Eve", and the message is the same. With `lost` Studio does not know if the yes arrived, and the message says that they do not get it. (Tried, the same. A wrong yes: no. All ends are in "Every end of U" below; two groups are not in Andy's list: `newer-version`, and a question that is closed before its result comes.) | Andy's remedy: Let tocome.ts read what stands or is on its way for this version, and note it in Message.known while the question is open, because closing it drops or ends some of these results; newer details end it. Decide in data-model.md what the message says after rows 1, 4, 5, 6 and 7 of U. Start with failing tests: the table of ends in to-come.test.mjs gets these rows, for one project and for all, and a stop beside the approval. (A smaller way that settles the same is in "A simpler design"; "while the question is open" alone leaves the second group.) |
| ARCH-013 | blocking | contract-fidelity | architecture | packages/studio-rules/src/logic/offers.ts:68 | Andy's claim: An approved rule can stay at "The details are being read" although reading them failed. Sequence: "Give it to public projects"; stored; the modal closes; open the rule from its tile; the host supplies `reading` 10 and then `unread` 10. The modal stays in row 9, without "Read it again", until the person closes it and opens it again. (Tried, the same. Closing and opening again asks the host once more, but the modal shows row 9 again for as long as the view has this `unread`. A wrong yes: no.) | Andy's remedy: Give `unread` with a greater number than the result row 10; row 9 stays for everything older. In a disposable copy this one condition gave row 10 with "Read it again", and of 370 tests only the random comparison with the model failed, on exactly this row. Correct the table in data-model.md and the model first, with a failing test. For the second case, say in intents.md that a read for an opened item begins after the last result of that item. |
| R3-01 | blocking | contract-fidelity | a11y | rule-parts.ts:35, :45; mosaic-parts.ts:42 | After the yes for public projects was stored, the tile and R still deny it. This is the normal way, without any failure. Tried, for one project and for all: "Give it to public projects", stored. Above the tabs: "Public projects get it from now on." Below it, the tile of the same rule: "No project gets it yet" ("Private projects only" for all projects). Open it: "The project is public, so it does not get this rule yet." and "Public projects: Do not get it yet". This stays until the host supplies the list and the details again; no host duty says when, and with ARCH-013 it stays in the modal. The person would believe that the yes did not count. US4-1 and US4-2 want the tile and the modal to say whether public projects get it. After a lost yes for public projects R says the same beside "Studio does not know if your answer arrived"; U says nothing about it in this row. A wrong yes: no, R offers nothing in rows 1, 4 and 9. | While an answer about this rule is on its way or its result still decides, the tile has no tag about who does not get it yet, and R leaves out both sentences with "yet". Say it in data-model.md, "What the newest data allow", for rows 1, 4, 5 and 9 of R and for the tags. Failing tests first: after `stored`, `lost`, on its way, and `rule-ended` after closing, for one project and for all. Better, but not enough alone: a host duty to supply the list with the result. |
| R3-02 | note | contract-fidelity | a11y | answer-parts.ts:154 | A second reading that fails in rows 4 and 5 is not said. Tried in P and R after a loss, and in P after `newer-version`: "Read it again"; "The rule is being read again"; the host says `unread`; this line goes and the button is back, without a word that it failed. data-model.md says only that "the action comes back", so the code does what the design says; US1-15 wants it said. Nothing false is said. | Decide it together with ARCH-013: "The details could not be read" beside the sentence of the result. |
| R3-03 | note | contract-fidelity | a11y | mosaic-parts.ts:105 | "Public projects get it from now on." is too much for a rule for one project: only this one gets it. It also stays if the project is private in the same update or is not in the list any more (tried); U says then that Studio does not know this project. | "Approved for public projects.", which is there already, is true in every case. |
| R3-04 | note | contract-fidelity | a11y | packages/studio-rules/src/logic/tocome.ts:43 | "You can answer again." can be missing though the person can. Tried: approve, close the question while its yes is on its way, `no-proof` or `something-else`. If the view still has the details of the waiting rule from before the approval, they win over the list, and their state `waiting` counts as "not in force". | With ARCH-014: only details of the same kind, or details that are newer than the approval. |
| R3-05 | note | test-quality | a11y | packages/studio-rules/src/logic/tocome.ts:46 | One of 14 changes to the fixed code was not caught: forgetting the version that was known when the host takes the list and the details away ("What was read once stays known"). | With ARCH-014, a test for a message after `no-proof`. |
| R3-06 | note | docs-hygiene | docs-hygiene | specs/030-kiblet-rules-screens/contracts/intents.md:46 | R2-05 (b) was decided with "the host says `reading` at once (host duty 1)". Duty 1 does not say it, and no other duty does; only the README of the package has it. #189 works from the contract. | Add it to duty 1. ARCH-013 changes the same list. |
| ARCH-014 | note | contract-fidelity | architecture | packages/studio-rules/src/logic/tocome.ts:44 | Andy's note: what a message knows can be older than what the list says. (a) Once details were read, they win over the list for as long as the message stands. (b) If a list cannot be read any more, the version of the stored result wins over what the list said last. (Tried (a): the message says that they do not get it yet, and the tile below it does not.) | With ARCH-012: say such a sentence only if the details and the list both allow it, and put what is known before the stored version. |
| ARCH-015 | note | docs-hygiene | architecture | specs/030-kiblet-rules-screens/tasks.md:197 | Andy's note: phase 5 has to change tocome.ts, but no task names it. A message about a save that still needs a yes for public projects would say "Approved. Your agents get it from now on." | Add the module to T057, T058 and plan.md, and the message after a save to the red tests of phase 5. |
| R3-07 | note | contract-fidelity | a11y | packages/studio-rules/src/logic/offers.ts:116 | If a host answers the yes for public projects with `reach` or `replaced-not-in-force`, U says "So you cannot approve it like this" beside the button "Give it to public projects". The table in data-model.md allows it, and Kiblet has no reason to send these here. | Say in intents.md that these refusals belong to an approval, or treat them as `something-else` in U. |

**Why these three are blocking.** A person reads a sentence that Studio itself knows to be false or not known (ARCH-012, R3-01),
or waits for something that has already failed (ARCH-013), against US3-7, US4-1, US4-2 and US1-15. ARCH-012 needs a rare
refusal; R3-01 does not. The notes are missing or loose words, a missing test and documents; none of them must be done before
the phase is accepted.

## Every end of U, and the message after it (ARCH-012)

Tried: 47 ends, each for one project and for all, after an approval that was stored and after a loss that was stored (188
runs). The four agree, except where the table says so. "Yet" is "Approved. No project gets it yet, because the project is
public. It can be given to it in the tab "Approved"." or the same for public projects; after a loss it begins with "Approved by
Eve".

| Row | How U ended | U says | The message | True? |
|---|---|---|---|---|
| 1 | The yes is on its way, or needs the password | that | Yet | Not known. "Can be given" is wrong: R offers nothing while it is out |
| 2 | Signed out, with or without an answer | nothing was stored | Yet | yes |
| 3 | Offline | Kiblet does not answer | Yet | yes, as far as Studio knows |
| 4 | Lost; also read again and `unread` | Studio does not know if it arrived | Yet | **no: not known** |
| 4 | Lost, then details without this yes | the question again (row 15) | Yet | yes |
| 4 | Lost, then details with it | U closes | "Approved." and "Public projects get it from now on." | yes |
| 4, 8 | Lost, then gone | it does not count any more; Studio cannot tell | "Approved." | yes |
| 5 | `newer-version`: a rule, there or not; a waiting one | there is a newer version; the modal is now that one | Yet, about the old one | **no**, if the newer one counts. **Not in Andy's evidence** |
| 6 | `rule-ended` | stopped or replaced | Yet | **no** |
| 7 | `answered`, with a yes or a no | already answered, by Eve | Yet | **no** after a yes; after a no it cannot be given |
| 8 | Gone; a newer one in the list | that | "Approved." | yes |
| 9, 10 | Details being read, or could not be read | that | Yet | yes, as far as Studio knows |
| 10a | Given by Eve; applies to none; private | that | "Approved. Your agents get it from now on."; after a loss only who | yes |
| 11 | Text or reason changed | that | Yet | yes |
| 11, 12 | Not in force, confirmed or not | the state | "Approved." | yes |
| 11, 11a | Project not in the list; one project | that | "Approved." | yes |
| 11, 15 | A flag of another project changed; all projects | the question | Yet | yes |
| 13 | does not apply to U | | | |
| 14 | Preview being read, `unread`, missing | that | Yet | yes |
| 15 | Nothing pressed; `no-proof`, `wait`, `something-else`, `separate-yes`, `reach`, `replaced-not-in-force` | nothing counted | Yet | yes (R3-07 is about U itself) |
| | Stored | U closes | "Approved. Your agents get it from now on." and "Public projects get it from now on." | yes; the second one is R3-03 |

**U is closed while its yes is on its way, and the result comes later.** Two messages about one rule stand together. Tried:

| Result | The second message | Beside it | True? |
|---|---|---|---|
| Stored | Public projects get it from now on | Approved. Your agents get it from now on | yes |
| Lost | Studio does not know if your answer arrived | Yet | **no** |
| `rule-ended` | This rule was stopped or replaced | Yet | **no** |
| `answered` | Already answered. Approved by Eve | Yet | **no** |
| `newer-version` | There is a newer version | Yet | **no**, if it counts |
| Needs the password | Studio asks for your password | Yet | as row 1 |
| `no-proof`, `something-else` | Your answer did not count, or was not stored | Yet | yes; R3-04 |

**The other messages.**

| Message | True? |
|---|---|
| "Approved. Your agents get it from now on.", for a rule that needs no yes for public projects | **No** in one case (tried): the approval is on its way, R is opened from the list and stopped, both results come together with `rule-ended`. R says "stopped or replaced", the message says that agents get it |
| "Yet", and in the same update a stop that was stored | **No** until the list is read: it stands beside "Stopped. No project gets it any more." After it: "Approved." |
| "Yet", after a loss that was settled when no modal was open | yes; with a private or unknown project only who and when. ARCH-014 (a) is the one exception |
| "Rejected."; "Stopped. No project gets it any more." | yes: they say what was stored |
| `no-proof`, `signed-out`, `not-stored`, `wait`, `something-else`, `reach`, `separate-yes`, `replaced-not-in-force`, `answered`, `newer-version`, `rule-ended`, lost, password | yes: what happened stays true. What the person can do goes when the rule is gone or answered (the tests of R2-06; seven of these messages tried). R3-04: it can be missing |

## Every state of the details and the preview (ARCH-013)

Logic, with the actions that are offered; what is marked was tried in Chromium too.

| Modal | What is there | Row and words | Says a failure, and offers to read again? |
|---|---|---|---|
| P, R | details missing or being read | 9, being read | nothing failed |
| P, R | details `unread`, no result before | 10, could not be read | yes |
| P, R | `gone` | 8 | nothing failed |
| P, R | `rule-ended`, closed, opened, `unread` with a greater number | 10 | yes |
| P, R | the same with a lower number: a read that began before the result | 9 | **no**: Andy's second case. It is for the host duty |
| **R** | **yes for public projects stored, opened, `unread` with a greater number** (Chromium) | **9** | **no: ARCH-013** |
| R | the same, content with a lower number than the result | 9 | **no**: the same host duty |
| R | the same, content with a greater number | 11, then 15 | ends it |
| P, R | an answer or a stop was stored, the tile is still there, `unread` | 8 | not needed: it does not wait or count any more |
| P, R, U | lost, "Read it again", `unread` (Chromium) | 4 | offers it, does not say it: R3-02 |
| P, R, U | `newer-version`, "Read it again", `unread` (P in Chromium) | 5 | the same |
| U | after an approval, no details | 14 or 15 | not needed |
| U | details being read, `unread` (Chromium) | 9, 10 | yes |
| P, U | preview missing, `unread` (Chromium for U) | 14 | yes |
| P, U | preview being read; after the press; then `unread` | 14, without the button; then with it | yes |
| Q | no such modal before phase 5; `open()` refuses a question | | it will use the same rows. A stored answer gives row 8 there, not 9, so ARCH-013 does not come back with it |

The preview has no gap of this kind: no result is compared with its number.

## A simpler design

Yes, there is one, and I tried it in a disposable clone: 12 lines added in five files.

1. **After U the message says only "Approved.", or who approved it and when.** U has just asked about public projects, so the
   message need not say it again. The spec does not want it: FR-037 says *ask, or name it in the message if the modal was
   closed*, and US3-7 is only about a modal that was closed. This settles every row of the first two tables above, also the
   ends that nobody has thought of, because the message claims nothing that a later result can change. All 188 runs then had
   only true messages, apart from R3-03 and R3-04.
2. **While an answer about an approved rule is out or its result still decides, the tile and R do not say who does not get it
   yet.** This settles R3-01.
3. **`unread` with a greater number ends row 9.** This settles ARCH-013.

What it breaks: the four tests of the message after U and the one about a lost approval in the package, which want the sentence
in the case "still open", and the random comparison with the model (ARCH-013, as Andy says). Each is a new expectation. In the
test files that I ran for it (all logic tests and nine of the browser files) nothing else fails.

What it costs: a person who chooses "Private projects only" or "Not now" is not told again in the message that the rule can be
given later. The tag on the tile and the button in R still say it. This changes data-model.md, "Messages", not spec.md.

What is left after it: the message of a modal that was closed, where US3-7 wants the sentence. It can be false only for
ARCH-014 and if two results about one rule come in one update. Words about the yes and not about the present would end that too,
for example: "Approved, but not for public projects. That is a yes of its own, in the tab "Approved"." This one changes a
sentence that the operator has seen, so the operator should decide it. A part of `tocome.ts` could then go.

The way of Andy's remedy works too, but adds a third source beside details and lists, and each new kind of result has to be
added to it. This class of mistake came back in rounds 1, 2 and 3 for that reason.

## Contract fidelity

- **A yes for something that was not seen: not found.** 12,000 random sequences of my own, with numbers that come late, previews
  that go away, changed flags and seven kinds of results: 3,055 yeses. Five were reported by my own check, and I followed each.
  In three the host took back a newer number for an older one, and the yes named what was on the screen. In two the data went
  back to what the person had agreed to, which data-model.md says is no change. No second yes while one was out, none without
  details or a needed preview, none for a project that is not public.
- **What may still be promised.** Rows 6, 7, 8, 10a, 11a and 12 are right in P, R and U. What is missing are the rows in which a
  result stands: 1, 4, 5 and 9 of R, the tags, and the messages.
- **The fix note is right** in what it says it did. Its claim that `tocome.ts` "now decides this for every modal, message and
  tile" holds for details and lists only.
- **Lenses.** No I/O, dependency, secret or machine path was added. The diff changes only the package and the feature's folder.
  All tasks of the phase are ticked and all 41 commits are signed off. Pictures of the message, the tile and R at 1280 pixels in
  light and at 390 in dark: nothing is cut off; they show R3-01.

## Test quality

- **Red first.** `red-fix-2.log`: 39 failed tests, each with a failed assertion about the missing behaviour; no import or
  syntax error. No test file changed after the red commit fdd31a3.
- **No test became weaker.** The changed expectations are those of the fix note, and each is stricter or follows data-model.md.
  The model lost one case, a lost yes that is stored in a version that is not in force; that is the correction of ARCH-008.
- **Changes to the code.** 14 in a disposable clone, run with the four session files, `to-come` and `says-public`: 13 were
  caught. The other is R3-05.
- **What the tests do not see.** The table of ends in `to-come.test.mjs` has rows 8, 10a, 11a, 12 and "still open", not the
  results. The tile and R are never looked at between the result and the next list. The model has row 9 for ARCH-013.
- No test is skipped, focused or marked as to do.

## Checks run

In clean clones of ccfbfe903c9d3a1d36f4a07f46579e36a7f7e448 (the code of 78d8a21), Node 22.24.0 (CI pins 22.22.2), 4 cores,
Chromium 159.0.8154.112.

| Command | Result |
|---|---|
| `pnpm --filter @ocelle/studio-rules check` | pass, 149 s: types, 559 logic and 574 browser tests, 0 skipped |
| `pnpm lint`, `lint:styles`, `lint:no-io`, `lint:data-driven` | pass |
| `pnpm manifest:check`, `pnpm vendor:check` | pass |
| `pnpm hygiene`, `pnpm test:terminology` | pass; both ran before this file was written |
| `pnpm test:no-io`, `pnpm test:data-driven` | pass |
| `pnpm test:scripts` | pass, 1656 tests, 0 skipped |
| `architecture-check.sh phase-status 4` | exit 2: two blocking findings, none for the operator |
| `tdd-check.sh 4` | `pass`, 705 s, run again by me on this head: red commits 1, 1 and 1, base counted as 1 (2 by itself, because the support files of phase 4 are missing there), scaffold 1, head 0. The committed `tdd-check.json` is for 003d051, the same code |
| `pnpm test:story-flow` | not run: no tooling changed |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run: no Rust or Cargo file changed |
| `gate-proof` legs, `contract`, the dormant script tests | not run: none of their files changed |
| Shared typecheck, Storybook, shared unit tests, visual comparison | not run: dormant |
| WebKit or another engine, a real screen reader | not run: only Chromium is available |

## Earlier findings

| Finding | Now | Evidence |
|---|---|---|
| ARCH-007 | resolved | The read under way ends under its own number, with content and `unread`; taking the condition out fails 4 tests |
| R2-01 | resolved as named, the class is not | Rows 8, 10a, 11a and 12 tried for one project and for all, after `stored` and after a loss: all true. The rows with a result are ARCH-012 |
| R2-02 | resolved | `true`, `false` and `null`, with and without a preview; leaving the flag out is caught |
| R2-03 | resolved as named | The tests of `to-come` for rows 6, 7, 8, 11 and 12 of P, R and U, read and run; the rows of U and row 6 of R tried. Rows 1, 4 and 9 of R are R3-01 |
| R2-04 (note) | resolved | Taking row 6 out of the list fails 7 tests |
| R2-05 (note) | (a) resolved, (b) decided | (a) tried in logic: after the details came, the preview counts as being read; leaving it out fails 2 tests. (b) R3-06 |
| R2-06 (note) | resolved | Tests for 16 messages; leaving the answer out is caught. R3-04 is the other way round |
| R2-07 (note) | decided | Host duty 10 |
| R2-08 (note) | resolved | The sentence speaks of the other public projects; caught |
| ARCH-008 (note) | resolved | Weakening it fails 2 tests |
| ARCH-009, ARCH-010, ARCH-011 (notes) | resolved | 119 stories; plan D10 with six files side by side; plan D12 and the comment |
