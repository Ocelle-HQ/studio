# Phase 3 review round 1: fixes

Review: `round-1.md` (changes_requested). Red commit: `3ac78f1` (tests only). No code change: the reviewer found the
code correct, and the blocking findings asked only for tests. Tested candidate: `3ac78f1`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | `3ac78f1` (mutation red, see below) | `tooling/speckit/test/tdd-check.test.mjs`: "red.sh: a red commit that adds an uncovered test file ...", "tdd-check: a phase that adds an uncovered test file ...", "red.sh: a docs-only commit gives the runner an empty selection" (with and without the caller's `STORY_TEST_SUITES=node`), "tdd-check: a docs-only phase gives every run an empty selection ..." |
| R1-02 | fixed | `3ac78f1` (mutation red, see below) | `tooling/speckit/test/story-test-exit.test.mjs`: "flow: an empty selection with STORY_TEST_SUITES set is still exit 2 ..."; `tdd-check.test.mjs`: "red.sh: an unresolvable base.sha makes the selection fail ...", "tdd-check: an unresolvable base.sha makes the selection fail ..." |
| R1-03 | deferred: note only. Listing a mission-shell `test/**/*.spec.ts` in `svelte_only` changes the `svelte_only` definition in contracts/story-suites.md and data-model.md, which is a design change, not a cheap fix. It is left to the operator, as the review offers. | none | none |
| R1-04 | deferred: note only. A test that shows the pathspec widening needs a fixture whose manifest directory is named like pathspec magic, run through the D3 overlay and story-setup.sh restore. That is more than a cheap test-first change in this round. The risk is low (the review says so), and it is left for later hardening. | none | none |
| R1-05 | no change needed: rulings only. Design notes 1 and 3 now have tests (R1-02). | none | none |

## How the flow tests work (R1-01)

`realFixture()` uses the real `story-test.sh` as `test_command`, with no setup. Its base commit tracks a passing
`keep.test.mjs`. An uncovered file and an empty selection stop the runner before any suite, so these tests need no
workspace. The tests check the runner's own log lines in `red-phase.log` and the `check-*.log` files:

- `story-test: uncovered test file: apps/storybook/tests/a.spec.ts` must appear, or `story-test: unusable: empty
  selection` must appear;
- no `story-test: hand run:` line and no `story-test: run set:` line may appear;
- the result must be exit 2 (red.sh `exit_code` 2, `recorded` false and no `red-commits`; tdd-check `head_exit` 2
  and the red commit's `exit_code` 2, and for the uncovered case `final_tests_on_base_exit` 2).

If the flow left `STORY_TEST_REQUIRED` unset, the runner would make a hand run, run `keep.test.mjs` and pass.

## Red evidence

`red.sh 3 fix-1` on `3ac78f1` gave `"red":false,"recorded":false,"exit_code":0` (log `red-fix-1.log`; run set: all
four suites, because the phase changes `tooling/speckit/**`; no failure, and the #62 cargo flake did not occur). This
is expected. The new tests check behaviour that already exists and that the reviewer's probes P1, P3 and P4 confirmed,
so they cannot fail on the current code. No `fix-1` line was recorded in `red-commits`.

The red evidence is a set of mutation runs instead. I ran them in a disposable worktree of `6f8aed9` with the new
test files copied in, and removed it afterwards. Each mutation was applied to both the `tooling/speckit` copy and the
installed `.specify` copy, because the fixtures copy `.specify/extensions/story`. The table gives the `node --test`
results.

| Mutation | File run | Result | Failing tests |
|---|---|---|---|
| The reviewer's mutation: `story_run_tests_at` always exports `STORY_TEST_UNCOVERED=""` and leaves out `STORY_TEST_REQUIRED` when the selection is empty | `tdd-check.test.mjs` | 19 pass, 5 fail | both uncovered tests, both red.sh docs-only tests, the tdd-check docs-only test |
| Only `STORY_TEST_UNCOVERED=""` | `tdd-check.test.mjs` | 22 pass, 2 fail | red.sh uncovered, tdd-check uncovered |
| Only `STORY_TEST_REQUIRED` left out when empty | `tdd-check.test.mjs` | 21 pass, 3 fail | both red.sh docs-only tests, the tdd-check docs-only test |
| A selection failure falls through: red.sh prints its message to stderr and goes on; tdd-check does not emit | `tdd-check.test.mjs` | 22 pass, 2 fail | red.sh unresolvable base.sha, tdd-check unresolvable base.sha |
| Runner: the empty-selection check moved after the `STORY_TEST_SUITES` union | `story-test-exit.test.mjs` | 84 pass, 1 fail | "flow: an empty selection with STORY_TEST_SUITES set is still exit 2 ..." |
| Same runner mutation | `tdd-check.test.mjs` | 21 pass, 3 fail | the red.sh docs-only test with `STORY_TEST_SUITES=node`, the tdd-check docs-only test (caller `STORY_TEST_SUITES=node`), and the existing nested-run test |

The tdd-check final-tests-on-base check gives the automatic proof as well. On phase 3's base (`46d672a`) the flow
passes no selection, so the new flow tests fail there.

## Checks run on the candidate `3ac78f1`

| Command | Result |
|---|---|
| `pnpm test:scripts` | pass, 462/462 |
| `node tooling/speckit/bin/sync-check.mjs` | in sync |
| `node scripts/check-hygiene.mjs` | 17 `private-repo-ref` findings, the same gate and acceptance record lines that the operator's `hygiene-deferral` (`3e50484`) covers. No new finding. |
| `npx eslint --max-warnings 0` on the two changed test files | pass |
| `red.sh 3 fix-1` | exit 0, not red (see above). All four suites passed, and #62 did not occur. |
| `pnpm test:story-flow` | not re-run: neither of its files (`story-test-worktree.test.mjs`, `story-test-fixtures.test.mjs`) and no code changed in this round |
