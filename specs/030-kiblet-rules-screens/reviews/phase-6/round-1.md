---
phase: 6
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: eb57b1e7b0b75a4129479a8d452c3d3c255fd416
head: 7ae19efaf57bdb4b09ad54e6d5f20ecee52d107a
tdd_check: pass
lenses: [security, lit, frontend, a11y, visual, ci-perf, docs-hygiene]
architecture_receipt: architecture-1.json
architecture_digest: sha256:35637fb0ab785dfc843eda3a4aeb805844f662a2a518ed64861131ff770d2ed4
---

# Phase 6 review, round 1

The code under review is that of 9294461f203aa561e7927e68a0fdb01cabd24a9b. The commits after it, up to `head`, change only files
under `reviews/`. "Tried" means: in Chromium, on this code.

## Findings

One blocking finding: the last task of the phase is not done. No defect of the screens, of their tests or of the gate blocks.

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | scope | docs-hygiene | specs/030-kiblet-rules-screens/tasks.md:240 | T070 is open, on purpose: it needs the last commit. The phase cannot be complete without it: `units.sh` refuses an open task. The order matters, too. `verdict.sh` ignores only `reviews/`, the gate rows of approvals.md and the run records. A tick in tasks.md, a change of plan.md or the removal of handover.md after an approval makes that approval stale. | In this order: the fixes; then one commit with T070 ticked, handover.md removed (ARCH-039) and the half sentence in D7 (ARCH-038); the checks of T070 at that commit; their results, the commit, the output for SC-009 and the four exceptions in a file in `reviews/phase-6/`; then the architect, `tdd-check.sh 6` and round 2. After that only files in `reviews/` and gate rows. |
| R1-02 | note | test-quality | a11y | packages/studio-rules/src/elements/studio-rules-screen/studio-rules-screen.ts:107 | No test holds the half of the rule that is about the pointer ("nothing may move under it"). Tried: without the condition `:focus-visible`, reflow.test.mjs and focus.test.mjs pass. The code is right. | One test: at 320 x 256 a tile that is half below the window; the mouse goes down on it; its place is the same, and it opens when the mouse goes up. |
| R1-03 | note | test-quality | visual | packages/studio-rules/src/elements/studio-rules-screen/form-parts.ts:45 | No test holds that "Chosen: ..." is away where the name fits, which is what the operator accepted. Tried: with the line always shown, conditions, form and form-states pass. | With ARCH-036: assert that the line is not visible for `docs-site (public)` at 1280 pixels, and is visible for a wide name of up to 22 characters. |
| ARCH-036 | note | visual | architecture | form-parts.ts:217, docs/design/rules/component-gaps.md:50 | Andy's note: the line is missing for some names that the field does cut off. Measured here, it is not only about rare names: at 320 pixels the field has room for 184 px and no line is there, and `DOCUMENTATION (public)` needs 197, `HOMEMADE-DOCS (public)` 203, and 22 times "n" 205. At 620 the room is 207, at 1280 it is 246. | For the project: a limit of 19, where a capital, "m" and "w" count as 1.5 and a character that is not Latin as 2. By the measured widths this covers each name that I measured; not tried in the code. The two known priorities need no line (the longer one needs 147 px), so leave them out of the count. |
| ARCH-037 | note | contract-fidelity | architecture | specs/030-kiblet-rules-screens/contracts/manifest-check.md | Andy's note: the manifest rule of this mission and the one on main exclude each other. | Nothing in this phase. In the landing pass the operator is asked before the merge is resolved. |
| ARCH-038 | note | docs-hygiene | architecture | specs/030-kiblet-rules-screens/plan.md, D7 | Andy's note: the test accepts a tile that is higher than the window; the plan does not say so. The test is right: such a tile must fill the window. | Half a sentence in D7, see R1-01. |
| ARCH-039 | note | docs-hygiene | architecture | specs/030-kiblet-rules-screens/handover.md | Andy's note: handover.md is still there, and the results for T070 are not in the repository. Nothing else links to handover.md. | See R1-01. |
| R1-05 | note | docs-hygiene | ci-perf | docs/ci.md:237 and :239, "Run budget per change" | The table still counts without the new gate: "24: 11 gates, 11 proof legs" and "12 frozen installs (6 gates, 6 legs)". Counted in ci.yml now: 26 jobs (12 gates, 12 legs, `proof`, `all`) and 16 installs (8 gates, 8 legs). The installs were two too few before this phase. | Write 26 with 12 and 12, and 16 with 8 and 8, and that one gate and one leg also fetch a browser. With the other fixes of this round. |
| R1-04 | note | docs-hygiene | docs-hygiene | the messages of all eight commits of the phase | The trailer `Co-Authored-By` names the model and its version. The commits on main have only the name of the tool there. No file of the phase names a model. | Nothing in the files. The message of the squash commit on main takes the short form. |

Nothing else stands in the way of T070: each of its checks that I ran passes (below), and the command for SC-009 prints nothing.

## How I looked at it

**Fourteen changes to the code**, each against the test files that should notice it. Twelve were caught:

| Change | Result |
|---|---|
| The tile is not scrolled into view | reflow, "the mosaic", fails |
| The tile is scrolled for the pointer too | **passes** (R1-02) |
| The line "Chosen: ..." is gone | 3 tests of conditions fail |
| It is there only for long names; only in narrow fields; or names the first option | 1, 2 and 1 tests of conditions fail |
| It is always there | **passes** (R1-03) |
| A rejection is sent twice | 2 tests of intents fail |
| A save does not leave the element (`composed: false`) | 2 tests of intents fail |
| Changing the tab sends an event | 2 tests of intents fail |
| A notice has no frame in forced colours | conditions, "warnings, marks and tags", fails |
| A mark of a hidden character has no frame | the same test fails |
| Two fields beside each other by pixels, not by the size of the text | 200 % text at 900 fails |
| A tab fades with reduced motion | "nothing moves" fails |

**Tiles, tried at 320 x 256.** Mouse down on a tile that is half below the window moves nothing, and the tile opens. After Escape the
focus is on the same tile and all of it is in view. Tab and Shift+Tab bring the next and the previous one wholly into view. When a
tile above goes away with new data, the focus and the place in the window stay. Nothing scrolls sideways. In a modal there are no
tiles, so the new code does nothing there; reflow.test.mjs asks for the whole box of each control of the modals.

**"Chosen: ...", tried at 390.** The words were those of the option in every case: a name with a zero-width space and a control
character (both named in words), a name from right to left, while the save is out (the field is locked), a project that is gone,
locked and after a refusal ("(not in the list any more)"), and a priority that the screen does not know. Without any project there is
no field and no line. It says nothing about saving or public projects that the field does not say. A screen reader does not get it
twice.

## Contract fidelity

| Claim | State |
|---|---|
| FR-013, SC-002, contracts/intents.md | Each row has a case, both ways of a row that has two; the whole list of what was sent is compared, with `bubbles`, `composed` and `cancelable`. The names are compared with the manifest |
| FR-028, SC-006, 320 x 256 | The mosaic with a message, the longest modal, the confirmation and three states of the form; every control is found in the page and must be reached |
| 200 % text, forced colours, reduced motion, 10,000 characters, 50 of each | Tested in the page; the measures of text and motion have a counter-test |
| contracts/ci-gate.md | Job, matrix, browser step, `all.needs`, schema and three plants agree with it |
| FR-033, SC-009 | `gates/dormant.json` and the paths of FR-032 are unchanged |

- **ci.yml.** Only additions. The gate step and the browser step of the job have no condition; the one in the proof leg runs only for
  the entry that sets `browser`. `contents: read`, no secret, pinned actions. No limit or step of another gate changed. A missing
  browser throws, and an empty list of tests ends with 1. The dormant gates are still named as not run.
- **Documents.** docs/ci.md, README.md and docs/design/rules/README.md say what the code does, and name what is not checked: the bytes
  of the browser, pixels, other engines, a screen reader, and times in CI. Two places are not right: one sentence of
  component-gaps.md (ARCH-036) and two numbers in the budget table of docs/ci.md (R1-05).
  The rows of component-gaps.md about frames in forced colours and about the select are right; the others I did not compare again.
- **Public repository.** No private path, address or talk in the diff or in the four logs; example data is made up. See R1-04.
- **Scope.** Only the files that the tasks name, and the folder of the feature. All commits are signed off.

## Test quality

- **Red first.** In `red-phase.log` the tests of the gate fail, two of large text, two of very long data and the mosaic at 320 x 256,
  for the missing behaviour. The others are guards, and the red commit says so. No test file changed after it.
- **R3-01 of phase 5** is done: the test for questions counts its cases, and a press on a disabled control is an error, with a test.
- The comparison of pictures in forced colours is between two pictures of the same run, never with a stored one.
- No test is skipped, focused or marked as to do.

## Checks run

In a clean clone of 7ae19efaf57bdb4b09ad54e6d5f20ecee52d107a, 4 cores, Chromium 159.0.8154.112.

| Command | Result |
|---|---|
| `pnpm --filter @ocelle/studio-rules check` | pass, **125 s (goal 150)**: types, 829 logic tests, 12 layout tests, 848 other browser tests, 0 skipped |
| `pnpm lint`, `lint:styles`, `lint:no-io`, `lint:data-driven` | pass |
| `pnpm manifest:check`, `pnpm hygiene`, `pnpm test:terminology` | pass; hygiene ran before this file was written |
| `node --test scripts/gate-proof/gate-proof.test.mjs` | pass, 89 tests |
| `pnpm test:scripts` | pass, 1658 tests, 0 skipped |
| `node scripts/gate-proof.mjs coverage` | pass |
| The command of SC-009, in the repository | prints nothing, exit 0, against the local `origin/main` |
| `architecture-check.sh phase-status 6` | no blocking finding, none for the operator |
| `tdd-check.sh 6` | not run by me. The committed `tdd-check.json` says `pass` for 9294461, the same code: red commit 1, final tests on base 1, head 0 |
| `gate-proof.mjs leg --gate studio-rules` | not run by me. The architect's receipt has it for the same code: 165 s, clean run 0, each of the three plants fails with its token |
| The other proof legs, `pnpm vendor:check`, `pnpm contract:check`, `pnpm test:contract`, `supply-chain --online` | not run |
| `pnpm test:no-io`, `pnpm test:data-driven`, the checks of mission-shell | not run |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run: no Rust or Cargo file changed |
| Shared typecheck, Storybook, shared unit tests, visual comparison | not run: dormant |
| CI: the install of the browser, its start on the runner, the times | not run: no CI run of this commit was looked at |
| WebKit or another engine, a real screen reader | not run: only Chromium is available |
| `verdict.sh 6` on this file | not run: it judges committed files, and the orchestrator commits this one |

## Earlier findings

This is the first round of the phase. Left for it by phase 5:

| Finding | State | Evidence |
|---|---|---|
| R3-01 | resolved | new-state.test.mjs compares the number of cases; screen.mjs refuses a disabled control |
| ARCH-029 | resolved | plan.md names the modules, and the paths of T067 have them |
| ARCH-035 | resolved | data-model.md names it as a known limit |
