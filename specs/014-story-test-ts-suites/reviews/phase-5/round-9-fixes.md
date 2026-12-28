# Phase 5 review round 9: fixes

Review: `round-9.md` (changes_requested, operator round at landing; the SonarCloud Quality Gate on 1e62c37 fails
on new_security_rating 2 from S4036 at `tooling/speckit/bin/story-suites.mjs:422`). OP-04 is a behaviour defect:
the script runs whichever `git` comes first on PATH. So it is fixed test-first.

## OP-04: red

Red commit: `a247c7a` (`test(014-story-test-ts-suites): phase 5 review round 9 red`), tests only. It adds three CLI
cases to `tooling/speckit/test/story-suites.test.mjs`. They follow `landing-record.test.mjs`: a `plantedGit()`
directory holds a `git` that only leaves a marker and exits 1, and `cliWithGit()` runs
`cli(argv, { gitBin })` in a `node --input-type=module -e` child.

- `CLI: a git found first on PATH is not the one run`: the script runs with the planted directory first on PATH.
  The planted git must not run, and the selection must print with exit 0. This case shows the defect itself. On
  the old code the planted git ran (`the git on PATH ran: rev-parse --show-toplevel`).
- `CLI: the injected git is the one run`: `cli` with `gitBin` set to the planted git. The marker must exist, the
  exit must be 2 (a git error, contracts/story-suites.md), and stdout must be empty.
- `CLI: without a git in the fixed locations it refuses with exit 2 and prints no selection`: `cli` with
  `gitBin: null`. The exit is 2, stdout is empty, and stderr is exactly
  `story-suites: git not found in /usr/bin, /usr/local/bin, /opt/homebrew/bin, /bin`. The contract has only 0 and 2.
  A missing git is a git error, so it is 2 here. In `landing-record.mjs` the same refusal is 1, but that script has
  its own exit contract.

The `cliWithGit` child checks for a `cli` export and exits 99 if there is none. On the old code the child failed
before reaching that check. The old script guard ran `realpathSync(process.argv[1])` on import, and under
`node -e` argv[1] is the first argument (here a JSON string), so the import threw ENOENT. That is a second defect
that the `cli` export needs fixed, not a module-load failure of the test file. The parent's assertions catch it:
exit 1 and no marker, not the exit 2 and marker it expects.

`red.sh 5 fix-9` recorded it: `"tests_only":true`, `"red":true`, `"recorded":true`, `"exit_code":1`,
`"tooling_tree":"9a2f30d4c5b9025374dec04e3dcc7613167d2610"`. Log: `red-fix-9.log`. The only failing file is
`tooling/speckit/test/story-suites.test.mjs exit 1 (assertion failures)`. In it exactly the three new cases fail
(`not ok 61`, `62`, `63`), all with `ERR_ASSERTION`. Every other node file and suite passes.

The first `red.sh 5 fix-9` attempt was stopped by my own background-task time limit (10 minutes; the run takes about
13). It left a worktree under the system temporary directory and a partial `red-fix-9.log`, and it recorded nothing
in `red-commits`. I removed that worktree (`git worktree remove --force`, then `git worktree prune`) and the
partial log, then ran `red.sh 5 fix-9` again on the same commit. That second run is the recorded one.

## Fix commit

- `d85dcf1` (`fix(speckit): run story-suites git from a fixed location, not PATH`). `story-suites.mjs` imports
  `GIT_LOCATIONS` from `route-implementer.mjs`, as `landing-record.mjs` and `profile-scorecard.mjs` do. The new
  exported `cli(argv, { gitBin = GIT_LOCATIONS.find(existsSync) ?? null })` passes the git to `main`. `main` refuses
  with `git not found in <dirs>` when the git is null and otherwise runs `execFileSync(gitBin, ...)`. `cli` keeps the
  old output and exit path: the JSON on stdout, or `story-suites: <message>` on stderr and exit 2. The script guard
  now catches a `realpathSync` error and treats it as "not invoked as a script", so importing the module under
  `node -e` with arguments no longer throws. `tdd-check.sh` already imports the module under `node -e` for
  `compileRed`/`moduleRed`/`countBase`. It passes the path in the environment and no argument, so it was not
  affected, and it still works.

Other PATH-resolved spawns: none in `story-suites.mjs`. Line 422 (now 426) was its only `child_process` call. The
test file still runs `execFileSync('git', ...)` to build fixture repositories (lines 157 and 192). That code is test
code, and SonarCloud listed no issue for it (round 9: S4036 at :422 was the only open issue). So it is unchanged.

Tested candidate: `d85dcf1`. On it:
- `pnpm lint` is clean, exit 0.
- `npm run -s test:scripts` passes, exit 0 (1381 tests, 1381 pass, 0 fail, 0 skipped, 0 todo: round 8's 1378 plus
  the three new cases).
- `node tooling/speckit/bin/sync-check.mjs` reports in sync, exit 0. `story-suites.mjs` and its test have no
  installed copies.
- `npm run -s hygiene` reports 0 findings, exit 0.

Whether the SonarCloud gate passes can only be seen on the PR after a push, and I did not push.

## Environment steps (R5-03)

None this round. The `node_modules` from round 8's `pnpm install --frozen-lockfile --offline` were still current
with the lockfile, which is unchanged since `a27d6ae`. I set no environment variable and changed no toolchain. The
only cleanup was removing the worktree left by the stopped red run, described above.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-04 | fixed: git runs from the first existing `GIT_LOCATIONS` entry (from `route-implementer.mjs`), never from PATH; none found is a clear refusal with exit 2; `cli(argv, { gitBin })` takes the binary for tests; the script guard no longer throws under `node -e` | `a247c7a`: `CLI: a git found first on PATH is not the one run`, `CLI: the injected git is the one run`, `CLI: without a git in the fixed locations it refuses with exit 2 and prints no selection` (`red-fix-9.log`) | `tooling/speckit/bin/story-suites.mjs` `main`, `cli` (`d85dcf1`); `tooling/speckit/test/story-suites.test.mjs` (`a247c7a`) |
