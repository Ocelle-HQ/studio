---
scope: landing
round: 1
reviewer: reviewer-renata
verdict: approved
base: 5e21386d169cf24d198e0c205b5aabf0118b571d
head: 01d2fd86acc0d77ee3f5d3010fc0d8339ed050eb
tdd_check: pass
lenses: [contract, frontend, rust-host, ci-perf, docs-hygiene]
---

# Landing review, round 1

This round reviews the integrated diff `origin/main...HEAD`. I fetched `origin/main` first: it is 5e21386d (#248), and
it is also the merge base, so HEAD already contains main. `git merge-tree --write-tree origin/main HEAD` exits 0
(tree cf9b860a). HEAD is 01d2fd86, which records `reviews/landing/start.sha` (c2850d98), and the tree had no
uncommitted changes. `review-plan.mjs current` gives class `cross-runtime-contract`, route `mission`, tdd `required`,
`landing_review: true`, and the lenses contract, frontend, rust-host, ci-perf and docs-hygiene.
`architecture-check.sh required` prints `{"applicable":false}`, so this round binds no architecture receipt.

The diff has 548 files. Most of them are the feature's own records and the raw Spec Kit trees under
`contracts/spec-kit/fixtures/raw/`, which are stored as evidence and read by nothing. The substance is:
- the Studio-owned read model (`contracts/spec-kit/read-model/`: openapi.yaml, 48 component schemas, examples,
  `stage-derivation.{md,yaml}`, `changes.yaml`, CHANGELOG);
- the hand-authored model fixtures (`contracts/spec-kit/fixtures/model/`) and PROVENANCE.md;
- the scripts of `scripts/spec-kit-contract/` (generate, check, coherence, derivation, rust-safe, no-copy, no-parse)
  and their tests;
- the generated files (`contracts/fixtures/spec-kit.*.json`, `spec-kit.types.generated.ts`, `spec-kit.generated.ts`);
- `studio_core::spec_kit` with `tests/spec_kit_wire.rs`;
- the `SpecKitClient` port, `checkEnvelope`, `createSeqTracker`, `specKitConnectionStateAfter` and the stub in
  `packages/mission-shell`, with three logic test files;
- the C-009 exception (`scripts/terminology.mjs`, R18), three new gate plants, and edits to package.json, eslint,
  README, docs/ci.md and NOTICE.

About `tdd_check: pass`. The four committed per-phase results are all `pass`: phase 1 at 1391cb18, 2 at 8ef4ed48,
3 at 7b22550 and 4 at 3c6b638c. Tasks.md has 53 ticked tasks and none open. The phases 3 and 4 records after the main
merges are operator acceptances of base-lane artefacts (`reviews/phase-3/operator-accepted.md`,
`reviews/phase-4/operator-accepted.md`), and both phases' last rounds are `approved`. I did not rerun `tdd-check.sh`
for a landing pass. The value rests on those committed results.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| L1-01 | note | other | ci-perf | `docs/ci.md:304-330`; `approvals.md` row `budget` | I cannot see CI from here. The last run relayed to me is 53167496003 at ba1fe98 (24/24 green, SonarCloud OK, 1.1% duplication). No completed run has been relayed for 5bbc038 (the main merge that brought #248) or for HEAD, so both are **not observed**. The code that changed from ba1fe98 to HEAD, outside specs/, ops/ and knowledge/, all came from main: `.sonarcloud.properties`, `scripts/hygiene/sonar-exclusions.test.mjs`, the story `common.sh` and its `verdict.test.mjs`, and the docs/ci.md and triage text. Every suite those files belong to passed here at HEAD (Checks run). The operator accepted the contract-step overrun (253 s against a 173 s base) as runner variance (`budget` \| `option-a`). The proof leg was within budget. | None for the code. Orchestrator: get a green CI on HEAD, and on the squash commit as SC-006 requires, before the merge. This round does not stand in for that run. |
| L1-02 | note | contract-fidelity | contract | `contracts/spec-kit/read-model/stage-derivation.yaml:1-3`; `scripts/spec-kit-contract/derivation.mjs:15-19` | FR-003a makes `stage-derivation.md` normative. The gate reads only its machine form, `stage-derivation.yaml`, and no check ties the two together: no test reads the .md table. Today they agree. I compared rows 1 to 8, each condition and each required item, by hand. But if one file changed without the other, the gate would enforce a rule that is not the normative one. The phase-1 review also checked this agreement by hand. | Optional follow-up: a test that reads the .md table (a Studio file, so FR-019 allows it) and compares it with the rows of the .yaml. |
| L1-03 | note | contract-fidelity | rust-host | `crates/studio-core/tests/spec_kit_wire.rs:273-336` | Phase 2 R1-01 and R1-02 are still open. The wire test compares field names only. It does not compare the value sets of string enums, or which fields are required, between the Rust structs and the schema. At HEAD I compared all 11 Rust string enums with the bundle's `enum` lists by hand: UnknownReason, ProjectKind, StageValue, EvidenceDocument, SectionDocument, Section, DocumentKind, RawKind, RunState, ResetReason and ProblemType. They match, with the `utf-8` tag renamed. So nothing is wrong now, but a new enum value would be caught only if an example used it. | Optional follow-up for 019 (the first producer): compare enum value sets and required-ness in `spec_kit_wire.rs`. |
| L1-04 | note | test-quality | rust-host | `crates/studio-stub/src/main.rs:33` | My first `cargo test --workspace --frozen` at HEAD exited 101 in `studio-stub`'s `the_default_fixtures_directory_is_the_studio_one_and_the_old_one_is_not_read`. The cause was a stale binary: `strings target/debug/studio-stub` showed a `WORKSPACE_FIXTURES` path baked in from a deleted temporary worktree. After `cargo clean -p studio-stub`, the full workspace run passed (exit 0, 43 result lines all ok). This is the same hazard phase 2 R1-04 recorded. The cause is on main and does not come from this PR. | None for this PR. |
| L1-05 | note | docs-hygiene | docs-hygiene | `docs/ci.md:21` | The `mission-shell` row says the logic project has "338 tests". At HEAD it runs 1082 tests in 42 files. The figure was already stale on main (same line at 5e21386), and this PR adds three logic test files without updating it. | Optional: correct or drop the count. |
| L1-06 | note | test-quality | frontend | `packages/mission-shell/test/port-coverage.test.ts:262-286` | The entry-surface lists edited here (`.` and `./testing`) are in the browser `unit` project, whose gate is dormant (`gates/dormant.json` `unit-tests`). I could not run it either: the Playwright headless shell is missing here. The same Spec Kit entries are asserted in the logic project, which runs (`test/logic/spec-kit/port-coverage.test.ts:125-140`). | None. |
| L1-07 | note | contract-fidelity | contract | `scripts/spec-kit-contract/generate.mjs:72`, `:80-92` | The generator and the check read only `*.yaml` files in a situation directory. Other files are ignored without a word. My probe in a disposable worktree: a copy of `spec-only/project.yaml` saved as `extra.yml`, with `featureCount: 99`, left the check green at 138 documents. The stub does not serve such a file either, so no wrong data reaches a consumer. But a fixture saved with the wrong extension would silently be neither validated nor served. | Optional: have the check report any file under `fixtures/model/` that is not a loaded `.yaml`. |

There are no blocking findings.

## Contract fidelity

- **FR-001, FR-002, FR-006 (schema).** `openapi.yaml` 0.1.0 defines the seven reads and `streamChanges`. Every document
  carries `schemaVersion` (`_defs.yaml` `^0\.[0-9]+$`). The version rule (0.x: every change is breaking and raises the
  minor; a consumer accepts only the exact major.minor) is in `info.description`, CHANGELOG.md and the README. The
  check ties CHANGELOG's newest heading to `info.version` (`check.mjs:101-106`).
- **FR-003, FR-003a, SC-004 (stage).** `derivation.mjs` derives the first matching row and checks invariants 1 to 7
  over every example, every model read and the view after every script step (`check.mjs:152`, `:248`;
  `coherence.mjs:294`). The plant `invariant 1: expected specified (row 8), found planned` proves it in the gate. For
  the .md and .yaml agreement, see L1-02.
- **FR-005 (constructs).** `rust-safe.mjs` walks the dereferenced bundle once per shared object. It rejects: a union
  without a required string-const discriminator, an integer without both bounds, a type array, nullable or null, any
  additionalProperties other than `false`, allOf, not, if/then/else, patternProperties and `number`. The plant
  `type-array` proves it in the gate.
- **FR-005a, SC-007 (Rust).** The structs use `deny_unknown_fields`, internally tagged enums and skipped `Option`s, with
  no custom code. The wire test round-trips every example and every fixture read. It checks a count floor and compares
  each struct's serde field set with its component or branch. The plant `field plantOnlyField is in Rust only` proves
  it in the gate. I checked the enum value sets by hand (L1-03).
- **FR-007, FR-009 (gates).** `contract:check` runs the vendored check, then the Spec Kit check, no-copy and no-parse.
  `test:contract` runs both test directories. `wiring.test.mjs` pins those chains, and CI's `contract` job runs them
  (`ci.yml:116`). Each script fails closed on an exception or on zero work (exit 2): the check when it validates no
  document (`check.mjs:285-297`), no-parse with no raw tree or no git (`no-parse.mjs:60-62`, `:91`). `--root` with no
  value throws, and the throw is exit 2.
- **FR-008 (separation).** The diff does not touch `scripts/contract/` or `contracts/spec-kitty/`.
  `scripts/spec-kit-contract/` imports nothing from the vendored tooling (`generate.mjs:4-5`).
- **Generated files against the contract.** The stale check regenerates all seven files in memory and byte-compares
  them (`check.mjs:36-48`). It was green at HEAD. The generated TS has the wire tags as literals (`kind: "changed"`,
  `state: "known"`, `encoding: "utf-8"`, `type: "feature-list"`), which is the R19/T038a mapping that
  `discriminator.test.mjs` pins. `spec-kit.generated.ts` holds only schema-derived lists. The port's lists in
  `spec-kit-port.ts` are hand-written, and `test/logic/spec-kit/port-coverage.test.ts` compares them with the routes
  and the bundle unions. SC-003: the two seeded mutations (an extra route, an extra ChangeEvent kind) fail and name
  the missing item. The mission-shell plant `plantExtraOperation` proves it in the gate.
- **FR-010 to FR-014 (port and stub).** `SpecKitResult` has four outcomes: ok, a declared refusal (typed per
  operation, so `not-found` exists only on the four reads that declare a 404), unavailable
  (`service-missing`/`transport`), and the envelope failures (`malformed`, `unsupported-version`). The stub sends
  every document, refusal body and event through `checkEnvelope` (`stub.ts:160`, `:194`). It fails per request or per
  function of the params (`stub.ts:134-137`). Held reads settle only on `release`, with no timer. `breakStream` and
  `stream: 'break'` deliver exactly one `failed`. Each subscription numbers its own events from seq 1 and opens with
  the reset. A replacement id missing from the fixtures is skipped at run time (`stub.ts:212-213`), but the gate
  refuses it (`coherence.mjs:309-311`). The no-I/O gate passes, and the eslint boundary admits the stub only through
  `./testing` (`eslint.config.mjs:473`). The Mission Status port is unchanged: `index.ts` only adds an `export *`,
  and svelte-check reports no export conflict.
- **FR-015 to FR-019 (corpus).** no-copy reports 0 findings over 294 corpus files and 1928 Studio files, and no-parse 0
  findings over 4708 files and 6 raw trees. Hygiene reports 0 findings. The raw trees are eslint-ignored, with the
  reason given in the config. NOTICE carries Spec Kit's MIT licence for the generated `.specify/` and
  `.agent-commands/` files. no-parse allows only the listed files to name the raw path.
- **FR-020.** No reader, watcher, host route or crate is added. `spec_kit.rs` has no I/O, and the terminology exception
  is limited to six exact paths.

## Test quality

I read the new and changed tests. They assert observable outputs, and the gate tests also assert the exact rule text
and the exit codes. I found no `skip`, `only`, `todo` or `#[ignore]` in the new suites. The `it.each` tables are
explicit value lists. The stub test validates every served document against its response schema with ajv, over every
situation and after every script step (`stub.test.ts:64`, `:291`). It also covers each failure kind, the not-found
type error on the three reads without a 404, held reads, the broken stream, a late subscriber and `skipSeq` with the
tracker. On the Rust side, the floor and field-comparison tests include failing cases (`floor_fails_on_zero_documents`,
`field_comparison_fails_on_a_rust_only_field` and the schema-only one). The red logs and the check of changes after
red were judged per phase (all four `tdd-check.json` `pass`, and every phase's last round approved). I did not repeat
them for landing. Gaps: L1-03 and L1-06.

Probes I ran in a disposable worktree (removed afterwards, nothing committed):
- I deleted `with-checklists/tasks.001-loan-renewals.yaml` and regenerated. The check failed on two problems: coherence
  rule 6, "the read getTasks 001-loan-renewals is missing", and the provenance row that names no model file. 137
  documents were validated.
- I added a `.yml` fixture (L1-07). The check stayed green.

## Checks run

All checks ran on candidate 01d2fd86acc0d77ee3f5d3010fc0d8339ed050eb in the main checkout, with a clean tree. Node was
v22.24.0, not the pinned 22.22.2 (pnpm printed the engine warning), and cargo used the pinned 1.98.1 toolchain.

| Command | Result |
|---|---|
| `pnpm contract:check` | exit 0. `spec-kit-contract: validated 138 documents`; no-copy 0 findings; no-parse 0 findings |
| `pnpm test:contract` | exit 0: 466 tests, 466 pass, 0 fail, 0 skipped (187 s locally) |
| `node tooling/speckit/bin/sync-check.mjs` | exit 0 |
| `node scripts/check-hygiene.mjs` | exit 0, `hygiene: 0 finding(s)` |
| `pnpm test:scripts` | exit 0: 1654 tests, 1654 pass, 0 fail |
| `pnpm test:terminology` | exit 0: 15 pass |
| `pnpm lint` | exit 0 (`--max-warnings 0`) |
| `pnpm lint:no-io`, `pnpm test:no-io` | exit 0, exit 0 |
| `pnpm lint:data-driven`, `pnpm test:data-driven` | exit 0, exit 0 |
| `pnpm --filter @moes-media/mission-shell typecheck` | exit 0, svelte-check 0 errors and 0 warnings |
| `pnpm --filter @moes-media/mission-shell test:logic` | exit 0: 42 files, 1082 tests passed |
| `cargo fmt --all --check` | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | exit 0 |
| `cargo test --workspace --frozen` (first run) | exit 101: the stale `studio-stub` binary (L1-04); not from this PR |
| `cargo test --workspace --frozen` (after `cargo clean -p studio-stub`) | exit 0. `spec_kit_wire` 8 of 8 pass |
| `node scripts/gate-proof.mjs local --only mission-shell` | exit 0, planted exit 1 (65 s) |
| `node scripts/gate-proof.mjs local --only rust` | exit 0, planted exit 1 (154 s) |
| `node scripts/gate-proof.mjs local --only contract` | exit 0, planted exit 1 (411 s) |
| `vitest run --project unit test/port-coverage.test.ts` | not run: the Playwright headless shell is missing here, and the gate is dormant (L1-06) |
| CI at 5bbc038 and at HEAD | not observed (L1-01) |
| `tdd-check.sh` | not rerun for landing; the committed per-phase results are `pass` |

## Earlier findings

This is landing round 1, so there is no earlier landing round. Every phase's last round is `approved` with no open
blocking finding: phase 1 round 2, phase 2 round 1, phase 3 round 2 and phase 4 round 2. Their notes that still apply
are carried over here as L1-02 to L1-04. Phase 4 R2-01 is a planner follow-up: `specKitConnectionStateAfter` is not
yet listed in contracts/client-port.md § Where each piece lives. It is still open, and it is documentation only.
