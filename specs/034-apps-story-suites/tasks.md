# Tasks: Story test suites for apps/* (desktop, dashboard web) and the desktop cargo legs

**Input**: `specs/034-apps-story-suites/` (spec.md, plan.md D1–D13, research.md R1–R11, data-model.md,
contracts/selection.md, contracts/legs-record.md, contracts/exit-mapping.md, quickstart.md). Designs re-pinned at
tasks time: **016 = `46a422ba`** (`claude/w2-design-hosts-016`), **017 = `9ce6ee97`** (`claude/w2-design-hosts-017`).

**Tests**: required (class governance-security, constitution VIII). Every phase starts with a red commit holding only
test files under `tooling/speckit/test/` (and fixtures there), proven by `red.sh N phase`; green commits follow; then
`tdd-check.sh N`. Pure tests (recorded output, stub tools on `PATH`) join `test:scripts`; tests that need real tools
or the store join `test:story-flow` (014 D13; the guard in `story-test-lists.test.mjs` keeps each file in exactly one
list). **The red commit holds only files under `tooling/speckit/test/`**: `package.json` does not match
`test_pathspec`, so the `test:scripts`/`test:story-flow` list entries for a phase's new test files are made in the
phase's first green commit (the node suite runs a changed `*.test.mjs` directly, so the red run needs no list entry;
analysis X1). Every test that starts the runner, `red.sh`, `tdd-check.sh` or `legs.sh` builds its environment with
`tooling/speckit/test/lib/story-env.mjs`.

**Bootstrapping**: the runner comes from the main checkout's committed HEAD (014 D1). Each phase's red commit is
judged by the previous phase's tooling. Every phase changes `tooling/speckit/` (a shared input), so its own runs
select every id in `SUITES` as that HEAD has it (plan Phasing). **No phase has a `**Legs**:` line**: this mission's
phases change tooling only.

**Evidence files**: implementation never edits spec.md, plan.md, research.md, data-model.md, contracts/ or
quickstart.md. Measurements and probes go to `specs/034-apps-story-suites/reviews/phase-N/notes.md` with the
environment named (the Linux cloud session, date), captured output passed through the flow's redactor
(`tooling/speckit/bin/redact-sandbox-paths.sh`), paths worktree-relative or `<tmp>` (constitution VII).

**Result file**: every task that writes or reads it follows data-model.md "Run result file" and "Problem entry";
paths are worktree-relative, a path outside the worktree is `null` (FR-017).

**Sync**: after any change under `tooling/speckit/extensions/`, run `tooling/speckit/install.sh` (or copy
byte-identically) and `node tooling/speckit/bin/sync-check.mjs`; every phase ends with sync-check green (FR-015).

**CI budget** (plan D12, PLAN-CI-PERF-1-003): the mission's additions to `pnpm test:scripts` stay within 20 s on a
4-core runner in total; each phase records the before/after time of `test:scripts` in its notes; a case that would
exceed the budget goes to `test:story-flow`.

**Re-pin record (plan D3, R3)**, taken from the pins above for phase 3 and 4:

This record stands where plan D3 says "recorded in R3": implementation never edits research.md (Evidence files), so
the texts live here and T020/T029 encode them in the runner.

- **desktop.** At the pin, 016 describes the wrapper `apps/desktop/scripts/typecheck.mjs` (016 T044, contracts/ci.md:
  `tsc --noEmit` over `src`, `test`, `e2e`, without `src/main.ts` for `typecheck`, with it for `typecheck:full`) but
  writes no `package.json` script strings and no full-variant tsconfig name; 016 writes `apps/desktop/package.json`
  only in its phase 3, after this mission lands. This mission therefore fixes the pairs of plan D3's table, and the
  016 lane adopts them as a precondition of its T044 and T031 (R11):

  | Variant | Expected package script (exact text) | Argv the runner runs (in `apps/desktop`) |
  |---|---|---|
  | `typecheck` | `node scripts/typecheck.mjs` | `tsc --noEmit -p tsconfig.json --pretty false` |
  | `typecheck:full` | `node scripts/typecheck.mjs --full` | `tsc --noEmit -p tsconfig.full.json --pretty false` |

  The precondition sent to 016: `apps/desktop/tsconfig.json` covers `src`, `test`, `e2e` without `src/main.ts`;
  `apps/desktop/tsconfig.full.json` extends it and adds `src/main.ts`; the wrapper runs exactly the argv above for the
  variant (`--full` selects the second) and filters nothing but the `@spec-kitty/*` suppression of plan D3. If 016
  lands other texts, the desktop suite exits 2 with `could not start: typecheck script differs from the runner's
  fixed command` until one side changes. The orchestrator sends this precondition to the 016 lane at the tasks gate (016's T031 at `46a422ba` does not yet name it); T049 records it in the mapping.
- **dashboard-web.** 017 T002: `typecheck` = `svelte-check --tsconfig ./tsconfig.json --fail-on-warnings --output
  human-verbose`; the runner runs `svelte-check --tsconfig ./tsconfig.json --fail-on-warnings --output
  machine-verbose` (the same apart from the output flag, D3).

**Terms**: "tool" is one tool of a suite (`typecheck`, `unit`, `integration`); "leg" is only an opt-in cargo run
(`studio-desktop`, `e2e-faults`). Where the plan says "integration leg" for the dashboard, these tasks say
"integration tool" (analysis I4).

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: One TypeScript mapping and `problems[]` (US5, #152)

**Goal**: mission-shell's mapping lives in `story-ts-map.mjs`; every vitest tool records tool-level causes as
`problems[]` strings; mission-shell's exits and svelte-check's strings do not change.

**Independent test**: `node --test tooling/speckit/test/story-ts-map.test.mjs tooling/speckit/test/story-test-exit.test.mjs` passes;
the mission-shell result entries for every existing fixture are byte-equal before and after, apart from new
`problems` keys on vitest tools.

**Test-first**: red commit T002–T004. Red evidence: `story-ts-map.mjs` does not exist; `logic` records no `problems`.

**Covers**: US5 1–4, FR-013, SC-003 (mission-shell part); plan D3 (mission-shell only).

### Precondition

- [ ] T001 Before `base.sh 1`: the merge of `origin/main` with mission 032 (PR #208, 748b21d3) is done: merge commit
  5d16b0ce (parents df527f9e and 191b6a26), covered by the `main-merge` accept row of `approvals.md` (HEAD 5d16b0ce,
  note G3). Do not merge again; any further merge of `main` into this branch goes through its own gate row before it
  is made. Check on the branch HEAD that `git merge-base --is-ancestor 191b6a26 HEAD` exits 0, that
  `tooling/speckit/bin/story-suites.mjs` `SUITES` lists `mission-ui` and `BROWSER_SUITES` exists, and that the
  runner's `KNOWN` list (`tooling/speckit/bin/story-test.sh`) lists `mission-ui`. Record in
  `specs/034-apps-story-suites/reviews/phase-1/notes.md` 032's selection keys and its skip variable
  `STORY_TEST_BROWSER_SKIPPED` (newline-separated `<package><TAB><reason>` lines, package `mission-ui` or
  `mission-shell`, reason `source-only` or `shared input only`; for a required `mission-ui` it names, no tool runs
  and the suite is 2: `story-test.sh` L155, L270-286 at 5d16b0ce), for the record only. Plan D2's one-mechanism
  condition is not met on `main`: that variable differs from 034's `STORY_TEST_SHARED_ONLY` in unit (package and
  reason lines versus suite names), in condition (always versus only when the package manifest is absent) and in
  outcome (no tool and 2 versus a neutral `{"not_run":"package absent"}` record). So `STORY_TEST_SHARED_ONLY` stays as
  data-model.md "Runner environment" defines it, and `STORY_TEST_BROWSER_SKIPPED` keeps its regex, line format and
  meaning unchanged (T010, T012, T021 and T022 do not touch it). If any check above fails, stop and report to the
  orchestrator.

### Tests (red commit)

- [ ] T002 [P] [US5] Add `tooling/speckit/test/story-ts-map.test.mjs`, which loads `tooling/speckit/bin/story-ts-map.mjs`
  (imported by its path relative to the test file) with a dynamic `import()` inside each test (an absent module is an assertion failure, exit 1, not a module-not-found 2 on
  the red run; the repository's pattern for a module a phase adds): `mapVitest(report, code, unhandled, {pkgDir,
  testRoots, rule: "014"})` and `mapTypecheck("svelte-check", …)` on recorded output copied from the existing
  mission-shell fixtures, asserting the same `{exit, files, outside, unhandled}` and svelte-check entries as today;
  the vitest problem strings `no tests ran`, `no report`, `could not start`, `tool exit <code>`, `report could not be
  parsed` (data-model.md "Problem entry", vitest list) each pinned on a recorded case; no problem for an assertion
  failure or a module error; svelte-check's five strings pinned unchanged.
- [ ] T003 [P] [US5] In `tooling/speckit/test/story-test-exit.test.mjs`, add mission-shell cases: vitest `logic` with
  zero tests → suite 2 and `tools.logic.problems` `["no tests ran"]`; no report → `["no report"]`; tool exit 3 with no
  failed test → 2 and `["tool exit 3"]` (rule `014`, exit unchanged). Use the existing stub-vitest fixtures.
- [ ] T004 [US5] Commit T002–T003 alone (only `tooling/speckit/test/` files;
  `test(034): phase 1 red — TypeScript mapping and problems`), then `red.sh 1 phase` must report `"red":true` and
  `"tests_only":true`.

### Implementation

- [ ] T005 [US5] Add `story-ts-map.test.mjs` to `test:scripts` in `package.json` (the guard in
  `story-test-lists.test.mjs` keeps it in one list). Create `tooling/speckit/bin/story-ts-map.mjs` with `mapVitest`, `mapTypecheck` (svelte-check only in
  this phase), the `rel()` worktree-relative path helper and the problem vocabularies (plan D3); move `MS_MAP`'s logic
  there unchanged apart from the vitest `problems` entries.
- [ ] T006 [US5] In `tooling/speckit/bin/story-test.sh`, replace the `MS_MAP` heredoc with a call to
  `story-ts-map.mjs` (a small `node --input-type=module -e` wrapper or a CLI entry); keep the log lines; update the
  header's result-file paragraph for `problems` on vitest tools.
- [ ] T007 [US5] Document the vitest `problems` entries in `specs/014-story-test-ts-suites/data-model.md` "Run result
  file" with a dated amendment note citing 034 FR-013; sync copies; `sync-check.mjs` green; record `test:scripts`
  timing in `reviews/phase-1/notes.md`.

---

## Phase 2: Selection groundwork

**Goal**: `story-suites.mjs` gains the leg and package lists, `shared_only`, `leg_inputs`, `legOnly`,
`workspaceMember` and the `e2e-faults` input rule. No id joins `SUITES`.

**Independent test**: `node --test tooling/speckit/test/story-suites.test.mjs` passes; on `main` the selection
output of any range equals today's plus `"shared_only":[]` and empty `leg_inputs`.

**Test-first**: red commit T008–T011.

**Covers**: FR-008 (fact), FR-019 (selection side), FR-020 (recognition), SC-002; plan D2, D5 (`legOnly`), D7
(`leg_inputs`), D8; contracts/selection.md.

### Tests (red commit)

- [ ] T008 [P] [US4] In `tooling/speckit/test/story-suites.test.mjs`, pin `legOnly(readFile)` on fixtures: neither
  condition (false), `tauri` under `[dependencies]` (true), `tauri.workspace = true` (true), `tauri` under
  `[target.'cfg(windows)'.dependencies]` (true), `tauri` only in `[dev-dependencies]` or `[build-dependencies]`
  (false), `apps/desktop/package.json` present (true), both (true) (FR-008).
- [ ] T009 [P] [US4] Pin `leg_inputs` (contracts/selection.md): changed `apps/desktop/src-tauri/src/x.rs`,
  `apps/desktop/ipc-fixtures/a.json` → `studio-desktop`; `e2eFaultsInputs` per plan D8's four rules on fixture crates:
  a file whose content or diff mentions `e2e-faults` (`#![cfg(feature = "e2e-faults")]`, `cfg_attr`, an item-level
  gate in `src/lib.rs`, `any(feature = "e2e-faults")`), a module declared under such a mention (`#[path]`, inline,
  nested), a `[[test]]` with `required-features`, and `Cargo.toml`/`build.rs` mentioning it; plus a file that never
  mentions it (not an input). `leg_inputs` is the same whatever `legs.json` says.
- [ ] T010 [P] [US1] Pin `shared_only` and `workspaceMember`: with `PACKAGE_SUITES` set to a test value, a shared
  input alone lists the package suite; an owned path removes it; `workspaceMember` against `pnpm-workspace.yaml`
  globs with and without a `!` negation (plan D2). `shared_only` is its own key, separate from 032's browser skip
  selection (T001): a browser-project skip never enters `shared_only`, and the browser keys' output is unchanged.
- [ ] T011 [US4] Pin the invariants: `LEG_SUITES` never in `suites`; `shared_only ⊆ suites ∩ PACKAGE_SUITES`; on the
  repository's own history range `HEAD~1..HEAD` the output keys and today's keys agree. Commit T008–T011 alone;
  `red.sh 2 phase` must report `"red":true` and `"tests_only":true`.

### Implementation

- [ ] T012 [US4] Implement in `tooling/speckit/bin/story-suites.mjs`: `LEG_SUITES = ['studio-desktop',
  'e2e-faults']`, `PACKAGE_SUITES = []`, `legOnly`, `workspaceMember`, `e2eFaultsInputs`, `shared_only` and
  `leg_inputs` in `select()` and the CLI output (data-model.md "Selection output"); the CLI reads blobs of `--to` with
  git for `legOnly` and D8. `shared_only` is computed apart from 032's browser selection and skip keys, which stay
  as they are (T001).
- [ ] T013 [US4] Carry `shared_only` and `leg_inputs` through `story_use_selection` in
  `tooling/speckit/extensions/story/scripts/common.sh` (variables unset until phase 3/5 use them); update the
  contracts note in `specs/014-story-test-ts-suites/contracts/story-suites.md` (dated amendment); sync; timing note.

---

## Phase 3: `desktop` suite (US1)

**Goal**: `apps/desktop` tests and typecheck run under 014's exit contract; shared-input-only runs on trees without
the package are not-run records.

**Independent test**: runner fixtures with a stand-in `apps/desktop` package and stub `tsc`/`vitest` give 0, 1 and
every listed 2; on this branch's own tree the `desktop` suite is a not-run record.

**Test-first**: red commit T014–T018.

**Covers**: US1 1–10, FR-002, FR-006 (desktop), FR-019, SC-001, SC-002, SC-003; plan D1 (desktop rows), D2 runner
side, D3 (`tsc`, fixed command, variant, coverage, suppression), D4 desktop, D9 (`STORY_TEST_SHARED_ONLY`,
`STORY_TEST_DESKTOP_TYPECHECK`), D10 neutral not-run.

### Tests (red commit)

- [ ] T014 [P] [US1] Add `tooling/speckit/test/fixtures/apps-desktop/` (a stand-in package: `package.json` with the
  re-pin record's scripts, `tsconfig.json` without `src/main.ts`, `tsconfig.full.json` extending it and adding
  `src/main.ts`, a recorded wrapper stand-in `scripts/typecheck.mjs` that runs exactly the re-pin record's argv for
  its variant, a variant without `src/main.ts` and one with it, `src/`, `test/` with a passing, a failing and a helper file, `e2e/`), and
  recorded `tsc --pretty false` outputs (clean, test-located TS2322, TS2307 in a test, a diagnostic in `src/`, one in
  `e2e/`, the `@spec-kitty/*` diagnostic in `packages/mission-ui/`, the same specifier in `apps/desktop/src/`,
  another code in `packages/mission-ui/`, unparsable lines) and `tsc --showConfig` outputs (covering, missing a test
  file). The committed fixture meets the repository gates that read every tracked file (ARCH-002): its `package.json`
  declares `"license": "Apache-2.0"`, has no `dependencies` or `devDependencies` (so no range and no vitest version
  differing from the workspace), and no script text holding a changed-files mode (`--changed`, `git diff`,
  `lint-staged`); its `.ts` files pass `pnpm lint` (type errors the cases need live in the recorded `tsc` outputs,
  not in lint-failing source).
- [ ] T015 [P] [US1] Extend `story-ts-map.test.mjs`: `mapTypecheck("tsc", …)` on T014's outputs per
  contracts/exit-mapping.md (desktop rows), the suppression recorded in `suppressed` (data-model.md `T.suppressed`),
  the `tsc` vocabulary strings, and `mapVitest(…, rule: "034")` making any exit other than 0/1 a 2. Pin plan D3's
  pair test: for each pair of the re-pin record (desktop both variants, dashboard-web), the runner's argv equals the
  expected script apart from the machine-output flag; for the desktop wrapper, equals the argv the fixture's wrapper
  stand-in runs for that variant.
- [ ] T016 [P] [US1] In `story-suites.test.mjs`, pin the desktop ownership rows and runner (contracts/selection.md):
  `apps/desktop/test/x.test.ts` → `desktop`; `apps/desktop/e2e/a.test.mjs` → `node` and owned by `desktop`;
  `apps/desktop/x.test.ts` uncovered; `apps/desktop/ipc-fixtures/a.json` selects `desktop` and `cargo`;
  `apps/desktop/src-tauri/**` not `desktop`; `test_pathspec` matches `apps/desktop/test/helpers/transport.ts`.
- [ ] T017 [P] [US1] In `story-test-exit.test.mjs`, runner cases with stub tools on `PATH`: green → 0; failing test →
  1; test-located type error outside the unresolved set → 1; relative import of a missing module → 2; zero tests → 2
  with `no tests ran`; script absent, script differing, script with `--noCheck`/`--listFilesOnly`/`&&` → 2; coverage
  missing a test file → 2; the coverage check and every `desktop` result entry and log line hold worktree-relative
  paths only, with the stub `tsc --showConfig` printing absolute paths (FR-017); `typecheck:full` chosen only by `STORY_TEST_DESKTOP_TYPECHECK` (and, in a hand run, by
  `src/main.ts` existing); package not a workspace member → 2 with `could not
  start: not a pnpm workspace package` in the suite's `problems` (data-model.md "Run result file" suite-level
  `problems`) and `tools` empty; script absent or differing → its string in the suite's `problems` and `tools` empty;
  coverage missing a file → its string in the suite's `problems`, the `typecheck` entry present and vitest still run
  and recorded (plan D3 order); `STORY_TEST_SHARED_ONLY=desktop` with the manifest
  absent → `{"not_run":"package absent"}`, exit from the other suites; `STORY_TEST_SHARED_ONLY` holding two
  suites (newline-separated) with one manifest absent → only that one not run; a test importing a package that is
  not installed → 2 (SC-001); every suite not run → 2; selected by an owned
  path with the manifest absent → 2.
- [ ] T018 [US1] In `tdd-check-counted-exit.test.mjs`, a base result file holding a not-run `desktop` entry and a
  cargo 2 accepted by `compileRed` counts as 1 (`countBase` neutral, plan D10). In `tdd-check.test.mjs`, pin that
  `red.sh` and `tdd-check.sh` compute `STORY_TEST_DESKTOP_TYPECHECK` once from the phase HEAD (red commit for
  `red.sh`; data-model.md "Runner environment" `STORY_TEST_DESKTOP_TYPECHECK`) and pass the same value to the base,
  scaffold and HEAD worktree runs, with a base tree lacking `src/main.ts` and a HEAD tree holding it (FR-008, analysis
  C3) (the `STORY_TEST_LEG_ONLY` half is phase 5's, T032, where T039 computes it); the fixture's `story-config.yml` `test_command` names a stub runner that records the environment it receives (the flow
  runs the runner through `test_command`, as `tdd-check.test.mjs` already does). Commit T014–T018 alone; `red.sh 3 phase` must
  report `"red":true` and `"tests_only":true`.

### Implementation

- [ ] T019 [US1] `story-ts-map.mjs`: the `tsc` parser and vocabulary, `rule` handling, the suppression (plan D3); the
  entry fields data-model.md `T.tool` (`"tsc"`), `T.variant` and `T.suppressed`. Add phase 3's new test files to the
  `package.json` lists.
- [ ] T020 [US1] `story-suites.mjs`: `desktop` joins `SUITES` and `PACKAGE_SUITES`; ownership and `runnerOf` rows;
  `countBase` treats `{"not_run": …}` as neutral. `.specify/extensions/story/story-config.yml` (source under
  `tooling/speckit/extensions/story/`): add `:(glob)apps/desktop/test/**` to `test_pathspec` and its prose. Record in
  `reviews/phase-3/notes.md` the pairs of the re-pin record as encoded in the runner, and the state of 016's
  `apps/desktop/package.json` and tsconfig names at `claude/w2-design-hosts-016`'s latest commit (written or not yet;
  if written and different, stop and report to the orchestrator).
- [ ] T021 [US1] `story-test.sh`: `desktop` in `KNOWN` and the hand-run root list; the suite (plan D3 fixed command,
  the re-pin record's two pairs, `tsc --showConfig -p <the variant's tsconfig>` coverage check, D4 desktop, D2
  not-run from `STORY_TEST_SHARED_ONLY` only, workspace membership); `STORY_TEST_BROWSER_SKIPPED`'s regex, line
  format, allowed packages and reasons, and its exit for a required `mission-ui` stay unchanged (T001); the result
  entry (data-model.md `suites.desktop`, `T.tool`, `T.variant`, and the suite-level `problems` for the script,
  coverage and workspace-membership causes); header paragraphs.
- [ ] T022 [US1] `common.sh`, `red.sh`, `tdd-check.sh` (sources under `tooling/speckit/extensions/story/scripts/`):
  pass `STORY_TEST_SHARED_ONLY` (data-model.md "Runner environment" `STORY_TEST_SHARED_ONLY`, newline-separated suite
  names, a variable of its own next to 032's `STORY_TEST_BROWSER_SKIPPED`, which is passed as today and not
  changed; T001) and
  compute `STORY_TEST_DESKTOP_TYPECHECK` from the phase HEAD (red commit for
  `red.sh`); clear both from the caller (014 D1). Sync; `pnpm hygiene` and `pnpm lint` exit 0 with T014's fixture
  committed (ARCH-002); timing note.

---

## Phase 4: `dashboard-web` suite (US2 runner part, US3)

**Goal**: the dashboard web package's typecheck, unit and integration tools, the e2e log, fixtures selecting both
readers.

**Independent test**: runner fixtures for every run 017 T001 (c2) lists and for (c1), (c3); `tdd-check` counts a
base run with a skipped integration tool.

**Test-first**: red commit T023–T027.

**Covers**: US2 1, US3 1–7, FR-003–FR-007, FR-019 (dashboard), SC-001, SC-002; plan D1 (dashboard rows), D4
dashboard, D10 neutral skipped.

### Tests (red commit)

- [ ] T023 [P] [US3] Add `tooling/speckit/test/fixtures/apps-dashboard-web/` (stand-in package with 017's scripts per
  the re-pin record, inside a fixture workspace whose `pnpm-workspace.yaml` lists it as a member, `vitest.config.ts` collecting `test/unit/**`, `vitest.integration.config.ts`,
  `test/integration/launcher.ts`, `test/e2e/x.spec.ts`) and recorded svelte-check and vitest outputs. As T014
  (ARCH-002): every committed `package.json` of the fixture declares `"license": "Apache-2.0"`, has no dependency
  fields, and no script holding a changed-files mode; its `.ts` files pass `pnpm lint`.
- [ ] T024 [P] [US3] In `story-suites.test.mjs`: `apps/dashboard/web/**` owned by `dashboard-web`;
  `apps/dashboard/fixtures/a.json` selects `dashboard-web` and `cargo` and is never uncovered (FR-007);
  `test_pathspec` matches `apps/dashboard/web/test/integration/launcher.ts` (FR-006); `test/e2e/x.spec.ts` runner
  `dashboard-web`.
- [ ] T025 [P] [US3] In `story-test-exit.test.mjs`, runner cases with stub `svelte-check`, `vitest`, `cargo`: unit
  green/red; typecheck: script absent, differing from the re-pin record's text, or holding `--noCheck`/`&&` → 2,
  the runner running only its fixed svelte-check argv; coverage check (plan D3, svelte-check's `--tsconfig`) missing
  a test file → 2. These two checks run before and after svelte-check and are recorded, as for `desktop`, in the
  suite's `problems` (data-model.md "Run result file" suite-level `problems`), with the strings
  `could not start: no typecheck script`, `could not start: typecheck script differs from the runner's fixed
  command`, `could not start: typecheck does not cover <relative path>` (plan D3's suite-level strings; svelte-check's own
  entry and vocabulary and mission-shell's entries stay unchanged, SC-003); integration: no file with and without the config → skipped, no build, not 2, no problem; file present
  and config absent → 2; build failure → 2 with `tools.integration.build_errors` (data-model.md "Run result file", integration `build_errors`), no vitest run, and the integration entry exactly `exit: 2`, `files: []`, `outside: []`, `unhandled: 0`, `problems: ["could not start: integration binaries did not build"]`; coverage-check failure → 2 with the unit and integration tools still run and recorded; script-check or membership failure → `tools` empty; file collecting zero tests → 2 `no tests ran`; the build
  command is `cargo build --locked --offline --workspace --bins --message-format=json` with the cargo suite's
  `CARGO_TARGET_DIR`; e2e spec logged with the fixed line and never collected, and a type error located in the e2e
  spec → 1 through the typecheck (SC-001); package absent with shared input only
  → not run; with `apps/dashboard/fixtures/a.json` changed and the package absent → 2; the package present but not a
  workspace member (as on main today, plan D2) → 2 with `could not start: not a pnpm workspace package` in the suite's `problems`; every `dashboard-web` result
  entry and log line holds worktree-relative paths only, the stub tools emitting absolute paths (FR-017).
- [ ] T026 [US3] A test that runs each recorded run of 017 T001 (c2) (phase 1 red/base/HEAD, phase 5, phase 6 base,
  red and HEAD, phase 7 red) as a fixture state and asserts the integration tool never adds a 2.
- [ ] T027 [US3] In `tdd-check-counted-exit.test.mjs`: a base result with a `{"skipped": …}` integration tool and a
  unit-tool 2 accepted by its rule counts (neutral skipped). Commit T023–T027 alone; `red.sh 4 phase` must report
  `"red":true` and `"tests_only":true`.

### Implementation

- [ ] T028 [US3] Add phase 4's new test files to the `package.json` lists. `story-suites.mjs`: `dashboard-web` joins `SUITES` and `PACKAGE_SUITES`; ownership rows (fixtures
  with `cargo`); `countBase` treats a skipped tool as neutral. `story-config.yml`: add `:(glob)apps/dashboard/web/test/**`.
- [ ] T029 [US3] `story-test.sh`: `dashboard-web` in `KNOWN` and the hand-run list; typecheck (the re-pin record's fixed argv, the
  script check against its expected text, the coverage check of plan D3), workspace membership (plan D2), unit tool,
  integration tool (plan D4), e2e log line; result entry (data-model.md `suites["dashboard-web"]`, with the script, coverage and membership causes in the suite-level `problems`, plan D3's order, and the integration
  entry's `build_errors` with the fixed problem string after a failed binary build, data-model.md "Run result file"
  integration `build_errors`); header.
- [ ] T030 [US3] Sync; `sync-check.mjs` green; `pnpm hygiene` and `pnpm lint` exit 0 with T023's fixture committed
  (ARCH-002); `test:scripts` timing note in `reviews/phase-4/notes.md`. (The
  integration-build measurement is T048's, once, in phase 6; analysis D1.)

---

## Phase 5: Cargo scope and the opt-in legs (US4)

**Goal**: the cargo suite's scope, the `studio-desktop` and `e2e-faults` legs, the opt-in record and its wiring, and
the never-silent rules.

**Independent test**: `story-legs.test.mjs`, `scope-check.test.mjs`, `studio-story-workflow.test.mjs` and the runner
cargo fixtures pass; on this branch's tree cargo runs every member and no leg runs.

**Test-first**: red commit T031–T037.

**Covers**: US4 1–17, FR-008–FR-010, FR-020, SC-001; plan D5, D6, D7, D9; contracts/legs-record.md.

### Tests (red commit)

- [ ] T031 [P] [US4] Add `tooling/speckit/test/fixtures/studio-desktop-crate/` (a two-member workspace: a core crate
  and an `apps/desktop/src-tauri` crate with and without a `tauri` key, an `e2e-faults` feature, a feature-gated test
  and source module) and stub `cargo`, `pkg-config`, `xvfb-run` and an option-checking `pnpm` under
  `tooling/speckit/test/fixtures/stubs/`. Gate fit (ARCH-002): every committed `Cargo.toml` of the fixture (the
  fixture root and both crates) declares `license = "Apache-2.0"` directly (not `license.workspace`, which the
  licence rule resolves against the repository root) and has no dependencies, or only exact `=x.y.z` requirements;
  any fixture `package.json` follows T014's rules; the stubs hold no `--changed`, `git diff` or `lint-staged` text;
  no symbolic link is committed (T035 creates its links at run time).
- [ ] T032 [P] [US4] Add `tooling/speckit/test/story-legs.test.mjs` (contracts/legs-record.md): `legs.sh N` reads the
  phase's `**Legs**:` line from HEAD's `tasks.md` (none → `{"legs": []}`; both, any order → sorted; malformed, second
  line, duplicate leg, unknown leg → exit 2; a committed `legs.json` that is not valid JSON, has an unknown key or
  a duplicate entry → exit 2 in `legs.sh`, `red.sh` and `tdd-check`), commits the record alone with the fixed message, does nothing when HEAD holds it;
  `red.sh` reads the red commit's record; `tdd-check` applies HEAD's record to every run and lists differing red
  commits in `legs_differ_at` without failing. In `tdd-check.test.mjs`, pin that `red.sh` and `tdd-check.sh` compute
  `STORY_TEST_LEG_ONLY` once from the phase HEAD (red commit for `red.sh`; data-model.md "Runner environment"
  `STORY_TEST_LEG_ONLY`) and pass it to every worktree run: a base tree without a `tauri` key and a HEAD tree with
  one give `studio-desktop` in the base, scaffold and HEAD runs (FR-008's fixture phase), the fixture's
  `test_command` naming a stub runner that records its environment.
- [ ] T033 [P] [US4] In `scope-check.test.mjs`: `*/reviews/phase-*/legs.json` refused for the implement and review
  roles (`legs_record`), allowed to the orchestrator's script path.
- [ ] T034 [P] [US4] In `studio-story-workflow.test.mjs`: the `legs` step after the routing step and before
  implement in both `workflow.yml` copies; `story-legs` in both `extension.yml` copies and the registry.
- [ ] T035 [US4] In `story-test-exit.test.mjs`, cargo and leg cases (contracts/exit-mapping.md cargo and leg rows):
  scope `--workspace --exclude studio-desktop` exactly when `STORY_TEST_LEG_ONLY=studio-desktop`, `default-members`
  ignored; hand run judges its own tree; reverse case logs the fixed line and fails closed; not-built log line;
  `leg_inputs` for `studio-desktop` with no leg run → 2, with the `e2e-faults` leg run → covered; `e2e-faults` inputs
  without that leg → 2 (also when not leg-only, SPEC-3-02); leg prerequisites missing one at a time (webkit2gtk,
  `build:minimal` script, `frontendDist` refused, pnpm non-zero, bundle, stub build, `xvfb-run`) → 2
  with the cause; the `frontendDist` clear (plan D7, ARCH-001) refuses, each case giving 2 with the directory and
  every file in and around it still present afterwards, pnpm never called, and the cause in the suite's `problems`:
  a path outside `apps/desktop` (`../../dist` from `src-tauri` resolving to `apps/dist`) →
  `could not start: frontendDist refused: outside apps/desktop`; a path with a symlinked component (a directory
  under `apps/desktop` that is a symbolic link to a directory outside the worktree, and a `frontendDist` that is
  itself a symbolic link; the test creates both links in its temporary copy at run time, never committed, since
  `pnpm hygiene` refuses committed links) → `could not start: frontendDist refused: symlinked path component`;
  `frontendDist` resolving to `apps/desktop` itself (`..` from `src-tauri`) →
  `could not start: frontendDist refused: is apps/desktop itself`; a directory holding a tracked file (`../src`,
  with `apps/desktop/src/main.ts` committed in the fixture's git tree) →
  `could not start: frontendDist refused: holds tracked files`; and a green case where `frontendDist` names an
  untracked `dist` strictly below `apps/desktop` that the clear removes, run twice: once in a plain temporary
  worktree and once with the worktree reached through a symlinked parent directory created at test time (both remove
  `dist` and refuse nothing; T038's realpath rule). No refusal string or log line holds the
  configured value or the resolved target (FR-017); not leg-only in this tree → skip line and cargo alone; leg-only nowhere but opted in → full
  prerequisites; opted in, nothing required → the fixed log line; `--features` refused → 2; `STORY_TEST_ONLY` dropping
  an opted-in leg → 2; unknown leg → 2; with both legs opted in and every prerequisite present, the stub tools'
  call log shows `pnpm … build:minimal`, then the `studio-stub` build, then the leg's cargo run, in that order
  (SC-001); the run result's top-level `legs` equals `STORY_TEST_LEGS`; the leg entries and log lines hold no absolute
  path (FR-017). `prerequisites` (data-model.md "Run result file" `suites["studio-desktop"].prerequisites`): the
  runner checks in plan D7's order `xvfb_run`, `webkit2gtk`, `build_minimal`, `bundle`, `stub_build`; per case the
  failing key holds its value, those checked before it `"ok"`, those after it `"skipped"`. Values: `xvfb-run` or
  webkit2gtk absent → `"missing"`; no `build:minimal` script → `build_minimal: "missing"`; `frontendDist` refused
  (any of the four causes above) or pnpm non-zero → `build_minimal: "failed"`; no `index.html` → `bundle: "failed"`; stub build
  failure → `stub_build: "failed"`; green → all `"ok"`; not leg-only in this tree but leg-only at the phase HEAD →
  `webkit2gtk`, `build_minimal`, `bundle` `"skipped"`, `xvfb_run` and `stub_build` `"ok"`. The same for
  `suites["e2e-faults"].prerequisites`.
- [ ] T036 [US4] In `tooling/speckit/test/story-test-fixtures.test.mjs` (already in `test:story-flow`; plan
  structure), add a real-pnpm case: pnpm 11.18 with the leg's exact `build:minimal` arguments
  against a fixture workspace (matching package with the script, no matching package, package without the script),
  pinning the exits (research R7).
- [ ] T037 [US4] Commit T031–T036 alone; `red.sh 5 phase` must report `"red":true` and `"tests_only":true`.

### Implementation

- [ ] T038 [US4] Add phase 5's new test files to the `package.json` lists. `story-test.sh`: cargo scope (D5), reverse case, not-built log, never-silent rules (D7), the two
  legs with prerequisites and result entries (data-model.md "Run result file" `suites["studio-desktop"]` and
  `suites["e2e-faults"]` with `prerequisites` keys `webkit2gtk`, `build_minimal`, `bundle`, `stub_build`, `xvfb_run`,
  each `"ok" | "missing" | "failed" | "skipped"`, where `"skipped"` means either not checked because an earlier
  prerequisite failed or skipped under the 2-01c rule (not leg-only in this tree); the log line tells which, and
  the header and T046's docs say so; top-level `legs`, `leg_only`, `leg_only_source`); `studio-desktop` and `e2e-faults` in `KNOWN` (never `SUITES`); header with the quotable wording.
  The `frontendDist` clear (plan D7 "resolved inside `apps/desktop`", made exact here; ARCH-001), shared by both legs
  and run before anything is removed or pnpm is called: resolve the configured value lexically against
  `apps/desktop/src-tauri`; require the result to be strictly below `apps/desktop` (not `apps/desktop` itself, not
  outside it); `lstat` every existing component from the worktree root down to the directory itself and refuse any
  symbolic link, then require the `realpath` of the deepest existing component to equal the worktree root's own `realpath`
  joined with that component's relative path (so a worktree under a symlinked parent directory is not refused; T035's
  green case runs with its worktree under a symlinked temporary directory); refuse when `git ls-files -- <dir>` in the judged worktree lists any file. Any refusal is 2 with the
  matching `could not start: frontendDist refused: <cause>` string of T035 in the suite's `problems` and
  `build_minimal: "failed"` in `prerequisites`, the later keys `"skipped"`; the strings and log lines never carry the
  configured value or the resolved path (FR-017). Only then is the directory removed (`rm -rf` on the checked
  relative path, from the worktree root). The runner header states the removal scope (tasks gate G2, receipt 2
  ARCH-003): the clear removes whatever untracked directory strictly below `apps/desktop` `frontendDist` names once
  it passes the four refusals, build output or not, for example `../node_modules` or a target under `src-tauri`; the
  damage stays inside the judged worktree (or the checkout of a hand run) and is recovered by reinstall or rebuild.
- [ ] T039 [US4] Add `tooling/speckit/extensions/story/scripts/legs.sh` and the `story-legs` command (both
  `extension.yml` copies, the registry), the `legs` step in both `workflow.yml` copies, `legs_record` in
  `tooling/speckit/bin/scope-check.sh`; `common.sh`, `red.sh`, `tdd-check.sh` pass `STORY_TEST_LEGS`,
  `STORY_TEST_LEG_ONLY`, `STORY_TEST_LEG_INPUTS` in the formats of data-model.md "Runner environment"
  (`STORY_TEST_LEGS` comma-separated and set even when empty in a flow run, `STORY_TEST_LEG_ONLY` `studio-desktop` or
  empty, `STORY_TEST_LEG_INPUTS` JSON) and write `legs`, `legs_differ_at` (data-model.md "tdd-check.json").
- [ ] T040 [US4] `.claude/skills/ocelle-run/SKILL.md`: the `legs.sh N` step after `route.sh` in "Implement, by phase".
- [ ] T041 [US4] Record in `reviews/phase-5/notes.md` that the real legs were not run (no webkit2gtk-4.1 in the Linux
  cloud session, probed on the phase date). Sync; `pnpm hygiene` and `pnpm lint` exit 0 with T031's fixture and stubs
  committed (ARCH-002); timing note.

---

## Phase 6: Counting on base, docs and cost (US2, US4)

**Goal**: FR-011, FR-012 and FR-016 per leg in `tdd-check`; the docs and spec 014 amendments; the measurements; the
FR-018 mapping.

**Independent test**: `tdd-check-counted-exit.test.mjs` accepted and refused cases pass; `sync-check.mjs` green;
`docs/development-workflow.md` names every suite and leg.

**Test-first**: red commit T042–T044.

**Covers**: US2 2–5, FR-011, FR-012, FR-014, FR-016 (per leg), FR-018, SC-004, SC-005, SC-006; plan D10–D13.

### Tests (red commit)

- [ ] T042 [P] [US2] In `tdd-check-counted-exit.test.mjs`, `packageRed` fixtures: package absent on base, present at
  scaffold and HEAD, scaffold red → counted 1 with `packageRed (<suite>)`; refused: no scaffold, scaffold green,
  scaffold with a file-level error, a helper with a diagnostic, absent at HEAD, another suite unusable.
- [ ] T043 [P] [US2] FR-011 fixtures for `desktop` and `dashboard-web`: vitest import error of an overlaid test file
  and `TS2307` for a module and for a JSON fixture the scaffold adds → counted; bare package, source-file importer,
  module absent at HEAD → 2.
- [ ] T044 [US4] FR-016 per leg: a `studio-desktop` entry with E0432/E0433 in an overlaid test (missing `tauri`) and
  the leg's scaffold entry red → counted; an unresolved macro error (no code), an error in a non-test file, a
  `--features` refusal → 2 (plan D10 confirmation); an `e2e-faults` entry with E0425 in an overlaid
  `#![cfg(feature = "e2e-faults")]` test file and its scaffold entry red → counted (SC-001). Commit T042–T044 alone;
  `red.sh 6 phase` must report `"red":true` and `"tests_only":true`.

### Implementation

- [ ] T045 [US2] `story-suites.mjs`: `packageRed`; `moduleRed` and `compileRed` for the new suites and legs; `countBase`
  wiring; `tdd-check.sh` passes the leg entries to the judge.
- [ ] T046 [P] Docs: `docs/development-workflow.md` "The red/green check: suites, selection and dependencies"
  (rewrite the strings as they read after the 032 merge: "It has five suites (specs 014 and 032)", "runs every
  non-browser suite" for a changed shared input, and "`cargo test --workspace`"; add the suites, legs, opt-in
  wording, reverse case, CI regression scope, FR-016 limits, the desktop typecheck pairs of the re-pin record with
  the two tsconfig names; the dashboard's typecheck, unit and integration runs are "tools", "leg" only an opt-in
  cargo run; the `frontendDist` clear's removal scope as in T038's header (tasks gate G2): it removes whatever
  untracked directory strictly below `apps/desktop` `frontendDist` names once it passes the four refusals, for
  example `../node_modules` or a target under `src-tauri`);
  `story-config.yml` prose; the runner header complete.
- [ ] T047 [P] Amend `specs/014-story-test-ts-suites/spec.md` (FR-002, FR-005, FR-008, FR-018, US3-10) and its
  `data-model.md` and contracts with dated amendment notes citing 034.
- [ ] T048 Measure per quickstart step 6 on the stand-in packages with the workspace's real `tsc`, `svelte-check`
  and vitest (installed offline), and the integration build; write `reviews/phase-6/notes.md` against plan D12's
  targets; an overrun goes to the operator at the phase accept gate.
- [ ] T049 Write `reviews/phase-6/fr-018-mapping.md`: the commits built against (016, 017 at this phase's date), and
  per item of 016 T031 and 017 T001 (a, b, c1–c3) the requirement and the test that meets it (research R11), plus
  the desktop typecheck precondition (the re-pin record's pairs, `tsconfig.json` and `tsconfig.full.json`) as an item
  016's T031 must check. List separately, as items the other lane must change in its own `tasks.md` and that 016 T031
  or 017 T001 checks (ARCH-003; each fails closed with exit 2 until done): for 016 T031, a `**Legs**:` line in every
  phase section from phase 3 on (plan D6), phase 6 opting in to both `studio-desktop` and `e2e-faults` (SPEC-3-01),
  every later phase that changes `src/lib.rs` or the crate's `Cargo.toml` opting in to `e2e-faults` (D8 rule 1), the
  "default-members scope" wording replaced by FR-008's leg-only scope (D5), and the desktop typecheck precondition
  above; for 017 T001, `apps/dashboard/web` added to `pnpm-workspace.yaml` (D2). For each, record its state on the
  other lane's latest commit at this phase's date (done or still open). Sync;
  timing note; `test:scripts` total within the CI budget.

---

## Dependencies

Phases 1 → 2 → 3 → 4 → 5 → 6, strictly (each phase is judged by the previous phase's tooling; `base.sh N` refuses
an incomplete previous phase). Within a phase, [P] test tasks can be written in parallel; implementation tasks follow
the red commit in order.

## Implementation strategy

Phase 3 (desktop suite) is what 016 phase 3 needs first together with phase 5 (legs); 017 phase 1 needs phases 4 and
6. The mission lands as one pull request after phase 6; 016 T031 and 017 T001 then read the documented rules.
