---
phase: 4
round: 4
reviewer: reviewer-renata
verdict: changes_requested
base: b517e365c93232743d1d8e522bb38eca1c073f94
head: d4dae8ec4958e8e8a481f53ab1bfcd3248fd182b
tdd_check: pass
lenses: [security, lit, a11y, visual, docs-hygiene]
architecture_receipt: architecture-4.json
architecture_digest: sha256:3a20ea3dbaca7bd364382639657d91ea611f76bebf878963f9cec849bb87eccf
---

# Phase 4 review, round 4

The code and the tests under review are those of 06ff9b4a0e6af923b95b93e84fb0d3bd61194f80. The commits after it, up to
`head`, change only files under `reviews/`. Paths without a folder are in
`packages/studio-rules/src/elements/studio-rules-screen/`. P, R, Q and U are the modals of data-model.md: a waiting rule, an
approved rule, a question, the question about public projects. "Tried" means: in Chromium, on this code, unless it says logic.

## Findings

Three blocking findings and six notes. **None of them can lead to a wrong yes.** The three blocking findings are one hole: what
Studio has read about the yes for public projects is forgotten as soon as the details are read again. One change closes all
three; I tried it ("One fix"). The three blocking findings of round 3 are resolved.

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-016 | blocking | contract-fidelity | architecture | packages/studio-rules/src/logic/results.ts:107 | Andy's claim: After a yes for public projects that was lost and then turned out to be stored, the tile can say again that nobody gets the rule yet. Sequence: "Give it to public projects"; the host answers `lost`; "Read it again"; the details show the approval for public projects; the modal closes, and the message says "Approved for public projects."; open the rule again; the host supplies `reading` under a new number, then `unread` (or the person closes the modal while it is being read); close. The message still says "Approved for public projects.", and the tile below it says "No project gets it yet" (for all projects: "Private projects only"). It stays so until the list or the details are read. (Tried, the same. R says it too when it is opened once more: "The project is public, so it does not get this rule yet." The same if the modal was closed when the loss was settled. A wrong yes: no, rows 9 and 10 of R offer none.) | Andy's remedy: Note the yes in `gave`, with the number of the details, when details show it: at least where settle() ends a loss, also with no modal open; best for all details with that approval, which covers the yes of somebody else too. In a disposable clone both ways end the contradiction; the wider one leaves none in 8,000 random sequences. Only the random comparison with the model fails, so correct the model first, with a failing test: lost, settled by details, then reading, unread, and the details taken away, for the tile and the modal, for one project and for all, with the modal open and closed. Let host duty 11 also ask for the list after such a loss. |
| R4-01 | blocking | contract-fidelity | a11y | packages/studio-rules/src/logic/tocome.ts:55 | The same without a loss, for the yes of somebody else. Tried, for one project and for all, while the list is still old: open an approved rule; its details show "Get it too, approved by Eve"; close; open it again. As soon as the host says `reading`, which duty 1 wants at once, R says "The project is public, so it does not get this rule yet." and "Do not get it yet", and the tile "No project gets it yet". If this read fails, or the modal is closed before it ends, this stays. The same after the refusal `answered`, once newer details have ended it, and in row 7 of P ("No project gets it yet ... It can be given to it"). No failure is needed for the false words, only an old list. The person would believe that a public project does not have a text that it has. data-model.md says that the details of somebody else's yes count, but not for how long; US4-1 and US4-2 want what is so. A wrong yes: no. | The wider way of Andy's remedy. Say it in data-model.md, "After an answer about an approved rule": what details with content have shown stays known until newer details with content say otherwise. Failing tests first: Eve's yes in the details of R; after `answered`; row 7 of P; each then `reading`, `unread` and taken away, for one project and for all. |
| R4-02 | blocking | contract-fidelity | a11y | public-parts.ts:70 | U takes back what it said a moment before, and the remedy of ARCH-016 does not reach it, because U does not ask `saysYet()`. Tried, after an approval and from an approved rule: the details show Eve's yes, U says "Public projects get this rule already" (row 10a); the details are read again; the open modal now has the title "Give this rule to the public project?" and says "No project gets the rule yet.", in row 9 and, if the read fails, in row 10. For all projects only the title is wrong. It is the same if the project became private: U says "The project gets it already", then "No project gets the rule yet"; host duty 10 asks for exactly this read. And after a state that is not in force. data-model.md says of these lines: "They say only what the screen knows in that row." A wrong yes: no, rows 9 and 10 offer none. | In rows 9 and 10 the line and the title of rows 1 to 8, if details have shown that the question is over, or if the own flag is `false` or `null`. Say it in the table "The first line and the title of U". Failing tests first: row 10a (a), 10a (b) and 12, then `reading` and `unread`, for one project and for all. |
| ARCH-017 | note | contract-fidelity | architecture | packages/studio-rules/src/logic/tocome.ts:50 | Andy's note: the tile says "yet" for a rule that the newest details show as gone or as not in force, while the list is still old. (Tried, and it is wider than his evidence. (a) After the person's own stop was stored, and the details then show another state: "Stopped. No project gets it any more." and below it, for a rule for all projects, "Private projects only". This is false; his reason that no project gets the rule holds for a rule for one project only. (b) Gone or ended, then `reading` or `unread`: R says "Do not get it yet" too. (c) Row 7 of P says that it can still be given to them. (d) The same for a version that applies to no public project any more. If the details of a stopped rule are `gone`, as duty 5 has it, a stored stop is right in every state.) | Andy's remedy: with ARCH-016, no "yet" if the newest details are `gone` or show a state that is not in force; say it in data-model.md for the tile. The change below does it, (a) to (d). |
| ARCH-018 | note | contract-fidelity | architecture | packages/studio-rules/src/logic/tocome.ts:74 | Andy's note: "Approved. Your agents get it from now on." is not cut if the first list after the approval already has another version of the rule in its place. (Tried in logic, the same; `gone` in the details cuts it.) | If it is wanted: also cut when the list has a version of the same rule with a greater `number`. Otherwise nothing. |
| R4-03 | note | contract-fidelity | a11y | public-parts.ts:73 | The yes of somebody else that only the list shows does not reach U, and R only leaves out its sentences. Tried: the list shows Eve's yes, the details are the old ones. R says nothing about public projects and offers "Give it to public projects"; U says "No project gets the rule yet." and offers the yes. The person can give what is given already. It is a yes to the text on the screen, and Kiblet can answer `answered`, so it is not a wrong yes. The rows of U look at the details only, as data-model.md says, and the host reads them when the rule is opened, so it is short. | Decide it in data-model.md: row 10a also if the list shows the yes, or only another first line. |
| R4-04 | note | contract-fidelity | a11y | packages/studio-rules/src/logic/tocome.ts:53 | What the list said is forgotten if the list itself cannot be read any more. Tried: the list shows Eve's yes, R or row 7 of P is open, the list becomes `unread`: "yet" is back. A list that was read once becomes `out-of-date` and keeps its items, so a host that follows data-model.md does not do this. The change below does not close it, because a list has no number. | Nothing, or a word in data-model.md. |
| R4-05 | note | test-quality | a11y | mosaic-parts.ts:121 | One of 13 changes to the fixed code was not caught, also not by all browser tests: announcing no message that is short from the start. Then "Approved." after the question about public projects is silent. The code is right: I heard it announced once. | One test: approve, "Not now", the message is announced once (US1-4). |

**Why three are blocking.** In each of them Studio had the yes on the screen and then says the opposite. The person believes
that a text is not public although it is. ARCH-016 needs a loss; R4-01 needs only an old list; R4-02 needs a second read while
the question is open, which duty 10 asks for. ARCH-017 stays a note: the rule counts nowhere, so nobody is told that something
is less public than it is.

## Every way to learn of the yes, and what is said later

Tried for one project and for all, 25 sequences each, 50 in all. The list is old everywhere, except where it is the way. "Yet"
is a false "yet"; "right" is no such word. "Read again" is `reading`, `unread` and details that the host takes away.

| How Studio learns it | At once | Tile, read again | R, read again | Row 7 of P, read again | Message |
|---|---|---|---|---|---|
| `stored` | right | right | right; row 10 says the failure | right | "Approved for public projects." |
| Lost, settled while U is open | right | **yet**, ARCH-016 | **yet** | **yet** | "Approved for public projects." |
| Lost, settled after closing | right | **yet**, ARCH-016 | **yet** | **yet** | none, as designed |
| Lost, the list shows it first | right, row 4 stays | right | right | right | the loss, until details end it |
| Eve's, in the details of R | right, row 11 | **yet**, R4-01 | **yet** | **yet** | none |
| Eve's, in the details while U is open | right, row 10a | **yet**, R4-01 | **yet**; U itself R4-02 | **yet** | "Approved." |
| Eve's, in the refusal `answered` | right, row 7 | right while it decides, also after `unread` | right | right | "Already answered", by Eve |
| The same, after newer details with the yes | right | **yet**, R4-01 | **yet** | **yet** | none |
| Eve's, in the list | tile and R right; U: R4-03 | right while the list is there; else R4-04 | the same | the same | cut |
| Details with content, read later, that show no yes | "yet" is back, as designed | | | | stays short |

Row 7 of P was tried for the yes in the details and in the list; for the other lines it follows from the code, because it asks
the same function.

**A stop, and a rule that does not count.**

| What is known | Tile | R | R, read again |
|---|---|---|---|
| Stop stored; then nothing, `gone`, `reading`, `unread` | right | row 8 | row 8 |
| Stop stored; then another state | ARCH-017 (a) | row 12, right | "yet" |
| Stop lost; on its way; `rule-ended` | right | rows 4, 1, 6 | right |
| Stop lost, or `rule-ended` and closed; then gone or another state | "yet" | rows 8, 11, 12, right | "yet" |
| Gone, or another state, without an answer | "yet" | rows 8, 11, 12, right | "yet" |

## One fix

Tried in a disposable clone, 27 lines added in three files. A function runs after each step, before the messages are cut. For
the newest details with content or `gone` of each approved version it notes their number in `gave`, if they do not say that
the yes is still to come: the version has it, needs none, is not in force, or is gone. `saysYet()` stays as it is otherwise:
only newer details with content bring "yet" back. U asks the same record in rows 9 and 10, and its own flag. The line in
`settle()` that Andy names is then not needed.

- In all 50 sequences no false "yet" was left, except R4-03 and R4-04. The label of the closing button, "Private projects
  only", stays as the design has it.
- 8,000 random sequences of my own: before it 68,216 of 84,322 looks at a rule of which nothing more is to come found "yet"
  (11,381 of them with the yes); after it none. The yeses that were sent are the same.
- All 207 tests of `to-come`, `says`, `says-public`, `rule`, `answers` and `announce` pass. Of the 588 logic tests one fails:
  the random comparison with the model for approved rules, which has the same gap. The model comes first.

## Every end of U, and the message after it

Tried again in logic with the new code: 45 ends, for one project and for all, after a stored approval and after a loss that was
stored, and each end after the yes also with U closed before the result: 284 runs. There is always one message about the
approval, and it is always short. It stays so after a list and details that would allow the sentence, and after both are taken
away. So the table of round 3 has no false row left. The second message, about the yes itself, says only what happened. The
tests in `to-come.test.mjs` compare the words for 11 of these ends.

## Every state of the details and the preview

| Modal | What is there | Row | Says the failure? |
|---|---|---|---|
| R | yes for public projects stored, `unread` with a greater number | 10, "Read it again" | yes: ARCH-013 is resolved |
| P, R | `rule-ended`, closed, the same | 10 | yes |
| P, R | the same with a lower number | 9 | no; host duties 1 and 11 now rule it out |
| P, R, U | a loss or `newer-version`, "Read it again", `unread` | 4, 5 | yes: R3-02 is resolved |
| P, R, U | after an answered, ended or gone item: `reading`, then `unread` | 9, 10 | yes; the words beside it are the findings above |
| all others of round 3 | unchanged | | as there |

In the random sequences row 9 stood beside an `unread` nine times. The one that I followed is a read that began before the
result, so it is the case of the host duties.

## Contract fidelity

- **A yes for something that was not seen: not found.** The 8,000 sequences sent 3,675 approvals, 625 yeses for public projects,
  901 stops and 714 rejections. None went out while one of its kind was out, without details or a needed preview, for another
  text or number than the one on the screen, for a project that is not public, or after a yes that a result or the details had
  shown.
- **The operator's choice is done.** After "Not now" and "Private projects only" the message says only "Approved.", or who and
  when.
- **The fix note is right** in what it says it did. "From an answer until its result decides no longer, and after a stored yes"
  is exact, and leaves out what this round finds.
- **Lenses.** No I/O, dependency, secret or machine path was added. The diff changes only the package and the feature's folder.
  All tasks of the phase are ticked, and all 52 commits are signed off. Pictures of the message with the tile, of R and of row 4
  of U, at 1280 pixels in light and at 390 in dark: nothing is cut off. They show ARCH-016.

## Test quality

- **Red first.** `red-fix-3.log`: 35 failed tests as Andy counts them; the errors that I read are failed assertions about the
  missing behaviour, and there is no import or syntax error. No test file changed after the red commit 9cdfedd.
- **No test became weaker.** The changed expectations are those of the fix note and follow the operator's decision.
- **Changes to the code.** 13 of my own in a disposable clone: 12 were caught, by 1 to 7 tests. The other is R4-05.
- **What the tests do not see.** The model notes a yes only for `stored`, and no test reads the details again after they showed
  the yes. U is not tried with a second read after row 10a.
- No test is skipped, focused or marked as to do.

## Checks run

In clean clones of d4dae8ec4958e8e8a481f53ab1bfcd3248fd182b (the code of 06ff9b4), Node 22.24.0 (CI pins 22.22.2), pnpm
11.18.0, 4 cores, Chromium 159.0.8154.112.

| Command | Result |
|---|---|
| `pnpm --filter @ocelle/studio-rules check` | pass, 137 s: types, 588 logic and 581 browser tests, 0 skipped |
| `pnpm lint`, `lint:styles`, `lint:no-io`, `lint:data-driven` | pass |
| `pnpm manifest:check`, `pnpm vendor:check` | pass |
| `pnpm hygiene`, `pnpm test:terminology` | pass; both ran before this file was written |
| `pnpm test:no-io`, `pnpm test:data-driven` | pass, 220 and 205 tests |
| `pnpm test:scripts` | pass, 1656 tests, 0 skipped |
| `architecture-check.sh phase-status 4` | exit 2: one blocking finding, none for the operator |
| `tdd-check.sh 4` | `pass`, 857 s, run again by me on this head: red commits 1, 1, 1 and 1, base counted as 1 (2 by itself, because the support files of phase 4 are missing there), scaffold 1, head 0. The committed `tdd-check.json` is for c0cec19, the same code |
| `pnpm test:story-flow` | not run: no tooling changed |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run: no Rust or Cargo file changed |
| `gate-proof` legs, `contract`, the dormant script tests | not run: none of their files changed |
| Shared typecheck, Storybook, shared unit tests, visual comparison | not run: dormant |
| WebKit or another engine, a real screen reader | not run: only Chromium is available |

## Earlier findings

| Finding | Now | Evidence |
|---|---|---|
| ARCH-012 | resolved | 284 runs, above; leaving out the cut after a loss fails 7 tests, not cutting a message that waits 6 |
| ARCH-013 | resolved | Tried; taking the condition out fails 5 tests |
| R3-01 | resolved as named, the class is not | After `stored`, on its way, lost, `rule-ended` and `answered`, tile and R are right, tried for one project and for all. What details have shown is ARCH-016, R4-01 and R4-02 |
| R3-02 (note) | resolved | Seen in U; leaving the sentence out fails 2 tests, not announcing it 1 |
| R3-03 (note) | resolved | "Approved for public projects." in every sequence |
| R3-04, R3-05 (notes) | resolved | The two tests of the fix note, read and run |
| R3-06 (note) | resolved | Host duty 1 |
| R3-07 (note) | decided | Host duty 2 |
| ARCH-014 (note) | resolved for messages | Cut for good; the tests, read and run |
| ARCH-015 (note) | resolved | T052, T057, T058 and plan.md |
