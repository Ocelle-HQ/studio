# Feature Specification: Story test suites for TypeScript and Svelte, and Node dependencies in red/green worktrees

**Feature Branch**: `claude/tooling-story-test-suites`

**Created**: 2026-12-21

**Status**: Approved

**Input**: Triage 014 (`triage/014-story-test-ts-suites.md`, approved): "Make the story flow's test-first evidence
work for TypeScript and Svelte per triage 014: add a mission-shell suite (vitest projects logic and unit,
svelte-check typecheck) to tooling/speckit/bin/story-test.sh under the 0/1/other exit contract, decide whether
mission-ui and storybook TS tests join or are out of scope, install Node dependencies offline from the shared pnpm
store in setup_command with a measured cost per worktree, make the two hygiene tests of #63 pass in a temporary
worktree with a test that reproduces it, so an unchanged base exits 0; state how tdd-check behaves until #62 lands."

## Context

The story flow records test-first evidence by running the configured test command in throwaway worktrees: at each
red commit (`red.sh`), and in `tdd-check.sh` at the red commits, on base with the final tests overlaid, on the
scaffold, and at HEAD. Today that command runs only Node `*.test.mjs` files and the Rust workspace. Three gaps
follow:

1. **TypeScript and Svelte tests are invisible.** Mission 009's tests are vitest and svelte-check tests
   (`*.test.ts`) in `packages/mission-shell`. A red commit of such tests runs nothing that fails, so `red.sh`
   records no red commit and `tdd-check` fails the phase (mission 009, PR #68,
   `specs/009-mission-shell-follow-ups`, analysis finding I1).
2. **Worktrees have no Node dependencies (#63).** Setup runs only a Rust fetch. Test files that import a package are
   reported as skipped (19 of 41 files on the deps chore). Two hygiene tests fail outright in the worktree, because
   they start a child process that cannot load its package. The runner then counts the failure as an assertion
   failure, so a missing dependency reads as red evidence.
3. **One unrelated failure decides every check.** The whole command runs in every worktree, so the kitty-core flake
   (#62) or any unrelated failure on base makes the check `fail` for every phase.

### Measured on this branch (2026-12-21, fresh detached worktree, shared pnpm store warm)

| Step | Wall time | Result |
|---|---|---|
| `pnpm install --frozen-lockfile --offline` | 1.9 s | ok |
| the two #63 hygiene test files (with dependencies) | 0.4 s | 27 pass, 0 fail |
| mission-shell vitest `logic` | 2.5 s | 14 files, 338 tests pass |
| mission-shell vitest `unit` (browser mode) | 1.7 s | unusable: the pinned headless Chromium build is not in the shared browser cache (the container's pre-installed browser cache has build 1243; vitest asks for 1234), and the download host is blocked. With the pre-installed browser mapped in, 12 of 17 `unit` files still fail on the stale `@spec-kitty/elements` import. Dormant in CI and `gates/dormant.json` until #9-#14 (FR-002). |
| mission-shell svelte-check | 5.8 s | 0 errors, 0 warnings |
| mission-ui vitest `unit` (browser mode, 183 files) | 2.6 s | unusable: same browser gap |
| current runner, all suites, no setup | 190 s | exit 2: cargo built cold and could not resolve offline without `cargo fetch`; 3 `scripts/contract/*.test.mjs` files fail as `root` (see FR-012) |

The 1.9 s install assumes a warm store. A cold store (first install in a container) took 6.1 s online. The
per-worktree cost of the Rust fetch is not measured yet; the plan measures it (SC-003). All timings are from one
cloud container (Linux, shared pnpm store and cargo registry cache warm) and are recorded measurements, not
portable limits.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A TypeScript phase gets real red and green evidence (Priority: P1)

An implementer working on a mission-shell phase commits failing `*.test.ts` tests alone, runs `red.sh`, implements,
and runs `tdd-check`. The red commit is recorded with an assertion-failure exit. The final tests fail on base and
pass at HEAD. The check reports `pass` without hand-run evidence.

**Why this priority**: Mission 009 is blocked on it, and every future frontend mission has the same gap.

**Independent Test**: In a scratch repository fixture, commit a failing vitest test in the `logic` project under the
mission-shell layout. `red.sh` records it with exit 1. After a green commit, `tdd-check` reports `pass`.

The suite mirrors CI's "Gate: mission-shell": svelte-check plus the vitest `logic` project (FR-002). Runtime red
evidence therefore comes from `logic` tests and type tests; the browser-mode `unit` project stays dormant.

**Acceptance Scenarios**:

1. **Given** a red commit that adds a failing vitest expectation in the mission-shell `logic` project
   (`test/logic/**`), **When** `red.sh` runs, **Then** it records the commit with exit code 1.
2. **Given** a red commit whose only failure is a type error in a mission-shell `*.test.ts` file (a type test)
   that is not an unresolved module or package, **When** `red.sh` runs, **Then** it records exit 1 (see FR-004).
3. **Given** a type error or a syntax error in a mission-shell source file (not a test file), **When** the suite
   runs, **Then** the exit is 2 (unusable), never 1.
4. **Given** a mission-shell `logic` run that collects zero tests, **When** the suite runs, **Then** the exit is 2
   and the log says why.
5. **Given** a green HEAD on an unchanged mission-shell, **When** the suite runs, **Then** it exits 0.
6. **Given** a changed test file in the `unit` project (a mission-shell `test/**/*.test.ts` outside `test/logic/`)
   whose only failure is a runtime expectation, **When** the suite runs, **Then** it is covered by svelte-check only:
   the result follows svelte-check (here 0, so `red.sh` records no red commit), and the log states that the file's
   runtime assertions did not run. Such a phase needs its red evidence from a `logic` test or a type test.
7. **Given** a red commit whose mission-shell `*.test.ts` file imports a relative module the phase has not written
   yet, **When** `red.sh` runs, **Then** the exit is 2 (unusable), never 1, from svelte-check (FR-004) and from
   vitest (FR-003) alike, and the log names the unresolved module. A test that needs a new module gets it from the
   phase's scaffold commit, as for Rust. In `tdd-check`'s final-tests-on-base run only, FR-018 may count such a
   vitest import error as red (US6-7), and svelte-check's TS2307 for the same import under the same conditions
   (US6-9; *operator answer 2026-12-21, plan O3, option a*).
8. **Given** a red commit that changes a mission-shell test helper (a file under `packages/mission-shell/test/**`
   that is not a `*.test.ts`, for example `test/support/*.ts`) together with a failing type test, **When** `red.sh`
   runs, **Then** the commit counts as tests-only, and a diagnostic in the helper that is not an unresolved module or
   package counts as test-located, so the exit is 1 (FR-004, FR-008). *Operator fork decision 2026-12-21, squad
   round 1 (PLAN-CORRECTNESS-1-007, option a).*

---

### User Story 2 - Worktrees have their Node dependencies, and a missing one never reads as red (Priority: P1)

Every red/green worktree installs Node dependencies offline from the shared store before the tests run. No test file
is skipped for a missing package. If a package is still missing at run time, the result is unusable (exit 2), never
an assertion failure: whether the Node suite, a child process, vitest or svelte-check reports it, and also when
svelte-check locates the unresolved import in a test file.

**Why this priority**: This is #63. Without it, half the Node tests never run, and two produce false red evidence.

**Independent Test**: In a fresh worktree of an unchanged commit, the Node suite runs every tracked `*.test.mjs`
file, including the two hygiene tests, which pass. Separately, a fixture test that starts a child process that
cannot find a package yields exit 2.

**Acceptance Scenarios**:

1. **Given** a fresh worktree of `main` with the store warm, **When** setup runs, **Then** dependencies install
   offline and the Node suite reports "ran N of N files" with no SKIPPED line.
2. **Given** `scripts/hygiene/cargo-pins.test.mjs` and `scripts/hygiene/rust-toolchain.test.mjs`, **When** they run
   in a temporary worktree, **Then** both pass. A tooling test reproduces the worktree condition: detached
   worktree, git common dir elsewhere, dependencies from setup.
3. **Given** a lockfile that needs a package that is not in the shared store, **When** setup runs, **Then** setup
   fails, the run is exit 2, and the log names the missing package. No network fallback happens.
4. **Given** a test whose child process fails with "Cannot find package", **When** the Node suite runs it, **Then**
   the result is exit 2 (unusable), not exit 1.
5. **Given** the account `root` (or any other shared account name the hygiene rules skip), **When** the
   `scripts/contract/*.test.mjs` files run, **Then** they pass: fixture text containing the word "root" is not
   flagged (FR-012).
6. **Given** a contract-checker run under an account name that is not a shared account, **When** checked text
   contains that name, **Then** the username rule still flags it. The hygiene gate and `HYGIENE_FORBIDDEN_NAMES`
   behave exactly as before (FR-012).
7. **Given** a mission-shell `*.test.ts` file that imports a package the worktree does not have (for example the
   final tests overlaid on base in a phase that adds that package), **When** the mission-shell suite runs, **Then**
   svelte-check reports the unresolved import in the test file and the result is exit 2 (unusable), not exit 1
   (FR-004). The vitest `logic` project gives 2 for the same import (FR-003).
8. **Given** a commit whose `packageManager` or `devEngines.packageManager` names a pnpm version other than the
   main checkout's, or one that is not already cached, **When** setup runs, **Then** setup fails with exit 2 naming the
   version, and no pnpm binary is downloaded or run (FR-006).
9. **Given** a commit whose root or workspace `package.json` has a lifecycle script (for example `postinstall`),
   **When** setup runs, **Then** the script does not run and leaves no trace (FR-006). *Operator fork decision
   2026-12-21, squad round 1 (PLAN-SECURITY-1-002, option a).*
10. **Given** a phase that adds a package, with the manifest and lockfile change committed before the red commit
    (normally in the scaffold commit), **When** `tdd-check` runs, **Then** the red commit and the final tests on base
    and on the scaffold can give exit 1. **Given** the same phase with the dependency added after the red commit,
    **Then** the re-run red commit gives exit 2 and the check names it as unusable red evidence.

---

### User Story 3 - Only the suites a phase affects decide its evidence (Priority: P2)

The runner chooses its suites from the paths the phase changes, by a mapping fixed in the tooling. A
TypeScript-only phase is not judged by Rust results, and a phase cannot leave out a suite whose files it changed.

**Why this priority**: This keeps the #62 flake and unrelated failures out of phases they do not concern, and keeps
a focused run under the 60 s budget.

**Independent Test**: Fixture phases that change only mission-shell files, only Rust files, a shared root file, and
a test file no suite covers. Check which suites run in each and what exit results.

**Acceptance Scenarios**:

1. **Given** a phase that changes only `packages/mission-shell/**`, **When** `tdd-check` runs, **Then** every
   worktree in that check (red commits, base and scaffold with the final tests overlaid, HEAD) runs the mission-shell
   suite, and neither cargo nor the Node suite.
2. **Given** a phase that changes `packages/mission-shell/**` and a `*.test.mjs` file elsewhere, **When**
   `tdd-check` runs, **Then** every worktree runs the mission-shell and Node suites, and not cargo.
3. **Given** a phase that changes a shared input (a root lockfile, a root manifest or toolchain file,
   `tsconfig.base.json`, `contracts/**`, or `tooling/speckit/**`), **When** `tdd-check` runs, **Then** all covered
   suites run.
4. **Given** a phase that changes a test file that no covered suite runs (for example under
   `packages/mission-ui` or `apps/storybook`), **When** `red.sh` or `tdd-check` runs, **Then** the result is
   unusable (exit 2) and the log names the uncovered file. A test that did not run never counts as red or green.
5. **Given** a red commit that changes only mission-shell `logic` test files, and a phase HEAD that also changes a
   Rust crate, **When** `red.sh` runs at the red commit, **Then** it selects the mission-shell suite only (from the
   phase base to the red commit) and records exit 1. **When** `tdd-check` later runs, **Then** it re-runs that red
   commit with its own selection (mission-shell and cargo, from the phase base to HEAD), and the red commit must
   still give exit 1 there.
6. **Given** a phase whose changes no suite owns and that changes no test file (for example docs only), **When**
   `red.sh` or `tdd-check` runs, **Then** the selection is empty and the result is exit 2: no suite gave evidence.
7. **Given** an explicit suite override in the environment, **When** it would drop a suite the changed paths
   require, **Then** the run is exit 2. An override may add suites, never remove required ones.
8. **Given** a caller's shell that has a suite restriction, a test-file filter or a `NODE_OPTIONS` preload set,
   **When** `red.sh` or `tdd-check` runs, **Then** none of them reaches the worktree runs: the flow sets the
   selection itself, and every selected file runs (FR-009).
9. **Given** a phase that changes only `packages/mission-ui` sources that some `*.test.mjs` files read, **When**
   `tdd-check` runs, **Then** it selects the mission-shell suite and not the Node suite. The selection covers the
   phase's own tests, not regressions in suites it did not select; CI is the regression gate (FR-008). *Operator
   fork decision 2026-12-21, squad round 1 (PLAN-FRESH-1-004, option b).*
10. **Given** a selected suite whose root is absent in the worktree (no `Cargo.toml`, no `packages/mission-shell`,
    no tracked test file for the suite), **When** the runner runs, **Then** that suite gives exit 2 with a log line
    naming it, never 0 (SC-006).
11. **Given** uncommitted changes under `tooling/speckit` or `.specify/extensions/story` in the main checkout,
    **When** `red.sh` or `tdd-check` runs, **Then** it reports `unavailable` and records nothing as evidence
    (FR-017).
12. **Given** a phase that changes only `gates/plants/**` files (for example a `plant.json`), **When** `red.sh` or
    `tdd-check` runs, **Then** the Node suite is selected and runs, and the files are not uncovered: the Node suite's
    `scripts/gate-proof/gate-proof.test.mjs` and `scripts/hygiene/hygiene.test.mjs` read them (FR-008). A changed
    `gates/**/*.selftest.ts` is still uncovered (exit 2). *Operator scope amendment 2 (i), 2026-12-21, relayed by the
    orchestrator, from mission 005.*

---

### User Story 4 - The #62 flake is visible, not hidden, until op 004 lands (Priority: P3)

Op 004 is the Rust lane's fix for the kitty-core supervisor flake #62 (PR #65). Until it lands, a phase that selects the
Rust suite can fail at random. The flow neither hides this nor retries quietly.

**Independent Test**: Docs and a fixture: a cargo failure in the known flaky test is reported as `fail` with the
test named in the log. No automatic rerun appears in any log.

**Acceptance Scenarios**:

1. **Given** a Rust phase where the kitty-core supervisor test fails once, **When** `tdd-check` runs, **Then** it
   reports `fail` with `head_exit` 1, and the log names the failing test.
2. **Given** that result, **When** the operator reviews it, **Then** the existing "phase N" accept gate is the only
   way to accept it. The flow documentation says so, naming #62.

### User Story 5 - A Rust phase whose tests call API the phase adds can pass `tdd-check` (Priority: P2)

Rust phases (missions 005 and 006) write their final tests in a crate's `tests/` directory against API the phase
adds. With those tests overlaid on base, the cargo suite fails to build (exit 2), so the "final tests on base" check
fails every such phase, although their specs count compile-red as red. A narrow rule counts that build failure as red
when the compiler shows that only the phase's new items are missing and the scaffold run proves the tests are red on
an assertion. *Operator scope amendment 2026-12-21, relayed by the orchestrator (FR-016).*

**Why this priority**: Missions 005 and 006 cannot pass `tdd-check` without it.

**Independent Test**: Fixture crates with a scaffold commit (the new API with no behaviour) and final tests in
`tests/`. Run `tdd-check` and read `final_tests_on_base_exit` and the reason recorded with it.

**Acceptance Scenarios**:

1. **Given** final tests in `crates/<c>/tests/` whose only compiler errors on base are unresolved items (E0425,
   E0412, E0433, E0599 or E0432) located in those overlaid test files, and a scaffold run in which the cargo suite
   gives exit 1 and the test binary of every test target that reported such an error fails on an assertion,
   **When** `tdd-check` runs, **Then** the final-tests-on-base run counts as red (1), and
   `tdd-check.json` records the runner's exit 2, the counted 1 and the reason.
2. **Given** the same phase where an overlaid test file has a syntax error on base, **When** `tdd-check` runs,
   **Then** the final-tests-on-base run stays exit 2.
3. **Given** the same phase where one error on base is a type mismatch (for example E0308), alone or next to
   unresolved-item errors, **When** `tdd-check` runs, **Then** it stays exit 2.
4. **Given** the same phase where an error is located in a file under `src/` (or any file the phase did not
   overlay), **When** `tdd-check` runs, **Then** it stays exit 2.
5. **Given** the same phase without `reviews/phase-N/scaffold.sha`, or with a scaffold run in which the cargo suite
   does not give exit 1, **When** `tdd-check` runs, **Then** the final-tests-on-base run stays exit 2.
6. **Given** any other run (a red commit, the scaffold run, HEAD) or any other suite, **When** it fails to build,
   **Then** the rule does not apply and the exit is 2. Another selected suite that is unusable in the base run keeps
   that run at 2, unless FR-018 accepts that suite; then the run counts as 1 and `tdd-check.json` records both
   reasons. *Operator answer 2026-12-21, relayed by the orchestrator (plan O5, option a).*
7. **Given** a final test in `crates/<c>/tests/` that runs a binary through `env!("CARGO_BIN_EXE_<name>")`, where
   `<name>` is a `[[bin]]` or `src/bin/` target the phase adds (present at HEAD, absent at base), whose only error on
   base is "environment variable `CARGO_BIN_EXE_<name>` not defined" in that overlaid test file, and a scaffold run
   that gives exit 1, **When** `tdd-check` runs, **Then** the final-tests-on-base run counts as red (1). *Operator scope
   amendment 4, 2026-12-21, relayed by the orchestrator; source: mission 005 phase 2.*
8. **Given** the same error for a binary that already exists on base, or any other rustc error without a code,
   **When** `tdd-check` runs, **Then** the final-tests-on-base run stays exit 2.
9. **Given** the same phase as in scenario 1, where the phase also changes a `*.test.mjs` file, and on the scaffold
   the Rust final tests pass while the Node test fails (the scaffold run as a whole gives exit 1), **When**
   `tdd-check` runs, **Then** the final-tests-on-base run stays exit 2: the cargo suite's own scaffold result is not
   an assertion red. *Operator fork decision 2026-12-21, squad round 2 (PLAN-FRESH-2-004, option b).*
10. **Given** the same phase as in scenario 1, where on the scaffold the overlaid test files' binaries pass and only a
    test binary not built from an overlaid file fails (for example the #62 kitty-core supervisor test), **When**
    `tdd-check` runs, **Then** the final-tests-on-base run stays exit 2. *Operator fork decision 2026-12-21, squad
    round 2 (PLAN-FRESH-2-004, option b).*
11. **Given** a phase that adds a crate (its `Cargo.toml` and the root `[workspace] members` entry in the scaffold
    commit) with final tests in its `tests/`, so that on base those overlaid test files belong to no workspace member
    and cargo does not compile them, and a scaffold run in which the test binary built from each such file fails on
    an assertion, **When** `tdd-check` runs, **Then** the final-tests-on-base run counts as red (1), and
    `tdd-check.json` records the runner's exit 2, the counted 1 and the reason naming the files. *Operator scope
    amendment 5, 2026-12-21, relayed by the orchestrator (PLAN-FRESH-2-005, option b).*
12. **Given** the phase of scenario 11 where such a file's test binary passes on the scaffold, or there is no
    scaffold, **When** `tdd-check` runs, **Then** the final-tests-on-base run stays exit 2. In any run where an
    overlaid cargo test file belongs to no workspace member, the runner's cargo suite gives exit 2 with a log line
    naming the file, never 0 (SC-006). *Operator scope amendment 5, 2026-12-21, relayed by the orchestrator.*

### User Story 6 - A Node or vitest phase whose tests import a module the phase adds can pass `tdd-check` (Priority: P2)

Mission 005 phase 3 and op 003 phase 1 write final `*.test.mjs` tests that import a relative module the phase adds.
Overlaid on base, the import fails with `ERR_MODULE_NOT_FOUND`, the file is unusable (exit 2), and the "final tests
on base" check fails the phase. A narrow rule counts that import error as red when the module is the phase's own new
file and the scaffold run proves the same tests red on an assertion. The same rule applies to an import error in
the mission-shell vitest `logic` project. *Operator scope amendment 2 (ii), 2026-12-21, relayed by the
orchestrator, from mission 005; vitest `logic`: operator scope amendment 3, 2026-12-21, relayed by the orchestrator
(FR-018).*

**Why this priority**: Mission 005 phase 3 and op 003 phase 1 cannot pass `tdd-check` without it.

**Independent Test**: Fixture repositories with a scaffold commit that adds the module (no behaviour) and final
tests that import it relatively. Run `tdd-check` and read `final_tests_on_base_exit`, `final_tests_on_base_counted`
and the reason.

**Acceptance Scenarios**:

1. **Given** an overlaid `*.test.mjs` file whose only error on base is `ERR_MODULE_NOT_FOUND`, raised in the test
   file's own process for its import of a relative specifier that resolves to a file absent at base and present at
   HEAD, and a scaffold run in which the same file gives exit 1, **When** `tdd-check` runs, **Then** the
   final-tests-on-base run counts as red (1), and `tdd-check.json` records the runner's exit 2, the counted 1 and
   the reason.
2. **Given** the same phase where the specifier is a bare package name, **When** `tdd-check` runs, **Then** the run
   stays exit 2.
3. **Given** the same phase where the error is raised for an import in a source file (not a test file the phase
   overlaid), **When** `tdd-check` runs, **Then** it stays exit 2.
4. **Given** the same phase where the imported module does not exist at HEAD either, **When** `tdd-check` runs,
   **Then** it stays exit 2.
5. **Given** the same phase without `reviews/phase-N/scaffold.sha`, or with a scaffold run in which that file does not
   give exit 1, **When** `tdd-check` runs, **Then** it stays exit 2.
6. **Given** the same phase where the error is raised in a child process the test starts, **When** `tdd-check` runs,
   **Then** it stays exit 2.
7. **Given** an overlaid mission-shell `test/logic/**/*.test.ts` file whose only vitest error on base is an import of
   a relative specifier written as the `logic` tests write it (extensionless, for example `../../src/core/new`)
   that has a TypeScript resolution candidate (FR-018 condition 2) present at HEAD and none at base, and a scaffold
   run in which the same file fails on an assertion, **When** `tdd-check` runs, **Then** the vitest `logic` result
   counts as red (1). The same refusals hold for vitest: a bare package, an error from a source file, a specifier
   with no candidate at HEAD (a module also missing at HEAD), and no scaffold each keep it at 2, and so does an
   unhandled error anywhere in the same vitest run, next to the accepted import error. svelte-check's TS2307 for
   the same import counts under the same conditions (US6-9), also when that file is red on the scaffold only at
   runtime (a failed vitest assertion, no svelte-check diagnostic), so the mission-shell suite counts as 1.
8. **Given** any other run (a red commit, the scaffold run, HEAD), **When** a test file hits the same import error,
   **Then** the rule does not apply and the exit is 2. Another file or suite that is unusable in the base run keeps
   that run at 2, unless its own rule (FR-016 or FR-018) accepts it; then the run counts as 1 and records every
   reason. *Operator answer 2026-12-21, relayed by the orchestrator (plan O5, option a).*
9. **Given** an overlaid mission-shell test file (under `test/**`) whose svelte-check diagnostic on base is TS2307
   for a relative specifier with a TypeScript resolution candidate (for example `.js` substituted by `.ts`, or an
   extensionless specifier completed with `.ts`) present at HEAD and none at base, every other diagnostic
   test-located and not in the unresolved set, and a scaffold run in which the mission-shell suite gives exit 1 and
   that file is red (a failed vitest assertion in it, or a test-located diagnostic in it that is not in the
   unresolved set), **When** `tdd-check` runs, **Then** the svelte-check result counts as red (1).
   A TS2307 for a bare package, one located in a source file, one whose module is also missing at HEAD, or one with
   no scaffold keeps it at 2. *Operator answer 2026-12-21, relayed by the orchestrator (plan O3, option a).*

### Edge Cases

- An old red commit has a lockfile from before a dependency change. If the store has its packages, the install
  succeeds. If it doesn't, the result is exit 2 with the package named (US2-3).
- Overlay runs (final tests on base or scaffold) take the test files from HEAD but the lockfile from base. The
  install follows base's lockfile, so a test that needs a newly added package is exit 2 on base, not red, in
  vitest (FR-003) and svelte-check (FR-004) alike, even though svelte-check locates the error in the test file. This
  decides whether a phase that adds a dependency can ever pass `tdd-check`. The plan MUST decide whether the overlay
  includes HEAD's lockfile and add a scenario for a phase that adds a package. Decided: setup installs with HEAD's
  manifests and lockfile, then the run commit's `package.json` files, `pnpm-workspace.yaml` and lockfile are
  restored before the tests run, so the manifests under test (for example `exports`) are the run commit's (*operator
  fork decision 2026-12-21, squad round 1, PLAN-CORRECTNESS-1-005 option a*). The dependency change is committed
  before the red commit, normally in the scaffold commit (US2-10).
- The install runs in a worktree of an arbitrary branch commit, so it runs no lifecycle script at all: not the
  root's or a workspace package's own scripts, and not the dependency builds `allowBuilds` would allow (esbuild,
  rs-module-lexer). The suites need none of them. *Operator fork decision 2026-12-21, squad round 1
  (PLAN-SECURITY-1-002, option a).*
- Running as the account `root` (every cloud session) makes `scripts/contract/*.test.mjs` fail on base and head
  alike today; FR-012 folds the narrow fix.
- The browser-mode `unit` project of mission-shell does not run (FR-002). A changed `unit` test file is covered by
  svelte-check only, and the log says its runtime assertions did not run (US1-6).
- A diagnostic or error that reports an unresolved module or package is exit 2 wherever it is located, also in a
  `*.test.ts` file, whether the target is a package or a relative module (FR-003, FR-004, US1-7, US2-7). A red test
  that needs a module that does not exist yet gets it from the phase's scaffold commit. The runner's exit stays 2;
  only `tdd-check`, in its final-tests-on-base run, may count a relative import of the phase's new module as red
  (FR-018, US6).
- A changed non-`*.test.mjs` file under `tooling/speckit/test/**` (a fixture or helper) is a test file covered by
  the Node suite (FR-008). A changed file under `packages/mission-shell/test/**` that is not a `*.test.ts` (a helper)
  is a test file covered by the mission-shell suite (FR-008, US1-8).
- A suite that runs zero tests, or whose root is absent, is exit 2. An empty selection is exit 2 (US3-6, US3-10).
- A change to a path that some suite's tests read but that suite does not own (for example mission-ui sources read
  by `*.test.mjs` files) does not select that suite. CI catches such regressions (FR-008, US3-9).
- A crate the phase adds is not a workspace member on base, so cargo does not compile its overlaid tests there. The
  runner gives exit 2 naming each such file, never 0, and FR-016 counts it as red only when the file's test binary
  fails on an assertion on the scaffold (US5-11, US5-12). *Operator scope amendment 5, 2026-12-21, relayed by the
  orchestrator.*
- A Rust final test that fails to build on base counts as red only under FR-016's narrow rule. The rule's codes
  E0432 and E0433 also cover a crate the phase adds to a `Cargo.toml`: such a crate counts under FR-016 when the
  scaffold run gives an assertion red (exit 1). *Confirmed by the operator 2026-12-21, relayed by the orchestrator
  (plan O2).*
- A changed `gates/plants/**` file is owned by the Node suite (FR-008, US3-12); `gates/**/*.selftest.ts` is still
  uncovered.
- `red.sh` and `tdd-check` may select different suites for the same red commit (FR-008, US3-5).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The test command MUST keep the exit contract: 0 when every selected suite passed, 1 when at least one
  assertion failed and no suite was unusable, any other value (2) when any selected suite could not give evidence
  (tool did not start, compile, syntax or config error, missing package or unresolved module wherever the tool
  locates it, zero tests collected). Unusable outranks failed.
- **FR-002**: The test command MUST add a `mission-shell` suite that mirrors CI's "Gate: mission-shell": the
  svelte-check typecheck and the vitest `logic` project of `packages/mission-shell`, each mapped onto the contract.
  The browser-mode vitest `unit` project MUST stay out of the suite, as it is dormant in CI and `gates/dormant.json`
  until `packages/mission-ui` no longer imports `@spec-kitty/*` (#9-#14). A changed test file in the `unit` project
  counts as covered by svelte-check only, and the log MUST state that its runtime assertions did not run. Turning
  `unit` on is a follow-up, together with #9-#14 (#69). *Operator decision 2026-12-21
  (SPEC-1-02, answer A).*
  *Superseded in part by spec 032 (FR-003, FR-008, FR-012): the `mission-shell` suite runs the browser `unit` project
  next to svelte-check and `logic` when the phase changes a mission-shell test file or helper outside `test/logic/`,
  and a changed `unit` test file is no longer "covered by svelte-check only". The CI `unit-tests` gate and
  `gates/dormant.json` are unchanged (032 FR-016); #69 stays open for that bullet.*
- **FR-003**: A vitest run MUST map to 1 only when tests ran and at least one failed on an expectation. A
  collection, import or transform error MUST map to 2, including an import of a package or relative module that
  does not resolve.
- **FR-004**: A svelte-check result MUST map to 2 when any diagnostic reports an unresolved module or package
  (a package import or a relative import that does not resolve), wherever it is located, including a mission-shell
  `*.test.ts` file; when any diagnostic is located outside mission-shell `test/**`; or when svelte-check fails to run.
  Otherwise it MUST map to 1 when every error or warning is located under mission-shell `test/**` (its `*.test.ts` files
  and their helpers). So the same missing import is 2 in svelte-check and in vitest (FR-003), and a missing package
  never reads as red (FR-001, US2). *Recommendation, open question 2. Test-located widened from `*.test.ts` to
  `test/**`: operator fork decision 2026-12-21, squad round 1 (PLAN-CORRECTNESS-1-007, option a).* The runner's
  mapping is unchanged by FR-018, which only `tdd-check` applies to its final-tests-on-base run.
- **FR-005**: `packages/mission-ui` and `apps/storybook` tests MUST NOT join now. They are out of scope, as covered
  by FR-008. *Recommendation, open question 1.*
  *Superseded in part by spec 032 (FR-002, FR-008): `packages/mission-ui` tests join as the `mission-ui` suite (vitest
  `unit`, then `perf`, in headless Chromium from the shared browser cache). `apps/storybook` stays out.*
- **FR-006**: `setup_command` MUST install Node dependencies offline, frozen to the worktree's lockfile, from the
  shared pnpm store, and MUST keep the Rust fetch. A failed install MUST fail setup (exit 2), and the log MUST name
  the missing package. It MUST NOT fall back to the network, and MUST NOT fetch, switch to or run a pnpm version
  other than the main checkout's: a commit whose `packageManager` or `devEngines.packageManager` names another
  version, or one that is not cached, is exit 2 (US2-8). The install MUST run no lifecycle script (US2-9; *operator fork
  decision 2026-12-21, squad round 1, PLAN-SECURITY-1-002 option a*). *Recommendation, open question 4.*
- **FR-007**: The Node suite MUST classify a missing package as unusable (exit 2), whether the test file or a child
  process it starts reports it, including when the child's stderr is not echoed, and whether the child loads it with
  `import` or `require`. A missing package that the test catches (an optional import) still counts as unusable. It MUST
  NOT count it as an assertion failure. Once FR-006 holds, the existing SKIPPED path no longer applies on a clean
  install, and any SKIPPED file MUST make the run unusable. The plan chooses how a child's missing package becomes
  visible when its stderr is discarded, and MUST show that it works (fixture in SC-005).
- **FR-008**: The tooling MUST select suites from changed paths, using a fixed path-to-suite mapping in the
  tooling, never a choice by the implementer:
  - `tdd-check` computes the selection once per run, from the paths changed between the phase base and HEAD, and
    every worktree of that run uses it (red commits, base and scaffold with the final tests overlaid, HEAD).
  - `red.sh` at a red commit computes it from the paths changed between the phase base and that red commit.
  - The two may differ: a red commit usually changes only test files, so `red.sh` may select fewer suites than
    `tdd-check`. This is safe because `tdd-check` re-runs every red commit with its own selection and requires exit 1
    there too, so recorded red evidence is re-judged, never trusted. Each selection contains every suite that owns a
    path changed in its range, so an owning suite is never dropped: a red test that `tdd-check`'s selection does
    not run cannot give exit 1 and the check fails, never passes.
  - The selection covers the phase's own tests, not regressions in suites it did not select. A suite whose tests
    read a changed path that the suite does not own (for example `*.test.mjs` files that read `packages/mission-ui`
    sources) is not run; CI is the regression gate for it. *Operator fork decision 2026-12-21, squad round 1
    (PLAN-FRESH-1-004, option b).*
  - A changed shared input selects all covered suites.
  - A "test file" is a path matched by the story config's `test_pathspec`. A changed test file that no selected
    suite runs makes the run exit 2. Covered today: `*.test.mjs` (Node suite; `scripts/contract/*.test.mjs` in the
    plan's `contract` suite); `crates/*/tests/**`, `apps/*/src-tauri/tests/**`, `apps/dashboard/server/tests/**`
    (cargo); mission-shell `test/logic/**/*.test.ts` (vitest `logic`), other mission-shell `*.test.ts` (svelte-check
    only, FR-002) and every other file under mission-shell `test/**` (helpers, added to `test_pathspec` as
    `packages/mission-shell/test/**`; mission-shell suite; *operator fork decision 2026-12-21, squad round 1,
    PLAN-CORRECTNESS-1-007 option a*); every other file under
    `tooling/speckit/test/**` (fixtures and helpers of the tooling's tests; Node suite, which runs the
    `*.test.mjs` files that use them, and `tooling/speckit/**` is a shared input anyway); `gates/plants/**` (Node
    suite, which owns it: `scripts/gate-proof/gate-proof.test.mjs` and `scripts/hygiene/hygiene.test.mjs` read it;
    *operator scope amendment 2 (i), 2026-12-21, relayed by the orchestrator, from mission 005*). Not covered, so
    exit 2: any other `*.test.ts`, `*.spec.ts` (for example `apps/storybook`) and `gates/**/*.selftest.ts`.
    *Superseded in part by spec 032 (FR-008, FR-012): covered also are `packages/mission-ui/test/**` (the
    `mission-ui` suite's `unit` and `perf`), mission-shell `*.test.ts` outside `test/logic/` (svelte-check and the
    browser `unit` project, no longer svelte-check only) and the `gates/*.selftest.ts` files `gates/vitest.config.ts`
    includes (the node suite's `gates` tool; any path under `gates/` is owned by the node suite). Mission-ui
    `*.test.ts` and those gate self-tests leave the "Not covered" list; `apps/storybook` `*.spec.ts`, any other
    `*.test.ts` and a gate self-test that config does not include stay on it. A shared input selects every
    non-browser suite; a browser project is selected only by its own package's tests until the transition flag
    `BROWSER_SELECTS_SOURCE` is flipped (032 contracts/story-suites.md).*
  - An empty selection (no owned path and no test file changed) is exit 2.
  - Each suite's owned path set is defined in the plan. The mission-shell suite owns `packages/mission-shell/**` and
    the workspace packages it depends on, so a change to one of their sources (for example `packages/mission-ui`)
    selects it.
  *Recommendation, open question 5; selection source per tool: operator answer 2026-12-21 (SPEC-1-03).*
- **FR-009**: An environment override MAY add suites, but MUST NOT remove a suite that FR-008 requires (exit 2 if
  it tries). In a flow run (`red.sh`, `tdd-check`) the selection, test-file filters and Node preloads of the
  caller's environment MUST NOT reach the worktree runs: the flow clears them and sets the selection itself
  (US3-8).
- **FR-010**: `tdd-check` MUST NOT rerun or retry any suite; this rule is permanent (constitution VIII) and does not
  lapse when #62 lands. A random cargo failure is reported as
  `fail`, and the operator's existing phase accept gate is the only interim acceptance. The flow docs MUST say this
  and name #62. *Recommendation, open question 3.*
- **FR-011**: `scripts/hygiene/cargo-pins.test.mjs` and `scripts/hygiene/rust-toolchain.test.mjs` MUST pass in a
  temporary worktree. A test in `tooling/speckit/test` MUST reproduce the worktree run and assert that the Node
  suite runs them and passes.
- **FR-012**: On an unchanged base, in a fresh worktree with the store warm, the test command MUST exit 0 for every
  covered suite, with the #62 flake as the only exception, including when running as `root`. Today the contract
  checker's own username rule (`scripts/contract/check.mjs`) does not skip shared accounts, so running as `root` it
  flags fixture text containing the word "root" and 3 `scripts/contract/*.test.mjs` files fail (61 of 90 tests in
  `check.test.mjs`), in a normal checkout too. The contract checker's username rule MUST apply the same
  shared-account exclusion as `scripts/hygiene/rules.mjs` (which already skips `root` and the other generic account
  names); any other account name is still flagged. Nothing broader changes: the hygiene gate and
  `HYGIENE_FORBIDDEN_NAMES` stay as they are, and the contract checker does not read `HYGIENE_FORBIDDEN_NAMES` now
  and will not. The security lens reviews this change. *Operator decision 2026-12-21 (SPEC-1-01, answer A: fold a
  narrow fix), as required by constitution VII and IX.*
- **FR-013**: Every change under `tooling/speckit` MUST reach its synced copies in `.specify/` and `.claude/skills`,
  and the sync check MUST stay green. The tooling's own tests MUST live in `tooling/speckit/test`.
- **FR-014**: The stale "#8 unblocks" remark and the story-config prose MUST describe the new suites, the install
  and the selection. The whole suite block of the `story-test.sh` header MUST be rewritten (the suites, the
  selection variables, an override that adds and a restriction that cannot drop, SKIPPED is exit 2), and the
  `docs/development-workflow.md` known-limitation bullet "Tests that need npm packages are skipped" MUST be replaced
  by the dormant browser `unit` project (#69) and the uncovered mission-ui and storybook tests. The flow docs and the
  `tdd-check.sh` header MUST say that the selection covers the phase's own tests and CI is the regression gate
  (FR-008), that a phase adding a package commits it before its red commit (US2-10), and state FR-016's and
  FR-018's rules.
- **FR-015**: `pnpm test`, CI jobs and the meaning of the vitest configs MUST NOT change (#27 owns that). Adding
  the tooling's own new tests to the `test:scripts` list, which the hygiene gate already runs (constitution, quality
  gates), and naming the ones that need the workspace in a separate flow-only list, is not such a change.
- **FR-016**: In `tdd-check`'s final-tests-on-base run only, a cargo build failure MUST count as red (1) when all of
  these hold, and MUST stay 2 otherwise:
  1. every compiler error is located in a test file the phase overlaid that is one of `test_pathspec`'s cargo test
     paths (`crates/*/tests/**`, `apps/*/src-tauri/tests/**`, `apps/dashboard/server/tests/**`);
  2. every error code is an unresolved-item code: E0425, E0412, E0433, E0599 or E0432, or the error is rustc's
     codeless "environment variable `CARGO_BIN_EXE_<name>` not defined" (from `env!()`) for a binary `<name>` the
     phase adds: a `[[bin]]` or `src/bin/` target of the test's package that exists at HEAD and not at base. A syntax
     error, a type mismatch, any other error without a code, the `CARGO_BIN_EXE_<name>` error for a binary that
     already exists on base, or any other code keeps it at 2 (the `CARGO_BIN_EXE_<name>` case: *operator scope
     amendment 4, 2026-12-21, relayed by the orchestrator; source: mission 005 phase 2*);
  3. `reviews/phase-N/scaffold.sha` exists; in the final-tests-on-scaffold run the cargo suite's own exit is 1; and,
     per test binary, every test target that reported an error of condition 1 on base has a failing test binary in
     that run. The runner runs cargo with `--no-fail-fast` and records the failing test binaries in its result file.
     Another suite's red (for example a Node test) or another crate's failing test (for example #62) never stands in
     for it. *Operator fork decision 2026-12-21, squad round 2 (PLAN-FRESH-2-004, option b).*
  An overlaid cargo test file of a package that is not a workspace member at base (a crate the phase adds) is not
  compiled on base: the runner's cargo suite gives exit 2 with a log line naming the file, never 0. It counts as red
  (1) when condition 3 holds for it: the scaffold run's cargo suite gives exit 1 and the test binary built from that
  file fails there (for a file under `tests/` that is not itself a test target, a test binary of the same package
  fails there); otherwise it stays 2 with the file named. *Operator scope amendment 5, 2026-12-21, relayed by the
  orchestrator (PLAN-FRESH-2-005, option b).*
  The runner's own exit stays 2 (FR-001); `tdd-check` counts it as 1 and records the raw exit, the counted exit and
  the reason. Another suite that is unusable in the same run keeps it at 2 unless that suite is accepted by its own
  rule (FR-018); the run then counts as 1 and records every reason. *Operator answer 2026-12-21, relayed by the
  orchestrator (plan O5, option a).* Red commits, the scaffold run and HEAD are not affected. *Operator scope amendment
  2026-12-21, relayed by the orchestrator (US5).*
- **FR-017**: The tests are judged by the main checkout's committed tooling. `red.sh` and `tdd-check` MUST report
  `unavailable` (exit 2) when `tooling/speckit` or `.specify/extensions/story` has uncommitted changes, and MUST
  record the tooling's tree id (`HEAD:tooling/speckit/bin`) with their evidence (US3-11). *Operator fork decision
  2026-12-21, squad round 1 (PLAN-SECURITY-1-004, option b).*
- **FR-018**: In `tdd-check`'s final-tests-on-base run only, a module-not-found error of a test file MUST count as
  red (1) when all of these hold, and MUST stay 2 otherwise:
  1. the error is Node's ESM `ERR_MODULE_NOT_FOUND` in the `node` or `contract` suite, raised in the test file's own
     process (not in a child process it starts) for an import in a test file the phase overlaid; or, in the
     mission-shell vitest `logic` project, an import error reported for an overlaid `test/logic/**/*.test.ts` file
     whose importer, made relative to the worktree, is that file;
  2. the specifier is relative (`./`, `../`) or a path (`/`, `file:`), and resolves inside the worktree to a file
     that does not exist at base and exists at HEAD (condition 3 then requires it in the scaffold too, since the file
     must give exit 1 there). For Node the resolved path is the one Node reports. For vitest and svelte-check,
     which resolve TypeScript-style (`moduleResolution: Bundler`), the specifier's candidates are: as written, and
     `.js` to `.ts` or `.tsx`, `.mjs` to `.mts`, `.cjs` to `.cts`, extensionless to `.ts`, `.tsx` and `/index.ts`; at
     least one candidate exists at HEAD and none at base;
  3. `reviews/phase-N/scaffold.sha` exists and, in the final-tests-on-scaffold run, the same test file gives exit 1
     (Node: that file's exit; vitest: that file has a failed assertion and no file-level error);
  4. the file shows no other unusable signal, the vitest run shows no unhandled error (recorded by the runner apart
     from the per-file results, since vitest's JSON report does not carry it), and every other file and suite in the
     run gives 0 or 1 or is accepted by its own rule (FR-016, or this rule for another file); the run then records
     every reason. *Operator answer
  2026-12-21, relayed by the orchestrator (plan O5, option a).* A bare package specifier, a missing package, a CommonJS
  `MODULE_NOT_FOUND`, an error raised for an import in a file the phase did not overlay (a source file), an error in a
  child process, a module that does not exist at HEAD, a missing scaffold, or anything else keeps it at 2. The runner's
  own exit stays 2 (FR-001); `tdd-check` counts it as 1 and records the raw exit, the counted exit and the reason, as
  for FR-016. Red commits, the scaffold run and HEAD are not affected. *Operator scope amendment 2 (ii), 2026-12-21,
  relayed by the orchestrator, from mission 005 (mission 005 phase 3 and op 003 phase 1 hit this case); the vitest
  `logic` part: operator scope amendment 3, 2026-12-21, relayed by the orchestrator. It is as narrow as FR-016 and for
  the same reason: the scaffold run keeps an assertion red on record for the same tests (US6).* svelte-check's TS2307
  (and no other unresolved-set code) in an overlaid mission-shell test file under `test/**` counts under the same
  conditions: the specifier is relative and has a candidate (condition 2) present at HEAD and none at base; in the
  scaffold run the mission-shell suite gives exit 1 and that file is red, meaning it has a failed vitest assertion or
  a test-located diagnostic that is not in the unresolved set (so a `logic` file red only at runtime on the scaffold
  counts); every other diagnostic is test-located and not in the unresolved set. svelte-check and vitest `logic` are
  judged and recorded as separate tools of the mission-shell suite. *Operator answer 2026-12-21, relayed by the
  orchestrator (plan O3, option a).*

### Key Entities

- **Suite**: a named group of tests with an owned path set, a run command and an exit mapping. Suites: `node`,
  `contract` (`scripts/contract/*.test.mjs`, split from `node` by the plan), `cargo`, `mission-shell`.
- **Selection**: the set of suites one run executes, derived from changed paths plus allowed additions.
- **Run evidence**: the exit code and redacted log of one worktree run, as `red.sh` and `tdd-check.sh` already
  record it, plus the tooling tree id (FR-017) and, for the final-tests-on-base run, the counted exit and reason of
  FR-016 and FR-018.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In a fixture, a mission-shell red commit (a failing `logic` test, and separately a type test) is
  recorded by `red.sh` with exit 1, and the matching phase passes `tdd-check` without hand-run evidence. This
  proves runtime red evidence for the `logic` project and type tests; it proves nothing about the dormant `unit`
  project (FR-002).
- **SC-002**: In a fresh worktree of an unchanged `main`, zero Node test files are skipped and the test command exits
  0 for the covered suites, also when running as `root` (FR-012).
- **SC-003**: Setup (offline install plus Rust fetch) takes 5 s or less per worktree with a warm store. Both parts
  are measured in a fresh worktree and recorded in
  `specs/014-story-test-ts-suites/reviews/phase-N/measurements.md` with the environment named.
- **SC-004**: A focused run (one phase's selected suites, one worktree, setup included) takes under 60 s for a
  mission-shell-only phase. The measured time for each suite is recorded in
  `specs/014-story-test-ts-suites/reviews/phase-N/measurements.md` with the environment named.
- **SC-005**: Every exit mapping (pass, assertion, type test, source type error, unresolved package import in a
  mission-shell test file under svelte-check and under vitest, unresolved relative import in a red type test, zero
  tests, missing package in a child including one whose stderr is discarded, store miss, uncovered test file,
  `unit`-project test file covered by svelte-check only, empty selection, override that drops a suite, diagnostic
  in a mission-shell test helper, absent suite root, missing package in a CommonJS child, lifecycle script in setup,
  pnpm version other than the main checkout's in `packageManager` and in `devEngines.packageManager`, inherited
  caller environment, dirty tooling, a changed `gates/plants/**` file selecting the Node suite) has a tooling test that
  proves it. The `unit`-project test asserts the log line that the file's runtime assertions did not run, not only
  the exit code. FR-016 has a fixture crate for the accepted case and one for each refused case: a syntax error, a
  type mismatch, an error in `src/`, no scaffold, Rust final tests green on the scaffold next to a red Node test, and
  a scaffold on which only a test binary not built from an overlaid file fails (PLAN-FRESH-2-004 b); for the
  `CARGO_BIN_EXE_<name>` error, a fixture crate for the accepted case (a binary the phase adds) and for the refused
  case (a binary that already exists on base); and, for a crate the phase adds (amendment 5), a fixture for the
  accepted case (its test binary fails on the scaffold) and for the refused cases (its test binary passes on the
  scaffold; no scaffold), with the runner's base exit 2 naming the file in each.
  FR-018 has a Node fixture for the accepted case and one for
  each refused case: a bare package specifier, an error from a non-test (source) file, a module that also does not
  exist at HEAD, no scaffold, and an error raised in a child process; and a vitest `logic` fixture for the accepted
  case (an extensionless specifier, as the `logic` tests write it) and for each of: a bare package, an error from a
  source file, a specifier with no candidate at HEAD, no scaffold, and an unhandled error elsewhere in the run next
  to the accepted import error; and a svelte-check TS2307 fixture for the accepted case (also one that needs the
  `.js` to `.ts` substitution, and one where the `logic` file is red on the scaffold only at runtime) and for each of
  the same four refused cases. A base run with an accepted cargo suite and an accepted Node file counts
  as 1 with both reasons; the same run with a third, unaccepted unusable suite stays 2 (O5).
- **SC-006**: No path yields exit 0 or 1 for a suite that did not run. The only exceptions are FR-016's and FR-018's
  counted red in `tdd-check`'s final-tests-on-base run (FR-016 including a crate the phase adds, amendment 5): the
  runner's exit stays 2 and is recorded, and the count needs an assertion red of the same tests on the scaffold, per
  test binary for cargo (the binary built from each counted file fails) and per file for Node, vitest and
  svelte-check. A cargo test file of a package that is not a workspace member is never reported as 0.

## Open questions carried from triage, with recommendations

1. **mission-ui and storybook**: keep them out of scope now (FR-005). A phase that changes their test files gets
   exit 2, never a pass (FR-008). *Why*: their browser-mode `unit` and serial `perf` projects cost more than the
   60 s budget allows, and the pinned browser build is missing from the shared cache today. A follow-up issue adds
   them, with the browser cache fixed (see the Appendix for mission-shell's `unit` project).
   *Answered by spec 032: mission-ui joins as its own suite, started offline from the shared browser cache, and
   mission-shell's `unit` project joins the `mission-shell` suite; storybook stays out. Its cost is measured in
   032's `reviews/phase-*/measurements.md` (032 FR-013, SC-004).*
2. **Type errors as red**: a svelte-check diagnostic located only under mission-shell `test/**` (test files and
   their helpers) is exit 1, unless it is in the unresolved set. Anywhere else it is exit 2, and an unresolved module
   or package is exit 2 even in a test file (FR-004). *Why*: a type test is an assertion about the contract, and
   mission 009 Phase 1 needs it. An error in source is a broken build, and a missing module or package is missing
   evidence, not red. The Rust counterpart is FR-016 (operator scope amendment 2026-12-21): on base only,
   unresolved-item errors in the overlaid test files count as red when the scaffold run is assertion red. The Node
   and vitest `logic` counterpart is FR-018 (operator scope amendments 2 and 3, 2026-12-21): on base only, an import
   of the phase's new relative module from an overlaid test file counts as red when the scaffold run is assertion
   red.
3. **#62 until op 004**: suite selection keeps cargo out of non-Rust phases. Rust phases get no retry, before or
   after op 004. A flake is a
   visible `fail`, accepted only at the operator's phase gate (FR-010). *Why*: constitution VIII forbids a check that
   did not cleanly pass from reading as a pass.
4. **Store miss in an offline install**: exit 2 with the package named, and no network fallback (FR-006). *Why*: a
   fallback would make evidence depend on the network and on registry state at check time.
5. **Suite selection per phase**: derived from changed paths by a fixed mapping in the tooling. Shared inputs select
   all suites. An override can add suites but never drop one (FR-008, FR-009). *Why*: it keeps unrelated failures
   out without letting a phase choose its own judges.

## Assumptions

- The shared pnpm store and the cargo registry cache are warm in the sessions that run the flow, and the container's
  package-registry access fills them once.
- The browser-mode vitest `unit` project of mission-shell stays dormant (FR-002). It needs the headless Chromium
  build the workspace's Playwright pins, which the shared cache lacks and the blocked download host cannot supply,
  and most of its files import `@spec-kitty/*` until #9-#14.
- Mission 009 adopts the suite after this lands. Its own tests are not part of this work. Whether mission 009
  Phase 1 then gets real red evidence is a follow-up observation, not a criterion of this feature.
- The red/green worktree remains a detached `git worktree` with the main checkout's git common dir.

## Appendix: Follow-up issue (filed as #69)

*Superseded in part by spec 032: the story `mission-shell` suite now runs the browser `unit` project with a browser
started offline from the shared cache (032 FR-003, FR-004), and mission-ui has its own suite (032 FR-002). #69 stays
open for its bullet 1, the CI `unit-tests` gate, which 032 leaves dormant (032 FR-016).*

**Title**: Story test suites: turn on mission-shell's browser-mode vitest `unit` project with #9-#14

**Body**: The story flow's `mission-shell` suite (spec 014) runs svelte-check and the vitest `logic` project, as CI's
"Gate: mission-shell" does. The browser-mode `unit` project is dormant, as in CI and `gates/dormant.json`: a changed
`unit` test file is covered by svelte-check only, and its runtime assertions do not run. Two things block it: the
headless Chromium build that the workspace's Playwright pins is not in the shared browser cache and its download
host is blocked, and with a browser mapped in, 12 of 17 `unit` files still fail on the stale `@spec-kitty/elements`
import. When #9-#14 remove `@spec-kitty/*` from `packages/mission-ui`, in one change: re-activate the `unit-tests`
gate per `gates/dormant.json`, add the `unit` project to the story `mission-shell` suite with a browser that starts
offline in a fresh worktree, map a browser-start error to exit 2, and record the added cost per worktree.
