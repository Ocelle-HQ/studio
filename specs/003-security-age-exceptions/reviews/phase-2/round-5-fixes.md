# Phase 2, review round 5: fixes

Review: [round-5.md](round-5.md). Red commit `044706d` contains the red tests and one line of test wiring: the new
test file `scripts/supply-chain/pnpm-lock-reader.test.mjs` is imported by `scripts/supply-chain/index.js`, which
`scripts/hygiene/entry-points.test.mjs` requires. `red.sh 2 fix-5` ran on it and gave `"red": true, "exit_code": 1`,
but `"tests_only": false, "recorded": false`, because `index.js` is not in `test_pathspec` (log
[red-fix-5.log](red-fix-5.log)). So `red-commits` has no `fix-5` line. An earlier `red.sh 2 fix-5` run recorded the
same tests without the `index.js` line (`fce75e7`). That commit failed only the entry-points test in addition, and was
then amended to `044706d`. Because `fce75e7` is no longer on the branch, its `red-commits` line was not kept. The
history was not rewritten further to get a recorded line. This is the same red/green tooling gap as R5-N1 and R2-02:
an `index.js` entry point for a new test file is test wiring that `test_pathspec` does not cover.

What `red-fix-5.log` shows at `044706d`: the three timing tests of `pnpm-lock-reader.test.mjs` fail for the right
reason (`took 11275 ms (bound 1000 ms)` and similar). The other failures are the known `yaml`-less clean-worktree
failures (`cargo-pins`, `operator-id`, `rust-toolchain`). That run skips `security-age-exception.test.mjs` ("Cannot find
package 'yaml'"). For R5-02, [red-fix-5-checkout.log](red-fix-5-checkout.log) runs both files by hand in the installed
checkout at `044706d` (exit 1). The new hygiene test fails on the empty workspace (`""`), and the three timing tests
fail at about 11 s against a 1 s bound.

Code commits: `cb1c03e` (the fix), `b9679c0` (the timing test imports `performance` from `node:perf_hooks` for ESLint's
`no-undef`; the assertions are unchanged), and `52d8e61` (the SonarCloud changes under operator decision (a)).
`52d8e61` is the tested candidate.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R5-02 | fixed. `securityAgeExceptionFindings` keeps a `parsed` flag. Only a parse failure, which is already reported as "not YAML", skips `checkWorkspaceAgreement`. A missing file and a valid document that is `null` (empty, comments only, `---` only) are both checked, and give `age override: minimumReleaseAge is undefined, not 20160`. `check.mjs` is unchanged: by contracts/cli.md § check.mjs it runs `validateEntries` only, and the hygiene gate owns the workspace checks. | `scripts/hygiene/security-age-exception.test.mjs`: "an empty, comment-only or missing pnpm-workspace.yaml is an age override (minimumReleaseAge missing)" (cases `''`, `'\n'`, a commented key, `---` plus a comment, and no file). Red commit `044706d`, red-fix-5-checkout.log | scripts/check-hygiene.mjs (`securityAgeExceptionFindings`) |
| R5-01 | fixed. (1) exceptions.mjs:273, test-first: the top-level lockfile line is now cut by `cutBefore(line, ':')`. That is `indexOf` after the last line terminator, which gives the same result as `line.replace(/:.*$/, '')` in linear time: a 160 000-character line takes under 1 ms where it took about 11 s. (2) The other 8 issues, under operator decision (a) relayed by the orchestrator, with behaviour-preserving changes: check.mjs:323 sorts with an explicit compare function that gives the default order (S2871); osv.mjs:59 uses a loop bounded by the queue length (S2189); osv.mjs:96 rejects with an `Error` (S6671); check.mjs:132 and :233 use `Number.NaN` (S7773); exceptions.mjs:492 drops the `=== undefined` test that the JSDoc rules out (S3403); exceptions.mjs:171 uses `\s*(\S.*\|[^\S\n\r\u2028\u2029])$` in place of `\s*(.+)$`, and :258 (`bare`) uses `cutBefore(v, '(')` in place of `/\(.*$/` (S8786). These 8 have no red test, because no behaviour changes, and the existing tests pass unchanged. Before committing, a fuzz in a scratch script (not committed) compared the old and new forms on 10^6 random strings made of `:`, `(`, operators, digits, spaces, NBSP and every line terminator, and on the sort of mixed arrays: every result was identical. | `scripts/supply-chain/pnpm-lock-reader.test.mjs`: three timing tests (a line of 160 000 colons ending in `\r`, U+2028 or U+2029 read within 1 s, with the closure still correct), and one test that pins the section names the former regex produced (it passes at red and at the fix). Red commit `044706d`, red-fix-5.log and red-fix-5-checkout.log | scripts/supply-chain/exceptions.mjs (`cutBefore`, `readPnpmLock`, `bare`, `comparators`, `validateEntries`); scripts/supply-chain/check.mjs; scripts/supply-chain/osv.mjs |
| R5-03 | deferred: the operator accepted this at round 3 (operator-accepted.md). It is tooling, not this phase's code (clean worktree without `yaml`, base without the new modules). | none | reviews/phase-2/tdd-check.json |
| R5-N1 | no change (note). This round has the same gap again; see the paragraphs above. | none | none |

## Checks on the tested candidate `52d8e61`

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | up to date |
| `pnpm hygiene` | 0 findings |
| `pnpm test:scripts` | pass, 555/555 |
| `pnpm lint` | pass (exit 0) |
| `node --test scripts/supply-chain scripts/gate-proof scripts/hygiene` | pass, 458/458 |
| `node scripts/gate-proof.mjs leg --gate hygiene` | pass: `hygiene proven (clean 0, planted 1)`, 137 s |
| `node scripts/gate-proof.mjs leg --gate supply-chain` | pass: `supply-chain proven (clean 0, planted 1)`, 1.9 s |
| `node scripts/gate-proof.mjs coverage` | ok |
| `node scripts/supply-chain/check.mjs` (offline) | pass: `0 entries, no offline defect` |
