---
phase: 3
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: b72633df1c69dc535bcc0f7018bc15e4f8497fb7
head: 29e1e06c057bd6fd460cd0bf33aff51f2430c505
tdd_check: pass
lenses: [security, lit, a11y, visual, docs-hygiene]
architecture_receipt: architecture-1.json
architecture_digest: sha256:b420127b49512a78f1ff2270f180cebd14c89118a24dcd63abc884c8acc8974c
---

# Phase 3 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-001 | blocking | contract-fidelity | architecture | packages/studio-rules/src/logic/session.ts:301 | The message of a stored answer is lost when a message for another item was held back. The person rejects rule B and sees and hears only "Approved. Your agents get it from now on." with the text of rule A. Nothing says what happened to B. This breaks US1-4, FR-018, FR-028 and plan D15. Confirmed with the step function. | When a modal closes through a result, keep the message of that result together with the ones held back, and announce each. Start with a failing test of this sequence in `session-proposal.test.mjs` and one in `announce.test.mjs`. |
| ARCH-002 | blocking | contract-fidelity | architecture | packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts:152 | The modal of a waiting rule shows the public preview where it differs, but gives no warning for a hidden character in it, and says nothing if only Kiblet names a field of it. "Approve" is offered, and that yes covers this text. FR-009 names public previews that are shown, and FR-010 asks for the warning in both cases. | Show the warning before what the preview says, with the fields that the screen marks and the ones that only Kiblet names, for each variant. Write `hiddenFields()` so that phase 4 can use it for the public-projects modal. Start with a failing case in `proposal.test.mjs` for each of the two. |
| R1-01 | blocking | contract-fidelity | lit | packages/studio-rules/src/logic/session.ts:210 | A message is also lost without a modal. Approve A, close, approve B, close; the host then supplies both results in one update. Only B gets a message; A is neither shown nor announced (tried with the step function and in the browser). The same happens when the two results arrive one after the other while Kiblet is offline or signed out, because no message is on the screen then. US1-4 lets a message replace one that was shown, not one that nobody saw. FR-018 asks that every result after closing is shown and announced. | Replace only messages that were on the screen. Keep all messages of one update, and those that arrive while no tabs are shown. Start with a failing test for each of the two cases. |
| R1-02 | blocking | contract-fidelity | a11y | packages/studio-rules/src/logic/session.ts:364 | With two messages above the tabs, "Close this message" on one removes both. Two messages are reachable today (two results while a third rule is open), and will be the usual case after ARCH-001 and R1-01. US1-4: a message stays until the person closes it or the next one replaces it. | Close only the message whose button was pressed; the focus follows the table as today. Start with a failing test with two messages. |
| R1-03 | blocking | contract-fidelity | security | packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts:252 | The screen can say that an answer was not stored although it was. Approve a rule, get `stored`, open its tile again while it is still in the list, and let the sign-in end: the modal says "Your answer was not stored. Sign in again before you answer." The code asks only whether any result stands for the item, not whether it is `signed-out`. After `lost` the sentence is wrong too, because nobody knows. This invites a second answer (US3, US7-6). No test fails if the sentence is always shown. | Say it only if the standing result is `signed-out`. Start with failing tests: `stored`, then the sign-in ends; `lost`, then the sign-in ends; and a sign-in that ends without any answer. |
| R1-04 | blocking | a11y | a11y | packages/studio-rules/src/elements/studio-rules-screen/mosaic-parts.ts:120 | "These rules may be out of date" is announced at once when it arrives while a modal is open. It is then behind the modal dialog, where a screen reader does not reach it, and it is not announced after the modal closes (read from the live region). Plan D15: a state that arrives while a modal is open is announced when that modal closes. `screenState()` already has this rule; the mosaic does not. | Announce it only while no modal is open, and once when the modal has closed. Check the reading state of a list for the same. Start with a failing case in `announce.test.mjs`. |
| R1-05 | blocking | contract-fidelity | security | packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts:151 | A yes can cover parts of the public preview that are not on the screen. (a) The projects of a variant are never named. With a preview that also names `webshop`, already public when the modal opens, only "The project is public, so everyone can read the rule there" is shown and "Approve" is offered; after "Go on with the new state" the sentence about `webshop` is gone as well. (b) Two variants are shown one after the other without saying whose they are. (c) A link in `variant.rule.links` that the rule itself does not have is not shown: the code sets `links: []` on both sides. The comparison counts all three as a change, so the person is also asked to go on with a change that they cannot see. The yes names this preview by its number (FR-006, FR-014, US2). The phase's own logic tests use such a preview. | Name the projects of a variant when they are not just the rule's own project, or when there is more than one variant. Show the links of the preview where they differ from those of the rule less the ones left out. Start with a failing case for each in `proposal.test.mjs`. |
| R1-06 | blocking | test-quality | lit | packages/studio-rules/test/browser/proposal.test.mjs:470 | The test "US2-7: a change shows … each other field that differs with both values" does not prove its name. The comparison of the reason, the source, the links and the public flag of the project was removed, all four together, and the whole `check` still passed. So a changed source or link could disappear from "What else changes" unnoticed. | Let every other field differ in that test, or one case for each field, and assert both values. This needs no change of the code. |
| R1-07 | note | a11y | a11y | packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts:280 | The key of the state in the modal has the numbers of the results of all items. When the result for A arrives while B is open, the state of B is announced a second time, such as "This rule changed while it was open", although nothing changed (tried). D15 says once. No test fails without these numbers. | Use only the result of the open item, and add the number of the details for row 10. |
| R1-08 | note | contract-fidelity | lit | packages/studio-rules/src/logic/session.ts:193 | If the screen appeared while an answer was on its way, or a result arrives for an open item that was not answered here, the message has no text: "Approved. Your agents get it from now on." and nothing about which rule. | Take the text from the tile or the details when it is not known. Phase 4 at the latest, with T040. |
| R1-09 | note | contract-fidelity | a11y | packages/studio-rules/src/logic/session.ts:361 | "Try again", "Check the address" and "Sign in again" send one intent for each press. A double click sends one, but Enter pressed twice or held sends several (four for a held key). The edge case "two quick presses on an action send one intent" has no exception for them. No yes is concerned. | Ignore a repeated key, or have the operator accept it, because these intents change nothing in Kiblet. |
| R1-10 | note | other | lit | packages/studio-rules/src/elements/studio-rules-screen/proposal-parts.ts:310 | While changed details are read again or could not be read, the modal goes back to the older text that the person agreed to, not to the one they saw last. No answer is offered then. | Keep the newest text that was shown, or say why the older one is right. |
| R1-11 | note | contract-fidelity | security | packages/studio-rules/src/logic/publicreach.ts:21 | The spec and the data model disagree. A yes for `docs-site` that carries the statement can end a rule for all projects that other public projects get. They lose it, and this yes does not cover them, so FR-040 asks for the sentence. data-model.md says that the list is empty whenever the statement is carried, and the code follows it. The ending rule itself is shown. | A design question for the orchestrator and the operator, not a fault of the code. Decide it before phase 4 repeats what was lost. |
| R1-12 | note | test-quality | lit | packages/studio-rules/test/ | Code that can be removed or changed without a failing test, beside the cases above: the messages held back (`later`); results in one update taken in their order; the sentence "Approved. Public projects do not get it yet."; "is private now"; the fields of a preview other than its text; the preview that is kept while the details are read again; the tiles kept for the focus when the list changed twice; dropping the sentence of an ended sign-in when its modal closes; "may be out of date" for the two other lists. | Add cases with the fix round where they touch it, the others in phase 4. |
| R1-13 | note | visual | visual | packages/studio-rules/src/elements/studio-rules-screen/exact-text.ts:26 | Open point, not a fault of the candidate: the operator wants the mark of a hidden character amber as in the mockup (`reviews/pictures.md`). The vendored tag can do it: `status="warning"` on the same `badge`. Tried: all 28 runs of the fixture stories pass with it in light and dark, axe included. | Do it in this fix round. Decide whether a mark for ordinary spaces and tabs, which gives no warning (FR-011), stays grey, and test the status of a mark. |
| ARCH-003 | note | other | architecture | packages/studio-rules/package.json | Andy's note: the time budget of plan D10 may not hold once all stories are there. Here the whole `check` took 94 s on 4 cores with nothing beside it. That is under the 2.5 minutes, with 42 of 117 stories. | No action in this round. Report the time of T038 with the machine, and decide at the end of phase 5 at the latest which cut of D10 is made. |
| ARCH-004 | note | other | architecture | packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts:76 | Andy's note: the listener swallows the second click of a quick series for everything in the shadow root. Judged for this phase: it is right and needed, since "Approve" can appear where "Go on with the new state" was. Without it a test fails. Nothing on today's screen loses an action that a person means. | No action now. In phase 5 limit it to the actions of the modal, or test that toggles and segments follow quick clicks. |

## Contract fidelity

- **A yes names what was on the screen.** Followed through `step`, `offers`, `snapshotOf`, `takeOver` and `goOn`. The
  facts come from `session.shown`, which changes only with a `data` event before the render. A press in the moment of a
  change, a late read with a lower number, a preview that arrives while the details are read, and a public flag that
  changes all behave as data-model.md says. No sequence was found in which a yes goes out for a state that was withheld.
  The gaps are in what the modal shows of that state: ARCH-002 and R1-05.
- **Rows of the answer table.** Rows 1, 2, 3 and 8 to 15 are in the order of the table with its actions. Results of phase
  4 offer no answer, as the rule for the later results asks. Row 2 has a wrong sentence (R1-03).
- **Intents.** The six events have the fields of contracts/intents.md, bubble and are composed; the manifest has them.
- **Messages and announcements.** ARCH-001, R1-01, R1-02, R1-04, R1-07 and R1-08. With motion, the message after an answer
  is announced only once the dialog has closed.
- **Focus.** Each row of the two tables that this phase shows is there. With Enter held on "Go on with the new state" the
  focus goes to the start line, and nothing is approved.
- **Public reach and count.** As in data-model.md, with the open question of R1-11.
- **Lenses.** No I/O; library elements for controls; project styles are layout only. There is no secret, no dependency
  and no change outside the package and the spec folder. Pictures of `waiting-change` (dark, 390 pixels) and
  `mosaic-waiting` (light, 900 pixels) were looked at. Pixel comparison is not part of this feature (plan D11).
- **Scope.** T024 to T038 are ticked and their work is present, and every commit is signed off. `README.md`,
  `exact-text.ts`, its test and `gallery/self-tests/index.ts` are outside the paths of the tasks; they answer the notes
  of phase 2, and the commit message says so for the source and the README.

## Test quality

- The scaffold has signatures with constant results, data and helpers, and no test file.
- In the red log there are 313 failed assertions, and 82 failures because a story does not exist yet, which T031
  asks for. No file ended with exit 2.
- No test file changed after the red commit. No test is skipped, focused or without an assertion.
- The random sequences keep their own record of what the person saw, without code of the screen, and reach a yes often
  enough.
- 44 mutations in disposable clones: 21 were caught, among them the order numbers, the frozen state while an answer is
  on its way, the first sight of a preview, the guard for double clicks, the keyed buttons and the copy listener. 23
  passed the tests that were run for them, which was not always the whole suite. Those that matter are in R1-03, R1-06,
  R1-07 and R1-12. The four fields of R1-06 were also tried with the whole `check`.

## Checks run

Candidate 29e1e06c057bd6fd460cd0bf33aff51f2430c505, in clean clones, Node 22.24.0 (CI pins 22.22.2), Chromium
159.0.8154.112, 4 cores.

| Command | Result |
|---|---|
| `pnpm --filter @ocelle/studio-rules check` | pass, 94 s: types and 540 logic and browser tests, none skipped |
| `pnpm test:scripts` | pass, 1656 tests |
| `pnpm lint`, `lint:styles`, `lint:no-io`, `lint:data-driven` | pass |
| `pnpm manifest:check` | pass |
| `pnpm hygiene` | pass |
| `pnpm test:no-io`, `test:data-driven`, `test:terminology` | pass |
| `pnpm vendor:check` | pass |
| `tdd-check.sh 3` | pass, run again in a clone because the committed result names 4a736dee2cf939df5a77f910da1d1e80d8a4868e. The commits after that one change only files in the spec folder |
| `architecture-check.sh phase-status 3` | not ready: 2 blocking findings, no operator decision due |
| `pnpm test:story-flow` | not run: no tooling changed |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run: no Rust or Cargo file changed |
| `gate-proof` legs, `contract` and mission-shell suites | not run: none of their files changed; the gate of this package comes in phase 6 |
| Pixel comparison | not run: plan D11 |
| WebKit or another engine, a real screen reader | not run: only Chromium is available; announcements were read from the live regions |

## Earlier findings

None in this phase: this is the first round. Of the notes of phase 2, R1-01, R1-02 and ARCH-001 are answered with tests
on the screen itself, and the limit of R1-03 is in the README.
