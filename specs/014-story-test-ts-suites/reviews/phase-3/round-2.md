---
phase: 3
round: 2
reviewer: reviewer-renata
verdict: approved
base: 46d672a020ddb98c05284f8f3147256360412c57
head: 975f47e1493f5025b1842a8248e833c1dd578b10
tdd_check: pass
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 3 review, round 2

Candidate under test: `3ac78f1` (tests only). `9d392ec` adds the fix note and its evidence, and `975f47e` adds the
red/green check's output. Both change only `specs/014-story-test-ts-suites/reviews/phase-3/`, so the code and tests
at HEAD are the candidate's. Since round 1 (`6f8aed9`), the only change outside the review directory is
`tooling/speckit/test/tdd-check.test.mjs` (+114) and `tooling/speckit/test/story-test-exit.test.mjs` (+13). No
script, runner or doc changed. Change class `governance-security`; lenses security, ci-perf, docs-hygiene
(`review-plan.mjs current`).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | note | reviews/phase-3/check-head-review-r2-run1.log:8043-8066 | My first `tdd-check.sh 3` at HEAD gave `status: fail`, `head_exit` 1. The one failure was `kitty-core` `supervisor::tests::a_child_that_has_exited_beats_a_ready_future` ("round 0: the ready future beat the exit"), which is the #62 flake. I had run `pnpm test:scripts` at the same time, so the machine was under load. The phase touches no file under `crates/`. The flow did what US4-1 asks: it reported `fail`, named the test and did not retry. I ran it once more with nothing else running, and it passed (`tdd-check.json`). Both runs are committed: the failing HEAD log as `check-head-review-r2-run1.log`, the passing one as the `check-*.log` files. | None for this phase. #62 is op 004's to fix. |
| R2-02 | note | commit `3ac78f1` | The commit is titled "review round 1 red", but it is not red. `red.sh 3 fix-1` exited 0 and nothing was recorded, which is correct. The fix note says so. | None. |
| R2-03 | note | round-1 R1-03; plan.md:249 vs spec.md:352-353 | R1-03 stays a note. No tracked `packages/mission-shell/test/**/*.spec.ts` exists today (`git ls-files` finds 0), so nothing goes unrun now. It also fails closed for red evidence. The plan and spec still disagree in wording, though. **Recommend the operator settles it in one line at landing:** either the plan's D4 "every `*.spec.ts`" is narrowed to match the spec, or `svelte_only` is widened. This is a wording decision, not a defect in this phase. | Operator: settle the wording at landing (optional). |
| R2-04 | note | round-1 R1-04 | R1-04 does not need the operator. The paths come from the phase's own commits, both sides would widen the same way, and `story-setup.sh` already refuses absolute and `..` paths. `--literal-pathspecs` hardening belongs in the backlog. | None (backlog hardening). |

## Contract fidelity

Nothing changed since round 1 (`git diff 6f8aed9 3ac78f1 -- . ':(exclude)tooling/speckit/test'` is empty), so the
round-1 contract analysis still applies unchanged. The new tests now hold the flow to the fail-closed rules that
round 1 found untested:

- US3-4: `story_run_tests_at` passes the selection's `uncovered` list to the runner;
- US3-6: an empty selection reaches the runner as `STORY_TEST_REQUIRED` set and empty;
- design note 1: `STORY_TEST_SUITES` cannot turn an empty selection into evidence;
- design note 3: a failed selection is `unavailable`.

### Lenses

- **security:** the flow's fail-closed paths now each have a test that fails if the path fails open (mutations
  below). The clean environment, the caller-variable stripping and the overlay checks are unchanged from round 1.
- **ci-perf:** CI is unchanged. `test:scripts` gains 8 tests (462 in 47 s here, up from 454 in 33.8 s in round 1).
  The extra time is mostly machine variance: the new fixtures stop before any suite runs.
- **docs-hygiene:** no doc changed. The fix note is accurate against what I reproduced. `npm run hygiene` still gives
  only the 17 `private-repo-ref` findings on gate and acceptance record lines, which the operator's
  `hygiene-deferral` (`3e50484`) defers. The committed logs hold no machine path (the only `/home`-like text is a
  test name about CI roots).

## Test quality

- **Is the red evidence adequate?** Yes. R1-01 and R1-02 were findings that branches had no test, not that the code
  behaved wrongly. Round 1 found the code correct (probes P1, P3, P4). The fix skill (step 3) handles such findings
  with tests in the fix, not with a `red.sh fix-<k>` entry. Constitution VIII asks for red first on *behaviour
  changes*, and this round changes none. A `fix-1` red was therefore not required, and it could not have been red.
  The automatic check covers the "final tests on base" side: `final_tests_on_base_exit` 1. That number is for the
  whole phase, though, so on its own it does not show that the *new* tests can fail. The fix note's mutation runs
  supply that evidence, and I reproduced them myself instead of trusting the note. I used a disposable worktree of
  `3ac78f1`, patched both the `tooling/speckit` copy and the installed `.specify` copy, then removed it:
  1. **My round-1 mutation:** `story_run_tests_at` exports `STORY_TEST_UNCOVERED=""` and leaves out
     `STORY_TEST_REQUIRED` when the selection is empty. `tdd-check.test.mjs` gave 19 pass and 5 fail: both
     uncovered tests and all three docs-only tests. Each failed on `expected: 2, actual: 0`. That is the fail-open
     itself (a hand run or a node run passing on `keep.test.mjs`), not a setup error.
  2. **Selection failure falls through:** red.sh prints to stderr and goes on, and tdd-check skips the
     `unavailable` emit. Both unresolvable-`base.sha` tests failed. red.sh failed on `expected 2, actual 0`;
     tdd-check failed on `expected 'unavailable', actual 'fail'`.
  3. **Runner:** the empty-selection check moved after the `STORY_TEST_SUITES` union. The new `story-test-exit`
     test failed (1 of the 2 matching tests). The two `STORY_TEST_SUITES=node` docs-only flow tests in
     `tdd-check.test.mjs` also failed.

  These are the mutations the fix note lists, with the same failing tests.
- **Weakened tests:** none. The only test changes since red `ec6012d` are round 1's two (both accepted there) and
  these additions. No assertion was removed.
- **Form:** no `skip`/`only`, no conditional assertions. Each test asserts the exit code, `recorded`/`red-commits`,
  the runner's own log line (`uncovered test file: <path>` or `unusable: empty selection`) and that no `run set:` or
  `hand run:` line appeared. The unresolvable-base tests also assert that no log was written and that `--strict`
  exits 1 on `unavailable`.

## Checks run

All checks ran on the working tree at HEAD `975f47e`, whose code and tests equal the candidate `3ac78f1`.

| Command | Candidate | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 3` (run 1) | `975f47e` | **fail**, `head_exit` 1: the #62 kitty-core supervisor flake under load from a parallel `pnpm test:scripts` (R2-01). Log: `check-head-review-r2-run1.log`. |
| `.specify/extensions/story/scripts/tdd-check.sh 3` (run 2, nothing else running) | `975f47e` | **pass**: red `ec6012d` exit 1, base 1, head 0, no problems (`tdd-check.json`, `check-*.log`) |
| `pnpm test:scripts` | `975f47e` | pass, 462/462, 47 s |
| `pnpm test:story-flow` | `975f47e` | pass, 33/33, 2 min 43 s |
| `npm run hygiene` | `975f47e` | `sync-check` in sync. `check-hygiene` gives 17 `private-repo-ref` findings, all covered by `hygiene-deferral` (`3e50484`). No other finding. |
| `npx eslint --max-warnings 0` on the two changed test files | `975f47e` | pass |
| Mutations 1-3 above (disposable worktree of `3ac78f1`, removed) | `3ac78f1` | the new tests fail under each mutation, as listed |
| `shellcheck` | — | not run: not installed here, and not a project check |

## Earlier findings

- **R1-01 (blocking): resolved.** Flow-level tests in `tdd-check.test.mjs` cover red.sh and tdd-check with an
  uncovered file, and with an empty selection with and without the caller's `STORY_TEST_SUITES`. They fail under the
  round-1 mutation: 5 tests (mutation 1).
- **R1-02 (blocking): resolved.** The tests are:
  - `story-test-exit.test.mjs` "flow: an empty selection with STORY_TEST_SUITES set is still exit 2", which checks
    exit 2, that no override is honoured and that no suite runs;
  - red.sh and tdd-check with an unresolvable `base.sha`, which check `unavailable`, exit 2 and no `red-commits`.

  They fail under mutations 2 and 3.
- **R1-03, R1-04 (notes):** deferred by the implementer, and the skill allows deferring notes. See R2-03: R1-03
  goes to the operator only as an optional wording decision. See R2-04: R1-04 does not go to the operator.
- **R1-05 (note):** rulings only, and nothing was needed. Design notes 1 and 3 now have tests.
