---
phase: 5
round: 3
reviewer: reviewer-renata
verdict: approved
base: 28738c46dbbca63f1e9252a42a5c761f7effbe99
head: 8c466b8a19ee5414fca7b06b836ef131dc6de7dc
tdd_check: pass
lenses: [security, lit, a11y, visual, docs-hygiene]
architecture_receipt: architecture-3.json
architecture_digest: sha256:95cb953f6053b74ccc24a12c6db5db2581856ea2f68be0eac88e6883dbbe4a8f
---

# Phase 5 review, round 3

The code under review is that of 9433538219163a40ebf72d5065f029ac7931222b. The commits after it, up to `head`, change only
files under `reviews/`. P, R, Q, U and F are the modals of data-model.md: a waiting rule, an approved rule, a question, the
question about public projects, the form. Row 11 is "This rule has changed". "Tried" means: in Chromium, on this code.

## Findings

No blocking finding. The four blocking findings of round 2 are settled.

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R3-01 | note | test-quality | lit | packages/studio-rules/test/browser/new-state.test.mjs, "Q: whatever changed in the question" | This test also passes if a question never comes to row 11: it drops such cases and does not look at their number, as the tests for F, P, R and U do. Tried: I took row 11 away from questions, and the test passed. Nothing is unguarded: seven tests in question.test.mjs and session-question.test.mjs fail then. | None in this phase. With phase 6: `assert.equal(await assertShown(cases), cases.length)`. Tried: it passes on the code and fails without row 11. |
| ARCH-029 | note | docs-hygiene | architecture | specs/030-kiblet-rules-screens/plan.md | Andy's note: plan.md does not know the modules of this phase, and the paths of T067 do not have them. | Andy's remedy: Correct plan.md and the paths of T067 before the code of T067 starts. In phase 6. |
| ARCH-035 | note | contract-fidelity | architecture | rule-parts.ts, `isVisible()`; form-parts.ts, `isOtherSaving()` | Andy's note: If the list of projects changes together with details that are not shown, R and the form for all projects say "The change is in details that are not shown here" although a line about public projects came or went. | Andy's remedy: None needed in this phase. Name it beside the known limits of row 11, or compare with the flags of the agreed state. The orchestrator names it before phase 6 starts. |

R2-04 stays a note that needs nothing: when something only goes away, row 11 does not say what. Nothing there is false.

## How I looked at it

- **The scan of round 2 again**, which the fix note says was not repeated after the last change of the code: 3,731 cases, each a
  change of one part, some with the flag of the project. Something only after "Go on": 0 (round 2: 675). "Not shown here" although
  something differs from what the person agreed to: 0 (round 2: 27 false sentences). Seven cases have no row 11, rightly: the
  question of U is over.
- **A random host for the form** with what the architect names as not in his: closing and opening again, from the message too, and
  one to four changes at once. New rule, proposal and approved rule; a private, a public and all projects. 320 sequences, 1,875
  saves, 1,705 times "Go on", 3,265 looks at row 11, 243 times opened from the message. Looked for after each step: a part that
  comes or goes with "Go on"; a false "not shown here"; written text that is lost or not the one that is sent; a second save while
  one is out; a save that names another version in force than the details; a public statement that is sent and was not on the
  screen, or the other way; a rule that ends and was not on the screen; the focus on `body`. None was found.
- **Twelve changes to the code** of this fix round, against five test files: 11 were caught, by 1 to 5 failed results each. The
  last one is R3-01.

## Contract fidelity

| Scenario | State |
|---|---|
| US5-1 to US5-9, US5-11, US5-13, US5-14 | right |
| US5-10, US5-12 | right: row 11 shows what the next save does, after each refusal that leads there |
| US6-1 to US6-5 | right |

- **One place decides.** `described()` in offers.ts gives the templates the yes or the save without the refusal that "Go on" ends, and
  `endedByGoingOn()` in state.ts is the one list of these refusals, for the words and for the step. The actions and the words of
  the refusal still take the session itself, so no save is offered in row 11.
- **The exception in the design** (after `newer-version` R and U do not say who does not get the rule yet) is acceptable: it is no
  warning about the yes, and no wrong yes comes of it.
- **Texts.** The one new sentence, "No version of this rule counts now.", is plain and true: it is there only if a version counted
  in what was agreed and none does now.
- **Literal showing.** No new text from Kiblet is shown in another way; change-parts.ts still uses `exactText()`. No HTML, I/O,
  dependency or secret was added.
- **Scope.** Only the package and the folder of the feature. All commits are signed off. T050 to T061 are ticked and their work is
  there. ARCH-031 and ARCH-032 are fixed, ARCH-033 and ARCH-034 are known limits that I accept.

## Test quality

- **Red first.** In `red-fix-2.log` 12 tests fail, all by an assertion, and for the missing behaviour. After e563a82 only 2efea73
  touches tests: it moves the helper into screen.mjs, where the function is the same line for line, and changes imports and comments.
- **The tests that play inside the page** (to-come, says, says-public, parts of covered and answers): I read each changed line. Only
  how the page is used changed; no expectation vanished or got weaker. A missing or a second control still fails. One thing
  differs: a click on a disabled control would do nothing instead of failing. I made that an error: all 229 tests of the seven
  files that use the helper pass, so none of them presses a disabled control. Escape is a close request there; real keys and the
  pointer stay in focus.test.mjs, form.test.mjs and the files of the other modals.
- **announce.test.mjs** got one `describe` around it, three tests at a time. Without white space the change is only that.
- **new-state.test.mjs** is the test that I asked for in round 2. Its exceptions are narrow and have their reason beside them. It
  counts the cases that come to row 11, except for Q (R3-01).
- No test is skipped, focused or marked as to do.

## Checks run

In a clean clone of 8c466b8a19ee5414fca7b06b836ef131dc6de7dc, Node 22.24.0 (CI pins 22.22.2), pnpm 11.18.0, 4 cores, Chromium 159.0.8154.112.

| Command | Result |
|---|---|
| `pnpm --filter @ocelle/studio-rules check` | pass, **127 s (goal 150)**: types, 829 logic tests in 16 s, 12 layout tests in 3 s, 829 other browser tests in 104 s, 0 skipped |
| `pnpm lint`, `lint:styles`, `lint:no-io`, `lint:data-driven` | pass |
| `pnpm manifest:check`, `pnpm vendor:check` | pass |
| `pnpm hygiene`, `pnpm test:terminology` | pass |
| `pnpm test:no-io`, `pnpm test:data-driven` | pass |
| `pnpm test:scripts` | pass, 1656 tests, 0 skipped, 142 s beside other work |
| `architecture-check.sh phase-status 5` | no blocking finding, none for the operator |
| `tdd-check.sh 5` | not run by me. The committed `tdd-check.json` says `pass` for 9433538, the same code: three red commits 1, scaffold 1, head 0; base 2, counted as 1, because the final tests import a support file that the base does not have |
| `pnpm test:story-flow` | not run: no tooling changed |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run: no Rust or Cargo file changed |
| `gate-proof` legs, `contract`, the dormant script tests | not run: none of their files changed |
| Shared typecheck, Storybook, shared unit tests, visual comparison | not run: dormant |
| WebKit or another engine, a real screen reader | not run: only Chromium is available |

Not tried in this round: the small windows, dark and axe by hand (round 2 did, and the look did not change; the tests of the package
ask for them); 200 % text zoom and forced colours, which are phase 6; lists with hundreds of items.

## Earlier findings

| Finding of round 2 | State | Evidence |
|---|---|---|
| ARCH-030 | resolved | The sentence is there alone and beside other changes; the statement, what ends and the losses are compared together. Without either, 1 and 5 results fail |
| R2-01 | resolved | The scan and the random host: nothing of saving comes only after "Go on". With `described()` made inert, 5 results fail |
| R2-02 | resolved in F and P | The same; in P each of the two uses of it is guarded by a test of its own |
| R2-03 | resolved in R and F | The list with the details, before and after them; the scan has no false sentence. Without the fix 3 and 5 results fail |
| ARCH-031 | resolved | The project that was chosen last is compared; with the old order the new test fails |
| ARCH-032, ARCH-033 | resolved in the design | contracts/intents.md, both sentences; data-model.md, the known limit of row 8 |
| ARCH-034, R2-04 | no change, accepted | Known limit; note |
| R2-05 | resolved | form-states.test.mjs asks for the warning about a field that only Kiblet names |
| ARCH-029 | open, for phase 6 | see above |
| The time of the package check | resolved | 127 s here, 153 s in round 2 |
