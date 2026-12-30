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

Facts this spec builds on (031 research § R4, spec 014 § Measured; not re-measured here, the plan re-measures them):

- The workspace pins Playwright 1.62.1, which asks for Chromium build 1234. The shared browser cache in the cloud
  containers holds build 1243, and the browser download host is blocked. With the cached browser passed to the
  launcher explicitly, mission-ui's vitest starts offline and reaches its test files.
- Every mission-ui test imports `src/index.ts`, which imports every element, several of which import `@spec-kitty/*`
  packages that are not installed. Until 031 removes those imports, no mission-ui test file loads. 12 of mission-shell's
  17 `unit` files fail the same way (stale `@spec-kitty/elements` import).
- mission-ui has 193 test files, 9 of them `*.perf.test.ts` with wall-clock ceilings; its `perf` project runs one file
  at a time and `pnpm test` never runs it together with `unit`.

Mission 030 (`claude/030-tool-vocabulary`) is in its phase 4, which touches mission-shell and mission-ui contract
files; mission 029 waits for 030. How this mission's selection treats such phases between its landing and 031's
phase 3 is an operator decision (FR-012).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A mission-ui phase gets real red and green evidence (Priority: P1)

An implementer of a phase that changes mission-ui behaviour writes failing browser tests first, commits them as the
red commit, then makes them pass. `red.sh` records the red commit with exit 1 because the tests ran in headless
Chromium and failed on an assertion, and `tdd-check` re-runs the red commit, the final tests on base and on the
scaffold, and HEAD with the same suite, so the phase passes on evidence and not on hand-run claims.

**Why this priority**: it is the reason for the mission. Without it, 031 (and every later mission-ui change) cannot
satisfy constitution VIII under the flow.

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
   svelte-check only" for any file; every mission-shell `*.test.ts` is run by `logic` or `unit`.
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

---

### User Story 4 - Tests that cannot load before 031 are unusable, never red and never green (Priority: P1)

Until 031 removes the `@spec-kitty/*` imports, mission-ui's tests and 12 mission-shell `unit` tests fail to load
because a package is not installed. The suites classify that as unusable (2) without installing those packages and
without any stand-in, stub, alias or mock for them.

**Why this priority**: 031 phase 1 relies on this classification (its runner-setup exemption), and a missing package
read as red would fake test-first evidence (spec 014 US2).

**Independent Test**: on the real `main` tree, run the mission-ui suite; it exits 2 with the missing package named.
And a fixture whose browser test imports an absent bare package: exit 2.

**Acceptance Scenarios**:

1. **Given** the `main` tree as it is today, **When** the mission-ui suite runs in a fresh worktree, **Then** it
   exits 2, the log names `@spec-kitty/…` as the missing package, and no file is reported as 0 or 1.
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

**Independent Test**: `story-suites.mjs` on fixture ranges: a mission-ui test change, a mission-ui test helper change,
a mission-shell `unit` test change, a Node-only change; check the printed selection.

**Acceptance Scenarios**:

1. **Given** a range that changes `packages/mission-ui/test/**/*.test.ts`, **When** the selection runs, **Then** it
   selects the mission-ui suite and the file is not uncovered.
2. **Given** a range that changes a mission-ui test helper (`packages/mission-ui/test/**`, not a `*.test.ts`),
   **When** the selection runs, **Then** it counts as a test file and selects the mission-ui suite.
3. **Given** a range that changes only Node tooling (`*.test.mjs` outside the packages), **When** the selection runs,
   **Then** neither browser project is selected.
4. **Given** a changed shared input (for example `pnpm-lock.yaml`), **When** the selection runs, **Then** every
   covered suite, the browser ones included, is selected (spec 014 FR-008).
5. **Given** a range that changes mission-ui or mission-shell source but no test file, **When** the selection runs,
   **Then** the browser projects are selected or not exactly as FR-012 (the operator's answer) states, and the log
   says which.

---

### User Story 6 - Cost is known and bounded (Priority: P2)

The operator can see what the browser suites cost per worktree and per `tdd-check`, cold and warm, against a stated
budget, so a slow check is a known figure, not a surprise.

**Why this priority**: #69 bullet 4; `tdd-check` runs the selection in up to four worktrees.

**Independent Test**: measurement records committed under this feature's `reviews/`, with the environment named.

**Acceptance Scenarios**:

1. **Given** a fresh worktree, **When** the mission-ui suite runs, **Then** the wall time of browser start, `unit`
   and `perf` is measured and recorded separately, cold (first run in the container) and warm.
2. **Given** a full `tdd-check` of a fixture mission-ui phase, **When** it completes, **Then** its total wall time
   is recorded against the budget of SC-004.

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

---

### Edge Cases

- A browser suite selected in a worktree where `node_modules` lacks Playwright or the vitest browser provider:
  setup or the suite is 2, naming the missing package.
- Two `tdd-check` runs (or two lanes) running browser suites at once on one machine: no shared mutable state between
  them (ports, profile directories, attachments directories) may make one run's result depend on the other's.
- A `perf` ceiling that fails only because the machine is loaded: the ceiling is not relaxed (constitution IX), and
  no retry happens (spec 014 FR-010); the plan states how runs are isolated so this does not fake red or fail HEAD.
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

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The test command MUST keep spec 014's exit contract (0, 1, other = 2; unusable outranks failed), its
  rules for zero tests, file-level errors, resolution errors and unhandled errors, and MUST apply them unchanged to the
  new browser projects.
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
  environment (a variable the plan names, with the container's standard variable as its default) and MUST NOT be
  written as an absolute path into any committed file. The packages' `vitest.config.ts` files and the meaning of
  `pnpm test` MUST NOT change (spec 014 FR-015); the runner supplies the browser to its own runs.
- **FR-005**: A browser that cannot be found, is not executable, fails to launch, or disconnects MUST make the suite
  2, with a log line naming the cause. The log MUST record the build Playwright pins and the build launched, as build
  numbers, not paths. A browser build different from the pinned one is allowed only when it launches and passes a
  launch check the plan defines; a failed launch check is 2.
- **FR-006**: A test file that fails to load because a bare package is not installed MUST be 2 in the browser
  suites, whether vitest reports it as an import error, a failed file, an assertion message, an unhandled error or a
  dependency-optimisation error. It MUST NEVER be 1 or 0. This MUST hold on the real `main` tree before 031 phase 1
  (mission-ui suite 2, naming `@spec-kitty/…`).
- **FR-007**: Nothing in the repository or the runner MAY install, stub, alias, map or mock `@spec-kitty/*` packages
  or stand in for them in any other way.
- **FR-008**: Selection (`story-suites.mjs`, spec 014 FR-008) MUST map mission-ui test files and test helpers
  (`packages/mission-ui/test/**`) to the mission-ui browser projects and mission-shell test files outside
  `test/logic/` to the mission-shell `unit` project; `test_pathspec` MUST count `packages/mission-ui/test/**` as test
  files. The "Not covered, so exit 2" list of spec 014 FR-008 MUST drop mission-ui `*.test.ts`; `apps/storybook`
  `*.spec.ts` and `gates/**/*.selftest.ts` stay uncovered. The drift test that holds the mission-shell owned set to
  the manifests MUST cover the new mapping.
- **FR-009**: Concurrent browser runs on one machine MUST NOT share mutable state (debug ports, browser profile
  directories, vite cache, attachment directories) that could make one run's result depend on another's. `perf`
  ceilings MUST NOT be raised, scaled or skipped, and no run MAY be retried (spec 014 FR-010, constitution VIII).
- **FR-010**: The flow MUST clear caller browser and vitest variables from worktree runs (spec 014 FR-009) except the
  one cache-location variable of FR-004, which it passes through; the run log names its source (the variable), never
  its value as an absolute path.
- **FR-011**: The run result file (`STORY_TEST_RESULT`) MUST record each browser tool like the existing vitest tool
  (exit, unhandled, files with exit, signals and module errors, outside entries), plus the browser-start outcome. No
  absolute path is written.
- **FR-012**: How the browser projects are selected for a phase that changes mission-ui or mission-shell paths
  while their tests cannot load (from this mission's landing until 031 phase 3) is an operator decision:
  [NEEDS CLARIFICATION: R1 — which option? (a) select the browser projects for every owned path, as for other suites,
  and order 030/029's mission-ui and mission-shell phases before this mission lands (030 is in phase 4, touching
  mission-shell and mission-ui contract files; 029 waits for 030); (b) select a browser project only when the phase
  changes a test file or test helper of that package, logging for source-only phases that the browser projects were
  not selected (today's coverage, CI remains the regression gate once its gate is reactivated); (c) select for every
  owned path, and let the operator accept the expected 2 per phase through the existing phase accept gate until 031
  phase 3, with the expected failures listed in the flow docs.] Whatever the answer, a silent pass or skip is never
  allowed (constitution VIII): a browser project that is not run is logged as not run, with the reason.
- **FR-013**: `perf` and `unit` cost MUST be measured per worktree (browser start, `unit`, `perf`, cold and warm) and
  per `tdd-check` of a fixture mission-ui phase, and recorded in this feature's `reviews/phase-N/measurements.md` with
  the environment named.
- **FR-014**: Spec 014's artefacts MUST be amended so no superseded requirement reads as binding: FR-002, FR-005,
  FR-008's covered list, open question 1 and the appendix in `spec.md` get a note pointing here; `contracts/
  exit-mapping.md`, `contracts/story-suites.md` and `data-model.md` are updated (or superseded by this feature's
  contracts with a pointer). The `story-test.sh` header, the story-config prose and `docs/development-workflow.md`'s
  known-limitation bullet about the dormant browser `unit` project and uncovered mission-ui tests MUST describe the
  new suites and, until 031 phase 3, the expected state of FR-012.
- **FR-015**: Every change under `tooling/speckit` MUST reach its synced copies in `.specify/` and `.claude/skills`,
  and the sync check MUST stay green. The tooling's own tests live in `tooling/speckit/test`, written first.
- **FR-016**: The CI `unit-tests` gate, `.github/workflows/ci.yml` and `gates/dormant.json` MUST NOT change
  (operator, 031 Q4); re-activation is a separate change after 031 lands, and #69 stays open for it (its bullet 1).
  No mission-ui or mission-shell source or test file changes in this mission (that is 031), except fixtures under
  `tooling/speckit/test`.
- **FR-017** (#194, last phase): In `tdd-check`'s final-tests-on-base run only, an unresolved import of a test file
  MUST count as red (1) when all of these hold, and MUST stay 2 otherwise:
  1. the specifier is a bare specifier naming a **workspace member** package (by the workspace manifests at HEAD,
     not at base) followed by a deep path (`<pkg>/<subpath>`), in a test file the phase overlaid, and the error is
     raised for that test file's own import (Node: own process; vitest: the importer is that file);
  2. the subpath resolves, within that package's directory, to a file that does not exist at base and exists at
     HEAD, using the same candidate rules as spec 014 FR-018 condition 2 for the tool (Node: as resolved by the
     package's `exports` if any, else the path; vitest and svelte-check: the TypeScript-style candidates);
  3. the package itself is present at base (its directory and manifest exist; only the deep target is missing);
  4. spec 014 FR-018's conditions 3 and 4 hold (scaffold present, the same file red on an assertion there, no other
     unusable signal, every other file and suite accepted by its own rule).
  A package that is not a workspace member, a package-root import, a package absent at base, a target absent at HEAD,
  a child-process error, or anything else keeps it at 2. The runner's own exit stays 2; `tdd-check` records the raw
  exit, the counted exit and the reason, as for FR-016 and FR-018 of spec 014.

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
- **SC-002**: On the real `main` tree, in a fresh worktree, the mission-ui suite exits 2 naming the missing
  `@spec-kitty/…` package; no file is 0 or 1; no stand-in exists (FR-007, checked by a test that searches the
  repository and the runner).
- **SC-003**: Every new exit mapping has a tooling test that proves it: browser not found, not executable, launch
  failure, disconnect mid-run, pinned/launched build mismatch that launches (counts normally, both builds logged),
  zero tests per browser project, file-level error (`beforeAll`), missing bare package (as import error, as failed
  file, as assertion message, as dependency-optimisation error), unhandled browser error, `perf` 2 with `unit` 0,
  caller browser variables cleared, no absolute path in the result file or committed logs, and each selection case of
  US5 including FR-012's chosen option.
- **SC-004**: Measured and recorded per FR-013. Budget: a browser suite's run in one warm worktree, including browser
  start, takes under 120 s for mission-ui (`unit` and `perf` together) and under 60 s for the mission-shell suite; a
  full `tdd-check` of a mission-ui phase takes under 10 minutes. A measurement above a budget is reported to the
  operator at the phase gate, not hidden; the budget is a target, the measurement is the record.
- **SC-005**: After the mission, `grep` of the committed tree finds no absolute browser-cache path; sync check passes;
  `ci.yml` and `gates/dormant.json` are byte-identical to `main` at the base of this mission.
- **SC-006** (#194): FR-017 has a fixture for the accepted case (Node and vitest) and one for each refused case: a
  non-workspace package, a package-root import, a target absent at HEAD, a target present at base, a package absent at
  base, no scaffold, a file not red on the scaffold, and an error from a source file.
- **SC-007**: No path yields 0 or 1 for a browser project that did not run or a browser that did not start.

## Assumptions

- The cloud containers' shared browser cache keeps a headless Chromium that Playwright 1.62.1 can drive; 031's probe
  showed build 1243 works. If a later container changes the build, the launch check (FR-005) decides, and a failure
  is 2, not a pass.
- The pnpm store already holds Playwright, `@vitest/browser-playwright` and vitest, so the offline install of spec
  014 FR-006 provides them.
- mission-ui and mission-shell tests stay unloadable on `main` until 031's phases land; this mission does not change
  that and does not need it changed.
- Out of scope: storybook and visual tests, the dormant `typecheck`, `storybook-build` and `visual` gates, the CI
  `unit-tests` gate, #151, #152, #160, #137, #123.
