---
phase: 6
round: 2
reviewer: reviewer-renata
verdict: approved
base: eb57b1e7b0b75a4129479a8d452c3d3c255fd416
head: 6affb11fa2c5d35c015e3486363806fdac765806
tdd_check: pass
lenses: [security, lit, frontend, a11y, visual, ci-perf, docs-hygiene]
architecture_receipt: architecture-2.json
architecture_digest: sha256:38fc4b3653580a9ae537eda881326b5cf8073fed1fc8e0ecb90f8a6d4d3e23cd
---

# Phase 6 review, round 2

The commits after 63dca02c02d83e2d8f98a3c684ce0b4680200973, up to `head`, change only files under `reviews/`. "Tried" means: in
Chromium, on this code. `review-plan.mjs phase 6` asks for five lenses; `frontend` and `visual` are kept from round 1.

## Findings

No blocking finding. T070, the one blocking finding of round 1, is done.

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R2-01 | note | docs-hygiene | docs-hygiene | specs/030-kiblet-rules-screens/reviews/phase-6/final-checks.md | The results agree with the logs that I was given, but the file does not say that these logs are not in the repository, and no log names the commit that it ran on. So a later reader has only the statement. I repeated nine of the checks on `head` (below). | None. The landing pass repeats the checks after the merge of main, and CI runs them. |
| ARCH-037 | note | contract-fidelity | architecture | specs/030-kiblet-rules-screens/contracts/manifest-check.md | Andy's note: the manifest rule of this mission and the one on main exclude each other. | Nothing in this phase. In the landing pass the operator is asked before the merge is resolved. |
| ARCH-040 | note | visual | architecture | packages/studio-rules/src/logic/form.ts, `WIDTHS` and `ROOM` | Andy's note: the estimate is a little too small for O, Q and W. He saw one made-up name cut off by 5 pixels without a line, near a window of 562 pixels. The comment "each is at least what Schibsted Grotesk needs" is not exact. | Not needed for the merge. When form.ts is changed next: Andy's remedy, a `ROOM` of about 181 and 562 instead of 578 in the test. |

## How I looked at it

**The new tests, against eight changes to the code.** Seven were caught:

| Change | Result |
|---|---|
| The tile is scrolled for the pointer too | the new test of reflow fails (in round 1 nothing did) |
| The line "Chosen: ..." is always there | "a usual name and the two priorities" fails (in round 1 nothing did) |
| The line is never there for a long name | 3 tests of conditions fail |
| The old rule is added: only above 22 characters | the new test of conditions fails |
| The room is 230 instead of 187 | 1 test of conditions and 1 of form fail |
| A character that is not ASCII counts 1 instead of 2 | 1 test of conditions and 1 of form fail |
| No line in narrow fields with a short name | "200 % text at 390 pixels" fails |
| An emoji is counted as its two halves | passes. Harmless: the line is then there more often |

**`mayNotFit()`, tried with 23 names**, each at 1280, 620, 578, 562, 390 and 320 pixels, with text at 100 % and at 200 %: empty, one
space, a zero-width space, a control character, a right-to-left override, a tab, a row of spaces, a line break, emoji of several
characters, flags, combining accents, Hebrew, Arabic, Cyrillic, half of a surrogate pair, HTML, wide capitals, and 5,000 letters.
No name was cut off without the line, and the words of the line were always those of the option. A hidden character is counted by the
words of its mark, which is what the field shows. Empty text gives no line at 1280. The priority was right in each case too.

**A locked field, tried at 390.** With the save out both fields are disabled; the chosen words and the line stay as they were.

**Names that fit and have the line.** There are some, such as `infrastructure (public)` at 1280 pixels (158 of 246). The old limit
showed it there as well. component-gaps.md says so, and it fits what the operator accepted: "where the name may not fit".

## Contract fidelity

- **T070 is met.** final-checks.md names the commit, each active gate as passed or not run, the three proof legs of gates that the
  mission added or gave new plants, the output for SC-009 and the four exceptions with scope, reason and end, as in plan.md.
- **final-checks.md is true as far as I can see.** All 21 rows of results.tsv have exit code 0, and times and numbers of tests agree
  with the logs. The rows "not run" are right: no Rust file changed, and no plant or gate command of the legs that were left out. In the whole
  mission the script `test:scripts`, which the gate `hygiene` runs, got one more test file; all its 1658 tests ran. What only CI
  can show is called not measured.
- **SC-009.** I ran the command against the local `origin/main` at bcfcbd2: no output, exit 0. The file names 191b6a2, which is the
  main of the remote now; I did not fetch it.
- **The order of round 1 was kept:** fixes, then T070 and the documents, then only evidence.
- **The phase as a whole.** Since round 1 the workflow, the plants, the schema, the scripts, the events and the intents did not
  change, so what round 1 says about them stands. `mayNotFit()` is a pure function in `logic/`, without DOM or I/O. The line is still
  hidden from screen readers, which have the name from the field.
- **Scope and public repository.** Only files of the tasks and the folder of the feature. All 15 commits are signed off. No private path
  in the new files.

## Test quality

- **Red first.** In `red-fix-1.log` exactly two tests fail, both by an assertion and for the missing behaviour. The other two new
  tests are guards and pass there; round-1-fixes.md says so, and the table above shows that they can fail.
- No test file changed after the red commit 290b9d9. None is skipped, focused or marked as to do.
- The test of the width measures the text in the page and compares it with the room of the field. It also asks that some names are
  cut off, so it cannot pass with nothing to look at.

## Checks run

In a clean clone of 6affb11fa2c5d35c015e3486363806fdac765806, Node 22.24.0 (CI pins 22.22.2), 4 cores, Chromium 159.0.8154.112.

| Command | Result |
|---|---|
| `pnpm --filter @ocelle/studio-rules check` | pass, **124 s (goal 150)**: types, 830 logic tests, 12 layout tests, 851 other browser tests, 0 skipped |
| `pnpm lint`, `lint:styles`, `lint:no-io`, `lint:data-driven` | pass |
| `pnpm manifest:check`, `pnpm test:terminology`, `pnpm hygiene` | pass; hygiene ran before this file was written |
| `gate-proof.mjs coverage`; `node --test scripts/gate-proof/gate-proof.test.mjs` | pass; pass, 89 tests |
| `architecture-check.sh phase-status 6` | no blocking finding, none for the operator |
| `tdd-check.sh 6` | not run by me. The committed `tdd-check.json` says `pass` for 63dca02, the same code: both red commits 1, final tests on base 1, head 0 |
| `test:scripts`, `contract:check`, `test:contract`, `vendor:check`, `test:no-io`, `test:data-driven`, mission-shell, `supply-chain --online`, the proof legs `studio-rules`, `manifest` and `stylelint` | not run by me. I only compared final-checks.md with their logs |
| The other proof legs, `test:story-flow`, `test:scripts:dormant` | not run |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | not run: no Rust or Cargo file changed |
| Shared typecheck, Storybook, shared unit tests, visual comparison | not run: dormant |
| CI: the install of the browser, its start on the runner, the times | not run: no CI run of this commit was looked at |
| WebKit or another engine, a real screen reader | not run: only Chromium is available |
| `verdict.sh 6` on this file | not run: it judges committed files, and the orchestrator commits this one |

## Earlier findings

| Finding of round 1 | State | Evidence |
|---|---|---|
| R1-01 | resolved | T070 is ticked, no task is open, and final-checks.md has its results |
| R1-02 | resolved | The new test of reflow fails without `:focus-visible` |
| R1-03 | resolved | The new test of conditions fails with the line always shown |
| R1-04 | no change, accepted | For the message of the squash commit |
| R1-05 | resolved | docs/ci.md: 26 jobs and 16 installs, as counted in round 1 |
| ARCH-036 | resolved | The names of round 1 have the line; the small rest is ARCH-040 |
| ARCH-037 | open, for the landing pass | see above |
| ARCH-038 | resolved | plan.md, D7: a tile that is higher than the window fills it |
| ARCH-039 | resolved | handover.md is gone, and nothing outside `reviews/` names it |
