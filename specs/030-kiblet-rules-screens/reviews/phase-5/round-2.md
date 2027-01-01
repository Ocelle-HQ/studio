---
phase: 5
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: 28738c46dbbca63f1e9252a42a5c761f7effbe99
head: 720b5bd5d60c261bede8bbf5e2de12f28d7d7202
tdd_check: pass
lenses: [security, lit, a11y, visual, docs-hygiene]
architecture_receipt: architecture-2.json
architecture_digest: sha256:0cfa84968dfd7923e86663e1d0379f7863a37dc29cb4ac650ffae823974cf2c2
---

# Phase 5 review, round 2

The code under review is that of 18596155bfa6790917bff1e58bd94b460dd8a501. The commits after it, up to `head`, change only
files under `reviews/`. P, R, Q, U and F are the modals of data-model.md: a waiting rule, an approved rule, a question, the
question about public projects, the form. Row 11 is "This rule has changed". "Tried" means: in Chromium, on this code.

## Findings

Four blocking findings: the one of the architect and three of mine. All four are in row 11, and all are of one kind: what the
person is asked to read before "Go on with the new state" is not on the screen, or is not true. The findings of round 1 are
settled, except this rest of R1-01.

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-030 | blocking | contract-fidelity | architecture | packages/studio-rules/src/elements/studio-rules-screen/change-parts.ts | Andy's claim: In row 11 the form hides that the version in force does not count any more, and it says 'The change is in details that are not shown here' while the form does show a change: the public statement, or what public projects lose by saving. (Tried, the same. Wrong yes: yes. The person saves a rule that somebody has just stopped and is not told.) | Andy's remedy: Say it when the version in force was there in what was agreed and is not any more, such as 'No version of this rule counts now.', also beside other changes. Compare touched(), statement() and losses() together, as the form shows them for the two details. Add the first to 'Row 11 of F' in data-model.md. Red first: the version in force is stopped, alone, with a new name or flag of the project, and after newer-version; the statement and the losses that change with the details. |
| R2-01 | blocking | contract-fidelity | security | packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts, `canBeSaved()` | After the refusal `replaced-not-in-force` row 11 of the form hides everything that saving does. Steps: a proposal that ends rule A; "Change the text"; save; Kiblet refuses, because A does not count any more; the new details say that the rule ends B. The form says "This is the new state. Read it before you save. The change is in details that are not shown here." After "Go on" it shows "Saving ends these rules: B" beside "Save and approve", and nothing says that B is new. The same for a rule that it goes against, for the public statement and for what public projects lose. P shows all of it in this state. After this refusal such new details are the normal case. **Wrong yes: yes.** The person confirms a state that was not on the screen (US5-10). | In row 11 do not count this refusal: "Go on" ends it, so a save can come. Tried, one condition in `canBeSaved()`: right. Red first: this refusal with another rule that ends, one that is new, and the losses. |
| R2-02 | blocking | contract-fidelity | security | packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts, `isWithout` in `formModal()`; proposal-parts.ts, `reach()` | After the refusal `separate-yes` row 11 says the opposite of what the next save does. Steps: a proposal for docs-site, public; save; Kiblet refuses with `separate-yes` and the details have changed, for example the reason. Row 11 says "Studio asks you about public projects after you save." After "Go on" the next save has `publicStatement: true`: everybody can read the rule, and Studio does not ask. The line changes in its place, is not announced, and the focus is on the first line. P is the same, and there the whole public preview comes only after "Go on". **Wrong yes: yes**, to the public statement. The new line is on the screen before the save, but the person was told something else when they confirmed. | In row 11 describe the save, or the yes, that follows "Go on": with the statement. Tried in F and in P, one condition each: right. data-model.md, "What a refusal adds", needs half a sentence: "while `separate-yes` decides" does not hold for row 11. If you want the other way, "Go on" must keep the form at "Save without the public project". Red first: F and P, each with one changed field: what row 11 says of the public project is what row 15 says after it. |
| R2-03 | blocking | contract-fidelity | lit | packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts, `touched()`; rule-parts.ts, `isVisible()` | When the version that waits is gone, R and its form say "The change is in details that are not shown here", and that is false. Steps: an approved rule with a version that waits; open it, or "Change"; somebody rejects that version, and the host supplies the list and the details. The box with its text, which was on the screen, is gone, and that is the change. The list makes the code treat the old state as if it never had the box. With the details first and the list after them the sentence is missing and then comes. Wrong yes: no. | Compare the two details without asking if the version still waits. Tried in both places: right in both orders. Red first: R and F, the list together with the details, and after them. |
| ARCH-029 | note | docs-hygiene | architecture | specs/030-kiblet-rules-screens/plan.md | Andy's note: plan.md does not know the modules of this phase, and the paths of T067 do not have them. | Andy's remedy: Correct the two places in plan.md and the paths of T067 before or with the docs of phase 6. **In this phase: no**, but before the code of T067 starts. |
| ARCH-031 | note | contract-fidelity | architecture | packages/studio-rules/src/logic/formstep.ts | Andy's note: A form that was left for a kept draft and is opened again from its message can say that the project became public and has another name, although the person chose another project. (Tried, the same: "docs-site is public now. The project has another name now.") | Andy's remedy: In showDraft() prefer the agreed state of the form that was left, or let projectSays() compare only the same id. **In this phase: yes, please.** It is a false sentence in row 11, and the fix round is in this function anyway. Not blocking: the fields show the right project and the save is right. |
| ARCH-032 | note | contract-fidelity | architecture | specs/030-kiblet-rules-screens/contracts/intents.md | Andy's note: Two sentences of contracts/intents.md are less exact than the design: duty 12 does not cover the details of `next`, which was never opened, and the source and links can be read as those of the newer version. | Andy's remedy: Say in duty 12 'an item that was opened, or that a refusal named as next', and in the bullet 'those that the form began with'. **In this phase: no.** With the docs of phase 6, before #189. |
| ARCH-033 | note | contract-fidelity | architecture | packages/studio-rules/src/elements/studio-rules-screen/answer-parts.ts | Andy's note: Row 8 can call an older version newer. (Tried, the same.) | Andy's remedy: Compare the number too where it is known, or name it beside the known limits. **In this phase: one of the two**; the sentence among the known limits is enough. It lasts until the list is read again, and no save is offered. |
| ARCH-034 | note | contract-fidelity | architecture | packages/studio-rules/src/logic/form.ts | Andy's note: The problem 'Nothing here is different from the version that counts now.' stays after the person has changed the text. | Andy's remedy: None needed in this phase. **In this phase: no.** It is a known limit, and saving is offered. |
| R2-04 | note | contract-fidelity | a11y | packages/studio-rules/src/elements/studio-rules-screen/change-parts.ts, `changeSays()` | When something only goes away, no sentence says what: a rule that saving would end, one that it goes against, or one that it replaces in part. Row 11 then has only its two general sentences. Nothing is false, all that is left is on the screen, and P does the same. So it is not ARCH-030, where a rule has lost its version. | None needed. If it is easy beside ARCH-030: "Some of what was here does not apply any more." |
| R2-05 | note | test-quality | lit | packages/studio-rules/test/browser/form-states.test.mjs | In the parts of row 11 no test asks for the warning about a field that only Kiblet names (FR-010). I took it out of the code and all tests passed. The code is right. | One line in the test of hidden characters, in the red commit of the fix round. |

## How I looked at row 11

- **A search over the changes, not over my ideas.** In Chromium: P with a version in force and without, R, each for a private
  project, a public one and all projects, and Q. Each part of the details was changed alone, and some with the flag of the
  project, in F, P, R, U and Q; in F also after `no-proof`, `reach`, `separate-yes` and `replaced-not-in-force`, in P after
  three of them. That is 3,731 cases, each from the open modal to "Go on".
- **Three questions to each case.** Does the modal say "not shown here" while something on it is another one? Does nothing say
  it although nothing is another one? Is there something after "Go on" that was not there before it?
- **Result.** 27 cases of a false sentence: ARCH-030 and R2-03. 675 cases where something comes only after "Go on": R2-01 (420) and
  R2-02 (137 in F, 118 in P). Nothing in Q, U, or in the other states of P and R. That a version in force went away is not seen by
  these questions in F; that is ARCH-030 (a).
- **The four remedies together**, in a disposable clone, about 15 new lines in four files: both numbers are 0, types and all
  1,646 tests of the package pass. No old expectation has to change.
- **By hand**: `newer-version` from a proposal to an approved rule and back, a project that leaves the list and comes back public
  (row 11 each time), the same version under another number, a missing text, a preview that changes with the details.
- I recommend to keep the third question as a test: what is there after "Go on" was there before it. It would have found
  R1-01, R2-01 and R2-02.

## Contract fidelity

| Scenario | State |
|---|---|
| US5-1 to US5-9, US5-11, US5-13 | right |
| US5-10 | not met: ARCH-030, R2-01 to R2-03 |
| US5-12 | right, except what row 11 says after two refusals: R2-01, R2-02 |
| US5-14 | right; what the host has to do is now duty 12 (ARCH-026, ARCH-032) |
| US6-1 to US6-5 | right |

- **What was written** was not lost in any trial, and no second save went out. Each save names the version in force and the details
  that were on the screen.
- **Keyboard and focus.** Never on `body` in a trial. A double click and two times Enter on "Go on" do not save.
- **Look and small windows.** Row 11 with 3,000 letters in one word, 50 long kinds and hidden characters, at 320 by 256, 390 by
  800 and 1280 by 900, light and dark: nothing scrolls sideways, axe finds nothing. The new part has the look of the other
  modals. A picture of a changed version is worth showing with the next ones.
- **Security.** Texts from Kiblet go through `exactText()` or `plainText()`, also in change-parts.ts; no HTML, I/O, dependency or
  secret was added.
- **Scope.** Only the package and the folder of the feature. All commits are signed off. The tasks T050 to T061 are ticked and
  their work is there.
- **Limits named in the design** in this round (ARCH-025, a problem of no field): acceptable. No wrong yes comes of them.

## Test quality

- **Red first.** In `red-fix-1.log` 36 tests fail, all by an assertion. No test file changed after 46675c8.
- **No test is weaker.** The changed expectations in round-1-fixes.md are right: the old words were false, or the operator took
  the button away. `separate-yes` in form.test.mjs is now about a public project, and the table has the private one.
- **The table** in form-states.test.mjs asks for each sentence if it is there, and only where it is true. It has no state with new
  details after `separate-yes` or `replaced-not-in-force`, and none in which a waiting version goes: so it does not see R2-01
  to R2-03.
- **Changes to the code.** 18 of my own in the code of this fix round: 17 were caught, by 1 to 5 failed results each. The last one
  is R2-05.
- No test is skipped, focused or marked as to do.

## Checks run

In clean clones of 720b5bd5d60c261bede8bbf5e2de12f28d7d7202, Node 22.24.0 (CI pins 22.22.2), pnpm 11.18.0, 4 cores, Chromium
159.0.8154.112.

| Command | Result |
|---|---|
| `pnpm --filter @ocelle/studio-rules check` | pass, **153 s (goal 150)**: types, 829 logic tests in 16 s, 817 browser tests in 133 s, 0 skipped |
| `pnpm lint`, `lint:styles`, `lint:no-io`, `lint:data-driven` | pass |
| `pnpm manifest:check`, `pnpm vendor:check` | pass |
| `pnpm hygiene`, `pnpm test:terminology` | pass |
| `pnpm test:no-io`, `pnpm test:data-driven` | pass |
| `pnpm test:scripts` | pass, 1656 tests, 0 skipped, 133 s beside other work |
| `architecture-check.sh phase-status 5` | one blocking finding, none for the operator |
| `tdd-check.sh 5` | `pass`, run by me on this head, 1085 s beside other work: both red commits 1, base 1, scaffold 1, head 0. The committed `tdd-check.json` is for 1859615, the same code |
| The remedies of all four blocking findings, in a disposable clone | types, 829 logic and 817 browser tests pass |
| `pnpm test:story-flow` | not run: no tooling changed |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run: no Rust or Cargo file changed |
| `gate-proof` legs, `contract`, the dormant script tests | not run: none of their files changed |
| Shared typecheck, Storybook, shared unit tests, visual comparison | not run: dormant |
| WebKit or another engine, a real screen reader | not run: only Chromium is available |

**The time.** The goal is missed by 3 s here. It is a goal of the plan, and no test fails for it, so it blocks nothing in this phase;
phase 6 adds tests and sets the limits of the gate, so it has to be solved there. Another order of the files does not help: the
longest one beside the others gave no gain (128 s as it is, 137 s). The time is work of the processor. What can be saved without
testing less is opening pages: to-come.test.mjs takes 53 s in one group and opens a page for each sequence. form-states.test.mjs plays
hundreds of sequences on one page. The same way in to-come.test.mjs, and in "no state of an answer has a field to fill in" (18 s), is
where I would begin. I did not try it.

Not tried: 200 % text zoom and forced colours, which are phase 6; lists with hundreds of items; three or more changes at once.

## Earlier findings

| Finding of round 1 | State | Evidence |
|---|---|---|
| ARCH-023, R1-03 | resolved | The first line in about 50 states of four forms (the table); my trials of round 1 again. Each of two changes to `firstLine()` makes 4 or 5 tests fail |
| ARCH-024 | resolved | Start line after the press, and the focus stays through each result |
| R1-01 | resolved for each field that it names; a rest is open | Each field alone and together, for the version in force, the proposal and after `newer-version`. The rest is ARCH-030 and R2-01 |
| R1-02 | resolved | The four cases of row 8 in F; R and F have one function |
| R1-04 | resolved | Each kind of control with each state, and ready again; the focus is never on `body` |
| R1-05 | resolved | (a) "Add a rule" has the focus; (b) after the new rule was stopped U says "This rule does not count any more" |
| R1-06 | resolved | "You can save it again." after the correction |
| R1-07, R1-08, R1-09 | resolved | The field has the focus; the warning names the project; no "Cancel" in rows 1 and 4, as the operator decided |
| ARCH-025, ARCH-026 | resolved in the design | The known limit, and duty 12; its wording is ARCH-032 |
| ARCH-027, ARCH-028 | resolved | The change is row 11; no promise and "Save and approve" for a private project; the source and the links are in the design |
| ARCH-029 | open, for phase 6 | see above |
