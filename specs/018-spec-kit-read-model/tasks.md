---
description: "Tasks for the Spec Kit read model, contract and client port (mission 018)"
---

# Tasks: Spec Kit read model, contract and client port

**Input:** `specs/018-spec-kit-read-model/`:

- plan.md: Summary, Technical Context, Project Structure, Phases and the shared-path table;
- spec.md: US1 to US3, FR-001 to FR-020, SC-001 to SC-007;
- research.md: R1 to R17;
- data-model.md;
- contracts/client-port.md, contracts/stage-derivation.md and contracts/no-copy.md;
- adr/0001-spec-kit-client-port.md;
- quickstart.md.

**Tests:** required (constitution VIII). Every phase starts with one tests-only red commit, recorded with
`.specify/extensions/story/scripts/red.sh <N> phase`. Implementation follows, and the phase ends with its checks
and one implementation commit (or a few, each signed off and conventional).

**Phases** follow plan.md § Phases, not story priority:

1. contract and gate (US1);
2. Rust side (US1, constitution III);
3. fixture corpus (US3);
4. port and stub (US2).

The stub serves the generated fixtures JSON, so US3 comes before US2.

**`<core>`** is the core crate at phase start: `studio-core` (library `studio_core`) once mission 005 is on main,
otherwise `kitty-core` (`kitty_core`). Resolve it before the phase starts and write the resolved name.

**Profile-neutral:** the implementer of each phase comes from `tooling/speckit/bin/route-implementer.mjs`. Phase 2 is
Rust only, phase 4 TypeScript only, and phases 1 and 3 are Node scripts and contract data, with one Rust edit in
phase 3.

**Preconditions for phase 1:**

- missions 014, 008, 009 and 005 are on main and merged into this branch by `/ocelle-land` (plan.md Risks);
- `pnpm install --frozen-lockfile` has run.

No dependency is added.

## Format: `[ID] [P?] [Story] Description`

- **[P]:** can run in parallel (different files, no dependency on an open task).
- **[Story]:** US1 to US3 from spec.md. Each task names the FR, SC and research entries it serves.

---

## Phase 1: Contract and gate (User Story 1, P1)

**Goal:** a Studio-owned, versioned OpenAPI 3.1 read model in `contracts/spec-kit/read-model/` that:

- has its own generation and check;
- is chained into `contract:generate`, `contract:check` and `test:contract`;
- passes the construct, derivation and per-document coherence checks;
- fails closed on zero documents;
- is kept out of the vendored spec-kitty pin, drift and remote checks.

**Independent test:** on the branch, `pnpm contract:generate` leaves git clean, and
`pnpm contract:check && pnpm test:contract` passes with `spec-kit-contract: validated <n> documents` and n > 0.
`node scripts/gate-proof.mjs local --only contract` proves plants 1 to 3. quickstart.md § 1, without the fixture
lines.

### Red: tests first (one tests-only commit, then `red.sh 1 phase`)

- [ ] T001 [P] [US1] Create `scripts/spec-kit-contract/check.test.mjs` with the red cases R10 lists for the check
  (FR-007, FR-009, SC-001). Each runs `check.mjs` on a scratch copy built in a temp directory:
  - a missing required field, a wrong type, and an unknown `Stage.state` (data-model.md `Stage.state`) each fail,
    naming file and rule;
  - zero examples exits non-zero;
  - a generated file edited by hand fails the byte comparison;
  - a `schemaVersion` outside `^0\.[0-9]+$` (data-model.md § Version field) fails;
  - an integer outside its range (data-model.md `Count`, `Size`) fails in ajv.
- [ ] T002 [P] [US1] Create `scripts/spec-kit-contract/rust-safe.test.mjs`: one failing schema per rejected construct
  of R9, plus a passing schema that uses every allowed construct (FR-005).
  - The rejected constructs include a boolean discriminator, matching data-model.md `Project.constitution`'s string
    `state`.
  - Each case names the construct and the JSON pointer.
- [ ] T003 [P] [US1] Create `scripts/spec-kit-contract/derivation.test.mjs` with every red case of
  contracts/stage-derivation.md § Red cases (FR-003, FR-003a, SC-004):
  - rows 1 to 8 with a wrong stage, and rows 2 to 8 with one required item removed;
  - a known stage with empty evidence (data-model.md `Stage.evidence`);
  - unknown content without an `unknown-content` item (data-model.md `UnknownEntry.rawKind`);
  - invariants 6 to 8.
- [ ] T004 [P] [US1] Create `scripts/spec-kit-contract/coherence.test.mjs` with the per-document cases of
  data-model.md § Coherence, rule 5, plus the R10 cases that use in-test situations:
  - an `UnknownValue.reason` outside its field's set (data-model.md `Project.specKitVersion`, `Project.integration`,
    `FeatureSummary.title`);
  - `Project.featureCount` ≠ the number of features;
  - `FeatureSummary.taskCount` disagreeing with `getTasks`;
  - a list summary disagreeing with its detail;
  - a missing or extra read under rule 6.

  Each failure names the rule, the file and the feature.
- [ ] T005 [P] [US1] Create `scripts/spec-kit-contract/wiring.test.mjs` and `scripts/spec-kit-contract/layout.test.mjs`
  as R10 specifies (FR-008, FR-009):
  - **wiring:** `package.json`'s `contract:generate`, `contract:check` and `test:contract` contain the spec-kit
    commands in the R10 order;
  - **layout:** no path that `scripts/contract/common.mjs` `LAYOUT` resolves for the pin, drift or verify-remote code
    lies under `contracts/spec-kit/`. `LAYOUT.typesDir` is handled as R10 states.
- [ ] T006 Commit T001 to T005 alone: tests only, subject `test(contract): …`, signed off. Then run
  `.specify/extensions/story/scripts/red.sh 1 phase`. The result must be `red: true`, and every test file must load:
  failures come from missing scripts or assertions, never from syntax errors.

### Green: implementation

- [ ] T007 [US1] Write the contract under `contracts/spec-kit/read-model/` per R1, R2, R6, R7 and data-model.md:
  - `openapi.yaml` with the 8 operations of data-model.md § Operations;
  - `schemas/*.yaml` for every component, citing data-model.md:
    - `Project.kind`, `Project.specKitVersion`, `Project.integration`, `Project.constitution`,
      `Project.featureDirectory`, `Project.featureCount`;
    - `FeatureSummary.id`, `FeatureSummary.title`, `FeatureSummary.path`, `FeatureSummary.stage`,
      `FeatureSummary.documentCount`, `FeatureSummary.taskCount`;
    - `Stage.state`, `Stage.value`, `Stage.evidence`;
    - `DocumentRef.kind`, `DocumentRef.path`, `DocumentRef.size`;
    - the `DocumentContent` branches;
    - the `Tasks` states;
    - `TaskGroup.title`, `Task.id`, `Task.parallel`, `Task.story`;
    - `UnknownEntry.rawKind`;
    - `ChecklistSummary`;
    - `WorkflowRun.state`, `WorkflowRun.featureId`, `WorkflowRun.startedAt`, `WorkflowRun.endedAt`;
    - `ChangeEvent.seq`, `ChangeEvent.kind`, the `reset` reasons including `opened`;
    - `ResourceRef.type`;
    - `NotFound`;
    - the `schemaVersion` carriers of § Version field.
  - At least one example per schema in `examples/*.yaml`, one of them a truncated `DocumentContent` at
    `DOCUMENT_TEXT_CAP` (R7).
  - `CHANGELOG.md` at 0.1.0.

  Serves FR-001 to FR-004, FR-006 and SC-001.
- [ ] T008 [P] [US1] Write `contracts/spec-kit/read-model/stage-derivation.md` (the human table, copied from
  contracts/stage-derivation.md) and `stage-derivation.yaml` (its machine form, the input to `derivation.mjs`).
  Write `contracts/spec-kit/README.md` (ownership, the version policy of R2, the layout of plan.md § Project
  Structure). Serves FR-003a and FR-006.
- [ ] T009 [US1] Implement `scripts/spec-kit-contract/generate.mjs` per R10, writing:
  - `contracts/fixtures/spec-kit.openapi.json`: the dereferenced bundle, with the document count under an `x-` key
    (verify-1 note on PLAN-CI-PERF-1-002);
  - `contracts/fixtures/spec-kit.examples.json` and `spec-kit.routes.json`, each with its count;
  - `packages/mission-ui/src/contract/spec-kit.types.generated.ts` (openapi-typescript 7.13.0);
  - `packages/mission-shell/src/contract/spec-kit.generated.ts`: the schema-derived lists of R17, and no port list.

  Export the pure generators for `check.mjs`. Serves FR-007.
- [ ] T010 [US1] Implement `scripts/spec-kit-contract/rust-safe.mjs`, `derivation.mjs` and `coherence.mjs` (rule 5
  and the in-test situation API that phase 3 extends), per R9, contracts/stage-derivation.md and data-model.md
  § Coherence. Serves FR-003a, FR-005 and SC-004.
- [ ] T011 [US1] Implement `scripts/spec-kit-contract/check.mjs` per R10. It:
  - regenerates in memory and byte-compares;
  - validates every example with ajv and ajv-formats;
  - runs rust-safe, derivation and coherence;
  - prints `spec-kit-contract: validated <n> documents`;
  - exits 2 on n = 0.

  Serves FR-007, FR-009 and SC-001.
- [ ] T012 [US1] Chain the scripts in `package.json` exactly as R10 gives:
  - `contract:generate`, `contract:check` and `test:contract`;
  - `no-copy` and `no-parse` are added to `contract:check` in phase 3, so wiring.test.mjs asserts the phase-1 form
    now and the full form after T031.

  Run `pnpm contract:generate` and commit the generated files. Serves FR-007 and FR-008.
- [ ] T013 [P] [US1] Update `docs/ci.md` (the `contract` gate row now names the Spec Kit check) and `README.md` (the
  `contracts/fixtures/` paragraph and table list the three spec-kit JSON files), per plan.md Phase 1 "Docs made
  untrue here".
- [ ] T014 [US1] Append plants 1 to 3 of R10 to `gates/plants/contract/plant.json` (FR-007, FR-005, FR-003a):
  1. an example that violates the schema;
  2. a `type: [string, "null"]` construct;
  3. a stage flipped against the table.

  Each is an anchored overlay with the `expectFailPattern` R10 gives, and none names a raw-tree path. Keep 008's
  entries unchanged.
- [ ] T015 Run all of the following:
  - `pnpm contract:generate` (git clean afterwards);
  - `pnpm contract:check && pnpm test:contract`;
  - `pnpm contract:drift` (no `contracts/spec-kit/` path in its output, FR-008);
  - `pnpm hygiene`;
  - `node scripts/gate-proof.mjs local --only contract`.

  Record the contract gate step time and the proof-leg time against the plan.md Technical Context budgets. A breach
  stops the phase for the operator. Commit the implementation (`feat(contract): …`, signed off).

**Checkpoint:** contract gate and proof green; ready for `tdd-check.sh 1` and review.

---

## Phase 2: Rust side of the contract (User Story 1, constitution III)

**Goal:** serialization-only structs in `<core>` for every document the schema defines. A wire test round-trips
every example to equivalent JSON (R8), compares each struct's and variant struct's field set from serde with the
bundle, and fails on a zero count.

**Independent test:** `cargo test -p <core> --test spec_kit_wire` passes. `cargo fmt --all --check` and
`cargo clippy --workspace --all-targets --frozen -- -D warnings` pass. `node scripts/gate-proof.mjs local --only rust`
proves the rust plant. quickstart.md § 2, examples class.

### Red: tests first (one tests-only commit, then `red.sh 2 phase`)

- [ ] T016 [US1] Create `crates/<core>/tests/spec_kit_wire.rs` per R8 and R9 (FR-005a, SC-007). It:
  - reads `contracts/fixtures/spec-kit.openapi.json` and `spec-kit.examples.json` with `serde_json` only;
  - round-trips each example through `<core>::spec_kit` and asserts `Value` equality (R8);
  - for each struct and variant struct, compares the field names serde reports (the R9 mechanism) with the bundle's
    properties for that component or `oneOf` branch, excluding the discriminator;
  - asserts each class count equals the bundle's `x-` count and is ≥ 1.

  The test fails to compile or fails until T018. No inline `#[cfg(test)]` module.
- [ ] T017 Commit T016 alone (`test(core): …`, signed off), then run
  `.specify/extensions/story/scripts/red.sh 2 phase`. It must report `red: true`.

### Green: implementation

- [ ] T018 [US1] Create `crates/<core>/src/spec_kit.rs` with serde structs only, per R9:
  - `deny_unknown_fields`, with the renames R9 lists;
  - tagged enums with one named struct per variant;
  - `Option` with `skip_serializing_if`;
  - `u32` or `u64` sized to each data-model.md range, which the structs do not check (R9, PLAN-CONTRACT-1-008 (a));
  - no file access and no reader (FR-020).

  Add `pub mod spec_kit;` to `crates/<core>/src/lib.rs`. Cite data-model.md: `Project.*`, `FeatureSummary.*`,
  `Stage.*`, `DocumentRef.*`, `UnknownEntry.*`, `WorkflowRun.*`, `ChangeEvent.*` and `ResourceRef.type`. Serves
  FR-005a.
- [ ] T019 [US1] Append the rust plant of R10 to `gates/plants/rust/plant.json`: a Rust-only `Option` field added to
  one struct, with the `expectFailPattern` R10 gives. Keep the existing entries.
- [ ] T020 Run `cargo fmt --all --check`, `cargo clippy --workspace --all-targets --frozen -- -D warnings`,
  `cargo test --workspace --frozen` and `node scripts/gate-proof.mjs local --only rust`. Commit (`feat(core): …`,
  signed off).

**Checkpoint:** the rust gate and its proof are green, and the examples class round-trips.

---

## Phase 3: Fixture corpus (User Story 3, P3)

**Goal:** six raw Spec Kit 1.4.8 trees generated outside the repository, scrubbed and recorded, with:

- hand-authored model YAML that mirrors them;
- the change script and its replacement documents;
- `PROVENANCE.md` and a `NOTICE` section;
- the no-copy and no-parse checks;
- the model fixtures joining every check and the Rust wire test.

**Independent test:**

- `pnpm contract:check && pnpm test:contract` passes with `no-copy: 0 findings` and `no-parse: 0 findings`;
- `pnpm hygiene` reports 0;
- `cargo test -p <core> --test spec_kit_wire` covers the fixtures class;
- `node scripts/gate-proof.mjs local --only contract` proves plant 4;
- quickstart.md § 4, including the manual SC-005 check.

### Red: tests first (one tests-only commit, then `red.sh 3 phase`)

- [ ] T021 [P] [US3] Create `scripts/spec-kit-contract/no-copy.test.mjs` with every case of contracts/no-copy.md
  § Tests: a scratch tree per case; name copy; body copy at ≥ 250 chars; stock checklist text not flagged; 199 chars
  not flagged; empty corpus and empty stock set exit 2. Serves FR-017.
- [ ] T022 [P] [US3] Create `scripts/spec-kit-contract/no-parse.test.mjs` per R13 (FR-019). A seeded reference to the
  raw-tree path from a file outside the closed allow-list fails, and every allow-listed file passes.
- [ ] T023 [US3] Extend `scripts/spec-kit-contract/coherence.test.mjs` and `derivation.test.mjs` with the step red
  cases of R10 (data-model.md § Coherence; contracts/client-port.md § Scripted sequence):
  - a partial replacement that breaks rule 4, rule 1 or rule 2;
  - a replacement the step's event does not cover (data-model.md "Reads a change covers");
  - a stage that no longer follows from its evidence;
  - a new feature without its `getTasks`;
  - a new document without its content read;
  - per R11, a situation that is not a complete view.
- [ ] T024 [US3] Extend `scripts/spec-kit-contract/check.test.mjs` so it:
  - fails on zero model fixtures;
  - fails on a `changes.yaml` step whose event breaks data-model.md `ChangeEvent.seq` (not +1 within the
    subscription, or not opening with `reset` `opened` at 1, R5).
- [ ] T025 [US3] In `crates/<core>/tests/spec_kit_wire.rs`, add the fixtures class: round-trip every document of
  `contracts/fixtures/spec-kit.fixtures.json`, with its count floor (SC-007, FR-005a).
- [ ] T026 Commit T021 to T025 alone (`test(contract): …`, signed off), then run
  `.specify/extensions/story/scripts/red.sh 3 phase`. It must report `red: true`.

### Green: implementation

- [ ] T027 [US3] Generate the six raw trees outside the repository with Spec Kit 1.4.8, using exactly the R11
  command line (`specify init <name> --integration generic --integration-options="--commands-dir .agent-commands"
  --script sh --non-interactive --ignore-agent-tools`).
  - Run the stock commands from `.agent-commands/` with the fixed arguments R11 lists, one tree per situation of
    US3 scenario 5.
  - Apply only the hand edits R11 allows.
  - Keep only the entries R11 allows, then run `tooling/speckit/bin/redact-sandbox-paths.sh`.
  - Copy the trees into `contracts/spec-kit/fixtures/raw/<situation>/`.

  No Studio record may be copied in (FR-017). Serves FR-015 and FR-016.
- [ ] T028 [US3] Hand-author the contract-shaped model documents in `contracts/spec-kit/fixtures/model/<situation>/*.yaml`
  (each situation a complete view, rule 6), and the replacement documents in `model/<base>/steps/*.yaml`.
  - Each mirrors its raw tree. No script reads the raw trees (FR-015a, FR-019).
  - Write `contracts/spec-kit/read-model/changes.yaml` with the six steps of contracts/client-port.md § Scripted
    sequence, citing data-model.md `ChangeEvent.seq`, `ChangeEvent.kind` and `ResourceRef.type`.
- [ ] T029 [US3] Complete `contracts/spec-kit/fixtures/PROVENANCE.md` with every item of R11 and quickstart.md § 4.
  Add the Spec Kit section to `NOTICE` (upstream, version, commit, paths, licence text from the pinned source).
  Serves FR-015 and FR-015a.
- [ ] T030 [US3] Implement `scripts/spec-kit-contract/no-copy.mjs` (contracts/no-copy.md: root argument, tracked files
  only, 200-char windows, stock-set exclusion, fail-closed exits) and `no-parse.mjs` (R13 allow-list). Serves FR-017
  and FR-019.
- [ ] T031 [US3] Extend the scripts:
  - `generate.mjs` writes `contracts/fixtures/spec-kit.fixtures.json` and `spec-kit.changes.json`, each with its
    count;
  - `check.mjs` validates the model fixtures and the steps;
  - `coherence.mjs` applies all six rules per situation, and rules 1 to 4, rule 6 and the derivation invariants on
    the view after every step.

  Add `no-copy` and `no-parse` to `contract:check` in `package.json` (R10). Add `contracts/spec-kit/fixtures/raw/**`
  to the ESLint `ignores` in `eslint.config.mjs` (R14). Run `pnpm contract:generate`.
- [ ] T032 [P] [US3] Update `README.md`: the `contracts/fixtures/` table gains the fixtures and changes JSON.
- [ ] T033 [US3] Append plant 4 to `gates/plants/contract/plant.json`. It is the anchored body-copy edit of
  contracts/no-copy.md § Gate-proof plant on `contracts/spec-kit/fixtures/PROVENANCE.md`, with `expectFailPattern`
  `text copied from`.
  - It runs after T029, so PROVENANCE.md and its anchor line exist.
  - Update `scripts/spec-kit-contract/wiring.test.mjs` to the full R10 `contract:check` form, with no-copy and
    no-parse.
- [ ] T034 Run all of the following:
  - `pnpm contract:generate` (clean);
  - `pnpm contract:check && pnpm test:contract`;
  - `pnpm hygiene`;
  - `pnpm lint`;
  - `cargo test -p <core> --test spec_kit_wire`;
  - `node scripts/gate-proof.mjs local --only contract`.

  Check the corpus size against PROVENANCE.md. Perform the manual SC-005 check in a scratch directory outside the
  repository, and note its outcome for the review. Commit (`feat(contract): …`, signed off).

**Checkpoint:** the contract and rust gates and their proofs are green, and the corpus is recorded. The reviewer
checks R13's dynamic-path caveat and SC-005.

---

## Phase 4: Port and stub (User Story 2, P2)

**Goal:** ADR 0001 applied. It delivers:

- the `SpecKitClient` port, with `checkEnvelope` and `createSeqTracker`;
- the port's hand-written lists in `src/contract/spec-kit-port.ts` (R17);
- `createSpecKitStub` with `fail` (per operation or per request), `hold`, `stream`, `skipSeq`, `advance` and
  `drain`;
- every test in contracts/client-port.md § Tests, in the `logic` project;
- no-I/O and data-driven clean;
- the existing `MissionStatusClient` tests unchanged.

**Independent test:**

- `pnpm --filter @moes-media/mission-shell typecheck && pnpm --filter @moes-media/mission-shell test:logic`;
- `pnpm lint:no-io && pnpm test:no-io`;
- `pnpm lint:data-driven`;
- `node scripts/gate-proof.mjs local --only mission-shell`;
- quickstart.md § 3.

### Red: tests first (one tests-only commit, then `red.sh 4 phase`)

- [ ] T035 [P] [US2] Create `packages/mission-shell/test/logic/spec-kit/port-coverage.test.ts` with the three
  comparisons of contracts/client-port.md § Coverage and the two seeded mutations of R15: an extra route and an extra
  `ChangeEvent.kind`. Each names what is missing. Serves FR-011 and SC-003.
- [ ] T036 [P] [US2] Create `packages/mission-shell/test/logic/spec-kit/stub.test.ts` with every row of
  contracts/client-port.md § Tests:
  - every read over every situation validates (SC-002);
  - the scripted sequence: literal assertions on every read each step changes, `seq` +1 from `reset` `opened` at 1,
    and `getTasks` G `absent`;
  - every listed id and path answers before and after each step, and unknown ones answer the declared 404;
  - `fail` per operation and per request (a mixed-outcome row);
  - `hold` and `release`;
  - `stream: 'break'`;
  - `skipSeq` detected by `createSeqTracker`.

  Serves FR-012, FR-012a and US2 scenarios 1, 2 and 6 to 8.
- [ ] T037 [P] [US2] Create `packages/mission-shell/test/logic/spec-kit/envelope.test.ts`:
  - `checkEnvelope` returns `unsupported-version` with `received` and no `value` for `"1.0"` and `"0.2"`, and
    `malformed` for a missing field (data-model.md § Version field; R2; PLAN-TESTABILITY-1-003 (a));
  - the stub routes injected bad documents through it.
- [ ] T038 [US2] Update the two entry key lists in `packages/mission-shell/test/port-coverage.test.ts` to expect the
  port exports on `.` and `createSpecKitStub` on `./testing` (plan.md Phase 4). `test/package.test.ts` stays
  unchanged.
- [ ] T039 Commit T035 to T038 alone (`test(shell): …`, signed off), then run
  `.specify/extensions/story/scripts/red.sh 4 phase`. It must report `red: true`.

### Green: implementation

- [ ] T040 [US2] Write `packages/mission-shell/src/contract/spec-kit-port.ts`, the port's own lists, written by hand:
  `SPEC_KIT_CLIENT_OPERATIONS`, `SPEC_KIT_CHANGE_KINDS` (including `failed`), the resource types and the failure
  kinds. This file is the independent side of the FR-011 coverage test (R17, F6 confirmed). Serves FR-011.
- [ ] T041 [US2] Write `packages/mission-shell/src/client/spec-kit/port.ts`, per contracts/client-port.md § Port,
  § Envelope check and § Sequence tracker:
  - `SpecKitClient`, with `SpecKitParams`, `SpecKitRefusal` and `SpecKitResult` derived from the generated
    operations, and only `ConnectionState` imported from `client/port.ts`;
  - `checkEnvelope`;
  - `createSeqTracker`;
  - the failure-to-connection-state mapping of ADR 0001.

  No vocabulary literals outside the allow-listed contract files (R17). Serves FR-010 and FR-013.
- [ ] T042 [US2] Write `packages/mission-shell/src/client/spec-kit/stub.ts` and `index.ts`, per contracts/client-port.md
  § Stub. It has:
  - JSON imports of the generated fixtures and changes;
  - every document routed through `checkEnvelope`;
  - `fail` taking a map, or a function of the request params;
  - `hold` and `release`, `advance` and `drain`, `breakStream`, and `skipSeq`;
  - no timers.

  Add `stub.ts` to the shell boundary block's `ignores` in `eslint.config.mjs` (plan.md shared paths). Serves FR-012,
  FR-012a and FR-013.
- [ ] T043 [US2] Export the port from `packages/mission-shell/src/index.ts` and `createSpecKitStub` from
  `packages/mission-shell/src/testing.ts`, one line each. Do not change `MissionStatusClient` or its consumers
  (FR-014).
- [ ] T044 [P] [US2] Update the Entries table of `packages/mission-shell/README.md` and the `packages/mission-shell`
  row of the root `README.md` layout.
- [ ] T045 [US2] Append the mission-shell plant to `gates/plants/mission-shell/plant.json`: an anchored edit of
  `contracts/fixtures/spec-kit.routes.json` adding `plantExtraOperation`, with `expectFailPattern`
  `plantExtraOperation`.
- [ ] T046 Run all of the following:
  - `pnpm typecheck`;
  - `pnpm --filter @moes-media/mission-shell test:logic`;
  - the existing mission-shell suites, unchanged (FR-014);
  - `pnpm lint`, `pnpm lint:no-io && pnpm test:no-io`, `pnpm lint:data-driven` (no allow-list change);
  - `pnpm contract:check && pnpm test:contract`;
  - `pnpm hygiene`;
  - `node scripts/gate-proof.mjs local --only mission-shell`.

  Record the final contract gate step, proof-leg and `all` times in `docs/ci.md` against the plan.md budgets. A
  breach stops the phase for the operator. Commit (`feat(shell): …`, signed off).

**Checkpoint:** the mission-shell, no-I/O, data-driven, contract and rust gates and their proofs are green; ready for
`tdd-check.sh 4`, review and the feature summary.

---

## Dependencies & execution order

- Phase 1 has no in-mission predecessor. Its preconditions are listed above.
- Phase 2 needs phase 1's bundle and examples JSON.
- Phase 3 needs phase 1's scripts. Its T025 needs phase 2's structs.
- Phase 4 needs phase 3's fixtures and changes JSON.
- `.specify/extensions/story/scripts/base.sh N` refuses a phase while the previous one is incomplete.
- Within a phase, the red commit comes first, then the green tasks in ID order. [P] tasks may run in parallel.

## Parallel examples

- **Phase 1 red:** T001, T002, T003, T004 and T005 are separate files and can be written together.
- **Phase 1 green:** T008 and T013 can run beside T007 and T009.
- **Phase 3 red:** T021 and T022 together.
- **Phase 4 red:** T035, T036 and T037 together.

## Implementation strategy

- **MVP:** phases 1 and 2, the contract and its Rust side. 019's reader can start on them, and the screens can type
  against them.
- **Then:** phase 3 (realistic fixtures), then phase 4 (the stub the screens use).
- **Each phase:** red commit, `red.sh`, green, `tdd-check.sh N`, independent review. The orchestrator runs `/ocelle-run`
  § 4.
- **Never:** merge main mid-run, or start implementation before the operator's tasks gate and the operator's explicit
  go-ahead for implementation.

## Traceability

| Requirement | Tasks |
|---|---|
| FR-001, FR-002, FR-004, FR-006 | T007, T008, T001 |
| FR-003, FR-003a, SC-004 | T003, T008, T010, T023, T031 |
| FR-005 | T002, T010 |
| FR-005a, SC-007 | T016, T019, T018, T025 |
| FR-007, FR-008, FR-009, SC-001 | T001, T005, T014, T009, T011, T012, T024 |
| FR-010, FR-013 | T041, T042, T046 |
| FR-011, SC-003 | T035, T045, T040 |
| FR-012, FR-012a, SC-002 | T036, T037, T042 |
| FR-014 | T038, T043, T046 |
| FR-015, FR-015a, FR-016, SC-005 | T027, T028, T029, T034 |
| FR-017 | T021, T033, T030 |
| FR-018 | T027, T028 |
| FR-019 | T022, T030 |
| FR-020 | T018, every phase's review |
| SC-006 | T015, T034, T046 |
