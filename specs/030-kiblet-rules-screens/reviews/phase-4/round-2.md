---
phase: 4
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: b517e365c93232743d1d8e522bb38eca1c073f94
head: 7dca29ec340e728f096ec765b7eaab9d92c659d0
tdd_check: pass
lenses: [security, lit, a11y, visual, docs-hygiene]
architecture_receipt: architecture-2.json
architecture_digest: sha256:4f1b7063ac312c9b56c94f0fafff04abb0a69992e4cfd29810e41926521b8303
---

# Phase 4 review, round 2

The code and the tests under review are those of 49013231baa43c9b6fca8d1671b65bd08d99de25. The commits after it, up to
`head`, change only files under `reviews/`. Paths without a folder are in
`packages/studio-rules/src/elements/studio-rules-screen/`. P, R and U are the modals of data-model.md: a waiting rule, an
approved rule, the question about public projects. "Tried" means: in Chromium, on this code.

## Findings

Four blocking findings and nine notes. All eleven blocking findings of round 1 are settled. The new ones are wrong words, and a
question that stays closed; none leads to a yes for something that was not shown.

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-007 | blocking | contract-fidelity | architecture | packages/studio-rules/src/logic/session.ts:156 | Andy's claim: The question about public projects can stay at "is being read" although what they get is there. If the preview was already being read when the person presses "Give it to public projects", its content is ignored, because it has the number of that same read. There is no yes and no "Read it again" until the person closes the question and asks again. This came with the fixes of round 1. (Tried too, with the same result.) | Andy's remedy: Let a read that is already under way end under its own number: do not wait for a greater one when the preview is "reading" at the press. Say it in data-model.md, row 14, first ("content under the number of a read that was under way ends it"), teach the model the same, and start with a failing test for the first press and for closing and asking again. |
| R2-01 | blocking | contract-fidelity | a11y | mosaic-parts.ts:100, :115; packages/studio-rules/src/logic/results.ts:45 | The short message after an approval contradicts the question that was on the screen just before. It is made when the approval is stored, waits until U closes, and does not know what U learned. Tried, each after an approval, then closing U: (a) U says "The project gets it already. The project is private"; the message says "No project gets it yet, because the project is public. It can be given to it in the tab "Approved"." (b) U says "Public projects get this rule already. Approved for them by Eve", for one project and for all; the message says that they do not get it yet. (c) U says "No public project needs this yes"; the same. (d) U says "This rule does not count any more"; the message still sends the person to the tab "Approved". US3-7 wants this sentence only "if public projects still need a yes". The message after a loss that was stored is made by the same code (`doneSays`), so it has the mistake too. ARCH-008 is one more case of it: a message that does not look at the newest state. | The sentence about public projects may be in the message only if it is still true when the message appears. Decide in data-model.md, "Messages", what it says for each end of U: rows 8, 10a (a), 10a (b), 11a and 12. Then failing tests that close U in each of these, for one project and for all, after `stored` and after a loss that was stored. ARCH-008 together with it. |
| R2-02 | blocking | contract-fidelity | a11y | answer-parts.ts:135 | Row 7 of P does not look at the own flag. Tried with a rule for `docs-site` that `view.projects` calls private: the modal says "docs-site, a private project", and beside it "No project gets it yet, because the project is public. It can be given to it in the tab "Approved"." The same if the project is not in the list any more; then nobody knows if it is public. Everywhere else in P the flag counts ("The public statement"), and U says "The project is private" for the same data. | Use the own flag in row 7: with `false` or `null` nothing about public projects or the tab. Say so in data-model.md, "Row 7". A failing test for both values, and one with `true`. |
| R2-03 | blocking | contract-fidelity | a11y | rule-parts.ts:25, :35, :49; proposal-parts.ts:197; public-parts.ts:65, :72 | The mistake of R1-05 (b) is left in other rows: sentences about what comes, where nothing can come. Tried: **R, row 8**: "This rule does not count any more", or "A newer version of this rule counts now", stands above "The project is public, so it does not get this rule yet.", "Public projects: Do not get it yet" and "A new version waits for you" (stopping takes that one away too). **R, rows 6 and 12** (stopped or replaced; state `ended`): the first two again. **P, row 6**: "This rule was stopped or replaced", and below it "After your yes", "Your yes ends these rules" and "Studio asks you about them next". **U, rows 6 and 12**: "What public projects get. These projects get this: docs-site" for a rule that was stopped or has the state `ended`; the comment in public-parts.ts says that this is shown only while a yes can still come. **U, row 11, for all projects**: the new state is `ended`, and the first line, which has the focus, says "Your private projects follow it already." The fix note asks if the sentence for a rule that is gone may stay: no. "Yet" promises something that cannot come. US4-2 wants it for a rule that is open and counts. | In data-model.md, extend "In rows 7 and 8 no yes can come any more" to row 6 of P and U and to rows 6, 8 and 12 of R, and hide the preview in row 12 of U. In R leave out both sentences with "yet" and the version that waits. In row 11 of U use the line for rows 1 to 8 if the version shown is not in force. Failing tests that compare the words, for one project and for all; also the missing test of R2-04. |
| R2-04 | note | test-quality | a11y | public-parts.ts:65 | A test of its own is needed for "rows 7 and 8 do not show what public projects would get". I took both rows out of `isOver`: the test files `says-public`, `says`, `rule`, `answers` and `every-story` all pass. The behaviour is in data-model.md, so it needs a test. | With R2-03, which changes the same line: rows 6, 7, 8 and 12, with a preview that is there. |
| R2-05 | note | contract-fidelity | a11y | packages/studio-rules/src/logic/session.ts:62, :110 | Related to R1-03: an old failure is said to be the present one. (a) Tried: in row 10 of a rule for a public project press "Read it again", which also asks for the preview (contracts/intents.md). The details come; the preview is still the old `unread`: "could not be read, so you cannot approve this rule yet", with a second "Read it again". data-model.md, row 14, says that after "Read it again" it counts as being read. (b) Opening a tile whose details are still `unread` from before says "The details could not be read" and offers "Read it again", though opening has just asked for them; so does closing and opening again after "Read it again". A host that says `reading` at once ends both. | (a) Wait for the preview too. (b) Decide it in data-model.md. Both together with ARCH-007, as they change the same function; a read under way must end under its own number there too. |
| R2-06 | note | contract-fidelity | a11y | answer-parts.ts:62 | A message above the tabs says what the person can do even when that is over. Tried: `no-proof`, `something-else`, `reach` and `separate-yes` after closing, then the rule is gone: "You can answer again.", "You can reject it.", "You can approve it without the public project." stay. Opening it shows row 8, so nobody can act on it. | Say in the message only what happened, or leave the second part out when the newest details are `gone` or answered. |
| R2-07 | note | contract-fidelity | a11y | rule-parts.ts:35 | R never looks at `view.projects`. If the project is private there but public in the details, R says "The project is public, so it does not get this rule yet." and offers "Give it to public projects"; one press later U says "The project is private". No yes is possible. | Decide in data-model.md if the flag counts in R, or if the host must supply the details again when it changes. |
| R2-08 | note | contract-fidelity | a11y | public-parts.ts:43 | "Public projects stay without the rule they lost." in row 10a (b) can be wrong. Tried: the only rule that was lost was for `docs-site` itself, and `docs-site` became private and has the new one. | Leave it out if nothing else was lost, or keep what was lost with `takenAway`. |
| ARCH-008 | note | contract-fidelity | architecture | packages/studio-rules/src/logic/results.ts | Andy's note: after a lost yes for public projects the message can say "Public projects get it from now on." about a version that is not in force. | With R2-01. |
| ARCH-009 | note | docs-hygiene | architecture | specs/030-kiblet-rules-screens/contracts/story-catalogue.md:13 | Andy's note: phase 5 ends with 119 stories, not 117; the numbers in the catalogue, plan.md and T056 are older. | Before the red tests of phase 5. |
| ARCH-010 | note | docs-hygiene | architecture | specs/030-kiblet-rules-screens/plan.md:251 | Andy's note: the time of `check` leaves no room for phase 5, and more test files side by side is not a cut that plan D10 names. My run took 149 s on 4 cores; the goal is 150 s in CI. | Decide it in D10 before the red tests of phase 5. |
| ARCH-011 | note | docs-hygiene | architecture | content-parts.ts:22 | Andy's note: the negative margin of the first line is not recorded as a gap of the library, and the comment says that the line stays in place, but it moves by one pixel. | T068, and the comment. |

## Contract fidelity

- **A yes for something that was not seen: not found.** Besides the random sequences of the package I ran 6,000 of my own, which
  keep by themselves what the person saw first or confirmed: old numbers that come late, the same data again, previews that go
  away, changed flags, reads that fail, and results in any order. 3,457 yeses were sent; each was for the details, the preview and
  the flags that had been seen or confirmed. A first run with other data also had no second yes while one was out, no yes with
  a newer read not shown, and none to a project that is not public. What is asked for again only holds data back. The
  price of that is ARCH-007.
- **The question that is over (ARCH-001).** Rows 10a, 11a and 12 offer nothing and send nothing, also with first details. Taking
  out the flag or row 11a makes five logic tests fail each.
- **Rows 7 and 8 with only the version.** This is right for P: every sentence that is left is true there. The same rule was not
  carried to row 6 and to R (R2-03).
- **Focus and announcements.** Tried in U: "applies to none", approval by somebody else, gone with an old list, gone with a new list,
  a newer version. Each is announced, once. In P a no and then a yes in row 7 are both announced. "Read it again" is announced
  each time. After a loss that was stored the first line of U has the focus.
- **The operator's three wishes.** Seen in the pictures of this code (first line and "Stop this rule?" in dark and at 390 pixels,
  the question and "This rule has changed" in light), and measured by `frame.test.mjs` at 1280, 390 and 200 %. The frame has
  room on each side and nothing is cut off; the version that waits has its own box with the sentence; the new words are there.
  All three are done.
- **Lenses.** No I/O, dependency, secret or machine path was added. The diff changes only the package and the feature's folder.
  All tasks of the phase are ticked and every commit is signed off.

## Test quality

- **R1-01.** I put the six final files on the base commit and ran them. Each fails with failed assertions, not only with errors:
  `announce` 6, `answers` 9, `covered` 10, `focus` 4, `rule` 1, `publicreach` 2. `rule` has only one, because nearly all of its
  tests need the tab "Approved", which base does not fill; on the scaffold it fails too.
- **No test became weaker.** The six files were compared line by line with 5c050662. Outcomes and data are now made inside the tests;
  no case or number is gone. Changed expectations follow data-model.md and are at least as strict: the whole new
  sentence for the waiting version, the preview that is "not here yet" and not "could not be read", and what a version for one
  project says. In `rule` the changed project with a hidden name is now one that is not in the list, because a private one
  ends the question.
- **The model and its runner.** They gained rows 10a and 11a, answered and approved contents, rules for all projects and the loss that was
  stored, with more sequences and a count for each new row. Nothing was taken out. The model has no words, and it shares
  the gap of ARCH-007.
- **Changes to the code.** 13 in a disposable clone, each with the test files that belong to it: 12 were caught, among them all four of
  R1-15. The one that was not is R2-04.
- The red log of the fix round has 135 failed assertions; the new files `says`, `says-public` and `frame` fail there for missing
  behaviour. No test is skipped or focused.
- **What the tests do not see.** They compare the words of an open modal, but never the message that follows U with what U said
  (R2-01), and not rows 6 and 12 with content that speaks of a yes (R2-03).

## Checks run

In a clean clone of 7dca29ec340e728f096ec765b7eaab9d92c659d0 (the code of 49013231), Node 22.24.0 (CI pins 22.22.2), 4 cores,
Chromium 159.0.8154.112.

| Command | Result |
|---|---|
| `pnpm --filter @ocelle/studio-rules check` | pass, 149 s: types, 554 logic and 546 browser tests, none skipped |
| `pnpm lint`, `lint:styles`, `lint:no-io`, `lint:data-driven` | pass |
| `pnpm manifest:check`, `pnpm vendor:check` | pass |
| `pnpm hygiene`, `pnpm test:terminology` | pass; both ran before this file was written |
| `pnpm test:no-io`, `pnpm test:data-driven` | pass |
| `pnpm test:scripts` | pass, 1656 tests |
| `architecture-check.sh phase-status 4` | exit 2: one blocking finding, none for the operator |
| `tdd-check.sh 4` | `pass`, 607 s, run again by me on this head: red commits 1 and 1, base counted as 1 (2 by itself, because the support files of phase 4 are missing there), scaffold 1, head 0. The committed `tdd-check.json` is for cf50e62, the same code |
| `pnpm test:story-flow` | not run: no tooling changed |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run: no Rust or Cargo file changed |
| `gate-proof` legs, `contract`, the dormant script tests and the mission-shell suites | not run: none of their files changed |
| Pixel comparison | not run: plan D11. Pictures were looked at instead |
| WebKit or another engine, a real screen reader | not run: only Chromium is available |

## Earlier findings

| Finding | Now | Evidence |
|---|---|---|
| ARCH-001 | resolved | `publicRow()` in offers.ts; the three sequences and my own offered and sent no yes |
| R1-01 | resolved | The six files run on base and each has failed assertions; no expectation is weaker (above) |
| R1-02 | resolved | Row 7 names Eve after each of eight results, and their sentence is gone; letting the result stay fails eleven tests. The flag in row 7 is R2-02 |
| R1-03 | resolved | One press, one event, "is being read"; a missing preview is "not here yet". Its new fault is ARCH-007, and R2-05 is related |
| R1-04 | resolved | Seven cases for what public projects get instead, and `takenAway` for one and for all |
| R1-05 | resolved as named | (a) the private or unknown project ends the question; (b) and (c) the first line only names the rule. Other rows are R2-03 |
| R1-06 | resolved | Row 8 has no sentence of the result; "You can answer again" is only where it is offered; `no-proof` is true with new data |
| R1-07 | resolved | Three cases tried: a newer version, a stopped rule, a list from before |
| R1-08, R1-09, R1-10 | resolved | Pictures and `frame.test.mjs`; see "The operator's three wishes" |
| R1-11 to R1-14 (notes) | resolved | Tests in `says` and `says-public`; tried R1-13 |
| R1-15 (note) | resolved | Each of the four changes is caught now |
| R1-16, ARCH-002 to ARCH-006 (notes) | resolved | data-model.md, tasks.md, plan.md; `isGivenBy()` compares the version, and comparing less is caught |
