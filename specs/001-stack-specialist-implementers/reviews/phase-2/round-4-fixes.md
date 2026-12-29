# Phase 2 review round 4: fixes

This fix resolves both open landing-time operator rounds of phase 2: round 4 (L1-02) and round 3 (SonarCloud). Phase
2 has no `route.json` because it predates routing records. The orchestrator ran `route-implementer.mjs 2` without
`--record`, as `/ocelle-land` requires, and it printed `implementer-ivan`. No record was created.

Tested candidate: `6b0db4f4c5c3f72ae5cc757e1e1eccf008feabd5`. Red commit: `449b32de51a4b66860bf8f8a06748208cecc9258`
(`red-commits` label `fix-4`, `red-fix-4.log`). In that log, the three new behaviour tests fail on their assertions:
- the route.sh re-run exits 0 but leaves HEAD unchanged;
- the router with many slashes is killed by the 4 s timeout;
- the adversarial heading line takes about 3.6 s against a 500 ms budget.

The two tables that pin today's results pass at red, as intended: they guard that the rewrites keep the same
behaviour. The log has three other failures, all hygiene script tests: the exact-pin rule with a root Cargo.toml, the
repository scan exception, and the floating toolchain channel. The red commit adds tests only, so those three fail
in that detached worktree without this change. They pass in `npm run test:scripts` on the candidate. The approvals
rows `tdd-gap-phases-2-8` and `tdd-gap-merge-artifact-landing` cover the known red/green gaps.

## Round 4

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed | `phase 2 round 4 OP-01: after a refused commit, a re-run commits the record still missing from HEAD` in `tooling/speckit/test/route-implementer.test.mjs`. A temporary fixture repository has a refusing pre-commit hook. The first run exits 1 and leaves the record staged. The hook is removed, and the re-run must exit 0, print the line and make the one routing commit, with nothing left staged | `tooling/speckit/extensions/story/scripts/route.sh` and its installed copy `.specify/extensions/story/scripts/route.sh`: HEAD decides (`git cat-file -e HEAD:<record>`), not the working tree. The record is added and committed alone whenever HEAD lacks it. After the commit, HEAD must hold the record, or the script exits 1 before it prints anything. `contracts/route-cli.md` § `route.sh` now states this rule ("whenever HEAD does not hold it ... never exits 0 unless HEAD holds the record") |

## Round 3

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-01 | fixed | skipped: no behaviour change | `tooling/speckit/bin/route-implementer.mjs` `requireGit`: `GIT_LOCATIONS.map((p) => dirname(p))` |
| OP-02 | fixed | `phase 2 round 3 OP-02: a feature_directory of many slashes before a last character is refused in linear time`, plus the guard `phase 2 round 3 OP-02: trailing slashes of feature_directory are stripped as before (relative and absolute)` | `route-implementer.mjs`: `withoutTrailingSlashes` replaces `/\/+$/`. It is an index scan from the end, so it gives the same result in linear time |
| OP-03 | fixed | `phase 2 round 3 OP-03: an adversarial heading line is classified in linear time`, plus the table `phase 2 round 3 OP-03: the stack or general notes heading matches exactly the lines it matched before` (24 lines, the expected results taken from the old regex) | `tooling/speckit/bin/lib/profile-section.mjs` `SECTION_HEADING`: `/^## (?:Stack: [^\n\r\u2028\u2029]*(?:[\n\r\u2028\u2029]\s*)?\|General notes\s*)$/`. The first class and the terminator are disjoint, so nothing backtracks. It matches the same language: `.` is any character except a line terminator, and the old trailing `\s*` can add only a line terminator followed by whitespace |
| OP-04 | fixed | skipped: no behaviour change | `tooling/speckit/bin/lib/phase-paths.mjs` `topLevelDirs`: `// NOSONAR S4036: the binary is already resolved from a fixed location` on the `execFileSync` line. Both production callers pass a git from fixed locations: `route-implementer.mjs` uses `requireGit(gitBin)` and `review-plan.mjs` uses `GIT`. Only the unit test uses the default |

## Checks

Checks on the candidate:
- `npm run test:scripts`: 918/918 pass, 0 skipped.
- `npm run hygiene`: passes with 0 findings, and sync-check reports that the copies are in sync.
- `eslint tooling/speckit`: clean.

`research.md` still says that the record is committed "when the record was newly written". It is the decision record
from planning time, and this fix leaves it unchanged. The contract states the rule that is current now.
