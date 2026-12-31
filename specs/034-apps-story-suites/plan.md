# Implementation Plan: Story test suites for apps/* (desktop, dashboard web) and the desktop cargo legs

**Branch**: `claude/034-apps-story-suites` | **Date**: 2026-12-31 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/034-apps-story-suites/spec.md` (approved 2026-12-31, `approvals.md`,
gate `spec`), with the operator's answers SPEC-2-01 (b), 2-01b (c), 2-01c (b), 2-01d (a), 2-01e (a) and 2-01f (a)
written into it. Spec check 3's notes SPEC-3-01 to SPEC-3-03 are carried here (D13). Designs pinned: 016 =
`ddae5e08` (`claude/w2-design-hosts-016`), 017 = `9ce6ee97` (`claude/w2-design-hosts-017`); re-pinned at tasks time.

## Summary

The story runner (`tooling/speckit/bin/story-test.sh`) and its selection module (`story-suites.mjs`) get two
path-selected TypeScript suites, `desktop` (`apps/desktop`, a `tsc` typecheck and one vitest Node project) and
`dashboard-web` (`apps/dashboard/web`, a `svelte-check` typecheck, a vitest unit leg and an integration leg that
first builds `studio-dashboard` and `studio-stub`), built on one shared TypeScript mapping module extracted from the
mission-shell mapping. Every vitest tool records tool-level causes as `problems[]` strings (#152). The `cargo` suite
runs every workspace member except a *leg-only* `studio-desktop` (it depends on `tauri`, or `apps/desktop/package.json`
exists, read from the phase HEAD's tree), and two opt-in suites, `studio-desktop` and `e2e-faults`, run that crate
when the phase opts in through a committed record (`reviews/phase-N/legs.json`, written by the orchestrator's
`legs.sh`, as `route.sh` writes `route.json`). A changed input of a member or feature no run covered is 2, never a
pass. `tdd-check`'s final-tests-on-base count extends FR-018 to the new suites, adds the absent-package rule
(FR-012) and applies FR-016 to each leg. Spec 014, the story-config prose, the runner header and
`docs/development-workflow.md` describe it all. No CI job, workflow, package or vitest config changes.

## Technical Context

**Language/Version**: Bash 5 (runner, story scripts), Node.js 22 ESM (`.mjs` modules and tests), as today.

**Primary Dependencies**: already in the workspace, nothing new: vitest 4 (`--reporter=json` plus
`story-vitest-reporter.mjs`), svelte-check (`--output machine-verbose`), `tsc` (`--pretty false`), cargo
(`--message-format=json`), pnpm 11 (offline, `build:minimal` only). System tools the legs need, never installed by
the runner: `pkg-config` with `webkit2gtk-4.1` (absent in this sandbox), `xvfb-run` (present here).

**Storage**: none. Evidence stays in `reviews/phase-N/` as today; one new committed record `reviews/phase-N/legs.json`
(contracts/legs-record.md); added fields in the run result file and `tdd-check.json` (data-model.md).

**Testing**: `node --test tooling/speckit/test/*.test.mjs`, in the style of 014 and 032: fixture git repositories
with stand-in `apps/desktop` and `apps/dashboard/web` packages under `tooling/speckit/test/fixtures/`, recorded tool
output for the mappings, stub tools on `PATH` (`tsc`, `svelte-check`, `vitest`, `cargo`, `pkg-config`, `xvfb-run`,
`pnpm`) for the runner. Pure tests join `test:scripts`; tests that need real tools or the store join `test:story-flow`
(014 D13, unchanged rule).

**Target Platform**: Linux containers that run the flow (cloud sessions), contributors' machines.

**Project Type**: developer tooling (shell plus small Node modules).

**Performance Goals** (SC-004, D12): a phase that changes no `apps/` path and no shared input pays nothing new
(selection). Warm, per worktree: `desktop` ≤ 20 s; `dashboard-web` without the integration leg ≤ 25 s; the
integration leg's incremental build of the two binaries ≤ 30 s plus its tests. The opt-in legs are not bounded here
(webkit2gtk build); 016 records their measured cost at T031/phase 3.

**Constraints**: offline only; synced copies identical (`sync-check.mjs`); `pnpm test`, CI and vitest configs keep
their meaning (FR-015); no new dependency (FR-016); no absolute path in results or logs (FR-017); 014's exit contract
unchanged (FR-001). Implementation starts on top of mission 032 (PR #208) once it is on `main` and merged in.

**Scale/Scope**: suites after 032 and this mission: `node`, `contract`, `cargo`, `mission-shell`, `mission-ui`,
`desktop`, `dashboard-web`, and the opt-in `studio-desktop` and `e2e-faults`; up to 4 worktrees per `tdd-check`.

## Constitution Check

*GATE: must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | Status | Note |
|---|---|---|
| I–II (screens, Spec Kit reader) | n/a | No product code. |
| III Rust and frontend contracts compatible | pass | Shared fixtures (`apps/dashboard/fixtures/**`, `apps/desktop/ipc-fixtures/**`) select both their Rust and TypeScript readers (D1, D7), so a contract fixture change is never judged by one side only. |
| IV–VI (a11y, design system, naming) | n/a | Leg and suite ids use Studio names (`studio-desktop`, `dashboard-web`). |
| VII Public-repository hygiene | pass | Results and logs carry worktree-relative paths only (FR-017); the legs log tool absence by name, never a path; `legs.json` holds leg ids only. |
| VIII Test-first, evidence | pass | The principle's machinery. Every new path to 0 or 1 is a run that happened; every skip is a not-run record or a 2 (FR-019, D7, D8). The counting rules (D10) only turn a raw 2 into 1 when the scaffold run proves the same tests assertion-red, and record raw and counted exits. Tooling changes are test-first in `tooling/speckit/test`. |
| IX Independent review; operator decides | pass | Six operator answers are recorded (`approvals.md`); the opt-in record is written by the orchestrator's script, not the implementer (D6), and scope-check enforces it. |
| X Signed-off conventional commits | pass | |
| Quality gates | pass | New tests go into `test:scripts` or `test:story-flow` under 014 D13's guard; `ci.yml` unchanged. |

No violations; Complexity Tracking is empty.

## Design

### D1. Suites, ownership and `test_pathspec` (FR-002, FR-003, FR-006, FR-007; research R1)

`story-suites.mjs` gains `desktop` and `dashboard-web` in `SUITES` (after 032's `mission-ui`; neither is a browser
suite) and `studio-desktop`, `e2e-faults` in a new `LEG_SUITES` list that path selection never returns.

| Path | Owners | Runner of a test file there |
|---|---|---|
| `apps/desktop/**` except `src-tauri/**`, `ipc-fixtures/**`, `*.test.mjs` | `desktop` | `apps/desktop/test/**/*.test.ts` → `desktop` |
| `apps/desktop/ipc-fixtures/**` | `desktop`, `cargo` (D7) | none (fixtures are not test files) |
| `apps/desktop/src-tauri/**` | `cargo` (unchanged) | `apps/desktop/src-tauri/tests/**` → `cargo` (D7 decides whether that run covers it) |
| `apps/desktop/**/*.test.mjs` (016's `e2e/*.test.mjs`) | `node` (unchanged) and `desktop` | `node` |
| `apps/dashboard/web/**` | `dashboard-web` | `test/unit/**/*.test.ts`, `test/integration/**/*.test.ts` → `dashboard-web`; `test/e2e/**/*.spec.ts` → `dashboard-web` (typecheck only, D4) |
| `apps/dashboard/fixtures/**` | `dashboard-web`, `cargo` | none |

`test_pathspec` in `story-config.yml` gains `:(glob)apps/desktop/test/** :(glob)apps/dashboard/web/test/**`, which
matches every helper and `launcher.ts`; a test pins `launcher.ts` and a `*.json` under `apps/dashboard/fixtures/`.
Any other `*.test.ts` or `*.spec.ts` under `apps/` stays `uncovered` (spec edge case). A typecheck diagnostic under
`apps/desktop/e2e/**` is 2 (outside the test tree, D3).

### D2. Shared input only, package absent: the not-run record (FR-019; R2)

The selection output gains `shared_only: [...]`: suites in `suites` that no owned path (FR-007's fixtures counting
as owned) selected. The flow passes it as `STORY_TEST_SHARED_ONLY`. The runner, for `desktop` and `dashboard-web`
only: when the suite is in that list and its package manifest is absent in the worktree, it logs
`<suite>: not run: package absent (selected by a shared input only)`, records `{"not_run":"package absent"}` (no
`exit` key) and does not bump the run's exit. If every suite of the run set is such a record, the run is an empty
selection (2). Any other absent root keeps 014's 2 (FR-012 may count it, D10). This is 032's "shared input only"
skip, applied to two more suites; at tasks the variable is aligned with 032's landed `STORY_TEST_BROWSER_SKIPPED`
form if that is the shape on `main` (one mechanism, not two).

### D3. One TypeScript mapping module (FR-002, FR-003, FR-013; R3)

The mission-shell `MS_MAP` heredoc moves into `tooling/speckit/bin/story-ts-map.mjs`, exported as functions over
recorded tool output, so mission-shell, `desktop` and `dashboard-web` share one mapping and the tests feed it recorded
output directly:

- `mapVitest(report, code, unhandled, {pkgDir, testRoots})` → `{exit, files, outside, unhandled, problems?}`
  (014 FR-003, D14 module errors with candidates, file-level errors, resolution errors);
- `mapTypecheck(tool, output, code, {pkgDir, testRoots})` for `svelte-check` (machine-verbose, unchanged rules) and
  `tsc` (`--pretty false`, lines `<file>(<line>,<col>): error TS<code>: …`; a summary line or no line on exit 0):
  1 for test-located diagnostics outside the unresolved set, 2 for an unresolved-set code, a diagnostic outside
  `testRoots`, or a tool-level cause;
- `problems[]` (#152, FR-013): one string per tool-level cause, beginning with `no tests ran`, `no report`,
  `could not start`, `tool exit <code>` or `report could not be parsed`; only those. svelte-check's existing entries
  are produced by the same code and do not change (a test compares them before and after the move).

The typecheck command comes from the package: the runner reads `typecheck:full` when the package defines it, else
`typecheck` (016 switches to `typecheck:full` in phase 5), and accepts exactly one invocation of `tsc` or
`svelte-check` with its arguments (no `&&`, pipes or other tools); it runs that binary with the same arguments plus
the machine-output flag (`--pretty false`; `--output machine-verbose` replacing any `--output`). Any other script
shape is 2 with the problem `could not start: unsupported typecheck script`. The tool binary is the package's
`node_modules/.bin` first, then the root's, as `ms_tool` does.

### D4. The two suites in the runner (FR-002 to FR-005; R4)

- **`desktop`** (root `apps/desktop/package.json`): typecheck (D3, `testRoots: [apps/desktop/test]`), then
  `vitest run --reporter=json --reporter=<story reporter>` in `apps/desktop` (the package's own config, its Node
  project). Result entry `tools.typecheck`, `tools.vitest`.
- **`dashboard-web`** (root `apps/dashboard/web/package.json`): typecheck (`svelte-check`, `testRoots:
  [apps/dashboard/web/test]`); unit leg `vitest run --config vitest.config.ts`; integration leg (below). Each
  `test/e2e/**/*.spec.ts` in the worktree is logged `covered by the typecheck only; runtime assertions did not run
  (dormant e2e, Playwright not run)`; neither vitest config collects it (017's configs; a fixture test fails if one
  does), and Playwright is never started. Result entries `tools.typecheck`, `tools.unit`, `tools.integration`.
- **Integration leg** (FR-004): after overlay, `find test/integration -name '*.test.ts'` in the worktree. None: log
  `integration: skipped: no test/integration/**/*.test.ts` and record `{"skipped":"no integration test file"}`
  (not 2, no problem entry, no build). Some, but `vitest.integration.config.ts` absent: 2 with problem
  `could not start: no vitest.integration.config.ts`. Otherwise `cargo build --locked --offline -p studio-dashboard
  -p studio-stub --message-format=json` with the cargo suite's `CARGO_TARGET_DIR` (017 T066 resolves the binaries
  from `$CARGO_TARGET_DIR/debug/`), a build failure 2 with its errors recorded as the cargo mapping records them;
  then `vitest run --config vitest.integration.config.ts`, mapped by D3 (zero collected from an existing file: 2,
  `no tests ran`, operator answer 2-01f).

### D5. Cargo scope and the leg-only fact (FR-008; R5)

`legOnly(readFile)` in `story-suites.mjs`: true when `apps/desktop/package.json` exists or the `studio-desktop`
manifest (`apps/desktop/src-tauri/Cargo.toml`) declares `tauri` in `[dependencies]` or a
`[target.'…'.dependencies]` table (a key `tauri` or `tauri.workspace = true`; `dev-` and `build-dependencies` do not
count). `readFile` reads a commit's blob (`git show <sha>:<path>`) in the flow, the worktree's file in a hand run.
The flow computes it once from the phase HEAD (`tdd-check`: the checked HEAD; `red.sh`: the red commit) and passes
`STORY_TEST_LEG_ONLY=studio-desktop` or empty to every run; the runner computes it from its own tree only when the
variable is unset (hand run). The cargo suite runs `cargo test --workspace --exclude studio-desktop …` when the crate
is leg-only, `--workspace` otherwise; `default-members` is never read. Every other cargo rule is unchanged.

The reverse case (2-01d): when `STORY_TEST_LEG_ONLY` is empty but the worktree's own tree is leg-only, the runner
builds the crate in the default suite as in scope, without `build:minimal`; it logs `cargo: studio-desktop is
leg-only in this tree but not at the phase HEAD; built without build:minimal (fails closed)`. Documented in the header
and `docs/development-workflow.md` with the note that such a phase needs its own operator decision or `tdd-exempt.md`.

### D6. The opt-in record (FR-010; R6)

`reviews/phase-N/legs.json` = `{"legs": ["studio-desktop", "e2e-faults"]}` (a subset, sorted; contracts/legs-record.md).
Written by `.specify/extensions/story/scripts/legs.sh N <leg>...` (orchestrator, after `route.sh`, before the red
commit), committed alone, signed off: `chore(phase-N): leg opt-in record`. No record means no legs. `scope-check.sh`
adds it to the anchors only the orchestrator's script writes, so the implement role cannot change it.

- `red.sh` reads the record from the red commit's tree; `tdd-check` reads it from HEAD and adds the problem
  `leg opt-in record differs at red commit <sha>` when a recorded red commit's tree has a different record. Both pass
  `STORY_TEST_LEGS` (comma-separated) to every run, and the run result records `legs` (FR-010).
- `STORY_TEST_SUITES` may add a leg (hand runs, overrides); `STORY_TEST_ONLY` dropping a leg in `STORY_TEST_LEGS`
  is 2 (014 FR-009). An unknown leg in the record is 2.
- The wording the header and `docs/development-workflow.md` give, for 016 T031 to quote: "A phase opts in to the
  `studio-desktop` and `e2e-faults` legs with `legs.sh N studio-desktop [e2e-faults]` before its red commit; the
  record `reviews/phase-N/legs.json` applies to `red.sh` and every `tdd-check` run of the phase."

### D7. The opt-in legs and the never-silent rules (FR-007 to FR-009, FR-020; R7, R8)

- **`studio-desktop` leg**: when the crate is leg-only in this worktree's own tree: `pkg-config --exists
  webkit2gtk-4.1` (absent: 2, `could not start: webkit2gtk-4.1 not found`), `pnpm --offline --filter ./apps/desktop
  run build:minimal` (failure: 2 with its tail), the bundle check (the `build.frontendDist` directory of
  `apps/desktop/src-tauri/tauri.conf.json` holds `index.html`; missing: 2), then the cargo pair (`--no-run` JSON
  build, then `--no-fail-fast`) for `-p studio-desktop`, mapped by the cargo mapping into its own result entry. When
  it is leg-only at the phase HEAD but not in this tree (2-01c): log `studio-desktop: not leg-only in this tree;
  build:minimal and the webkit2gtk check skipped`, then the cargo pair alone.
- **`e2e-faults` leg**: `xvfb-run` on `PATH` required (absent: 2, `could not start: xvfb-run not found`); the same
  prerequisites and skip rule as `studio-desktop` (2-01e); then `xvfb-run -a cargo test -p studio-desktop --features
  e2e-faults …` as a cargo pair. A `--features` refusal (the feature absent in the tree) is a cargo error without a
  rustc code: 2.
- **Never silent** (FR-008, FR-020): the selection output gains `leg_inputs: {"studio-desktop": [...],
  "e2e-faults": [...]}` from the range: `studio-desktop` lists changed paths under `apps/desktop/src-tauri/**` and
  `apps/desktop/ipc-fixtures/**`; `e2e-faults` lists changed `.rs` files of the crate that only the feature compiles
  (D8). The flow passes them (`STORY_TEST_LEG_INPUTS`, JSON). The cargo suite is 2 with `cargo: <path>: input of
  studio-desktop; the studio-desktop leg did not run` when the crate is leg-only and the leg did not run and the list
  is non-empty; and 2 with `cargo: <path>: compiled only with e2e-faults; the e2e-faults leg did not run` whenever the
  `e2e-faults` list is non-empty and that leg did not run, leg-only or not (FR-020 governs over the spec's edge case
  "the opt-in is never needed before leg-only": SPEC-3-02). Before the crate is leg-only, `ipc-fixtures` selects
  `cargo`, whose default run tests the crate.

### D8. Recognising files only `e2e-faults` compiles (FR-020; R8)

Read from the range's end commit, independent of `legs.json`: a `.rs` file under `apps/desktop/src-tauri/` is
feature-only when (a) its leading inner attributes contain `#![cfg(feature = "e2e-faults")]`; or (b) it is a
`[[test]]` target with `required-features` containing `e2e-faults` in the crate's `Cargo.toml`; or (c) it is the file
of a module declared as `#[cfg(feature = "e2e-faults")] mod <name>;` (attribute on the line(s) right before the
declaration) in `src/lib.rs`, `src/main.rs` or a `mod.rs`/`<parent>.rs`, resolved to `<dir>/<name>.rs` or
`<dir>/<name>/mod.rs`, recursively for files under that module. `cfg(all(…, feature = "e2e-faults"))` and other
compound forms count when the feature is a required conjunct; `any(…)` does not. Fixtures pin (a), (b), (c), a nested
module, and the `any` case (016: `tests/exit_paths.rs` is (a), `src/faults.rs` is (c)).

### D9. The flow wiring (FR-008, FR-010; R6)

`common.sh`'s `story_use_selection` carries the new selection keys (`shared_only`, `leg_inputs`) and the flow
variables (`STORY_TEST_SHARED_ONLY`, `STORY_TEST_LEG_INPUTS`, `STORY_TEST_LEGS`, `STORY_TEST_LEG_ONLY`) into every
run, cleared from the caller's environment like the others (014 D1). `red.sh` and `tdd-check.sh` compute the legs and
the leg-only fact once per invocation. `story-setup.sh` is unchanged: the apps' packages install with the workspace.

### D10. Counting on base (FR-011, FR-012, FR-016 for legs; R9, R10)

- **FR-011**: `moduleRed` accepts the `desktop` and `dashboard-web` vitest tools (each leg's file-level import error
  of an overlaid `test/**/*.test.ts` whose importer is that file) and their typecheck (`TS2307` for `tsc` and
  `svelte-check`) under the mission-shell conditions, candidates TypeScript-style, a relative import of any file the
  scaffold adds (a JSON fixture included: the candidate "as written").
- **FR-012**: new `packageRed(base, scaffold, overlaid, existsAt)`: a suite whose base entry is the absent-root 2 is
  accepted when its manifest is absent at base and a blob at the scaffold and HEAD, `scaffold.sha` exists, the
  scaffold entry is exit 1 with no problem entry, every overlaid `*.test.ts` its vitest legs collect has a failed
  assertion and no file-level error, and every other overlaid file of the suite has no diagnostic but test-located
  ones outside the unresolved set. `countBase` treats it as its own rule; the reason names it.
- **FR-016 for the legs**: `compileRed` runs on the `studio-desktop` and `e2e-faults` entries as on `cargo`, each
  against its own scaffold entry (condition 3: that leg's own exit 1 and failing binary). **Confirmation asked by
  FR-009**: with `tauri` missing on base, an overlaid test's `use tauri::…` or `tauri::x` path is E0432/E0433 in
  the overlaid file, so FR-016's conditions 1–2 hold and it counts when condition 3 does. They do **not** cover:
  an unresolved macro (`tauri::generate_context!`, "cannot find macro", no error code), errors in non-test files,
  and a `--features e2e-faults` refusal when the base lacks the feature (a cargo error, no rustc code). These stay
  2; the header and `docs/development-workflow.md` say so, and 016's design (feature from phase 3, phase 4 base
  already has it; Tauri tests via the scaffold's items) avoids them, which T031's record confirms per phase.

### D11. Docs, spec 014 amendment, sync (FR-014, FR-015, FR-018)

The runner header, `story-config.yml` prose and `docs/development-workflow.md` ("Story runner suites" and "Opt-in
legs") describe D1–D10. Spec 014 is amended in place with dated amendment notes (FR-002, FR-005, FR-008, FR-018,
US3-10, data model), as 032 amended it. Every change under `tooling/speckit` reaches its copies (`install.sh`,
`sync-check.mjs`). `research.md`'s mapping table answers FR-018 per item of 016 T031 and 017 T001.

### D12. Cost (SC-004; ci-perf)

No CI job runs the new suites. Selection keeps the cost to phases that change `apps/` or a shared input; a shared
input with the packages absent costs nothing (D2). With the packages present, the measured budgets above are
recorded by the first 016/017 phase that runs them (016 T031, 017 T001 records), since the packages do not exist here;
this mission measures the runner overhead on fixtures (target ≤ 2 s per new suite beyond the tools' own time) and
the integration leg's warm incremental build of the two existing binaries on `main` (they exist today).

### D13. Carried from spec check 3

- **SPEC-3-01**: 016 phase 6 (T095 changes `apps/desktop/src-tauri/src/faults.rs`, feature-only by D8 (c)) must opt
  in to `studio-desktop` and `e2e-faults`, or its cargo suite is 2 (D7). Recorded in research R11's 016 mapping and
  sent to the hosts lane.
- **SPEC-3-02**: FR-020 governs (D7); the plan states it, the header and docs say it.
- **SPEC-3-03**: the closing `spec-2-01f` answer row is missing from `reviews/spec/check-2-fixes.md`; the spec is
  correct. The squad fix pass adds the row (planner scope).

## Project Structure

### Documentation (this feature)

```text
specs/034-apps-story-suites/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md
├── contracts/
│   ├── selection.md      # story-suites.mjs output additions (shared_only, leg_inputs), ownership table
│   ├── legs-record.md    # reviews/phase-N/legs.json and legs.sh
│   └── exit-mapping.md   # desktop, dashboard-web, legs rows; problems[] strings
├── approvals.md  triage.ref  checklists/  reviews/
```

### Source Code (repository root)

```text
tooling/speckit/bin/
├── story-suites.mjs      # SUITES, LEG_SUITES, ownership, shared_only, leg_inputs, legOnly, feature-only, packageRed
├── story-ts-map.mjs      # new: mapVitest, mapTypecheck (svelte-check, tsc), problems[]
├── story-test.sh         # desktop, dashboard-web, cargo scope, studio-desktop and e2e-faults legs, header
└── scope-check.sh        # legs.json anchor
.specify/extensions/story/
├── story-config.yml      # test_pathspec entries, prose
└── scripts/{common.sh, red.sh, tdd-check.sh, legs.sh (new)}
tooling/speckit/extensions/story/…   # sources of the .specify copies (sync)
tooling/speckit/test/
├── story-suites.test.mjs, story-test-exit.test.mjs, story-ts-map.test.mjs (new), story-legs.test.mjs (new),
│   tdd-check-counted-exit.test.mjs, scope-check.test.mjs, story-test-lists.test.mjs
└── fixtures/apps-desktop/, fixtures/apps-dashboard-web/, fixtures/studio-desktop-crate/ (new)
docs/development-workflow.md
specs/014-story-test-ts-suites/{spec.md, data-model.md, contracts/*.md}   # amendments
package.json                                    # test:scripts / test:story-flow lists only
```

## Phasing (input to /speckit-tasks)

1. **One TypeScript mapping and `problems[]`** (US5, #152): D3 for mission-shell only (extraction, unchanged
   results, new problem strings). Red: `story-ts-map.test.mjs` on recorded output, `story-test-exit` zero-tests case.
2. **Selection** (US1–US4 selection): D1, D2 (selection side), D5 `legOnly`, D7 `leg_inputs`, D8, `test_pathspec`.
   Red: `story-suites.test.mjs`.
3. **`desktop` suite** (US1): D3 `tsc`, D4 desktop, D2 runner side, D9 wiring of `STORY_TEST_SHARED_ONLY`. Red:
   runner fixtures with stub tools.
4. **`dashboard-web` suite** (US2 runner part, US3): D4 dashboard, integration leg, e2e log. Red: runner fixtures,
   the T001 (c2) run list.
5. **Cargo scope and legs** (US4): D5, D6 (`legs.sh`, scope-check), D7, D9. Red: `story-legs.test.mjs`, runner
   fixtures with stub `cargo`, `pkg-config`, `xvfb-run`, `pnpm`; `tdd-check` record-consistency.
6. **Counting on base and docs** (US2, US4): D10, D11, D13, the FR-018 mapping. Red: `tdd-check-counted-exit`
   fixtures for FR-011, FR-012 and FR-016 per leg (accepted and refused cases).

## Complexity Tracking

No violations.
