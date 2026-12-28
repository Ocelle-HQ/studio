# Tasks: Story test suites for TypeScript and Svelte, and Node dependencies in red/green worktrees

**Input**: `specs/014-story-test-ts-suites/` (spec.md, plan.md D1-D14, research.md R-01..R-12, data-model.md,
contracts/story-suites.md, contracts/exit-mapping.md, quickstart.md)

**Tests**: required (class governance-security, constitution VIII). Every phase starts with a red commit that holds
only test files (`test_pathspec`), proven by `red.sh`; the implementation follows. The tooling's own tests live in
`tooling/speckit/test` (FR-013). Pure tests (recorded output, stubs) join `test:scripts`; tests that need the pnpm
store, cargo or real svelte-check/vitest join `test:story-flow` (D13). Every tooling test that starts a runner,
setup, `red.sh`, `tdd-check.sh` or a fixture child builds its environment with `tooling/speckit/test/lib/story-env.mjs`
(D1).

**Bootstrapping note**: the runner comes from the main checkout's committed HEAD (D1). Phase 1's red commit is judged
by today's runner and setup. From phase 1's green commit on, every later phase is judged by the runner this feature
builds.

**Evidence files during implementation** (analysis I1): implementation never edits spec.md, plan.md, research.md,
data-model.md, contracts/ or quickstart.md, which are inputs to the analysis and squad digests. Measurements and
probe results that the plan assigns to R-02, R-09, R-12 or "Measured" go to
`specs/014-story-test-ts-suites/reviews/phase-N/measurements.md` (quickstart step 9) with the environment named.
Before writing captured tool output there (vitest's import-error wording, cargo or svelte-check lines), pass it
through the flow's redactor (`.specify/extensions/story/scripts/common.sh`, the filter `story_run_tests_at` uses) and
replace any remaining absolute or temporary path with a worktree-relative one or `<tmp>` (constitution VII, analysis
U6); the phase review checks the file. These measurements files are the final record of those results (SC-003,
SC-004, operator decision on analysis I7, option b); nothing folds them back into plan.md, research.md or any other
design file. The task that writes a phase's measurements file first lists it under Adds, later tasks under Modifies.

**Result file** (data-model.md, "Run result file"): every task that writes or reads it follows data-model.md's field
definitions. Every path in it is worktree-relative; a path outside the worktree is recorded as `null` (constitution
VII); the same rule holds for any path copied into `tdd-check.json` (`final_tests_on_base_reason` and friends).

**Sync**: after any change under `tooling/speckit/extensions/story/`, run `tooling/speckit/install.sh` (or copy it
byte-identically) and `node tooling/speckit/bin/sync-check.mjs`; every phase ends with sync-check green (FR-013, D11).

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Worktree dependencies and honest Node results

**Goal**: #63. Worktrees install their Node dependencies offline, nothing is skipped, a missing package anywhere is
exit 2, the runner and its environment come from the committed main checkout, the contract tests are their own
suite, and the contract checker no longer flags `root`. Lanes 003, 011, 012 and W1-C are waiting on this phase.

**Independent test**: `node --test tooling/speckit/test/story-test-worktree.test.mjs` passes (the two #63 hygiene
files ran 2 of 2 in a fresh worktree, no SKIPPED); in a fresh worktree of HEAD as `root`, setup plus
`STORY_TEST_ONLY=node` and `STORY_TEST_ONLY=contract` exit 0.

**Test-first**: yes. Red commit (tests only): T001-T008. Red evidence: the worktree reproduction fails (the two
hygiene files are judged without `yaml`); the setup, location, env, dirty-tooling and child fixtures fail because
`story-setup.sh`, the hook, the clean environment and the checks do not exist; the contract `root` tests fail on the
current username rule. Every new failure must be for the missing behaviour, not a typo.

**Covers**: US2 (all scenarios), FR-001 (node/contract rows), FR-006, FR-007, FR-009 (env part), FR-011, FR-012,
FR-017, SC-002, SC-003, SC-006 (node/contract); plan D1, D2, D6, D7, D8, D9, D13.

### Tests (red commit)

- [X] T001 [P] [US2] Create `tooling/speckit/test/lib/story-env.mjs`: a clean child environment (copy of
  `process.env` without `STORY_*`, `NODE_OPTIONS`, `NODE_PATH`), and use it in the existing
  `tooling/speckit/test/tdd-check.test.mjs` fixture runs (D1). Adds: `tooling/speckit/test/lib/story-env.mjs`.
  Modifies: `tooling/speckit/test/tdd-check.test.mjs`.
- [X] T002 [P] [US2] Create `tooling/speckit/test/story-test-worktree.test.mjs` (D9, FR-011): worktree by the D2
  location rule, configured `setup_command`, `STORY_TEST_ONLY=node` with `STORY_TEST_NODE_FILES` naming
  `scripts/hygiene/cargo-pins.test.mjs` and `scripts/hygiene/rust-toolchain.test.mjs`; assert exit 0, "ran 2 of 2", no
  SKIPPED line. Adds: `tooling/speckit/test/story-test-worktree.test.mjs`.
- [X] T003 [P] [US2] Create `tooling/speckit/test/story-test-fixtures.test.mjs` with the setup fixtures (D2): store
  miss names the package; `packageManager: pnpm@<other>` and, separately, only `devEngines.packageManager` naming
  `pnpm@<other>` give exit 2 with no download into pnpm's tools cache (proxy variables pointing nowhere); a root
  `postinstall` that writes a file leaves no file; `pnpm store path` in a flow worktree equals the main checkout's;
  an ancestor `node_modules` gives exit 2. Adds: `tooling/speckit/test/story-test-fixtures.test.mjs`.
- [X] T004 [P] [US2] In `tooling/speckit/test/story-test-fixtures.test.mjs`, add the child fixtures (D6, FR-007): an
  ESM child and a CommonJS child, each missing a package with stderr discarded, give 2; a caught optional import of
  a missing package gives 2; two files in parallel, one with a missing child package, give 2 for that file and 0 for
  the other; a SKIPPED file gives 2. Modifies: `tooling/speckit/test/story-test-fixtures.test.mjs`.
- [X] T005 [P] [US2] Create `tooling/speckit/test/story-test-exit.test.mjs` with the pure runner guards (D1, D6):
  `STORY_TEST_NODE_FILES` with any flow variable is exit 2; `STORY_TEST_ONLY` dropping a required suite is exit 2;
  honoured overrides are logged; a caller `NODE_OPTIONS` preload does not reach the suites; `test_command` with
  `STORY_TOOLING` unset starts the worktree's runner; the spawn guard (a `node`/`process.execPath` spawn whose `env`
  drops `NODE_OPTIONS` and is not from `story-env.mjs` fails; `gate-proof.test.mjs`'s `sh` spawn is allowed).
  Adds: `tooling/speckit/test/story-test-exit.test.mjs`.
- [X] T006 [P] [US2] In `tooling/speckit/test/tdd-check.test.mjs`, add (D1, FR-017): a dirty runner (modified,
  staged or untracked file under `tooling/speckit` or `.specify/extensions/story`) gives `status: unavailable` from
  `tdd-check.sh` and from `red.sh`, which records nothing; `tooling_tree` is recorded in `tdd-check.json`, in
  `red.sh`'s JSON and as `tooling=<tree>` on new `red-commits` lines, and old two-field lines stay valid; the
  caller's `STORY_TEST_ONLY=node` and `STORY_TEST_NODE_FILES` do not narrow `tdd-check`; nested runs with
  `STORY_TEST_REQUIRED`, `STORY_TEST_UNCOVERED` and `STORY_TOOLING` set in the parent still pass. Uses a stub
  `test_command`. Modifies: `tooling/speckit/test/tdd-check.test.mjs`.
- [X] T007 [P] [US2] In `scripts/contract/check.test.mjs`, add (D8, FR-012, US2-5, US2-6): with the username
  `root` (or stubbed to it), fixture text containing "root" is not flagged; with a non-shared name present in the
  text, it is flagged. Modifies: `scripts/contract/check.test.mjs`.
- [X] T008 [P] [US2] Create `tooling/speckit/test/story-test-lists.test.mjs` (D13): every file under
  `tooling/speckit/test/*.test.mjs` is in exactly one of `test:scripts` and `test:story-flow` in `package.json`.
  Adds: `tooling/speckit/test/story-test-lists.test.mjs`.
- [X] T009 [US2] Commit T001-T008 alone and run `.specify/extensions/story/scripts/red.sh 1 phase`; it must record
  the commit with exit 1. Exit 1 alone is not enough here (analysis U1: today's runner already fails on the
  contract `root` false positive and may hit #62): read `reviews/phase-1/red-phase.log` and confirm that each new
  test file (T001-T008) reports its own failing assertions for the missing behaviour; note the files and failing
  test names in `reviews/phase-1/measurements.md`. If a new test errors for a reason other than the missing
  behaviour, fix the test first. Adds: `specs/014-story-test-ts-suites/reviews/phase-1/measurements.md`.

### Implementation (green)

- [X] T010 [US2] Create `tooling/speckit/bin/story-setup.sh` (D2): packageManager and `devEngines.packageManager`
  check against `STORY_PNPM_VERSION`; `pnpm install --frozen-lockfile --offline --ignore-scripts
  --reporter=append-only` with the main checkout's pnpm and version switching off (verify the key against pnpm 11.18
  and record the result in `reviews/phase-1/measurements.md` under "R-02"); manifest restore hook for D3 (no-op
  until phase 3); `cargo fetch --locked --quiet` when `Cargo.toml` exists; any failure is exit 2. Adds:
  `tooling/speckit/bin/story-setup.sh`. Modifies: `specs/014-story-test-ts-suites/reviews/phase-1/measurements.md`.
- [X] T011 [US2] Create `tooling/speckit/bin/story-missing-hook.mjs` (D6): `module.registerHooks` resolve hook that
  appends bare-specifier `ERR_MODULE_NOT_FOUND`/`MODULE_NOT_FOUND` package names to `STORY_MISSING_LOG` and rethrows.
  (The `STORY_MODULE_LOG` records for relative specifiers come in phase 5.) Adds:
  `tooling/speckit/bin/story-missing-hook.mjs`.
- [X] T012 [US2] In `tooling/speckit/bin/story-test.sh` (D6, D7, D1): split `node` (every tracked `*.test.mjs`
  outside `scripts/contract/`) and `contract` (`scripts/contract/*.test.mjs`); run files in parallel up to `nproc`
  with per-file output, `STORY_MISSING_LOG`, `NODE_OPTIONS=--import=<hook>` and `STORY_TEST_FILE`; print outputs in
  file order; classify a non-empty missing log, "Cannot find package"/"Cannot find module '<bare>'", or a SKIPPED
  probe result as 2; reject `STORY_TEST_NODE_FILES` with flow variables; `STORY_TEST_ONLY` restricts but cannot drop a
  required suite; log honoured overrides; hand-run default is every suite present (cargo, node, contract). Suite ids
  as data-model.md "Suite"; run states as data-model.md "States of one suite run" (analysis C6). Modifies:
  `tooling/speckit/bin/story-test.sh`.
- [X] T013 [US2] In `tooling/speckit/extensions/story/scripts/common.sh` (D1, D2): `story_run_tests_at` exports
  `STORY_TOOLING` and `STORY_PNPM_VERSION`, runs setup and tests under a clean environment (D1 list), creates the
  worktree on the main checkout's filesystem (same-device `mktemp -d`, otherwise a hidden sibling
  `.story-wt.XXXXXX`), refuses a location with a `node_modules` ancestor (exit 2); add `story_tooling_clean` and
  `story_tooling_tree`. The exported variables as data-model.md "Runner environment" (analysis C6). Modifies: `tooling/speckit/extensions/story/scripts/common.sh`.
- [X] T014 [US2] In `tooling/speckit/extensions/story/scripts/red.sh` and `tdd-check.sh` (D1, FR-017): run the
  clean-tooling check first (`status: unavailable` with the paths); record `tooling_tree` in their JSON and
  `tooling=<tree>` on `red-commits` lines (format as data-model.md "Run evidence"); `tdd-check.sh` reads `label sha
  rest`. Modifies:
  `tooling/speckit/extensions/story/scripts/red.sh`, `tooling/speckit/extensions/story/scripts/tdd-check.sh`.
- [X] T015 [US2] In `tooling/speckit/extensions/story/story-config.yml`: `setup_command: bash
  "${STORY_TOOLING:-tooling/speckit/bin}/story-setup.sh"`, `test_command: bash
  "${STORY_TOOLING:-tooling/speckit/bin}/story-test.sh"`; update the comments for setup and the runner source
  (the full prose pass is T037). Modifies: `tooling/speckit/extensions/story/story-config.yml`.
- [X] T016 [US2] In `scripts/contract/check.mjs` (D8): `currentUsername()` goes through `forbiddenNames(name)` from
  `scripts/hygiene/rules.mjs`; the username can be injected through a parameter of the check entry point (not an
  environment variable). Modifies: `scripts/contract/check.mjs`.
- [X] T017 [US2] In `package.json` (D13): add the pure new test files to `test:scripts` and create
  `test:story-flow` with `story-test-worktree.test.mjs` and `story-test-fixtures.test.mjs`; `ci.yml` is not changed
  (FR-015). Modifies: `package.json`.
- [X] T018 [US2] Sync: `tooling/speckit/install.sh` (or byte-identical copy) into `.specify/extensions/story/`, bump
  the story extension version per existing practice; `node tooling/speckit/bin/sync-check.mjs` exits 0. Modifies:
  `.specify/extensions/story/**`, `tooling/speckit/extensions/story/extension.yml` and the registry files
  sync-check names.
- [X] T019 [US2] Measure in a fresh flow worktree as `root` (quickstart): setup (install, cargo fetch), `node`,
  `contract` and `cargo` suites; record the times and environment in `reviews/phase-1/measurements.md` (SC-003).
  Modifies: `specs/014-story-test-ts-suites/reviews/phase-1/measurements.md`.

**Checkpoint**: `pnpm test:scripts`, `pnpm test:story-flow`, `scripts/contract/*.test.mjs` as `root`, and sync-check
pass. #63 is fixed for every lane.

---

## Phase 2: mission-shell suite

**Goal**: a TypeScript/Svelte phase in `packages/mission-shell` gets real red and green evidence (US1): svelte-check
plus vitest `logic`, mapped from machine output; `unit` dormant (#69).

**Independent test**: in a fixture repository with the mission-shell layout, a failing `logic` expectation and,
separately, a type test are recorded by `red.sh` with exit 1, and the matching phase passes `tdd-check` (SC-001).

**Test-first**: yes. Red commit (tests only): T020-T022 (the `test_pathspec` entry for `packages/mission-shell/test/**`
is part of the red commit's preceding scaffold step, T019a, so the helper fixture of US1-8 counts as a test file in
this phase). Red evidence: the fixture and recorded-output tests fail because the runner has no `mission-shell`
suite.

### Scaffold (before the red commit)

- [X] T019a [US1] Scaffold commit (before the red commit), recorded with `.specify/extensions/story/scripts/scaffold.sh
  2`: add `:(glob)packages/mission-shell/test/**` to `test_pathspec` in
  `tooling/speckit/extensions/story/story-config.yml` (operator fork decision PLAN-CORRECTNESS-1-007 a), sync, and
  `sync-check.mjs` exits 0. Modifies: `tooling/speckit/extensions/story/story-config.yml`, `.specify/extensions/story/**`.

**Covers**: US1 (scenarios 1-8), FR-002, FR-003, FR-004, SC-001, SC-004, SC-005 (mission-shell rows); plan D5, D4
(`svelte_only` log line).

### Tests (red commit)

- [X] T020 [P] [US1] In `tooling/speckit/test/story-test-exit.test.mjs`, add recorded-output tests of the mapping
  (contracts/exit-mapping.md): svelte-check machine-verbose lines (0 diagnostics; test-located 2322 and 2305/2724 →
  1; helper-located diagnostic under `test/**` → 1; any unresolved-set code 2307/2792/7016/2688/6053/2306 → 2;
  diagnostic in `src/` → 2; no `COMPLETED` → 2; tool exit ∉ {0,1} → 2); vitest JSON (pass; failed expectation → 1;
  file `failed` with message and no assertions → 2; `numTotalTests` 0 → 2 with a log line saying no tests ran
  (US1-4); missing report → 2; non-zero exit with `numFailedTests` 0 and no file-level error → 2); worst-of-two; the
  `svelte_only` log line text; the flag guard (the runner's svelte-check flags equal the package `typecheck`
  script's apart from `--output`); the result file's mission-shell entries follow data-model.md and hold only
  worktree-relative paths, with an absolute path outside the worktree recorded as `null` (analysis C3). Modifies:
  `tooling/speckit/test/story-test-exit.test.mjs`.
- [X] T021 [P] [US1] In `tooling/speckit/test/story-test-fixtures.test.mjs`, add real-tool fixtures with the
  mission-shell layout: failing `logic` expectation → 1; type test → 1; source type error → 2; source syntax error
  → 2 (US1-3); relative import that
  does not resolve → 2 in both tools with the module named; package import missing → 2; `unit`-project test file with
  a runtime-only failure → 0 with the log line asserted (SC-005); helper change with a non-unresolved diagnostic → 1
  and tests-only (US1-8); green → 0. The scratch fixture repository uses a copy of the repository's
  `tooling/speckit/extensions/story/story-config.yml` as changed by T019a, so its `test_pathspec` holds
  `:(glob)packages/mission-shell/test/**` and the US1-8 helper counts as a test file. Modifies: `tooling/speckit/test/story-test-fixtures.test.mjs`.
- [X] T022 [P] [US1] In `tooling/speckit/test/story-test-fixtures.test.mjs` (real tools, `test:story-flow`; not the
  stubbed `tdd-check.test.mjs`, analysis C2), add the SC-001 flow fixtures, two separate phases: (a) `red.sh` records
  a mission-shell `logic` red commit with exit 1 and `tdd-check` reports `pass` after the green commit; (b) the same
  for a type test (a missing export, TS2305) whose only red evidence is svelte-check. Modifies:
  `tooling/speckit/test/story-test-fixtures.test.mjs`.
- [X] T023 [US1] Commit T020-T022 alone and run `red.sh 2 phase`; it must record exit 1.

### Implementation (green)

- [X] T024 [US1] In `tooling/speckit/bin/story-test.sh` (D5): `mission-shell` suite in `packages/mission-shell`
  (absent directory → 2): svelte-check with the package's flags and `--output machine-verbose`, vitest `run --project
  logic --reporter=json --outputFile=<tmp>`, each mapped per contracts/exit-mapping.md; per-tool exits and per-file
  entries in the result file (`STORY_TEST_RESULT`) under `mission-shell.tools.svelte_check` and `.logic`, as
  data-model.md defines them, with worktree-relative paths and `null` outside the worktree; log the `svelte_only`
  line for each `STORY_TEST_SVELTE_ONLY` file; log "no tests ran" for `numTotalTests` 0. Modifies:
  `tooling/speckit/bin/story-test.sh`.
- [X] T025 [US1] Move the mission-shell tests to their lists (pure ones in `test:scripts`, real-tool ones in
  `test:story-flow`); `story-test-lists.test.mjs` passes. Modifies: `package.json` if needed.
- [X] T026 [US1] Measure a focused mission-shell run (setup plus suite) in one fresh flow worktree and a
  mission-shell-only `tdd-check`; record in `reviews/phase-2/measurements.md` (SC-004, under 60 s). Adds:
  `specs/014-story-test-ts-suites/reviews/phase-2/measurements.md`.

**Checkpoint**: mission 009's Phase 1 red evidence (missing exports, type tests) maps to 1.

---

## Phase 3: Selection and flow wiring

**Goal**: only the suites a phase owns decide its evidence (US3), the same selection in every worktree of one check,
overrides can only add, uncovered test files and empty selections are 2, base/scaffold overlays use HEAD's
dependencies with the run commit's manifests, docs and #62 behaviour stated (US4).

**Independent test**: `node tooling/speckit/bin/story-suites.mjs --from <base> --to HEAD` on fixture ranges prints
the expected selections; `tdd-check` of a mission-shell-only fixture phase runs neither cargo nor node.

**Test-first**: yes. Red commit (tests only): T027-T030. Red evidence: `story-suites.mjs` does not exist; tdd-check
has no selection or setup overlay.

**Covers**: US3 (all scenarios), US4, FR-008, FR-009, FR-010, FR-013, FR-014, FR-015, SC-005 (selection rows),
SC-006; plan D3, D4, D10, D11.

### Tests (red commit)

- [X] T027 [P] [US3] Create `tooling/speckit/test/story-suites.test.mjs` (D4, contracts/story-suites.md): one case per
  shared input (including `tsconfig.base.json`, `contracts/**`, `.nvmrc`); `node`, `contract`, `cargo`,
  `mission-shell` ownership; `gates/plants/**` → `node` and `gates/**/*.selftest.ts` uncovered; other `*.test.ts`
  and `*.spec.ts` uncovered; `svelte_only`; feature dir and `knowledge/speckit-flows/runs/` ignored; empty selection;
  the transitive `workspace:` drift guard from `packages/mission-shell/package.json`. Adds:
  `tooling/speckit/test/story-suites.test.mjs`.
- [X] T028 [P] [US3] In `tooling/speckit/test/story-test-exit.test.mjs`: uncovered list → 2 naming files; empty run
  set → 2; a selected suite whose root is absent or that ran zero files → 2 (FR-001, SC-006); `STORY_TEST_SUITES`
  adds a suite to the required set (the `STORY_TEST_ONLY` case is T005's). Modifies:
  `tooling/speckit/test/story-test-exit.test.mjs`.
- [X] T029 [P] [US3] In `tooling/speckit/test/tdd-check.test.mjs`: one selection shared by every worktree of a check
  (stub runner records `STORY_TEST_REQUIRED` per run); `red.sh` selects from `base..<red sha>` and a red test outside
  `tdd-check`'s selection fails the check (US3-5); setup overlay with HEAD's lockfile/manifests restored to the run
  commit's before the tests (D3), including a deleted workspace `package.json`; #62 behaviour (US4, FR-010, analysis
  C5): a stub cargo suite whose HEAD run fails once with a named test gives `status: fail`, `head_exit` 1, the test
  name in `check-head.log`, and exactly one invocation per worktree (no rerun). Modifies:
  `tooling/speckit/test/tdd-check.test.mjs`.
- [X] T030 [P] [US3] In `tooling/speckit/test/story-test-fixtures.test.mjs`, the D3 fixtures: a phase that adds a
  package in its scaffold commit and a red test that uses it gives exit 1 at the red commit, on base and on the
  scaffold, and passes `tdd-check`; the same with the dependency added after the red commit gives "unusable red
  evidence"; a phase that changes an `exports` entry and a type test of it is red on base. Modifies:
  `tooling/speckit/test/story-test-fixtures.test.mjs`.
- [X] T031 [US3] Commit T027-T030 alone and run `red.sh 3 phase`; it must record exit 1.

### Implementation (green)

- [X] T032 [US3] Create `tooling/speckit/bin/story-suites.mjs` (D4): exported pure `select(paths, {testPathspec})`
  as contracts/story-suites.md and data-model.md "Selection" define it, and the CLI, which drops the `--feature` directory's paths before calling
  `select` (analysis I3). Adds: `tooling/speckit/bin/story-suites.mjs`.
- [X] T033 [US3] In `common.sh`: `story_select <from> <to>`; `story_run_tests_at` passes `STORY_TEST_REQUIRED`,
  `STORY_TEST_UNCOVERED`, `STORY_TEST_SVELTE_ONLY`, `STORY_TEST_SETUP_OVERLAY`, `STORY_TEST_OVERLAY` in the clean
  environment (names and meaning as data-model.md "Runner environment" and "Selection", analysis C6); setup
  overlay checkout (including deletions) before setup. Modifies:
  `tooling/speckit/extensions/story/scripts/common.sh`.
- [X] T034 [US3] In `tdd-check.sh` and `red.sh`: compute the selection once (`base..head`) for every worktree of the
  check, and `base.sha..<red sha>` in `red.sh`; pass the manifest list as setup overlay to the base and scaffold runs.
  Modifies: `tooling/speckit/extensions/story/scripts/tdd-check.sh`, `red.sh`.
- [X] T035 [US3] In `story-setup.sh`: restore the run commit's manifests and lockfile after the install (D3).
  Modifies: `tooling/speckit/bin/story-setup.sh`.
- [X] T036 [US3] In `story-test.sh`: run set `REQUIRED ∪ STORY_TEST_SUITES`; uncovered → 2; empty → 2; absent root or
  zero files → 2; hand-run default as D4; states as data-model.md "States of one suite run". Modifies: `tooling/speckit/bin/story-test.sh`.
- [X] T037 [US4] Docs (D10, FR-010, FR-014): rewrite `story-config.yml` comments (the `test_pathspec` entry came in
  T019a); rewrite the `story-test.sh` header suite block (drop
  "#8 unblocks" and "default node,cargo"); `tdd-check.sh` header (selection scope, clean tooling, `tooling_tree`, a new dependency committed before the red commit);
  `docs/development-workflow.md` (replace "Tests that need npm packages are skipped"; cargo only when selected; #62
  shows as `fail`, the phase accept gate is the only interim acceptance, no retry; dependency before the red commit;
  CI is the regression gate); `docs/ci.md` names `test:story-flow`. Modifies: those files.
- [X] T038 [US3] Sync (`install.sh`, extension version) and `sync-check.mjs` exits 0; `story-test-lists.test.mjs`
  passes. Modifies: `.specify/extensions/story/**`, `package.json` if needed.

**Checkpoint**: a mission-shell-only phase is judged by the mission-shell suite alone; the #62 behaviour is
documented.

---

## Phase 4: Rust compile-red on base

**Goal**: FR-016 with operator scope amendments 1, 4 and 5 and fork decision PLAN-FRESH-2-004 b: a Rust phase whose
final tests do not build on base counts as red there only under the narrow conditions (overlaid test files only;
unresolved-item codes E0425/E0412/E0433/E0599/E0432 or the `CARGO_BIN_EXE_<name>` error for a binary the phase adds;
the test target's own binary assertion-red on the scaffold; tests of a crate that is not a workspace member on base).

**Independent test**: `compileRed` unit tests with recorded cargo JSON and scaffold results; the fixture-crate
`tdd-check` runs give `pass` for each accepted case and `fail` with the stated reason for each refused case.

**Test-first**: yes. Red commit (tests only): T039-T041a. Red evidence: `compileRed` and the runner's cargo JSON,
`--no-fail-fast`, `test_targets[]`/`failed_binaries[]` and `orphan_tests[]` do not exist; T041a fails because
`tdd-check.json` has no `final_tests_on_base_counted` or `final_tests_on_base_reason` (today's `tdd-check.sh` reports
`fail` on the base exit 2).

**Covers**: US5 (all scenarios), FR-016, SC-005 (cargo rows), SC-006 (FR-016 exception); plan D12, R-09.

### Tests (red commit)

- [X] T039 [P] [US5] In `tooling/speckit/test/story-suites.test.mjs`, pure `compileRed(base, scaffold, overlaid,
  added)` cases per D12 and contracts/story-suites.md: accepted (unresolved-item codes in overlaid tests, own binary
  failing on the scaffold); refused (syntax error, type mismatch E0308, error in `src/`, other code, no scaffold,
  scaffold binary green next to a red Node test, only a non-overlaid binary failing on the scaffold, doc-test
  failure only); `CARGO_BIN_EXE_<name>` for an added binary accepted, for a binary present on base refused, for a
  binary missing at HEAD refused, other codeless errors refused; orphan tests of an added crate accepted when its
  binary fails on the scaffold, refused when it passes or there is no scaffold. Modifies:
  `tooling/speckit/test/story-suites.test.mjs`.
- [X] T040 [P] [US5] In `tooling/speckit/test/story-test-exit.test.mjs`: from recorded cargo output, `Running <src>
  (<exe>)` attribution to `failed_binaries[]`, build errors with `targets[]`, and an orphan overlaid test gives 2 with
  the file named, never 0; every path the runner writes to the result file's cargo entries is worktree-relative, and
  an absolute path outside the worktree in the recorded output is written as `null` (analysis C7). Modifies:
  `tooling/speckit/test/story-test-exit.test.mjs`.
- [X] T041 [P] [US5] In `tooling/speckit/test/story-test-fixtures.test.mjs`, the fixture-crate `tdd-check` runs: the
  accepted case; each refused case (syntax error, type mismatch, error in `src/`, no scaffold); crate added in the
  scaffold (O2); binary the phase adds (amendment 4) and its refused case (an existing binary with
  `required-features` the test build does not enable; if Cargo still defines the variable, record that under "R-09"
  in `reviews/phase-4/measurements.md` and
  rely on the pure test); per-binary refused cases (PLAN-FRESH-2-004 b); crate the phase adds (amendment 5) with its
  refused cases. Modifies: `tooling/speckit/test/story-test-fixtures.test.mjs`. Adds (only when it records the
  `required-features` result): `specs/014-story-test-ts-suites/reviews/phase-4/measurements.md`.
- [X] T041a [P] [US5] In `tooling/speckit/test/tdd-check.test.mjs` with the stub runner (D13, analysis C8 and CA1):
  `tdd-check.sh`'s D12 wiring in the hygiene-gate suite: a stub base result file with an accepted compile-red and a
  red scaffold gives `pass` with `final_tests_on_base_*` set as data-model.md defines; a refused case gives `fail`
  with its reason. The stub supplies the `cargo metadata` data T045 reads (bin targets and workspace members at base
  and HEAD) as recorded JSON files the test writes, served by a stub `cargo` on `PATH` (or named by a stub
  environment variable the stub runner reads); no real cargo runs. No absolute path (the worktree or temp root) appears anywhere in `tdd-check.json`. Modifies:
  `tooling/speckit/test/tdd-check.test.mjs`.
- [X] T042 [US5] Commit T039-T041a alone and run `red.sh 4 phase`; it must record exit 1.

### Implementation (green)

- [X] T043 [US5] In `story-test.sh`: cargo with `--message-format=json` and `--no-fail-fast`; record build errors
  (code, file, `targets[]`, and the `bin_exe` entry for the codeless `CARGO_BIN_EXE_<name>` error),
  `test_targets[]`, `failed_binaries[]`, `orphan_tests[]` (members from `cargo metadata --no-deps --offline`) in the
  result file, as data-model.md defines them, worktree-relative paths only; orphan overlaid tests → 2 with the file
  named. Modifies: `tooling/speckit/bin/story-test.sh`.
- [X] T044 [US5] In `story-suites.mjs`: `compileRed` and the shared `countBase(base, scaffold, verdicts)` (O5: each
  unusable suite accepted by its own rule, every reason recorded). Modifies: `tooling/speckit/bin/story-suites.mjs`.
- [X] T045 [US5] In `tdd-check.sh`: pass `STORY_TEST_RESULT` per run; added binaries and packages from `cargo
  metadata` in the base and HEAD worktrees; apply `countBase` to the final-tests-on-base exit; record the counted
  exit and reasons in `tdd-check.json` as the `final_tests_on_base_*` fields data-model.md defines, with
  worktree-relative paths only (tested by T041a). Modifies: `tooling/speckit/extensions/story/scripts/tdd-check.sh`,
  `common.sh` if needed.
- [X] T046 [US5] Record the phase-4 checks under "R-09" in `reviews/phase-4/measurements.md` (attribution against
  cargo's "targets failed" summary; the `required-features` result); docs per D10 for D12's rule in
  `docs/development-workflow.md` and the `tdd-check.sh` header (FR-014, analysis U3); sync and `sync-check.mjs`.
  Adds (when T041 did not): `specs/014-story-test-ts-suites/reviews/phase-4/measurements.md`; otherwise Modifies it.
  Modifies: `docs/development-workflow.md`,
  `tooling/speckit/extensions/story/scripts/tdd-check.sh`, `.specify/extensions/story/**`.

**Checkpoint**: missions 005 and 006 can pass `tdd-check` with compile-red final tests.

---

## Phase 5: Missing relative module on base (Node, vitest `logic`, svelte-check)

**Goal**: FR-018 with operator scope amendments 2 (ii) and 3 and answer O3: a missing relative module the phase adds
counts as red on base only for an overlaid test file, a relative specifier missing at base and present at HEAD (with
TypeScript candidates), and the same file red on the scaffold; vitest unhandled errors always refuse.

**Independent test**: `moduleRed` unit tests with recorded result files; the Node, vitest `logic` and svelte-check
fixture `tdd-check` runs for the accepted and refused cases.

**Test-first**: yes. Red commit (tests only): T047-T049a. Red evidence: `moduleRed`, `STORY_MODULE_LOG` records and
the `unhandled` source do not exist; T049a fails because `tdd-check.json` has no `final_tests_on_base_counted` or
`final_tests_on_base_reason` for a relative-module miss (phase 4's `countBase` has no D14 rule, so the base exit 2
gives `fail`).

**Covers**: US6 (all scenarios), FR-018, SC-005 (FR-018 rows), SC-006 (FR-018 exception); plan D14, D6
(`STORY_MODULE_LOG`), R-12.

### Tests (red commit)

- [X] T047 [P] [US6] In `tooling/speckit/test/story-suites.test.mjs`, pure `moduleRed` cases (D14): Node accepted;
  refused bare package, error from a source file, module missing at HEAD too, no scaffold, error in a child process
  (`own_process` false); vitest `logic` accepted with an extensionless specifier and with `.js`→`.ts`; refused
  bare package, error from source, missing at HEAD, no scaffold, non-empty `logic.unhandled[]`; svelte-check TS2307
  accepted under the same conditions, including a `logic` file red only at runtime on the scaffold; refused cases;
  `countBase` with cargo and Node both accepted (1, both reasons) and an accepted suite next to an unaccepted
  unusable one (2). Modifies: `tooling/speckit/test/story-suites.test.mjs`.
- [X] T048 [P] [US6] In `tooling/speckit/test/story-test-fixtures.test.mjs`: the Node, vitest `logic` and svelte-check
  fixture `tdd-check` runs for the accepted and refused cases; an accepted vitest import error next to an unhandled
  rejection stays 2; the combined O5 fixture (an accepted cargo compile-red and an accepted Node import error on the
  same base run count as 1 with both reasons, analysis U4). Modifies:
  `tooling/speckit/test/story-test-fixtures.test.mjs`.
- [X] T049 [P] [US6] In `tooling/speckit/test/story-test-exit.test.mjs`: hook writes one `STORY_MODULE_LOG` JSON line
  (specifier, importer, resolved path, `own_process`) per relative miss and changes no exit; from recorded output,
  the runner writes the per-file `node` and `contract` entries (`exit`, `signals[]`, `module_errors[]` with
  `own_process`, and a module-not-found line without a matching hook record flagged), and svelte-check TS2307
  `module_errors` with `candidates[]`, all as data-model.md defines them with worktree-relative paths (analysis C1).
  Modifies: `tooling/speckit/test/story-test-exit.test.mjs`.
- [X] T049a [P] [US6] In `tooling/speckit/test/tdd-check.test.mjs` with the stub runner (D13, analysis C8):
  `tdd-check.sh`'s D14 wiring in the hygiene-gate suite: a stub base result file with an accepted relative-module
  miss (Node and vitest `logic`) and a red scaffold gives `pass` with the reason recorded; a non-empty
  `logic.unhandled[]` gives `fail`. The stub runner serves the recorded base and scaffold result files; the
  file-existence data T053 passes comes from the fixture's own commits, which the test writes (the scaffold commit
  adds the module, so it is present at the scaffold and HEAD and absent at base); no worktree lookup decides the
  case. No absolute path reaches `tdd-check.json`. Modifies:
  `tooling/speckit/test/tdd-check.test.mjs`.
- [X] T050 [US6] Commit T047-T049a alone and run `red.sh 5 phase`; it must record exit 1.

### Implementation (green)

- [X] T051 [US6] In `story-missing-hook.mjs`: `STORY_MODULE_LOG` records; determine `node --test`'s per-file process
  entry on Node 22.23 for `own_process` and record it under "R-12" in `reviews/phase-5/measurements.md`. Modifies:
  `tooling/speckit/bin/story-missing-hook.mjs`. Adds: `specs/014-story-test-ts-suites/reviews/phase-5/measurements.md`.
- [X] T052 [US6] In `story-test.sh`, the result-file entries FR-018 reads (analysis C1), as data-model.md defines
  them: per-file `node` and `contract` entries (`exit`, `signals[]`, `module_errors[]` from `STORY_MODULE_LOG` with
  `own_process`; a module-not-found line in the output without a matching hook record is flagged); svelte-check
  TS2307 `module_errors` with `candidates[]`; vitest `logic` `unhandled[]` from the chosen source (reporter hook
  `tooling/speckit/bin/story-vitest-reporter.mjs` or the "Unhandled Errors" section) and per-file module errors.
  Record the choice and vitest 4's exact import-error wording under "R-12" in `reviews/phase-5/measurements.md`.
  Modifies: `tooling/speckit/bin/story-test.sh`, `specs/014-story-test-ts-suites/reviews/phase-5/measurements.md`;
  Adds (if chosen): `tooling/speckit/bin/story-vitest-reporter.mjs`.
- [X] T053 [US6] In `story-suites.mjs`: `moduleRed` with the TypeScript candidate list; wire it into `countBase`.
  In `tdd-check.sh`: pass the existence data for base, HEAD and scaffold. Modifies:
  `tooling/speckit/bin/story-suites.mjs`, `tooling/speckit/extensions/story/scripts/tdd-check.sh`.
- [X] T054 [US6] Docs per D10 for D14's rule in `docs/development-workflow.md` and the `tdd-check.sh` header (FR-014,
  analysis U3); sync and `sync-check.mjs`; run quickstart.md end to end and record the final measurements in
  `reviews/phase-5/measurements.md`. Modifies: `docs/development-workflow.md`,
  `tooling/speckit/extensions/story/scripts/tdd-check.sh`, `.specify/extensions/story/**`,
  `specs/014-story-test-ts-suites/reviews/phase-5/measurements.md`.

**Checkpoint**: mission 005 phase 3 and op 003 phase 1 can pass `tdd-check` with a missing relative module on base.

---

## Dependencies & Execution Order

- Phase 1 first (#63; unblocks lanes 003, 011, 012, W1-C). Phase 2 needs phase 1's setup. Phase 3 needs phases 1-2
  (selection names their suites). Phase 4 needs phase 3 (overlay list, result file). Phase 5 needs phase 4
  (`countBase`, counted-exit fields).
- Within a phase: the red commit (tests only) and `red.sh`, then implementation, then sync.
- [P] tasks touch different files or independent sections; tasks on the same file within a phase run in order.

## Notes

- No task changes `ci.yml`, `pnpm test` or the vitest configs (FR-015).
- Expected `tdd-check` cost (analysis U5): every phase changes a shared input (`tooling/speckit/**`), so each phase's
  `tdd-check` selects all four suites in every worktree. From plan.md "Measured": about 3 s setup, 26 s `node`, 108 s
  `contract`, 55 s `cargo` and 13 s `mission-shell` per worktree, so about 200 s per worktree and roughly 13 to 14
  minutes for about four worktrees, and every check that selects cargo can hit #62.
- No retries anywhere (FR-010). A #62 flake in a phase that selects cargo shows as `fail`; the operator's phase
  accept gate is the only interim acceptance.
