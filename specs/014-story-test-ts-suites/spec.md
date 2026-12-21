# Feature Specification: Story test suites for TypeScript and Svelte, and Node dependencies in red/green worktrees

**Feature Branch**: `claude/tooling-story-test-suites`

**Created**: 2026-12-21

**Status**: Draft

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
   records no red commit and `tdd-check` fails the phase (mission 009, analysis finding I1).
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
| mission-shell vitest `unit` (browser mode) | 1.7 s | unusable: the pinned headless Chromium build is not in the shared browser cache (`/opt/pw-browsers` has build 1243, vitest asks for 1234) |
| mission-shell svelte-check | 5.8 s | 0 errors, 0 warnings |
| mission-ui vitest `unit` (browser mode, 183 files) | 2.6 s | unusable: same browser gap |
| current runner, all suites, no setup | 190 s | exit 2: cargo built cold and could not resolve offline without `cargo fetch`; 3 `scripts/contract/*.test.mjs` files fail (see FR-012) |

The 1.9 s install assumes a warm store. A cold store (first install in a container) took 6.1 s online.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A TypeScript phase gets real red and green evidence (Priority: P1)

An implementer working on a mission-shell phase commits failing `*.test.ts` tests alone, runs `red.sh`, implements,
and runs `tdd-check`. The red commit is recorded with an assertion-failure exit. The final tests fail on base and
pass at HEAD. The check reports `pass` without hand-run evidence.

**Why this priority**: Mission 009 is blocked on it, and every future frontend mission has the same gap.

**Independent Test**: In a scratch repository fixture, commit a failing vitest test under the mission-shell layout.
`red.sh` records it with exit 1. After a green commit, `tdd-check` reports `pass`.

**Acceptance Scenarios**:

1. **Given** a red commit that adds a failing vitest expectation in `packages/mission-shell`, **When** `red.sh`
   runs, **Then** it records the commit with exit code 1.
2. **Given** a red commit whose only failure is a type error in a mission-shell `*.test.ts` file (a type test),
   **When** `red.sh` runs, **Then** it records exit 1 (see FR-004).
3. **Given** a type error or a syntax error in a mission-shell source file (not a test file), **When** the suite
   runs, **Then** the exit is 2 (unusable), never 1.
4. **Given** a mission-shell run that collects zero tests, or a browser that cannot start, **When** the suite runs,
   **Then** the exit is 2 and the log says why.
5. **Given** a green HEAD on an unchanged mission-shell, **When** the suite runs, **Then** it exits 0.

---

### User Story 2 - Worktrees have their Node dependencies, and a missing one never reads as red (Priority: P1)

Every red/green worktree installs Node dependencies offline from the shared store before the tests run. No test file
is skipped for a missing package. If a package is still missing at run time, including in a child process, the
result is unusable (exit 2), never an assertion failure.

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
   worktree in that check runs the mission-shell suite (and the Node suite if the phase also changed `*.test.mjs`),
   and not cargo.
2. **Given** a phase that changes a shared input (a root lockfile, a root manifest or toolchain file, or
   `tooling/speckit/**`), **When** `tdd-check` runs, **Then** all covered suites run.
3. **Given** a phase that changes a test file that no covered suite runs (for example under
   `packages/mission-ui` or `apps/storybook`), **When** `red.sh` or `tdd-check` runs, **Then** the result is
   unusable (exit 2) and the log names the uncovered file. A test that did not run never counts as red or green.
4. **Given** an explicit suite override in the environment, **When** it would drop a suite the changed paths
   require, **Then** the run is exit 2. An override may add suites, never remove required ones.

---

### User Story 4 - The #62 flake is visible, not hidden, until op 004 lands (Priority: P3)

Until #62 is fixed, a phase that selects the Rust suite can fail at random. The flow neither hides this nor retries
quietly.

**Independent Test**: Docs and a fixture: a cargo failure in the known flaky test is reported as `fail` with the
test named in the log. No automatic rerun appears in any log.

**Acceptance Scenarios**:

1. **Given** a Rust phase where the kitty-core supervisor test fails once, **When** `tdd-check` runs, **Then** it
   reports `fail` with `head_exit` 1, and the log names the failing test.
2. **Given** that result, **When** the operator reviews it, **Then** the existing "phase N" accept gate is the only
   way to accept it. The flow documentation says so, naming #62.

### Edge Cases

- An old red commit has a lockfile from before a dependency change. If the store has its packages, the install
  succeeds. If it doesn't, the result is exit 2 with the package named (US2-3).
- Overlay runs (final tests on base or scaffold) take the test files from HEAD but the lockfile from base. The
  install follows base's lockfile, so a test that needs a newly added package is exit 2 on base, not red. The plan
  must say whether this is acceptable or whether the overlay includes the lockfile.
- The install runs the lifecycle builds the workspace allows (`allowBuilds`: esbuild, rs-module-lexer) in a
  worktree of an arbitrary branch commit. This is the same as a normal checkout's install; no other script may run.
- Running as the account `root` (every cloud session) makes `scripts/contract/*.test.mjs` fail on base and head
  alike (FR-012).
- If the headless browser pinned by the workspace's Playwright is not in the shared cache, browser-mode projects are
  exit 2, never skipped and never a pass (FR-005).
- A suite that runs zero tests is exit 2.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The test command MUST keep the exit contract: 0 when every selected suite passed, 1 when at least one
  assertion failed and no suite was unusable, any other value (2) when any selected suite could not give evidence
  (tool did not start, compile, syntax or config error, missing package, zero tests collected). Unusable outranks
  failed.
- **FR-002**: The test command MUST add a `mission-shell` suite: the vitest `logic` and `unit` projects and the
  svelte-check typecheck of `packages/mission-shell`, each mapped onto the contract.
- **FR-003**: A vitest run MUST map to 1 only when tests ran and at least one failed on an expectation. A
  collection, import, transform or browser-start error MUST map to 2.
- **FR-004**: A svelte-check result MUST map to 1 when every error or warning is located in a mission-shell
  `*.test.ts` file. It MUST map to 2 when any diagnostic is located in a non-test file, or when svelte-check fails
  to run. *Recommendation, open question 2.*
- **FR-005**: `packages/mission-ui` and `apps/storybook` tests MUST NOT join now. They are out of scope, as covered
  by FR-008. *Recommendation, open question 1.*
- **FR-006**: `setup_command` MUST install Node dependencies offline, frozen to the worktree's lockfile, from the
  shared pnpm store, and MUST keep the Rust fetch. A failed install MUST fail setup (exit 2). It MUST NOT fall back
  to the network. *Recommendation, open question 4.*
- **FR-007**: The Node suite MUST classify a missing package as unusable (exit 2), whether the test file or a child
  process it starts reports it, including when the child's stderr is not echoed. It MUST NOT count it as an
  assertion failure. Once FR-006 holds, the existing SKIPPED path no longer applies on a clean install, and any
  SKIPPED file MUST make the run unusable.
- **FR-008**: The tooling MUST select suites from the paths changed between the phase base and the commit under
  test, using a fixed path-to-suite mapping in the tooling, never a choice by the implementer. All worktrees of one
  `tdd-check` run use the same selection. A changed shared input selects all covered suites. A changed test file
  that no covered suite runs makes the run exit 2. *Recommendation, open question 5.*
- **FR-009**: An environment override MAY add suites, but MUST NOT remove a suite that FR-008 requires (exit 2 if
  it tries).
- **FR-010**: Until #62 lands, `tdd-check` MUST NOT rerun or retry any suite. A random cargo failure is reported as
  `fail`, and the operator's existing phase accept gate is the only interim acceptance. The flow docs MUST say this
  and name #62. *Recommendation, open question 3.*
- **FR-011**: `scripts/hygiene/cargo-pins.test.mjs` and `scripts/hygiene/rust-toolchain.test.mjs` MUST pass in a
  temporary worktree. A test in `tooling/speckit/test` MUST reproduce the worktree run and assert that the Node
  suite runs them and passes.
- **FR-012**: On an unchanged base, in a fresh worktree with the store warm, the test command MUST exit 0 for every
  covered suite, with the #62 flake as the only exception. Running as `root`, the hygiene username rule in
  `scripts/contract/check.mjs` flags fixture text containing the word "root", and 61 of 90 tests in
  `scripts/contract/check.test.mjs` fail in a normal checkout too. [NEEDS CLARIFICATION: fold a narrow fix (the
  username rule ignores the system account name `root`; `HYGIENE_FORBIDDEN_NAMES` still applies), or keep it out
  of scope as a new issue, in which case this criterion holds only for non-root accounts? Recommendation: fold.
  Every cloud session runs as root, so without the fix no check in those sessions can pass.]
- **FR-013**: Every change under `tooling/speckit` MUST reach its synced copies in `.specify/` and `.claude/skills`,
  and the sync check MUST stay green. The tooling's own tests MUST live in `tooling/speckit/test`.
- **FR-014**: The stale "#8 unblocks" remark and the story-config prose MUST describe the new suites, the install
  and the selection.
- **FR-015**: `pnpm test`, CI jobs and the meaning of the vitest configs MUST NOT change (#27 owns that).

### Key Entities

- **Suite**: a named group of tests with an owned path set, a run command and an exit mapping. Suites: `node`,
  `cargo`, `mission-shell`.
- **Selection**: the set of suites one run executes, derived from changed paths plus allowed additions.
- **Run evidence**: the exit code and redacted log of one worktree run, as `red.sh` and `tdd-check.sh` already
  record it.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A mission-shell red commit is recorded by `red.sh` with exit 1, and the matching phase passes
  `tdd-check` without hand-run evidence (fixture, and mission 009 Phase 1 after landing).
- **SC-002**: In a fresh worktree of an unchanged `main`, zero Node test files are skipped and the test command exits
  0 for the covered suites (FR-012 decides whether this holds for root accounts).
- **SC-003**: Setup (offline install plus Rust fetch) takes 5 s or less per worktree with a warm store, measured and
  recorded in the plan.
- **SC-004**: A focused run (one phase's selected suites, one worktree, setup included) takes under 60 s for a
  mission-shell-only phase. The measured time for each suite is recorded.
- **SC-005**: Every exit mapping (pass, assertion, type test, source type error, zero tests, missing package in a
  child, store miss, uncovered test file, override that drops a suite) has a tooling test that proves it.
- **SC-006**: No path yields exit 0 or 1 for a suite that did not run.

## Open questions carried from triage, with recommendations

1. **mission-ui and storybook**: keep them out of scope now (FR-005). A phase that changes their test files gets
   exit 2, never a pass (FR-008). *Why*: their browser-mode `unit` and serial `perf` projects cost more than the
   60 s budget allows, and the pinned browser build is missing from the shared cache today. A follow-up issue adds
   them, with the browser cache fixed.
2. **Type errors as red**: a svelte-check diagnostic located only in `*.test.ts` files is exit 1. Anywhere else it
   is exit 2 (FR-004). *Why*: a type test is an assertion about the contract, and mission 009 Phase 1 needs it. An
   error in source is a broken build, not red.
3. **#62 until op 004**: suite selection keeps cargo out of non-Rust phases. Rust phases get no retry. A flake is a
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
- The browser-mode vitest `unit` project of mission-shell needs the headless Chromium build that the workspace's
  Playwright pins. Making that build available, or pointing vitest at the pre-installed one without changing the
  vitest config's meaning, is a plan question. Until it runs, the `unit` project is exit 2.
- Mission 009 adopts the suite after this lands. Its own tests are not part of this work.
- The red/green worktree remains a detached `git worktree` with the main checkout's git common dir.
