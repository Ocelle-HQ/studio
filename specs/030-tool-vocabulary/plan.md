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
- The new optional `ShellHost` members (declared in `src/core/host.ts`), their guarded entry points (in a new
  `src/settings/` module), a late-result helper and a fixture host in `packages/mission-shell`.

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
  (`pnpm --filter @moes-media/mission-shell test:logic`). Node code reaches the mission-ui settings modules only by
  the deep path `@moes-media/mission-ui/src/contract/settings/index` (D6).
- Not run: the mission-ui package-wide `typecheck` (dormant gate `typecheck`, TS2307 on `@spec-kitty/elements` at the
  base, #9 to #14), the mission-shell browser `unit` project and the mission-ui vitest projects (#69). Each is
  reported as not run.
- No new CI job, gate or workflow step (keep CI lean).

**Target Platform**: Host-neutral library code: the desktop and dashboard hosts (missions 016 and 017) and the
fixture stories adopt it later.

**Project Type**: Shared contract and libraries inside the existing monorepo.

**Performance Goals**: N/A (small documents; decode is linear in input size).

**Constraints**:
- No I/O in `packages/*/src` (`pnpm lint:no-io`); fixture JSON enters the shell only through the `./testing` entry.
- Data-driven gate (`pnpm lint:data-driven`, required in CI): every settings literal (tool ids, availability and
  scan values, reasons, codes, capability and action names, intent and subject names) is spelled only in
  `packages/mission-ui/src/contract/settings/`, which the allow-list already covers (`**/src/contract/**`). Shell
  sources use these as types or as exported constants. The allow-list is not widened.
- Shell layering (`eslint.config.mjs`): `src/{core,controller,intents}/**` import mission-ui as types only, so no
  runtime settings code lives there (D12).
- No change to `contracts/spec-kitty/`, `contracts/fixtures/` or the generated contract files.
- `cargo fmt --check` and `cargo clippy --workspace --all-targets -D warnings` stay clean.

**Scale/Scope**: 4 tools, 8 capability names, 7 preference fields, 6 intents, 6 entry points, around 120 fixtures.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I Screens perform no I/O | The TypeScript vocabulary is types and pure functions. Screens (mission 029) receive decoded data as properties and send the `studio-` intents of FR-027 as bubbling, composed CustomEvents. Fixture JSON is reachable only from `@moes-media/mission-shell/testing` (D12): the boundary lint covers the new fixture paths, and a logic test with a positive control checks that the public entries do not reach them. | Pass |
| II Explicit host and app boundaries | No I/O moves. The `ShellHost` members are declared in `src/core/host.ts` with type-only mission-ui imports; their guarded entry points live in `src/settings/`, outside the layering-restricted `core`, `controller` and `intents` folders, so the existing shell-layering rule holds unchanged (D12). Hosts implement the members later in `apps/*` and `crates/*`, and must enforce their own capabilities (FR-030). The Rust module is pure (no process, socket or file access). **Not architectural:** no responsibility crosses the screen, shell, host or core boundary. No new crate. No new dependency between units: `mission-shell` → `mission-ui` already exists (Node code uses the deep path of the C-002 precedent); `studio-core` gains a module (D5). The fixture-boundary lint gains two patterns (D12), which extends a rule and weakens none. | Pass |
| III Rust and frontend contracts stay compatible | Every document type is defined on both sides in the same change set. Parity tests in both runtimes walk one fixture directory. Built-in controls prove that a renamed field and a changed fixture fail (D13). Intent names and payload ownership are in the contract document. | Pass |
| IV Accessibility, keyboard and visual regression | No element or screen in this mission. | N/A |
| V Ocelle design-system conventions | No UI. | N/A |
| VI Naming | New intents use the `studio-` prefix (FR-027). The new Rust module is `studio_core::settings`. New TypeScript exports use Studio naming. Existing `sk-` names are untouched. | Pass |
| VII Public-repository hygiene | Fixtures use synthetic, non-personal locations (`/usr/bin/git`, `C:\Program Files\Git\bin\git.exe`, `\\tools.example\share\git.exe`), synthetic project ids (`project-example-1`) and fixed RFC 3339 times. No home, user or temporary paths. | Pass |
| VIII Test-first, evidence-based acceptance | Phases 2 to 4 open with a signatures-only scaffold commit (recorded with `scaffold.sh N`; it changes no test file), then a red commit of tests only (Rust tests in `tests/`). Phase 1 is data and documentation with no behaviour: it is `tdd-exempt` kind `no-behaviour`, and phases 2 and 3 pin it. Every red test can fail before its phase: the fixture-boundary test carries a positive control (D12), and the published README's field ownership table is checked by a test (D1). The run reports which suites ran (#69: mission-shell browser tests and the mission-ui typecheck are dormant and are not relied on). | Pass |
| IX Independent review; the operator decides | The spec-gate answer SPEC-3-01 = A is recorded above. Forks the squad raises go to the operator. | Pass |
| X Signed-off, conventional commits | DCO, conventional commits. | Pass |

Re-check after design and squad round 1: rows I, II and VIII updated as above (entry points outside `core`, deep
import path, boundary-lint extension, host-side enforcement, positive control). Still no I/O, no crate and no
dependency edge.

## Design decisions

The reasoning and the rejected alternatives are in [research.md](research.md); the fields are in
[data-model.md](data-model.md), and the wire rules in [contracts/settings-vocabulary.md](contracts/settings-vocabulary.md).

- **D1 Contract home (FR-001, FR-003, FR-004).**
  - `contracts/studio/settings/README.md` is the contract document. It holds:
    - the field ownership table, tool table, capability names, intents table and entry-point table;
    - the error codes, check order, canonical form, fixture format and host enforcement rules.
  - Phase 1 publishes it from `contracts/settings-vocabulary.md` of this feature. After phase 1 the published README
    is the authority and the feature copy is design history.
  - `settings-parity.test.ts` parses the README's field ownership table and asserts each row's scope, path, type and
    default against an FR-022 list held in the test (US4 scenario 4), so the documented defaults can fail a test.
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
  - The check order is fixed and documented (contract § Decode order): the object shape; for a tagged union the
    discriminator first; then unknown keys (the smallest unknown key by code point is reported; TypeScript compares
    code points, never with the default `sort()`); then the known fields in the data-model order; arrays by index,
    with a uniqueness check at the duplicate's key field. Patches use the FR-024 order on top, with
    `malformed-patch` limited to the FR-024 causes.
  - `schemaVersion` is valid when its numeric value is 1 (`1.0` included); Rust compares the `f64` value.
  - Multi-defect fixtures (contract § Minimum fixture names, "First error") make the first-error order testable.
  - serde derive is not used to decode, because `deny_unknown_fields` messages are not codes and are not the same as
    the TypeScript side's.
- **D4 Canonical form (FR-003).**
  - A value re-encodes to JSON with object keys sorted by code point, no insignificant whitespace, optional absent
    fields omitted, empty all-optional objects omitted, `schemaVersion` written as `1`, and `null` never emitted.
  - The patch canonical form always emits both `set` (an object, possibly empty) and `reset` (a list, possibly
    empty), which settles SPEC-3-05.
  - Rust sorts explicitly when writing, because `serde_json` has `preserve_order` on.
  - Parity compares the canonical string of the decoded value with the canonical string of the fixture's
    `expect.canonical`.
- **D5 Rust home: `crates/studio-core/src/settings/`.**
  - A pure module, re-exported as `studio_core::settings`. Files: `mod.rs`, `capabilities.rs`, `tools.rs`,
    `prefs.rs`, `envelope.rs` (envelope, host requests, results, intent payloads), `validate.rs` (the result
    validator of D7), `decode.rs` (error type, pointer, helpers), `canonical.rs`, `health.rs` (the FR-016 mapping
    from `CoreStatus`).
  - It holds no I/O and does not touch `discovery.rs` or `status.rs`.
  - Tests: `crates/studio-core/tests/settings_parity.rs` (fixtures, strict harness, controls, FR-020 dashboard check)
    and `crates/studio-core/tests/settings_health.rs` (every FR-016 row and every `SupervisionState` ×
    `DegradedReason` combination of today).
  - A new crate is rejected: it would add a crate to the checks for no boundary gain (research R3).
- **D6 TypeScript home: `packages/mission-ui/src/contract/settings/`.**
  - Files: `types.ts`, `decode.ts`, `canonical.ts`, `rules.ts` (`offerAction`, `offeredActions`, `viewingImpact`,
    `inventoryTotals`, `isAbsoluteLocation`), `validate.ts` (the result validator of D7), `constants.ts` (the
    exported settings literals: tool ids, capability, action, code, intent and subject names), and `index.ts`
    (re-exports, nothing else).
  - Node code (the parity test, the shell's `src/settings/`, `src/testing.ts`, `src/client/settings-fixture.ts`)
    imports only the side-effect-free deep path `@moes-media/mission-ui/src/contract/settings/index`, the C-002
    deep-import precedent of `src/client/port.ts:8`. The mission-ui root does not load in Node: it registers
    elements that import the removed `@spec-kitty/*` packages (research R4). `packages/mission-ui/src/index.ts` also
    re-exports the settings modules for screens (constitution I). Pure, no I/O.
  - Every settings literal is spelled only here (allow-listed by the data-driven gate); shell sources use the types
    and `constants.ts`.
  - The parity tests live in the mission-shell `logic` project (`test/logic/settings-parity.test.ts`), because the
    mission-ui vitest projects run in browser mode and are not in CI. The same test file asserts that the module
    graph of the settings deep path reaches no `elements/`, `lit` or `@spec-kitty/*` module. That check is a guard,
    not part of the phase 3 red set: it already passes against the phase 3 scaffold, which exports the module's
    names with no behaviour.
- **D7 Result validation: one pure validator per runtime (SPEC-3-02, SPEC-3-06; squad fork PLAN-ARCHITECTURE-1-006 = a).**
  - `validateResult(entryPoint, capabilities, issued, request, answer) -> outcome`, in `studio_core::settings`
    (`validate.rs`, phase 2) and in mission-ui `contract/settings/validate.ts` (phase 3). The phase 4 entry points
    only call it. Both parity suites run it on every `result:*` fixture and compare `expect.outcome`
    (contract § Fixture format).
  - It returns `malformed-answer` for an answer that does not decode as the entry point's `SettingsResult<T>`, or
    does not echo the issued envelope (request identity equal; project identity equal to the issued binding).
  - Snapshot rules (data-model § PreferencesSnapshot): `project.projectId` equal to the echoed project identity; no
    `project` under a binding of none; `project` present under a project binding. Fixtures pin all three.
  - Codes the host may send, per entry point (data-model § SettingsResult): `host-failed` and `not-permitted` for
    all six; `cancelled` for browse only; the FR-024 codes for apply only. Any other failure code, the shell's own
    codes included, is `malformed-answer`.
  - A testTool observation whose `tool` differs from the request's is `malformed-answer`.
  - Value rules (data-model § SettingsResult): a `value` on an apply success, a success of any other entry point
    without `value`, and a browse `location` that is not absolute are `malformed-answer`. Fixtures pin each, and one
    accepted outcome per entry point (contract § Minimum fixture names, Result; architecture review ARCH-002).
  - Location rule (FR-030; squad fork PLAN-SECURITY-1-003 = a): when `capabilities` lacks `tools.edit-path`, a
    snapshot with a `device` member, or an observation with a `location` (inventory or test result), is
    `malformed-answer`.
  - The Rust and TypeScript result types can represent every FR-029 code; hosts must not send codes outside their
    list, and the validator rejects them on both runtimes.
  - A thrown or rejected call is `host-failed` (the entry point, before the validator).
- **D8 Who validates a patch on apply (SPEC-3-03; squad fork PLAN-CORRECTNESS-1-007 = b).**
  - The apply entry point takes a PatchDetail (the D9 intent detail shape, no `projectId`) and checks in this order:
    1. capability (`capability-missing`);
    2. member presence (`not-available`);
    3. shell-side patch validation: decode the detail (`projectId` present → `malformed-patch`), fill `projectId`
       from the envelope when the scope is `project`, then validate the filled patch (the FR-024 code, and the host
       is not called);
    4. location capability (operator, plan gate OQ-1): when the filled patch sets or resets a
       `tools.<tool id>.customLocation` field and `capabilities` lacks `tools.edit-path`, `capability-missing`, and
       the host is not called. The check follows patch validation because only a decoded, valid patch names its
       fields;
    5. the host call, with the filled patch.
  - A caller therefore cannot send a patch for one project under an envelope for another.
  - The host stays authoritative for storage (#75) and may still answer an FR-024 code (for example when the open
    project changed) or `not-permitted`.
- **D9 Intent payloads (SPEC-3-04).**
  - The CustomEvent `detail` of a `studio-` intent is the screen-filled part only, with `schemaVersion: 1` filled by
    the screen. The shell adds the envelope, and the apply entry point adds a project-scope patch's own `projectId`
    (FR-027, D8).
  - Both runtimes provide `decodeIntentPayload(name, value)` with the codes `invalid-value`, `unknown-field` and
    `unknown-tool` (and `malformed-patch` for the patch intent, whose detail is a PatchDetail). Fixtures pin one
    valid and at least one invalid payload per intent that has a payload.
  - The host requests TestToolRequest and BrowseRequest (data-model § Host requests) are the decoded details without
    `schemaVersion`. Both runtimes decode them and the envelope; fixture kinds `envelope`, `request:testTool` and
    `request:browseExecutable` pin them.
  - Mapping intents to entry points stays with mission 029.
- **D10 Patch keys (SPEC-3-05).**
  - `set` and `reset` are both optional on input, and at least one must be non-empty (otherwise `malformed-patch`).
  - A duplicate field name in `reset` is `invalid-value`.
  - A non-string `scope` is `malformed-patch`; a missing, non-string or empty `projectId` under scope `project` is
    `invalid-scope`; a wrong-typed value inside `set` is `invalid-value`.
  - The canonical form emits both (D4), with `reset` in input order.
- **D11 Shared expected outputs for derived functions (SPEC-3-07).**
  - Each inventory or observation fixture may carry `expect.derived`:
    - `totals`;
    - `impact` per tool id;
    - `offer`, a map from capability fixture name to the offered action list per tool id.
  - Both runtimes compute and compare these, so `offerAction`, `viewingImpact` and `inventoryTotals` cannot drift.
  - Both harnesses are strict (contract § Fixture format): unknown fixture keys fail, `name` equals the file stem,
    `canonical` or `code` plus `path` is required, every `offer` key and `input.capabilities` names an existing
    capability fixture, and the enumerated names contain the minimum list, so an empty directory walk fails. They
    also assert that the valid inventory fixtures together hold a row of each availability (FR-004, amended by the
    operator's I1 decision).
- **D12 Shell surface (FR-010, FR-025 to FR-030; squad forks PLAN-ARCHITECTURE-1-002 = a and PLAN-ARCHITECTURE-1-004 = a).**
  - `packages/mission-shell/src/core/host.ts` declares seven optional `ShellHost` members, with `import type` only:
    - `capabilities?()`, whose answer is not wrapped (operator answer A);
    - `readPreferences?(envelope)`;
    - `applyPreferencesPatch?(envelope, patch)`;
    - `readToolInventory?(envelope)`;
    - `testTool?(envelope, request: TestToolRequest)`;
    - `browseExecutable?(envelope, request: BrowseRequest)`;
    - `rescanTools?(envelope)`.
    Its header changes from "the only place a host member is called" to say that the settings members are called
    only from `src/settings/host-settings.ts`. Its existing members, wrappers and call sites are unchanged.
  - `packages/mission-shell/src/settings/host-settings.ts` (new folder, outside the layering-restricted `core`,
    `controller` and `intents`, so the existing rule is unchanged) holds the guarded entry points and deep-imports
    the decoders and validator from `@moes-media/mission-ui/src/contract/settings/index`. Signatures, with no module
    state:
    - `safeCapabilities(host): Promise<CapabilitySet>`;
    - `safeReadPreferences(host, capabilities, envelope)`;
    - `safeApplyPreferencesPatch(host, capabilities, envelope, detail: PatchDetail)`;
    - `safeReadToolInventory(host, capabilities, envelope)`;
    - `safeTestTool(host, capabilities, envelope, request: TestToolRequest)`;
    - `safeBrowseExecutable(host, capabilities, envelope, request: BrowseRequest)`;
    - `safeRescanTools(host, capabilities, envelope)`;
    each of the six answering `Promise<SettingsResult<T>>`. They follow the existing wrapper pattern: guard only the
    host call, log nothing, run the contract's check order (contract § Entry points) and call the D7 validator.
    Settings literals (codes, capability names) come from mission-ui's `constants.ts`, never spelled here, so
    `pnpm lint:data-driven` stays clean without widening its allow-list.
  - `packages/mission-shell/src/core/late-results.ts` holds the FR-026 helper: `createLateResults({ nextId })` with
    `issue(subject, binding)` → envelope and `accept(subject, result, currentProject)` → boolean. Subjects are
    opaque strings from the caller, so the file spells no settings literal and needs no runtime mission-ui import.
    The request-id source is injectable (default: a counter, `r1`, `r2`, …), so there is no time or randomness. An
    accepted answer settles its request whatever its outcome.
  - `packages/mission-shell/src/shell.ts` (the `./shell` entry) re-exports `safeCapabilities`, the six other `safe*`
    entry points, `createLateResults` and the types `SettingsResult`, `RequestEnvelope`, `PatchDetail`,
    `TestToolRequest`, `BrowseRequest`, `CapabilitySet` and `LateResults`. `settings-surface.test.ts` pins these names
    by reading `src/shell.ts` (a runtime import of `./shell` would load Svelte components in the Node project) and
    by importing each value from its module.
  - `packages/mission-shell/src/testing.ts` exports `settingsFixtures` (the named examples, by JSON import) and
    `createSettingsFixtureHost(options)`, which supplies any capability set and answers from fixtures (FR-011).
  - Fixture boundary (FR-007), two checks:
    - `eslint.config.mjs`: `SHELL_BOUNDARY_PATTERNS` gains `**/settings-fixture` and `**/contracts/studio/**/*.json`,
      and the boundary block's `ignores` gains `**/client/settings-fixture.ts`. The layering block re-spreads the
      list, so it covers `core` too.
    - `settings-boundary.test.ts` walks imports transitively, JSON imports included. Positive control (red before
      phase 4): it finds that `src/testing.ts` reaches `contracts/studio/settings/fixtures` through
      `src/client/settings-fixture.ts`. Guard (not part of the red set): `src/index.ts` and `src/shell.ts` of
      mission-shell and `src/index.ts` of mission-ui do not reach those fixtures.
  - The mount half of US2 scenario 1 and SC-003 is met structurally: no mount path calls the new members in this
    mission. `settings-surface.test.ts` pins it: the pre-existing `ShellHost` members and `safe*` wrappers keep their
    signatures, and no `Shell.svelte`, `src/ui/**` or `src/controller/**` source references a settings entry point.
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
  - `SupervisionState`, `DegradedReason` (`status.rs`) and `MissingReason` (`discovery.rs`) are `#[non_exhaustive]`,
    so only a match inside studio-core can be exhaustive. `mission_status_health` names every variant of the three
    enums with no wildcard or catch-all arm, so a new variant is a compile error in studio-core. That is the totality
    evidence for FR-016; `tests/settings_health.rs` (an external crate, which needs a wildcard) pins today's rows.

## Consumer surface for mission 029: changes from the spec

None. The plan adds nothing to the approved table and removes nothing; it names the TypeScript entry points 029
will import:

- `@moes-media/mission-ui` for screens, and `@moes-media/mission-ui/src/contract/settings/index` for Node code
  (types, decoders, validator, `offerAction`, `viewingImpact`, `inventoryTotals`);
- `@moes-media/mission-shell/shell` (`ShellHost` with its settings members, the seven `safe*` entry points,
  `createLateResults` and the settings types, D12);
- `@moes-media/mission-shell/testing` (`settingsFixtures`, `createSettingsFixtureHost`).

Test per row (SC-006):

| Row | Test |
|---|---|
| Mount settings actions by host | `test/logic/host-settings.test.ts` › capabilities: absent, sync throw, async rejection, non-decoding value, and each fixture set. Each case asserts the resolved set, that no console method was called (spy), and that no unhandled rejection reached the Node setup file. Mount half: `settings-surface.test.ts` (D12) |
| Hide controls in dashboard mode | `settings-parity` derived `offer` for `dashboard` + `dashboard-fixtures-carry-no-paths-or-mutations` (both runtimes) + `result-*-without-edit-path` fixtures |
| Rows, totals, last scan | `settings-parity` inventory fixtures + derived `totals` (both runtimes) |
| Empty, pending, partial, permission-denied, untested | fixtures `inventory-empty`, `inventory-running`, `inventory-partial`, `observation-permission-denied`, `observation-untested` (both runtimes) |
| Missing service vs incompatible CLI vs optional CLI | fixtures `degraded`, `optional-only` + derived `impact`; `settings_health.rs` |
| Automatic vs custom path, apply, reset, scope | patch fixtures + `host-settings.test.ts` › apply order and `projectId` filling (D8) + `host-settings.test.ts` › apply location capability (D8 step 4): with capabilities `settings.write` without `tools.edit-path`, a patch that sets and one that resets a `customLocation` field each answer `capability-missing` and the host member is not called; with the same capabilities a theme patch reaches the host, and with `tools.edit-path` added the location patch reaches the host (controls) |
| Test, browse, stale results | `test/logic/late-results.test.ts` (US5 scenarios 1, 2, 5, 7 to 9; the duplicate-answer case includes a failure outcome) + `result:*` fixtures (D7, both runtimes) + `host-settings.test.ts` › entry-point order |
| Setup guidance and Diagnostics links | intent payload fixtures for `studio-open-setup-guidance`, `studio-open-diagnostics`; derived `offer` keeps navigation actions with the empty set |
| Fixture stories for both hosts | `host-settings.test.ts` › `createSettingsFixtureHost` with each set; `settings-boundary.test.ts` (FR-007) |

## Project Structure

### Documentation (this feature)

```text
specs/030-tool-vocabulary/
├── spec.md
├── plan.md                         # this file
├── research.md                     # Phase 0
├── data-model.md                   # Phase 1
├── contracts/settings-vocabulary.md  # Phase 1 (published as contracts/studio/settings/README.md in phase 1 of tasks)
├── quickstart.md                   # Phase 1
└── tasks.md                        # /speckit-tasks
```

### Source Code (repository root)

```text
contracts/studio/settings/
├── README.md                       # contract document (D1), the authority after phase 1
└── fixtures/*.json                 # one file per fixture (contract § Fixture format)

crates/studio-core/
├── src/lib.rs                      # + pub mod settings
├── src/settings/{mod,capabilities,tools,prefs,envelope,validate,decode,canonical,health}.rs
└── tests/{settings_parity,settings_health}.rs

packages/mission-ui/src/
├── contract/settings/{types,decode,canonical,rules,validate,constants,index}.ts
└── index.ts                        # + re-exports for screens

packages/mission-shell/
├── src/core/host.ts                # + optional members (type imports only), header amended
├── src/core/late-results.ts        # FR-026 helper
├── src/settings/host-settings.ts   # guarded entry points (D12)
├── src/shell.ts                    # + settings re-exports (D12)
├── src/testing.ts                  # + settingsFixtures, createSettingsFixtureHost
├── src/client/settings-fixture.ts  # fixture host (JSON imports), reached only from testing.ts
└── test/logic/{settings-parity,host-settings,late-results,settings-boundary,settings-surface}.test.ts

eslint.config.mjs                   # + two fixture-boundary patterns and one ignore (D12)
```

**Structure Decision**: Existing units only. The contract lives in `contracts/studio/`, the Rust side in
`studio-core`, the screen-facing TypeScript in `mission-ui`'s contract folder, the member declarations in
`mission-shell/core`, and the guarded entry points in `mission-shell/src/settings/`.

## Phases

1. **Phase 1: contract document and fixture set** (FR-001, FR-003, FR-004, FR-011, FR-020, FR-022 fixtures,
   FR-024 fixtures, FR-030 result fixtures). `contracts/studio/settings/**` only. `tdd-exempt` kind `no-behaviour`
   (data and documentation; pinned by phases 2 and 3). It checks that `pnpm contract:check` and hygiene stay green.
2. **Phase 2: Rust vocabulary** (FR-002, FR-005, FR-006, FR-008, FR-012 to FR-024, FR-029 result shapes, FR-030
   validator rules, SC-004, D3, D4, D7 validator, D9 to D11, D13, D14). `crates/studio-core/**` only. Red:
   `tests/settings_parity.rs` (including `dashboard-fixtures-carry-no-paths-or-mutations`) and
   `tests/settings_health.rs`. Checks: `cargo fmt --all --check`, `cargo clippy --workspace --all-targets -- -D
   warnings`, `cargo test -p studio-core`.
3. **Phase 3: TypeScript vocabulary** (the same FRs, SC-004 and D7 validator on the TypeScript side).
   `packages/mission-ui/src/contract/settings/**`, `packages/mission-ui/src/index.ts`,
   `packages/mission-shell/test/logic/settings-parity.test.ts` (including
   `dashboard-fixtures-carry-no-paths-or-mutations`, the README field-ownership check of D1 and the module-graph
   check of D6). Red: the parity test. Checks: mission-shell `test:logic`, mission-shell `typecheck`, the scoped `tsc` over
   `packages/mission-ui/src/contract/settings/*.ts` (quickstart § 2), `pnpm lint:no-io`, `pnpm lint:data-driven`,
   `pnpm lint`. Not run: the mission-ui package-wide `typecheck` (dormant).
4. **Phase 4: shell host surface** (FR-007, FR-009, FR-010, FR-011, FR-025 to FR-030, D8, D12).
   `packages/mission-shell/src/core/{host,late-results}.ts`, `src/settings/host-settings.ts`, `src/shell.ts`,
   `src/testing.ts`, `src/client/settings-fixture.ts`, `eslint.config.mjs`,
   `test/logic/{host-settings,late-results,settings-boundary,settings-surface}.test.ts`. Red: `host-settings`,
   `late-results`, the positive-control case of `settings-boundary`, and the pinned
   exports of `settings-surface` (the negative fixture-boundary assertion, the "no mount path references" case and
   the FR-009 `hostLabel` case are guards, not part of the red set). Checks: as phase 3, and every pre-existing mission-shell logic test passes
   unchanged (SC-003, evidence "logic tests pass unchanged; browser mount tests not run (#69)").

Phases 2 to 4 each start with a scaffold commit before their red commit, recorded with `scaffold.sh N`. The
scaffold holds the phase's new source files with their public signatures and no behaviour (phase 2: the
`studio_core::settings` modules and `pub mod settings;`; phase 3: `packages/mission-ui/src/contract/settings/*.ts`;
phase 4: `src/core/late-results.ts`, `src/settings/host-settings.ts` and `src/client/settings-fixture.ts`, not yet
exported). It changes no test file (`scaffold.sh` enforces this), so the red tests compile and fail on their
assertions, not on a missing module, and the red-then-green order of constitution VIII holds. Checks that already
pass against the scaffold (the D6 module-graph check, the phase 4 negative boundary and "no mount path references"
and FR-009 `hostLabel` cases) are guards committed with the red tests, not part of the red claim.

Routing is by `route.sh` from each phase's paths. Phase 2 is all Rust; phases 1, 3 and 4 have no landed specialist.

## Open questions for the operator

- **OQ-1 (from PLAN-SECURITY-1-001 = a). Answered by the operator at the plan gate (approvals.md,
  2026-12-30T13:03:15Z): yes.** The shell's apply entry point also answers `capability-missing`, without calling the
  host, when the patch sets or resets a `customLocation` field and the resolved capabilities lack `tools.edit-path`
  (spec FR-027, FR-028, FR-030, US5 scenario 13; contract § Entry points step 4; D8 step 4). The question as asked:
  FR-030 makes a host without `tools.edit-path` refuse a patch that sets or
  resets a `customLocation` field (`not-permitted`). The shell's apply entry point checks only `settings.write`
  (FR-028 table), so a host that grants `settings.write` but not `tools.edit-path` would be called with such a patch
  and refuse it. Should the shell's apply entry point also answer `capability-missing` for a location field without
  `tools.edit-path`?

## Complexity Tracking

No violations.

| Fork | Decision |
|---|---|
| SPEC-3-01 capabilities and the envelope | Operator, spec gate: A, not a host request (bare document, empty-set fallback) |
| PLAN-ARCHITECTURE-1-002 where runtime settings code lives | Operator, squad round 1: a, `src/settings/host-settings.ts` outside the layering-restricted folders (D12) |
| PLAN-ARCHITECTURE-1-004 public surface | Operator, squad round 1: a, re-exported from `./shell` and pinned by a logic test (D12) |
| PLAN-ARCHITECTURE-1-006 result fixtures | Operator, squad round 1: a, one pure result validator per runtime, `expect.outcome` (D7) |
| PLAN-CORRECTNESS-1-007 patch project identity | Operator, squad round 1: b, the apply entry point takes a PatchDetail and fills `projectId` from the envelope (D8) |
| PLAN-SECURITY-1-001 host-side enforcement | Operator, squad round 1: a, normative host rule and the host code `not-permitted` (FR-029, FR-030) |
| PLAN-SECURITY-1-003 locations to a dashboard host | Operator, squad round 1: a, no `device` scope and no observation `location` without `tools.edit-path`, enforced by the validator (D7) |
| OQ-1 location field on apply | Operator, plan gate: yes, the apply entry point answers `capability-missing` for a `customLocation` patch without `tools.edit-path` (D8 step 4) |
