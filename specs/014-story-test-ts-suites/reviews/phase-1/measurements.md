# Phase 1 measurements and probes

Environment for every entry below: 4 vCPU Linux cloud container, running as `root`, Node v22.23.5, the pnpm on `PATH`
is 10.28.0 and switches itself to 11.18.0 (the repository's `packageManager`) from its tools cache, pnpm store and
cargo cache warm, 2026-12-21. Paths are redacted (`<tmp>`, `<home>`, `<repo>`).

## T009: red evidence

Red commit `ebaa4d5` (tests only), recorded by `.specify/extensions/story/scripts/red.sh 1 phase`:
`"tests_only":true,"red":true,"recorded":true,"exit_code":1` (`red-phase.log`, 1 min 15 s). It was judged by
today's runner and setup (cargo fetch only, no Node install), as the tasks' bootstrapping note says. Each new test
file reports its own failing assertions for the missing behaviour:

| File (task) | Failing tests in `red-phase.log` | Why |
|---|---|---|
| `tooling/speckit/test/story-test-exit.test.mjs` (T005) | 1-12: `STORY_TEST_NODE_FILES` with each of the four flow variables, the file filter, `STORY_TEST_ONLY` dropping a required suite, `STORY_TEST_ONLY` restricting and logged, node and contract as separate suites, `STORY_TEST_SUITES` logged, the caller's `NODE_OPTIONS` preload, `test_command` and `setup_command` with `STORY_TOOLING` | the runner has none of these guards, no `contract` suite, no per-file lines; the configured commands ignore `STORY_TOOLING` |
| `tooling/speckit/test/story-test-fixtures.test.mjs` (T003, T004) | 1-4: setup store miss, `packageManager` and `devEngines.packageManager` naming pnpm 10.0.0, `postinstall` (`story-setup.sh: No such file or directory`, 127); 5-6: `story_run_tests_at` with `TMPDIR` on another filesystem (the worktree landed on that filesystem) and with a `node_modules` ancestor (exit 0, the tests ran); 7-11: ESM child, CommonJS child, caught optional import, two files in parallel, SKIPPED file (the old runner gave 0, or skipped the file) | `story-setup.sh`, the worktree location rule, the hook and the SKIPPED-is-2 rule do not exist |
| `tooling/speckit/test/story-test-lists.test.mjs` (T008) | 1-3: `test:story-flow` exists; every tooling test file in exactly one list; the flow-only list | `test:story-flow` does not exist and the new files are in no list |
| `tooling/speckit/test/story-test-worktree.test.mjs` (T002) | 1: "setup did not install yaml into the worktree" | the configured setup is cargo fetch only (#63) |
| `tooling/speckit/test/tdd-check.test.mjs` (T001, T006) | 3-8: dirty tooling (modified, staged, untracked) for `tdd-check.sh` and `red.sh`; 9: `tooling=<tree>` on the `red-commits` line; 10: `tooling_tree` in `tdd-check.json`; 11: the caller's `STORY_TEST_ONLY`, `STORY_TEST_NODE_FILES`, `NODE_OPTIONS` reached the runs (`stub only=node files=a.test.mjs options=--no-warnings tooling=`); 12: `story-test-exit.test.mjs` under a parent flow environment exits 1 | the clean-tooling check, `tooling_tree` and the clean environment do not exist; 10 also stopped on `tdd-check.sh` exiting under `set -e` when `review-plan.mjs current` fails (fixed in T014) |
| `tooling/speckit/test/lib/story-env.mjs` (T001) | helper, no tests of its own | used by every child spawn of the files above |

`story-test-exit.test.mjs` tests 13-14 (the spawn guard: its self-test and the scan of every tracked `*.test.mjs`)
pass on the red commit. They are a guard (plan D6, PLAN-FRESH-1-008): no existing test drops `NODE_OPTIONS` today,
so there is nothing for them to find; they fail as soon as one does.

`scripts/contract/check.test.mjs` (T007) is SKIPPED in `red-phase.log`: today's runner skips it because the red
worktree has no Node dependencies (that is #63 itself). Its red was shown in the main checkout (dependencies
installed) at the red commit, `node --test --test-name-pattern='OS username|shared account root|non-shared'
scripts/contract/check.test.mjs`: all three fail on the missing behaviour, under `root`:

- "the current OS username (read at run time) ... unless it is a shared account": `['hygiene','hygiene']`, expected `[]`;
- "under the shared account root, fixture text containing the word root is not flagged": `['hygiene','hygiene']`,
  expected `[]`;
- "a non-shared account name present in fixture text is still flagged": the positive control (text without the
  name) gave `['hygiene']`, expected `[]`: the injected `username` was ignored and the run-time `root` was flagged.

`tdd-check` re-judges the red commit with the new runner and setup, where `check.test.mjs` runs.

## R-02: the pnpm switch key, verified against pnpm 11.18

Probe: a scratch project whose `packageManager` names `pnpm@10.0.0`, with `HOME`, `XDG_DATA_HOME` and `PNPM_HOME`
in a scratch directory and the proxy variables pointing at `127.0.0.1:9`.

- No key: `pnpm install --frozen-lockfile --offline` switched: `.tools/pnpm/10.0.0_tmp_*` appeared in the scratch
  tools cache and `pnpm --version` printed `10.0.0`. `--offline` does not stop the switch.
- `--config.manage-package-manager-versions=false` on the command line: honoured by `install` (no tools entry,
  "Done ... using pnpm v10.28.0", the `PATH` pnpm itself), but not by `--version`, which still printed `10.0.0`.
- `--manage-package-manager-versions=false` and `--no-manage-package-manager-versions`: "Unknown option".
- `npm_config_manage_package_manager_versions=false` in the environment: honoured (no tools entry, no switch). pnpm
  sets exactly this variable for the child it starts after a switch.
- `pnpm_config_manage_package_manager_versions=false`, `COREPACK_ENABLE_STRICT=0`, `--config.pm-on-fail=ignore`,
  `--config.pm-on-fail=error`: not honoured (the tools entry appeared).

So the key is `manage-package-manager-versions`; `story-setup.sh` passes it as
`npm_config_manage_package_manager_versions=false`. Switching off alone is not enough here: the `PATH` pnpm is
10.28.0, and run without a switch it would use the v10 store, which holds none of the workspace's packages. So
`story-setup.sh` runs the main checkout's resolved binary: a scratch project naming `pnpm@<STORY_PNPM_VERSION>`
runs `command -v pnpm` as a script (`--config.verify-deps-before-run=false`, nothing installed), which prints
`<home>/.local/share/pnpm/.tools/pnpm/11.18.0/bin/pnpm` (0.66 s); its `--version` must equal `STORY_PNPM_VERSION`.
`pnpm exec` was rejected for this: it runs an install first, lifecycle scripts included.

The `packageManager` and `devEngines.packageManager` check runs before any pnpm starts; its fixtures assert that the
scratch tools cache stays empty.

### `--trust-lockfile` (not in the plan's command; flagged for review)

pnpm 11.18 re-verifies every lockfile entry against its supply-chain policy (`minimumReleaseAge`) during
`install --frozen-lockfile --offline`, and asks the registry for the metadata it does not have cached:

- store miss, network reachable: `ERR_PNPM_FETCH_404 GET https://registry.npmjs.org/<package>` (a registry request
  despite `--offline`; the proxy variables pointing nowhere did not stop it in this container);
- store miss, no network (`unshare -n`): pnpm retried for more than 120 s (killed by `timeout`);
- the same with `--trust-lockfile`, no network: `ERR_PNPM_NO_OFFLINE_TARBALL ... story-fixture-absent-1.0.0.tgz`,
  exit 1 in 0.7 s, the package named.
- The repository's own install in a fresh worktree with no network (`unshare -n`), without `--trust-lockfile`: exit 0
  in 1.4 s (its metadata is cached).

FR-006 forbids a network fallback and needs the store miss named, so `story-setup.sh` adds `--trust-lockfile`.
Offline, it can only link packages already in the store; the lockfile's supply-chain policy is still checked by CI's
install and by the main checkout's own installs. This is a security-relevant addition to the plan's command
(contracts/exit-mapping.md "Setup"), for the security lens and the operator to confirm.

## Missing-package hook: an installed package's own optional imports

With the hook counting every bare miss, the `node` suite on this branch gave 2 for two unchanged files:
`scripts/bundle-budget.test.mjs` (`bufferutil`, `fsevents`) and `scripts/manifest-screen.test.mjs` (`esprima`,
`fsevents`): optional imports that `ws`, `chokidar`/`rollup` and `js-yaml` try and catch inside `node_modules` on
every clean install. That would break FR-012 and SC-002 (exit 0 on an unchanged base). The hook therefore counts a
miss only when the importer is outside every `node_modules` directory (the test file, the code under test, a child's
entry or `-e` code), which still covers FR-007's cases: a test's own caught optional import, ESM and CommonJS
children with stderr discarded. A fixture pins both sides (`story-test-fixtures.test.mjs`, "an installed package's
own caught optional import does not count; the same import by the test does"). Flagged for review: plan D6 does not
state this importer condition.

## T019: setup and suites in a fresh flow worktree (SC-003)

Commit `d0a2169` (phase 1 green). Worktrees made by `story_worktree_dir`, the location rule `story_run_tests_at`
uses (D2): `mktemp -d` under `<tmp>`, on the main checkout's device; `pnpm store path` there is the main checkout's
(`<home>/.local/share/pnpm/store/v11`). Same environment as above; the runner and setup from the main checkout
(`STORY_TOOLING`), `STORY_PNPM_VERSION=11.18.0`, a clean environment (no `STORY_*`, `NODE_OPTIONS`, `NODE_PATH`).

| Step | Wall time | Exit |
|---|---|---|
| `story-setup.sh`, whole (resolve the main checkout's pnpm, check, install, cargo fetch), three fresh worktrees | 2.3 s, 2.4 s, 2.4 s | 0 |
| of which `pnpm install --frozen-lockfile --offline --ignore-scripts --trust-lockfile`, two fresh worktrees | 1.3 s, 1.3 s | 0 |
| of which `cargo fetch --locked --quiet`, two fresh worktrees | 0.4 s, 0.1 s | 0 |
| `node` suite (`STORY_TEST_ONLY=node`): 30 files, 4 at a time, no SKIPPED | 29.6 s | 0 |
| `contract` suite (`STORY_TEST_ONLY=contract`): 14 files, 4 at a time, as `root` | 140.8 s | 0 |
| `cargo` suite (`STORY_TEST_ONLY=cargo`, shared warm target dir) | 41.1 s | 0 (no #62 failure in this run) |

Setup stays within SC-003's 5 s. The `node` suite now holds 30 files (the 26 of the plan's measurement plus the four
new tooling test files, two of which, the worktree reproduction and the fixtures, start their own worktrees and
runners). The `contract` suite exits 0 as `root` after FR-012; its time is bounded below by `check.test.mjs`, as the
plan says (107.5 s at design time with 3 files failing early; now every test runs). Per-check cost: a phase that
changes shared inputs (every phase of this feature) runs all three suites in each of about four worktrees, about
2.4 + 29.6 + 140.8 + 41.1 = 214 s per worktree, roughly 14 minutes per `tdd-check`.

In the main checkout (dependencies installed, not a fresh worktree): `node --test scripts/contract/*.test.mjs` as
`root`, 256 of 256 pass in 2 min 9 s; `pnpm test:scripts` 322 of 322 pass in 17.8 s; `pnpm test:story-flow` 13 of 13
pass in 8.9 s.
