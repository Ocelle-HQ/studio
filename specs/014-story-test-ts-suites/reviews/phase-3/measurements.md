# Phase 3 measurements and probes

Environment for every entry below: 4 vCPU Linux cloud container, running as `root`, Node v22.23.5, pnpm 11.18.0 (the
repository's `packageManager`), cargo 1.98.1, svelte-check and vitest as locked, pnpm store and cargo cache warm,
2026-12-22. Paths are redacted (`<tmp>`, `<home>`); fixture paths are worktree-relative.

## T031: red evidence

Red commit `ec6012d` (tests only, plus this phase's `base.sha`), recorded by
`.specify/extensions/story/scripts/red.sh 3 phase`:
`"tests_only":true,"red":true,"recorded":true,"exit_code":1` (`red-phase.log`, 6 min 32 s). It was judged by the
runner of phase 2 (committed HEAD at the time), which has no selection: it ran the hand-run default, every suite
present. Suite results in `red-phase.log`: `node` exit 1, `contract` exit 0, `cargo` pass (the #62 flake did not
occur in this run), `mission-shell` exit 0. Each new test fails because the behaviour is missing:

| File (task) | Failing tests in `red-phase.log` | Why |
|---|---|---|
| `tooling/speckit/test/story-suites.test.mjs` (T027) | 1-57: every `select` case, the drift guard and the CLI cases | `story-suites.mjs` does not exist: each case fails its assertion "exports no select(paths, {testPathspec})" (the module is loaded with a caught dynamic import, so no load error escapes), and the CLI cases get node's exit 1 instead of 0 or 2 |
| `tooling/speckit/test/story-test-exit.test.mjs` (T028) | 75-84: uncovered files, empty selection, required suite with an absent root (four suites) or zero files, `STORY_TEST_SUITES` adding to the required set, the run-set log, the hand-run log of left-out suites | the runner ignores `STORY_TEST_UNCOVERED` (exit 0), runs the hand-run default with `STORY_TEST_REQUIRED` set or empty (unselected suites run: node's TAP output, or mission-shell exit 2 without its tools), and logs no run set |
| `tooling/speckit/test/tdd-check.test.mjs` (T029) | 13-17: one selection per check, `red.sh`'s range, the red test outside the selection, #62, the D3 setup overlay | the selecting stub sees `STORY_TEST_REQUIRED` unset ("stub: no selection", exit 2), so `red.sh` records nothing and every run is 2; the stub `pnpm install` sees the base commit's manifests in the base run (no overlay) |
| `tooling/speckit/test/story-test-fixtures.test.mjs` (T030) | 30-32: the three D3 fixtures | the base run has no setup overlay: `a.test.mjs` is SKIPPED for the missing package `yaml` (exit 2), and the exports type test gets TS2307 for `yaml` (exit 2) |
| `tooling/speckit/test/story-test-lists.test.mjs` | 2: every tooling test file in exactly one list | `story-suites.test.mjs` is not in `test:scripts` yet (T038; `package.json` is not a test file, so the red commit cannot list it) |
| `tooling/speckit/test/tdd-check.test.mjs` | 12: the runner's own tests under a parent flow environment | it runs `story-test-exit.test.mjs`, whose T028 tests fail as above. It is not a new test |

Two red tests were corrected in the green commit, each stricter or equal, never weaker:

- the D3 stub test in `tdd-check.test.mjs` asserted `status: pass` without recording its red commit; it now runs
  `red.sh` and asserts that the commit is recorded;
- the D3 fixture layout in `story-test-fixtures.test.mjs` promised every suite's root but had no node test file, so
  the exports case (the only one without `a.test.mjs`) got the correct exit 2 for a required `node` suite with no
  files; the layout now holds `scripts/fx.test.mjs`.

## Selection probe (the phase's independent test)

`node tooling/speckit/bin/story-suites.mjs --from <base.sha> --to HEAD --feature specs/014-story-test-ts-suites` at the
red commit prints all four suites, with the four changed `tooling/speckit/test/*.test.mjs` files as `shared` (the
story tooling is a shared input).

A mission-shell-only phase in a fixture main checkout that has every suite root (the mission-shell layout installed
offline from the store, a one-crate cargo workspace, one node and one contract test): one `logic` red commit, then the
green commit.

| Step | Time | Result |
|---|---|---|
| `red.sh 1 phase` | 7.7 s | exit 1, recorded |
| `tdd-check.sh 1` (red commit, final tests on base, HEAD) | 23.6 s | `pass`, `final_tests_on_base_exit` 1, `head_exit` 0 |

Each of the four logs (`red-phase.log`, `check-red-phase.log`, `check-final-tests-on-base.log`, `check-head.log`)
holds `story-test: run set: mission-shell (required: mission-shell)` and no `node`, `contract` or `cargo` line: cargo
and node did not run (SC-004 still holds for a mission-shell-only phase).

## Test lists after the green commit

| List | Time | Result |
|---|---|---|
| `pnpm test:scripts` (hygiene gate list, now with `story-suites.test.mjs`) | 37.8 s | 454 of 454 pass |
| `test:story-flow` files (`story-test-fixtures.test.mjs`, `story-test-worktree.test.mjs`) | 2 min 50 s | all pass after the layout correction above; the three D3 fixtures take 1 min 46 s together |

## Design notes for review

- **An empty selection is exit 2 even with `STORY_TEST_SUITES`.** The plan states the run set as
  `REQUIRED ∪ STORY_TEST_SUITES` and "an empty run set gives exit 2"; data-model.md "Selection" states "`suites` empty
  → run exit 2" and US3-6 "the selection is empty and the result is exit 2". The runner follows the stricter
  statement: a flow run whose `STORY_TEST_REQUIRED` is empty is 2 before any suite runs, so a caller's
  `STORY_TEST_SUITES` cannot turn a docs-only phase into evidence.
- **Deleted test files.** `select(paths, {testPathspec, deleted})` takes an optional `deleted` list: a deleted path
  still selects its owners, but a deleted test file is never `uncovered` or `svelte_only` (it cannot run). The CLI
  reads `git diff --name-status --no-renames`, so a rename is a deletion plus an addition.
- **Selection failure.** When `story-suites.mjs` fails (a git error), `tdd-check.sh` reports `unavailable` and
  `red.sh` prints `status: unavailable`, records nothing and exits 2.
- **The exports fixture** is a mission-shell type test of a self-referenced `exports` entry (`./v` moves from
  `src/v-a.ts` to `src/v-b.ts`). The test also imports a type from `yaml`, which the scaffold adds to mission-shell's
  dependencies: without the setup overlay the base run is 2 (TS2307), and without the restore it would type-check on
  base (0); with both it is red (TS2322, 1).
- **Fixture repositories that change a shared input** select all four suites, so they must hold every suite's root
  (an absent root is 2 by design); the D3 fixtures do.
