# Tasks: A mission-ui story suite and mission-shell's browser `unit` project for test-first evidence

**Input**: `specs/032-mission-ui-story-suite/` (spec.md, plan.md D1-D12 and § Phasing, data-model.md,
contracts/story-suites.md, contracts/exit-mapping.md, quickstart.md; squad rounds 1-2 under `reviews/plan/`).

**Tests**: required (class governance-security, constitution VIII). Every phase starts with a red commit holding only
test files (`test_pathspec`), proven by `red.sh`; the implementation follows. Tooling tests live in
`tooling/speckit/test` (FR-015). Pure tests (recorded output, stubs, selection) join `test:scripts`, which CI's
hygiene gate runs; tests that need real vitest, a browser or whole `tdd-check` fixture runs join `test:story-flow`
(plan D10; never `test:scripts`, PLAN-CI-PERF-1-003). Every tooling test that starts the runner, `red.sh`,
`tdd-check.sh` or a fixture child builds its environment with `tooling/speckit/test/lib/story-env.mjs`, which this
feature extends to pass `STORY_BROWSER_CACHE`/`PLAYWRIGHT_BROWSERS_PATH` through (plan D10).

**Bootstrapping**: the runner comes from the main checkout's committed HEAD. Phase 1's red commit is judged by today's
runner (node suite); from phase 1's green commit on, later phases are judged by the runner this feature builds. Every
phase changes `tooling/speckit/`, a shared input, so its own `tdd-check` selects every non-browser suite and, from phase
1 green on, no browser project (shared-input exclusion lands in phase 1). The real-browser fixture tests run inside the
node suite and need the browser cache (plan D10, § Effect on other lanes).

**Evidence files**: implementation never edits spec.md, plan.md, data-model.md, contracts/ or quickstart.md (analysis
and squad digests). Measurements and probes go to `reviews/phase-N/measurements.md` with the environment named, passed
through the flow's redactor first and checked for any remaining absolute path, including the browser cache path,
which the redactor does not cover by default (plan D1 redaction, PLAN-SECURITY-1-002). No operator id outside the files
the hygiene exception covers.

**Notes carried from spec check 4** (non-blocking; operator: carry into tasks and analysis):
- SPEC-4-01: the runner checks of fork PLAN-ARCHITECTURE-2-004 are specified in plan D5 and tested in T006/T020; the
  spec has them only in SC-003.
- SPEC-4-02: spec Context's "031 itself changes no tooling" is outdated: under operator decision D-1, 031's phase 1
  flips the one-line flag `BROWSER_SELECTS_SOURCE` (T030, plan § Interface for 031). Tasks follow D-1.
- SPEC-4-03: the "gate self-tests not run, logged" case when `gates/**` is untouched is tested in T025.
- SPEC-4-04: the worktree count is N + 3 with a scaffold and N + 2 without; T038 records which applies.
- SPEC-4-05: while #203 is open, mission-shell `unit` on the real tree is recorded as "not started (#203)" with the
  cause, not as a time against the 60 s budget; T031 and T038 measure the fixture and record the real-tree state.
- SPEC-4-06: Key Entities omit the transition flag and the gate self-tests; data-model.md and the contracts carry them.

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Browser start, the mission-ui suite and its selection

**Goal**: mission-ui's vitest `unit` then `perf` run in headless Chromium started offline from the shared cache; a
browser that does not start, a missing package and every other unusable signal are 2; a browser project is selected
only by its own package's tests and never by a shared input alone. 031 needs this phase.

**Independent test**: `node --test tooling/speckit/test/story-browser.test.mjs tooling/speckit/test/story-suites.test.mjs
tooling/speckit/test/story-test-exit.test.mjs tooling/speckit/test/story-bound.test.mjs` passes; `node --test
tooling/speckit/test/story-browser-real.test.mjs` (with the cache) records exit 1 for a red `unit` and a red `perf` fixture and 0 for the green ones.

**Test-first**: yes. Red commit (tests only): T001-T007 and T006a, committed in T008 (`red.sh 1 phase`). Red
evidence: every new test fails because `story-browser.mjs`, the `mission-ui` suite, the browser selection keys and the
env clearing do not exist. Fix round 1 (ARCH-001): a second red commit (tests only), T017a, recorded by `red.sh 1
fix-1`; its tests fail on assertions because `story-bound.mjs`, the bound, its runner check and the `timeout` mapping
do not exist; T017b and T017c follow.

**Covers**: US1, US3 (including scenario 6), US4, US5 scenarios 1-5 and 8 (mission-ui); FR-001, -002, -004 to -007,
-010, -011, -012 (mission-ui and shared inputs), FR-019 (mission-ui tools); SC-001 (mission-ui), SC-002, SC-003
(phase-1 cases, including the timeout and bound cases), SC-005, SC-007; plan D1, D2 (mission-ui), D3 rules 1, 2, 4, 5,
D4, D5, D6, D12.

### Tests (red commit)

- [X] T001 [P] [US3] Create `tooling/speckit/test/story-browser.test.mjs` (`test:scripts`; stub filesystem and stub
  launcher): cache lookup per plan D1 (highest revision with both directories and `INSTALLATION_COMPLETE`; none → 2
  cause `no-browser`; neither `STORY_BROWSER_CACHE` nor `PLAYWRIGHT_BROWSERS_PATH` set → 2), pinned revisions read
  through the provider chain `@vitest/browser-playwright` → `playwright` → `playwright-core/package.json` →
  `browsers.json` by file path (a decoy `playwright` on `NODE_PATH` and at the root is not used; a provider chain
  carrying a revision different from the root's wins), per-run directory outside the worktree with the two symlinks
  and removed on exit, launch check failures (spawn error, not executable, crash, timeout → 2 cause `launch-failed`),
  mismatch that launches (logged `pinned <p>, launched <R>`), a read-only cache (launch still judged; a marker write
  failure is not a pass or a crash of the runner), and the log naming the variable, never the expanded path; a cache
  outside the temp root and home is redacted in the log and result file.
- [X] T002 [P] [US1] In `tooling/speckit/test/story-test-exit.test.mjs`, add recorded-JSON mapping tests for the shared
  vitest classification (plan D4) applied to mission-ui `unit` and `perf`: zero tests, `beforeAll` file-level error,
  missing package in each wording (vite `Failed to resolve import "<bare>"`, dependency scan "could not be resolved",
  "Cannot find package", inside an assertion message), unhandled error, `success: true` with zero tests (the
  no-browser shape), a mid-run disconnect (cause recorded), a missing story-reporter record, `perf` 2 with `unit` 0 →
  suite 2; `unhandled` recorded as an array (PLAN-CORRECTNESS-1-002); tool keys `<suite>.<tool>`.
- [X] T003 [P] [US5] In `tooling/speckit/test/story-suites.test.mjs`, add selection cases (contracts/story-suites.md):
  mission-ui test file and helper select `mission-ui` with `browser["mission-ui"] = ["unit","perf"]`; mission-ui
  source-only and `vendor/ocelle` source-only select `mission-shell` only with `browser_not_selected` `source-only`;
  shared input only selects every non-browser suite and no browser project with `shared input only`; shared input plus
  a mission-ui test selects `mission-ui`; Node-only (`scripts/hygiene/*.test.mjs`) selects no browser project;
  mission-ui `*.test.ts` is no longer uncovered; `packages/mission-ui/test/**` counts as a test file.
- [X] T004 [P] [US3] In `tooling/speckit/test/story-test-exit.test.mjs`, add env tests (plan D5): one variable of each
  cleared prefix (`PLAYWRIGHT_`, `PW_`, `PWTEST_`, `VITEST_`, `VITE_`) plus `PWDEBUG`, `DEBUG`, `DEBUG_FILE`,
  `BROWSER` does not reach a stub vitest; `STORY_BROWSER_CACHE` (or the caller's `PLAYWRIGHT_BROWSERS_PATH` copied into
  it) is passed through by `common.sh` to worktree runs (outer-runner pass-through).
- [X] T005 [P] [US4] Create the no-stand-in test in `tooling/speckit/test/story-test-lists.test.mjs`: no
  `@spec-kitty/*` package, stub, path alias, import map, mock or vitest `alias`/`deps` entry exists in the tracked tree
  or the runner (FR-007, SC-002).
- [X] T006 [P] [US1] In `tooling/speckit/test/story-test-exit.test.mjs`, add runner checks (plan D5, data-model.md
  "Runner environment"): an unknown `<suite>:<tool>` in `STORY_TEST_BROWSER`, a malformed `STORY_TEST_BROWSER_SKIPPED`
  line, a required `mission-ui` named in neither `STORY_TEST_BROWSER` nor `STORY_TEST_BROWSER_SKIPPED` in a flow run,
  `STORY_TEST_NODE_FILES` combined with `STORY_TEST_BROWSER` or `STORY_TEST_BROWSER_SKIPPED` (U3), a browser entry for a suite in neither `STORY_TEST_REQUIRED` nor `STORY_TEST_SUITES`, a
  `mission-ui` with only some tools listed, and a `mission-ui` suite in which no tool ran are each 2 with a cause; a
  caller-added `mission-ui` in a flow run runs both tools and logs "added by caller"; each `STORY_TEST_BROWSER_SKIPPED`
  line is logged as `browser projects not selected: <package> (<reason>)`.
- [X] T006a [P] [US1] Red-test convention (analysis U2): tests that target modules or functions this phase adds
  (`story-browser.mjs`, new `story-suites.mjs` exports) load them with a guarded dynamic import, so the red run fails
  on assertions (exit 1), not on a module-not-found (exit 2); this applies to every phase's red tests. The guard
  converts a failed import to a plain value and the assertion message names the missing export, so no
  `ERR_MODULE_NOT_FOUND`, `MODULE_NOT_FOUND`, `Cannot find module` or `SyntaxError` text reaches the test output
  (today's node classification makes such a file 2; ARCH-001).
- [X] T007 [P] [US1] Create `tooling/speckit/test/fixtures/browser-pkg/**`, `tooling/speckit/test/fixtures/vitest-browser/**` and `tooling/speckit/test/story-browser-real.test.mjs`:
  the real-browser fixture `browser-pkg` (a minimal browser-mode package with `unit` and `perf` projects using the
  workspace's vitest and provider, no Lit), the recorded outputs under `vitest-browser`, and the
  real-browser test file (`test:story-flow`): red and green for `unit`, red and green for
  `perf` (run after `unit`, never concurrently), each also recorded through `red.sh` and passed through `tdd-check` on
  a fixture phase (SC-001, analysis E4), a forced mid-run disconnect (probe recorded), two runner invocations
  at once on copies of the fixture (both results correct, no shared port, profile or cache).
- [X] T008 [US1] Commit T001-T007 (with T006a) alone and run `.specify/extensions/story/scripts/red.sh 1 phase`; it must record
  exit 1 (assertion failures for the missing behaviour, not typos or unusable signals).

### Implementation (green)

- [X] T009 [US3] Create `tooling/speckit/bin/story-browser.mjs` (plan D1; data-model.md `STORY_BROWSER_CACHE` and
  `browser.{started, pinned, launched, cause}`): cache lookup, pinned revisions through the
  provider chain, per-run directory with symlinks and exit trap, launch check with `playwright-core` from the same
  chain (30 s timeout), result `{started, pinned, launched, cause}`, redaction of the cache path in every line it
  prints. Adds: `tooling/speckit/bin/story-browser.mjs`.
- [X] T010 [US1] In `tooling/speckit/bin/story-test.sh` (plan D2, D4, D5, D6): `mission-ui` in `KNOWN`, root
  `packages/mission-ui/vitest.config.ts`; the common vitest invocation (JSON report, story reporter as second reporter,
  `STORY_VITEST_UNHANDLED`, `--browser.api.port=<free>`) for `unit` then `perf`; browser start before the first browser
  tool; shared classification function for all vitest tools; env clearing; runner checks for `STORY_TEST_BROWSER` and
  `STORY_TEST_BROWSER_SKIPPED` (data-model.md "Runner environment": `STORY_TEST_BROWSER`, `STORY_TEST_BROWSER_SKIPPED`,
  `STORY_BROWSER_CACHE`); result file additions per data-model.md "Run result file additions" (`browser.started`,
  `browser.pinned`, `browser.launched`, `browser.cause`, per-tool `exit`, `unhandled` as an array, `files`, `outside`,
  the `disconnected` and `missing-package` signals, `<suite>.<tool>` keys); hand runs run both mission-ui tools.
- [X] T011 [US5] In `tooling/speckit/bin/story-suites.mjs` (plan D3 rules 1, 2, 4, 5): `mission-ui` in `SUITES`;
  `browser` and `browser_not_selected` keys; shared-input exclusion for browser projects; `mission-ui` in `suites`
  whenever `browser["mission-ui"]` is non-empty; the flag constant `BROWSER_SELECTS_SOURCE = false` declared (its
  flag-on rules come in phase 2).
- [X] T012 [US5] In `tooling/speckit/extensions/story/scripts/common.sh` and `tooling/speckit/extensions/story/story-config.yml` (plan D3, D5):
  in `common.sh`, parse the new selection keys, export `STORY_TEST_BROWSER` and `STORY_TEST_BROWSER_SKIPPED`, pass
  `STORY_BROWSER_CACHE` through; `svelte_only` still accepted until phase 2. In `story-config.yml`: add the
  `packages/mission-ui/test/**` pathspec to `test_pathspec`, prose for the mission-ui suite.
- [X] T013 [US1] In `tooling/speckit/test/lib/story-env.mjs` and `package.json`: extend `story-env.mjs` to pass the
  cache variables through (plan D10); add the new test files to `test:scripts` / `test:story-flow`; the list guard
  covers them.
- [X] T014 [US1] `tooling/speckit/bin/story-test.sh` header: the `mission-ui` suite, browser start, new variables,
  cleared variables, the selection rules of this phase (FR-014 part for phase 1).
- [X] T015 [US1] Sync `.specify/extensions/story/scripts/common.sh` and `.specify/extensions/story/story-config.yml`;
  `node tooling/speckit/bin/sync-check.mjs` exits 0.
- [X] T016 [US4] Evidence: run the mission-ui suite on the real tree at this mission's base commit in a fresh worktree;
  record (redacted) in `reviews/phase-1/real-tree-run.md`: suite exit 2, every unloadable file 2 with
  `missing-package` naming `@spec-kitty/…`, loaded files' results, the commit SHA (FR-006, SC-002). Adds:
  `specs/032-mission-ui-story-suite/reviews/phase-1/real-tree-run.md`.
- [X] T017 [US6] Measure in a fresh flow worktree (empty vite cache): browser start, pre-bundle, `unit`, `perf`, cold
  and warm, as lower bounds (most files do not load on `main`); record with the environment in
  `reviews/phase-1/measurements.md`; any figure above a SC-004 target is listed for the phase gate (analysis E8).
  Adds: `specs/032-mission-ui-story-suite/reviews/phase-1/measurements.md`.

### Fix for ARCH-001: a wall-clock bound on each browser tool run (fix round 1, test-first)

Source: `reviews/phase-1/architecture-1.json` ARCH-001 and `reviews/phase-1/architecture-1-decision.md` (operator:
remediate in phase 1, 2026-12-31). Spec FR-019 and US3 scenario 6; plan D12; contracts/exit-mapping.md (the `timeout`
and bound rows); data-model.md (`STORY_BROWSER_TOOL_TIMEOUT`, tool `cause`). Warming vite's cache (option b) is not
a task here (plan D12, follow-up only). T001-T017 stay as done. Red evidence: the new tests fail on assertions
because `story-bound.mjs`, the bound, its runner check and the `timeout` mapping do not exist.

- [X] T017a [US3] Red tests for the bound in `tooling/speckit/test/story-bound.test.mjs` and `tooling/speckit/test/story-test-exit.test.mjs`
  (plan D12 "Tests"; FR-019, SC-003). Prerequisites: T017. Tests only (`test_pathspec`), committed alone; then run
  `.specify/extensions/story/scripts/red.sh 1 fix-1`, which must record exit 1 (assertion failures, no
  module-not-found and no hang).
  Adds: `tooling/speckit/test/story-bound.test.mjs` (`test:scripts`; stub processes, no browser): a command that ends
  under the bound keeps its exit code and output and writes `timed_out: false`; a command that hangs, with a child
  that ignores SIGTERM and a grandchild started in its own process group (as Playwright starts a browser), is ended at
  `--seconds 1`, every one of those pids gone after the 5 s grace period, status `timed_out: true`, `survivors: 0`;
  the same hanging command under a long bound with SIGTERM sent to the helper itself (not to its child): the helper
  exits 143, status `interrupted: "SIGTERM"`, and none of those pids is left (plan D12; execution receipt 3
  ARCH-008); missing or bad arguments exit 2. `story-bound.mjs` is loaded by T006a's guarded dynamic import.
  Modifies: `tooling/speckit/test/story-test-exit.test.mjs` (with `muRepo`/`muStubs`/`muRun`): a stub vitest for
  mission-ui `unit` that writes a passing JSON report and story-reporter record and then hangs, with
  `STORY_BROWSER_TOOL_TIMEOUT=1`: runner exit 2, log `mission-ui: unit: unusable: tool timed out (1 s,
  STORY_BROWSER_TOOL_TIMEOUT)`, result `tools.unit` `{exit: 2, cause: "timeout", files: {}}` (the passing report is
  not read), `perf` still run and recorded with `cause: null`, the runner ending within bound + grace + a margin, and
  no stub process left; unset → log `browser tool bound: 300 s (default)`; each of `0`, `-1`, `1.5`, `abc`, `3601` →
  2 before any suite with the log naming the variable and the range; a flow worktree run (`story_run_tests_at`)
  passes the caller's `STORY_BROWSER_TOOL_TIMEOUT` through to the runner. The runner-level helper outcomes T017b maps
  (plan D12 "Tests"; analysis E10): a stub vitest for `unit` that writes a passing report and record, then sends
  SIGTERM to its parent (the real helper) and hangs: runner exit 2, `tools.unit` `{exit: 2, cause: null, files: {}}`
  (report and record not read), log `mission-ui: unit: unusable: the bound helper was interrupted (SIGTERM)`, `perf`
  still run and recorded, no stub process left; with a copy of the runner's directory whose `story-bound.mjs` is a
  stub that writes no status and exits: `tools.unit` 2 with `cause: null` and log `mission-ui: unit: unusable: the
  bound helper wrote no status`; with a stub helper that writes `{"timed_out": true, "seconds": 1, "survivors": 2}`:
  `tools.unit` 2 `timeout`, the timeout log line and also `mission-ui: unit: 2 processes still running after the
  kill`, runner exit 2. Every runner test with a hanging stub gives
  `spawnSync` its own timeout and, in `after`, kills leftover stub processes by the pid files the stubs write, so the
  red run (no bound yet) ends with assertion failures and leaves nothing running.
- [X] T017b [US3] Implement the bound in `tooling/speckit/bin/story-bound.mjs`, `tooling/speckit/bin/story-test.sh` and `package.json`
  (plan D12, D4; contracts/exit-mapping.md; data-model.md). Prerequisites: T017a (red recorded). Adds:
  `tooling/speckit/bin/story-bound.mjs` (spawn detached, pass output through, at the bound snapshot the tree by
  `ps -A -o pid=,ppid=`, SIGTERM group and snapshot, SIGKILL survivors after `--grace-ms`, status file
  `{timed_out, code, signal}` or `{timed_out, seconds, survivors}`; on SIGINT, SIGTERM or SIGHUP to the helper the
  same snapshot, SIGTERM, grace and SIGKILL sequence, status `{timed_out: false, interrupted, survivors}`, exit 128 +
  the signal number, ARCH-008). Modifies: `tooling/speckit/bin/story-test.sh`
  (read and check `STORY_BROWSER_TOOL_TIMEOUT` before any suite, 1-3600, default 300, log the bound and its source
  once; run each mission-ui tool through `story-bound.mjs`; read the status file, not the exit code; pass the
  sentinel `timeout` to `MU_MAP`, which records `{exit: 2, cause: "timeout", unhandled: [], files: {}, outside: []}`
  without reading the report or record, logs `<suite>: <tool>: unusable: tool timed out (<N> s, <source>)` and a
  survivors line when non-zero, and gives every other browser tool record `cause: null`; a missing status file is 2
  `the bound helper wrote no status`, and a status with `interrupted` is 2 the same way, logged `the bound helper
  was interrupted (<signal>)`; the header gains the bound, the variable and the cause), `package.json`
  (`story-bound.test.mjs` in `test:scripts`). Run `node tooling/speckit/bin/sync-check.mjs` (exit 0) and the phase-1
  checkpoint commands; T017a's tests pass.
- [X] T017c [US4] Evidence for the bound (plan D12 "Not done here"; SC-004). Prerequisites: T017b. In a fresh
  worktree at this mission's base with an empty `packages/mission-ui/node_modules/.vite`, run the mission-ui suite
  through the runner with the default bound: record (redacted, plan D1 "Redaction") that it ends, `mission-ui.unit` 2
  `timeout` after about 300 s, `perf` and its result, no vitest or browser process left, and the wall time; list the
  run's total time for the phase gate marked as including a run ended at the bound, never judged as a time or a lower
  bound against SC-004 (plan D9, as T038 does; analysis I12), and that this is not usable mission-ui red or green
  evidence on the real tree (plan "Interface for 031", which states the limit only; vite warm-up is filed as
  follow-up issue #216). Modifies:
  `specs/032-mission-ui-story-suite/reviews/phase-1/real-tree-run.md`,
  `specs/032-mission-ui-story-suite/reviews/phase-1/measurements.md`.

**Checkpoint**: `pnpm test:scripts`, `pnpm test:story-flow` (with the cache), hygiene and sync-check pass.

---

## Phase 2: mission-shell `unit`, the rest of selection, the transition flag and the gate self-tests

**Goal**: mission-shell's browser `unit` project is the suite's third tool; selection covers source-only, helpers and
the D-1 flag; the node suite runs the gate self-tests when `gates/**` changes; `countBase` judges a suite's own files
and its tools separately.

**Independent test**: story-suites cases of US5 5-7 and 9-12 pass with the flag off and on; the `browser-shell-pkg`
fixture starts and gives red then green; the gate self-test fixture gives red then green.

**Test-first**: yes. Red commit (tests only): T018-T026, committed in T028 (T027 is a probe in the implementation
section, not part of the red commit). Red evidence: the new cases fail because the flag rules, the
mission-shell `unit` tool, the `gates` tool and the `countBase` change do not exist.

**Covers**: US2, US5 scenarios 5-7 and 9-12; FR-003, -008, -012, -019 (mission-shell tool); SC-001 (mission-shell),
SC-003 (phase-2 cases); plan D2 (mission-shell, node `gates`), D3 rules 2, 3, 5 and the flag, D5 (rest), D11, D12
(mission-shell `unit`).

### Tests (red commit)

- [X] T018 [P] [US5] In `tooling/speckit/test/story-suites.test.mjs`: US5 scenarios 5-7 and 9-12 with the flag off
  (the constant's default) and on (passed as a parameter; analysis I3): mission-shell test or helper outside `test/logic/` selects mission-shell `unit`;
  flag on, mission-ui source or `vendor/ocelle` selects `mission-ui` (scenario 9 asserts `suites` includes
  `mission-ui`) and mission-shell `unit`; flag on, mission-shell source selects mission-shell `unit`; shared input only
  never selects a browser project, flag on or off; a mission-ui test change also selects `mission-shell` (fork 1-006
  a); `gates/**` selects the node `gates` tool; `svelte_only` is gone from the output. Flag-on cases call the
  selection with the flag passed as a parameter (the constant is its default), so the committed constant stays `false`
  (analysis U1); a CLI run (`story-suites.mjs --from --to`) gives output that follows the constant, with no CLI option
  or environment variable changing the flag (ARCH-003). Extend the drift test that holds `MISSION_SHELL_DIRS` to the manifests to cover the browser mapping
  and the `gates` mapping (FR-008, analysis E6).
- [X] T019 [P] [US2] In `tooling/speckit/test/story-test-exit.test.mjs`: recorded-JSON tests for mission-shell `unit`
  and the `gates` tool through the shared classification, including a missing story-reporter record; mission-shell
  suite exit is the worst of three tools; no "covered by svelte-check only" line; a mission-shell `unit` stub vitest
  that hangs is ended at `STORY_BROWSER_TOOL_TIMEOUT=1` and recorded as 2 `cause: "timeout"` (plan D12, FR-019; the
  phase-1 bound applied to the tool T029 adds).
- [X] T020 [P] [US2] In `tooling/speckit/test/story-test-exit.test.mjs`: runner checks for `STORY_TEST_GATES`;
  `STORY_TEST_NODE_FILES` refused with flow variables as before and running no `gates` tool, with a log line; a
  caller-added `mission-shell` in a flow run runs `unit`; a caller-added `node` does not run `gates`; a suite in both
  `STORY_TEST_SUITES` and `STORY_TEST_REQUIRED` runs the flow's tools with a log line.
- [X] T021 [P] [US2] In `tooling/speckit/test/story-test-fixtures.test.mjs`: a hand run that names neither
  `mission-shell` in `STORY_TEST_ONLY` nor `STORY_TEST_SUITES` runs no mission-shell `unit` and logs it; the existing
  msCase cases keep their 0 and 1 (fork 2-002 a).
- [X] T022 [P] [US2] In `tooling/speckit/test/story-test-worktree.test.mjs`: the existing `STORY_TEST_NODE_FILES` run
  runs no `gates` tool and logs it.
- [X] T023 [P] [US2] Create `tooling/speckit/test/fixtures/browser-shell-pkg/**` and extend `tooling/speckit/test/story-browser-real.test.mjs`:
  the fixture has its own vitest config, no svelte plugin and no `.svelte` component; the test file gains a start
  test, then a browser `unit` test red and green through the mission-shell suite, the red/green pair also recorded
  through `red.sh` (exit 1) and passed through `tdd-check` on a fixture phase (SC-001, analysis E4).
- [X] T024 [P] [US5] Create `tooling/speckit/test/fixtures/gates-selftest/**` and a fixture run with a red then green
  gate self-test through the node suite's `gates` tool (`test:story-flow`).
- [X] T025 [P] [US5] In `tooling/speckit/test/story-test-exit.test.mjs`: the not-run case of the `gates` tool
  (SPEC-4-03): when no file under `gates/**` is changed, the `gates` tool does not run and the log says so.
- [X] T026 [P] [US5] In `tooling/speckit/test/tdd-check.test.mjs`: `countBase` on recorded results for a suite with
  both files and tools (the four cases of plan D11: files accepted and no tool 2; a tool 2 with its own reason; a tool
  2 without a reason; files 2 without a reason).
- [X] T028 [US2] Commit T018-T026 alone and run `red.sh 2 phase`; it must record exit 1.

### Implementation (green)

- [X] T029 [US2] In `tooling/speckit/bin/story-test.sh`: mission-shell `unit` tool with the common invocation (run
  through `story-bound.mjs` under the plan D12 bound, as the mission-ui tools) and the browser start; hand-run rule of fork 2-002 a; node `gates` tool (plan D11: everything `gates/vitest.config.ts`
  includes) run when `STORY_TEST_GATES` is set or in a hand run, never with `STORY_TEST_NODE_FILES`; remove
  `STORY_TEST_SVELTE_ONLY`; the rest of D5's runner checks; header for these.
- [X] T030 [US5] In `tooling/speckit/bin/story-suites.mjs`, `tooling/speckit/extensions/story/scripts/common.sh`, `tooling/speckit/extensions/story/story-config.yml` and their copies `.specify/extensions/story/scripts/common.sh` and `.specify/extensions/story/story-config.yml`:
  in `story-suites.mjs`, D3 rules 2, 3, 5 for mission-shell; flag-on rules under `BROWSER_SELECTS_SOURCE` (left
  `false`, the default of a selection parameter that exists only on the exported `select()` function, for tests;
  `cli()` and `story_select` pass nothing, and no CLI option or environment variable reads it, ARCH-003; 031 phase 1
  flips it, after #203 is on `main`, a precondition held by the operator, not a check, flipping early fails closed per
  plan R-05, ARCH-005); `gates` selection; remove `svelte_only`; `countBase` per plan D11. In `common.sh`: drop
  `svelte_only` parsing (three parts no longer required), export `STORY_TEST_GATES` (data-model.md "Runner
  environment"). In `story-config.yml`: the `test_pathspec` prose no longer lists `gates/**/*.selftest.ts` as
  uncovered, since the node suite's `gates` tool now runs them (ARCH-004). Sync the `.specify` copies; sync-check
  exits 0.
- [X] T027 [US2] Probe (prerequisites: none; done before T031): run the three gate self-tests on `main` and record the result in
  `specs/032-mission-ui-story-suite/reviews/phase-2/measurements.md` (written in T031). Not part of the red commit
  (analysis I1).
- [X] T031 [US6] Measure the mission-shell suite with `unit` selected on the fixture (browser start, `unit`, cold and
  warm), and record the real tree's mission-shell `unit` as "not started (#203)" with the cause (SPEC-4-05), plus the
  T027 probe, in `reviews/phase-2/measurements.md`; any figure above a SC-004 target is listed for the phase gate
  (analysis E8). Adds: `specs/032-mission-ui-story-suite/reviews/phase-2/measurements.md`.

**Checkpoint**: `pnpm test:scripts`, `pnpm test:story-flow`, hygiene and sync-check pass.

---

## Phase 3: Base rule for browser tools and gate self-tests, cost, docs

**Goal**: `tdd-check`'s final-tests-on-base run counts a missing relative module as red for the three browser tools and
`node.gates` under spec 014 FR-018's conditions; cost is recorded; spec 014 and the docs no longer read as binding
where superseded.

**Independent test**: `node --test tooling/speckit/test/tdd-check.test.mjs` passes the new accepted and refused cases;
the real-browser and gates fixture `tdd-check` runs give `pass` for the accepted cases.

**Test-first**: yes. Red commit (tests only): T032-T035. Red evidence: `moduleRed` refuses the browser tools and
`node.gates` today.

**Covers**: US6, US8; FR-013, FR-014, FR-018; SC-003 (FR-018 cases), SC-004; plan D7, D9, D12.

### Tests (red commit)

- [X] T032 [P] [US8] In `tooling/speckit/test/tdd-check.test.mjs`: `moduleRed`/`countBase` on recorded results for
  the accepted case per browser tool (`mission-ui.unit`, `mission-ui.perf`, `mission-shell.unit`) and for
  `node.gates`, and every refused case of spec 014 FR-018 (bare package, source-file importer, no candidate at HEAD,
  candidate at base, no scaffold, not red on the scaffold, unhandled error elsewhere, browser not started), the
  mission-shell `unit` case where svelte-check's TS2307 for the same overlaid test file counts under 014's svelte-check
  conditions (FR-018, analysis E5), the
  importer normalisation from the package directory and from the repository root, a non-array `unhandled` refused,
  and a browser tool record with `cause: "timeout"` refused (plan D7, D12).
- [X] T033 [P] [US8] In `tooling/speckit/test/story-browser-real.test.mjs`: a whole `tdd-check` fixture run for the
  accepted case per browser tool (`test:story-flow`).
- [X] T034 [P] [US8] In `tooling/speckit/test/story-test-fixtures.test.mjs` with
  `tooling/speckit/test/fixtures/gates-selftest/**`: one whole `tdd-check` fixture run for the `node.gates` accepted
  case (a self-test that imports a rule module the scaffold adds).
- [X] T035 [US8] Commit T032-T034 alone and run `red.sh 3 phase`; it must record exit 1.

### Implementation (green)

- [X] T036 [US8] In `tooling/speckit/bin/story-suites.mjs` (plan D7): `moduleRed` accepts the three browser tools and
  `node.gates`, condition 4 requiring `browser.started` and no tool `cause` for browser tools (D12: a tool record with
  `cause: "timeout"` is refused, as T032 tests); svelte-check TS2307 in a mission-shell `unit` test file counted as
  for `logic` files; importer normalised to the worktree root; `unhandled` must be an array. If `tdd-check.sh` needs more
  than `common.sh` gives, also `tooling/speckit/extensions/story/scripts/tdd-check.sh` and its synced copy.
- [X] T037 [US6] Docs in `specs/014-story-test-ts-suites/spec.md`, `specs/014-story-test-ts-suites/contracts/exit-mapping.md`, `specs/014-story-test-ts-suites/contracts/story-suites.md`, `specs/014-story-test-ts-suites/data-model.md`, `docs/development-workflow.md`, `docs/ci.md`, `tooling/speckit/extensions/story/story-config.yml` and its copy `.specify/extensions/story/story-config.yml` (plan D9, FR-014):
  spec 014 notes on FR-002, FR-005, FR-008's covered and "Not covered" lists,
  open question 1 and the appendix; "superseded in part by 032" headers on 014's `contracts/exit-mapping.md`,
  `contracts/story-suites.md` and `data-model.md`, the `contracts/exit-mapping.md` header naming the rows 032 adds
  (browser start, disconnect, the browser tool `timeout` and bound rows of FR-019, and the interrupted bound helper
  row of plan D12); `docs/development-workflow.md`
  suites section (five suites, shared inputs, browser projects selected only by their own tests, the D-1 flag and #203
  precondition) and the known-limitation bullet (CI `unit-tests` still dormant, #69 open for its bullet 1; node-suite
  runs need the cache; each browser tool run is bounded by `STORY_BROWSER_TOOL_TIMEOUT`, whole seconds from 1 to 3600,
  default 300 s (plan D12); on the real tree at this mission's base, a flow run that selects mission-ui gives
  `mission-ui.unit` 2 `timeout` in its vite-cold worktree, and whether removing the `@spec-kitty/*` imports clears it
  is unproven; warming vite's cache is filed as follow-up issue #216);
  `docs/ci.md` (`test:story-flow` files); story-config prose, then sync the `.specify` copy and run sync-check.
- [X] T038 [US6] Measure (plan D9, FR-013): a throwaway phase range against the real mission-ui in fresh worktrees;
  record the worktree count (N + 3 with a scaffold, N + 2 without; SPEC-4-04), time per worktree, loaded-file counts,
  `test:scripts` time and `test:story-flow` time, as lower bounds, against SC-004's targets; mission-shell `unit` on the
  real tree as "not started (#203)"; a real-tree browser tool run that reaches its bound (plan D12) as "ended at the
  bound (`timeout`)" with the bound, its source and the cause (the cold vite hang on the real tree), never as a time or a
  lower bound against SC-004, and the worktree's figures that include it marked so; any figure above a SC-004 target
  and every run ended at the bound are listed for the phase gate (as T017c does). Adds:
  `specs/032-mission-ui-story-suite/reviews/phase-3/measurements.md`.

**Checkpoint**: `pnpm test:scripts`, `pnpm test:story-flow`, hygiene and sync-check pass; `git diff <mission base> --
.github/workflows/ci.yml gates/dormant.json` is empty, where the mission base is the commit recorded in
`specs/032-mission-ui-story-suite/reviews/phase-1/base.sha` (the commit T016 calls this mission's base commit); and
`git grep -nF` over the committed tree at HEAD for the expanded value of each of `STORY_BROWSER_CACHE` and
`PLAYWRIGHT_BROWSERS_PATH` finds nothing (SC-005, analysis E7). A variable is grepped only when it is set and
non-empty (an empty pattern matches every line); at least one of the two must be set and non-empty, otherwise the
checkpoint does not pass; `reviews/phase-3/measurements.md` records which variables were checked, by name, never by
value. What 031 gets (plan "Interface for 031", execution receipt 3 ARCH-007 = remediate, analysis C1 = defer to
031's own approved plan): the stable runner interface of phases 1-3, with usable mission-ui evidence only in a
worktree whose vite cache is warm; in a vite-cold worktree, `mission-ui.unit` 2 `timeout`. 032 states this limit
only and names no route for how 031 handles its phase that removes the `@spec-kitty/*` imports.

---

## Phase 4: #194 workspace-package deep imports on base

**Goal**: a deep import of a workspace member whose target the phase adds counts as red on base under spec FR-017's
conditions; everything else stays 2.

**Independent test**: the new `tdd-check.test.mjs` cases and the Node fixture run pass.

**Test-first**: yes. Red commit (tests only): T039-T041. Red evidence: `moduleRed` has no `workspace-deep` kind.

**Covers**: US7; FR-017; SC-006; plan D8.

### Tests (red commit)

- [ ] T039 [P] [US7] In `tooling/speckit/test/tdd-check.test.mjs`: `moduleRed` on recorded results, one accepted case
  per error source (node/contract `ERR_MODULE_NOT_FOUND`, each vitest tool, svelte-check TS2307) and one per refused
  case (non-workspace package, package-root import, target absent at HEAD, target present at base, package absent at
  base, no scaffold, not red on the scaffold, source-file importer, child-process error), each naming its error source;
  together the refused cases use every source at least once.
- [ ] T040 [P] [US7] Create `tooling/speckit/test/fixtures/workspace-deep/**` and, in
  `tooling/speckit/test/story-test-fixtures.test.mjs`, one whole `tdd-check` run for the Node accepted case.
- [ ] T041 [US7] Commit T039-T040 alone and run `red.sh 4 phase`; it must record exit 1.

### Implementation (green)

- [ ] T042 [US7] In `tooling/speckit/bin/story-missing-hook.mjs`: module-log records for bare specifiers of workspace
  members only (HEAD's `pnpm-workspace.yaml` and member manifests).
- [ ] T043 [US7] In `tooling/speckit/bin/story-suites.mjs` and `tooling/speckit/bin/story-test.sh` (plan D8):
  `workspace-deep` kind with all conditions; `story-test.sh` header for it.
- [ ] T044 [US7] Record `test:scripts` and `test:story-flow` times in
  `specs/032-mission-ui-story-suite/reviews/phase-4/measurements.md`. Adds: that file.

**Checkpoint**: `pnpm test:scripts`, `pnpm test:story-flow`, hygiene and sync-check pass.

---

## Dependencies

Phase 1 → phase 2 → phase 3 → phase 4 (each needs the previous phase's runner and result shape). 031 needs phases 1-3
(with the real-tree limit of plan "Interface for 031");
phase 4 is separable. Within a phase, the `[P]` test tasks are independent; the red commit task waits for them; the
implementation tasks follow the red commit.

## Out of scope (FR-016)

`.github/workflows/ci.yml`, `gates/dormant.json`, any mission-ui or mission-shell source, test or config, #203's
svelte alignment, storybook. #69 stays open for its bullet 1.
