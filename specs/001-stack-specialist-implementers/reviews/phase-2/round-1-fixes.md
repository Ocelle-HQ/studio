# Phase 2 review round 1: fixes

Tested candidate: `b1aeda5e7f3f4d2003dfe4ad8f9c5e933c9d2c71`. Red commit: `f190e00bf838f518a84035980fb57bc136803cbd`
(`red-commits` label `fix-1`, `red-fix-1.log`). In that log, four of the five new tests fail on their assertions: the
fake PATH git breaks `git ls-tree`, `route()` does not throw without git, and the symlinked record paths route with
exit 0. The fifth test passes at red because it guards that a real phase directory still records. The operator chose
to fix the notes R1-02, R1-03 and R1-04 in this round and to leave R1-05 as it is.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | disputed: environmental gap accepted by the operator (tdd-gap), fails at base too; no code change | none (environmental) | - |
| R1-02 | fixed | `R1-02: the router never runs a git from PATH: a failing git first on PATH does not change the routing` in `tooling/speckit/test/route-implementer.test.mjs` | `tooling/speckit/bin/route-implementer.mjs`: `route()` passes its git from the fixed locations to `topLevelDirs`, so every git the router runs comes from them. The header comment states this and says that `route.sh` uses the caller's git. `tooling/speckit/bin/lib/phase-paths.mjs` `topLevelDirs(root, gitBin = 'git')` takes the git to run |
| R1-03 | fixed | `R1-03: a missing git is its own refusal in either mode, never profile_section null or "differs from HEAD"` | `route-implementer.mjs`: `requireGit` refuses with "git not found in ..." before the tree listing. `agentAtHead` re-throws a `Refusal` and returns `null` only when `git show` fails. `route()` takes a `gitBin` option, which the test uses to simulate a missing git |
| R1-04 | fixed | `R1-04: a symlinked reviews/phase-N or reviews directory pointing outside the feature is refused, nothing written there`, `R1-04: a route.json that is a symlink outside the feature (existing or dangling) is refused, nothing written`, and the guard `R1-04: a real reviews/phase-N directory inside the feature still records` | `route-implementer.mjs` `confineRecord`: in both modes, the deepest existing part of the record path is resolved with `realpath` and must lie inside the feature directory. Otherwise the run is refused with "... resolves outside <feature>". The record is created with flag `wx`. This is a refusal that `contracts/route-cli.md` does not list yet |
| R1-05 | deferred: note, the operator keeps it as it is (it follows the contract's wording; scope-check flags the untracked record later) | - | - |

Checks on the candidate: `node --test` on `route-implementer`, `phase-paths`, `scope-check` and
`studio-story-workflow` 96/96. `npm run test:scripts` 391/391, 0 skipped. `npm run hygiene` passes with 0 findings,
and sync-check is in sync. eslint on the three changed files is clean. In this main checkout, the full
`story-test.sh` also fails in `scripts/contract/{check,cli,update}.test.mjs` (61, 2 and 1 failures), because the
sandbox account name occurs in a committed fixture. These counts are the same at `73656c3`. It also fails in
`crates/kitty-stub/tests/openapi.rs` (3 tests), because a generated `mission-status.routes.json` is missing in this
checkout. That test passes in a clean worktree. This round changes none of these files.
