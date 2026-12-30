---
description: "Tasks for the typed Studio preferences, tool status and host capabilities vocabulary"
---

# Tasks: Typed Studio preferences, tool status and host capabilities

**Input**: `specs/030-tool-vocabulary/`:
- plan.md (D1 to D14, Phases, OQ-1 answered at the plan gate)
- spec.md (US1 to US5, FR-001 to FR-031, SC-001 to SC-006)
- research.md (R1 to R10)
- data-model.md
- contracts/settings-vocabulary.md
- quickstart.md

**Tests**: required (constitution VIII).
- Phases 2, 3 and 4 each start with a signatures-only scaffold commit (recorded with `scaffold.sh N`, no test file
  changed; plan § Phases), then one tests-only red commit, recorded with `red.sh N phase`. Every behaviour a green
  task adds has a red test in the same phase's red commit.
- Rust red tests live in `crates/studio-core/tests/`, never in inline `#[cfg(test)]` modules, so no phase is
  `rust-inline`.
- Phase 1 is data and documentation with no behaviour. Its implementer records `reviews/phase-1/tdd-exempt.md`, kind
  `no-behaviour`, and phases 2 and 3 pin its content.
- SC-005 (US1 scenario 4) is evidenced by quickstart § 5: a static check that the phase's new test files start no
  process, open no socket and read nothing outside the repository, plus an offline run. T017, T025 and T037 record
  it.

**Four phases** (plan § Phases), one per unit, so `route.sh` can route each one from its paths. Story labels show
which user story each task serves.
- US1: both runtimes agree.
- US2: capabilities and the older host.
- US3: tool observations.
- US4: preferences and patches.
- US5: identity, intents and failures.

**Constrained fields**: data-model.md is the canonical source. Tasks cite `data-model.md` `Entity.field` and do not
restate a rule unless they narrow it.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an open task).
- **[Story]**: US1 to US5 from spec.md.
- **Needs**: the prerequisite task IDs (or `none`).
- **Paths**: the repository paths the task adds (A) or modifies (M). A file that the phase scaffold already added
  is marked M.

---

## Phase 1: contract document and fixture set (US1, US2, US3, US4, US5)

**Goal**: the published contract and every fixture of contract § Minimum fixture names exist under
`contracts/studio/settings/`. Nothing reads them yet.

**Independent test**:
- `pnpm contract:check` and `npm run hygiene` pass at the phase head (plan D1).
- Every fixture file is strict JSON with the contract § Fixture format keys.
- The file stems cover the minimum list.

### Data and documentation (no red commit: `tdd-exempt` kind `no-behaviour`)

- [X] T001 [US1] Publish the contract document. Copy `specs/030-tool-vocabulary/contracts/settings-vocabulary.md`
  to `contracts/studio/settings/README.md` and fold in the data-model tables, so the published document stands on
  its own (plan D1):
  - the tool table: `data-model.md` ToolObservation.tool, .purpose, .kind and .requirement;
  - the capability names and named sets: `data-model.md` CapabilityDocument.capabilities;
  - the field ownership table: `data-model.md` PreferencesSnapshot.application, .device and .project, and the
    field-ownership rows;
  - the entity tables of `data-model.md` § RequestEnvelope, § Host requests, § SettingsResult and § Intent payloads.

  Keep the field ownership table as a Markdown table whose header cells are exactly `Scope`, `Field path`, `Type`
  and `Default`, in this order, because the phase 3 parity test parses it (plan D1). The data-model suffixes
  "(patch name)" and "(when absent)" are dropped from the headers and said once in the sentence above the table. Adjust its relative links for the new location and say
  that this file is the authority from now on. Use repository-relative paths only (constitution VII).
  Needs: none. Paths: A `contracts/studio/settings/README.md`.
- [X] T002 [P] [US2] Write the capability fixtures of contract § Minimum fixture names, group "Capabilities", under
  `contracts/studio/settings/fixtures/`:
  - `desktop` (all eight names);
  - `dashboard` (`settings.read`, `tools.observe`, `diagnostics.read`; tag `dashboard`);
  - `no-capabilities`;
  - `capabilities-unknown-name`;
  - `capabilities-unknown-key`;
  - `capabilities-schema-version-float`;
  - `capabilities-schema-version-2` (`invalid-value`; spec edge case "wrong `schemaVersion`");
  - `capabilities-host-label` (valid; `expect.canonical` keeps `hostLabel` unchanged, FR-009);
  - `capabilities-host-label-not-string` (`invalid-value` at `/hostLabel`).

  Fields per `data-model.md` CapabilityDocument.schemaVersion, .capabilities and .hostLabel. Use the contract
  § Fixture format and the contract § Canonical form for `expect.canonical`.
  Needs: none. Paths: A `contracts/studio/settings/fixtures/{desktop,dashboard,no-capabilities,capabilities-*}.json`.
- [X] T003 [P] [US3] Write the inventory and observation fixtures of groups "Inventory" and "Observation", including
  `totals` with `expect.derived.totals` (FR-018). Every valid inventory and observation fixture carries
  `expect.derived.impact`, and `expect.derived.offer` for `desktop`, `dashboard` and `no-capabilities` (plan D11).
  - `totals` has at least one row in each total: available, attention and untested (FR-004, amended by the
    operator's I1 decision; at most one row per tool, so it cannot hold all five availabilities).
  - The valid inventory fixtures together hold at least one row of each availability: `untested`, `pending`,
    `available`, `unavailable` and `incompatible` (FR-004).
  - Fields per `data-model.md` ToolObservation.tool, .purpose, .kind, .requirement, .source, .version,
    .requiredVersion, .availability, .reason, .lastCheckedAt, .location and .actions, and ToolInventory.schemaVersion,
    .scan, .lastCompletedScanAt and .tools.
  - `inventory-dashboard` carries tag `dashboard`: no `location`, and no `test`, `browse`, `set-custom-path` or
    `reset-to-automatic` (FR-020).
  - `degraded` holds a required service `unavailable`/`not-found` and a separate `incompatible`/`contract-mismatch`
    row (US3 scenario 1).
  - Synthetic locations and times only (research R10).

  Needs: none. Paths: A `contracts/studio/settings/fixtures/{inventory-*,observation-*,degraded,optional-only,totals}.json`.
- [X] T004 [P] [US4] Write the snapshot and patch fixtures of groups "Snapshot" and "Patch".
  - Fields per `data-model.md` PreferencesSnapshot (every field) and PreferencesPatch.schemaVersion, .scope,
    .projectId, .set and .reset.
  - The FR-024 pins of the spec are there: `malformed-patch`, `invalid-scope`, `unknown-tool`, `unknown-field` and
    `invalid-value`, plus the FR-022 location forms (POSIX, Windows drive, UNC, drive-relative,
    `/usr/bin/git --version` valid).
  - `snapshot-dashboard` carries tag `dashboard` and has no `device` member.

  Needs: none. Paths: A `contracts/studio/settings/fixtures/{snapshot-*,patch-*,invalid-scope,unknown-tool,malformed-patch,unknown-field,invalid-value}.json`.
- [X] T005 [P] [US5] Write the envelope, request, result and intent fixtures of groups "Envelope and requests",
  "Result" and "Intents".
  - Fields per `data-model.md` RequestEnvelope.requestId and .projectId; TestToolRequest.tool and .candidate;
    BrowseRequest.tool; SettingsResult.schemaVersion, .requestId, .projectId and .outcome; and § Intent payloads.
  - `result:*` fixtures use the `{ issued, request?, capabilities?, result }` input and the `expect.outcome` form
    of contract § Fixture format, including:
    - the three snapshot project rules;
    - the `not-permitted` pass-through;
    - the FR-030 location rules under `dashboard`: inventory, snapshot `device` and testTool observation;
    - one accepted outcome per entry point: `result-snapshot-ok`, `result-apply-ok` (outcome `{ "ok": true }`),
      `result-inventory-ok`, `result-rescan-ok`, `result-test-ok` and `result-browse-ok`;
    - the value rules (`data-model.md` SettingsResult.outcome and the browseExecutable `T`):
      `result-apply-with-value`, `result-snapshot-without-value` and `result-browse-relative-location`, each
      `malformed-answer`.
  - The "Intents" group has one valid and at least one invalid fixture for each of the six intents (plan D9),
    `intent-open-setup-guidance` included.

  Needs: none. Paths: A `contracts/studio/settings/fixtures/{envelope-*,request-*,result-*,intent-*}.json`.
- [X] T006 [P] [US1] Write the six "First error (multi-defect)" fixtures, each with its expected `code` and `path`
  per contract § Decode order and errors.
  Needs: none. Paths: A `contracts/studio/settings/fixtures/first-error-*.json`.
- [X] T007 [US1] Check the set. Every file parses as strict JSON, has the contract § Fixture format keys only, and
  has a `name` equal to its stem. Together the stems cover the minimum list, and the valid inventory fixtures
  together hold a row of each of the five availabilities (FR-004). Then run `pnpm contract:check` and
  `npm run hygiene` (both must pass), and record the outputs in the phase evidence. Write
  `specs/030-tool-vocabulary/reviews/phase-1/tdd-exempt.md` with kind `no-behaviour` and the reason (data and
  documentation; pinned by phases 2 and 3).
  Needs: T001 to T006. Paths: A `specs/030-tool-vocabulary/reviews/phase-1/tdd-exempt.md`.

**Checkpoint**: the contract and fixtures are published. Phases 2 and 3 both read the same directory.

---

## Phase 2: Rust vocabulary in `studio_core::settings` (US1, US2, US3, US4, US5)

**Goal**: `crates/studio-core/src/settings/` decodes, validates, canonicalises and derives every fixture as the
contract says. It also holds the D7 result validator and the FR-016 health mapping (plan D3 to D5, D7, D9 to D11,
D13, D14).

**Independent test**:
- `cargo test -p studio-core --test settings_parity` and `--test settings_health` pass.
- So do `cargo fmt --all --check`, `cargo clippy --workspace --all-targets --frozen -- -D warnings` and
  `cargo test -p studio-core` (quickstart § 1).

### Red: tests first (one tests-only commit, then `red.sh 2 phase`)

Before the red commit, the implementer commits a scaffold and records it with `scaffold.sh 2`. The scaffold holds
the `studio_core::settings` modules with their public signatures and no behaviour (for example, decoders that
return an error), and `pub mod settings;` in `lib.rs`. The red tests then compile and fail on their assertions, not
on a missing module. Every pre-existing test target still passes.

- [X] T008 [P] [US1] Add `crates/studio-core/tests/settings_parity.rs`, the fixture harness (plan D11, contract
  § Fixture format). It locates `contracts/studio/settings/fixtures/` from `CARGO_MANIFEST_DIR`, enumerates every
  `*.json` file, rejects any non-conforming fixture, and asserts that the stems contain the minimum list and that
  the valid inventory fixtures together hold a row of each availability (FR-004). For each
  fixture, by its `document` kind:
  - decode with the kind's decoder;
  - for `ok: true`, compare the canonical string with the canonical string of `expect.canonical`;
  - for `ok: false`, compare `code` and `path`;
  - compare `expect.derived` (`totals`, `impact`, `offer` with the named capability fixtures);
  - for `result:*`, run `validate_result` and compare `expect.outcome`.

  Failures name the fixture file and the pointer (SC-002).
  Needs: Phase 1 complete. Paths: A `crates/studio-core/tests/settings_parity.rs`.
- [X] T009 [US1] In the same file, add the two controls of plan D13:
  - rename a key in an in-memory copy of `inventory-desktop` and expect `unknown-field` at the renamed key's
    pointer;
  - change one value of `degraded` without changing `expect` and expect a mismatch naming the file and the pointer.

  Also add `dashboard_fixtures_carry_no_paths_or_mutations` (FR-020, SC-004) over every fixture tagged `dashboard`.
  Needs: T008. Paths: M `crates/studio-core/tests/settings_parity.rs`.
- [X] T010 [P] [US3] Add `crates/studio-core/tests/settings_health.rs`. It builds `CoreStatus` values from outside
  the crate, covers every row of the spec FR-016 table and every combination of today's `SupervisionState` and
  `DegradedReason` variants (with each `MissingReason` under `ServiceMissing`), and asserts the
  `(Availability, Option<Reason>)` that `studio_core::settings::health::mission_status_health` returns (plan D14).
  The test needs a wildcard because the enums are `#[non_exhaustive]`; it pins today's rows only.
  Needs: none. Paths: A `crates/studio-core/tests/settings_health.rs`.
- [X] T011 [US1] Commit T008 to T010 alone (`test(settings): red parity and health tests`) and record
  `red.sh 2 phase`.
  Needs: T008, T009, T010. Paths: none (commit and red record only).

### Green: implementation

- [X] T012 [US1] Implement `crates/studio-core/src/settings/decode.rs`. It holds the decode error type
  `{ code, path }`, the JSON Pointer builder, the unknown-key check (smallest key by Unicode code point, compared
  as `char` sequences), the type helpers, and `schemaVersion` accepted when its `f64` value is 1 (`data-model.md`
  CapabilityDocument.schemaVersion, ToolInventory.schemaVersion, PreferencesSnapshot.schemaVersion,
  PreferencesPatch.schemaVersion and SettingsResult.schemaVersion, and the `schemaVersion` of § Intent payloads).
  Implement `crates/studio-core/src/settings/canonical.rs`, the canonical writer of contract § Canonical form: sorted
  keys written explicitly, because `preserve_order` is on. Complete `crates/studio-core/src/settings/mod.rs` and
  `pub mod settings;` in `src/lib.rs`.
  Needs: T011. Paths: M `crates/studio-core/src/settings/{mod,decode,canonical}.rs`, `crates/studio-core/src/lib.rs` (the scaffold added them).
- [X] T013 [P] [US2] Implement `crates/studio-core/src/settings/capabilities.rs`: the capability names, `CapabilitySet`,
  and a decoder that drops unknown names and rejects unknown keys (`data-model.md` CapabilityDocument.capabilities
  and .hostLabel). The decoder returns the decoded document (the `CapabilitySet` plus the optional label, kept by
  the canonical writer); `CapabilitySet` itself holds the known names only and has no label field, and no function
  takes the host label as input (FR-009).
  Needs: T012. Paths: M `crates/studio-core/src/settings/capabilities.rs`.
- [X] T014 [P] [US3] Implement `crates/studio-core/src/settings/tools.rs`:
  - the tool table (`data-model.md` ToolObservation.tool, .purpose, .kind and .requirement, each checked against
    it);
  - observation and inventory types and decoders: `data-model.md` ToolObservation.source, .version,
    .requiredVersion, .availability, .reason, .lastCheckedAt, .location and .actions; ToolInventory.schemaVersion,
    .scan, .lastCompletedScanAt and .tools, with the duplicate-row rule;
  - `viewing_impact`, `offer_action`, `offered_actions` and `inventory_totals` (FR-017 to FR-019);
  - `is_absolute_location` (the FR-022 syntax).

  Implement `crates/studio-core/src/settings/health.rs` with `mission_status_health(&CoreStatus)`. It names every variant
  of `SupervisionState`, `DegradedReason` and `MissingReason` with no wildcard or catch-all arm (plan D14), and
  leaves `status.rs` and `discovery.rs` unchanged.
  Needs: T012. Paths: M `crates/studio-core/src/settings/{tools,health}.rs`.
- [X] T015 [P] [US4] Implement `crates/studio-core/src/settings/prefs.rs`:
  - snapshot types and decoder (`data-model.md` PreferencesSnapshot.schemaVersion, .application, .device and
    .project, with the snapshot scope codes);
  - patch type and validator with the FR-024 step order and the D10 rules (`data-model.md`
    PreferencesPatch.schemaVersion, .scope, .projectId, .set and .reset);
  - ownership by field pattern, and the canonical patch form with both `set` and `reset`.

  Needs: T012. Paths: M `crates/studio-core/src/settings/prefs.rs`.
- [X] T016 [US5] Implement `crates/studio-core/src/settings/envelope.rs`:
  - `RequestEnvelope` (`data-model.md` RequestEnvelope.requestId and .projectId);
  - `TestToolRequest` and `BrowseRequest` (`data-model.md` TestToolRequest.tool, TestToolRequest.candidate and
    BrowseRequest.tool);
  - `SettingsResult<T>` and its outcome (`data-model.md` SettingsResult.schemaVersion, .requestId, .projectId and
    .outcome), able to represent every FR-029 code;
  - `decode_intent_payload(name, value)` for the six intents (`data-model.md` § Intent payloads; plan D9).

  Implement `crates/studio-core/src/settings/validate.rs` with `validate_result(entry_point, capabilities, issued,
  request, answer)` (plan D7):
  - echo checks;
  - the per-entry-point host-sendable codes;
  - the three snapshot project rules;
  - the test-tool identity rule;
  - the FR-030 location rule without `tools.edit-path`;
  - everything else is `malformed-answer`.

  Needs: T013, T014, T015. Paths: M `crates/studio-core/src/settings/{envelope,validate}.rs`.
- [ ] T017 [US1] Make both test targets green. Run `cargo fmt --all --check`,
  `cargo clippy --workspace --all-targets --frozen -- -D warnings` and `cargo test -p studio-core`, and record each
  output in the phase evidence. Record the SC-005 evidence of quickstart § 5 for `settings_parity.rs` and
  `settings_health.rs` (the Rust `grep` prints nothing, every read resolves from `CARGO_MANIFEST_DIR`, the offline
  run passes). Run the same static check over `crates/studio-core/src/settings/`: no `std::process`, `std::fs`,
  `std::net`, `tokio` or `hyper` use (plan D5; `studio-core` depends on `tokio` with the `process` feature, so no
  gate enforces this), and record its empty output. Do not change any fixture to make a test pass: a fixture that
  is wrong per the contract is reported as a finding, not edited.
  Needs: T016. Paths: M `crates/studio-core/src/settings/*.rs` (only if the checks require).

**Checkpoint**: the Rust side passes every fixture. Hosts 016 and 017 can build and validate settings documents.

---

## Phase 3: TypeScript vocabulary in `mission-ui` `contract/settings/` (US1, US2, US3, US4, US5)

**Goal**: the TypeScript side gives the same results as Rust on every fixture, through a side-effect-free deep
path that Node can load (plan D6, D7, D11, D13).

**Independent test**:
- `pnpm --filter @moes-media/mission-shell exec vitest run --project logic settings-parity` passes.
- So do `test:logic`, the mission-shell `typecheck`, the scoped `tsc` of quickstart § 2, `pnpm lint:no-io`,
  `pnpm lint:data-driven` and `pnpm lint`.
- The mission-ui package-wide `typecheck` is reported as not run (dormant).

### Red: tests first (one tests-only commit, then `red.sh 3 phase`)

The test imports through `@moes-media/mission-ui/src/contract/settings/index` (the deep path, never the package
root). Before the red commit, the implementer commits a scaffold of `packages/mission-ui/src/contract/settings/*.ts`
with the exported names and no behaviour, and records it with `scaffold.sh 3`. The red run then fails on
assertions, not on a missing module. The module-graph assertion of T019 passes against the scaffold; it is a guard,
not part of the red claim. Every pre-existing logic test still passes.

- [ ] T018 [P] [US1] Add `packages/mission-shell/test/logic/settings-parity.test.ts`. It mirrors T008 and T009 for
  TypeScript:
  - the strict harness, the minimum-list assertion and the availability-coverage assertion (FR-004);
  - canonical, code and path comparison, and derived comparison;
  - `validateResult` on `result:*`;
  - the two D13 controls;
  - `dashboard-fixtures-carry-no-paths-or-mutations`.

  It reads the fixture directory with `node:fs` (tests may do I/O; the no-I/O gate covers `src` only). Failures
  name the file and the pointer.
  Needs: Phase 2 complete. Paths: A `packages/mission-shell/test/logic/settings-parity.test.ts`.
- [ ] T019 [US4] In the same file:
  - Parse the field ownership table of `contracts/studio/settings/README.md`, found by its exact header cells
    `Scope`, `Field path`, `Type` and `Default` (exact match, no prefix match), and assert each row's scope, field
    path, type and default against an FR-022 list held in the test (plan D1; US4 scenario 4).
  - Assert that the module graph of the settings deep path reaches no `elements/`, `lit` or `@spec-kitty/*` module
    (plan D6; a guard that passes against the scaffold, not part of the red claim).

  Needs: T018. Paths: M `packages/mission-shell/test/logic/settings-parity.test.ts`.
- [ ] T020 [US1] Commit T018 and T019 alone (`test(settings): red TypeScript parity test`) and record
  `red.sh 3 phase`.
  Needs: T018, T019. Paths: none.

### Green: implementation

- [ ] T021 [US1] Implement `packages/mission-ui/src/contract/settings/constants.ts`: every settings literal (tool ids,
  capability names, actions, availability, reasons, codes, intent and subject names), exported as constants and
  `as const` unions. Implement `types.ts`, the types for every `data-model.md` entity; `CapabilitySet` holds the
known names only, with no label member, and the decoded capability document carries the optional label beside it
(`data-model.md` CapabilityDocument.hostLabel; FR-009). Implement `canonical.ts`: sorted keys
  compared by code point, never the default `sort()`. All files pure, no I/O.
  Needs: T020. Paths: M `packages/mission-ui/src/contract/settings/{constants,types,canonical}.ts`.
- [ ] T022 [US1] Implement `packages/mission-ui/src/contract/settings/decode.ts`. It holds the decoders for every fixture
  kind with the contract § Decode order and errors, citing the same `data-model.md` fields as T012 to T016: the
  capability set, observation and inventory, snapshot, the patch validator, envelope and host requests,
  `decodeIntentPayload`, and `schemaVersion` accepted when its numeric value is 1.
  Needs: T021. Paths: M `packages/mission-ui/src/contract/settings/decode.ts`.
- [ ] T023 [P] [US3] Implement `packages/mission-ui/src/contract/settings/rules.ts`: `offerAction`, `offeredActions`,
  `viewingImpact`, `inventoryTotals` and `isAbsoluteLocation` (FR-017 to FR-019, FR-022). No function takes the
  host label as input (FR-009).
  Needs: T021. Paths: M `packages/mission-ui/src/contract/settings/rules.ts`.
- [ ] T024 [US5] Implement `packages/mission-ui/src/contract/settings/validate.ts`: `validateResult(entryPoint,
  capabilities, issued, request, answer)` with the plan D7 rules, the same as T016. Complete `index.ts` (re-exports
  only). Re-export the settings modules from `packages/mission-ui/src/index.ts` for screens (constitution I).
  Needs: T022, T023. Paths: M `packages/mission-ui/src/contract/settings/{validate,index}.ts`, `packages/mission-ui/src/index.ts`.
- [ ] T025 [US1] Make the parity test green. Run the phase checks of the Independent test and record each output,
  with the mission-ui package typecheck and the browser projects marked as not run (#69). Do not change any
  fixture to make a test pass.
  - Run the manual compatibility control of quickstart § 4 on both runtimes (US1 scenario 2, FR-006): rename
    `lastCheckedAt` in `tools.rs`, then in `decode.ts`, then change one value of `degraded.json`, each in turn, and
    revert each. Record the redacted output (`tooling/speckit/bin/redact-sandbox-paths.sh`) in the phase evidence.
    No change from these steps is committed.
  - Record the SC-005 evidence of quickstart § 5 for `settings-parity.test.ts` (the TypeScript `grep` prints
    nothing for it, and every read resolves from `import.meta.url` under the repository).
  Needs: T024. Paths: M `packages/mission-ui/src/contract/settings/*.ts` (only if the checks require).

**Checkpoint**: both runtimes agree on every fixture (SC-001, SC-002, SC-004).

---

## Phase 4: shell host surface in `mission-shell` (US2, US5)

**Goal**: the seven optional `ShellHost` members, the guarded entry points in `src/settings/host-settings.ts`, the
late-result helper, the `./shell` re-exports, the fixture host in `./testing`, and the fixture-boundary lint (plan
D8, D12; operator OQ-1).

**Independent test**:
- `pnpm --filter @moes-media/mission-shell exec vitest run --project logic host-settings late-results
  settings-boundary settings-surface` passes.
- So does every pre-existing logic test, unchanged (SC-003).
- So do the phase 3 checks, `pnpm lint` included (with the new boundary patterns).

### Red: tests first (one tests-only commit, then `red.sh 4 phase`)

Before the red commit, the implementer commits a scaffold and records it with `scaffold.sh 4`. The scaffold holds
`src/core/late-results.ts`, `src/settings/host-settings.ts` and `src/client/settings-fixture.ts` with their exported
signatures and no behaviour, and does not export them from `testing.ts` or `shell.ts`. The red set is
`host-settings`, `late-results`, the positive-control case of `settings-boundary`, and the pinned exports of
`settings-surface`. The negative boundary assertion, the "no mount path references" case and the FR-009
`hostLabel` case are guards that already pass; they are committed with the red tests but are not part of the red claim.

- [ ] T026 [P] [US2] Add `packages/mission-shell/test/logic/host-settings.test.ts` › capabilities. Cases:
  - absent member, sync throw, async rejection, a value that does not decode → the empty set;
  - each fixture set (`desktop`, `dashboard`, `no-capabilities`) → its decoded set;
  - `capabilities-host-label` → its decoded set, which has no `hostLabel` key (FR-009).

  Each case spies on every `console` method and asserts that none was called and that no unhandled rejection
  reached the Node setup file (US2 scenarios 1 to 4; FR-010).
  Needs: Phase 3 complete. Paths: A `packages/mission-shell/test/logic/host-settings.test.ts`.
- [ ] T027 [US5] In `host-settings.test.ts`, add › entry-point order for each of the six entry points, per
  contract § Entry points:
  - `capability-missing` without calling the host;
  - `not-available` for an absent member;
  - `host-failed` for a throw and for a rejection;
  - `malformed-answer` from the validator;
  - the host outcome otherwise.

  Add › apply:
  - a project-scope PatchDetail gets `projectId` from the envelope;
  - a detail with `projectId` is `malformed-patch`;
  - an invalid patch answers its FR-024 code without calling the host (US5 scenario 12; plan D8);
  - with a project open (an envelope with `projectId`), an application-scope PatchDetail reaches the host as a
    patch without `projectId` and is not `invalid-scope` (US5 scenario 8, patch half);
  - › apply location capability (operator OQ-1, plan D8 step 4): with `settings.write` but not `tools.edit-path`,
    a patch that sets and one that resets a `customLocation` field each answer `capability-missing` and the member
    is not called. A theme patch reaches the host, and with `tools.edit-path` added the location patch reaches it
    (controls).

  Add › `createSettingsFixtureHost` with each capability set.
  Needs: T026. Paths: M `packages/mission-shell/test/logic/host-settings.test.ts`.
- [ ] T028 [P] [US5] Add `packages/mission-shell/test/logic/late-results.test.ts`, covering US5 scenarios 1, 2, 5
  and 7 to 9:
  - a late answer after a newer request is dropped;
  - an answer for a project that is no longer open is dropped;
  - none equals none;
  - a project-independent answer while a project is open or switched is accepted;
  - a second answer with the same request identity is dropped, including after a failure outcome;
  - an answer with no recorded subject is dropped.

  Use an injected `nextId`.
  Needs: none. Paths: A `packages/mission-shell/test/logic/late-results.test.ts`.
- [ ] T029 [P] [US1] Add `packages/mission-shell/test/logic/settings-boundary.test.ts`. It walks imports
  transitively, JSON imports included.
  - Positive control (red): `src/testing.ts` reaches `contracts/studio/settings/fixtures` through
    `src/client/settings-fixture.ts`.
  - Guard: `src/index.ts` and `src/shell.ts` of mission-shell and `src/index.ts` of mission-ui do not reach those
    fixtures (FR-007).

  Needs: none. Paths: A `packages/mission-shell/test/logic/settings-boundary.test.ts`.
- [ ] T030 [P] [US2] Add `packages/mission-shell/test/logic/settings-surface.test.ts`.
  - Red: `src/shell.ts`, read as text, re-exports exactly the plan D12 names, and each value imports from its
    module.
  - Guard: the pre-existing `ShellHost` members and `safe*` wrappers keep their signatures, and no `Shell.svelte`,
    `src/ui/**` or `src/controller/**` source references a settings entry point (SC-003 mount half).
  - Guard (FR-009): `packages/mission-shell/src/settings/host-settings.ts`, `src/core/late-results.ts` and
    `packages/mission-ui/src/contract/settings/rules.ts`, read as text, never mention `hostLabel`, so no decision
    function can take the host kind label.

  Needs: none. Paths: A `packages/mission-shell/test/logic/settings-surface.test.ts`.
- [ ] T031 [US2] Commit T026 to T030 alone (`test(shell): red settings host surface tests`) and record
  `red.sh 4 phase`.
  Needs: T026 to T030. Paths: none.

### Green: implementation

- [ ] T032 [US2] In `packages/mission-shell/src/core/host.ts`, declare the seven optional members of plan D12, with
  types from the deep path by `import type` only. Amend the header: the settings members are called only from
  `src/settings/host-settings.ts`. The existing members, wrappers and call sites are unchanged.
  Needs: T031. Paths: M `packages/mission-shell/src/core/host.ts`.
- [ ] T033 [US5] Implement `packages/mission-shell/src/core/late-results.ts`: `createLateResults({ nextId })` with
  `issue(subject, binding)` and `accept(subject, result, currentProject)`, per FR-026 and `data-model.md`
  § Late-result helper state. Subjects are opaque strings, so the file spells no settings literal and has no
  runtime mission-ui import. An accepted answer settles its request whatever its outcome.
  Needs: T031. Paths: M `packages/mission-shell/src/core/late-results.ts`.
- [ ] T034 [US5] Implement `packages/mission-shell/src/settings/host-settings.ts` with the seven `safe*` entry points and
  the plan D12 signatures. Follow the contract § Entry points order, including plan D8 steps 1 to 5 (operator
  OQ-1). Each entry point guards only the host call, logs nothing, and calls `validateResult` from the deep path.
  Settings literals come from mission-ui's `constants.ts` only (`pnpm lint:data-driven` stays clean). No entry point
  takes or reads the host label (FR-009).
  Needs: T032, T033. Paths: M `packages/mission-shell/src/settings/host-settings.ts`.
- [ ] T035 [US2] Implement `packages/mission-shell/src/client/settings-fixture.ts`, which imports the named fixtures by
  JSON import, and `createSettingsFixtureHost(options)`, which supplies any capability set and answers from
  fixtures. Export `settingsFixtures` and `createSettingsFixtureHost` from `packages/mission-shell/src/testing.ts`
  only (FR-007, FR-011). Re-export the plan D12 names from `packages/mission-shell/src/shell.ts`. Settings literals
  (capability, tool and code names) come only from mission-ui's `constants.ts`, because `settings-fixture.ts` is
  outside the data-driven allow-list; `pnpm lint:data-driven` stays clean.
  Needs: T034. Paths: M `packages/mission-shell/src/client/settings-fixture.ts`, `packages/mission-shell/src/{testing,shell}.ts`.
- [ ] T036 [US1] In `eslint.config.mjs`, add `**/settings-fixture` and `**/contracts/studio/**/*.json` to
  `SHELL_BOUNDARY_PATTERNS`, and add `**/client/settings-fixture.ts` to the boundary block's `ignores` (plan D12).
  Show that a production shell file importing either pattern now fails lint, with a throwaway probe that is not
  committed.
  Needs: T035. Paths: M `eslint.config.mjs`.
- [ ] T037 [US1] Make the four test files green. Run the phase checks of the Independent test and record each
  output. Confirm that every pre-existing mission-shell logic test passes unchanged (SC-003 evidence: "logic tests
  pass unchanged; browser mount tests not run (#69)").
  - Record the SC-005 evidence of quickstart § 5 for the four phase 4 test files.
  - Record the plan's SC-006 table ("Test per row"): for each row, the named tests and the phase evidence where they
    passed (phase 2 for `settings_parity.rs` and `settings_health.rs`, phase 3 for `settings-parity.test.ts`, this
    phase for the rest).
  Needs: T036. Paths: M phase 4 source files only if the checks require.

**Checkpoint**: mission 029 can import the whole consumer surface (spec § Consumer surface; plan § Consumer surface
test per row).

---

## Dependencies

- Phase 1 → phase 2 → phase 3 → phase 4 (`base.sh` refuses otherwise).
  - Phase 2 and phase 3 both read phase 1's fixtures.
  - Phase 3 mirrors phase 2, so the Rust results are the reference when a fixture is disputed.
  - Phase 4 calls phase 3's decoders and validator.
- Within phase 1, T002 to T006 are independent files ([P]), then T001's README check and T007.
- Within phases 2 to 4, the red tasks marked [P] are separate files; a task that extends a file another task adds
  (T009, T019, T027) follows it. Then the red commit. Then the green tasks:
  - phase 2: T012 → (T013, T014, T015 in parallel) → T016 → T017;
  - phase 3: T021 → (T022, T023) → T024 → T025;
  - phase 4: (T032, T033) → T034 → T035 → T036 → T037.

## Parallel examples

- Phase 1: T002, T003, T004, T005 and T006 write disjoint fixture files.
- Phase 2: T013 (`capabilities.rs`), T014 (`tools.rs`, `health.rs`) and T015 (`prefs.rs`) after T012.
- Phase 4 red: T028 (`late-results.test.ts`), T029 (`settings-boundary.test.ts`) and T030
  (`settings-surface.test.ts`) alongside T026, then T027 (`host-settings.test.ts`).

## Implementation strategy

- **MVP (US1 + US3 on the Rust side):** phases 1 and 2 give a pinned contract that hosts 016 and 017 can build
  against.
- Phase 3 brings the TypeScript side into agreement (US1 complete).
- Phase 4 delivers the shell surface mission 029 consumes (US2, US5).

Each phase is reviewed on its own, with the lenses of `review-plan.mjs phase N`.
