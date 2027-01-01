---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: approved
base: f36c44b1644d1c06a7a4dd6946f1804b526f74ce
head: cea63022909c7c93d45ef779c2ceca5cc84f456f
tdd_check: pass
lenses: [contract, rust-host, ci-perf]
---

# Phase 2 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | contract-fidelity | contract | crates/studio-core/tests/spec_kit_wire.rs:130-174, 326-367 | The wire test compares struct field names only. It never compares the value sets of the string enums (`RunState`, `ResetReason`, `DocumentKind`, `RawKind`, `UnknownReason` and the others) with the schema's `enum` lists. The round trip covers only the values the examples use. No example uses these schema values: `DocumentKind` `data-model`, `quickstart`, `contract` and `other`; `ResetReason` `gap` and `provider-restart`; `RunState` `failed` and `paused`; `RawKind` `section` and `front-matter`. I tried this in a disposable worktree (nothing committed): I removed `RunState::Paused` and `DocumentKind::Other` and added a Rust-only `ResetReason::Cancelled`. `cargo test -p studio-core --test spec_kit_wire` still passed (7/7). At HEAD every Rust enum matches its schema `enum` exactly (checked by hand and by script). FR-005a, SC-007 and constitution III speak of fields, so this is not a failed requirement of this phase. | None for this phase. Phase 3's fixtures could use every enum value, or the wire test could compare enum value sets. Either would close the gap. The operator or the phase-3 plan decides. |
| R1-02 | note | contract-fidelity | contract | crates/studio-core/tests/spec_kit_wire.rs:259-285 | The field-set comparison does not check whether a field is required. In a disposable worktree I turned `Project.feature_count` (required in the schema) into `Option<u32>` with `skip_serializing_if`. The test still passed, so the Rust side could write a document that lacks a required field. The opposite drift is caught through the examples: when I made `WorkflowRun.ended_at` required, `WorkflowRunList.example` failed with `missing field endedAt`. At HEAD every `Option` field matches the schema's `required` lists exactly (checked by script over all 40 structs), and R9 leaves range and shape checks to ajv and the provider. | None. This would be worth adding if the wire test is extended for R1-01. |
| R1-03 | note | other | ci-perf | gates/plants/rust/plant.json:45-59 | No CI run of phase 2's commits was relayed, so CI is not observed for this candidate. The rust leg gains one plant, so one more planted `cargo fmt && clippy && test` run. Locally, `node scripts/gate-proof.mjs local --only rust` took 139 s for the leg. Under plan.md Technical Context the rust leg is recorded but has no budget and is not on the critical path, and phase 4 records the final figures. | None for the phase. The branch CI on the pushed head must be green before the operator merges. |
| R1-04 | note | other | ci-perf | crates/studio-stub/src/main.rs:33 | My first `cargo test --workspace --frozen` at HEAD failed in `studio-stub`'s `the_default_fixtures_directory_is_the_studio_one_and_the_old_one_is_not_read` (`mission-status.routes.json: No such file or directory`). `WORKSPACE_FIXTURES` is baked in at compile time from `CARGO_MANIFEST_DIR`. The stub binary in the shared `target/` had been built in a tdd-check worktree that was later deleted. Phase 2 does not touch `studio-stub`. After `cargo clean -p studio-stub`, the full workspace run passed. This is the known stale-binary hazard, not a defect of this phase. | None for the phase. |

No blocking findings.

## Contract fidelity

- **Structs (T021, R9, FR-005a).** `crates/studio-core/src/spec_kit.rs` has 40 structs, one for each object component
  of `contracts/fixtures/spec-kit.openapi.json` (48 components: 40 objects and 8 `oneOf` unions). Each has
  `deny_unknown_fields, rename_all = "camelCase"`. Each union is an internally tagged enum with `tag = <the bundle's
  discriminator.propertyName>`, kebab-case tags and one newtype variant per branch, wrapping a named struct.
  `DocumentContent::Text` carries `rename = "utf-8"` (line 367). Without it, `Text` would map to `text`.
  `NotFound.r#type` maps to `type`. The empty branches (`ConstitutionAbsent`, `ResourceProject`,
  `ResourceFeatureList`, `ResourceWorkflowRuns`) are empty structs, as R9 says.
- **Integers.** Every `Count` field (schema range 0 to 1000000) is `u32`. Every `Size` and `Seq` field (up to
  9007199254740991) is `u64`. The optional `line` fields are `Option<u32>`. As R9 and PLAN-CONTRACT-1-008 (a) say, no
  range is checked. The module doc (lines 8-10) says so.
- **Optional fields.** Each `Option` has `skip_serializing_if = "Option::is_none"`: `Task.id/parallel/story`,
  `WorkflowRun.featureId/startedAt/endedAt`, `UnknownEntry.line` and `EvidenceUnknownContent.line`. This set equals
  the schema's non-required properties (scripted comparison over all structs, no mismatch).
- **Enums.** Every unit enum matches its schema `enum` at HEAD. This includes `DocumentKind::DataModel` →
  `data-model`, `RawKind::TaskLine`/`FrontMatter` and `ResetReason::ProviderRestart`. The wire test does not guard
  this (R1-01).
- **FR-020 / constitution II.** `spec_kit.rs` imports only `serde` (line 16). It has no file, process or network
  access and no reader. `rust-scope.test.mjs` guards this, and `test:contract` runs it in CI's contract job
  (`package.json:34` glob).
- **Wire test (T018, R8, R9).** It reads only the two JSON files, with `serde_json` (lines 25-42). The round trip is
  document → struct → `Value`, compared with `Value ==`. A variant-struct example is read through its parent union,
  so the discriminator round-trips. The field set comes from a capturing `Deserializer` (lines 86-122), not from a
  hand-written list. Each union branch and each standalone variant component is compared minus the discriminator.
  A schema component with no Rust struct fails (line 303). So does a listed Rust struct with no schema (line 414),
  and a union with no Rust enum (line 385). The per-class floors use `x-count` (48) and the examples `count` (54).
  Both equal the processed counts, and `check_floor` rejects 0.
- **Plant (T022, R10).** The new rust plant adds `pub plant_only_field: Option<u32>` with `skip_serializing_if` to
  `TaskCount`. Its anchor `pub struct TaskCount {\n` occurs once at HEAD (`gate-proof.test.mjs` test 36 passes in
  `test:scripts`). The `expectFailPattern` is ``field `plantOnlyField` is in Rust only``, which is exactly the message
  `compare_fields` writes (line 272). The existing entries are kept. `gate-proof local --only rust` passed with
  `planted exit 1`, and gate-proof requires every plant's pattern to match.
- **Scope.** Changed code paths: `lib.rs` (one `pub mod`), `spec_kit.rs`, `spec_kit_wire.rs`, `plant.json` and
  `rust-scope.test.mjs`. All are plan phase-2 paths or named in T019. `tasks.md` has only the ticks of T017 to T023.
  The rest is review evidence under `reviews/phase-2/`. The evidence logs are redacted (`<repo>`, `<tmp>`), and none
  contains an absolute home, root or temp path.

## Test quality

- **Scaffold (`e5bc3c1`, `scaffold.sha`).** It adds only `pub mod spec_kit;` and field-less types with serde derives.
  It has no behaviour and no test file. `tdd-check.json`: the final tests exit 1 on the scaffold, and on the base
  they are compile-red (E0432, `studio_core::spec_kit` unresolved) and counted.
- **Red (`f48437f`, `red-phase.log`).** `every_struct_field_set_equals_its_component_schema_or_branch` fails with
  "57 field-set problems", each "field `x` is in the schema only". `every_example_round_trips_to_equivalent_json`
  fails with "54 of 54 examples fail the round trip" (serde errors on the empty scaffold types, and `back: {}`). Both
  fail because the behaviour is missing, not because of setup. The five helper self-tests (floor on zero, floor on a
  mismatch, Rust-only field, schema-only field, field capture) pass in red. Their helpers live in the test file, so
  they guard the helpers against always passing, as R9 "Red tests" asks. They are not red tests of the structs.
  `rust-scope.test.mjs` passes on the scaffold and is declared a guard in the commit message, as T019 says. On the
  base it fails on the missing-file assertion, not on a load error.
- **No weakening.** `git diff f48437f..HEAD -- crates/studio-core/tests scripts/spec-kit-contract` is empty. No test
  changed after its red commit.
- **Assertions.** Every test asserts observable results: exact error strings, `Value` equality, exact field lists
  and `check_floor == Ok(())`. There is no `#[ignore]`, no conditional assertion and no swallowed error. Errors are
  collected and asserted empty, with the struct, schema and field named. No inline `#[cfg(test)]` module.
- **Acceptance coverage.** SC-007 (examples class): every example round-trips, and a one-sided field is caught. The
  plant proves the Rust-only case in the real pipeline. The fixtures class joins in phase 3 (plan).

## Checks run

All on candidate `cea63022909c7c93d45ef779c2ceca5cc84f456f`, clean tree, HEAD unchanged after the run.

| Command | Result |
|---|---|
| `cargo fmt --all --check` | pass (exit 0) |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | pass (exit 0) |
| `cargo test --workspace --frozen` (first run) | exit 101: stale `studio-stub` binary from a deleted worktree (R1-04), outside phase 2 |
| `cargo clean -p studio-stub` then `cargo test --workspace --frozen` | pass (exit 0, 43 test binaries ok) |
| `cargo test -p studio-core --frozen --test spec_kit_wire` | pass (7 passed) |
| `pnpm hygiene` | pass (sync-check in sync, 0 findings) |
| `pnpm test:scripts` | pass (1624/1624) |
| `pnpm test:terminology` | pass (15/15) |
| `pnpm lint:no-io` | pass (exit 0) |
| `pnpm contract:check` | pass (`spec-kit-contract: validated 54 documents`) |
| `pnpm test:contract` | pass (401/401, includes `rust-scope.test.mjs`) |
| `node scripts/gate-proof.mjs local --only rust` | pass (`rust ok (planted exit 1, 139271 ms)`) |
| `.specify/extensions/story/scripts/tdd-check.sh 2` | not rerun. The committed `tdd-check.json` (status `pass`, no problems) records head `8ef4ed4`. The only commit after it (`cea6302`) adds evidence files under `reviews/phase-2/` and no code, so the judged code equals HEAD's. |
| CI for phase 2's commits | not observed (none relayed; R1-03) |
| Boundary probes, disposable worktree with its own target dir, nothing committed | enum value drift not caught (R1-01); required-to-`Option` drift not caught, optional-to-required drift caught (R1-02) |

## Earlier findings

None: this is the first round of phase 2.
