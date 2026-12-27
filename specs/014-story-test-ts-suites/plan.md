# Implementation Plan: Story test suites for TypeScript and Svelte, and Node dependencies in red/green worktrees

**Branch**: `claude/tooling-story-test-suites` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/014-story-test-ts-suites/spec.md` (approved, `approvals.md`), amended
by the operator's fork decisions of squad round 1 (2026-12-21), the operator scope amendment of 2026-12-21 relayed
by the orchestrator (FR-016, D12), operator scope amendment 4 of 2026-12-21 (FR-016's `CARGO_BIN_EXE_<name>` case,
D12), operator scope amendment 2 of 2026-12-21 relayed by the orchestrator from mission
005 (`gates/plants/**` owned by the Node suite, D4; FR-018, D14), operator scope amendment 3 of 2026-12-21 (FR-018
for vitest `logic`, D14), the operator's answers to O1 to O5 (2026-12-21), the operator's fork decision of squad
round 2 on PLAN-FRESH-2-004 (option b, per test binary, D12) and operator scope amendment 5 of 2026-12-21 relayed by
the orchestrator (PLAN-FRESH-2-005 option b: tests of a crate the phase adds, D12).

## Summary

The story flow's test command (`tooling/speckit/bin/story-test.sh`) gets a `mission-shell` suite, which runs the
same checks as CI's "Gate: mission-shell" (svelte-check, the vitest `logic` project) and maps their results onto the
0/1/2 contract from machine-readable output. The contract checker's tests move into their own `contract` suite, so
other Node-selecting phases do not pay for them. Every red/green worktree installs Node dependencies offline from
the shared pnpm store, with no lifecycle scripts and no pnpm version switch. A missing package anywhere, including
in a child process, makes the run unusable (exit 2). The flow selects suites from the phase's changed paths, using
one mapping module, and passes that selection to the runner with a cleaned environment. The runner comes from the
main checkout's committed tooling: the flow refuses to judge with uncommitted tooling and records the tooling tree
id. The contract checker's username rule gets the shared-account exclusion the hygiene rules already have. #62
stays visible: no retries. The browser `unit` project stays dormant until #69. A Rust phase whose final tests call
API the phase adds counts a narrow class of build failures on base as red, when the scaffold run proves the tests
assertion-red (D12). A Node or vitest `logic` phase whose final tests import a relative module the phase adds
counts that import error on base as red under the same kind of narrow rule (D14).

## Technical Context

**Language/Version**: Bash 5 (story scripts, runner), Node.js 22 ESM (`.mjs` helpers and tests), as the tooling
already uses.

**Primary Dependencies**: Already in the workspace, nothing new: pnpm 11 (offline install), vitest 4
(`--reporter=json`), svelte-check (`--output machine-verbose`), node:test, cargo (`--message-format=json`).

**Storage**: None. The evidence stays in `reviews/phase-N/` logs and `tdd-check.json`, as today, with added fields
(D1, D12).

**Testing**: `node --test tooling/speckit/test/*.test.mjs`. The tests use temporary git repositories built from
fixtures, in the style of `tooling/speckit/test/tdd-check.test.mjs`. `scripts/contract/*.test.mjs` covers FR-012.
Which tests run in the hygiene gate and which only in the flow and quickstart: D13.

**Target Platform**: Linux containers that run the flow (cloud sessions, as `root`), plus contributors' machines.

**Project Type**: Developer tooling: shell scripts plus small Node CLIs.

**Performance Goals**: Setup takes 5 s or less per worktree with a warm store (SC-003). A focused mission-shell run
takes under 60 s, setup included (SC-004).

**Constraints**: Offline only: no network fallback. Synced copies stay identical (`sync-check.mjs`). `pnpm test`,
CI jobs and the vitest configs keep their meaning (FR-015). The exit contract is unchanged.

**Scale/Scope**: 4 suites (`node`, `contract`, `cargo`, `mission-shell`); 40 `*.test.mjs` files, of which 14 are
`scripts/contract/*.test.mjs`; 31 mission-shell test files, of which 14 are `logic`; 4 worktrees per `tdd-check`
run (red commits, base overlay, optional scaffold overlay, HEAD).

### Measured on 2026-12-21 (fresh detached worktree of `main` at 753b212, 4 vCPU cloud container as `root`, store and cargo cache warm)

| Step | Wall time | Exit |
|---|---|---|
| `pnpm install --frozen-lockfile --offline` | 2.2 s (1.9 s in an earlier run) | 0 |
| `cargo fetch --locked --quiet` | 1.1 s | 0 |
| **setup total** | **3.3 s** | |
| mission-shell svelte-check (`--fail-on-warnings`) | 7.1 s (5.8 s earlier) | 0 |
| mission-shell vitest `logic` (14 files, 338 tests) | 2.8 s (2.5 s earlier) | 0 |
| **focused mission-shell run, one worktree incl. setup** | **about 13 s** | |
| Node suite, today's runner, 40 files serially | 218.8 s | 1 (3 contract files, the root false positive) |
| of which `scripts/contract/check.test.mjs` | 124.7 s | 1 |
| cargo suite (`cargo test --workspace --locked --offline`, warm target dir) | 55.0 s | 0 |

That worktree was made with `mktemp -d` on the same filesystem as the main checkout, so it does not show the store
problem D2 handles. Phase 1 measures setup again in a worktree made by `story_run_tests_at` at its new location
(D2) and records it in `specs/014-story-test-ts-suites/reviews/phase-1/measurements.md`.

### Measured on 2026-12-21, Node suite split (squad round 1; main checkout of this branch, same container as `root`, dependencies installed)

| Step | Wall time | Exit |
|---|---|---|
| `node` suite after the split: the 26 `*.test.mjs` files outside `scripts/contract/`, serially | 49.4 s | 0 (no file failed) |
| the same 26 files, 4 at a time (`xargs -P 4`) | 25.8 s | 0 |
| `contract` suite: the 14 `scripts/contract/*.test.mjs` files, 4 at a time | 107.5 s | 1 (3 files, the root false positive) |

A `tdd-check` run of a mission-shell-only phase has about four worktrees, so it takes about 50 s. A phase that
selects `node` without `contract` adds about 26 s per worktree (about 100 s per check). A phase that selects
`contract` (shared inputs, `scripts/contract/**`, `contracts/**`) adds about 108 s per worktree, bounded below by
`check.test.mjs` alone; parallelism cannot reduce that. Phase 1 measures again after the FR-012 fix in a fresh
worktree and records the per-phase `tdd-check` cost for each case in `specs/014-story-test-ts-suites/reviews/phase-1/measurements.md`. SC-004 binds only mission-shell-only phases.

## Constitution Check

*GATE: must pass before Phase 0 research. Re-checked after Phase 1 design and after squad round 1.*

| Principle | Status | Note |
|---|---|---|
| I-VI (screens, boundaries, contracts, a11y, design system, naming) | n/a | No product code changes. |
| VII Public-repository hygiene | pass, with care | FR-012 narrows the contract checker's username rule to the hygiene rules' shared-account list, by operator decision (SPEC-1-01). Logs keep going through the redactor. The new preload writes package names only, never paths outside the worktree. Worktree locations (D2) and result files (D12) are never written into the repository. |
| VIII Test-first, evidence-based acceptance | pass | This is the principle's own machinery. No path yields 0 or 1 for a suite that did not run (SC-006), with two recorded exceptions by operator scope amendment: D12 counts a narrow unresolved-item build failure on base as red, and the uncompiled tests of a crate the phase adds (amendment 5), and D14 counts a narrow missing-relative-module import error on base as red, each only when the scaffold run of the same tests is assertion red (per test binary for cargo, per file for Node, vitest and svelte-check; another suite's or another crate's red never stands in), and each records the raw exit 2 next to the counted 1. A cargo test file of no workspace member is 2, never 0. No retries (FR-010). A missing dependency is "not run" (2), never red. The judge is the committed tooling, named by its tree id (D1, FR-017). The tooling changes themselves are test-first in `tooling/speckit/test`. |
| IX Independent review; the operator decides | pass | The operator's decisions are recorded (approvals.md, squad rounds 1 and 2 `refute.md`; amendment 5 cited in D12 and the spec). Interim #62 acceptance is the operator's phase gate. D12 and D14 are reviewed again by the security lens at phase review and landing. |
| X Signed-off, conventional commits | pass | |
| Quality gates (tooling tests in the hygiene gate) | pass | New tooling tests that need no workspace join `test:scripts`; those that need the store, cargo or real tools are listed in `test:story-flow`, named in `docs/ci.md`; a guard keeps every tooling test file in exactly one list (D13). |

There are no violations, so the Complexity Tracking section is empty.

## Design

### D1. The judge: committed tooling from the main checkout, a clean environment (R-01, R-10, FR-009, FR-017)

- **Source.** `story_run_tests_at` exports `STORY_TOOLING=<main checkout>/tooling/speckit/bin`. `test_command`
  becomes `bash "${STORY_TOOLING:-tooling/speckit/bin}/story-test.sh"` and `setup_command` becomes
  `bash "${STORY_TOOLING:-tooling/speckit/bin}/story-setup.sh"`, so a hand run with the variable unset uses the
  worktree's own copy. A tooling test runs the configured `test_command` with `STORY_TOOLING` unset and asserts that
  the runner starts. This follows the rule already stated in `common.sh`: commands come from the current
  configuration, never from the commit under test. Without it, a base or red commit that predates this feature would
  run the old runner (mission 009's phase base).
- **Committed only** (*operator fork decision 2026-12-21, squad round 1, PLAN-SECURITY-1-004 option b*). Before any
  run, `red.sh` and `tdd-check.sh` run `git status --porcelain -- tooling/speckit .specify/extensions/story` in the
  main checkout. Any output (modified, staged or untracked) makes `tdd-check` emit `status: unavailable` with the
  paths in `problems`, and `red.sh` print `status: unavailable` and record nothing. Both record
  `tooling_tree` = `git rev-parse HEAD:tooling/speckit/bin`: in `tdd-check.json`, in `red.sh`'s JSON, and as an
  optional third field `tooling=<tree>` of each `red-commits` line (`tdd-check.sh` reads `label sha rest`, so old
  two-field lines stay valid). Fixture: a dirty runner in the main checkout gives `unavailable` from both scripts.
- **Clean environment** (PLAN-SECURITY-1-003). `story_run_tests_at` runs setup and tests under `env` with every
  `STORY_TEST_*` variable except `STORY_TEST_SUITES`, and `STORY_MISSING_LOG`, `STORY_MODULE_LOG`, `NODE_OPTIONS`
  and `NODE_PATH`, removed, then sets `STORY_TOOLING`, `STORY_PNPM_VERSION`, `STORY_TEST_REQUIRED`,
  `STORY_TEST_UNCOVERED`, `STORY_TEST_SVELTE_ONLY`, `STORY_TEST_SETUP_OVERLAY`, `STORY_TEST_OVERLAY` and
  `STORY_TEST_RESULT` itself (D2, D3, D4, D12). `STORY_TEST_SUITES` only adds suites (FR-009); the
  runner logs every `STORY_TEST_SUITES` or `STORY_TEST_ONLY` value it honoured. The runner rejects
  `STORY_TEST_NODE_FILES` with exit 2 whenever any flow variable (`STORY_TEST_REQUIRED`, `STORY_TEST_UNCOVERED`,
  `STORY_TEST_SVELTE_ONLY`, `STORY_TEST_OVERLAY`) is present. Fixtures: `tdd-check` with `STORY_TEST_ONLY=node` and
  `STORY_TEST_NODE_FILES` set in the caller's environment still runs every selected file; with a `NODE_OPTIONS`
  preload set by the caller, the preload does not reach the suites.
- **Nested runs in the tooling's own tests** (PLAN-CORRECTNESS-1-003). Every tooling test that starts the runner,
  `story-setup.sh`, `red.sh`, `tdd-check.sh`, the hook or a fixture child builds the child's environment with one
  shared helper, `tooling/speckit/test/lib/story-env.mjs`: a copy of `process.env` with every `STORY_*` variable,
  `NODE_OPTIONS` and `NODE_PATH` deleted, then the variables the test needs set explicitly. A `tdd-check.test.mjs`
  case runs the runner's own tests with `STORY_TEST_REQUIRED`, `STORY_TEST_UNCOVERED` and `STORY_TOOLING` set in the
  parent and still expects exit 0. A nested runner sets its own hook for its own Node suite (D6), so its children
  are still checked.

### D2. Setup: where the worktree lives, and an offline install that runs nothing (FR-006, R-02)

- **Worktree location** (*operator fork decision 2026-12-21, squad round 1, PLAN-CI-PERF-1-002 option b*).
  pnpm picks `<mount>/.pnpm-store` when the project is on another filesystem than the home directory, and no
  store-dir is configured, so a worktree on another filesystem than the main checkout resolves a different, empty
  store. `story_run_tests_at` therefore creates each worktree on the main checkout's filesystem: `mktemp -d` when its
  result is on the same device as the main checkout (`stat -c %d`), otherwise
  `mktemp -d "<parent of the main checkout>/.story-wt.XXXXXX"`. The operator's example location, under the git
  common dir, is not used: it lies inside the main checkout, and Node, pnpm, vitest and svelte-check resolve bare
  imports by walking up to the main checkout's `node_modules`, which would hide a missing package and turn a 2 into
  a 1 or 0. For the same reason `story_run_tests_at` gives exit 2 ("unavailable: worktree location has a
  node_modules ancestor") when any ancestor of the worktree directory holds `node_modules`. Cleanup is unchanged
  (`git worktree remove --force`, then `rm -rf`). The operator confirmed this location rule on 2026-12-21 (O1,
  relayed by the orchestrator). Fixtures: `pnpm store path` in a worktree made by `story_run_tests_at` equals the main
  checkout's; an ancestor `node_modules` gives exit 2. SC-003's setup is measured in such a worktree.
- **`story-setup.sh`** (new, in `tooling/speckit/bin`, run as `setup_command`), in the worktree:
  1. When `pnpm-lock.yaml` exists: compare the root `package.json`'s `packageManager` and
     `devEngines.packageManager` (after any D3 overlay; either field, when present, must name pnpm at that version)
     with `STORY_PNPM_VERSION`, the main checkout's `pnpm --version`, resolved once by `story_run_tests_at`. A different
     version gives exit 2 with "pnpm <version> not available offline" before pnpm starts (PLAN-SECURITY-1-001).
     The install then runs with the main checkout's resolved pnpm binary and version switching disabled
     (`--config.manage-package-manager-versions=false`; phase 1 verifies the key against pnpm 11.18 with the
     fixture below and records the result under "R-02" in `reviews/phase-1/measurements.md`).
  2. `pnpm install --frozen-lockfile --offline --ignore-scripts --ignore-pnpmfile --trust-lockfile
     --reporter=append-only`. `--ignore-scripts`
     (*operator fork decision 2026-12-21, squad round 1, PLAN-SECURITY-1-002 option a*) stops the root's and the
     workspace packages' lifecycle scripts and the `allowBuilds` dependency builds; the security lens's probe shows
     the mission-shell suite still passes, and the node and cargo suites need no install build. `--reporter=silent`
     is not used: re-probed with pnpm 11.18, it prints nothing on a store miss (PLAN-CORRECTNESS-1-002). The
     append-only reporter prints `ERR_PNPM_NO_OFFLINE_META` or `ERR_PNPM_NO_OFFLINE_TARBALL` with the package name,
     and the redacted log keeps it.
     `--trust-lockfile` (*operator decision R1-01 option a, phase 1 review round 1*) is used for flow-worktree
     installs only: without it, pnpm 11.18 contacts the registry under `--offline` to re-apply `minimumReleaseAge`
     and `trustPolicy` to each lockfile entry, and without network it hangs for more than 60 s instead of failing,
     which breaks FR-006; with it, a store miss fails in under a second with `ERR_PNPM_NO_OFFLINE_TARBALL` naming the
     package. This is a supply-chain relevant relaxation that the operator accepted (constitution IX): a store entry
     that skipped the age gate (another project sharing the per-user store) is linked and run unchecked in the
     worktree. CI's install still enforces `minimumReleaseAge` (the 14-day gate, `pnpm-workspace.yaml`) before
     merge, and nothing else uses the flag. `--ignore-pnpmfile` (R1-05) keeps a commit's `.pnpmfile.mjs` from
     running during setup, so the install runs nothing from the commit.
  3. Restore the run commit's manifests when D3 overlaid HEAD's.
  4. When `Cargo.toml` exists: `cargo fetch --locked --quiet`, as today.
  Any non-zero step gives exit 2, which `story_run_tests_at` already maps to an unusable run.
- Fixtures: a store miss whose log names the package (asserted by name); a commit with
  `packageManager: pnpm@<other>` gives exit 2 with the proxy variables pointing nowhere and no download in pnpm's
  tools cache, and so does a commit with only `devEngines.packageManager` naming `pnpm@<other>` (the verifier's
  residual risk, squad round 1 verify 1: pnpm can also take the version from that field); a commit whose root
  `package.json` has a `postinstall` that writes a file leaves no such file after setup.

### D3. Base and scaffold overlays: HEAD's dependencies, the run commit's manifests (SPEC-1-12, R-03)

*Operator fork decision 2026-12-21, squad round 1, PLAN-CORRECTNESS-1-005 option a.*

- When the phase changed `pnpm-lock.yaml`, `pnpm-workspace.yaml` or any `package.json` between base and HEAD, the
  "final tests on base" and "on scaffold" runs of `tdd-check` take those files from HEAD **for setup only**.
  `story_run_tests_at` gets the list as a setup overlay (`STORY_TEST_SETUP_OVERLAY`): before setup it checks out
  HEAD's version of each, deleting a file that HEAD deleted (`git checkout` cannot overlay a deletion); after the
  install, `story-setup.sh` returns each file to the run commit's version, deleting it when the run commit does not
  have it. The tests then run with HEAD's `node_modules` and the run commit's manifests and lockfile, so a test of
  a manifest field (`exports`, `main`, CODE-BOUNDARY-003) still sees the code before the phase. The lockfile is
  restored too, because hygiene tests read it.
- **Limit** (recorded in R-03): `node_modules` follows HEAD. A test whose result depends on what is installed, not on
  a manifest, sees HEAD's packages on base. This fails closed for the case that matters: a final test that imports
  a package the phase adds finds it, and fails on the missing behaviour (1).
- **The dependency lands before the red commit** (PLAN-CORRECTNESS-1-006). Red commits are re-run with no overlay,
  and `test_pathspec` excludes manifests and the lockfile, so a red commit cannot carry the dependency. A phase
  that adds a package commits the manifest and lockfile change before its red commit: in the scaffold commit, or in
  an earlier commit of a fix round. The flow docs say so (D10).
- Fixtures: a phase that adds a package in its scaffold commit and a red test that uses it gives exit 1 at the red
  commit, on base and on the scaffold, and passes `tdd-check`; the same phase with the dependency added after the
  red commit gives `check-red` exit 2 and the problem "unusable red evidence"; a phase that changes an `exports`
  entry and a type test of it is red on base; a phase that deletes a workspace `package.json` overlays the deletion
  for setup and restores the file before the tests.

### D4. Suite selection in one module (FR-008, FR-009, R-04)

New `tooling/speckit/bin/story-suites.mjs`, a pure function plus a CLI:
`node story-suites.mjs --from <sha> --to <sha> [--feature <rel>]` prints
`{"suites":[...],"uncovered":[...],"svelte_only":[...],"shared":[...]}`. The mapping lives here alone
([contracts/story-suites.md](contracts/story-suites.md)):

- shared inputs (select all suites): `pnpm-lock.yaml`, `pnpm-workspace.yaml`, root `package.json`, `Cargo.toml`,
  `Cargo.lock`, `rust-toolchain.toml`, `.npmrc`, `.nvmrc`, `tsconfig.base.json`, `contracts/**`,
  `tooling/speckit/**`, `.specify/extensions/story/**`. The shared set lists every root input outside a suite's
  owned set that a suite's own build or run reads: configuration, toolchain, and shared fixtures it imports or
  loads. `contracts/**` is read by all suites (`crates/kitty-stub/tests/common/mod.rs` reads
  `contracts/fixtures`, mission-shell's `src/client/fixture.ts` and tests import it, `check.test.mjs` copies it);
  mission-shell's `tsconfig.json` extends `tsconfig.base.json` (PLAN-CORRECTNESS-1-001). One `story-suites.test.mjs`
  case per path.
- `contract` (*operator fork decision 2026-12-21, squad round 1, PLAN-CI-PERF-1-003 option b*):
  `scripts/contract/**`; runs the tracked `scripts/contract/*.test.mjs` files with the Node suite's per-file
  classification (D6, D7);
- `node`: every other `**/*.test.mjs`, every other `scripts/**`, `tooling/speckit/test/**`, `gates/plants/**`; runs
  every tracked `*.test.mjs` outside `scripts/contract/`. `gates/plants/**` is owned here (*operator scope amendment
  2 (i), 2026-12-21, relayed by the orchestrator, from mission 005*): `scripts/gate-proof/gate-proof.test.mjs` and
  `scripts/hygiene/hygiene.test.mjs` read it, and mission 005 phases 1 and 4 change `plant.json` files. Only that
  tree moves; `gates/**/*.selftest.ts` stays uncovered. `scripts/contract/drift.test.mjs` also reads
  `gates/plants/contract/plant.json`; it still selects only `node`, and the PR's CI catches contract drift
  (*operator answer 2026-12-21, relayed by the orchestrator, O4 option a*);
- `cargo`: `crates/**`, `apps/*/src-tauri/**`, `apps/dashboard/server/**`;
- `mission-shell`: `packages/mission-shell/**` and the directories of its workspace dependencies (today
  `packages/mission-ui/**` and `vendor/ocelle/**`). A drift test computes the transitive closure of `workspace:`
  dependencies from `packages/mission-shell/package.json` through each workspace package's `package.json` (the
  `@ocelle/*` packages come through `packages/mission-ui/package.json`) and compares the set of their directories
  with this list (PLAN-CORRECTNESS-1-009);
- the feature's own `specs/`/`ops/` directory and `knowledge/speckit-flows/runs/` are ignored;
- `uncovered`: test files (`test_pathspec`) that no selected suite runs. That covers other `*.test.ts`, every
  `*.spec.ts` and `gates/**/*.selftest.ts`;
- `svelte_only`: mission-shell `test/**/*.test.ts` outside `test/logic/`.

`test_pathspec` gains `:(glob)packages/mission-shell/test/**` (*operator fork decision 2026-12-21, squad round 1,
PLAN-CORRECTNESS-1-007 option a*): the helpers under it are test files covered by the mission-shell suite.

**Scope of a selection** (*operator fork decision 2026-12-21, squad round 1, PLAN-FRESH-1-004 option b*): a suite
is selected when it owns a changed path. A suite whose tests merely read a changed path it does not own is not
selected: for example the 20 `*.test.mjs` files that read `packages/mission-ui` or `packages/mission-shell` do not
run for a mission-shell-only phase. The selection covers the phase's own tests; CI is the regression gate for the
rest. The flow docs and the `tdd-check.sh` header say so (D10).

`common.sh` gets `story_select <from> <to>`. `tdd-check.sh` calls it once with `base..head` and passes the same JSON
to every worktree. `red.sh` calls it with `base.sha..<red sha>`. The values reach the runner as
`STORY_TEST_REQUIRED` (suites), `STORY_TEST_UNCOVERED` and `STORY_TEST_SVELTE_ONLY` (newline-separated paths), in
the clean environment of D1. In the runner:

- the run set is `REQUIRED ∪ STORY_TEST_SUITES` (an override adds suites);
- if `STORY_TEST_ONLY` is set and lacks a required suite, the result is exit 2 (FR-009);
- `UNCOVERED` that is not empty gives exit 2 and names the files;
- an empty run set gives exit 2;
- a suite in the run set whose root is absent (no `Cargo.toml`; no `packages/mission-shell`; no tracked
  `*.test.mjs` for `node` or `contract`), or that ran zero files, gives exit 2 with a log line naming it
  (PLAN-CORRECTNESS-1-008). The hand-run default may leave out a suite whose root is absent before the run set is
  formed, and logs that it did;
- each `SVELTE_ONLY` file logs `story-test: mission-shell: <file>: covered by svelte-check only; runtime assertions
  did not run (unit project dormant, #69)`;
- with no flow variables (a hand run), the default is all four suites.

### D5. mission-shell suite (FR-002 to FR-004, R-05)

The suite runs in `packages/mission-shell`; if that directory is absent, the suite gives exit 2 (D4):

1. `svelte-check --tsconfig ./tsconfig.json --fail-on-warnings --output machine-verbose`: the same flags as the
   package's `typecheck` script, except the output format (a test asserts that the flags match). The runner parses
   the JSON lines (`type`, `filename`, `code`, `message`).
   - Exit 2 when any diagnostic code is in the **unresolved set**:
     - 2307 Cannot find module or its type declarations;
     - 2792 Cannot find module, did you mean to set moduleResolution;
     - 7016 Could not find a declaration file (a missing types package);
     - 2688 Cannot find type definition file;
     - 6053 File not found;
     - 2306 File is not a module.
   - Exit 2 when any diagnostic is outside `test/**` (relative to the package: test files and their helpers, as
     `tsconfig.json` includes `test/**/*.ts`; operator fork decision PLAN-CORRECTNESS-1-007 option a), when there is
     no `COMPLETED` line, or when the tool exits with neither 0 nor 1.
   - Exit 2 (fail closed, constitution VIII; *operator decision R1-02, phase 2 review round 1*) when the tool exits 1
     with no diagnostic, when the `COMPLETED` line's count disagrees with the diagnostics parsed, or when a diagnostic
     line cannot be parsed.
   - Otherwise exit 1 when there is at least one diagnostic, and 0 when there are none.
   - A missing export from a module that exists (2305, 2724) is in a test file and counts as **1**. That is mission
     009 Phase 1's red evidence (SPEC-3-01).
2. `vitest run --project logic --reporter=json --outputFile=<tmp>`, mapped from the JSON report
   ([contracts/exit-mapping.md](contracts/exit-mapping.md)):
   - exit 2 when the report is missing or unreadable, when `numTotalTests` is 0, when a test file has status
     `failed` with a message and no failed assertion (none, all skipped or todo, or a failing `afterAll` after they
     passed): a file-level error with signal `other` (or its resolution signal when the message is a resolution
     error), which covers collection, import and transform errors such as `Cannot find module` and a failing
     `beforeAll` (*operator decision R2-01 option a, phase 2 review round 2*; a failed file whose non-resolution
     message sits next to a failed assertion stays 1), when a resolution error
     appears in a failed assertion's `failureMessages` or in a failed file's `message` ("Cannot find package",
     "Cannot find module", "Failed to load url", "Failed to resolve import", `ERR_MODULE_NOT_FOUND`, or vitest 4's
     other import-error wording), which makes that file 2 with its D14 signal and never 1, as for the node suite
     (FR-003, FR-001/US2; *operator decision R1-01 option a, phase 2 review round 1*; phase 5's FR-018 rule, D14,
     may later count a relative-module miss under its own conditions), when the runner recorded an unhandled error
     (`unhandled`, D14), or when
     vitest exits non-zero with `numFailedTests` 0 and no file-level error explains it (also recorded as
     `unhandled`). The JSON report has no field for unhandled errors: an unhandled rejection alone gives exit 1,
     `success: true` and every file `passed`, and next to an import error the report is the same as for the import
     error alone (probed 2026-12-21, squad round 2). The `unhandled` source comes with phase 5 (D14); until then
     the fallback row covers an unhandled error on its own;
   - exit 1 when `numFailedTests` > 0 and none of the above applies;
   - exit 0 otherwise.
   Verified on 2026-12-21: a relative import that does not resolve gives `status: failed`, a message "Cannot find
   module './nope.js'…" and 0 assertions; a failed expectation gives 1 assertion with status failed. A missing
   relative import next to passing files gives exit 1 with `numFailedTests` 0 and `numFailedTestSuites` 1 (squad
   round 2), which the file-level error explains.
3. The suite result is the worst of the two. The result file records each tool's own exit and per-file entries
   under `mission-shell.tools.svelte_check` and `mission-shell.tools.logic` (data-model.md), so D14 can judge them
   separately.

Fixtures (SC-005): besides the spec's list, a red commit that changes a helper (`test/support/*.ts`) with a
non-unresolved diagnostic in it gives 1 and is recorded as tests-only (US1-8).

### D6. Missing packages in the Node and contract suites, including in children (FR-007, R-06)

- For each file, the runner sets `NODE_OPTIONS=--import=<STORY_TOOLING>/story-missing-hook.mjs` and its own
  `STORY_MISSING_LOG=<tmp>/<index>.missing`, `STORY_MODULE_LOG=<tmp>/<index>.modules` and `STORY_TEST_FILE=<file>`
  (one log per file, so parallel files cannot mix their results;
  PLAN-CORRECTNESS-1-004). The hook registers synchronous hooks with `module.registerHooks` (Node 22.23), which see
  both `import` and `require` (PLAN-FRESH-1-006; `module.register` misses a CommonJS child). When the next resolve
  throws `ERR_MODULE_NOT_FOUND` or `MODULE_NOT_FOUND` for a bare specifier (not starting with `.`, `/`, `node:` or
  `file:`), the hook appends one record to the log, `{"package":"<name>","in_node_modules":<bool>}`, and rethrows,
  so behaviour is unchanged. `in_node_modules` is true when the importer (`parentURL`) has a `node_modules` path
  segment; the importer path itself is not written.
- Child processes inherit `NODE_OPTIONS`, so a child whose stderr is discarded still writes the log.
- After each file, "Cannot find package '<name>'" or "Cannot find module '<bare>'" in the output, or a log record
  that counts, makes that file unusable (2). *Operator decision R1-02 option a, phase 1 review round 1*: a record
  with `in_node_modules` false (the test file, a child's script or worktree source imported the package) always
  counts, so a missing package that the test catches (an optional import) still gives 2. A record with
  `in_node_modules` true (a library's own import) counts only when the file exits non-zero. A library's caught
  optional import (`ws`→`bufferutil`, `chokidar`→`fsevents`, `js-yaml`→`esprima`, as in
  `scripts/bundle-budget.test.mjs` and `scripts/manifest-screen.test.mjs` on an unchanged base) then leaves a
  passing file at 0 (FR-012, SC-002), and in a failing file gives 2, not 1, so a library that fails for want of a
  package is never read as red evidence. Residual case, accepted by the operator: a library missing a package in a
  file that still passes reads as 0.
- The pre-run `missing-deps.mjs` probe stays as a fast pre-check, but a SKIPPED file now gives 2 instead of not
  counting.
- `NODE_OPTIONS` reaches `node --test` and its children only. The other suites do not set it.
- A test that spawns `node` with an environment that drops `NODE_OPTIONS` would drop the hook. A tooling test
  guards this (PLAN-FRESH-1-008): a spawn of `node` or `process.execPath` whose `env` option neither spreads
  `process.env`, nor sets `NODE_OPTIONS`, nor comes from the D1 helper `story-env.mjs`, fails the guard.
  `gate-proof.test.mjs:269` spawns `sh`, the known non-node case. A child that drops the hook is still caught by its
  "Cannot find package" or "Cannot find module" text when that output is echoed.
- For D14, the hook also writes one JSON line per `ERR_MODULE_NOT_FOUND` for a relative or path specifier to a
  second per-file log, `STORY_MODULE_LOG=<tmp>/<index>.modules`. It changes no exit (the output's
  `ERR_MODULE_NOT_FOUND` already gives 2); D14 reads it.
- Fixtures: an ESM child and a CommonJS child, each missing a package with stderr discarded, give 2; two files run
  in parallel, only one of whose children misses a package, give 2 for that file and 0 for the other.
  R1-02 fixtures: an installed package whose `index.js` requires an absent package, loaded by a child with `stdio`
  all `ignore` in a test that then fails, gives 2; an installed package that catches its own absent optional import,
  in a passing test, gives 0; the same absent package imported and caught by the test file itself gives 2.

### D7. Node and contract suite run time (R-07)

*Operator fork decision 2026-12-21, squad round 1, PLAN-CI-PERF-1-003 option b.*

`scripts/contract/**` is its own `contract` suite (D4), so other Node-selecting phases do not run
`check.test.mjs`. Both suites run their files in parallel, up to `nproc` at a time (`xargs -P`). Each file keeps its
own output file, missing-package log and classification, and the outputs are printed in file order afterwards, so
logs stay deterministic. Measured (Technical Context): `node` 25.8 s with 4 at a time, `contract` 107.5 s, of which
`check.test.mjs` alone is the floor. Parallelism does not reduce the `contract` suite below that file; phases that
select it (shared inputs, `scripts/contract/**`, `contracts/**`) carry that cost, recorded above. Phase 1 measures
both suites again after FR-012 in a fresh worktree and records them in `reviews/phase-1/measurements.md`. SC-004
binds only mission-shell-only phases.

### D8. Contract checker username rule (FR-012)

`scripts/contract/check.mjs`'s `currentUsername()` uses `forbiddenNames(name)` from `scripts/hygiene/rules.mjs` (an
empty extra list), so `root` and the other shared accounts give no name. The regex and the reporting are unchanged.
Tests in `scripts/contract/check.test.mjs`:

- under `root` (or with the username stubbed to `root`), fixture text containing "root" is not flagged;
- with the username stubbed to a non-shared name present in the text, the text is flagged.

The username is injected through an existing parameter or a new optional parameter of the check entry point, never
through an environment variable that would widen the rule's inputs.

### D9. #63 reproduction (FR-011)

`tooling/speckit/test/story-test-worktree.test.mjs` builds a detached worktree of the repository's HEAD with
`story_run_tests_at`'s location rule (D2), runs the configured `setup_command`, then `STORY_TEST_ONLY=node` with the
two hygiene files only (`STORY_TEST_NODE_FILES`, a test-only filter that the runner accepts only together with
`STORY_TEST_ONLY` and never with flow variables, D1). Its environment comes from `story-env.mjs` (D1), so it also
passes inside a flow run. It asserts exit 0, "ran 2 of 2", and no SKIPPED line. This test needs the warm store, so
without a store it fails, which is correct: it must not skip. It is in the flow-only list (D13).

### D10. #62 and the docs (FR-010, FR-014)

There is no retry anywhere. The docs change as follows:

- `story-config.yml`'s comments: the four suites, `setup_command` (offline install, no scripts, no pnpm switch, the
  manifest restore of D3, cargo fetch), `test_command`'s `STORY_TOOLING` fallback, and `test_pathspec`'s
  mission-shell `test/**` entry.
- `story-test.sh`'s header: the whole suite block is rewritten (PLAN-DOCS-HYGIENE-1-001). It names the four
  suites and their exit mappings, the selection variables, `STORY_TEST_SUITES` adds and `STORY_TEST_ONLY` restricts
  but cannot drop a required suite, `STORY_TEST_NODE_FILES` is test-only, and a SKIPPED file is exit 2. "#8
  unblocks" and "default node,cargo" go.
- `tdd-check.sh`'s header: the selection covers the phase's own tests and CI is the regression gate (FR-008); the
  clean-tooling check and `tooling_tree` (D1); D12's and D14's rules.
- `docs/development-workflow.md`: the known-limitation bullet "Tests that need npm packages are skipped" (lines
  161-162 today) is replaced by the dormant browser `unit` project (#69) and the uncovered mission-ui and storybook
  tests. The flow section says: cargo runs only when a phase selects it; a kitty-core supervisor flake (#62) shows
  as `fail` with the test named; the operator's phase accept gate is the only interim acceptance; a phase that adds
  a package commits it before its red commit, normally in the scaffold (D3); the selection covers the phase's own
  tests and CI is the regression gate (D4); D12's rule for Rust compile-red on base and D14's for a missing
  relative module on base.
- `docs/ci.md` names `test:story-flow` as run by the story flow and quickstart, not by CI (D13).

### D11. Sync (FR-013)

`story-config.yml` and `common.sh`, `red.sh` and `tdd-check.sh` change in `tooling/speckit/extensions/story/`, and
`install.sh` (or a copy that is byte-identical) updates `.specify/extensions/story/`. `tooling/speckit/bin/*` is
not copied, so the runner, `story-setup.sh`, `story-suites.mjs` and the hook live there alone.
`sync-check.mjs` must stay green. Bumping the extension version follows the existing practice for a changed
extension.

### D12. Rust compile-red on base (FR-016, R-09)

*Operator scope amendment 2026-12-21, relayed by the orchestrator. The squad's round 2 is the fresh lens only; the
security lens reviews this design again at phase review and at landing.*

Problem: Rust phases (missions 005, 006) write final tests in `tests/` against API the phase adds. Overlaid on base,
the cargo suite fails to build (exit 2), and `tdd-check` fails every such phase, although their specs count
compile-red as red.

- **Mechanism: machine-readable compiler output.** The cargo suite builds first with
  `cargo test --workspace --locked --offline --no-run --message-format=json` and parses the `compiler-message`
  records (`message.level`, `message.code.code`, `message.spans[].file_name`, `is_primary`). When the build
  succeeds it runs `cargo test --workspace --locked --offline --no-fail-fast` (the build is then a no-op) and maps
  `test result: FAILED` to 1. `--no-fail-fast` (*operator fork decision 2026-12-21, squad round 2, PLAN-FRESH-2-004
  option b*) makes cargo run every test binary after a failing one, so the result file can list every failing
  binary; it costs run time only when a binary fails (`tooling/speckit/bin/story-test.sh` runs without it today). On
  a build failure the suite gives exit 2, as today, and records the errors. Text matching of rustc's human output is
  not used for this rule.
- **Test binaries.** From the `--no-run` build's `compiler-artifact` records the runner lists every test target
  (`target.kind` `test`) as `test_targets[]` `{package, src}` (`src` = `target.src_path`, worktree-relative) with its
  `executable`. Each `test result: FAILED` belongs to the binary of the `Running <src> (<executable>)` line before
  it; its target goes to `failed_binaries[]`. Phase 4 checks the attribution against cargo's closing "N targets
  failed" summary with a two-binary fixture and records the result under "R-09" in `reviews/phase-4/measurements.md`. A failure the runner cannot attribute
  to a test target (a doc-test, for example) keeps the suite's exit 1 but adds no entry, so it never satisfies
  condition 3 below.
- **Tests of a crate the phase adds** (*operator scope amendment 5, 2026-12-21, relayed by the orchestrator;
  PLAN-FRESH-2-005 option b*). `Cargo.toml` lists its members explicitly and `test_pathspec` takes only the tests, so
  on base an overlaid `crates/<new>/tests/*.rs` belongs to no workspace member and cargo never compiles it, while the
  other crates' tests run and give 0. When `STORY_TEST_OVERLAY` is set, the runner reads the members with
  `cargo metadata --no-deps --offline --format-version 1` and lists every overlaid cargo test path that lies in no
  member's directory as `orphan_tests[]`; a non-empty list makes the cargo suite 2 with the log line
  `story-test: cargo: <file>: not in a workspace member package; its tests did not run`, never 0 (SC-006).
- **Result file.** `story_run_tests_at` passes `STORY_TEST_RESULT=<tmp file outside the worktree>` and
  `STORY_TEST_OVERLAY` (the overlaid paths, newline-separated). The runner writes one JSON object per run:
  `{"suites":{"<id>":{"exit":N}, "cargo":{"exit":2,"build_errors":[{"code":"E0425","files":["crates/x/tests/a.rs"],"targets":["crates/x/tests/a.rs"]}],"unattributed":0,"orphan_tests":[]}}}`;
  after a successful build the cargo entry has `test_targets[]` and `failed_binaries[]` instead of `build_errors`.
  `targets[]` is the `target.src_path` of each `compiler-message` record for that error (worktree-relative), so a
  test module such as `tests/common/mod.rs` names the test targets that include it.
  An `error`-level message counts as one error, with its primary spans' files; the rustc summary message ("aborting
  due to ...", no code and no span) is not an error of its own. An error without a code whose message is exactly
  rustc's "environment variable `CARGO_BIN_EXE_<name>` not defined" (from `env!()`, with or without rustc's " at
  compile time" suffix) is recorded as `{"code":null,"bin_exe":"<name>","package":"<package of the
  file>","files":[...]}` (*operator scope amendment 4, 2026-12-21, relayed by the orchestrator; source: mission 005
  phase 2*); any other error without a code, or without a primary span, counts in `unattributed`. `unattributed` is
  in every cargo entry: a failed build with no compiler error counts once, and after a successful build a non-zero test
  run with no `test result: FAILED` line adds 1 and makes the suite 2.
- **Rule**, applied by `tdd-check.sh` to the final-tests-on-base run only, through a pure function in
  `story-suites.mjs` (`compileRed(base, scaffold, overlaid, added)`, where the cargo test paths of `test_pathspec` are
  defined; `scaffold` is the scaffold run's result file or null, `added = {bins, packages}`). The base run counts as
  red (1) when all hold, and stays 2 otherwise:
  1. every error's files are overlaid files that match `crates/*/tests/**`, `apps/*/src-tauri/tests/**` or
     `apps/dashboard/server/tests/**`, and `unattributed` is 0;
  2. every error code is one of E0425, E0412, E0433, E0599, E0432 (syntax errors have no code, a type mismatch is
     E0308, both refused), or the error is a `bin_exe` error whose binary the phase adds: a bin target `<name>`
     (a `[[bin]]` entry or a `src/bin/` target) of the same package exists at HEAD and not at base. `tdd-check.sh`
     reads the bin targets with `cargo metadata --no-deps --offline --format-version 1` in the base and HEAD
     worktrees and passes them in (`added.bins`). A `bin_exe` error for a binary that
     already exists on base, or for one HEAD does not have, is refused, and so is every other error without a code
     (*operator scope amendment 4, 2026-12-21, relayed by the orchestrator; source: mission 005 phase 2*);
  3. `reviews/phase-N/scaffold.sha` exists, the scaffold run's own cargo suite gave exit 1 (not the run as a whole:
     a red Node test there does not count), and every test target in the `targets[]` of a base build error is in the
     scaffold's `failed_binaries[]` (a failing binary of another crate, such as #62's, does not count) (*operator
     fork decision 2026-12-21, squad round 2, PLAN-FRESH-2-004 option b*). `tdd-check.sh`'s existing check that
     the scaffold run as a whole gives 1 stays;
  4. every other suite in the run gave 0 or 1, or is accepted by its own rule (D14); a suite that is unusable and
     not accepted keeps the run at 2. *Operator answer 2026-12-21, relayed by the orchestrator (O5, option a).*
  5. each `orphan_tests[]` file belongs to a package in `added.packages` (by directory; `tdd-check.sh` reads the
     members with the same `cargo metadata` calls as `added.bins`), and on the scaffold, whose
     cargo suite gave 1, the test binary whose `src` is that file is in `failed_binaries[]`; for an orphan file that
     is no test target's root (a module under `tests/`), at least one binary of the same package is (*operator scope
     amendment 5, 2026-12-21, relayed by the orchestrator*). An orphan file that fails this, or any orphan without a
     scaffold, keeps the run at 2 and the reason names the file. With no build error, the orphan files alone decide
     the cargo verdict, with the reason "rust new package: overlaid tests of a package the phase adds".
  `tdd-check.sh` therefore runs the scaffold overlay before judging the base run.
- **Combining the rules** (O5 a). `compileRed` and `moduleRed` each judge one suite and return
  `{accepted, reason}`. A pure `countBase(base, scaffold, verdicts)` in `story-suites.mjs` gives the counted exit:
  1 when every suite that gave 2 is accepted by its own rule and every other suite gave 0 or 1, else 2; for
  mission-shell each tool under `tools` counts separately; `final_tests_on_base_reason` lists every accepted
  suite's reason. Pure tests: cargo and Node both accepted (1, two
  reasons); one accepted next to an unaccepted unusable suite (2).
- **Evidence.** `tdd-check.json` keeps `final_tests_on_base_exit` as the runner's raw exit and adds
  `final_tests_on_base_counted` (the exit the check judged) and `final_tests_on_base_reason` (for a counted 1:
  "rust compile-red: unresolved items in overlaid tests", with codes and files). Red commits, the scaffold run and
  HEAD are judged by their raw exit.
- **Note.** E0432 and E0433 also cover a crate the phase adds to a `Cargo.toml`: such a crate counts under FR-016
  when the scaffold run gives an assertion red (exit 1), since the scaffold run has that crate. *Confirmed by the
  operator 2026-12-21, relayed by the orchestrator (O2).* A `tdd-check` fixture covers it (a fixture crate whose
  final tests `use` a second, path-only fixture crate added to its `Cargo.toml` in the scaffold commit).
- **New binary** (*operator scope amendment 4, 2026-12-21, relayed by the orchestrator; source: mission 005 phase 2*). A
  test in `tests/` that runs a binary the phase adds uses `env!("CARGO_BIN_EXE_<name>")`, which fails on base with a
  codeless rustc error. Condition 2 accepts exactly that error for a binary added between base and HEAD; the scaffold
  run, which must give exit 1, has the binary.
- **Tests.** Pure, in `test:scripts`: `compileRed` fed recorded cargo JSON for the accepted case, a syntax error,
  E0308 alone and next to E0425, an error in `src/`, an error in a test file that was not overlaid, an error without
  a primary span, a `bin_exe` error for an added binary (accepted), for a binary already on base and for a binary
  absent at HEAD (refused), another codeless error, the scaffold conditions (absent, cargo exit 0, cargo exit 2,
  cargo exit 0 next to a Node exit 1, cargo exit 1 with only a non-overlaid binary failing), and `orphan_tests[]`
  (accepted with its binary failing on the scaffold; refused with its binary passing there, and with no scaffold).
  Recorded runner output, in `test:scripts`: the `Running` line attribution of two failing binaries under
  `--no-fail-fast`, and a stub `cargo metadata` that leaves an overlaid test file outside every member, which gives
  the suite 2 with the file named while every other cargo test passes. Real fixture
  crates (no registry dependencies, so they build offline), in `test:story-flow`: a `tdd-check` run on a fixture
  repository for the accepted case (counted 1, status `pass` at a green HEAD), for the crate added in the scaffold (O2,
  counted 1), for a binary the scaffold adds (a `src/bin/<name>.rs` target that a final test runs through
  `env!("CARGO_BIN_EXE_<name>")`, counted 1), for a crate the phase adds (amendment 5: the scaffold adds
  `crates/<new>/Cargo.toml` and its root `members` entry, a final test in `crates/<new>/tests/` fails on the scaffold;
  raw base exit 2 naming the file, counted 1), and for each refused case: a syntax error, a type mismatch, an error in
  `src/`, no scaffold, a binary that already exists on base, Rust final tests green on the scaffold next to a red
  `*.test.mjs` (PLAN-FRESH-2-004 b), a scaffold on which the overlaid test binary passes and only a second fixture
  crate's non-overlaid test fails (PLAN-FRESH-2-004 b), and the added crate whose test passes on the scaffold and
  the same with no scaffold (amendment 5) (each `final_tests_on_base_counted` 2, status `fail`). A same-package
  binary that exists defines `CARGO_BIN_EXE_<name>`, so the refused fixture makes the error happen anyway: the
  binary exists on base and at HEAD with `required-features` the test build does not enable, so Cargo does not set
  the variable. Phase 4 verifies that Cargo behaves so and records it under "R-09" in
  `reviews/phase-4/measurements.md`; if it does not, the refused case is proved by the pure `compileRed` test alone
  and that file says so.

### D13. Where the tooling tests run (constitution quality gates, PLAN-CI-PERF-1-001)

The constitution requires the governance tooling's tests to run inside the hygiene gate, which fetches only `yaml`
and `ajv` and has no store or cargo. So:

- tests that need no workspace (the `select` function and the drift guard, the exit mapping fed recorded
  svelte-check, vitest and cargo output, the runner wired to stub tools on `PATH`, `tdd-check` selection, D12 and D14
  with a stub `test_command`, the env guard of D6, the flag-match guard of D5, the clean-tooling check of D1) go into
  `test:scripts` in `package.json`;
- tests that need the store, cargo or real tools (D9's worktree reproduction, D2's install fixtures, D3's
  added-package overlay, real svelte-check, vitest and cargo fixtures) go into a new `test:story-flow` script, named
  in `docs/ci.md` as run by the story flow and quickstart, not by CI;
- a guard test asserts that every `tooling/speckit/test/*.test.mjs` file is in exactly one of the two lists, as
  `scripts/terminology.test.mjs` does for its list.

`ci.yml` does not change, so FR-015 still holds.

### D14. Missing relative module on base, Node and vitest `logic` (FR-018, R-12)

*Operator scope amendment 2 (ii), 2026-12-21, relayed by the orchestrator, from mission 005 (mission 005 phase 3 and
op 003 phase 1 hit this case); the vitest `logic` part is operator scope amendment 3, 2026-12-21, relayed by the
orchestrator; svelte-check's TS2307: operator answer to O3 (option a), 2026-12-21, relayed by the orchestrator. As
narrow as D12; the security lens reviews it at phase review and at landing.*

Problem: final `*.test.mjs` (or `test/logic/**/*.test.ts`) tests import a relative module the phase adds. Overlaid on
base, the import fails, the file is 2, and `tdd-check` fails the phase.

- **Records.** The runner keeps every exit as today (2). It adds to the result file (D12) a per-file entry for the
  `node` and `contract` runs, and per tool for mission-shell (PLAN-FRESH-2-003):
  `"node":{"exit":2,"files":{"<rel file>":{"exit":2,"signals":["module-not-found"],"module_errors":[{"specifier":"./x.mjs","importer":"<rel>","resolved":"<rel>","own_process":true}]}}}`,
  `"mission-shell":{"exit":2,"tools":{"svelte_check":{"exit":2,"files":{...}},"logic":{"exit":2,"unhandled":[],"files":{"<rel file>":{"exit":2,"signals":["module-not-found"],"module_errors":[{"specifier":"../../src/core/new","importer":"<rel>","candidates":["<rel>.ts","<rel>.tsx","<rel>/index.ts"]}]}}}}}`.
  `signals` lists every reason the file was classified 2 (`syntax`, `missing-package`, `module-not-found`,
  `commonjs-module-not-found`, `skipped`, `other`). A svelte-check file entry has exit 1 when its diagnostics are
  test-located and not in the unresolved set. Paths are worktree-relative; a resolved path or candidate outside the
  worktree is recorded as `null` or dropped. Nothing with an absolute path leaves the temporary result file.
- **Node source of the records.** The D6 hook's `STORY_MODULE_LOG` line has the specifier, the importer (`parentURL`),
  the resolved path and `own_process`: true when the process's entry (`process.argv[1]`, real path) is the test file
  the runner set in `STORY_TEST_FILE`, so a child process the test starts records `false`. Phase 5 verifies with a
  fixture which entry `node --test`'s per-file subprocess has on Node 22.23, and records it under "R-12" in
  `reviews/phase-5/measurements.md`; if the entry is not the test file, the phase uses the marker it verified and
  says so there. The runner also checks the output:
  every "Cannot find module '<path>' imported from <importer>" line with `ERR_MODULE_NOT_FOUND` must match a hook
  record, otherwise the file gets the `other` signal (an unmatched error, for example from a child that dropped the
  hook, is never counted).
- **vitest source of the records.** From the JSON report: a test file with status `failed`, a message and no
  assertion results, whose message names the specifier and the importer. The probed vitest 4 form (squad round 2,
  mission-shell `logic`) is `Cannot find module '<spec>' imported from <importer>`: the specifier as written, the
  importer absolute and unquoted. The runner strips the worktree's real path from the importer to make it
  worktree-relative (an importer outside the worktree gives `other`) and records the candidates of D14's
  svelte-check source below, resolved from the importer's directory: vitest resolves TypeScript-style
  (`moduleResolution: Bundler` in `tsconfig.base.json`), and the `logic` tests import relatively without an extension
  (84 such imports, none ending in `.js` or `.ts`), so the specifier as written never exists at HEAD. vite's "Failed
  to resolve import "<spec>" from "<importer>"" is a second form phase 5 checks; `reviews/phase-5/measurements.md` records the forms verified under "R-12". A
  message it cannot parse gets `other`. `own_process` does not apply.
- **Unhandled errors** (PLAN-FRESH-2-002). vitest's JSON report does not carry them, so the runner records them
  from a second source as `logic.unhandled[]`, a suite signal apart from the per-file signals: either a reporter
  module passed as a second `--reporter` (vitest's reporter hook that receives the run's unhandled errors) or the
  default reporter's "Unhandled Errors" section. Phase 5 verifies which works on vitest 4 with an unhandled
  rejection next to a missing-import file, and records the choice under "R-12" in `reviews/phase-5/measurements.md`. Any entry makes `logic` 2 (D5).
- **svelte-check source of the records** (O3 a). From the `machine-verbose` lines: a TS2307 diagnostic whose
  `filename` is an overlaid file under mission-shell `test/**` gives a `module_errors` entry with the specifier
  parsed from its message ("Cannot find module '<spec>' or its corresponding type declarations."), the importer
  (the diagnostic's file) and the candidate resolved paths: the specifier as written, and with TypeScript's
  substitutions (`.js` to `.ts` or `.tsx`, `.mjs` to `.mts`, `.cjs` to `.cts`; extensionless to `.ts`, `.tsx` and
  `/index.ts`). Any other unresolved-set code, any diagnostic outside mission-shell `test/**`, or a message it cannot
  parse gets `other`. Other test-located diagnostics are assertion signals (1), as in D5.
- **Rule**, a pure function `moduleRed(base, scaffold, overlaid, existsAt)` in `story-suites.mjs`, applied by
  `tdd-check.sh` to the final-tests-on-base run only. The run counts as red (1) when all hold, and stays 2 otherwise:
  1. every file that gave 2 has exactly the signal `module-not-found`, and each of its `module_errors` has an
     importer that is an overlaid path (`STORY_TEST_OVERLAY`) equal to that test file (vitest, svelte-check) or an
     overlaid test file (Node), and, for Node, `own_process` true; for vitest, `logic.unhandled[]` is empty;
  2. each specifier is relative (`./`, `../`) or a path (`/`, `file:`), not bare; for Node its resolved path, for
     vitest and svelte-check at least one of its candidates, is inside the worktree, absent from the base commit's
     tree and present in HEAD's (`existsAt(commit, path)`, passed in by `tdd-check.sh`: `commit` is the role `base`,
     `head` or `scaffold`, which `tdd-check.sh` binds to its commit, and a path is present only when `git cat-file -t
     <sha>:<path>` gives `blob`; an absolute path, a `..` segment, an empty path or a sha that is not hex is absent);
     for vitest and svelte-check, no candidate exists at base. A file present at HEAD need not be in the scaffold;
     condition 3 requires that, since the file must give exit 1 there;
  3. `reviews/phase-N/scaffold.sha` exists and, in the final-tests-on-scaffold run, each such file gives exit 1
     (Node: the file's entry; vitest: the file has a failed assertion and no file-level error; svelte-check: the
     mission-shell suite gives 1 and the file is red, meaning a failed vitest assertion in it or a svelte-check entry
     of exit 1 for it, so a `logic` file red only at runtime on the scaffold, with no diagnostic, counts);
  4. every other file and suite in the run gives 0 or 1, or is accepted by its own rule (D12, or this rule), through
     `countBase` (D12, O5 a). For the mission-shell suite, `tools.svelte_check` and `tools.logic` must each give 0
     or 1 or be accepted.
  The vitest and svelte-check parts follow FR-018 exactly as the Node part, except condition 1's process check.
- **Evidence.** As D12: `final_tests_on_base_exit` stays raw, `final_tests_on_base_counted` is 1 and
  `final_tests_on_base_reason` is "missing relative module in overlaid tests" with the files and specifiers
  (worktree-relative). Red commits, the scaffold run and HEAD are judged by their raw exit.
- **Tests.** Pure, in `test:scripts`: `moduleRed` fed recorded result files for the accepted case and each refused
  case below. Real fixtures, in `test:story-flow`, a `tdd-check` run on a fixture repository for each of:
  - Node accepted: an overlaid `*.test.mjs` imports `../lib/new.mjs`, which the scaffold adds; counted 1, status
    `pass` at a green HEAD;
  - Node refused, each `final_tests_on_base_counted` 2 and status `fail`: a bare package specifier; the error raised
    for an import in a source file the test imports (not an overlaid test file); a module that also does not exist
    at HEAD; no scaffold; the error raised in a child process the test starts;
  - mission-shell accepted: an overlaid `test/logic/**/*.test.ts` imports `../../src/core/new` (extensionless, as
    the `logic` tests write it), which the scaffold adds as `src/core/new.ts`, and fails only at runtime on the
    scaffold (it type-checks there, so svelte-check reports nothing for it); vitest `logic` and svelte-check's
    TS2307 are both accepted, the fixture asserts that svelte-check is accepted through the file's failed vitest
    assertion, counted 1, status `pass` at a green HEAD; and a type test outside `test/logic/` importing `./new.js`,
    accepted through svelte-check alone (the `.js` to `.ts` substitution);
  - vitest `logic` refused: a bare package; an error from a source file; an extensionless specifier with no
    candidate at HEAD (no `.ts`, `.tsx` or `/index.ts`); no scaffold; the accepted import error next to an unhandled
    rejection in another `logic` test file (stays 2, `unhandled` recorded);
  - svelte-check TS2307 refused: a bare package; the diagnostic located in a source file; a module also missing at
    HEAD (no candidate exists); no scaffold;
  - combined (O5 a): a phase whose base run has an accepted cargo compile-red and an accepted Node import error
    counts 1 with both reasons.

## Operator questions

All decided.

- **O1** (from the fork decision PLAN-CI-PERF-1-002 b), **decided 2026-12-21, relayed by the orchestrator: as
  planned.** The worktree is made with `mktemp -d` when that is on the main checkout's filesystem, otherwise in a
  hidden sibling directory of the main checkout, and any location with a `node_modules` ancestor is refused (D2).
- **O2** (from D12's note), **decided 2026-12-21, relayed by the orchestrator: yes.** A crate the phase adds to a
  `Cargo.toml` counts under FR-016 (its E0432/E0433 on base) when the scaffold check gives an assertion red (D12).

- **O3** (svelte-check's TS2307 next to FR-018's vitest rule), **decided 2026-12-21, relayed by the orchestrator:
  (a).** TS2307 counts under the same three conditions as FR-018: an overlaid test file, a relative specifier
  missing at base and present at HEAD (TypeScript's `.js` to `.ts` substitution allowed), and scaffold exit 1 (D14).
- **O4** (`scripts/contract/drift.test.mjs` reads `gates/plants/contract/plant.json`), **decided 2026-12-21, relayed
  by the orchestrator: (a).** Plants stay with the Node suite only; the PR's CI catches contract drift (D4).
- **O5** (FR-016 and FR-018 in one base run), **decided 2026-12-21, relayed by the orchestrator: (a).** Each unusable
  suite may be accepted by its own rule, and the base run records every reason (D12 `countBase`, D14).

## Project Structure

### Documentation (this feature)

```text
specs/014-story-test-ts-suites/
├── plan.md            # this file
├── research.md        # R-01..R-12
├── data-model.md      # suite, selection, run evidence
├── quickstart.md      # validation runs
├── contracts/
│   ├── story-suites.md    # selection CLI, mapping, compileRed, moduleRed
│   └── exit-mapping.md    # per-tool exit mapping, setup, runner environment, D12 and D14 rules
└── tasks.md           # /speckit-tasks
```

### Source Code (repository root)

```text
tooling/speckit/
├── bin/
│   ├── story-test.sh            # runner: four suites, selection env, parallel node/contract, hook, cargo JSON and --no-fail-fast, orphan tests, result file
│   ├── story-setup.sh           # NEW: packageManager check, offline install without scripts, manifest restore, cargo fetch
│   ├── story-suites.mjs         # NEW: path-to-suite mapping, selection CLI, compileRed, moduleRed
│   ├── story-missing-hook.mjs   # NEW: --import hook (registerHooks) that logs unresolved bare packages and relative misses
│   ├── story-vitest-reporter.mjs # NEW (phase 5, only if R-12 picks the reporter hook): records vitest's unhandled errors
│   └── missing-deps.mjs         # unchanged probe
├── extensions/story/
│   ├── story-config.yml         # setup_command, test_command, test_pathspec, prose
│   └── scripts/{common.sh,red.sh,tdd-check.sh}  # STORY_TOOLING, clean env, worktree location, story_select,
│                                                # setup overlay, clean-tooling check, tooling_tree, D12, D14
└── test/
    ├── lib/story-env.mjs              # NEW: clean child environment for nested runs
    ├── story-suites.test.mjs          # NEW (test:scripts): mapping, shared inputs, uncovered, svelte_only, override, drift guard, gates/plants, compileRed, moduleRed
    ├── story-test-exit.test.mjs       # NEW (test:scripts): exit mapping from recorded output and stub tools, env guard, flag guard
    ├── story-test-fixtures.test.mjs   # NEW (test:story-flow): real svelte-check/vitest/node/cargo fixtures, setup fixtures, D12 and D14 tdd-check fixtures
    ├── story-test-worktree.test.mjs   # NEW (test:story-flow): #63 reproduction (FR-011, SC-002)
    ├── story-test-lists.test.mjs      # NEW (test:scripts): every tooling test file in exactly one list
    └── tdd-check.test.mjs             # extended (test:scripts, stub test_command): shared selection, clean tooling,
                                       # tooling_tree, red re-judged, nested env, D12 and D14 with recorded results
.specify/extensions/story/             # synced copies
scripts/contract/check.mjs, check.test.mjs   # FR-012
package.json                                 # test:scripts gains the pure tests; new test:story-flow
docs/development-workflow.md, docs/ci.md     # FR-010, FR-014, D13
```

**Structure Decision**: Everything stays in the existing tooling layout. The new helpers sit next to the runner in
`tooling/speckit/bin`, which is not copied into `.specify/`.

## Phasing (input to /speckit-tasks)

1. **Worktree dependencies and honest Node results** (US2, #63): D1, D2, D6, D7 (including the `contract` split),
   D8, D9, D13. Red: the worktree reproduction test, setup fixtures (store miss by name, packageManager, postinstall,
   worktree location; packageManager and devEngines.packageManager), ESM and CJS child fixtures, the parallel two-file
   fixture, the env and dirty-tooling fixtures, the contract root tests.
2. **mission-shell suite** (US1): D5, plus the `svelte_only` log line and the helper fixture. Red: fixture repos for
   each mapping in SC-005 that concerns mission-shell.
3. **Selection and flow wiring** (US3, US4): D3, D4 (including `gates/plants/**` owned by `node`), D10, D11, and the
   remaining SC-005 cases (absent suite root, empty selection, override, `gates/plants/**`). Red: story-suites and the
   tdd-check tests.
4. **Rust compile-red on base** (US5): D12, after phase 3, which provides the overlay list and the result file,
   including the runner's `--no-fail-fast`, `test_targets[]`/`failed_binaries[]` and `orphan_tests[]`. Red:
   `compileRed` with recorded cargo JSON and scaffold results; the `Running` attribution and orphan exit from
   recorded output; the fixture-crate `tdd-check` runs, including the crate added in the scaffold (O2), the binary
   the phase adds (amendment 4) with its refused case, the per-binary refused cases (PLAN-FRESH-2-004 b) and the
   crate the phase adds (amendment 5) with its refused cases.
5. **Missing relative module on base** (US6): D14, the D6 `STORY_MODULE_LOG` records, the per-tool mission-shell
   result entries and the `unhandled` source (R-12), after phase 4, which provides the counted-exit evidence fields.
   Red: `moduleRed` with recorded result files (candidates, per-tool entries, `unhandled`); the Node and vitest
   `logic` and svelte-check fixture `tdd-check` runs for the accepted and refused cases, and `countBase` (O5).

## Complexity Tracking

No violations.
