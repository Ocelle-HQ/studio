# Implementation Plan: Typed Studio preferences, tool status and host capabilities

**Branch**: `claude/030-tool-vocabulary` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/030-tool-vocabulary/spec.md` (approved 2026-12-30, `approvals.md`)

## Summary

Define one Studio-owned settings vocabulary (capabilities, tool observations and inventory, preferences snapshot
and patch, request envelope and results, intent payloads) as a cross-runtime contract (constitution III). It has
four parts:

- The contract document and one fixture set under `contracts/studio/settings/`.
- A Rust module in `crates/studio-core`.
- TypeScript types and pure functions next to the existing contract types in `packages/mission-ui/src/contract/`.
- The new optional `ShellHost` members with guarded entry points, a late-result helper and a fixture host in
  `packages/mission-shell`.

Each fixture file states its input and its expected outcome: a canonical form, or an error code and path, plus the
expected derived values. Both runtimes' tests walk the same fixture directory, so a field renamed on one side, or a
fixture changed without its expectation, fails. Nothing here performs I/O, spawns a process, persists or wires a
host.

**Operator decision at the spec gate (recorded here as the spec-gate answer to SPEC-3-01, option A,
`approvals.md` 2026-12-30T12:32:46Z):** resolving capabilities is **not** a host request in the sense of FR-025 and
FR-029:

- no request envelope, no result document and no late-result subject;
- the `capabilities` member answers a bare capability document (or a promise of one);
- the guarded entry point decodes it or falls back to the empty set (FR-010);
- FR-025 and FR-029 apply only to the six entry points of FR-028.

The check-3 notes SPEC-3-02 to SPEC-3-07 are settled by D7 to D11 below.

## Technical Context

**Language/Version**: Rust (workspace toolchain, edition from the workspace); TypeScript 5 in the pnpm workspace
(Svelte 5 shell, Lit screens).

**Primary Dependencies**: Rust: `serde_json` only (already a `studio-core` dependency, with `preserve_order`). No
new crate and no new dependency on either side.

**Storage**: N/A (persistence is #75).

**Testing**:
- Rust: `cargo test -p studio-core` with integration tests in `crates/studio-core/tests/`, so red commits hold only
  tests (constitution VIII).
- TypeScript: the mission-shell `logic` vitest project (Node), which CI already runs
  (`pnpm --filter @moes-media/mission-shell test:logic`).
- No new CI job, gate or workflow step (keep CI lean).

**Target Platform**: Host-neutral library code: the desktop and dashboard hosts (missions 016 and 017) and the
fixture stories adopt it later.

**Project Type**: Shared contract and libraries inside the existing monorepo.

**Performance Goals**: N/A (small documents; decode is linear in input size).

**Constraints**:
- No I/O in `packages/*/src` (`pnpm lint:no-io`); fixture JSON enters the shell only through the `./testing` entry.
- No change to `contracts/spec-kitty/`, `contracts/fixtures/` or the generated contract files.
- `cargo fmt --check` and `cargo clippy --workspace --all-targets -D warnings` stay clean.

**Scale/Scope**: 4 tools, 8 capability names, 7 preference fields, 6 intents, 6 entry points, around 45 fixtures.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I Screens perform no I/O | The TypeScript vocabulary is types and pure functions. Screens (mission 029) receive decoded data as properties and send the `studio-` intents of FR-027 as bubbling, composed CustomEvents. Fixture JSON is reachable only from `@moes-media/mission-shell/testing` (D12), and a logic test checks that the public entries do not reach it. | Pass |
| II Explicit host and app boundaries | No I/O moves. The `ShellHost` members are declared and guarded in the shell; hosts implement them later in `apps/*` and `crates/*`. The Rust module is pure (no process, socket or file access). **Not architectural:** no responsibility crosses the screen, shell, host or core boundary. No new crate. No new dependency between units: `mission-shell` → `mission-ui` already exists; `studio-core` gains a module (D5). | Pass |
| III Rust and frontend contracts stay compatible | Every document type is defined on both sides in the same change set. Parity tests in both runtimes walk one fixture directory. Built-in controls prove that a renamed field and a changed fixture fail (D13). Intent names and payload ownership are in the contract document. | Pass |
| IV Accessibility, keyboard and visual regression | No element or screen in this mission. | N/A |
| V Ocelle design-system conventions | No UI. | N/A |
| VI Naming | New intents use the `studio-` prefix (FR-027). The new Rust module is `studio_core::settings`. New TypeScript exports use Studio naming. Existing `sk-` names are untouched. | Pass |
| VII Public-repository hygiene | Fixtures use synthetic, non-personal locations (`/usr/bin/git`, `C:\Program Files\Git\bin\git.exe`, `\\tools.example\share\git.exe`), synthetic project ids (`project-example-1`) and fixed RFC 3339 times. No home, user or temporary paths. | Pass |
| VIII Test-first, evidence-based acceptance | Phases 2 to 4 open with a red commit of tests only (Rust tests in `tests/`). Phase 1 is data and documentation with no behaviour: it is `tdd-exempt` kind `no-behaviour`, and phases 2 and 3 pin it. The run reports which suites ran (#69: mission-shell browser tests are dormant and are not relied on). | Pass |
| IX Independent review; the operator decides | The spec-gate answer SPEC-3-01 = A is recorded above. Forks the squad raises go to the operator. | Pass |
| X Signed-off, conventional commits | DCO, conventional commits. | Pass |

Re-check after design: unchanged (the design adds no I/O, no crate and no dependency edge).

## Design decisions

The reasoning and the rejected alternatives are in [research.md](research.md); the fields are in
[data-model.md](data-model.md), and the wire rules in [contracts/settings-vocabulary.md](contracts/settings-vocabulary.md).

- **D1 Contract home (FR-001, FR-003, FR-004).**
  - `contracts/studio/settings/README.md` is the contract document. It holds:
    - the field ownership table, tool table, capability names, intents table and entry-point table;
    - the error codes, check order, canonical form and fixture format.
    It is a copy of `contracts/settings-vocabulary.md` of this feature, kept in step.
  - `contracts/studio/settings/fixtures/*.json` is the fixture set.
  - The directory is a sibling of `contracts/spec-kitty/` and `contracts/fixtures/`, so no Studio document extends
    the vendored Mission Status material.
  - Phase 1 checks that `pnpm contract:check` and `npm run hygiene` stay green with the new directory (the contract
    gate scans `contracts/spec-kitty/` and `contracts/fixtures/` only).
- **D2 Hand-written types on both sides, pinned by fixtures (assumption in spec).**
  - There is no JSON Schema and no code generator. The fixture set is the single shared source; the parity tests are
    the enforcement.
  - A schema generator (openapi-typescript, ts-rs, typify) would add a toolchain and a gate for 7 small document types.
- **D3 Decoders over generic JSON with deterministic errors (FR-005, FR-024).**
  - Both runtimes decode from a generic JSON value (`serde_json::Value`, the parsed JS value) with hand-written
    decoders. Each decoder returns either the typed value or the first error as `{ code, path }`, where `path` is a
    JSON Pointer.
  - The check order is fixed and documented (contract § Decode order): the object shape, then unknown keys (the
    lexicographically smallest unknown key is reported), then the known fields in the data-model order, arrays by
    index. Patches use the FR-024 order on top.
  - serde derive is not used to decode, because `deny_unknown_fields` messages are not codes and are not the same as
    the TypeScript side's.
- **D4 Canonical form (FR-003).**
  - A value re-encodes to JSON with object keys sorted by code point, no insignificant whitespace, optional absent
    fields omitted and `null` never emitted.
  - The patch canonical form always emits both `set` (an object, possibly empty) and `reset` (a list, possibly
    empty), which settles SPEC-3-05.
  - Rust sorts explicitly when writing, because `serde_json` has `preserve_order` on.
  - Parity compares the canonical string of the decoded value with the canonical string of the fixture's
    `expect.canonical`.
- **D5 Rust home: `crates/studio-core/src/settings/`.**
  - A pure module, re-exported as `studio_core::settings`. Files: `mod.rs`, `capabilities.rs`, `tools.rs`,
    `prefs.rs`, `envelope.rs` (envelope, results, intent payloads), `decode.rs` (error type, pointer, helpers),
    `canonical.rs`, `health.rs` (the FR-016 mapping from `CoreStatus`).
  - It holds no I/O and does not touch `discovery.rs` or `status.rs`.
  - Tests: `crates/studio-core/tests/settings_parity.rs` (fixtures, controls) and
    `crates/studio-core/tests/settings_health.rs` (every FR-016 row and every `SupervisionState` ×
    `DegradedReason` combination).
  - A new crate is rejected: it would add a crate to the checks for no boundary gain (research R3).
- **D6 TypeScript home: `packages/mission-ui/src/contract/settings/`.**
  - Files: `types.ts`, `decode.ts`, `canonical.ts`, `rules.ts` (`offerAction`, `viewingImpact`, `inventoryTotals`,
    `isAbsoluteLocation`).
  - They are exported from `@moes-media/mission-ui`, as screens consume them (constitution I). Pure, no I/O.
  - The parity tests live in the mission-shell `logic` project (`test/logic/settings-parity.test.ts`), because the
    mission-ui vitest projects run in browser mode and are not in CI. The logic project already imports values from
    `@moes-media/mission-ui`.
- **D7 Result validation at the shell boundary (SPEC-3-02, SPEC-3-06).**
  - Each guarded entry point turns any answer that does not decode, does not validate, or does not echo the request
    envelope it issued into `malformed-answer`.
  - Echo checks: the request identity must equal the issued one, and the project identity must equal the issued
    binding.
  - For a snapshot result, the snapshot's `project.projectId` (when a project scope is present) must equal the
    echoed project identity, and a snapshot with a project scope must not arrive under a binding of none. Fixtures
    pin both (SPEC-3-02).
  - Codes the host may send: `host-failed`; `cancelled` (browse only); the FR-024 patch codes (apply only). A result
    carrying `capability-missing`, `not-available`, `malformed-answer` or `stale`, which are the shell's own codes,
    is itself `malformed-answer`.
  - A thrown or rejected call is `host-failed`.
- **D8 Who validates a patch on apply (SPEC-3-03).**
  - The apply entry point checks in this order:
    1. capability (`capability-missing`);
    2. member presence (`not-available`);
    3. shell-side patch validation (the FR-024 code, and the host is not called);
    4. the host call.
  - The host stays authoritative for storage (#75) and may still answer an FR-024 code, for example when the open
    project changed.
- **D9 Intent payloads (SPEC-3-04).**
  - The CustomEvent `detail` of a `studio-` intent is the screen-filled part only, with `schemaVersion: 1` filled by
    the screen. The shell adds the envelope and, for a project-scope patch, the patch's own `projectId` (FR-027).
  - Both runtimes provide `decodeIntentPayload(name, value)` with the codes `invalid-value`, `unknown-field` and
    `unknown-tool` (and `malformed-patch` for the patch intent, whose detail is a patch without `projectId`).
    Fixtures pin one valid and at least one invalid payload per intent that has a payload.
  - Mapping intents to entry points stays with mission 029.
- **D10 Patch keys (SPEC-3-05).**
  - `set` and `reset` are both optional on input, and at least one must be non-empty (otherwise `malformed-patch`).
  - A duplicate field name in `reset` is `invalid-value`.
  - The canonical form emits both (D4), with `reset` in input order.
- **D11 Shared expected outputs for derived functions (SPEC-3-07).**
  - Each inventory or observation fixture may carry `expect.derived`:
    - `totals`;
    - `impact` per tool id;
    - `offer`, the offered action list per tool id, for each capability fixture named in `expect.derived.offerWith`.
  - Both runtimes compute and compare these, so `offerAction`, `viewingImpact` and `inventoryTotals` cannot drift.
- **D12 Shell surface (FR-010, FR-025 to FR-030).**
  - `packages/mission-shell/src/core/host.ts` gains seven optional `ShellHost` members:
    - `capabilities?()`, whose answer is not wrapped (operator answer A);
    - `readPreferences?(envelope)`;
    - `applyPreferencesPatch?(envelope, patch)`;
    - `readToolInventory?(envelope)`;
    - `testTool?(envelope, request)`;
    - `browseExecutable?(envelope, request)`;
    - `rescanTools?(envelope)`.
  - Each has a guarded entry point (`safeCapabilities`, `safeReadPreferences`, …) that follows the existing pattern:
    it guards only the host call, logs nothing, and answers a typed `SettingsResult<T>`.
  - The existing members, wrappers and call sites are unchanged.
  - `packages/mission-shell/src/core/late-results.ts` holds the FR-026 helper: `createLateResults({ nextId })` with
    `issue(subject, binding)` → envelope and `accept(subject, result, currentProject)` → boolean. The request-id source is
    injectable (default: a counter, `r1`, `r2`, …), so there is no time or randomness.
  - `packages/mission-shell/src/testing.ts` exports `settingsFixtures` (the named examples, by JSON import) and
    `createSettingsFixtureHost(options)`, which supplies any capability set and answers from fixtures (FR-011).
  - A logic test checks that `src/index.ts` and `src/shell.ts` of mission-shell, and `src/index.ts` of mission-ui, do
    not reach `contracts/studio/settings/fixtures` through their imports (FR-007).
- **D13 Controls (FR-006, SC-002).**
  - Both parity suites include control tests that run on every run:
    - one renames a key in an in-memory copy of a valid fixture and asserts that the decode fails with
      `unknown-field` at the renamed key's pointer;
    - one changes a value without changing `expect` and asserts that the comparison fails with a message naming the
      fixture file and the pointer.
  - The quickstart also documents the manual control (rename a field in one runtime's decoder and watch that
    runtime's parity test fail), which the PR demonstrates.
- **D14 Health mapping (FR-016).** `studio_core::settings::health::mission_status_health(&CoreStatus) ->
  (Availability, Option<Reason>)`. It matches on `degraded` first, then `state`, as in the FR-016 table. It leaves
  `CoreStatus`, `SupervisionState`, `DegradedReason`, `ServiceMissing` and `MissingReason` unchanged.

## Consumer surface for mission 029: changes from the spec

None. The plan adds nothing to the approved table and removes nothing; it names the TypeScript entry points 029
will import: `@moes-media/mission-ui` (types, decoders, `offerAction`, `viewingImpact`, `inventoryTotals`) and
`@moes-media/mission-shell` (`ShellHost` members, `safe*` entry points, `createLateResults`),
`@moes-media/mission-shell/testing` (`settingsFixtures`, `createSettingsFixtureHost`). Test per row (SC-006):

| Row | Test |
|---|---|
| Mount settings actions by host | `test/logic/host-settings.test.ts` › capabilities (absent, throwing, malformed, each fixture set) |
| Hide controls in dashboard mode | `settings-parity` derived `offer` for `dashboard` + `dashboard-fixtures-carry-no-paths-or-mutations` (both runtimes) |
| Rows, totals, last scan | `settings-parity` inventory fixtures + derived `totals` (both runtimes) |
| Empty, pending, partial, permission-denied, untested | fixtures `inventory-empty`, `inventory-running`, `inventory-partial`, `observation-permission-denied`, `observation-untested` (both runtimes) |
| Missing service vs incompatible CLI vs optional CLI | fixtures `degraded`, `optional-only` + derived `impact`; `settings_health.rs` |
| Automatic vs custom path, apply, reset, scope | patch fixtures + `host-settings.test.ts` › apply order (D8) |
| Test, browse, stale results | `test/logic/late-results.test.ts` (US5 scenarios 1, 2, 5, 7 to 9) + `host-settings.test.ts` › echo checks (D7) |
| Setup guidance and Diagnostics links | intent payload fixtures for `studio-open-setup-guidance`, `studio-open-diagnostics`; derived `offer` keeps navigation actions with the empty set |
| Fixture stories for both hosts | `host-settings.test.ts` › `createSettingsFixtureHost` with each set; fixture-boundary test (FR-007) |

## Project Structure

### Documentation (this feature)

```text
specs/030-tool-vocabulary/
├── spec.md
├── plan.md                         # this file
├── research.md                     # Phase 0
├── data-model.md                   # Phase 1
├── contracts/settings-vocabulary.md  # Phase 1 (copied to contracts/studio/settings/README.md in phase 1 of tasks)
├── quickstart.md                   # Phase 1
└── tasks.md                        # /speckit-tasks
```

### Source Code (repository root)

```text
contracts/studio/settings/
├── README.md                       # contract document (D1)
└── fixtures/*.json                 # one file per fixture (contract § Fixture format)

crates/studio-core/
├── src/lib.rs                      # + pub mod settings
├── src/settings/{mod,capabilities,tools,prefs,envelope,decode,canonical,health}.rs
└── tests/{settings_parity,settings_health}.rs

packages/mission-ui/src/
├── contract/settings/{types,decode,canonical,rules}.ts
└── index.ts                        # + exports

packages/mission-shell/
├── src/core/host.ts                # + optional members and guarded entry points
├── src/core/late-results.ts        # FR-026 helper
├── src/testing.ts                  # + settingsFixtures, createSettingsFixtureHost
├── src/client/settings-fixture.ts  # fixture host (JSON imports), reached only from testing.ts
└── test/logic/{settings-parity,host-settings,late-results,settings-boundary}.test.ts
```

**Structure Decision**: Existing units only. The contract lives in `contracts/studio/`, the Rust side in
`studio-core`, the screen-facing TypeScript in `mission-ui`'s contract folder, and the host seam in
`mission-shell/core`.

## Phases

1. **Phase 1: contract document and fixture set** (FR-001, FR-003, FR-004, FR-011, FR-020, FR-022 fixtures,
   FR-024 fixtures). `contracts/studio/settings/**` only. `tdd-exempt` kind `no-behaviour` (data and
   documentation; pinned by phases 2 and 3). It checks that `pnpm contract:check` and hygiene stay green.
2. **Phase 2: Rust vocabulary** (FR-002, FR-005, FR-006, FR-008, FR-012 to FR-019, FR-021 to FR-024, FR-029 result
   shapes, D3, D4, D9 to D11, D13, D14). `crates/studio-core/**` only. Red: `tests/settings_parity.rs` and
   `tests/settings_health.rs`. Checks: `cargo fmt --all --check`, `cargo clippy --workspace --all-targets -- -D
   warnings`, `cargo test -p studio-core`.
3. **Phase 3: TypeScript vocabulary** (the same FRs on the TypeScript side). `packages/mission-ui/src/contract/settings/**`,
   `packages/mission-ui/src/index.ts`, `packages/mission-shell/test/logic/settings-parity.test.ts`. Red: the parity
   test. Checks: mission-shell `test:logic`, `typecheck` of both packages, `pnpm lint:no-io`, `pnpm lint`.
4. **Phase 4: shell host surface** (FR-007, FR-009, FR-010, FR-011, FR-025 to FR-030, D7, D8, D12).
   `packages/mission-shell/src/core/{host,late-results}.ts`, `src/testing.ts`, `src/client/settings-fixture.ts`,
   `test/logic/{host-settings,late-results,settings-boundary}.test.ts`. Red: those three tests. Checks: as phase 3,
   and every pre-existing mission-shell logic test passes unchanged (SC-003).

Routing is by `route.sh` from each phase's paths. Phase 2 is all Rust; phases 1, 3 and 4 have no landed specialist.

## Complexity Tracking

No violations.

| Fork | Decision |
|---|---|
| SPEC-3-01 capabilities and the envelope | Operator, spec gate: A, not a host request (bare document, empty-set fallback) |
