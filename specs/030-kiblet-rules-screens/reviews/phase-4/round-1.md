---
phase: 4
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: b517e365c93232743d1d8e522bb38eca1c073f94
head: 1f6455d430f0f95009872d9e58996527339c72fd
tdd_check: fail
lenses: [security, lit, a11y, visual, docs-hygiene]
architecture_receipt: architecture-1.json
architecture_digest: sha256:d18c9608f66a7626009584a12f4aba8aab1acf51ef4611ae5c778d8429d94786
---

# Phase 4 review, round 1

The code under review is the candidate 5c0506622ba234f207a47484ffd0eef760b98459. The commits after it, up to `head`,
change only files under `reviews/`. Lines are those of the candidate. Paths without a folder are in
`packages/studio-rules/src/elements/studio-rules-screen/`.

## Findings

Eleven blocking findings and eleven notes. "Tried" means: in Chromium, on the candidate.

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-001 | blocking | contract-fidelity | architecture | packages/studio-rules/src/logic/offers.ts:93 | Andy's claim: The question about public projects offers its yes also when the details on the screen say that public projects have the rule already, or that the rule does not count any more. FR-037 asks only for a version without that approval. It says nothing of the approval: with details that come first after an approval there is not even row 11, because they are taken over silently. | Andy's remedy: Add the case to data-model.md: when the details of U show the approval for public projects, or that the version applies to none, the question is over, says so and offers only closing; let row 12 apply to U when it has details. It must come before row 11 or not depend on it, so that first details count too. Start with failing tests for the three sequences, and teach the model the same from the text. |
| R1-01 | blocking | red-first | security | specs/030-kiblet-rules-screens/reviews/phase-4/tdd-check.json | The test-first check says `fail`. On base six final test files stop with a syntax error, because they import names that the base's `test/support/data.mjs` does not export: `announce`, `answers`, `covered`, `focus` and `rule` in the browser, and `publicreach`. So on base these six show nothing. The recorded red commit and the run on the scaffold are sound (see "Test quality"). | Make the final tests run on base and fail there for the missing behaviour. "A sound repair of R1-01" below says what counts. |
| R1-02 | blocking | contract-fidelity | a11y | answer-parts.ts:109 | A rule that somebody else answered does not say so if an earlier result still stands. Row 7 asks for who, when and how (US3-6). The code says it only if there is no result (`standing === null`). Tried: approve; `something-else` comes back; new details show the answer of Eve. The modal has no action and says "Kiblet did not take your answer. Your answer was not stored. You can answer again." Eve is not named. The same with `no-proof`, `wait` and `reach`. The random sequences compare rows and actions, not words, so they cannot find it. | In row 7 say who, when and how from the details, whatever result stands, and drop the older sentence. Failing browser tests first, for each result that can stand there. |
| R1-03 | blocking | contract-fidelity | a11y | packages/studio-rules/src/logic/session.ts:148 | "Give it to public projects" in an approved rule says that reading failed before anything was read. Tried: press it; the host has not reacted yet. The modal says "What public projects get could not be read, so you cannot give it to them yet" and offers "Read it again", which sends a second event for the same read. US4-3 has two states: being read, with no yes, and failed, with "Read it again". Every host that needs a moment shows the wrong one. The same words appear after an approval until the preview is there. data-model.md row 14 puts "missing" and "unread" together, and the model and the test at session-rule.test.mjs:237 follow it, so this is a gap in all three. | After "Give it to public projects" the preview is being read until the host says something, as after "Read it again". For a preview that is missing in other cases use a sentence that does not claim a failure. Correct row 14 first, then the model and the tests. |
| R1-04 | blocking | contract-fidelity | a11y | proposal-parts.ts:122 | The sentence about what public projects get later is not true if the new version is for one project. Tried: a version for `docs-site`; the version in force is for all projects and public projects get it; the yes also ends a rule that is only for `starter-kit`. The modal names both losses and says "They get the new one only after a separate yes." `starter-kit` and every other public project never get it. After the approval the question adds "If you do not give it to them, public projects stay without the rule they lost", but they also stay without it after that yes. The second row of the table in data-model.md, "What public projects lose", has this gap, and the claim there that the sentence of `takenAway` "fits in each case" does too. `answers.test.mjs` expects the wrong sentence for `v-starter`. | For a version for one project say that only this project gets the new one, after a separate yes, and that the others lose the old one. The question must say the same. Correct the table first, with a failing test for each case. FR-040 holds with this: the version applies to one public project, and that one gets it later. |
| R1-05 | blocking | contract-fidelity | a11y | public-parts.ts:53 | The first line, the title and the texts of the question do not follow its state. (a) The project becomes private: tried with a rule for `docs-site`, then "Go on with the new state". It says "No project gets the rule yet", "Give this rule to the public project?" and "docs-site, a public project", and beside that "These would get this if they became public: docs-site". A private project gets an approved rule, so the first line is wrong, and it takes the focus. The yes is still offered. (b) Rows 6 and 8: "Your private projects follow it already." stands above "This rule was stopped or replaced" and "This rule does not count any more". (c) Row 4: "No project gets the rule yet." stands above "Studio does not know if your answer arrived". data-model.md says what a private own flag means for "Approve", but not for U. | Decide in data-model.md what U says and offers when the own flag is `false` or `null`, together with ARCH-001. Say who has the rule only in rows where the screen knows it. Failing tests for (a), (b) and (c). |
| R1-06 | blocking | contract-fidelity | a11y | answer-parts.ts:162 | The sentence of a result stays in rows where it is not true. data-model.md adds it to rows 9 to 15; the code adds it from row 4 on. Tried: `something-else`, then the item is gone: "You can answer again. This rule no longer waits for you". `separate-yes`, then gone: "You can approve it without the public project." In rows 9 to 13 the sentences stay too, but no yes is offered. `no-proof` with new data is what host duties 3 and 4 ask for: "Your answer was not confirmed, so nothing changed. This rule changed while it was open." With duty 4 no proof was asked for at all, so "was not confirmed" is wrong as well. | In row 8 leave the sentence out. Say what happened in every row, but what the person can do only where it is offered. Choose words for `no-proof` that are true with new data and without a password. Tests that compare the words, not only the row. |
| R1-07 | blocking | contract-fidelity | a11y | packages/studio-rules/src/defaults/words.ts:242 | An open approved rule says "This rule does not count any more" when a newer version of the same rule counts. Tried: version 2 is open; the list has version 3 of this rule instead. The rule counts, only this version does not. A person who believes it writes the rule a second time. data-model.md sends this case to row 8 ("the item no longer waits") without words for it. | Words that are true for a stopped rule and for a replaced version, or a sentence of its own if the list has another version of the same rule. A failing test for both. |
| R1-08 | blocking | visual | visual | content-parts.ts:19 | The operator's first wish (reviews/pictures.md, phase 4): the focus frame touches the first line of a modal. Known, not looked into further. | Room between the frame and the line. |
| R1-09 | blocking | visual | visual | rule-parts.ts:68 | The operator's second wish: in "Stop this rule?" the waiting version has no box of its own. Seen at 390 pixels. | A box of its own, with "A newer version waits. It goes away too." |
| R1-10 | blocking | docs-hygiene | a11y | packages/studio-rules/src/defaults/words.ts:220 | The operator's third wish, and ARCH-002: "This rule changed while it was open". | "This rule has changed". |
| R1-11 | note | contract-fidelity | a11y | packages/studio-rules/src/logic/publicreach.ts:60 | While the preview is being read or could not be read (row 14), the modal names losses that this yes will not cause. Tried: a new version for `docs-site`, whose version in force is for `docs-site` and has the yes for public projects. The modal says "Public projects lose a rule with your yes" and "They get the new one only after a separate yes." When the preview is there, both are gone. No yes is offered in row 14, so nobody acts on it. | In row 14 show the losses that the yes has when the preview is there, except after `separate-yes`. |
| R1-12 | note | contract-fidelity | security | content-parts.ts:133 | The warning for another rule names fields that are not shown. Tried: "Stop this rule?" with a waiting version whose reason has a zero-width space. It says "Look at: why. A mark shows where.", but only the text is shown and there is no mark. The same for rules that a yes ends, that clash or that are replaced in part. | For fields that are not shown say that the character is in a part that is not shown here, or warn only about the text. |
| R1-13 | note | a11y | a11y | packages/studio-rules/src/logic/offers.ts:54 | "Read it again" in rows 4 and 5 takes the button away and says nothing. Tried after a loss: the words of the modal are the same before and after, and the notice keeps its key, so it is not announced again. The person cannot see that something happens. | Say that it is being read, and announce it. |
| R1-14 | note | contract-fidelity | a11y | answer-parts.ts:112 | Stopping was lost, and then the rule is gone: "This rule does not count any more. Studio cannot tell how it was answered." An approved rule is not answered; the person pressed "Stop this rule". | For an approved rule say that Studio cannot tell if it was this answer that stopped it. |
| R1-15 | note | test-quality | lit | packages/studio-rules/test/ | Code that can be changed without a failing test. (a) `arrival.ts:49`, the tiles kept for the focus when the list changed twice: this is left over from R1-12 of phase 3, which was promised for this phase. (b) `session.ts:161`: the loss after "Approve without the public project", which `takenAway` needs. (c) `results.ts:81`, a newer version whose own old result is over. (d) `proposal-parts.ts:98`, the own project is not counted if the preview does not name it. | A case for each. |
| R1-16 | note | docs-hygiene | docs-hygiene | public-parts.ts:45 | data-model.md says that closing U is "Private projects only" or "Not now". In rows 1 to 8 the code leaves this button out and only the close button is there. The reason in the comment is good, but the text does not say it. | Add it to data-model.md. |
| ARCH-002 | note | contract-fidelity | architecture | packages/studio-rules/src/defaults/words.ts:220 | Andy's note: the sentence that the rule changed while it was open is also shown when the modal was closed. | With R1-10. |
| ARCH-003 | note | contract-fidelity | architecture | mosaic-parts.ts:115 | Andy's note: whether another message gave the rule to public projects is decided by its text, and two rules can have the same text. | Compare the version of the result, with a failing test. |
| ARCH-004 | note | contract-fidelity | architecture | packages/studio-rules/src/logic/results.ts | Andy's note: after a lost approval that was stored, nobody asks about public projects or names it. | Decide it in data-model.md with ARCH-001 and R1-02; all three change row 7 or U. |
| ARCH-005 | note | docs-hygiene | architecture | specs/030-kiblet-rules-screens/tasks.md:194 | Andy's note: the split of the step function is not in the tasks of phase 5 and in the list of plan.md. | Before phase 5 starts. |
| ARCH-006 | note | docs-hygiene | architecture | specs/030-kiblet-rules-screens/data-model.md:267 | Andy's note: some rules that keep a second yes away are only in the code and in the model of the tests. | Add them to data-model.md. |

### A sound repair of R1-01

The runner accepts two things on base: exit 1, or a missing file that the scaffold has, with exit 1 there. New support
files do not help: the scaffold commit does not have them. So the way the tests import has to change.

What counts:

1. Only the final test files change. No expectation, case or number becomes weaker, and the diff shows that.
2. Each of the six files reaches at least one failed assertion on base, for behaviour that base does not have. The
   log must show `ERR_ASSERTION` for each file.
3. The scaffold run still exits 1 and HEAD exits 0. `tdd-check.sh 4` says `pass` for the new candidate, without a change
   to the tooling.
4. `base.sha`, `scaffold.sha` and the red commit 8bac797 stay as they are. No exemption: this behaviour can be tested.

What does not count: only replacing the named imports with `import * as`. I tried it on base. `publicreach` then has 2
failed assertions, `covered` 7 and `announce` 1. But `answers` and `rule` stop at the top of the file with "refused is not
a function" and "forDocs is not a function" before any test runs, and `focus` fails only by such an error. The runner
would call that exit 1, so the check would say `pass` for files that show nothing. The new helpers must therefore not be
called while the file loads, but inside the tests. Tests that need only the old helpers, such as the sentence after a
loss, then fail with an assertion.

## Contract fidelity

- **The yes (US3, FR-013, FR-014, FR-017).** No way was found to send a yes for something that was not on the screen, or
  a second one, except the public yes of ARCH-001. An answer on its way, a loss, late numbers, a newer version and the
  first appearance were read against data-model.md in the code and in the model.
- **data-model.md, the model and the code.** Read sentence by sentence. Gaps that all three share, beside ARCH-001: row 14
  for a preview that is missing (R1-03), who gets the new version later (R1-04), the own flag in U (R1-05), row 8 for a
  replaced version (R1-07) and the losses in row 14 (R1-11). In R1-02 and R1-06 the text is right and the code is not;
  the model does not compare words. The correction of this phase agrees with FR-009, FR-014, FR-017, FR-018 and US4-5.
  For FR-040 it is right about what is lost, but not about who gets the new version.
- **Refusals (FR-020).** Each has its sentence and the actions of the table. "Write it as a new rule" does nothing until
  phase 5, as the tasks say. An unknown reason or outcome never counts as stored.
- **Texts (FR-007, FR-009).** Texts, names, reasons and the waiting version are shown literally, with marks. Warnings are
  there; R1-12 is one that says too much.
- **Tasks.** T039 to T049 are ticked and their work is there. The diff changes only the package and the feature's folder.
- **Lenses.** No I/O, no new dependency, no secret or machine path. Three new events, each with exact content in a test
  and in the manifest. Two quick presses of Enter on "Give it to public projects" send one event and no yes. No axe
  finding in the 79 stories, light and dark, and none is too wide.

## Test quality

- The red log has 258 failed tests: 257 with `ERR_ASSERTION`, and the entry that groups the stories. No test changed between the red commit
  8bac797 and the candidate. The scaffold run has 258 failed tests too.
- Tests that were removed or changed since base are the cases that phase 3 had only until now, and the ones that the
  corrected data-model.md turns around. Each has a stricter one in its place. None is skipped or focused.
- 25 changes to the code in a disposable clone, each with the test files that belong to it: 21 were caught, 4 are R1-15.
- **One page for many stories.** Each showing has a new element, a copy of its data, an empty log and no focus or
  selection. Window, theme, motion and pointer are set again, the record of announcements is emptied, and a page with an
  error is thrown away. The check of the surroundings cannot see timers or listeners that a test adds, but no way was
  found for a test to pass because of the story before.
- The words of a row together with a result that still stands have no test. That is why R1-02 and R1-06 were not found.

## Checks run

On 5c0506622ba234f207a47484ffd0eef760b98459, in a clean clone, Node 22.24.0 (CI pins 22.22.2), 4 cores,
Chromium 159.0.8154.112.

| Command | Result |
|---|---|
| `pnpm --filter @ocelle/studio-rules check` | pass, 111 s: types, 521 logic and 460 browser tests, none skipped |
| `pnpm lint`, `lint:styles`, `lint:no-io`, `lint:data-driven` | pass |
| `pnpm manifest:check` | pass |
| `pnpm hygiene`, `pnpm test:terminology` | pass |
| `pnpm test:no-io`, `pnpm test:data-driven` | pass |
| `pnpm test:scripts` | pass, 1656 tests |
| `pnpm vendor:check` | pass |
| `architecture-check.sh phase-status 4` | exit 2: one blocking finding, none for the operator |
| `tdd-check.sh 4` | `fail`: the committed result for this candidate and its logs were read; not run again |
| `pnpm test:story-flow` | not run: no tooling changed |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run: no Rust or Cargo file changed |
| `gate-proof` legs, `contract` and mission-shell suites | not run: none of their files changed |
| Pixel comparison | not run: plan D11. Two pictures were looked at: the question after an approval, and stopping at 390 pixels |
| WebKit or another engine, a real screen reader | not run: only Chromium is available |

## Earlier findings

There is no earlier round of this phase. What phase 3 left for it:

| Finding | Now | Evidence |
|---|---|---|
| R1-11 | done for what is lost | A rule that other public projects get is named also with the statement; three changes to it were caught. The sentence without the statement is R1-04 |
| R1-12 | done but for one point | The preview that is kept and the sentence of an ended sign-in are tested; the tiles kept for the focus are not (R1-15) |
| R3-01 | done | The own flag is in the snapshot also when the preview does not name the project; tests with an empty preview and with one for later projects |
| R3-02 | done | data-model.md, "Messages", with the limit of 0.3 seconds |
| R3-03 | done | `TEXT_FIELD` stands above its own comment |
| ARCH-008 | done | The warning stands before the sentence that names the project; caught by mutation |
| ARCH-009 | done | A version only for a project that is not in the list is named; caught by mutation |
