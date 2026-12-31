---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 1e2176fbcfaf19fbc134d88d1018f21dae14dcc9
head: f794c1d2a920106bb282462bcdb2d5dfe2060a12
tdd_check: pass
lenses: [security, ci-perf, docs-hygiene]
---

# Phase 1 review, round 1

Candidate: `f794c1d` (HEAD `e3e3e43` adds only the tdd-check evidence under `reviews/phase-1/`, the same code).
Class governance-security; lenses security, ci-perf, docs-hygiene (`review-plan.mjs current`).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | tooling/speckit/bin/story-setup.sh:85-86; contracts/exit-mapping.md "Setup" row 2; plan.md D2 step 2; research.md R-02 | `--trust-lockfile` is added to the approved install command. pnpm 11.18's help describes it as skipping "the supply-chain verification step that re-applies minimumReleaseAge / trustPolicy to each lockfile entry". In every flow worktree, that switches off the repository's 14-day age gate (`pnpm-workspace.yaml:15`, docs/ci.md "Supply chain", #4) for the packages the commit's tests then load and run. The implementer measured why it was added, and I reproduced it: without the flag, a store miss contacts the registry or hangs. My probe without the flag, with the registry pointed at an unreachable address and `fetch-retries=0`, still hung for more than 60 s. With the flag it failed in 0.5 s with `ERR_PNPM_NO_OFFLINE_TARBALL` naming the package. So FR-006 (no network, a fast failure that names the package) and the supply-chain standard really conflict, and I found no fix inside the approved plan. The residual risk is small: offline only links packages already in the shared store, `--ignore-scripts` holds, and CI's install re-checks the lockfile before merge. Still, a store entry from an install that skipped the gate (another project that shares the per-user store) would be linked and run unchecked. Constitution IX says security standards are not relaxed without explicit operator approval, and `approvals.md` has no such approval. The approved contract also still names the command without the flag, so documented and actual semantics differ. | Escalate to the operator. Either the operator accepts `--trust-lockfile` in writing (a recorded gate row), and contracts/exit-mapping.md "Setup", plan D2 step 2 and research R-02 are amended to name it with the residual risk, or the operator picks another option. |
| R1-02 | blocking | tooling/speckit/bin/story-missing-hook.mjs:115, :133; plan.md D6; contracts/exit-mapping.md node/contract row | The hook ignores a missing bare package when the importer's URL is under `node_modules`. Neither D6 nor the contract has this condition, and it implements a weaker rule than FR-007: "a missing package ... whether the test file or a child process it starts reports it, including when the child's stderr is not echoed". Disposable probe with this candidate's runner: an installed package `libx` whose `index.js` requires an absent package non-optionally, and a test whose child (`stdio` all `ignore`) runs `require('libx')` and asserts exit 0. Result: `node: child.test.mjs exit 1 (assertion failures)`, so a missing package reads as red evidence, which is what US2 forbids. The reason for the change is real: D6 as written makes `scripts/bundle-budget.test.mjs` and `scripts/manifest-screen.test.mjs` exit 2 on an unchanged base (`ws`/`bufferutil`, `chokidar`/`fsevents`, `js-yaml`/`esprima`), which breaks FR-012 and SC-002. So this is a design conflict between D6 and FR-012 that the implementer settled alone. | Escalate to the operator. Either accept the importer condition with its residual case and write it into D6 and the contract's node/contract row, or adopt a stricter rule. Example of a stricter rule: log misses whose importer is inside `node_modules` separately, and make a file 2 when it exits non-zero and any miss was logged. A fixture like the probe above must give 2, the two unchanged files must still give 0, and the red test comes first (a `fix-1` red commit). |
| R1-03 | blocking | specs/014-story-test-ts-suites/approvals.md:7-16; triage/014-story-test-ts-suites.md:13 | `npm run hygiene` exits 1 on the candidate with 11 `private-repo-ref` findings. The same 11 appear at base `1e2176f` (checked in a disposable worktree), so phase 1 did not introduce them. The flagged lines are gate records that `record-gate.sh` wrote, which no phase task may edit. Still, constitution VII requires the hygiene gate to pass on every commit that lands, and a failing check blocks approval. | Operator or orchestrator decision, outside this phase's code: settle how the operator-record lines satisfy the `private-repo-ref` rule (record format or rule scope) so that `npm run hygiene` exits 0. Phase 1 needs no code change for this. |
| R1-04 | note | tooling/speckit/test/story-test-fixtures.test.mjs:250-276 (added in green `d0a2169`) | Constitution VIII: the fixture for the importer condition came with the green commit, not the red one. Its second half ("the same import by the test does count") would have failed on `ebaa4d5`, which had no hook. Its first half, the exclusion, is a guard that passes on any runner that has no hook. No test was weakened after the red commit (`git diff ebaa4d5..f794c1d` on test files only adds this case). | Whatever R1-02 decides, its behaviour change comes with its own red commit. |
| R1-05 | note | tooling/speckit/bin/story-setup.sh:85-86 | A commit's `.pnpmfile.mjs` runs during setup despite `--ignore-scripts`. Probe: a fixture with an empty lockfile, where the pnpmfile wrote a marker file, setup exit 0. This is not a lifecycle script, so FR-006 still holds, and the commit's tests run its code right after setup anyway. But plan D2 says the install "runs nothing". | Add `--ignore-pnpmfile` when the command is amended for R1-01. |
| R1-06 | note | tooling/speckit/bin/story-test.sh:63-67, :124, :157-158 | A suite in the run set with zero files reports `ran 0 of 0` and exit 0, and an empty run set exits 0. The contract's "Before any suite" says 2. Phase 1 lists SC-006 (node/contract) as covered, but none of its flows can reach this yet: the flow passes no `STORY_TEST_REQUIRED` until phase 3. | Make sure T036 (phase 3) covers zero files, an absent root and an empty run set with tests. |
| R1-07 | note | tooling/speckit/bin/story-test.sh:98 | The hook URL is built by escaping only `%`, space and `"`. A main checkout path containing `#` or `?` would give a broken `--import` URL. That fails closed: every file then reports `ERR_MODULE_NOT_FOUND` and gives 2. | Build it with `url.pathToFileURL`. |
| R1-08 | note | tooling/speckit/bin/story-setup.sh:53-61 | `resolve_pnpm` runs the `PATH` pnpm with version switching on, in a scratch project that names `STORY_PNPM_VERSION`. If that version were not cached, pnpm would download it. In the flow, the version is the main checkout's own `pnpm --version`, which has already switched to it (10.28 on `PATH` to 11.18 from the tools cache), so no download happens. That matches R-02 as measured in measurements.md "R-02". | None required. Consider failing when the tools cache has no entry for the version. |
| R1-09 | note | tooling/speckit/test/story-test-fixtures.test.mjs:405-407 | The worktree-location fixture needs `/dev/shm` on another filesystem than the temp directory. On other hosts it fails (it does not skip). That is acceptable for the flow-only list, but it is not portable. | Optional. |

## Contract fidelity

- **FR-006 / D2 setup.** The `packageManager` and `devEngines.packageManager` check runs before pnpm starts (`story-setup.sh:67-81`). Both fixtures assert that pnpm's tools cache stays empty with the proxy pointing nowhere. The install uses the main checkout's resolved 11.18 binary with `npm_config_manage_package_manager_versions=false`, the key verified and recorded under "R-02". `--ignore-scripts` holds: the postinstall fixture leaves no file. `cargo fetch --locked` is kept, and any failure is exit 2. The command differs from the contract by `--trust-lockfile` (R1-01).
- **R-02 (operator's question).** The `PATH` pnpm 10.28 switching to 11.18 via `packageManager` is handled as R-02 describes. `STORY_PNPM_VERSION` is the main checkout's `pnpm --version` (11.18 after the switch). Setup resolves that version's binary from the tools cache and checks that its `--version` matches. Setup never runs the 10.28 binary for the install (it would use the v10 store). See R1-08 for the remaining edge.
- **D1 / FR-009 / FR-017.** `story_run_tests_at` unsets every `STORY_TEST_*` except `STORY_TEST_SUITES`, plus `STORY_MISSING_LOG`, `STORY_MODULE_LOG`, `NODE_OPTIONS` and `NODE_PATH`. It exports `STORY_TOOLING` and `STORY_PNPM_VERSION`. `red.sh` and `tdd-check.sh` refuse dirty tooling with `unavailable`, and record `tooling_tree` and `tooling=<tree>`. Old two-field `red-commits` lines stay valid; this phase's own line is one, because the pre-feature `red.sh` recorded it. The `story_config` quote fix keeps the new commands' closing quote.
- **D2 location.** Same-device `mktemp -d` or a hidden sibling, and a `node_modules` ancestor gives 2. Both are tested with real filesystems.
- **D6 / FR-007.** ESM and CommonJS children with stderr discarded, a caught optional import, parallel isolation and SKIPPED = 2 are all implemented and tested. The importer condition is the exception (R1-02).
- **D7.** `node` and `contract` are split and run in parallel with per-file logs in file order.
- **D8 / FR-012.** `currentUsername()` goes through `forbiddenNames` with no extra names. The username is injectable only through `runChecks({ username })`, not through an environment variable. `HYGIENE_FORBIDDEN_NAMES` and the hygiene gate are unchanged. Security lens: no widening. A non-shared name is still flagged, which the injected test case shows.
- **D9 / FR-011.** The worktree reproduction runs the configured setup and test commands at the D2 location and asserts `ran 2 of 2`, no SKIPPED and exit 0.
- **D13 / FR-015.** The pure files are in `test:scripts`, the store-needing files in `test:story-flow`, and a list guard is added. `ci.yml` is unchanged.
- **FR-013.** sync-check exits 0, and the extension version went from 2.0.0 to 2.1.0.

## Test quality

The red commit `ebaa4d5` changes test files only, and `red-phase.log` plus measurements.md T009 attribute each new file's failures to the missing behaviour. For `check.test.mjs`, which the old runner skipped, the red was shown in the main checkout by name. `tdd-check.json` re-judged it with the new runner: exit 1 from the five new tooling files and the three contract `root` files, not from setup. The final tests on base exit 1 for the same files. In that run the #62 kitty-core flake also fired in cargo (`check-final-tests-on-base.log`), but the base exit does not depend on it. HEAD exits 0: node 30/30, contract 14/14, cargo pass, no SKIPPED. No test was weakened, skipped or deleted after the red commit. The changed `check.test.mjs` case at line 660 now expects `[]` under a shared account. That is looser for `root`, but it follows FR-012, and the injected `root` and non-shared cases pin both branches deterministically. The assertions check runner output and exit codes on real fixture repositories, not mocks. Gap: the residual FR-007 case in R1-02 has no test.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| tdd-check (`tdd-check.json`, automatic, not re-run: its `head` is the candidate) | f794c1d | pass (red `ebaa4d5` exit 1, base exit 1, head exit 0) |
| `pnpm test:scripts` | f794c1d (run at HEAD e3e3e43, same code) | pass, 322/322 |
| `pnpm test:story-flow` | f794c1d (same) | pass, 13/13 |
| `node --test scripts/contract/*.test.mjs` as `root` | f794c1d (same) | pass, 256/256 |
| `node tooling/speckit/bin/sync-check.mjs` | f794c1d (same) | pass |
| `npm run hygiene` | f794c1d (same) | **fail**, 11 `private-repo-ref` findings (R1-03); 11 at base `1e2176f` too |
| `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` | — | not run: phase 1 changes no Rust. The cargo suite's pass at HEAD is in tdd-check's `check-head.log` |
| `shellcheck` | — | not run: not installed here |
| Disposable probes (not committed): store miss without `--trust-lockfile` against an unreachable registry; an installed package missing a dependency in a silent child; a commit's `.pnpmfile.mjs` | f794c1d (same) | >60 s hang; exit 1 (R1-02); pnpmfile ran (R1-05) |

## Earlier findings

None: this is round 1.
