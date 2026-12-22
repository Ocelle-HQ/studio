# Phase 2 measurements and probes

Environment for every entry below: 4 vCPU Linux cloud container, running as `root`, Node v22.23.5, pnpm 11.18.0 (the
repository's `packageManager`), svelte-check and vitest 4.1.11 as locked, pnpm store and cargo cache warm,
2026-12-22. Paths are redacted (`<tmp>`, `<repo>`).

## T023: red evidence

Red commit `6025f4f` (tests only), recorded by `.specify/extensions/story/scripts/red.sh 2 phase`:
`"tests_only":true,"red":true,"recorded":true,"exit_code":1` (`red-phase.log`, 3 min 50 s). It was judged by the
runner of phase 1 (the bootstrapping note in tasks.md), which has no `mission-shell` suite. Each new test fails
because that suite is missing:

| File (task) | Failing tests in `red-phase.log` | Why |
|---|---|---|
| `tooling/speckit/test/story-test-exit.test.mjs` (T020) | 22-54: every mission-shell mapping case with the stub tools, and `STORY_TEST_SUITES=mission-shell` with no `packages/mission-shell` | the runner names no `mission-shell` suite: "empty run set" (a fixture with only `packages/mission-shell`), "unknown suite 'mission-shell'", or no result file, so the tool exits and entries are absent |
| `tooling/speckit/test/story-test-fixtures.test.mjs` (T021, T022) | 16-23: the real-tool cases in the installed mission-shell layout; 24-25: SC-001 logic red and type test red through `red.sh` and `tdd-check`; 26: the US1-8 helper red commit | "empty run set (no suite to run)": `red.sh` reports `"tests_only":true,"red":false,"exit_code":2`. Setup succeeded in every fixture, and the US1-8 commit was already tests-only through T019a's `test_pathspec` entry |
| `tooling/speckit/test/tdd-check.test.mjs` | 12: the runner's own tests under a parent flow environment | it runs `story-test-exit.test.mjs`, whose 33 new tests fail as above. It is not a new test |

The cargo leg of that run reported `test result: FAILED` for `supervisor::tests::a_child_that_has_exited_beats_a_ready_future`
(`crates/kitty-core`), the known flake #62. It was recorded and left alone. The node leg's exit 1 alone makes the commit
red.

## Machine output forms (D5, probed in a mission-shell layout fixture)

- svelte-check `--output machine-verbose`: one `<ms> START "<abs package dir>"` line, then one JSON object per
  diagnostic (`type`, `filename`, `start`, `end`, `message`, `code`, and for svelte warnings `source`), then
  `<ms> COMPLETED <n> FILES <e> ERRORS <w> WARNINGS <f> FILES_WITH_PROBLEMS`. `filename` is relative to the package
  (`test/types.test.ts`), so the runner makes it worktree-relative by prefixing the package path. The codes were 2305
  (missing export), 2307 (relative and package import, "Cannot find module '<spec>' or its corresponding type
  declarations."), 2322 (type mismatch) and 1109 (a source syntax error). A layout without a `.svelte` file gets a
  `WARNING` 100001 on `tsconfig.json`, which `--fail-on-warnings` counts, so the fixtures carry `src/Hello.svelte`.
- vitest `run --project logic --reporter=json --outputFile=<tmp>`: a failed expectation is a file `failed` with one
  `failed` assertion and an empty `message`. A relative import that does not resolve is a file `failed` with 0
  assertions and "Cannot find module '../../src/core/nope' imported from <abs importer>". A missing package gives
  "Cannot find package '<name>' imported from <abs importer>". No test files gives exit 1 with a report of
  `numTotalTests` 0, and a file with no tests gives "No test suite found in file <abs>". `testResults[].name` is
  absolute; the runner makes it worktree-relative and writes no absolute path to the result file.

## T026: focused mission-shell run (SC-004, under 60 s)

At commit `7458a42`, in one fresh detached worktree of this repository (created with `git worktree add` on the main
checkout's filesystem, as `story_run_tests_at` does):

| Step | Time | Result |
|---|---|---|
| `story-setup.sh` (offline pnpm install from the store, then `cargo fetch --locked`) | 2.8 s | exit 0 |
| `STORY_TEST_ONLY=mission-shell story-test.sh` (svelte-check, then vitest `logic`, 14 files) | 8.7 s | exit 0 |
| setup plus suite | 11.5 s | under 60 s |

In the main checkout, the same focused run took 8.5 s (exit 0). It wrote a result file with the `svelte_check` and
`logic` tools at exit 0 and 14 worktree-relative `logic` file entries.

A mission-shell-only `tdd-check` on a fixture repository (the mission-shell layout with the repository's manifests and
lockfile, and the story extension installed; one `logic` red commit and a green commit, no scaffold): `red.sh` took
6.8 s (exit 1, recorded), and `tdd-check.sh` took 20.0 s for its three worktrees (red commit, final tests on base,
HEAD). Each worktree ran setup plus the `mission-shell` suite, the only suite present. The result was status `pass`,
`final_tests_on_base_exit` 1 and `head_exit` 0. The SC-001 fixture tests in `test:story-flow`, which run `red.sh` and
`tdd-check` together, took 26.5 s (logic red) and 27.7 s (type test red).

Until phase 3 wires the selection, a phase in this repository still runs every suite present (hand-run default), so a
real mission-shell phase pays for node, contract and cargo as well.
