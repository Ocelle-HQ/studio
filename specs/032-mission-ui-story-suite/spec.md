# Feature Specification: A mission-ui story suite and mission-shell's browser `unit` project for test-first evidence

**Feature Branch**: `claude/032-mission-ui-story-suite`

**Created**: 2026-12-30

**Status**: Draft

**Input**: Triage 032 (`triage/032-mission-ui-story-suite.md`, approved 2026-12-30): "Mission per triage 032 for #69
(widened by the operator's 031 fork F1 = a) and #194: give tooling/speckit/bin/story-test.sh, as tdd-check.sh uses
it, a mission-ui story suite running mission-ui's vitest unit and perf projects and add mission-shell's browser unit
project to the mission-shell suite, with a Chromium that starts offline in a fresh worktree from the shared browser
cache, a browser-start failure as exit 2, a missing @spec-kitty/* package classified as exit 2 without those packages
or a stand-in, and the cost per worktree recorded; amend spec 014's FR-002, FR-005 and FR-008 accordingly; as a
separable last phase, count a missing workspace-package deep import on base as red when the target is absent on base
and present at head (#194); leave the CI unit-tests gate, ci.yml and gates/dormant.json alone."

## Context

The story flow records test-first evidence by running the story test command (`tooling/speckit/bin/story-test.sh`)
in throwaway worktrees: at each red commit (`red.sh`), and in `tdd-check.sh` at the red commits, on base and on the
scaffold with the final tests overlaid, and at HEAD. Spec 014 built that command's suites (`node`, `contract`,
`cargo`, `mission-shell`), the path-to-suite selection (`story-suites.mjs`) and the exit contract (0 pass, 1
assertion red, 2 unusable).

Two browser-mode test sets are outside it today:

1. **mission-ui's vitest** (`packages/mission-ui`, projects `unit` and `perf`, headless Chromium through
   Playwright). No suite runs it. The `mission-shell` suite owns `packages/mission-ui` paths, so a mission-ui phase
   selects svelte-check and mission-shell's Node `logic` project, neither of which executes a mission-ui test
   (spec 014 FR-005 kept mission-ui out; open question 1 deferred it "with the browser cache fixed").
2. **mission-shell's browser `unit` project.** The `mission-shell` suite runs only svelte-check and `logic`; a changed
   `unit` test file is logged as "covered by svelte-check only" (spec 014 FR-002, operator decision SPEC-1-02 A,
   follow-up #69).

Mission 031 (`mission-ui-on-ocelle`, branch `claude/031-ocelle-base`) moves mission-ui onto Ocelle and must prove red
then green per phase. At the 031 plan gate the operator chose fork **F1 = a**: this prerequisite governance change
lands on `main` before 031 phase 1, and 031 itself changes no tooling. **F1 = a supersedes spec 014's FR-002 and
FR-005** (and changes what its FR-008 selects); no reader should take those requirements as still binding once this
mission lands.

Facts this spec builds on (031 research § R4, spec 014 § Measured, and the plan's own measurement of 2026-12-30,
plan § Measured):

- The workspace pins Playwright 1.62.1, which asks for Chromium build 1234. The shared browser cache in the cloud
  containers holds build 1243, and the browser download host is blocked. With the cached browser passed to the
  launcher explicitly, mission-ui's vitest starts offline and reaches its test files.
- Many mission-ui test files import, directly or through `src/index.ts`, elements that import `@spec-kitty/*`
  packages that are not installed. Measured on `main`: 121 of the 183 `unit` files and 6 of the 9 `perf` files fail
  to load on a missing `@spec-kitty/*` package; the other 62 `unit` and 3 `perf` files load and pass. So the
  mission-ui suite is 2 on `main` until 031 removes those imports, although some files pass.
- mission-shell's browser `unit` project does not start on `main` at all: `packages/mission-shell` pins `svelte`
  5.57.1 while the root resolves 5.60.2 for the vite svelte plugin. That mismatch is issue #203, a separate change
  outside this mission and outside 031 (operator decision, see below). Behind it, 12 of mission-shell's 17 `unit`
  files import the stale `@spec-kitty/elements` package (031 research).
- mission-ui has 192 test files (183 in `unit`, 9 `*.perf.test.ts` in `perf`) with wall-clock ceilings in `perf`; its
  `perf` project runs one file at a time and `pnpm test` never runs it together with `unit`.

Mission 030 (`claude/030-tool-vocabulary`) is in its phase 4, which touches mission-shell and mission-ui contract files;
mission 029 waits for 030. The operator decided how this mission's selection treats such phases (R1 = b, FR-012, decided
by human:MOES-Media, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): a browser project is selected only when
the phase changes a test file or test helper of its package, and a source-only phase logs that the browser projects were
not selected, with the reason. The operator also decided that a shared input alone never selects a browser project
(shared inputs = option i, raised on lane 031 as PLAN-ARCHITECTURE-1-001, FR-012, decided by human:MOES-Media, relayed
by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck); the non-browser suites keep spec 014 FR-008's shared-input rule.

At the plan squad (round 1) the operator amended this approved spec (2026-12-30, decided by human:MOES-Media, relayed
by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck):

- **D-1, transition flag.** The selection carries one committed, tracked transition-flag line, off when this mission
  lands, which 031's phase 1 flips on. With the flag off, R1 = b and shared inputs = (i) apply as above. With it on, any
  change under `packages/mission-ui/**` (source included) or `vendor/ocelle/**` selects the mission-ui suite, and any
  change under `packages/mission-shell/**` selects mission-shell's browser `unit` project. A change to shared inputs
  only never selects a browser project, before or after the flip. The operator accepts that 031 changes this one
  tooling line. #203 (the svelte alignment) is a precondition of the flip: it lands on `main` before 031's phase 1.
- **Plan fork PLAN-ARCHITECTURE-1-006 = (a).** The mission-shell suite keeps owning `packages/mission-ui/**` and
  `vendor/ocelle/**` (spec 014 FR-008), test paths included, so a mission-ui change also selects mission-shell's
  svelte-check and `logic`; with the flag on it also selects mission-shell's browser `unit` project, because
  mission-shell mounts mission-ui elements.
- **Plan fork PLAN-DOCS-HYGIENE-1-002 = (a).** The Context facts, US4 and SC-002 state the measured facts: on `main` the
  mission-ui suite exits 2, every file that fails to load is 2 with `missing-package` and never 0 or 1, and files that
  load may pass.
- **D-2, gate self-tests.** When a phase changes `gates/**`, the node suite also runs the gate self-tests, so such a
  phase gets honest red and green evidence. This changes spec 014 FR-008's uncovered list (FR-008 below).
- **#203.** The svelte 5.57.1 vs 5.60.2 mismatch is issue #203, in neither 031's nor this mission's scope. Until it
  lands, mission-shell's `unit` project is 2 for that cause wherever it is selected.

Requirements this amendment changed: FR-004, FR-006, FR-008, FR-012, FR-013, FR-014, SC-002, SC-003, SC-006, US4, US5
and US6, the Context facts and the Assumptions (the plan's fix record lists each change).

At the plan squad (round 2) the operator amended it again (2026-12-30, decided by human:MOES-Media, relayed by
orchestrator session_01PdRUzLLMTUsYhrGHpfXHck):

- **Plan fork PLAN-ARCHITECTURE-2-002 = (a), FR-018 for the gate self-tests.** FR-018's base rule also covers the node
  suite's gate self-tests (D-2), with the same conditions: the overlaid gate self-tests that `gates/vitest.config.ts`
  includes are the test files, and the importer is made relative to the repository root, which that config sets as
  vite's root. So a phase whose new gate self-test imports a rule module its scaffold adds gets the same base-run
  treatment as a browser test.

- **Plan fork PLAN-ARCHITECTURE-2-004 = (a).** A browser suite a caller adds to a flow run (`STORY_TEST_SUITES`,
  spec 014) runs all its tools and is logged as added by the caller, so the runner check on browser tools accepts a
  suite that is required or added that way (SC-003).

Requirements this amendment changed: FR-001, FR-018, US8 (title, description, Independent Test, scenarios 4 and 6)
and SC-003 (the gate self-test accepted case; the runner check's wording for caller-added suites).

At the phase-1 architecture review (receipt 1, finding ARCH-001) the operator amended it again (2026-12-31, ARCH-001 =
remediate, decided by human:MOES-Media, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck):

- **ARCH-001, bounded browser tool runs.** On the real tree, mission-ui's `unit` run never ends in a worktree whose
  vite dependency cache is empty (every flow worktree), and the runner bounded no vitest run, so the run gave no exit
  at all. Each browser tool run is now bounded by a wall-clock limit; a run that reaches it is ended with every
  process it started and is 2 with the named cause "unusable: tool timed out" (FR-019). This is fail-closed and
  visible; it does not make the cold run end with a verdict of its own.
- **Not in scope: warming vite's dependency cache** before `unit` (the review's option b). It is recorded as a later
  follow-up only (plan D12).

Requirements this amendment changed: US3 (scenario 6), FR-019 (new), the Edge Cases and SC-003 (the timeout and
bound cases).

After the analysis of 2026-12-31 (findings C1, I13, U4 and L10) the operator amended it again (2026-12-31, C1 = defer
to 031's own approved plan, spec amendments option (i), decided by human:MOES-Media, relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck):

- **The limit on the real tree.** On the real tree at this mission's base, a mission-ui `unit` run gives usable
  evidence (0, 1, or 2 for a named file cause) only in a worktree whose vite dependency cache is warm. In a vite-cold
  worktree, which every fresh flow worktree is, it gives `mission-ui.unit` 2 "unusable: tool timed out" at the bound
  (FR-019), with no per-file result; such a run is neither red nor green evidence. Whether removing the
  `@spec-kitty/*` imports ends the cold hang is unproven. This spec states that limit only. It makes no claim about how
  031 meets constitution VIII for its own phases and names no route for them; that is for 031's own plan. Warming
  vite's cache is a filed follow-up (issue #216), not a precondition of this mission or of anything in it.
- **A run ended at the bound in the cost records** is recorded as "ended at the bound (`timeout`)" with the bound and
  its source, never as a time or as a lower bound against SC-004 (FR-013, US6).
- **An interrupted bound.** If what bounds a browser tool run is itself interrupted before the run ends, it ends the
  run's process tree and the tool is 2 (FR-019).

Requirements this amendment changed: the Context (this block), US1 and US4 ("Why this priority"), US6 (scenarios 1 and
3), FR-013 and FR-019.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A mission-ui phase gets real red and green evidence (Priority: P1)

An implementer of a phase that changes mission-ui behaviour writes failing browser tests first, commits them as the
red commit, then makes them pass. `red.sh` records the red commit with exit 1 because the tests ran in headless
Chromium and failed on an assertion, and `tdd-check` re-runs the red commit, the final tests on base and on the
scaffold, and HEAD with the same suite, so the phase passes on evidence and not on hand-run claims.

**Why this priority**: it is the reason for the mission: a mission-ui phase's red and green evidence is recorded by
the flow, not claimed from hand runs. On the real tree at this mission's base, a mission-ui `unit` run gives that
evidence only in a worktree whose vite cache is warm; in a vite-cold worktree it is 2 at the bound (FR-019; Context,
"The limit on the real tree").

**Independent Test**: a fixture repository with a minimal browser-mode package laid out like mission-ui; a red commit
with one failing `unit` test, a green commit; `red.sh` and `tdd-check` give exit 1 and `pass`.

**Acceptance Scenarios**:

1. **Given** a phase whose red commit adds a mission-ui `unit` test that fails on an assertion, **When** `red.sh`
   runs, **Then** the mission-ui suite runs that test in headless Chromium and the run exits 1.
2. **Given** the same phase at HEAD with the test passing and every other mission-ui test passing, **When**
   `tdd-check` runs, **Then** the HEAD run exits 0 and the check reports `pass`.
3. **Given** a red commit that adds a `*.perf.test.ts` file whose ceiling assertion fails, **When** the suite runs,
   **Then** the `perf` project runs it on its own (not alongside `unit` files) and the run exits 1.
4. **Given** a selected mission-ui suite in which vitest collects zero tests (for example a filter that matches
   nothing, or every file skipped), **When** it runs, **Then** the suite is 2.
5. **Given** a mission-ui test file with a failing `beforeAll`, so no test in it ran, **When** the suite runs,
   **Then** the file is a file-level error and the suite is 2, never 1.

---

### User Story 2 - mission-shell's browser `unit` project runs in the mission-shell suite (Priority: P1)

A phase that changes a mounted mission-shell test (`packages/mission-shell/test/**/*.test.ts` outside `test/logic/`)
has that test's runtime assertions executed in headless Chromium, next to svelte-check and the `logic` project, under
the same exit contract.

**Why this priority**: #69 bullet 2, and 031 changes mission-shell components too.

**Independent Test**: a fixture mission-shell-like package with one browser `unit` test; red then green through
`red.sh` and `tdd-check`.

**Acceptance Scenarios**:

1. **Given** a red commit that adds a failing mission-shell `unit` test, **When** `red.sh` runs, **Then** the
   mission-shell suite runs the `unit` project in headless Chromium and the run exits 1.
2. **Given** any flow run, **When** the mission-shell suite runs, **Then** the log no longer states "covered by
   svelte-check only" for any file; every mission-shell `*.test.ts` is mapped to `logic` or `unit` (FR-008), and a
   `unit` file of a phase that does not select the `unit` project is logged as not selected with the reason
   (FR-012), never as covered.
3. **Given** the mission-shell suite, **When** it reports, **Then** svelte-check, `logic` and `unit` are judged and
   recorded as separate tools, and the suite's exit is the worst of the three.

---

### User Story 3 - The browser starts offline in a fresh worktree, or the run says it did not (Priority: P1)

Every worktree the flow creates is fresh and has no network for browser downloads. The browser suites start the
Chromium already present in the shared browser cache, whatever build the pinned Playwright asks for. If no usable
browser can start, the run is unusable, and the log says why.

**Why this priority**: without it, the suites above give no evidence in any worktree (#69 bullet 3).

**Independent Test**: run the suite with the cache location pointed at an empty directory, at a directory with a
non-executable browser, and at the real cache; expect 2, 2 and a normal result.

**Acceptance Scenarios**:

1. **Given** a fresh worktree and the shared browser cache present, **When** a browser suite runs, **Then** it
   starts the cached Chromium without any network request and without downloading or installing a browser.
2. **Given** no browser in the cache location, or a cache location that is not set, **When** a browser suite runs,
   **Then** the suite is 2 and the log names the cause (no browser found, and where it looked, as a location relative
   to the environment variable, never an absolute path written into a committed file).
3. **Given** a browser binary that exists but fails to launch (crashes, wrong architecture, not executable), **When**
   a browser suite runs, **Then** the suite is 2 with a log line naming the launch failure, and no test is counted as
   passed or failed.
4. **Given** a cached build different from the one Playwright pins, **When** the browser launches and runs tests,
   **Then** the results count normally, and the log records both the pinned and the launched build.
5. **Given** a launch that succeeds but the browser disconnects mid-run, **When** the suite ends, **Then** the
   affected files are file-level errors and the suite is 2.
6. **Given** a browser tool run that does not end (for example mission-ui `unit` in a worktree whose vite dependency
   cache is empty, on the real tree at this mission's base), **When** the run reaches its wall-clock bound (FR-019),
   **Then** the runner ends that run and every process it started (vitest, its workers and the browser), the tool is
   2 with the log line naming the cause "unusable: tool timed out" and the bound in seconds with its source, no
   result the run left behind counts as 0 or 1, the suite's other tools still run and are recorded, and the runner
   itself ends with an exit code instead of waiting.

---

### User Story 4 - Tests that cannot load before 031 are unusable, never red and never green (Priority: P1)

Until 031 removes the `@spec-kitty/*` imports, most of mission-ui's test files (121 of 183 `unit`, 6 of 9 `perf`) and
12 mission-shell `unit` tests fail to load because a package is not installed. The suites classify each such file as
unusable (2) without installing those packages and without any stand-in, stub, alias or mock for them; a file that
loads may pass, and the suite is still 2.

**Why this priority**: a missing package read as red would fake test-first evidence (spec 014 US2). On the real tree
at this mission's base, a mission-ui `unit` run in a vite-cold worktree (every fresh flow worktree) ends at the bound
as 2 "unusable: tool timed out" with no per-file classification (FR-019); the per-file classification shows only in a
run whose vite cache is warm, and in `perf` (Context, "The limit on the real tree").

**Independent Test**: the standing test is a fixture whose browser test imports an absent bare package: exit 2. In
addition, once, the mission-ui suite is run on the real tree at this mission's base commit and the result (exit 2,
missing package named, per-file exits) is recorded as evidence under this feature's `reviews/`, with that commit
named. It is not a standing test: the real tree stops failing this way when 031 removes the `@spec-kitty/*` imports.

**Acceptance Scenarios**:

1. **Given** the real tree at this mission's base commit, **When** the mission-ui suite runs in a fresh worktree,
   **Then** it exits 2, every file that fails to load is 2 with the signal `missing-package` naming `@spec-kitty/…`
   and is never reported as 0 or 1, and files that load may be 0 or 1 by their tests; this run is recorded once as
   evidence, with the commit named. *Plan fork PLAN-DOCS-HYGIENE-1-002 = (a), 2026-12-30, decided by
   human:MOES-Media, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck.*
2. **Given** a browser test file that imports a bare package that is not installed, directly or through a source
   module, **When** the suite runs, **Then** that file is 2 with the signal for a missing package, also when vitest
   reports it as a failed assertion message or a failed file rather than an import error.
3. **Given** the repository, **When** the mission is complete, **Then** no `@spec-kitty/*` package, stub, path alias,
   import map, mock or vitest `alias`/`deps` setting for it exists anywhere in the repository or the runner.
4. **Given** a vite pre-bundling or dependency-optimisation error caused by a missing package, **When** the suite
   runs, **Then** it is 2, never 0.

---

### User Story 5 - Only the suites a phase affects decide its evidence (Priority: P2)

Selection stays a fixed path-to-suite mapping in the tooling (spec 014 FR-008). The new browser projects join it so a
changed mission-ui or mission-shell browser test is run, not uncovered, and phases that do not touch these packages
pay nothing for them.

**Why this priority**: keeps the browser cost off unrelated phases and keeps uncovered tests an error.

**Independent Test**: `story-suites.mjs` on fixture ranges, with the transition flag off (scenarios 1-8 and 12) and
on (scenarios 9-11): a mission-ui test change, a mission-ui test helper change, a mission-shell `unit` test change, a
mission-shell test helper change outside `test/logic/`, a mission-ui source-only change, a `vendor/ocelle` source-only
change, a mission-shell source-only change, a shared-input-only change, a shared input with a mission-ui test change, a
Node-only change, a `gates/**` change; check the printed selection and the log.

**Acceptance Scenarios**:

1. **Given** a range that changes `packages/mission-ui/test/**/*.test.ts`, **When** the selection runs, **Then** it
   selects the mission-ui suite and the file is not uncovered; because the mission-shell suite owns
   `packages/mission-ui/**` (spec 014 FR-008, plan fork PLAN-ARCHITECTURE-1-006 = (a)), it also selects the
   mission-shell suite's svelte-check and `logic`, and, with the transition flag off, not mission-shell's `unit`
   project.
2. **Given** a range that changes a mission-ui test helper (`packages/mission-ui/test/**`, not a `*.test.ts`),
   **When** the selection runs, **Then** it counts as a test file and selects the mission-ui suite.
3. **Given** a range that changes only Node tooling that is not a shared input (for example
   `scripts/hygiene/*.test.mjs`), **When** the selection runs, **Then** no browser project is selected.
4. **Given** a range whose only relevant change is a shared input (for example `pnpm-lock.yaml`), **When** the
   selection runs, **Then** every covered non-browser suite is selected as spec 014 FR-008 says (`node`, `contract`,
   `cargo`, and mission-shell's svelte-check and `logic`), no browser project (mission-ui `unit`, mission-ui `perf`,
   mission-shell `unit`) is selected, and the log states "browser projects not selected (shared input only)"; the run
   is never reported as a silent pass (FR-012).
5. **Given** the transition flag off and a range that changes mission-ui source (for example
   `packages/mission-ui/src/**`, or `vendor/ocelle/**`) but no mission-ui test file or test helper, **When** the
   selection runs, **Then** the mission-ui browser projects (`unit`, `perf`) are not selected, and the log states
   "browser projects not selected" for mission-ui with the reason (source-only change, FR-012), and, as the
   mission-shell suite owns those paths, the same line for mission-shell; the run is never reported as a silent
   pass. The same holds for a range that
   changes mission-shell source but no mission-shell test file or test helper: the mission-shell `unit` project is
   not selected and the log says so with the reason, while the rest of the mission-shell suite is selected as spec
   014 FR-008 maps those paths. A shared input changed in the same range does not select the browser projects
   either (FR-012).
6. **Given** a range that changes mission-ui source and a mission-ui test file, **When** the selection runs,
   **Then** the mission-ui browser projects are selected (FR-012), and the same for mission-shell source with a
   mission-shell test file outside `test/logic/` and the mission-shell `unit` project.
7. **Given** a range that changes a mission-shell test helper outside `test/logic/` (`packages/mission-shell/test/**`,
   not a `*.test.ts` and not under `test/logic/`), **When** the selection runs, **Then** it counts as a test file and
   selects the mission-shell `unit` project (FR-008, FR-012).
8. **Given** a range that changes a shared input and a mission-ui test file, **When** the selection runs, **Then**
   the mission-ui browser projects are selected because of the test file, and the mission-shell `unit` project is not
   selected unless a mission-shell test file or test helper outside `test/logic/` also changes (FR-012).
9. **Given** the transition flag on and a range that changes mission-ui source or `vendor/ocelle/**` but no test
   file, **When** the selection runs, **Then** it selects the mission-ui suite (`unit`, `perf`) and the mission-shell
   suite with its `unit` project (mission-shell owns those paths and mounts mission-ui elements), and logs no
   `source-only` line (FR-012).
10. **Given** the transition flag on and a range that changes mission-shell source but no test file, **When** the
    selection runs, **Then** it selects the mission-shell suite with its `unit` project and not the mission-ui suite
    (FR-012).
11. **Given** the transition flag on and a range whose only relevant change is a shared input, **When** the selection
    runs, **Then** the result is as in scenario 4: every non-browser suite, no browser project, and the log line
    "browser projects not selected (shared input only)" (FR-012).
12. **Given** a range that changes a file under `gates/**` (for example `gates/no-io.selftest.ts` or a gate fixture),
    **When** the selection runs and the runner runs, **Then** the node suite is selected and also runs the gate
    self-tests, which are mapped on the exit contract, and a changed gate self-test file is not uncovered (FR-008).

---

### User Story 6 - Cost is known and bounded (Priority: P2)

The operator can see what the browser suites cost per worktree and per `tdd-check`, cold and warm, against a stated
budget, so a slow check is a known figure, not a surprise.

**Why this priority**: #69 bullet 4; `tdd-check` runs the selection in N + 3 worktrees for a phase with N red
commits (each red commit, base, scaffold and HEAD).

**Independent Test**: measurement records committed under this feature's `reviews/`, with the environment named.

**Acceptance Scenarios**:

1. **Given** a fresh worktree, **When** the mission-ui suite runs, **Then** the wall time of browser start, vite's
   dependency pre-bundling, `unit` and `perf` is measured and recorded separately, cold and warm. Cold is the first
   run in a fresh container; warm is a later fresh worktree in the same container. Both start with an empty
   `node_modules/.vite`, as every flow worktree does; a run in a checkout with a filled vite cache is not a warm
   figure. A tool run that ends at its bound (FR-019) has no figure of its own: it is recorded as in scenario 3.
2. **Given** a fresh worktree, **When** the mission-shell suite runs with its `unit` project selected, **Then** the
   wall time of the whole suite and of its browser start and `unit` project is measured and recorded, cold and warm
   as in scenario 1.
3. **Given** a full `tdd-check` of a throwaway mission-ui phase range against the real `packages/mission-ui`, **When**
   it completes, **Then** its total wall time, the number of worktrees and the wall time and loaded-file count of each
   worktree are recorded against the budget of SC-004; while the real tree cannot load every file, the figures are
   recorded as lower bounds. A browser tool run that ends at its bound (FR-019) is recorded as "ended at the bound
   (`timeout`)" with the bound and its source, never as that tool's time or as a lower bound against SC-004; a
   worktree or total figure that includes it is marked so, and every such run is reported at the phase gate.

---

### User Story 7 - A missing workspace-package deep import on base counts as red when the phase adds the target (#194) (Priority: P3, separable last phase)

A phase's final test imports a workspace package by a deep path whose target the phase itself adds (for example
`@moes-media/mission-ui/src/contract/settings/index`). On base the target is absent, so the import fails to resolve.
Today that is classified as a missing package (2) and `tdd-check` fails although the evidence is sound. With this
story, `tdd-check`'s final-tests-on-base run counts it as red under the same narrow conditions spec 014 FR-018 sets
for relative modules.

**Why this priority**: 031 does not need it; 030 and 029 hit it. It is the last phase so the phases that unblock 031
do not wait for it.

**Independent Test**: fixtures with a workspace member package and a test importing a deep path; one accepted case
and one per refused case.

**Acceptance Scenarios**:

1. **Given** a final test that imports a workspace member package by a deep path, the target absent at base, present
   at HEAD, and the same test file red on an assertion on the scaffold, **When** `tdd-check` judges the base run,
   **Then** it counts that file as 1 and records the raw exit 2, the counted exit and the reason.
2. **Given** the same import of a package that is not a workspace member (not installed), **When** `tdd-check` judges
   the base run, **Then** it stays 2 (`missing-package`).
3. **Given** a deep path whose target is also absent at HEAD, or present at base, or a missing scaffold, or a test
   file not red on the scaffold, or an error raised from a source file rather than an overlaid test file, **When**
   `tdd-check` judges the base run, **Then** it stays 2.
4. **Given** a red commit, the scaffold run or HEAD, **When** they are judged, **Then** this rule does not apply to
   them.
5. **Given** the accepted case of scenario 1 where the error is reported by a vitest project (mission-shell `logic`,
   mission-ui `unit`, mission-ui `perf` or mission-shell `unit`, the importer being that test file), or by
   svelte-check as TS2307 located in an overlaid mission-shell test file under `test/**`, **When** `tdd-check` judges
   the base run, **Then** that result counts as 1, and the refusals of scenarios 2 and 3 keep it at 2 for each of
   these tools.

---

### User Story 8 - A relative module the scaffold adds counts as red on base in the browser projects and the gate self-tests (Priority: P1)

A phase's final browser test or gate self-test imports, by a relative specifier, a module the phase's scaffold adds. On
base the module is absent, so the import fails. Spec 014 FR-018 counts this as red for Node and for mission-shell's
`logic` project; with this story the same rule, under the same conditions, covers mission-ui `unit`, mission-ui `perf`,
mission-shell `unit` and the node suite's gate self-tests (FR-018; the gate self-tests by plan fork
PLAN-ARCHITECTURE-2-002 = (a)). *Operator answer SPEC-1-02 = a, 2026-12-30, decided by human:MOES-Media, relayed by
orchestrator session_01PdRUzLLMTUsYhrGHpfXHck.* This is not part of the separable #194 phase.

**Why this priority**: without it, a 031 phase whose final test imports a module its scaffold adds stays 2 on base
and fails `tdd-check` although the evidence is sound.

**Independent Test**: fixtures with a scaffold commit that adds the module and a final browser test or gate self-test
that imports it relatively, one accepted case per browser project and one for the gate self-tests, and one per refused
case.

**Acceptance Scenarios**:

1. **Given** an overlaid mission-ui `unit` test file whose only error on base is an import of a relative specifier
   with a TypeScript resolution candidate present at HEAD and none at base, the importer being that file, and a
   scaffold run in which the same file has a failed assertion and no file-level error, **When** `tdd-check` judges
   the base run, **Then** the `unit` result counts as 1, and `tdd-check.json` records the raw exit 2, the counted
   exit and the reason.
2. **Given** the same case in a mission-ui `*.perf.test.ts` file, **When** `tdd-check` judges the base run, **Then**
   the `perf` result counts as 1 under the same conditions.
3. **Given** the same case in an overlaid mission-shell test file outside `test/logic/`, **When** `tdd-check` judges
   the base run, **Then** the mission-shell `unit` result counts as 1, and svelte-check's TS2307 for the same import
   in that file counts under spec 014 FR-018's svelte-check conditions, so the mission-shell suite counts as 1.
4. **Given** the same case in any of the three browser projects or the gate self-tests where the specifier is a bare
   package, or the error is raised for an import in a source file, or the specifier has no candidate at HEAD, or a
   candidate exists at base, or there is no scaffold, or the file is not red on an assertion on the scaffold (passes, or
   has a file-level error), or the same run shows an unhandled error, a browser-start failure or another unusable signal
   not accepted by its own rule, **When** `tdd-check` judges the base run, **Then** it stays 2.
5. **Given** a red commit, the scaffold run or HEAD, **When** they are judged, **Then** this rule does not apply to
   them.
6. **Given** the same case in an overlaid gate self-test that `gates/vitest.config.ts` includes (for example a new
   `gates/*.selftest.ts` importing a rule module under `eslint-rules/` that the scaffold adds), the importer reported
   relative to the repository root being that file, **When** `tdd-check` judges the base run, **Then** the node
   suite's gate self-test result counts as 1, the node suite's own test files are judged by their own rules, and
   `tdd-check.json` records the raw exit 2, the counted exit and the reason.

---

### Edge Cases

- A browser suite selected in a worktree where `node_modules` lacks Playwright or the vitest browser provider:
  setup or the suite is 2, naming the missing package.
- Two `tdd-check` runs (or two lanes) running browser suites at once on one machine: no shared mutable state between
  them (ports, profile directories, attachments directories) may make one run's result depend on the other's.
- A `perf` ceiling that fails only because the machine is loaded: the ceiling is not relaxed (constitution IX), and
  no retry happens (spec 014 FR-010). This mission does not require isolating `perf` from CPU contention with other
  lanes or worktrees on the machine: a load-induced `perf` failure is handled only by the operator's existing phase
  accept gate, as spec 014 FR-010 does for #62 (FR-009).
- A run where `unit` passes and `perf` is 2: the suite is 2.
- vitest exits 0 but its JSON report is missing or lists zero tests: 2.
- A test file that matches neither `unit` nor `perf` include patterns but is under `test/**` and named `*.test.ts`:
  it cannot happen by the configs today; if the selection sees one, it is uncovered (2).
- The caller's environment sets browser-related variables (a different browser path, headed mode, a debug port):
  the flow clears them for worktree runs as it clears other caller variables (spec 014 FR-009), except the one
  cache-location variable the plan names.
- A test writes attachments or screenshots: they stay inside the worktree and do not reach committed paths.
- A mission-ui test file deleted in the phase: it is not run and not uncovered (deletions select by path only).
- An unhandled error or unhandled rejection in the browser outside any test: recorded as unhandled, suite 2.
- A browser tool run that hangs (vite reloading for ever on a cold dependency cache, a browser that stops answering):
  ended at its bound with every process it started, 2 "unusable: tool timed out", never a wait without end (FR-019).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The test command MUST keep spec 014's exit contract (0, 1, other = 2; unusable outranks failed), its
  rules for zero tests, file-level errors, resolution errors and unhandled errors, and MUST apply them unchanged to the
  new browser projects. `tdd-check`'s base rule for relative modules (spec 014 FR-018) is extended to the browser
  projects and the gate self-tests by FR-018 below.
- **FR-002**: The test command MUST have a suite that runs mission-ui's vitest `unit` and `perf` projects in headless
  Chromium. The two projects MUST run as separate vitest invocations, `perf` after `unit` and never concurrently with
  it, `perf` keeping one file at a time; each is mapped on the contract and recorded as its own tool, and the suite is
  the worse of the two. *Supersedes spec 014 FR-005 for mission-ui (operator, 031 F1 = a).* Whether this suite is a new
  suite id or part of an existing one is the plan's decision, and MUST be stated in the suites contract.
- **FR-003**: The `mission-shell` suite MUST add the browser `unit` project to svelte-check and `logic`, recorded as a
  third tool. The "covered by svelte-check only" category (`STORY_TEST_SVELTE_ONLY`) MUST be removed, as no
  mission-shell test file is left uncovered by vitest. *Supersedes spec 014 FR-002 (operator, 031 F1 = a).*
- **FR-004**: Browser suites MUST start Chromium from the shared browser cache with no network access, no browser
  download or install step, and without requiring the build Playwright pins. The cache location MUST come from the
  environment (a variable the plan names, with the container's standard variable `PLAYWRIGHT_BROWSERS_PATH` as its
  only default; with neither set the suite is 2) and MUST NOT be written as an absolute path into any committed file,
  log or result. The packages' `vitest.config.ts` files and the meaning of
  `pnpm test` MUST NOT change (spec 014 FR-015); the runner supplies the browser to its own runs.
- **FR-005**: A browser that cannot be found, is not executable, fails to launch, or disconnects MUST make the suite
  2, with a log line naming the cause. The log MUST record the build Playwright pins and the build launched, as build
  numbers, not paths. A browser build different from the pinned one is allowed only when it launches and passes a
  launch check the plan defines; a failed launch check is 2.
- **FR-006**: A test file that fails to load because a bare package is not installed MUST be 2 in the browser
  suites, whether vitest reports it as an import error, a failed file, an assertion message, an unhandled error or a
  dependency-optimisation error. It MUST NEVER be 1 or 0. The standing proof is a fixture with an absent bare
  package; in addition, the mission-ui suite run on the real tree at this mission's base commit (suite 2, every file
  that fails to load 2 naming `@spec-kitty/…`, files that load as their tests give) is recorded once as evidence with
  that commit named, not kept as a standing test.
- **FR-007**: Nothing in the repository or the runner MAY install, stub, alias, map or mock `@spec-kitty/*` packages
  or stand in for them in any other way.
- **FR-008**: Selection (`story-suites.mjs`, spec 014 FR-008) MUST map mission-ui test files and test helpers
  (`packages/mission-ui/test/**`) to the mission-ui browser projects and mission-shell test files and test helpers
  outside `test/logic/` (`packages/mission-shell/test/**` not under `test/logic/`) to the mission-shell `unit` project;
  `test_pathspec` MUST count `packages/mission-ui/test/**` and those mission-shell test helpers as test files. Which
  mapped paths a phase actually selects is FR-012's rule. The mission-shell suite keeps owning `packages/mission-ui/**`
  and `vendor/ocelle/**`, test paths included (spec 014 FR-008; plan fork PLAN-ARCHITECTURE-1-006 = (a)), so a
  mission-ui path also selects mission-shell's svelte-check and `logic`. When a phase changes a path under `gates/**`,
  the node suite MUST also run the gate self-tests (the files `gates/vitest.config.ts` includes, today
  `gates/*.selftest.ts`), mapped on the exit contract like the other vitest tools; a phase with no `gates/**` change
  does not run them, and the log says so. *Operator decision D-2, 2026-12-30, decided by human:MOES-Media, relayed by
  orchestrator session_01PdRUzLLMTUsYhrGHpfXHck.* The "Not covered, so exit 2" list of spec 014 FR-008 MUST drop
  mission-ui `*.test.ts` and the gate self-tests that config includes; `apps/storybook` `*.spec.ts` and any other
  `gates/**/*.selftest.ts` stay uncovered. The drift test that holds the mission-shell owned set to the manifests MUST
  cover the new mapping.
- **FR-009**: Concurrent browser runs on one machine MUST NOT share mutable state (debug ports, browser profile
  directories, vite cache, attachment directories) that could make one run's result depend on another's. `perf`
  ceilings MUST NOT be raised, scaled or skipped, and no run MAY be retried (spec 014 FR-010, constitution VIII).
  This requirement does not cover CPU contention between concurrent lanes or worktrees: a `perf` failure caused by
  machine load is handled only by the operator's existing phase accept gate, as spec 014 FR-010 does for #62.
- **FR-010**: The flow MUST clear caller browser and vitest variables from worktree runs (spec 014 FR-009) except the
  one cache-location variable of FR-004, which it passes through; the run log names its source (the variable), never
  its value as an absolute path.
- **FR-011**: The run result file (`STORY_TEST_RESULT`) MUST record each browser tool like the existing vitest tool
  (exit, unhandled, files with exit, signals and module errors, outside entries), plus the browser-start outcome. No
  absolute path is written.
- **FR-012**: Selection MUST select a browser project only when the phase changes a test file or test helper of that
  project's package (mission-ui `unit` and `perf`: `packages/mission-ui/test/**`; mission-shell `unit`: mission-shell
  test files and test helpers outside `test/logic/`). A phase that changes that package's source but no such test file
  or helper MUST NOT select the browser project, and the log MUST state "browser projects not selected" for that package
  with the reason (source-only change); it is never a silent pass or skip (constitution VIII). *Operator answer R1
  (SPEC-1-01) = option b, 2026-12-30, decided by human:MOES-Media, relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck.* A shared input (spec 014 FR-008) MUST NOT select a browser project on its own: a
  browser project is selected only by its own package's test files or test helpers as above, whatever shared inputs
  change with them. A phase whose only relevant change is a shared input MUST log "browser projects not selected (shared
  input only)", never a silent pass. The non-browser suites keep spec 014 FR-008's rule: a shared input selects them all
  (US5 scenarios 4 and 8). *Operator answer on shared inputs (lane 031, PLAN-ARCHITECTURE-1-001) = option (i),
  2026-12-30, decided by human:MOES-Media, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck.*
  The rule above holds while the selection's transition flag is off. The flag MUST be one committed, tracked line in
  the tooling, off when this mission lands; 031's phase 1 flips it on, and #203 landing on `main` is a precondition of
  the flip. With the flag on, any change under `packages/mission-ui/**` (source included) or `vendor/ocelle/**` MUST
  select the mission-ui suite, and any change under a path the mission-shell suite owns (`packages/mission-shell/**`,
  and, as it keeps owning them, `packages/mission-ui/**` and `vendor/ocelle/**`) MUST select mission-shell's `unit`
  project; no `source-only` line remains for those paths. With the flag on or off, a phase whose only relevant change
  is a shared input MUST NOT select a browser project and MUST log "browser projects not selected (shared input only)"
  (US5 scenarios 9-11). *Operator decision D-1, 2026-12-30, decided by human:MOES-Media, relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck.*
- **FR-013**: The browser suites' cost MUST be measured per worktree, cold and warm (US6 scenario 1: both in fresh
  worktrees with an empty `node_modules/.vite`; cold is the first run in a fresh container): for mission-ui, browser
  start, vite's dependency pre-bundling, `unit` and `perf` separately; for the mission-shell suite with `unit` selected,
  the whole suite and its browser start and `unit` project; and per `tdd-check` of a throwaway mission-ui phase range
  against the real `packages/mission-ui`, with the number of worktrees and each worktree's wall time and loaded-file
  count. Each figure names the tree it ran on and, while files fail to load, is recorded as a lower bound. A browser
  tool run ended by the FR-019 bound is not a figure: it MUST be recorded as "ended at the bound (`timeout`)" with the
  bound in seconds and its source, and MUST NEVER be recorded as that tool's time or as a lower bound against SC-004;
  any worktree or total figure that includes it MUST be marked so, and every such run MUST be reported at the phase
  gate. The records go in this feature's `reviews/phase-N/measurements.md` with the environment named.
- **FR-014**: Spec 014's artefacts MUST be amended so no superseded requirement reads as binding: FR-002, FR-005,
  FR-008's covered list and its "Not covered" list (FR-008 above), open question 1 and the appendix in `spec.md` get a
  note pointing here; `contracts/exit-mapping.md`, `contracts/story-suites.md` and `data-model.md` are updated (or
  superseded by this feature's contracts with a pointer). The `story-test.sh` header, the story-config prose,
  `docs/development-workflow.md`'s section on the red/green check's suites and selection (five suites, mission-shell's
  `unit`, the gate self-tests, a shared input running every non-browser suite) and its known-limitation bullet about
  the dormant browser `unit` project and uncovered mission-ui tests MUST describe the new suites and FR-012's selection
  rule (source-only and shared-input-only phases do not select the browser projects and log why; the transition flag
  and who flips it).
- **FR-015**: Every change under `tooling/speckit` MUST reach its synced copies in `.specify/` and `.claude/skills`,
  and the sync check MUST stay green. The tooling's own tests live in `tooling/speckit/test`, written first.
- **FR-016**: The CI `unit-tests` gate, `.github/workflows/ci.yml` and `gates/dormant.json` MUST NOT change
  (operator, 031 Q4); re-activation is a separate change after 031 lands, and #69 stays open for it (its bullet 1).
  No mission-ui or mission-shell source or test file changes in this mission (that is 031), except fixtures under
  `tooling/speckit/test`.
- **FR-017** (#194, last phase): In `tdd-check`'s final-tests-on-base run only, an unresolved import of a test file
  MUST count as red (1) when all of these hold, and MUST stay 2 otherwise:
  1. the specifier is a bare specifier naming a **workspace member** package (by the workspace manifests at HEAD, not at
     base) followed by a deep path (`<pkg>/<subpath>`), in a test file the phase overlaid, and the error is raised for
     that test file's own import. The error sources are: Node's `ERR_MODULE_NOT_FOUND` in the `node` or `contract`
     suite, raised in the test file's own process; an import error in any vitest project of the test command
     (mission-shell `logic`, mission-ui `unit`, mission-ui `perf`, mission-shell `unit`) whose importer, made relative
     to the worktree, is that file; and svelte-check's TS2307 located in an overlaid mission-shell test file under
     `test/**`, under spec 014 FR-018's svelte-check conditions for the scaffold run and other diagnostics. *Operator
     answer SPEC-1-02 = option a, 2026-12-30, decided by human:MOES-Media, relayed by orchestrator
     session_01PdRUzLLMTUsYhrGHpfXHck.*
  2. the subpath resolves, within that package's directory, to a file that does not exist at base and exists at
     HEAD, using the same candidate rules as spec 014 FR-018 condition 2 for the tool (Node: as resolved by the
     package's `exports` if any, else the path; vitest and svelte-check: the TypeScript-style candidates);
  3. the package itself is present at base (its directory and manifest exist; only the deep target is missing);
  4. spec 014 FR-018's conditions 3 and 4 hold (scaffold present, the same file red on an assertion there, no other
     unusable signal, every other file and suite accepted by its own rule), for the browser projects as FR-018 below
     applies them.
  A package that is not a workspace member, a package-root import, a package absent at base, a target absent at HEAD,
  a child-process error, or anything else keeps it at 2. The runner's own exit stays 2; `tdd-check` records the raw
  exit, the counted exit and the reason, as for FR-016 and FR-018 of spec 014.
- **FR-018** (not part of the #194 phase): Spec 014 FR-018's base rule for relative modules MUST also cover the three
  browser projects (mission-ui `unit`, mission-ui `perf`, mission-shell `unit`) and the node suite's gate self-tests
  (FR-008), with the same conditions. In `tdd-check`'s final-tests-on-base run only, an import error of a test file in
  one of these projects MUST count as red (1) when all of these hold, and MUST stay 2 otherwise:
  1. the import error is reported for an overlaid test file of that project (mission-ui: `packages/mission-ui/test/**`
     test files; mission-shell `unit`: `packages/mission-shell/test/**/*.test.ts` outside `test/logic/`; gate
     self-tests: the `gates/**/*.selftest.ts` files that `gates/vitest.config.ts` includes) whose importer, made
     relative to the worktree, is that file (for the gate self-tests, the importer is reported relative to the
     repository root, which that config sets as vite's root);
  2. the specifier is relative (`./`, `../`) or a path (`/`, `file:`), and at least one of its TypeScript-style
     candidates (spec 014 FR-018 condition 2) exists at HEAD and none at base;
  3. `reviews/phase-N/scaffold.sha` exists and, in the final-tests-on-scaffold run, that file has a failed assertion
     and no file-level error;
  4. the file shows no other unusable signal, the run shows no unhandled error and no browser-start failure (the gate
     self-tests start no browser, so for them only the other parts apply), and every other file, tool and suite in the
     run gives 0 or 1 or is accepted by its own rule (spec 014 FR-016 or FR-018, this requirement for another file,
     or FR-017); the run then records every reason.
  For a mission-shell `unit` file, svelte-check's TS2307 for the same import counts under spec 014 FR-018's svelte-check
  conditions; a failed `unit` assertion in that file on the scaffold is a failed vitest assertion for those conditions.
  A bare package, an error raised for an import in a source file, a module with no candidate at HEAD or with a candidate
  at base, a missing scaffold, a file not red on an assertion on the scaffold, or anything else keeps it at 2. The
  runner's own exit stays 2; `tdd-check` records the raw exit, the counted exit and the reason. Red commits, the
  scaffold run and HEAD are not affected. *Operator answer SPEC-1-02 = option a, 2026-12-30, decided by
  human:MOES-Media, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck. The gate self-tests: plan fork
  PLAN-ARCHITECTURE-2-002 = (a), 2026-12-30, decided by human:MOES-Media, relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck.*

- **FR-019** (ARCH-001): Every browser tool run (a `vitest run` of a browser project: mission-ui `unit`, mission-ui
  `perf`, mission-shell `unit`) MUST be bounded by a wall-clock limit, each run separately. The default bound is
  300 seconds; the plan sets how a caller sets another value and the values allowed. A value that is not a usable
  bound MUST make the run 2 with a cause before any suite runs. A run that reaches its bound MUST be ended together
  with every process it started, including a browser started in its own process group, and the tool MUST be 2 with
  the cause "unusable: tool timed out", logged with the bound in seconds and its source, and recorded in the run
  result file. A timed-out run MUST NEVER count as 0 or 1, whatever report or record it left, and MUST NEVER be
  retried or given a longer bound by the runner (spec 014 FR-010). *Operator decision ARCH-001 = remediate,
  2026-12-31, decided by human:MOES-Media, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck.*
  If the process that enforces the bound is itself interrupted (SIGINT, SIGTERM or SIGHUP) before the run ends, it
  MUST end the run's whole process tree in the same way, and the runner MUST record the tool as 2, logged with the
  signal, without reading any report or record the run left; an interrupted run MUST NEVER count as 0 or 1.
  *Operator decision on analysis finding L10 (spec amendments option (i)), 2026-12-31, decided by human:MOES-Media,
  relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck.*

### Key Entities

- **Browser project**: a vitest project run in headless Chromium (mission-ui `unit`, mission-ui `perf`,
  mission-shell `unit`), recorded as a tool of its suite.
- **Browser start**: the outcome of locating and launching the cached Chromium for one run: started (with pinned
  and launched build numbers) or failed (with a cause); a failure makes the suite 2.
- **Cache location**: the environment variable naming the shared browser cache; read at run time, never committed.
- **Selection** and **Run evidence**: as spec 014, extended with the browser projects and the browser start.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In fixtures, a red commit of a failing browser test is recorded by `red.sh` with exit 1, and the matching
  phase passes `tdd-check`, for each of: mission-ui `unit`, mission-ui `perf`, mission-shell `unit`.
- **SC-002**: A standing fixture whose browser test imports an absent bare package gives 2 with the missing package
  named; the mission-ui suite run on the real tree at this mission's base commit, in a fresh worktree, exits 2, every
  file that fails to load is 2 naming the missing `@spec-kitty/…` package and none of those is 0 or 1 (files that load
  may pass), and is recorded once as evidence with that commit named (not a standing test); no stand-in exists
  (FR-007, checked by a test that searches the repository and the runner).
- **SC-003**: Every new exit mapping has a tooling test that proves it: browser not found, not executable, launch
  failure, disconnect mid-run, pinned/launched build mismatch that launches (counts normally, both builds logged), zero
  tests per browser project, file-level error (`beforeAll`), missing bare package (as import error, as failed file, as
  assertion message, as dependency-optimisation error), unhandled browser error, a browser tool run that reaches its
  bound (FR-019: 2 "unusable: tool timed out", every process it started ended, including one in its own process
  group, the other tools still recorded), a bound value that is not usable (2 before any suite), `perf` 2 with `unit` 0, caller browser
  variables cleared, no absolute path in the result file or committed logs, and each selection case of US5, including
  FR-012's source-only cases (mission-ui and mission-shell browser projects not selected, logged with the reason), the
  source-plus-test cases (selected), the mission-shell test helper case (mission-shell `unit` selected), the
  shared-input-only case (every non-browser suite selected, no browser project selected, the log states "browser
  projects not selected (shared input only)") and the shared-input-plus-mission-ui-test case (mission-ui browser
  projects selected, mission-shell `unit` not), the transition-flag cases of US5 scenarios 9-11, and the gate self-test
  case of US5 scenario 12 (red and green). Each runner check on the flow's browser variables has a test that it gives 2
  with a cause: an unknown browser tool, a required mission-ui suite without both of its tools, a browser tool whose
  suite is neither required nor added by the caller (plan fork PLAN-ARCHITECTURE-2-004 = (a)), a required browser
  package named in neither variable in a flow run, and the browser variables set together with the node-files filter.
  FR-018 has a fixture for the accepted case in each of mission-ui `unit`, mission-ui `perf`, mission-shell `unit` (with
  svelte-check's TS2307 counted for the mission-shell case) and the gate self-tests, and one for each refused case: a
  bare package, an error from a source file, no candidate at HEAD, a candidate at base, no scaffold, a file not red on
  an assertion on the scaffold, an unhandled error in the same run, and a browser-start failure in the same run. A
  refused-case fixture may be a recorded run result judged by the base rule rather than a real-browser run.
- **SC-004**: Passes when the cost is measured and recorded per FR-013 and every figure above a budget is reported to
  the operator at the phase gate, not hidden. Meeting a budget is not the pass condition. Budgets (targets): a browser
  suite's run in one warm worktree, including browser start, under 120 s for mission-ui (`unit` and `perf` together)
  and under 60 s for the mission-shell suite; a full `tdd-check` of a mission-ui phase under 10 minutes.
- **SC-005**: After the mission, `grep` of the committed tree finds no absolute browser-cache path; sync check passes;
  `ci.yml` and `gates/dormant.json` are byte-identical to `main` at the base of this mission.
- **SC-006** (#194): FR-017 has a fixture for the accepted case for each error source (Node, each vitest project:
  mission-shell `logic`, mission-ui `unit`, mission-ui `perf`, mission-shell `unit`; and svelte-check's TS2307 in a
  mission-shell test file) and one for each refused case: a non-workspace package, a package-root import, a target
  absent at HEAD, a target present at base, a package absent at base, no scaffold, a file not red on the scaffold, an
  error from a source file, and a child-process error (an `ERR_MODULE_NOT_FOUND` raised in a process the `node` test
  spawns, not in the test file's own process). Each refused case needs one fixture overall, not one per error source;
  each fixture names its error source, and the refused fixtures together use every error source at least once, so
  each tool of US7 scenario 5 has at least one refused fixture. A refused-case fixture may be a recorded run result
  judged by the base rule rather than a whole `tdd-check` run.
- **SC-007**: No path yields 0 or 1 for a browser project that did not run or a browser that did not start.

## Assumptions

- The cloud containers' shared browser cache keeps a headless Chromium that Playwright 1.62.1 can drive; 031's probe
  showed build 1243 works. If a later container changes the build, the launch check (FR-005) decides, and a failure
  is 2, not a pass.
- The pnpm store already holds Playwright, `@vitest/browser-playwright` and vitest, so the offline install of spec
  014 FR-006 provides them.
- Most mission-ui test files stay unloadable on `main` until 031's phases land, and mission-shell's `unit` project
  cannot start until #203 lands; this mission does not change that and does not need it changed.
- Out of scope: storybook and visual tests, the dormant `typecheck`, `storybook-build` and `visual` gates, the CI
  `unit-tests` gate, #151, #152, #160, #137, #123.
