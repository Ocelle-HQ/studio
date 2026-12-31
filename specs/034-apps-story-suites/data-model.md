# Data model: Story test suites for apps/* and the desktop cargo legs

Extends `specs/014-story-test-ts-suites/data-model.md` (and 032's additions). Only the changes are listed.

## Suite

| Id | Selected by | Root | Tools (result entry keys) |
|---|---|---|---|
| `desktop` | paths (D1) | `apps/desktop/package.json`, a pnpm workspace member | `typecheck`, `vitest` |
| `dashboard-web` | paths (D1) | `apps/dashboard/web/package.json`, a pnpm workspace member | `typecheck`, `unit`, `integration` |
| `studio-desktop` | opt-in only (`legs.json`, `STORY_TEST_SUITES`) | `apps/desktop/src-tauri/Cargo.toml` | cargo entry shape |
| `e2e-faults` | opt-in only | same | cargo entry shape |

## Selection output (story-suites.mjs)

Adds to 014/032's object:

- `shared_only: string[]` — suites of `PACKAGE_SUITES` in `suites` selected by a shared input only (no owned path;
  FR-007 fixtures count as owned).
- `leg_inputs: {"studio-desktop": string[], "e2e-faults": string[]}` — changed paths that are inputs of the crate
  (`apps/desktop/src-tauri/**`, `apps/desktop/ipc-fixtures/**`) and changed paths that are inputs of the feature
  (plan D8: content or diff mentions `e2e-faults`, a module declared under a mention, a target with
  `required-features`), from the range's end commit and diff.

`LEG_SUITES` are never in `suites`.

## Runner environment (flow variables, cleared from the caller like 014's)

| Variable | Meaning |
|---|---|
| `STORY_TEST_SHARED_ONLY` | newline-separated suites from `shared_only` |
| `STORY_TEST_LEG_INPUTS` | JSON of `leg_inputs` |
| `STORY_TEST_LEGS` | comma-separated legs from `legs.json`; set, even empty, in a flow run |
| `STORY_TEST_LEG_ONLY` | `studio-desktop` or empty: the phase HEAD's fact; unset in a hand run (the runner judges its own tree) |
| `STORY_TEST_DESKTOP_TYPECHECK` | `typecheck` or `typecheck:full`: `typecheck:full` when `apps/desktop/src/main.ts` exists at the phase HEAD; unset in a hand run (the runner judges its own tree) |

## Run result file

- `suites.desktop`: `{exit, problems?, tools: {typecheck?: T, vitest?: V}}`; `suites["dashboard-web"]`: `{exit,
  problems?, tools: {typecheck?: T, unit?: V, integration?: V | {"skipped": "no integration test file"}}}`.
- Suite-level `problems?: string[]` (amended at the tasks stage, operator answer Q1 (a)): the runner's own checks
  around the tools, which are not tool output, go here: the typecheck script check, the coverage check and workspace
  membership (plan D2, D3). A suite-level problem makes the suite 2. Workspace membership and the script check run
  before any tool: when either fails, no tool of the suite runs and `tools` is empty. The coverage check runs after
  the typecheck; when it fails, the suite's other tools (vitest, unit, integration with its build) still run and
  record their entries.
- `dashboard-web` `integration` when it ran: `V` plus `build_errors?` (the cargo entry's `build_errors[]` shape,
  `{code, files, targets}`, plan D4) when the binary build failed; then the vitest run does not start and `V` holds
  `exit: 2`, `files: []`, `outside: []`, `unhandled: 0` and `problems: ["could not start: integration binaries did
  not build"]`.
- A not-run suite (FR-019): `{"not_run": "package absent"}`, no `exit`. A skipped tool has no `exit` either. Both
  are neutral: they add nothing to the run's exit and `countBase` neither refuses nor counts them (plan D10).
- `V` (every vitest tool, mission-shell `logic` included): 014's `{exit, unhandled, files, outside}` plus
  `problems?: string[]`.
- `T`: `{exit, tool: "tsc" | "svelte-check", variant?: "typecheck" | "typecheck:full", files, outside,
  suppressed?: [{file, code, specifier}], problems?}`. `suppressed` (desktop only, FR-002's named exception) lists each
  suppressed diagnostic with its repository-relative file under `packages/mission-ui/`, its `TS<code>` and its
  `@spec-kitty/*` specifier; absent when none. svelte-check's entry is unchanged.
- `suites["studio-desktop"]`, `suites["e2e-faults"]`: the cargo entry shape plus `prerequisites: {webkit2gtk,
  build_minimal, bundle, stub_build, xvfb_run}` each `"ok" | "missing" | "failed" | "skipped"`, and `problems?`.
- Top level: `legs: string[]`, `leg_only: boolean`, `leg_only_source: "phase-head" | "worktree"`.

## Problem entry

A string beginning with the fixed text of its cause, optionally followed by `: <detail>` (no absolute path). Three
closed vocabularies (plan D3, contracts/exit-mapping.md):

- **vitest tools** (FR-013): `no tests ran`, `no report`, `could not start`, `tool exit <code>`,
  `report could not be parsed`.
- **svelte-check** (unchanged): `tool exit <code>`, `no COMPLETED line in its output`, `<n> diagnostic lines could not
  be parsed`, `COMPLETED counts <n> diagnostics, <m> parsed`, `tool exit 1 with no diagnostic`.
- **tsc** (new): `could not start: tsc not found`, `<n> diagnostic lines could not be parsed`, `tool exit <code>`,
  `tool exit 1 with no diagnostic`.
- **suite level** (`desktop`, `dashboard-web`; amended, Q1 (a)): `could not start: no <script> script`, `could not start: typecheck script differs from the runner's fixed
  command`, `could not start: typecheck does not cover <relative path>`, `could not start: not a pnpm workspace package`. The same entry shape as a tool's
  problem, in the suite's `problems`.

Leg causes use `could not start: <detail>` (for example `webkit2gtk-4.1 not found`, `xvfb-run not found`, `no build:minimal script`).

## tdd-check.json

`final_tests_on_base_reason` may name `packageRed (<suite>)` and `compileRed (<leg>)`. New top-level `legs` (from
HEAD's record, applied to every run) and `legs_differ_at: string[]` (red commits whose tree holds a different record
or none; information only, never a failure).

## Leg opt-in record

See contracts/legs-record.md.
