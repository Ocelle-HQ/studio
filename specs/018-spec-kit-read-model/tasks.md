---
description: "Tasks for the Spec Kit read model, contract and client port (mission 018)"
---

# Tasks: Spec Kit read model, contract and client port

**Input:** `specs/018-spec-kit-read-model/`:

- plan.md: Summary, Technical Context, Project Structure, Phases and the shared-path table;
- spec.md: US1 to US3, FR-001 to FR-020, SC-001 to SC-007;
- research.md: R1 to R19;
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

**Core crate:** `studio-core` (library `studio_core`, module `studio_core::spec_kit`); mission 005 is on main.

**Profile-neutral:** the implementer of each phase comes from `tooling/speckit/bin/route-implementer.mjs`. Phase 2 is
mostly Rust, but T019 (a Node test) and T022 (a plant) make it a mixed phase, so it routes to `implementer-ivan`
like phases 1, 3 and 4 (plan.md § Phases). Phase 4 is TypeScript only, and phases 1 and 3 are Node scripts and
contract data, with one Rust edit in phase 3. Review lenses come from `tooling/speckit/bin/review-plan.mjs phase N`.

**Preconditions for phase 1:**

- met: 014, 005, 008, 009 on main, merged at ab9a9b1 (plan.md Risks);
- `pnpm install --frozen-lockfile` has run;
- met: mission 014's FR-016 (Rust) and FR-018 (Node and vitest) are on main. They let `tdd-check.sh` step 2 count a
  module that is missing before the phase as red when the test raises it in-process. A missing module raised in a
  child process the test starts is not covered, so every script test here also imports its script directly
  (analysis U6, U8).

**Red and green evidence** come from mission 014's runner. `story-setup.sh` installs `node_modules` offline in
each worktree, and `story-test.sh` runs the `node`, `contract`, `cargo` and `mission-shell` (vitest `logic` and
svelte-check) suites (analysis U2, U3). A red test that imports a module that does not exist yet is unusable, not
red, so every phase commits a **scaffold** first (`.specify/extensions/story/scripts/scaffold.sh N`): the new modules
with their signatures and no behaviour (analysis U1, U3).

**One pull request.** All four phases land in one PR, so the schema and its Rust structs never reach main apart
(constitution III, analysis I7).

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

- [X] T001 [US1] Scaffold: create `scripts/spec-kit-contract/{generate,check,rust-safe,derivation,coherence}.mjs` with
  their exported function signatures (research R10) and no behaviour: each returns no findings, and each CLI entry
  exits 0. Commit alone (`chore(contract): scaffold …`, signed off), then run
  `.specify/extensions/story/scripts/scaffold.sh 1`. No test file changes.
- [X] T002 [P] [US1] Create `scripts/spec-kit-contract/check.test.mjs` with the red cases R10 lists for the check
  (FR-007, FR-009, SC-001). Each runs `check.mjs` on a scratch copy built in a temp directory:
  - a missing required field, a wrong type, and an unknown `Stage.state` (data-model.md `Stage.state`) each fail,
    naming file and rule;
  - zero examples exits non-zero;
  - a generated file edited by hand fails the byte comparison;
  - a `schemaVersion` outside `^0\.[0-9]+$` (data-model.md § Version field) fails;
  - an integer outside its range (data-model.md `Count`, `Size`) fails in ajv;
  - a `DocumentContent` with `truncated: true` whose `text` exceeds `DOCUMENT_TEXT_CAP` (262144 UTF-8 bytes, R7)
    fails, and so does one with `truncated: false` whose `size` differs from the byte length of `text` (data-model.md
    `DocumentContent.text`, `DocumentContent.size`, `DocumentContent.truncated`; analysis C6). ajv cannot count UTF-8
    bytes, so `check.mjs` adds this rule.
  - Besides running `check.mjs` as a command, the file imports `check.mjs` directly, so that before the phase the
    missing module is raised in-process (analysis U6).
- [X] T003 [P] [US1] Create `scripts/spec-kit-contract/rust-safe.test.mjs`: one failing schema per rejected construct
  of R9, plus a passing schema that uses every allowed construct (FR-005).
  - The rejected constructs include a boolean discriminator, matching data-model.md `Project.constitution`'s string
    `state`.
  - Each case names the construct and the JSON pointer.
- [X] T004 [P] [US1] Create `scripts/spec-kit-contract/derivation.test.mjs` with every red case of
  contracts/stage-derivation.md § Red cases (FR-003, FR-003a, SC-004):
  - rows 1 to 8 with a wrong stage, and rows 2 to 8 with one required item removed;
  - a known stage with empty evidence (data-model.md `Stage.evidence`);
  - unknown content without an `unknown-content` item (data-model.md `UnknownEntry.rawKind`);
  - invariants 6 to 8.
- [X] T005 [P] [US1] Create `scripts/spec-kit-contract/coherence.test.mjs` with the per-document cases of
  data-model.md § Coherence, rule 5, plus the R10 cases that use in-test situations:
  - an `UnknownValue.reason` outside its field's set (data-model.md `Project.specKitVersion`, `Project.integration`,
    `FeatureSummary.title`);
  - `Project.featureCount` ≠ the number of features;
  - `FeatureSummary.taskCount` disagreeing with `getTasks`;
  - a list summary disagreeing with its detail;
  - a missing or extra read under rule 6.

  Each failure names the rule, the file and the feature.
- [X] T006 [P] [US1] Create `scripts/spec-kit-contract/wiring.test.mjs` and `scripts/spec-kit-contract/layout.test.mjs`
  as R10 specifies (FR-008, FR-009):
  - **wiring:** `package.json`'s `contract:generate`, `contract:check` and `test:contract` contain the spec-kit
    commands in the R10 order;
  - **layout:** no path that `scripts/contract/common.mjs` `LAYOUT` resolves for the pin, drift or verify-remote code
    lies under `contracts/spec-kit/`. `LAYOUT.typesDir` is handled as R10 states.
- [X] T007 Commit T002 to T006 alone: tests only, subject `test(contract): …`, signed off. Then run
  `.specify/extensions/story/scripts/red.sh 1 phase`. The result must be `red: true`, and every test file must load:
  the scaffold provides every module, so failures come from assertions, never from syntax errors or missing
  modules (analysis I10).

### Green: implementation

- [X] T008 [US1] Write the contract under `contracts/spec-kit/read-model/` per R1, R2, R6, R7 and data-model.md:
  - `openapi.yaml` with the 8 operations of data-model.md § Operations;
  - `schemas/*.yaml` for every component, citing data-model.md:
    - `Project.kind`, `Project.specKitVersion`, `Project.integration`, `Project.constitution`,
      `Project.featureDirectory`, `Project.featureCount`;
    - `FeatureSummary.id`, `FeatureSummary.title`, `FeatureSummary.path`, `FeatureSummary.stage`,
      `FeatureSummary.documentCount`, `FeatureSummary.taskCount`;
    - `KnownString.value`, `UnknownValue.reason` (with the per-field reason sets);
    - `Stage.state`, `Stage.value`, `Stage.evidence`, and the `Evidence` kinds and fields of
      contracts/stage-derivation.md § Inputs;
    - `DocumentRef.kind`, `DocumentRef.path`, `DocumentRef.size`;
    - `DocumentContent.encoding`, `DocumentContent.path`, `DocumentContent.size`, `DocumentContent.truncated`,
      `DocumentContent.text`;
    - `Tasks.state`, `Tasks.path`, `Tasks.groups`, `Tasks.unknown`;
    - `TaskGroup.title`, `TaskGroup.line`, `TaskGroup.tasks`, `Task.line`, `Task.checked`, `Task.text`, `Task.id`,
      `Task.parallel`, `Task.story`;
    - `UnknownEntry.path`, `UnknownEntry.rawKind`, `UnknownEntry.line`;
    - `ChecklistSummary.path`, `ChecklistSummary.total`, `ChecklistSummary.checked`;
    - `WorkflowRun.id`, `WorkflowRun.workflow`, `WorkflowRun.state`, `WorkflowRun.featureId`,
      `WorkflowRun.startedAt`, `WorkflowRun.endedAt`, `WorkflowRun.steps`;
    - `ChangeEvent.seq`, `ChangeEvent.kind`, `ChangeEvent.reason` (including `opened`), `ChangeEvent.resource`;
    - `ResourceRef.type`, `ResourceRef.featureId`, `ResourceRef.path`;
    - `NotFound.type`, `NotFound.title`, `NotFound.resource`;
    - the `schemaVersion` carriers of § Version field.
  - At least one example per schema in `examples/*.yaml`, one of them a truncated `DocumentContent` at
    `DOCUMENT_TEXT_CAP` (R7).
  - `CHANGELOG.md` at 0.1.0.

  Serves FR-001 to FR-004, FR-006 and SC-001.
- [X] T009 [P] [US1] Write `contracts/spec-kit/read-model/stage-derivation.md` (the human table, copied from
  contracts/stage-derivation.md) and `stage-derivation.yaml` (its machine form, the input to `derivation.mjs`).
  Write `contracts/spec-kit/README.md` (ownership, the version policy of R2, the layout of plan.md § Project
  Structure). Serves FR-003a and FR-006.
- [X] T010 [US1] Implement `scripts/spec-kit-contract/generate.mjs` per R10, writing:
  - `contracts/fixtures/spec-kit.openapi.json`: the dereferenced bundle, with the document count under an `x-` key
    (verify-1 note on PLAN-CI-PERF-1-002);
  - `contracts/fixtures/spec-kit.examples.json` and `spec-kit.routes.json`, each with its count;
  - `packages/mission-ui/src/contract/spec-kit.types.generated.ts` (openapi-typescript 7.13.0);
  - `packages/mission-shell/src/contract/spec-kit.generated.ts`: the schema-derived lists of R17, and no port list.

  Export the pure generators for `check.mjs`. Serves FR-007.
- [X] T011 [US1] Implement `scripts/spec-kit-contract/rust-safe.mjs`, `derivation.mjs` and `coherence.mjs`.
  `coherence.mjs` implements all six rules of data-model.md § Coherence as functions over a view, which the phase-1
  red tests exercise with in-test situations. In phase 1, `check.mjs` applies only rule 5 to the examples; phase 3
  applies the rest to the fixtures and the change script (analysis A1). Follow, per R9, contracts/stage-derivation.md and data-model.md
  § Coherence. Serves FR-003a, FR-005 and SC-004.
- [X] T012 [US1] Implement `scripts/spec-kit-contract/check.mjs` per R10. It:
  - regenerates in memory and byte-compares;
  - validates every example with ajv and ajv-formats;
  - runs rust-safe, derivation and coherence;
  - prints `spec-kit-contract: validated <n> documents`;
  - exits 2 on n = 0.

  Serves FR-007, FR-009 and SC-001.
- [X] T013 [US1] Chain the scripts in `package.json` exactly as R10 gives:
  - `contract:generate`, `contract:check` and `test:contract`;
  - `no-copy` and `no-parse` are added to `contract:check` in phase 3, so wiring.test.mjs asserts the phase-1 form
    now and the full form after T035.

  Run `pnpm contract:generate` and commit the generated files. Serves FR-007 and FR-008.
- [X] T014 [P] [US1] Update `docs/ci.md` (the `contract` gate row now names the Spec Kit check) and `README.md` (the
  `contracts/fixtures/` paragraph and table list the three spec-kit JSON files), per plan.md Phase 1 "Docs made
  untrue here".
- [X] T015 [US1] Append plants 1 to 3 of R10 to `gates/plants/contract/plant.json` (FR-007, FR-005, FR-003a):
  1. an example that violates the schema;
  2. a `type: [string, "null"]` construct;
  3. a stage flipped against the table.

  Each is an anchored overlay with the `expectFailPattern` R10 gives, and none names a raw-tree path. Keep 008's
  entries unchanged.
- [X] T015a [US1] Add the C-009 exception of research R18 to `scripts/terminology.test.mjs`, `scripts/terminology.mjs` and `README.md`.
  Prerequisites: T010, T013 (the generated files exist). Found during phase 1 and decided by the operator (option A);
  Spec Kit's upstream term "feature" is allowed only in the exact paths listed below, and nowhere else. Serves
  constitution VII (hygiene, C-009) and research R18; it keeps the FR-007 and FR-009 gates green, but no FR covers
  terminology.
  - **Test first.** In `scripts/terminology.test.mjs`, add these cases. Build the word as the existing F-48 case does
    (`['fea', 'ture'].join('')`). Read the new export through a namespace import
    (`import * as terminology from './terminology.mjs'`) and assert on `terminology.SPEC_KIT_UPSTREAM_TERM_PATHS`;
    never add it to the existing named import, which would fail to link before the export exists and turn every
    terminology case into a load error (T007, analysis I10).
    - `terminology.SPEC_KIT_UPSTREAM_TERM_PATHS` equals exactly the six entries below, in order (widening it is a
      reviewed change).
    - In a temporary tree, a file holding the word at each listed path (a file under the listed directory for the
      directory entry) gives no finding.
    - In the same tree, an unlisted sibling holding the word still gives a finding:
      `packages/mission-shell/src/contract/other.ts`, `packages/mission-shell/src/client/other.ts`, and
      `crates/studio-core/src/other.rs`. A path that only shares a prefix with an entry, such as
      `packages/mission-shell/src/client/spec-kit-extra.ts`, also gives a finding.
    - The existing "the real tree has no finding" case stays.
  - **Red evidence.** The phase-1 red is already recorded (`742c3cf`), and `red.sh` accepts only the labels `phase`
    and `fix-<round>`, so T015a does not run `red.sh`. Commit the test cases alone (`test(scripts): …`, signed off),
    with `node --test scripts/terminology.test.mjs` as the red command: it shows the new cases failing on assertions
    (the export is undefined, the listed paths still give findings), never on a load error. Do not use
    `pnpm test:terminology` for the red: it runs the CLI scan (`node scripts/terminology.mjs`) first, and while the 44
    findings remain the scan exits 1, so `&&` stops before `node --test` runs and the new cases never execute
    (analysis U12). At the phase base the new terminology cases must also fail on assertions; the phase-1 review
    reads that from their per-test lines in `reviews/phase-1/check-final-tests-on-base.log`, not from
    `tdd-check.sh 1`'s overall status, which the phase-1 contract tests already make fail.
  - **Then implement.** In `scripts/terminology.mjs`, export `SPEC_KIT_UPSTREAM_TERM_PATHS` with a comment citing
    018 research R18, and make `scan` drop findings whose root-relative path, with `/` separators, equals a file entry
    or starts with the directory entry (which ends in `/`). `scannedFiles`, `FORBIDDEN` and the CLI output format do
    not change. The entries:
    - `packages/mission-ui/src/contract/spec-kit.types.generated.ts`
    - `packages/mission-shell/src/contract/spec-kit.generated.ts`
    - `packages/mission-shell/src/contract/spec-kit-port.ts`
    - `packages/mission-shell/src/client/spec-kit/`
    - `crates/studio-core/src/spec_kit.rs`
    - `crates/studio-core/tests/spec_kit_wire.rs`
  - **Doc.** In `README.md`, the `Gate: hygiene` row (line 530) says the word "never appears in `packages/*/src` or
    the mission quickstart". Rewrite that clause so it names the rule's whole scope (`packages/*/src`, `.rs` files
    under `crates/*/src` and `crates/*/tests`, the mission quickstart) and the R18 exception: Spec Kit's upstream
    term is allowed only in the paths of `SPEC_KIT_UPSTREAM_TERM_PATHS` (plan.md Phase 1 "Docs made untrue here").
    In the same file, the "Known limits" `terminology` bullet (lines 673 to 676) says the scan covers "the source
    files of `packages/*/src` and … the mission `quickstart.md`". Rewrite it to name the same whole scope (including
    the `.rs` files under `crates/*/src` and `crates/*/tests`) and the same R18 exception (analysis I13).
  - No other path is added. `packages/mission-shell/test/logic/spec-kit/` is not scanned by the rule, so it is not
    listed. No UI component or story is covered.
  - Phases 2 (T017, T018, T021, T029) and 4 (T039, T045 to T047) rely on this exception.
  - Commit the implementation, the README row and the README limits bullet after the test commit
    (`fix(scripts): …`, signed off). Run `pnpm test:terminology` and `pnpm test:scripts`; both pass.

  Paths: modifies `scripts/terminology.test.mjs`, `scripts/terminology.mjs` and `README.md`; adds, deletes or renames
  none. Serves constitution VII (hygiene, C-009) and research R18.
- [x] T016 First record the base figures: the contract gate step, the contract proof leg, and the mission-shell and
  rust legs from main's CI run at the phase-1 base (ab9a9b1's main parent, dbef07a), in the phase-1 measurements.
  Then run all of the following:
  - `pnpm contract:generate` (git clean afterwards);
  - `pnpm contract:check && pnpm test:contract`;
  - `pnpm contract:drift` (no `contracts/spec-kit/` path in its output, FR-008);
  - `pnpm hygiene`, then `pnpm test:scripts && pnpm test:terminology`: the CI `hygiene` gate runs both
    (README.md `Gate: hygiene` row) and `pnpm hygiene` alone does not; the terminology scan gives 0 findings after
    T015a;
  - `node scripts/gate-proof.mjs local --only contract`.

  Record the contract gate step time and the proof-leg time from the branch's pull-request CI run, and their growth
  over the base figures, against the plan.md Technical Context budgets (gate step +20 s, proof leg +70 s). Growth
  over a budget stops the phase for the operator. `all` is not a stop condition (main's overrun is issue #233).
  Commit the implementation (`feat(contract): …`, signed off).

**Checkpoint:** contract gate and proof green; ready for `tdd-check.sh 1` and review.

---

## Phase 2: Rust side of the contract (User Story 1, constitution III)

**Goal:** serialization-only structs in `studio-core` for every document the schema defines. A wire test round-trips
every example to equivalent JSON (R8), compares each struct's and variant struct's field set from serde with the
bundle, and fails on a zero count.

**Independent test:** `cargo test -p studio-core --test spec_kit_wire` passes. `cargo fmt --all --check` and
`cargo clippy --workspace --all-targets --frozen -- -D warnings` pass. `node scripts/gate-proof.mjs local --only rust`
proves the rust plant. quickstart.md § 2, examples class.

### Red: tests first (one tests-only commit, then `red.sh 2 phase`)

- [X] T017 [US1] Scaffold: create `crates/studio-core/src/spec_kit.rs` declaring every struct, variant struct and enum the
  wire test names (research R9), with serde derives and no fields, and add `pub mod spec_kit;` to
  `crates/studio-core/src/lib.rs`. The crate builds. Commit alone (`chore(core): scaffold …`, signed off), then run
  `.specify/extensions/story/scripts/scaffold.sh 2`.
- [X] T018 [US1] Create `crates/studio-core/tests/spec_kit_wire.rs` per R8 and R9 (FR-005a, SC-007). It:
  - reads `contracts/fixtures/spec-kit.openapi.json` and `spec-kit.examples.json` with `serde_json` only;
  - round-trips each example through `studio_core::spec_kit` and asserts `Value` equality (R8);
  - for each struct and variant struct, compares the field names serde reports (the R9 mechanism) with the bundle's
    properties for that component or `oneOf` branch, excluding the discriminator;
  - asserts each class count equals the bundle's `x-` count and is ≥ 1.

  Against the scaffold, the test compiles and fails on its assertions (analysis U1). No inline `#[cfg(test)]` module.
- [X] T019 [P] [US1] Create `scripts/spec-kit-contract/rust-scope.test.mjs` (FR-020, analysis C9): reading
  `crates/studio-core/src/spec_kit.rs` as text, it fails on any `std::fs`, `std::io`, `tokio::fs`, `std::process` or
  `std::net` use. It reads the file inside a test, never at module top level, so a file missing on the phase-2 base
  is an assertion failure (red), not a load error. Against the scaffold it passes, so it is a guard, not a red test.
  Name this in the commit message.
- [X] T020 Commit T018 and T019 alone (`test(core): …`, signed off), then run
  `.specify/extensions/story/scripts/red.sh 2 phase`. It must report `red: true`.

### Green: implementation

- [X] T021 [US1] Create `crates/studio-core/src/spec_kit.rs` with serde structs only, per R9:
  - `deny_unknown_fields`, with the renames R9 lists;
  - tagged enums with one named struct per variant;
  - `Option` with `skip_serializing_if`;
  - `u32` or `u64` sized to each data-model.md range, which the structs do not check (R9, PLAN-CONTRACT-1-008 (a));
  - no file access and no reader (FR-020).

  Add `pub mod spec_kit;` to `crates/studio-core/src/lib.rs`. Cite data-model.md: `Project.*`, `FeatureSummary.*`,
  `Stage.*`, `DocumentRef.*`, `UnknownEntry.*`, `WorkflowRun.*`, `ChangeEvent.*` and `ResourceRef.type`. Serves
  FR-005a.
- [X] T022 [US1] Append the rust plant of R10 to `gates/plants/rust/plant.json`: a Rust-only `Option` field added to
  one struct, with the `expectFailPattern` R10 gives. Keep the existing entries.
- [X] T023 Run `pnpm hygiene`, `pnpm test:scripts && pnpm test:terminology` (the CI `hygiene` gate runs both, README.md
  `Gate: hygiene` row, and they catch "feature" in the unlisted `crates/studio-core/src/lib.rs`), `pnpm lint:no-io`,
  `cargo fmt --all --check`, `cargo clippy --workspace --all-targets --frozen -- -D warnings`,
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
- `cargo test -p studio-core --test spec_kit_wire` covers the fixtures class;
- `node scripts/gate-proof.mjs local --only contract` proves plant 4;
- quickstart.md § 4, including the manual SC-005 check.

### Red: tests first (one tests-only commit, then `red.sh 3 phase`)

- [X] T024 [US3] Scaffold: create `scripts/spec-kit-contract/no-copy.mjs` and `no-parse.mjs` with their signatures and
  no behaviour (no findings, exit 0), and an empty `contracts/spec-kit/fixtures/PROVENANCE.md` holding only the
  section headings of R11 and the anchor line of contracts/no-copy.md § Gate-proof plant. Commit alone, then run
  `.specify/extensions/story/scripts/scaffold.sh 3`.
- [X] T025 [P] [US3] Create `scripts/spec-kit-contract/no-copy.test.mjs` with every case of contracts/no-copy.md
  § Tests: a scratch tree per case; name copy; body copy at ≥ 250 chars; stock checklist text not flagged; 199 chars
  not flagged; empty corpus and empty stock set exit 2. The file also imports `no-copy.mjs` directly (analysis U6).
  Serves FR-017.
- [X] T026 [P] [US3] Create `scripts/spec-kit-contract/no-parse.test.mjs` per R13 (FR-019). `no-parse` scans every
  tracked file **outside** `contracts/spec-kit/fixtures/raw/`, so it is not a third reader of the raw trees (analysis
  I3); a test asserts that it opens no file under that path. A seeded reference to the
  raw-tree path from a file outside the closed allow-list fails, and every allow-listed file passes. The file also
  imports `no-parse.mjs` directly (analysis U6).
- [X] T027 [US3] Extend `scripts/spec-kit-contract/coherence.test.mjs` and `derivation.test.mjs` with the step red
  cases of R10 (data-model.md § Coherence; contracts/client-port.md § Scripted sequence):
  - a partial replacement that breaks rule 4, rule 1 or rule 2;
  - a replacement the step's event does not cover (data-model.md "Reads a change covers");
  - a stage that no longer follows from its evidence;
  - a new feature without its `getTasks`;
  - a new document without its content read;
  - per R11, a situation that is not a complete view;
  - a change-script step that names an unknown situation or replacement file (research R10; analysis C7);
  - both rule-3 cases of data-model.md § Coherence (analysis C8).
- [X] T028 [US3] Extend `scripts/spec-kit-contract/wiring.test.mjs` to the full R10 `contract:check` form, with
  no-copy and no-parse (analysis I4). Extend `scripts/spec-kit-contract/check.test.mjs` so it:
  - fails when a model file is missing from PROVENANCE.md's mapping table, or a mapping row names no model file
    (FR-015a), and when a US3 scenario-5 situation has no model directory (FR-018). PROVENANCE.md is a Studio file,
    read as Markdown, never a raw tree (analysis C9);
  - fails on zero model fixtures;
  - fails on a `changes.yaml` step whose event breaks data-model.md `ChangeEvent.seq` (not +1 within the
    subscription, or not opening with `reset` `opened` at 1, R5).
- [X] T029 [US3] In `crates/studio-core/tests/spec_kit_wire.rs`, add the fixtures class: round-trip every document of
  `contracts/fixtures/spec-kit.fixtures.json`, with its count floor (SC-007, FR-005a).
- [X] T030 Commit T025 to T029 alone (`test(contract): …`, signed off), then run
  `.specify/extensions/story/scripts/red.sh 3 phase`. It must report `red: true`.

### Green: implementation

- [X] T031 [US3] Generate the six raw trees outside the repository with Spec Kit 1.4.8, using exactly the R11
  command line (`specify init <name> --integration generic --integration-options="--commands-dir .agent-commands"
  --script sh --non-interactive --ignore-agent-tools`).
  - Run the stock commands from `.agent-commands/` with the fixed arguments R11 lists, one tree per situation of
    US3 scenario 5 (R11 § Per-situation generation: the table, and how the `with-workflow-run` run is produced).
  - Apply only the hand edits R11 allows (E1 to E5).
  - Keep only the entries R11 allows, then run `tooling/speckit/bin/redact-sandbox-paths.sh`.
  - Copy the trees into `contracts/spec-kit/fixtures/raw/<situation>/`.

  No Studio record may be copied in (FR-017). Serves FR-015 and FR-016.
- [X] T032 [US3] Hand-author the contract-shaped model documents in `contracts/spec-kit/fixtures/model/<situation>/*.yaml`
  (each situation a complete view, rule 6), and the replacement documents in `model/<base>/steps/*.yaml`.
  - Each mirrors its raw tree. No script reads the raw trees (FR-015a, FR-019).
  - Include one truncated document: a `DocumentContent` with `truncated: true`, `text` cut at `DOCUMENT_TEXT_CAP`
    and the original `size` (data-model.md `DocumentContent.truncated`, `DocumentContent.size`). T041 reads it
    (analysis C12). It is `getDocumentContent` of `specs/001-starter-log/research.md` in `unknown-content`, and it
    mirrors the raw file `raw/unknown-content/specs/001-starter-log/research.md`, grown past 262144 bytes by hand
    edit E5 of R11. PROVENANCE.md's mapping row for it names that raw file and E5.
  - Write `contracts/spec-kit/read-model/changes.yaml` with the six steps of contracts/client-port.md § Scripted
    sequence, citing data-model.md `ChangeEvent.seq`, `ChangeEvent.kind` and `ResourceRef.type`.
- [X] T033 [US3] Complete `contracts/spec-kit/fixtures/PROVENANCE.md` with every item of R11 and quickstart.md § 4.
  Add the Spec Kit section to `NOTICE` (upstream, version, commit, paths, licence text from the pinned source).
  Serves FR-015 and FR-015a.
- [X] T034 [US3] Implement `scripts/spec-kit-contract/no-copy.mjs` (contracts/no-copy.md: root argument, tracked files
  only, 200-char windows, stock-set exclusion, fail-closed exits) and `no-parse.mjs` (R13 allow-list). Serves FR-017
  and FR-019.
- [X] T035 [US3] Extend the scripts:
  - `generate.mjs` writes `contracts/fixtures/spec-kit.fixtures.json` and `spec-kit.changes.json`, each with its
    count;
  - `check.mjs` validates the model fixtures and the steps;
  - `coherence.mjs` applies all six rules per situation, and rules 1 to 4, rule 6 and the derivation invariants on
    the view after every step.

  Add `no-copy` and `no-parse` to `contract:check` in `package.json` (R10). Add `contracts/spec-kit/fixtures/raw/**`
  to the ESLint `ignores` in `eslint.config.mjs` (R14). Run `pnpm contract:generate`.
- [X] T036 [P] [US3] Update `README.md`: the `contracts/fixtures/` table gains the fixtures and changes JSON.
- [X] T037 [US3] Append plant 4 to `gates/plants/contract/plant.json`. It is the anchored body-copy edit of
  contracts/no-copy.md § Gate-proof plant on `contracts/spec-kit/fixtures/PROVENANCE.md`, with `expectFailPattern`
  `text copied from`.
  - The anchor line exists from the phase-3 scaffold.
- [x] T038 Run all of the following:
  - `pnpm contract:generate` (clean);
  - `pnpm contract:check && pnpm test:contract`;
  - `pnpm hygiene`, then `pnpm test:scripts && pnpm test:terminology`: the CI `hygiene` gate runs both
    (README.md `Gate: hygiene` row) and `pnpm hygiene` alone does not;
  - `pnpm lint`;
  - `cargo test -p studio-core --test spec_kit_wire`;
  - `node scripts/gate-proof.mjs local --only contract`.

  Record the contract gate step and proof-leg times from the branch's CI run, and their growth over the phase-1
  base figures, against the budgets (analysis C10).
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
- the existing `MissionStatusClient` tests unchanged;
- generated union tags in `spec-kit.types.generated.ts` that equal each branch's wire `const` (T038a, research R19).

**Independent test:**

- `pnpm --filter @moes-media/mission-shell typecheck && pnpm --filter @moes-media/mission-shell test:logic`;
- `pnpm lint:no-io && pnpm test:no-io`;
- `pnpm lint:data-driven`;
- `pnpm contract:check && pnpm test:contract` (T038a);
- `node scripts/gate-proof.mjs local --only mission-shell`;
- quickstart.md § 3.

### Red: tests first (one tests-only commit, then `red.sh 4 phase`)

- [ ] T038a [US1] Make the union tags in `packages/mission-ui/src/contract/spec-kit.types.generated.ts` equal each branch's wire `const`: fix `scripts/spec-kit-contract/generate.mjs`, test first in `scripts/spec-kit-contract/discriminator.test.mjs`.
  Prerequisites: T010 and T013 (the generator and the generated types exist), and T038 (phase 3 is complete). Found
  at the start of phase 4 and decided by the operator (option A, research R19). Serves FR-007 (the gates generate
  the frontend types from the schema, so those types must match the wire) and FR-010 (the port derives
  `SpecKitChange` and its other union types from the generated types, contracts/client-port.md § Port). This task is
  split across phase 4's red → green structure: its test joins the tests-only red commit (T044), and its fix is the
  first green task, before T045.
  - **Defect.** When a discriminator has no `mapping`, openapi-typescript 7.13.0 gives each union branch's tag the
    branch's schema name as its literal, not the branch's `const`. It does this in all 8 unions, at 25 branches. At 23
    of them the generated file has the comment "discriminator enum property added by openapi-typescript". The other
    two are the `encoding` of `DocumentContentText` and `DocumentContentBinary`, which have the comment "(enum
    property replaced by openapi-typescript)". Examples: `ChangeEventChanged.kind: "ChangeEventChanged"`, where
    `contracts/spec-kit/read-model/schemas/ChangeEventChanged.yaml` has `const: changed`, and
    `DocumentContentText.encoding: "DocumentContentText"`, where the schema has `const: utf-8`.
  - **Test first.** Create `scripts/spec-kit-contract/discriminator.test.mjs`. `test:contract`'s glob
    (`scripts/spec-kit-contract/*.test.mjs`, which `wiring.test.mjs` asserts) already runs it, so `package.json` does
    not change. The test:
    - reads the unions from the YAML sources under `SPEC_KIT_LAYOUT.schemas`: every schema with `oneOf` and a
      `discriminator.propertyName`. A branch's name is the file stem of its `$ref`, which equals its component name
      in `openapi.yaml`. Its expected literal is that branch's `properties.<propertyName>.const`. The test reads
      every expected literal from the YAML and hardcodes none, so a wire value such as `ResourceFeature`'s `type`
      never appears in the test (C-009; the rule does not scan `scripts/`, but the test stays clean anyway);
    - asserts a floor: exactly the 8 unions `ChangeEvent`, `Constitution`, `DocumentContent`, `Evidence`,
      `ResourceRef`, `Stage`, `StringValue` and `Tasks`, with 25 branches in total. Adding a union or a branch is then
      a reviewed change to this list, never a silent pass;
    - for each branch, asserts that the tag property in that branch's `components.schemas.<Branch>` object of a
      types text has exactly one string literal as its type, `"<const>"`. A failure names the union, branch,
      property, expected literal and found literal;
    - applies that check to two texts: the output of `await generate.generateTypesSource()`, and the committed file
      at `SPEC_KIT_FILES.types`;
    - has a negative case: the same comparison, run on a small types text written in the test with one branch given
      its schema name as its literal, reports exactly that branch.

    The test uses only existing exports of `generate.mjs`, through the namespace import
    `import * as generate from './generate.mjs'`, and keeps its comparison helper in the test file. So at the phase
    base it fails on assertions (the 25 schema-name literals), never on a load error. Do not commit it alone: it goes
    in T044's tests-only red commit, and T044's `red.sh 4 phase` records it (the `node` suite of
    `story-test.sh`, which runs every `scripts/spec-kit-contract/*.test.mjs`; `story-suites.mjs` puts only
    `scripts/contract/*.test.mjs` in the `contract` suite).
  - **Then implement** (the first green task). T046 derives from the generated `ChangeEvent`, so the fix comes
    before T045 to T047. In `generate.mjs`'s `generateTypesSource`, before `openapiTS` is called, copy the input in
    memory. In that copy, give each discriminator a `mapping` from each branch's `const` to that branch, as a
    reference that openapi-typescript 7.13.0 resolves to the branch. "The input" is `openapi.yaml` together with the
    schema files its relative `$ref`s reach (`./<Branch>.yaml` in `ChangeEvent.yaml` and seven others); today
    openapi-typescript resolves those itself from the file URL. Any mechanism is acceptable if the external
    references still resolve to the same components and the outcome constraints below and the byte comparison hold
    (for example, parse the schema files, add the mappings to the parsed objects, and let the references resolve
    against them). Do not feed openapi-typescript the dereferenced bundle of `generateBundle`: it inlines every
    `$ref`, so the `components["schemas"]["<Name>"]` references would change. Constraints:
    - Nothing else changes: the schema YAML under `contracts/spec-kit/read-model/`, the bundle
      `contracts/fixtures/spec-kit.openapi.json`, the ajv options of `check.mjs`, and the Rust code
      (`crates/studio-core/`). Do not mutate the bundle `generateBundle` caches, because its callers share it
      read-only;
    - the component names and the `components["schemas"]["<Name>"]` references in the generated types stay as they
      are. The diff of the regenerated file touches only the 25 tag sites and the JSDoc lines openapi-typescript
      writes around them;
    - `TYPES_HEADER` and the source-digest cache key of `generateTypesSource` stay as they are, so `check.mjs`'s
      in-memory byte comparison picks up the fix with no change of its own;
    - a comment cites 018 research R19.

    Run `pnpm contract:generate`, then commit `generate.mjs` and the regenerated types together (`fix(contract): …`,
    signed off). `pnpm contract:check && pnpm test:contract` pass. `pnpm test:terminology` passes too: the types
    file is listed in `SPEC_KIT_UPSTREAM_TERM_PATHS` (R18), and the new test is under `scripts/`, which the rule does
    not scan.

  Paths: adds `scripts/spec-kit-contract/discriminator.test.mjs`; modifies `scripts/spec-kit-contract/generate.mjs`
  and `packages/mission-ui/src/contract/spec-kit.types.generated.ts`; deletes or renames none. Serves FR-007, FR-010
  and research R19.
- [ ] T039 [US2] Scaffold: create `packages/mission-shell/src/contract/spec-kit-port.ts` (the lists, empty),
  `src/client/spec-kit/{port,stub,index}.ts` with the types and signatures of contracts/client-port.md, where
  `createSpecKitStub` returns a client whose reads resolve `{ ok: false, unavailable: 'transport' }`, and the two
  one-line exports in `src/index.ts` and `src/testing.ts`. Typecheck passes. Commit alone, then run
  `.specify/extensions/story/scripts/scaffold.sh 4`.
- [ ] T040 [P] [US2] Create `packages/mission-shell/test/logic/spec-kit/port-coverage.test.ts` with the three
  comparisons of contracts/client-port.md § Coverage and the two seeded mutations of R15: an extra route and an extra
  `ChangeEvent.kind`. Each names what is missing. Serves FR-011 and SC-003.
- [ ] T041 [P] [US2] Create `packages/mission-shell/test/logic/spec-kit/stub.test.ts` with every row of
  contracts/client-port.md § Tests:
  - every read over every situation validates with ajv against the component schemas of
    `contracts/fixtures/spec-kit.openapi.json` (SC-002; analysis U4);
  - the truncated document fixture reads with `truncated: true` and its original `size` (analysis C6);
  - the scripted sequence: literal assertions on every read each step changes, `seq` +1 from `reset` `opened` at 1,
    and `getTasks` G `absent`;
  - every listed id and path answers before and after each step, and unknown ones answer the declared 404;
  - `fail` per operation and per request (a mixed-outcome row);
  - `hold` and `release`;
  - `stream: 'break'`;
  - `skipSeq` detected by `createSeqTracker`.

  Serves FR-012, FR-012a and US2 scenarios 1, 2 and 6 to 8.
- [ ] T042 [P] [US2] Create `packages/mission-shell/test/logic/spec-kit/envelope.test.ts`:
  - `checkEnvelope` returns `unsupported-version` with `received` and no `value` for `"1.0"` and `"0.2"`, and
    `malformed` for a missing field (data-model.md § Version field; R2; PLAN-TESTABILITY-1-003 (a));
  - the stub routes injected bad documents through it.
- [ ] T043 [US2] Update the two entry key lists in `packages/mission-shell/test/port-coverage.test.ts` to expect the
  port exports on `.` and, on `./testing`, exactly `['createControllableSettingsHost', 'createFixtureClient',
  'createSettingsFixtureHost', 'createSpecKitStub', 'settingsFixtures']` (plan.md Phase 4). Three exports besides
  `createFixtureClient` already come from main: mission 030 added `createSettingsFixtureHost` and
  `settingsFixtures`, and mission 029 (merged from main in `6a34ce4`) added `createControllableSettingsHost`; 018
  adds only `createSpecKitStub`. So main's `['createFixtureClient']` is already stale. `test/package.test.ts` stays unchanged.
- [ ] T044 Commit T038a's test and T040 to T043 alone (`test: …`, signed off), then run
  `.specify/extensions/story/scripts/red.sh 4 phase`. It must report `red: true`.

### Green: implementation

T038a's fix (its "Then implement" step) comes first, then T045 onwards.

- [ ] T045 [US2] Write `packages/mission-shell/src/contract/spec-kit-port.ts`, the port's own lists, written by hand:
  `SPEC_KIT_CLIENT_OPERATIONS`, `SPEC_KIT_CHANGE_KINDS` (including `failed`), the resource types and the failure
  kinds. This file is the independent side of the FR-011 coverage test (R17, F6 confirmed). Serves FR-011.
- [ ] T046 [US2] Write `packages/mission-shell/src/client/spec-kit/port.ts`, per contracts/client-port.md § Port,
  § Envelope check and § Sequence tracker:
  - `SpecKitClient`, with `SpecKitParams`, `SpecKitRefusal` and `SpecKitResult` derived from the generated
    operations, and only `ConnectionState` imported from `client/port.ts`;
  - `checkEnvelope`;
  - `createSeqTracker`;
  - the failure-to-connection-state mapping of ADR 0001.

  No vocabulary literals outside the allow-listed contract files (R17). Serves FR-010 and FR-013.
- [ ] T047 [US2] Write `packages/mission-shell/src/client/spec-kit/stub.ts` and `index.ts`, per contracts/client-port.md
  § Stub. It has:
  - JSON imports of the generated fixtures and changes;
  - every document routed through `checkEnvelope`;
  - `fail` taking a map, or a function of the request params;
  - `hold` and `release`, `advance` and `drain`, `breakStream`, and `skipSeq`;
  - no timers.

  Add `stub.ts` to the shell boundary block's `ignores` in `eslint.config.mjs` (plan.md shared paths). Serves FR-012,
  FR-012a and FR-013.
- [ ] T048 [US2] Confirm that the two exports T039 added (the port from `packages/mission-shell/src/index.ts`,
  `createSpecKitStub` from `packages/mission-shell/src/testing.ts`) are the only entry changes; add none (analysis
  D1). Do not change `MissionStatusClient` or its consumers
  (FR-014).
- [ ] T049 [P] [US2] Update the Entries table of `packages/mission-shell/README.md`
  (the `./testing` row lists `createControllableSettingsHost`, `createFixtureClient`, `createSettingsFixtureHost`,
  `createSpecKitStub` and `settingsFixtures`, as T043 expects)
  and the `packages/mission-shell` row of the root `README.md` layout.
- [ ] T050 [US2] Append the mission-shell plant to `gates/plants/mission-shell/plant.json`: an anchored edit of
  `contracts/fixtures/spec-kit.routes.json` adding `plantExtraOperation`, with `expectFailPattern`
  `plantExtraOperation`.
- [ ] T051 Run all of the following:
  - `pnpm --filter @moes-media/mission-shell typecheck` (analysis I1);
  - `pnpm --filter @moes-media/mission-shell test:logic`;
  - the existing mission-shell suites, unchanged (FR-014);
  - `pnpm lint`, `pnpm lint:no-io && pnpm test:no-io`, `pnpm lint:data-driven` (no allow-list change);
  - `pnpm contract:generate` (git clean afterwards), then `pnpm contract:check && pnpm test:contract` (T038a's test
    included);
  - `pnpm hygiene`, then `pnpm test:scripts && pnpm test:terminology`: the CI `hygiene` gate runs both (README.md
    `Gate: hygiene` row), and they catch "feature" in the unlisted `src/index.ts` and `src/testing.ts`;
  - `node scripts/gate-proof.mjs local --only mission-shell`.

  Record the final contract gate step and proof-leg times from the branch's CI run in `docs/ci.md`, with their growth
  over the phase-1 base figures, against the plan.md budgets (gate step +20 s, proof leg +70 s). Growth over a budget
  stops the phase for the operator. The `all` time is recorded for information only; it is not a stop condition
  (main's overrun is issue #233, and `docs/ci.md`'s other stale figures are not 018's to fix). Commit
  (`feat(shell): …`, signed off).

**Checkpoint:** the mission-shell, no-I/O, data-driven, contract and rust gates and their proofs are green; ready for
`tdd-check.sh 4`, review and the feature summary.

---

## Dependencies & execution order

- Phase 1 has no in-mission predecessor. Its preconditions are listed above.
- Phase 2 needs phase 1's bundle and examples JSON, and T015a's C-009 exception (so does phase 4).
- Phase 3 needs phase 1's scripts. Its T029 needs phase 2's structs.
- Phase 4 needs phase 3's fixtures and changes JSON.
- `.specify/extensions/story/scripts/base.sh N` refuses a phase while the previous one is incomplete.
- Within a phase, the red commit comes first, then the green tasks in ID order. [P] tasks may run in parallel.
- Phase 4: T038a's test joins the red commit (T044). Its fix is the first green task, before T045 to T047, because
  T046 derives the port's union types from the generated types.

## Parallel examples

- **Phase 1 red:** T002, T003, T004, T005 and T006 are separate files and can be written together.
- **Phase 1 green:** T009 and T014 can run beside T008 and T010.
- **Phase 3 red:** T025 and T026 together.
- **Phase 4 red:** T038a's test, T040, T041 and T042 together.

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
| FR-001, FR-002, FR-004, FR-006 | T008, T009, T002 |
| FR-003, FR-003a, SC-004 | T004, T009, T011, T027, T035 |
| FR-005 | T003, T011 |
| FR-005a, SC-007 | T018, T022, T021, T029 |
| FR-007, FR-008, FR-009, SC-001 | T002, T006, T015, T010, T012, T013, T028 |
| FR-010, FR-013 | T046, T047, T051 |
| FR-011, SC-003 | T040, T050, T045 |
| FR-012, FR-012a, SC-002 | T041, T042, T047 |
| FR-014 | T043, T048, T051 |
| FR-015, FR-015a, FR-016, SC-005 | T028, T031, T032, T033, T038 |
| FR-017 | T025, T037, T034 |
| FR-018 | T028, T031, T032 |
| FR-019 | T026, T034 |
| FR-020 | T019, T021, T026, every phase's review |
| SC-006 | T016, T038, T051 |
| constitution VII, R18 (C-009 exception; no FR covers terminology) | T015a |
| FR-007, FR-010, R19 (the generated union tags equal the wire `const`) | T038a |
