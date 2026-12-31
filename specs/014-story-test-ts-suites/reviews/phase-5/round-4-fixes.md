# Phase 5 review round 4: fixes

Review: `round-4.md` (changes_requested, operator round at landing after the main merge). OP-01 is a test rule that
contradicts this mission's `test:story-flow` list, so it is a behaviour defect of the check. It is fixed test-first.
The rule now lives in a pure helper, `unlistedTests` in `tooling/speckit/bin/sync-check.mjs`. The repository check
calls it, and so does a fixture case in which one file is named in neither list.

The fix procedure's step 3 says a finding that a test is weak is strengthened in the fix commit, with no red commit.
This finding is the other way round: the test is too strict, and the operator asked for a red commit. The new
behaviour is in source (the helper), so the red commit is tests only, as step 3 requires for behaviour defects.

Red commit: `521664e` (`test(014-story-test-ts-suites): phase 5 review round 4 red`), recorded by
`red.sh 5 fix-4` as `fix-4` in `red-commits` (`"red":true`, `"recorded":true`, exit 1). Log: `red-fix-4.log`. On that
commit, exactly two tests fail, both on the assertion `sync-check.mjs exports unlistedTests`: the repository check
and the fixture case. Every other suite passes. The test file binds the helper through a namespace import of
`sync-check.mjs`. A named import of an export that does not exist yet would be a module error, which `story-test.sh`
reports as exit 2 and not as red. A first attempt that imported a new module was rejected for that reason (exit 2,
not recorded) and amended before it was recorded.

Fix commit (tested candidate): `dc8dd8d`. On it, `npm run -s test:scripts` passes (1327 tests, 0 failed).
`node tooling/speckit/bin/sync-check.mjs` is in sync: no canonical source under `tooling/speckit/extensions`,
`workflows` or `governance` changed, so there were no installed copies to sync. `npm run -s hygiene` reports 0 findings.

The rule's test name and message now say `test:scripts or test:story-flow`. A file named in neither list still fails:
the fixture case expects `[c, d]` for a file only in `test:scripts:dormant` and a file in no list. It also expects a
file to be flagged when `test:story-flow` is missing. `story-test-lists.test.mjs` and its exactly-one rule are
unchanged.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed: every tracked `tooling/speckit/test/*.test.mjs` must be named in `test:scripts` or `test:story-flow`, through the pure helper `unlistedTests`; a file in neither list still fails | `521664e`: `unlistedTests flags a file named in neither test:scripts nor test:story-flow, and only that file`, plus the renamed repository check (`red-fix-4.log`) | `tooling/speckit/test/sync-check.test.mjs`, `tooling/speckit/bin/sync-check.mjs` (`dc8dd8d`) |
