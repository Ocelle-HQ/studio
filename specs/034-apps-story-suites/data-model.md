# Data model: Story test suites for apps/* and the desktop cargo legs

Extends `specs/014-story-test-ts-suites/data-model.md` (and 032's additions). Only the changes are listed.

## Suite

| Id | Selected by | Root | Tools (result entry keys) |
|---|---|---|---|
| `desktop` | paths (D1) | `apps/desktop/package.json` | `typecheck`, `vitest` |
| `dashboard-web` | paths (D1) | `apps/dashboard/web/package.json` | `typecheck`, `unit`, `integration` |
| `studio-desktop` | opt-in only (`legs.json`, `STORY_TEST_SUITES`) | `apps/desktop/src-tauri/Cargo.toml` | cargo entry shape |
| `e2e-faults` | opt-in only | same | cargo entry shape |

## Selection output (story-suites.mjs)

Adds to 014/032's object:

- `shared_only: string[]` — suites in `suites` selected by a shared input only (no owned path; FR-007 fixtures count
  as owned).
- `leg_inputs: {"studio-desktop": string[], "e2e-faults": string[]}` — changed paths that are inputs of the crate
  (`apps/desktop/src-tauri/**`, `apps/desktop/ipc-fixtures/**`) and changed `.rs` files only the feature compiles
  (plan D8), from the range's end commit.

`LEG_SUITES` are never in `suites`.

## Runner environment (flow variables, cleared from the caller like 014's)

| Variable | Meaning |
|---|---|
| `STORY_TEST_SHARED_ONLY` | newline-separated suites from `shared_only` |
| `STORY_TEST_LEG_INPUTS` | JSON of `leg_inputs` |
| `STORY_TEST_LEGS` | comma-separated legs from `legs.json`; set, even empty, in a flow run |
| `STORY_TEST_LEG_ONLY` | `studio-desktop` or empty: the phase HEAD's fact; unset in a hand run (the runner judges its own tree) |

## Run result file

- `suites.desktop`: `{exit, tools: {typecheck: T, vitest: V}}`; `suites["dashboard-web"]`: `{exit, tools:
  {typecheck: T, unit: V, integration: V | {"skipped": "no integration test file"}}}`.
- A not-run suite (FR-019): `{"not_run": "package absent"}`, no `exit`.
- `V` (every vitest tool, mission-shell `logic` included): 014's `{exit, unhandled, files, outside}` plus
  `problems?: string[]`.
- `T`: `{exit, tool: "tsc" | "svelte-check", files, outside, problems?}` (svelte-check's entry unchanged).
- `suites["studio-desktop"]`, `suites["e2e-faults"]`: the cargo entry shape plus `prerequisites: {webkit2gtk,
  build_minimal, bundle, xvfb_run}` each `"ok" | "missing" | "failed" | "skipped"`, and `problems?`.
- Top level: `legs: string[]`, `leg_only: boolean`, `leg_only_source: "phase-head" | "worktree"`.

## Problem entry

A string beginning with one of `no tests ran`, `no report`, `could not start`, `tool exit <code>`,
`report could not be parsed`, optionally followed by `: <detail>` (no absolute path).

## tdd-check.json

`final_tests_on_base_reason` may name `packageRed (<suite>)` and `compileRed (<leg>)`; `problems` may contain
`leg opt-in record differs at red commit <sha>`. New top-level `legs` (from HEAD's record).

## Leg opt-in record

See contracts/legs-record.md.
