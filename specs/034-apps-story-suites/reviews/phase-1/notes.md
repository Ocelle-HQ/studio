# Phase 1 notes

Environment: the Linux cloud session (4 cores, Node v22.24.0, pnpm 11.18.0), 2027-01-02. Paths are
worktree-relative; temporary directories are `<tmp>`.

## T001 precondition (checked before the red commit, on HEAD a33fc62d)

- `git merge-base --is-ancestor 191b6a26 HEAD` exits 0. Merge commit 5d16b0ce has parents df527f9e and 191b6a26
  (`main-merge` accept row of `approvals.md`). No merge was made in this phase.
- `tooling/speckit/bin/story-suites.mjs`: `SUITES = ['node', 'contract', 'cargo', 'mission-shell', 'mission-ui']`;
  `BROWSER_SUITES = ['mission-ui']` exists.
- `tooling/speckit/bin/story-test.sh`: `KNOWN=(node contract cargo mission-shell mission-ui)`.

For the record only (032's selection, as it stands on `main` at 5d16b0ce):

- Selection keys printed by `story-suites.mjs`: `suites`, `uncovered`, `shared`, `browser` (`{"mission-ui": [...],
  "mission-shell": [...]}`), `browser_not_selected`, `gates`.
- Skip variable `STORY_TEST_BROWSER_SKIPPED`: newline-separated `<package><TAB><reason>` lines, package `mission-ui`
  or `mission-shell`, reason `source-only` or `shared input only` (regex
  `^(mission-ui|mission-shell)\t(source-only|shared input only)$`; a malformed line is 2). For a required
  `mission-ui` it names, no tool runs and the suite is 2 (`story-test.sh` L155, L270-286 at 5d16b0ce).
- Plan D2's one-mechanism condition is not met: that variable differs from 034's `STORY_TEST_SHARED_ONLY` in unit,
  condition and outcome (tasks.md T001). `STORY_TEST_SHARED_ONLY` stays as data-model.md "Runner environment" defines
  it; `STORY_TEST_BROWSER_SKIPPED` is not touched by this phase.

## Red run

`red.sh 1 phase` on 48ef4126: `"tests_only": true`, `"red": true`, exit 1. The first attempt stopped in setup
(`ERR_PNPM_NO_OFFLINE_TARBALL`: the shared pnpm store was empty in this session); after `pnpm fetch` filled the store
the run completed. Failing files: `story-ts-map.test.mjs` (the module does not exist), `story-test-exit.test.mjs`
(the three `tools.logic.problems` cases), `story-test-lists.test.mjs` (`story-ts-map.mjs` is not in the runner's files),
`sync-check.test.mjs` (the new test file is in no `package.json` list until the green commit) and `tdd-check.test.mjs`
case 9 (it runs the runner's own tests, which hold the red cases).

## SC-003: mission-shell entries before and after the move

A differential run (the runner at 48ef4126 against the green runner, the same stub svelte-check and vitest, seven
fixtures: passing; test-located diagnostic and failed assertion; tool exit 3 with a source TS2307 and zero tests; no
report; an unparsable report with tool exit 5; a file-level import error with no reporter record; tool exit 3 with an
unhandled error) gave the same exit, the same mission-shell log lines and byte-equal result files once
`tools.logic.problems` is removed. The problems recorded: none, none, `["no tests ran"]`, `["no report"]`,
`["report could not be parsed", "tool exit 5"]`, none, `["tool exit 3"]`.

## test:scripts timing (plan D12)

- After (green commit, main checkout): `pnpm test:scripts` 151 s wall (1948 tests, all pass).
- The phase's own additions: `story-ts-map.test.mjs` 0.15 s; the three new `story-test-exit.test.mjs` cases 0.6 s
  together. Total addition under 1 s, inside the mission's 20 s budget.
- Before: a run of the base commit's list in a detached worktree without `node_modules` took 131 s, with 33 failures
  from the missing install, so it is not a like-for-like figure. The additions' own times above are the measured
  delta.
