---
phase: 5
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 28738c46dbbca63f1e9252a42a5c761f7effbe99
head: 0f552277970ccbbb05d15914817763008274198e
tdd_check: pass
lenses: [security, lit, a11y, visual, docs-hygiene]
architecture_receipt: architecture-1.json
architecture_digest: sha256:748a002c17364174510a2e56fe79b883e9c06e7bba3f424e0edfcb85368f2789
---

# Phase 5 review, round 1

The code under review is that of f49ba22e0902727b5e7d16d3f821529a96bab819. The commits after it, up to `head`, change only
files under `reviews/`. P, R, Q, U and F are the modals of data-model.md: a waiting rule, an approved rule, a question, the
question about public projects, the form. "Tried" means: in Chromium, on this code.

## Findings

Eight blocking findings: the two of the architect and six of mine. Two of mine can lead to a wrong yes: R1-01 and R1-02. All
eight are in the form. I found nothing blocking in the questions.

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-023 | blocking | contract-fidelity | architecture | packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts | Andy's claim: After the save of a changed proposal was sent, lost or refused, the first line of the form says "Your version is saved and approved. The proposal goes away." Studio does not know that, or knows that it is not so. The line also gets the focus at that moment, so it is the first thing that a screen reader says. (Tried, the same. It is false in more states: R1-03.) | Andy's remedy: Say this sentence only while no save is out and none has a result that stands; else a line that is true in each of these states, such as "What you wrote is still here.", which the words already have. Red first: the first line of a changed proposal on its way, with proof, lost, being checked, not checked, refused, not stored and with a field problem. |
| ARCH-024 | blocking | a11y | architecture | packages/studio-rules/src/logic/formstep.ts | Andy's claim: After "Check if it was saved" the focus is lost: it is on the body of the page. Plan D16 says that a control that has the focus is never removed without a move to a target in the same update, and that no test may end with the focus on body. (Tried, the same. It stays there through every result of the check, offline and an ended sign-in.) | Andy's remedy: Return START_LINE for "check-save" and add the row to the table "Where the focus goes when nothing closes" (beside "Read it again"). Red first in focus.test.mjs: after the press, and after each result of the check. |
| R1-01 | blocking | contract-fidelity | security | packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts:94-122 | The form asks the person to read a new state that it does not show. Only a new text is shown. Steps: change a proposal whose rule has a version in force; that version is replaced by one with another reason, for all projects and with high priority. The form says "This is the new state. Read it before you save. The change is in details that are not shown here." If the text changed too, it shows the text and says nothing of the rest. The same after the refusal `newer-version`, and when the proposal itself changes. After "Go on with the new state" the save names the new version, so Kiblet takes it. **Wrong yes: yes.** The person replaces a version without knowing where it counts or why. US5-10 says "shows the new state". | In row 11 show each field of that version that changed, with its name, under the heading that is there already. Tried with `fields()` and `factList()`, which the other modals use: right in all four cases. Red first: one other field alone, and the text with one other field; for the version in force, the proposal and after `newer-version`. |
| R1-02 | blocking | contract-fidelity | lit | packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts:147 | The form says that a rule does not count any more while it counts. Steps: open an approved rule, "Change", write; the list then has version 2 of this rule, which somebody else approved. The form says "This rule does not count any more" and offers only "Write it as a new rule". It says the same when the list could not be read. data-model.md ("Row 8", "Cases of the form") wants other words for these cases, and R and U have them. **Wrong yes: yes.** The person believes it and approves a second rule beside the one that counts. | Use the cases of row 8 that `goneSays()` has, also in F: "A newer version of this rule counts now. It is in the tab "Approved"." and "This version does not count any more". Tried: right in all four cases. Red first: each case of the table of row 8 for F. |
| R1-03 | blocking | contract-fidelity | a11y | packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts:392 | ARCH-023 is larger than its remedy. "Your version is saved and approved. The proposal goes away." is also there when nothing was ever saved and nothing can be: offline ("You cannot save until Kiblet runs again" follows), sign-in ended, details being read or unread, "This rule has changed", a missing text, and after a save that the form itself refuses for an empty field. In some of these it gets the focus. `offer.row === 1 \|\| standingOf(session) !== null` does not reach them. Wrong yes: no. | Say it only where "Save and approve" is offered, no result stands and no field has a problem; else "What you wrote is still here." Tried: right in every state that I list under "How I looked". One line of focus.test.mjs expects the false words in row 11 and has to change ("the state of the form changes while a button has the focus"); all other 1,614 tests pass. |
| R1-04 | blocking | a11y | a11y | packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts:197 | The focus is lost when a kind of work has it and the fields are locked. Steps: "Add a rule", open "Only for some work or files", Tab to "code"; Kiblet stops answering, or the sign-in ends. The focus is on `body`. Plan D16: never disabled without a move in the same update. Fields, selects, the two places, buttons and the disclosure are right; focus.test.mjs looks only at a text field and a select. Wrong yes: no. | In `updated()` count a kind that is disabled as gone, so that the start line gets the focus. The library removes the focus only after this check. Tried: right for both. Red first: each kind of control of the form, offline and signed out. |
| R1-05 | blocking | contract-fidelity | a11y | packages/studio-rules/src/logic/saves.ts:68 | After "Write it as a new rule" the saved new rule is treated as the old one. (a) The focus goes to the tile of the old proposal or of its neighbour, not to "Add a rule" (FR-034, the table in data-model.md). (b) If U follows and the new rule is stopped, while the old rule still has a version that counts, U says "A newer version of this rule counts now. It is in the tab "Approved"." That is the other rule. Wrong yes: no. | When a new rule is stored from its open form, set `opener` to "Add a rule" and `from` to null. Tried: (a) and (b) are right, all logic tests pass. Red first: both. |
| R1-06 | blocking | contract-fidelity | lit | packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts:72 | "The form says what is wrong." stays when it says nothing any more. Steps: save; Kiblet finds the text too long; the person shortens it. The problem at the field goes, as it should, and the sentence stays until the next save. Every refusal for a field gets there. Wrong yes: no. | Say it only while the form shows a problem; else "You can save it again." Tried. |
| ARCH-025 | note | contract-fidelity | architecture | packages/studio-rules/src/logic/offers.ts | Andy's note: The modal and the tile of a waiting rule do not know of a save that changes this rule. While that save is out or lost, and after it was stored until the list is read again, the proposal can still be opened and approved, and nothing there says that a save is out. (Tried, the same, also while the save waits for the password. And: once the form has shown a loss and is closed, nothing on the whole screen says any more that a save is open.) | Andy's remedy: Decide it in data-model.md before #189. See "The notes of the architect" below. |
| ARCH-026 | note | contract-fidelity | architecture | specs/030-kiblet-rules-screens/contracts/intents.md | Andy's note: A form that is opened again from its message, or that comes back, sends no intent and waits for details that the host may not supply any more. It then says "The rule is being read again", which nobody does, and offers only "Cancel". (Tried, the same.) | Andy's remedy: Add a duty to contracts/intents.md, or let a form whose details are missing offer "Read it again". **In this phase:** see below. |
| ARCH-027 | note | contract-fidelity | architecture | packages/studio-rules/src/logic/formstep.ts | Andy's note: If new data and a press on "Change the text" come in the same moment, the form takes the new state as agreed and does not say that it changed, and the draft keeps the old seenVersion. Kiblet refuses the save. | Andy's remedy: Let a new form begin with the agreed details of the modal that it came from. |
| ARCH-028 | note | contract-fidelity | architecture | packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts | Andy's note: Two loose sentences. After `separate-yes` the form promises the question about public projects also when the person has chosen a private project since. And when a newer version has other links or another source, the save keeps those of the version before. (First one tried, the same.) | Andy's remedy: leave the promise out and call the button "Save and approve" while the chosen project is not public; say in data-model.md which source and links count. |
| ARCH-029 | note | docs-hygiene | architecture | specs/030-kiblet-rules-screens/plan.md | Andy's note: plan.md does not name `known.ts`, `formstep.ts` and `saves.ts`, and its scope still says 20 source modules. | Andy's remedy: Correct both places with the docs of phase 6. |
| R1-07 | note | a11y | a11y | packages/studio-rules/src/logic/formstep.ts:112 | A field problem that arrives after closing: "Open this rule" opens the form with the focus on the start line, not in the field (US5-6). The problem is at its field and the part with the kinds is open, so nothing is hidden. | In this round: focus the first field with a problem there too. Tried with `firstProblem()`. |
| R1-08 | note | contract-fidelity | security | packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts:257 | A hidden character in the name of the chosen project has its mark in the select, but no warning (FR-009 names projects). It is a note because the mark is visible and the list of US5-7 does not have the project. | In this round: the warning for the chosen project, as in row 11. |
| R1-09 | note | a11y | a11y | packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts:420 | While a save is on its way or lost, the button that closes is called "Cancel". It cancels nothing: the rule is approved all the same, and the message says so afterwards. U has no such button in these rows. The operator has seen it with a lost save and approved the pictures, so it is a note. | Ask the operator. I recommend only the close button in rows 1 and 4. |

### The notes of the architect: what has to be in this phase

| Note | In this phase? | Why |
|---|---|---|
| ARCH-025 | The decision, yes. Code, no | No wrong yes comes of it: the person approves exactly the text that is shown, and Kiblet takes one of the two. But FR-018 covers saves, and data-model.md is silent, so #189 would have to guess. One known limit beside that of the replaced version is enough. It should also say that a loss that was shown and closed has no sign on the page |
| ARCH-026 | **Yes** | It is a false sentence and a dead end for something written, and a host that keeps every duty can cause it. The smallest remedy is one duty: keep supplying the details of an opened item, at least as long as a save for its rule was not stored. Blocking would be too much: no host exists yet, and the text can still be read and copied |
| ARCH-027 | Useful, not needed | It needs the same moment, and Kiblet refuses the save |
| ARCH-028 | First part yes, second part as a sentence | The first is a false sentence, the same kind as R1-06, and the fix round changes these lines anyway |
| ARCH-029 | No | Phase 6 has the docs |

## How I looked

- **Every state of the form**, for a new rule, P and R: rows 1 to 13 and 15, each result and most refusals, with the form open
  and after closing. In each I read the title, all words, the actions and the focus. R1-02 to R1-06 come from this.
- **Questions**, which the architect did not try: rows 1 to 5, 7 to 11 and 15, each result with the modal open and closed, a
  refusal that does not fit, an unknown result, both answers stored, the last question, only `seen` changed, the earlier text
  that goes away. All sentences were true. A question that is over says nothing of a yes. Each answer was sent once, with the
  `seen` that was on the screen. The focus was never on `body`.
- **Keyboard.** A new rule from "Add a rule" to the save without a pointer: one exact event. Double click, two times Enter and
  Space on "Save and approve" with a hidden character: the check opens and nothing is sent.
- **Small windows.** The form with 3,000 letters in one word and 50 long kinds at 320 by 256 and 390 by 800, light and dark:
  nothing scrolls sideways, axe finds nothing, and each control comes into view with Tab.
- **What was written** was never lost in my trials, except by closing, as the design says. The second save stayed out in all.

## Contract fidelity

| Scenario | State |
|---|---|
| US5-1, US5-3 to US5-5, US5-7 to US5-9, US5-11, US5-13 | right, beside the sentences above |
| US5-2, US5-12 | ARCH-023, R1-03 |
| US5-6 | right in the open form; R1-06, R1-07 |
| US5-10 | not met: R1-01 |
| US5-14 | right, if the host keeps the details: ARCH-026 |
| US6-1 to US6-5 | right |

- **The public statement** goes with a save only for a project that the form shows as public, without links, and with no version
  in force for other projects. The tests show that it names what is on the
  screen, also if data change in the same moment.
- **Security.** Text from Kiblet goes through `exactText()` or `plainText()`; no HTML, link, I/O, dependency or secret was added.
- **Scope.** The diff since base changes only the package and the feature's folder. All 15 commits are signed off.
- **Tasks.** T050 to T061 are ticked and their work is there. ARCH-021, ARCH-022, R6-01 and R6-02 of phase 4 are settled.
- **Look.** The operator has seen RUL-09 and RUL-10 and answered "Looks right, go on" (pictures.md). R1-01 adds lines to row 11,
  and ARCH-023 and R1-03 change a first line; the picture of a change is worth showing again.

## Test quality

- **Red first.** In `red-phase.log` the new tests fail by assertions or because the story is not there; the scaffold has only
  stubs and support files. No test file changed after the last red commit 7bbbfc6.
- **No test is weaker.** The changed ones add "Change" and "Change the text" to what is offered, and the new words after a loss.
- **Changes to the code.** 14 of my own in a disposable clone, 5 for questions and 9 for the form: 13 were caught, by 1 to 30 failed
  results each. The last one changes nothing that a person notices: the library announces the new words of the same notice too.
- **Gaps**, each in a finding above: the other fields of a changed version, the cases of row 8 in F, the first line in each row,
  the focus on a kind, and the focus after a new rule that began as another one. focus.test.mjs expects the false first line.
- No test is skipped, focused or marked as to do.

## Checks run

In clean clones of 0f552277970ccbbb05d15914817763008274198e, Node 22.24.0 (CI pins 22.22.2), pnpm 11.18.0, 4 cores, Chromium
159.0.8154.112.

| Command | Result |
|---|---|
| `pnpm --filter @ocelle/studio-rules check` | pass, 131 s (goal 150): types, 823 logic and 792 browser tests, 0 skipped |
| `pnpm lint`, `lint:styles`, `lint:no-io`, `lint:data-driven` | pass |
| `pnpm manifest:check`, `pnpm vendor:check` | pass |
| `pnpm hygiene`, `pnpm test:terminology` | pass |
| `pnpm test:no-io`, `pnpm test:data-driven` | pass |
| `pnpm test:scripts` | pass, 1656 tests, 0 skipped, 95 s |
| `architecture-check.sh phase-status 5` | two blocking findings, none for the operator |
| `tdd-check.sh 5` | `pass`, 630 s, run by me on this head: red commit 1, base 1, scaffold 1, head 0. The committed `tdd-check.json` is for f49ba22, the same code |
| The remedies of R1-01 to R1-07 and ARCH-024 together, in a disposable clone | types and 823 logic tests pass; 791 of 792 browser tests pass, the other one is named in R1-03 |
| `pnpm test:story-flow` | not run: no tooling changed |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run: no Rust or Cargo file changed |
| `gate-proof` legs, `contract`, the dormant script tests | not run: none of their files changed |
| Shared typecheck, Storybook, shared unit tests, visual comparison | not run: dormant |
| WebKit or another engine, a real screen reader | not run: only Chromium is available |

Not tried: a random host that reads the words of the form, as I had one in phase 4; 200 % text zoom and forced colours, which
are phase 6; lists with hundreds of items.

## Earlier findings

This is the first round of the phase.
