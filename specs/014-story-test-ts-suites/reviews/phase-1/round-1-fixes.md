# Phase 1 review round 1: fixes

Review: `round-1.md` (changes_requested). Operator decisions R1-01 and R1-02 (option a) are in the design files
(`4fb3317`, plan re-approved in `bc2bb57`): plan D2 and D6, contracts/exit-mapping.md "Setup" and "Hook records",
research R-02, data-model "Missing-package log".

Red commit: `c7066fb` (`test(014): phase 1 review round 1 red`, tests only). `red.sh 1 fix-1` recorded it with exit 1
(`red-fix-1.log`, `red-commits` line `fix-1`). The failures are the new cases, each for the missing behaviour: the
pnpmfile marker file exists, the needy-library and failing-library fixtures read 1, the empty run set and empty suites
read 0, the hook log holds bare names, and the `#`/`?` tooling path gives `ERR_MODULE_NOT_FOUND`.
`tdd-check.test.mjs` case 12 failed too, only because it re-runs `story-test-exit.test.mjs`. Cargo's
`kitty-core` `a_child_that_has_exited_beats_a_ready_future` also failed in that run: that is the known flake (#62),
and phase 1 changes no Rust.

Fix commit (tested candidate): `267a953`.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed (operator decision option a: `--trust-lockfile` stays, now in the contract, D2 and R-02) | `story-test-fixtures.test.mjs` "setup: a store miss is exit 2, fast, and the log names the missing package" (now a 30 s limit; it already passed, so this strengthens the test, not a red case) | `tooling/speckit/bin/story-setup.sh` |
| R1-02 | fixed (operator decision option a) | `story-test-fixtures.test.mjs`: "a silent child of a failing test loads a library whose required package is missing: exit 2", "a library's caught optional import in a failing test is exit 2, not 1"; D6's other two fixtures (a library's caught optional import in a passing test is 0, the test's own caught import is 2) are the existing case "an installed package's own caught optional import does not count; the same import by the test does"; `story-test-exit.test.mjs` "hook: each miss is one JSON record {package, in_node_modules}, with no importer path" | `tooling/speckit/bin/story-missing-hook.mjs`, `tooling/speckit/bin/story-test.sh` (`node_suite`) |
| R1-03 | deferred: the operator moved hygiene to `/ocelle-land`. It is outside this phase's code (the review's own required change), and this fix does not touch it | none | none |
| R1-04 | fixed: R1-02's behaviour change came with its own red commit `c7066fb` | see R1-02 | none |
| R1-05 | fixed | `story-test-fixtures.test.mjs` "setup: a commit's .pnpmfile.mjs and .pnpmfile.cjs do not run and leave no file" | `tooling/speckit/bin/story-setup.sh` (`--ignore-pnpmfile`) |
| R1-06 | fixed for the part phase 1's runner can reach: an empty run set gives 2, a suite in the run set that ran zero files gives 2, and `cargo` in the run set without `Cargo.toml` gives 2. The flow-driven cases (`STORY_TEST_REQUIRED`, uncovered, mission-shell root) stay with T036 in phase 3 | `story-test-exit.test.mjs`: "an empty run set is exit 2: STORY_TEST_ONLY naming no suite that is present", "an empty run set is exit 2: a hand run in a repository with no suite", "STORY_TEST_SUITES adding contract/node/cargo with no ... is exit 2, naming the suite" | `tooling/speckit/bin/story-test.sh` |
| R1-07 | fixed | `story-test-exit.test.mjs` "the hook loads from a tooling path containing #, ? and %" | `tooling/speckit/bin/story-test.sh` (`pathToFileURL`) |
| R1-08 | no change (the review asked for none) | none | none |
| R1-09 | no change (optional) | none | none |

Also in the red commit: the `quote()` helper in both test files now breaks `MODULE_NOT_FOUND` and `SyntaxError`
inside the text it quotes. The old `<...>` wrapping still matched the runner's pattern, so a failing case that quoted
runner output read as 2 instead of 1.

## Checks on `267a953`

| Command | Result |
|---|---|
| `pnpm test:scripts` | pass, 329/329 |
| `pnpm test:story-flow` | pass, 16/16 |
| `node --test scripts/contract/*.test.mjs` | pass, 256/256 |
| `node tooling/speckit/bin/sync-check.mjs` | pass |
| `story-test.sh` with `STORY_TEST_NODE_FILES` set to `scripts/bundle-budget.test.mjs scripts/manifest-screen.test.mjs` | both exit 0 (FR-012, SC-002) |
| `story-test.sh` (full) in the main checkout | node 30/30 and contract 14/14 exit 0; cargo 1, from the #62 `kitty-core` flake (passes on rerun, fails about 1 run in 3). A stale `kitty-stub` binary in the shared target directory also failed until it was rebuilt; see below |
| `shellcheck` | not run: not installed |

The red worktree run built `kitty-stub` into the shared `CARGO_TARGET_DIR` (`<main>/target`). After the worktree was
removed, the main checkout's `cargo test` reused that binary, and its `openapi` tests failed reading
`mission-status.routes.json`. After the `kitty-stub` sources were touched, they passed 9/9. This comes from D2's shared
target directory, not from this fix, and it is left for the next review round to decide on.
