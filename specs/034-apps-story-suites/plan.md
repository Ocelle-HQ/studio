# Implementation Plan: Story test suites for apps/* (desktop, dashboard web) and the desktop cargo legs

**Branch**: `claude/034-apps-story-suites` | **Date**: 2026-12-31 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/034-apps-story-suites/spec.md` (approved 2026-12-31, `approvals.md`,
gate `spec`), with the operator's answers SPEC-2-01 (b), 2-01b (c), 2-01c (b), 2-01d (a), 2-01e (a) and 2-01f (a)
written into it, and the squad round 1 fork decisions (`reviews/plan/round-1/refute.md`, 2026-12-31) that amend
FR-002, FR-009 and FR-020 and correct two wording passages (User Story 4 rationale, the opt-in edge case). Spec check
3's notes SPEC-3-01 to SPEC-3-03 are carried here (D13). Designs pinned: 016 = `ddae5e08`
(`claude/w2-design-hosts-016`), 017 = `9ce6ee97` (`claude/w2-design-hosts-017`); re-pinned at tasks time.

## Summary

The story runner (`tooling/speckit/bin/story-test.sh`) and its selection module (`story-suites.mjs`) get two
path-selected TypeScript suites, `desktop` (`apps/desktop`, a `tsc` typecheck the runner runs with fixed flags and
one vitest Node project) and `dashboard-web` (`apps/dashboard/web`, a `svelte-check` typecheck, a vitest unit leg and
an integration leg that first builds `studio-dashboard` and `studio-stub`), built on one shared TypeScript mapping
module extracted from the mission-shell mapping. Every vitest tool records tool-level causes as `problems[]` strings
(#152). The `cargo` suite runs every workspace member except a *leg-only* `studio-desktop` (it depends on `tauri`, or
`apps/desktop/package.json` exists, read from the phase HEAD's tree), and two opt-in suites, `studio-desktop` and
`e2e-faults`, run that crate when the phase opts in through a committed record (`reviews/phase-N/legs.json`, written
by the orchestrator's `legs.sh` from the phase's `Legs` line in `tasks.md`, as `route.sh` writes `route.json`). A
changed input of a member or feature no run covered is 2, never a pass. `tdd-check`'s final-tests-on-base count
extends FR-018 to the new suites, adds the absent-package rule (FR-012), applies FR-016 to each leg and treats the
new exit-less records (not run, skipped) as neutral. Spec 014, the story-config prose, the runner header and
`docs/development-workflow.md` describe it all. No CI job, workflow file under `.github/`, package or vitest config
changes.

## Technical Context

**Language/Version**: Bash 5 (runner, story scripts), Node.js 22 ESM (`.mjs` modules and tests), as today.

**Primary Dependencies**: already in the workspace, nothing new: vitest 4 (`--reporter=json` plus
`story-vitest-reporter.mjs`), svelte-check (`--output machine-verbose`), `tsc` (`--pretty false`), cargo
(`--message-format=json`), pnpm 11.18 (`build:minimal` only, with `--config.offline=true
--config.verify-deps-before-run=false --fail-if-no-match`, D7). System tools the legs need, never installed by the
runner: `pkg-config` with `webkit2gtk-4.1` and `xvfb-run`. Probed on 2026-12-31 in the Linux cloud session that
designed this mission: `pkg-config --exists webkit2gtk-4.1` false, `xvfb-run` on `PATH`.

**Storage**: none. Evidence stays in `reviews/phase-N/` as today; one new committed record `reviews/phase-N/legs.json`
(contracts/legs-record.md); added fields in the run result file and `tdd-check.json` (data-model.md).

**Testing**: `node --test tooling/speckit/test/*.test.mjs`, in the style of 014 and 032: fixture git repositories
with stand-in `apps/desktop` and `apps/dashboard/web` packages under `tooling/speckit/test/fixtures/`, recorded tool
output for the mappings, stub tools on `PATH` (`tsc`, `svelte-check`, `vitest`, `cargo`, `pkg-config`, `xvfb-run`,
`pnpm`) for the runner; the `pnpm` stub rejects any option pnpm 11.18 rejects (`--offline` on `run` included).
Pure tests join `test:scripts`; tests that need real tools or the store join `test:story-flow` (014 D13, unchanged
rule), within D12's CI-time budget.

**Target Platform**: Linux containers that run the flow (cloud sessions), contributors' machines.

**Project Type**: developer tooling (shell plus small Node modules).

**Performance Goals** (SC-004, D12): a phase that changes no `apps/` path and no shared input pays nothing new
(selection). Warm, per worktree: `desktop` ≤ 20 s; `dashboard-web` without the integration leg ≤ 25 s; the
integration leg's build of the two binaries right after the cargo suite's build ≤ 30 s plus its tests. The opt-in
legs are not bounded by this plan (webkit2gtk build). The mission's additions to `pnpm test:scripts` ≤ 20 s on a
4-core runner (D12).

**Constraints**: offline only; synced copies identical (`sync-check.mjs`); `pnpm test`, CI and vitest configs keep
their meaning (FR-015; the plan reads FR-015's and SC-006's "workflow file" as the CI workflows under
`.github/workflows/`, so the `legs` step in the spec-kit `studio-story` workflow, D6, is flow tooling, not a CI
change); no new dependency (FR-016); no absolute path in results or logs (FR-017); 014's exit contract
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
| VII Public-repository hygiene | pass | Results and logs carry worktree-relative paths only (FR-017); the legs log tool absence by name, never a path; `legs.json` holds leg ids only; the `frontendDist` clear refuses any path outside `apps/desktop` (D7). |
| VIII Test-first, evidence | pass | The principle's machinery. Every new path to 0 or 1 is a run that happened; every skip is a not-run record, a logged skip or a 2 (FR-019, D7, D8). The one typecheck suppression (FR-002, D3) is named, operator-decided, tested and recorded per diagnostic in the result file. What the flow does not check (a leg-only crate's root-manifest or path-dependency changes, D7) is logged in every run that leaves the crate out and stated as CI's regression scope. The counting rules (D10) only turn a raw 2 into 1 when the scaffold run proves the same tests assertion-red, and record raw and counted exits. Real leg runs that cannot happen in the designing environment are recorded as not run (D12). Tooling changes are test-first in `tooling/speckit/test`. |
| IX Independent review; operator decides | pass | Six spec answers and nine plan fork decisions are recorded (`approvals.md`, `reviews/plan/round-1/refute.md`). The opt-in comes from the operator-approved `tasks.md` and is written by the orchestrator's script, not the implementer (D6); scope-check denies `legs.json` to the implement role (`legs_record`). The typecheck argv is fixed in the runner, not read from the judged tree (D3). |
| X Signed-off conventional commits | pass | |
| Quality gates | pass | New tests go into `test:scripts` or `test:story-flow` under 014 D13's guard and D12's budget; `ci.yml` unchanged. |

No violations; Complexity Tracking is empty.

## Design

### D1. Suites, ownership and `test_pathspec` (FR-002, FR-003, FR-006, FR-007; research R1)

`story-suites.mjs` gains `desktop` and `dashboard-web` in `SUITES` (after 032's `mission-ui`; neither is a browser
suite) and `studio-desktop`, `e2e-faults` in a new `LEG_SUITES` list that path selection never returns. Each id
enters `SUITES` (and the runner's `KNOWN`) in the same phase as its runner and its FR-019 not-run path (Phasing):
`tooling/speckit/` is a shared input that selects every id in `SUITES`, and the flow runs the HEAD's tooling in every
worktree, so an id the runner does not know yet would make this mission's own runs 2.

| Path | Owners | Runner of a test file there |
|---|---|---|
| `apps/desktop/**` except `src-tauri/**`, `ipc-fixtures/**`, `*.test.mjs` | `desktop` | `apps/desktop/test/**/*.test.ts` → `desktop` |
| `apps/desktop/ipc-fixtures/**` | `desktop`, `cargo` (D7) | none (fixtures are not test files) |
| `apps/desktop/src-tauri/**` | `cargo` (unchanged) | `apps/desktop/src-tauri/tests/**` → `cargo` (D7 decides whether that run covers it) |
| `apps/desktop/**/*.test.mjs` (016's `e2e/*.test.mjs`) | `node` (unchanged) and `desktop` | `node` |
| `apps/dashboard/web/**` | `dashboard-web` | `test/unit/**/*.test.ts`, `test/integration/**/*.test.ts` → `dashboard-web`; `test/e2e/**/*.spec.ts` → `dashboard-web` (typecheck only, D4) |
| `apps/dashboard/fixtures/**` | `dashboard-web`, `cargo` | none |

`test_pathspec` in `story-config.yml` gains `:(glob)apps/desktop/test/**` (phase 3) and
`:(glob)apps/dashboard/web/test/**` (phase 4), which match every helper and `launcher.ts`; a test pins `launcher.ts`
and a `*.json` under `apps/dashboard/fixtures/`. Any other `*.test.ts` or `*.spec.ts` under `apps/` stays `uncovered`
(spec edge case). A typecheck diagnostic under `apps/desktop/e2e/**` is 2 (outside the test tree, D3).

### D2. Shared input only, package absent: the not-run record (FR-019; R2)

The selection output gains `shared_only: [...]`: suites of `PACKAGE_SUITES` (`desktop`, `dashboard-web`, each added
in the phase that adds it to `SUITES`) in `suites` that no owned path (FR-007's fixtures counting as owned) selected.
The flow passes it as `STORY_TEST_SHARED_ONLY`. The runner, for those suites only: when the suite is in that list and
its package manifest is absent in the worktree, it logs `<suite>: not run: package absent (selected by a shared input
only)`, records `{"not_run":"package absent"}` (no `exit` key) and does not bump the run's exit. If every suite of the
run set is such a record, the run is an empty selection (2). Any other absent root keeps 014's 2 (FR-012 may count
it, D10). This is 032's "shared input only" skip, applied to two more suites; at tasks the variable is aligned with
032's landed `STORY_TEST_BROWSER_SKIPPED` form if that is the shape on `main` (one mechanism, not two).

**Workspace membership** (R11): a manifest that exists but whose directory is not a package of the worktree's
`pnpm-workspace.yaml` (its `packages` globs, `!` negations honoured; `apps/*` matches `apps/desktop` but not
`apps/dashboard/web`) is 2 with the problem `could not start: not a pnpm workspace package`, before any tool runs.
`workspaceMember(readFile, dir)` in `story-suites.mjs` decides it; fixtures pin a member, a non-member with a
manifest, and a negated glob.

### D3. One TypeScript mapping module and the fixed typecheck (FR-002, FR-003, FR-013; R3)

The mission-shell `MS_MAP` heredoc moves into `tooling/speckit/bin/story-ts-map.mjs`, exported as functions over
recorded tool output, so mission-shell, `desktop` and `dashboard-web` share one mapping and the tests feed it recorded
output directly:

- `mapVitest(report, code, unhandled, {pkgDir, testRoots, rule})` → `{exit, files, outside, unhandled, problems?}`
  (014 FR-003, D14 module errors with candidates, file-level errors, resolution errors). `rule` is `"034"` for the
  new suites (any exit other than 0 or 1 is 2, FR-002) and `"014"` for mission-shell `logic` (its exits do not
  change, FR-013; contracts/exit-mapping.md).
- `mapTypecheck(tool, output, code, {pkgDir, testRoots, suppress})` for `svelte-check` (machine-verbose, unchanged
  rules) and `tsc` (`--pretty false`, lines `<file>(<line>,<col>): error TS<code>: …`; a summary line or no line on
  exit 0): 1 for test-located diagnostics outside the unresolved set, 2 for an unresolved-set code, a diagnostic
  outside `testRoots`, or a tool-level cause. `suppress` is the named suppression below, or none.
- **Problem strings.** The closed list of FR-013 applies to vitest tools only: one string per tool-level cause,
  beginning with `no tests ran`, `no report`, `could not start`, `tool exit <code>` or `report could not be parsed`.
  svelte-check keeps its own vocabulary, produced by the same code and unchanged (a test compares the strings before
  and after the move): `tool exit <code>`, `no COMPLETED line in its output`, `<n> diagnostic lines could not be
  parsed`, `COMPLETED counts <n> diagnostics, <m> parsed`, `tool exit 1 with no diagnostic`. The `tsc` vocabulary is
  new and closed: `could not start: tsc not found`, `<n> diagnostic lines could not be parsed`, `tool exit <code>`,
  `tool exit 1 with no diagnostic`. `story-ts-map.test.mjs` pins each string of the three vocabularies.
- **Suite-level problems** (amended at the tasks stage, operator answer Q1 (a)): the script check, the coverage check
  and workspace membership are the runner's own checks, not tool output, so their strings go to the suite's
  `problems` (data-model.md "Run result file"), for `desktop` and `dashboard-web` alike: `could not start: no <script> script`, `could not start: typecheck script differs from the runner's fixed
  command`, `could not start: typecheck does not cover <relative path>`, `could not start: not a pnpm workspace package`.
  A tool the runner did not start because such a check failed has no entry; svelte-check's and tsc's vocabularies
  keep tool output only. Order: workspace membership and the script check run before any tool; when either fails no
  tool of the suite runs (`tools` empty). The coverage check runs after the typecheck; when it fails the suite's other
  tools still run and record their entries (data-model.md "Run result file").

**Fixed command** (operator decisions on PLAN-SECURITY-1-001 (a) and PLAN-ARCHITECTURE-1-001 (b)): the runner never
runs or parses the package's typecheck script. Per suite and variant it holds a pair (the package script text it
expects, the argv it runs):

| Suite | Variant | Expected package script | Argv the runner runs |
|---|---|---|---|
| `desktop` | `typecheck` | 016's `typecheck` (its `scripts/typecheck.mjs` wrapper, T044) | `tsc --noEmit -p tsconfig.json --pretty false` |
| `desktop` | `typecheck:full` | 016's `typecheck:full` | `tsc --noEmit -p <016's full tsconfig> --pretty false` |
| `dashboard-web` | `typecheck` | `svelte-check --fail-on-warnings` (017) | `svelte-check --fail-on-warnings --output machine-verbose` |

The exact script texts and the desktop tsconfig names are taken from 016 and 017 at the tasks re-pin and recorded in
R3; R11 sends the 016 lane the precondition, confirmed at T031, that its wrapper runs exactly that `tsc` argv and
filters nothing but the suppression below. The runner reads the script from the worktree's `package.json`: absent,
`could not start: no <script> script`; different from the expected text, `could not start: typecheck script differs
from the runner's fixed command` (2). A tooling test holds each pair's argv equal to the expected script apart from
the machine-output flag (for the wrapper, equal to the `tsc` argv the wrapper's recorded copy in the fixture runs),
and the runner test pins a differing script, a script with `--noCheck`, `--listFilesOnly` or `&&`, and an absent
script as 2. The tool binary is the package's `node_modules/.bin` first, then the root's, as `ms_tool` does.

**Variant** (operator decision on PLAN-CORRECTNESS-1-002 (a)): `desktop` runs the `typecheck:full` variant only when
`apps/desktop/src/main.ts` exists at the phase HEAD (016 adds it in phase 5), else `typecheck`. The flow computes it
once from the phase HEAD (as the leg-only fact, D5) and passes `STORY_TEST_DESKTOP_TYPECHECK`; a hand run judges its
own tree. A fixture that defines both scripts pins both cases.

**Coverage check**: after the typecheck, the runner runs `tsc --showConfig -p <the typecheck's tsconfig>` (for
svelte-check, its `--tsconfig`, default `tsconfig.json`) and requires every `*.ts` file under the suite's test roots in
the worktree (overlaid files included) to be in the resolved `files`; a missing one is 2 with `could not start:
typecheck does not cover <relative path>`. Mission-shell keeps its current fixed flags and gets no coverage check
(SC-003: its entries do not change).

**The suppression** (FR-002 as amended; `desktop` only): a `tsc` diagnostic is suppressed when its code is in the
unresolved set, its message names a module specifier beginning `@spec-kitty/`, and its file is under
`packages/mission-ui/` (repository-relative, after the worktree prefix is removed). A suppressed diagnostic is no
cause of 1 or 2 and is recorded in `tools.typecheck.suppressed` as `{file, code, specifier}`; the log prints
`typecheck: suppressed <n> unresolved @spec-kitty/* diagnostics in packages/mission-ui (FR-002)`. Fixtures pin the
suppressed case, the same specifier in `apps/desktop/src/` (2), another code in `packages/mission-ui/` (2), and
`dashboard-web` and mission-shell, which never suppress.

### D4. The two suites in the runner (FR-002 to FR-005; R4)

- **`desktop`** (root `apps/desktop/package.json`, a workspace member, D2): typecheck (D3, `testRoots:
  [apps/desktop/test]`), then `vitest run --reporter=json --reporter=<story reporter>` in `apps/desktop` (the
  package's own config, its Node project). Result entry `tools.typecheck`, `tools.vitest`.
- **`dashboard-web`** (root `apps/dashboard/web/package.json`, a workspace member, D2): typecheck (`svelte-check`,
  `testRoots: [apps/dashboard/web/test]`); unit leg `vitest run --config vitest.config.ts`; integration leg (below).
  Each `test/e2e/**/*.spec.ts` in the worktree is logged `covered by the typecheck only; runtime assertions did not
  run (dormant e2e, Playwright not run)`; neither vitest config collects it (017's configs; a fixture test fails if
  one does), and Playwright is never started. Result entries `tools.typecheck`, `tools.unit`, `tools.integration`.
- **Integration leg** (FR-004): after overlay, `find test/integration -name '*.test.ts'` in the worktree. None: log
  `integration: skipped: no test/integration/**/*.test.ts` and record `{"skipped":"no integration test file"}`
  (not 2, no problem entry, no build). Some, but `vitest.integration.config.ts` absent: 2 with problem
  `could not start: no vitest.integration.config.ts`. Otherwise the binaries are built with the cargo suite's
  package set, so resolver 2 unifies features as the cargo suite does and the shared target directory is reused:
  `cargo build --locked --offline --workspace --bins --message-format=json`, with `--exclude studio-desktop` when the
  crate is leg-only (D5), in the cargo suite's `CARGO_TARGET_DIR` (017 T066 resolves the binaries from
  `$CARGO_TARGET_DIR/debug/`); a build failure is 2 with its errors recorded as the cargo mapping records them (the integration entry's
  `build_errors`, data-model.md), and the vitest run does not start; after a successful build,
  `vitest run --config vitest.integration.config.ts`, mapped by D3 (zero collected from an existing file: 2,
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

**Not built** (operator decision on PLAN-ARCHITECTURE-1-009 (b); FR-008 kept): whenever the cargo suite excludes a
leg-only `studio-desktop` and neither leg runs, it logs `cargo: studio-desktop is leg-only and was not built in this
run; changes to the root manifests, the lockfile or its path dependencies are judged by CI` (D7 states the gap).

### D6. The opt-in record (FR-010; R6)

`reviews/phase-N/legs.json` = `{"legs": ["e2e-faults", "studio-desktop"]}` (a subset, sorted;
contracts/legs-record.md).

- **Source**: the phase's section of `tasks.md` (approved by the operator at the tasks gate) carries at most one line
  `**Legs**: <leg>[, <leg>]`; no line means no legs. 016's tasks name the legs of each phase there (sent to the hosts
  lane, R11). The orchestrator does not choose legs.
- **Writer**: `.specify/extensions/story/scripts/legs.sh N` (orchestrator, after `route.sh`, before the red commit)
  reads that line from HEAD's `tasks.md`, refuses an unknown leg or a malformed line (exit 2), writes the record and
  commits it alone, signed off: `chore(phase-N): leg opt-in record`; with no line it records `{"legs": []}`. HEAD,
  not the working tree, decides whether a commit is needed (as `route.sh`). It prints the record as JSON.
- **Wiring**: registered as `story-legs` in both `extension.yml` copies (the registry's `manifest_hash` for the story
  extension follows, `sync-check.mjs`); a `legs` step between `route` and `implement` in both `studio-story`
  `workflow.yml` copies, pinned by `studio-story-workflow.test.mjs` (as the route step); in `ocelle-run`'s per-phase
  procedure right after `route.sh`; and in the phase sequence of `docs/development-workflow.md` (Lifecycle diagram and
  its step list).
- **Scope**: `scope-check.sh` gains `legs_record="*/reviews/phase-*/legs.json"`, added to `anchors` (review role) and
  to the implement role's denied list, as `route_record`; `scope-check.test.mjs` pins both.
- **Readers**: `red.sh` reads the record from the red commit's tree; `tdd-check` reads it from HEAD and uses it for
  every run it makes, red commits included (operator decision on PLAN-FRESH-1-004 (a)). A red commit whose tree holds
  a different record (or none) is listed in `tdd-check.json` `legs_differ_at` as information, never a failure. Both
  pass `STORY_TEST_LEGS` (comma-separated) to every run, and the run result records `legs` (FR-010).
- `STORY_TEST_SUITES` may add a leg (hand runs, overrides); `STORY_TEST_ONLY` dropping a leg in `STORY_TEST_LEGS`
  is 2 (014 FR-009). An unknown leg in the record is 2.
- The wording the header and `docs/development-workflow.md` give, for 016 T031 to quote: "A phase opts in to the
  `studio-desktop` and `e2e-faults` legs with a `**Legs**: studio-desktop[, e2e-faults]` line in its `tasks.md`
  section; the orchestrator's `legs.sh N` records it as `reviews/phase-N/legs.json` before the red commit, and the
  record applies to `red.sh` and every `tdd-check` run of the phase."

### D7. The opt-in legs and the never-silent rules (FR-007 to FR-009, FR-020; R7, R8)

- **`studio-desktop` leg** (FR-009 as amended): `xvfb-run` on `PATH` is required in every worktree (absent: 2,
  `could not start: xvfb-run not found`). When the crate is leg-only in this worktree's own tree, or leg-only
  neither at the phase HEAD nor in this tree (an opt-in before the crate is leg-only; full prerequisites, 2 when any
  is missing, pinned on a fixture): `pkg-config --exists webkit2gtk-4.1` (absent: 2, `could not start: webkit2gtk-4.1
  not found`); `apps/desktop/package.json` must define `build:minimal` (else 2, `could not start: no build:minimal
  script`); the `build.frontendDist` directory of `apps/desktop/src-tauri/tauri.conf.json`, resolved inside
  `apps/desktop` (a path outside it is 2), is removed; then `pnpm --config.offline=true
  --config.verify-deps-before-run=false --filter ./apps/desktop --fail-if-no-match run build:minimal` (any non-zero
  exit: 2 with its tail); the bundle check (that directory now holds `index.html`; missing: 2). Then, in every
  worktree, `studio-stub` is built with the integration leg's command (D4: `cargo build --locked --offline
  --workspace --bins --exclude studio-desktop`, shared target; failure: 2), then the cargo pair (`--no-run` JSON build,
  then `--no-fail-fast`) for `-p studio-desktop` under `xvfb-run -a`, mapped by the cargo mapping into its own result
  entry. When the crate is leg-only at the phase HEAD but not in this tree (2-01c): log `studio-desktop: not
  leg-only in this tree; build:minimal and the webkit2gtk check skipped`, then the stub build and the cargo pair.
- **`e2e-faults` leg**: the same prerequisites and skip rule as `studio-desktop` (2-01e), `xvfb-run` included; then
  `xvfb-run -a cargo test -p studio-desktop --features e2e-faults …` as a cargo pair. A `--features` refusal (the
  feature absent in the tree) is a cargo error without a rustc code: 2.
- **Opted in, nothing required** (spec edge case): when a leg runs from `STORY_TEST_LEGS` and its `leg_inputs` list is
  empty, the runner logs `<leg>: opted in, but no changed path required it` and runs the leg; its result counts.
- **Never silent** (FR-008, FR-020): the selection output gains `leg_inputs: {"studio-desktop": [...],
  "e2e-faults": [...]}` from the range: `studio-desktop` lists changed paths under `apps/desktop/src-tauri/**` and
  `apps/desktop/ipc-fixtures/**`; `e2e-faults` lists D8's inputs. The flow passes them (`STORY_TEST_LEG_INPUTS`,
  JSON). The cargo suite is 2 with `cargo: <path>: input of studio-desktop; the studio-desktop leg did not run` when
  the crate is leg-only, neither the `studio-desktop` nor the `e2e-faults` leg ran (the latter builds and tests the
  crate over every target, FR-008), and the list is non-empty (an `e2e-faults`-only fixture pins it); and 2 with
  `cargo: <path>: compiled only with e2e-faults; the e2e-faults leg did not run` whenever the `e2e-faults` list is
  non-empty and that leg did not run, leg-only or not (FR-020; SPEC-3-02). Before the crate is leg-only,
  `ipc-fixtures` selects `cargo`, whose default run tests the crate.
- **CI's regression scope** (operator decision on PLAN-ARCHITECTURE-1-009 (b)): FR-008 names `ipc-fixtures/**` as the
  only input of `studio-desktop` outside its directory. With the crate leg-only and no leg, a change to the root
  `Cargo.toml`, `Cargo.lock`, `.cargo/**`, `rust-toolchain*` or a path dependency of the crate (for example
  `crates/studio-core`) builds every member but `studio-desktop` and can give 0. The flow does not judge that
  regression; 016's active desktop gate in CI does. The runner header, `docs/development-workflow.md` and D5's log
  line say so.

### D8. Recognising inputs of `e2e-faults` (FR-020 as amended; R8)

Read from the range's end commit and the range's diff, independent of `legs.json`; textual and fail-closed (operator
decision on PLAN-SECURITY-1-003 (a)). A changed path under `apps/desktop/src-tauri/` (deleted paths included) is an
input of the `e2e-faults` leg when any holds:

1. it is a `.rs` file, `Cargo.toml` or `build.rs` whose content at the end commit contains the text `e2e-faults`;
2. the range's diff of it adds or removes a line containing `e2e-faults`;
3. it is a `.rs` file of a module whose declaration mentions `e2e-faults` (the declaration line or the attribute lines
   right before it, `cfg`, `cfg_attr` and `#[path]` included), resolved to `<dir>/<name>.rs`, `<dir>/<name>/mod.rs` or
   the `#[path]` target, recursively for files under that module;
4. it is the file of a `[[test]]`, `[[bin]]`, `[[example]]` or `[[bench]]` target whose `required-features` contains
   `e2e-faults` in the crate's `Cargo.toml` at the end commit, or a file of that target's module tree.

No attribute form is excluded (`any(…)` single-arm or not, `cfg_attr`, inline modules, item-level gates and guards
all count through rule 1). Fixtures pin each rule, each of those shapes, a nested module, a deleted gated file and a
file whose only mention was removed (016: `tests/exit_paths.rs` by 1, `src/faults.rs` by 3, `src/lib.rs` with T072's
`compile_error!` guard by 1). The cost is stated in the header and docs: once `src/lib.rs` or `Cargo.toml` mention the
feature, every change to them needs the `e2e-faults` leg (R11 sends this to the hosts lane).

### D9. The flow wiring (FR-008, FR-010; R6)

`common.sh`'s `story_use_selection` carries the new selection keys (`shared_only`, `leg_inputs`) and the flow
variables (`STORY_TEST_SHARED_ONLY`, `STORY_TEST_LEG_INPUTS`, `STORY_TEST_LEGS`, `STORY_TEST_LEG_ONLY`,
`STORY_TEST_DESKTOP_TYPECHECK`) into every run, cleared from the caller's environment like the others (014 D1). Each
variable is wired in the phase that adds its consumer. `red.sh` and `tdd-check.sh` compute the legs, the leg-only
fact and the desktop variant once per invocation. `story-setup.sh` is unchanged: a package installs with the
workspace only when `pnpm-workspace.yaml` lists it; `apps/desktop` is a member through `apps/*`, and
`apps/dashboard/web` is a member only once 017 adds it (R11; D2's membership check fails closed until then).

### D10. Counting on base (FR-011, FR-012, FR-016 for legs; R9, R10)

- **Exit-less records are neutral**: `countBase` skips a suite whose entry is `{"not_run": …}` and, inside a suite
  that gave 2, a tool whose entry is `{"skipped": …}`; neither is refused for "no usable exit" nor counted as a pass
  (they contribute nothing, as in exit-mapping.md). `tdd-check-counted-exit.test.mjs` pins it in the phase that
  introduces each record (phase 3: a `desktop` not-run record beside an accepted `cargo`; phase 4: a `dashboard-web`
  whose `typecheck` and `unit` are accepted and whose integration tool is skipped), with 017's phase 1, 5 and 6
  shapes from T001 (a) and (c2).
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
  a failed `studio-stub` build, and a `--features e2e-faults` refusal when the base lacks the feature (a cargo error,
  no rustc code). These stay 2; the header and `docs/development-workflow.md` say so, and 016's design (feature from
  phase 3, phase 4 base already has it; Tauri tests via the scaffold's items) avoids them, which T031's record
  confirms per phase.

### D11. Docs, spec 014 amendment, sync (FR-014, FR-015, FR-018)

The runner header, `story-config.yml` prose and `docs/development-workflow.md` describe D1–D10. In
`docs/development-workflow.md` the section is "The red/green check: suites, selection and dependencies": its suite
list ("It has four suites", or the count as it stands after 032) names every suite and states the cargo scope per D5;
its shared-input sentence ("runs all four") becomes "runs every path-selected suite, never a leg"; it gains the legs
(D6's quotable wording, D7's prerequisites, the opted-in-nothing-required log, CI's regression scope), the not-run
record (D2), the typecheck suppression (D3) and the counting rules (D10). The Lifecycle section gains the `legs` step
(D6). Spec 014 is amended in place with dated amendment notes (FR-002, FR-005, FR-008, FR-018, US3-10, data model),
as 032 amended it. Every change under `tooling/speckit` reaches its copies (`install.sh`, `sync-check.mjs`).
`research.md`'s mapping table answers FR-018 per item of 016 T031 and 017 T001.

### D12. Cost (SC-004; ci-perf)

No CI job runs the new suites. Selection keeps the cost to phases that change `apps/` or a shared input; a shared
input with the packages absent costs nothing (D2).

- **Per-worktree cost, measured in this mission** (operator decision on PLAN-CI-PERF-1-002 (a)): phase 6 runs the
  `desktop` and `dashboard-web` suites on fixture stand-in packages with the workspace's real `tsc`, `svelte-check`
  and vitest (no stubs), warm, and the integration leg's real build of `studio-dashboard` and `studio-stub` right
  after the cargo suite's `cargo test --workspace --locked --offline --no-run` in the same `CARGO_TARGET_DIR`,
  recording per tool the wall time and, for the build, the units not fresh. The record goes to
  `reviews/phase-6/notes.md`. SC-004 is met for the stand-in packages only; 016 and 017 inherit the targets.
- **Not measurable in the designing environment**: the `studio-desktop` and `e2e-faults` legs need webkit2gtk,
  absent there (Technical Context); their real run is recorded as not run in `reviews/phase-5/notes.md` and research
  R7.
- **CI time**: the mission's additions to `pnpm test:scripts` (the hygiene job: `timeout-minutes: 5`, proof-leg
  `deadline_ms: 480000`, measured 251–327 s in `docs/ci.md`) stay within 20 s on a 4-core runner. Each phase records
  `pnpm test:scripts` wall time before and after in its evidence. Tests share fixture repositories within a file
  (one `before` hook per file, cases on worktrees of it). A case whose cost breaks the budget moves to
  `test:story-flow` with the reason in the test file's header and the phase notes; the real-pnpm argument test (D7)
  and the real-tool measurements are in `test:story-flow` from the start.
- **Over target**: a recorded time above its target (per-worktree or CI) is stated in the phase evidence and raised
  to the operator at that phase's accept gate, who accepts the measured cost or sends the phase back; no target in
  this plan is raised without that decision.

### D13. Carried from spec check 3

- **SPEC-3-01**: 016 phase 6 (T095 changes `apps/desktop/src-tauri/src/faults.rs`, an `e2e-faults` input by D8
  rule 3) must opt in to `studio-desktop` and `e2e-faults`, or its cargo suite is 2 (D7). The spec's User Story 4
  rationale now names phases 3 to 6 (operator decision on PLAN-DOCS-HYGIENE-1-002 (a)). Recorded in research R11's 016
  mapping and sent to the hosts lane.
- **SPEC-3-02**: FR-020 governs (D7); the spec edge case now says so (same decision), and the header and docs say it.
- **SPEC-3-03**: the closing `spec-2-01f` answer row is added to `reviews/spec/check-2-fixes.md` (squad round 1 fix
  pass).

## Project Structure

### Documentation (this feature)

```text
specs/034-apps-story-suites/
├── spec.md  plan.md  research.md  data-model.md  quickstart.md
├── contracts/
│   ├── selection.md      # story-suites.mjs output additions (shared_only, leg_inputs), ownership table
│   ├── legs-record.md    # reviews/phase-N/legs.json, its tasks.md source and legs.sh
│   └── exit-mapping.md   # desktop, dashboard-web, legs rows; problem vocabularies
├── approvals.md  triage.ref  checklists/  reviews/
```

### Source Code (repository root)

```text
tooling/speckit/bin/
├── story-suites.mjs      # SUITES, PACKAGE_SUITES, LEG_SUITES, ownership, shared_only, leg_inputs, legOnly,
│                         # workspaceMember, e2e-faults inputs, countBase neutral records, packageRed
├── story-ts-map.mjs      # new: mapVitest, mapTypecheck (svelte-check, tsc), suppression, problem vocabularies
├── story-test.sh         # desktop, dashboard-web, cargo scope, studio-desktop and e2e-faults legs, header
└── scope-check.sh        # legs_record: anchors and implement denied list
tooling/speckit/extensions/story/
├── extension.yml         # story-legs command
├── story-config.yml      # test_pathspec entries, prose
└── scripts/{common.sh, red.sh, tdd-check.sh, legs.sh (new)}
tooling/speckit/workflows/studio-story/workflow.yml   # legs step after route
.specify/extensions/story/…, .specify/workflows/studio-story/workflow.yml   # synced copies
.specify/extensions/.registry                       # story manifest_hash
.claude/skills/ocelle-run/SKILL.md                  # legs.sh after route.sh
tooling/speckit/test/
├── story-suites.test.mjs, story-test-exit.test.mjs, story-ts-map.test.mjs (new), story-legs.test.mjs (new),
│   tdd-check-counted-exit.test.mjs, scope-check.test.mjs, studio-story-workflow.test.mjs,
│   story-test-lists.test.mjs, story-test-fixtures.test.mjs (story-flow: real pnpm, real-tool measurement)
└── fixtures/apps-desktop/, fixtures/apps-dashboard-web/, fixtures/studio-desktop-crate/ (new)
docs/development-workflow.md
specs/014-story-test-ts-suites/{spec.md, data-model.md, contracts/*.md}   # amendments
package.json                                    # test:scripts / test:story-flow lists only
```

## Phasing (input to /speckit-tasks)

Every phase of this mission changes `tooling/speckit/` (a shared input), so its own runs select every id in `SUITES`
as the phase's HEAD tooling has it; no phase has a `Legs` line.

1. **One TypeScript mapping and `problems[]`** (US5, #152): D3's module for mission-shell only (extraction, unchanged
   results, the vitest problem strings, svelte-check's vocabulary pinned). Red: `story-ts-map.test.mjs` on recorded
   output, `story-test-exit` zero-tests case. Own runs select `node`, `contract`, `cargo`, `mission-shell`,
   `mission-ui` and give what they give on `main` (no new id).
2. **Selection groundwork**: `LEG_SUITES`, `PACKAGE_SUITES` (empty), `shared_only`, `legOnly` (D5), `leg_inputs`
   (D7), D8, `workspaceMember` (D2). No id joins `SUITES`. Red: `story-suites.test.mjs`. Own runs as phase 1.
3. **`desktop` suite** (US1): `desktop` joins `SUITES`, `PACKAGE_SUITES` and the runner's `KNOWN`; its ownership
   rows and `test_pathspec` entry (D1); D2 runner side and membership; D3 `tsc` (fixed command, variant, coverage,
   suppression); D4 desktop; D9 wiring of `STORY_TEST_SHARED_ONLY` and `STORY_TEST_DESKTOP_TYPECHECK`; D10's neutral
   not-run record. Red: runner fixtures with stub tools; `tdd-check-counted-exit` not-run case. Own runs: `desktop`
   is a not-run record (package absent, shared input only); the exit is the other suites'.
4. **`dashboard-web` suite** (US2 runner part, US3): `dashboard-web` joins `SUITES`, `PACKAGE_SUITES` and `KNOWN`;
   its ownership rows (`apps/dashboard/fixtures/**` with `cargo`) and `test_pathspec` entry; D4 dashboard,
   integration leg (workspace build), e2e log; D10's neutral skipped tool. Red: runner fixtures, the T001 (c2) run
   list, `tdd-check-counted-exit` skipped-tool case. Own runs: `desktop` and `dashboard-web` are not-run records.
5. **Cargo scope and legs** (US4): D5 (scope, not-built log), D6 (`legs.sh`, `story-legs`, workflow `legs` step,
   ocelle-run step, scope-check `legs_record`), D7, D9 leg variables; `studio-desktop` and `e2e-faults` join `KNOWN`
   (never `SUITES`). Red: `story-legs.test.mjs` (record, tasks.md source, `legs_differ_at` information),
   `scope-check.test.mjs`, `studio-story-workflow.test.mjs`, runner fixtures with stub `cargo`, `pkg-config`,
   `xvfb-run` and an option-checking `pnpm`, the neither-leg-only, e2e-faults-only and opted-in-nothing-required
   fixtures; the real-pnpm argument test in `test:story-flow`. Own runs: `cargo` runs every member (the crate is not
   leg-only on `main`); no leg runs. The real legs are recorded as not run in `reviews/phase-5/notes.md`.
6. **Counting on base, docs and cost** (US2, US4): D10 (FR-011, FR-012, FR-016 per leg), D11, D12 measurement, D13,
   the FR-018 mapping. Red: `tdd-check-counted-exit` fixtures for FR-011, FR-012 and FR-016 per leg (accepted and
   refused cases). Own runs as phase 4. Evidence: `reviews/phase-6/notes.md` holds D12's measurements.

## Complexity Tracking

No violations.
