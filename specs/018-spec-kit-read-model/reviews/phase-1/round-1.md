---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 968c5ca18a36e7debc5f27280c7dbb9427cc1749
head: aa6aae5707a49d2cd04dd780aa73ca7c4197a7ff
tdd_check: pass
lenses: [contract, ci-perf, docs-hygiene, lit, svelte]
---

# Phase 1 review, round 1

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | other | ci-perf | specs/018-spec-kit-read-model/tasks.md:256; reviews/phase-1/measurements.md:69 | T016 is not ticked, and its last part is not in the repository. T016 requires the contract gate step and proof-leg times from the branch's pull-request CI run, and their growth over the base figures, in the phase-1 measurements. measurements.md still says "Still open (T016)". The orchestrator relayed the figures for PR #126 run 53061263108 at 12a4ccd: contract step 177 s (+4 s over 173 s, budget +20 s) and `proof (contract)` 401 s (-49 s from 450 s, budget +70 s). Both are inside budget, but they are not recorded, and the phase's own task list says they must be. | Record run 53061263108 (commit 12a4ccd), the two times and their growth against the budgets in `reviews/phase-1/measurements.md`, say that no budget is exceeded, and tick T016. |
| R1-02 | blocking | contract-fidelity | contract | scripts/spec-kit-contract/rust-safe.mjs:20 | The construct check implements a weaker null rule than the one it claims. R9 rejects "`nullable`/`null`, anywhere", and `contracts/spec-kit/README.md` ("Rules the check enforces") says "no `null`". The check flags only `type: null`, `const: null`, a type array and `nullable`. An `enum` that holds `null` passes. My probe `rustSafeProblems({type:'object', additionalProperties:false, properties:{a:{enum:['x', null]}}})` returns `[]`, and so does the same schema with `type: 'string'` added. With no `type`, ajv accepts `null` for that field. openapi-typescript emits `\| null` for it, while a serde enum cannot hold it, so the two sides disagree and the gate stays green. | Red test first: a schema whose `enum` contains `null` (with and without `type`) fails with a named rule and the pointer. Then reject `null` in `enum` in `ownProblems`. |
| R1-03 | note | other | ci-perf | scripts/spec-kit-contract/generate.mjs:39 (also :46, :58) | SonarCloud `javascript:S2871` (sort() without a compare function). These sorts all sort strings (object keys and file names). The default sort compares UTF-16 code units, which is deterministic and locale-independent, the right order for byte-compared generated output. This is a false positive, not a defect. SonarCloud is not in the constitution's active gate set (the jobs of `.github/workflows/ci.yml`). | Optional: make the order explicit with a code-unit comparator, or mark the issue as not a defect in SonarCloud. |
| R1-04 | note | other | ci-perf | packages/mission-ui/src/contract/spec-kit.types.generated.ts | SonarCloud reports 5.8% new duplicated lines, all in this file. It is openapi-typescript output (the repeated `paths` boilerplate: `query?: never`, `put?: never` and so on). It is regenerated and byte-compared by the gate, so it is not maintained by hand. | Excluding `**/*.generated.ts` from copy-paste detection in `.sonarcloud.properties` (as `crates/studio-core/examples/support/**` already is) changes a quality setting, so the operator decides (constitution IX). No code change is needed. |
| R1-05 | note | contract-fidelity | contract | scripts/spec-kit-contract/rust-safe.mjs:11,17 | Other shapes the Rust side cannot express without custom code also pass. These are not in R9's list, and the contract uses none of them today: an untyped schema (`{}`), a non-integer `const` with no `type` (`const: 1.5`), and the array form of `items`, whose subschemas are never walked (`items: [{type:'string', nullable:true}]` passes). | Consider failing untyped leaf schemas and array-form `items` when R9 is next revised. |
| R1-06 | note | contract-fidelity | contract | scripts/spec-kit-contract/generate.mjs:202 | `buildRoutesDoc` drops, without any message, a non-200 response that is not `application/problem+json`. A 404 declared as `application/json` would disappear from `spec-kit.routes.json` and no one would be told. data-model.md § Errors fixes the media type, so nothing is dropped today. | Consider throwing, as `componentName` does, rather than `continue`. |
| R1-07 | note | docs-hygiene | docs-hygiene | contracts/spec-kit/README.md:65-66; README.md:531 | The contract README lists "the cross-operation coherence rules" under "Rules the check enforces". In phase 1, `check.mjs:128` applies only rule 5, and rules 1 to 4 and 6 are exercised by tests only until phase 3 brings the views. The root README `Gate: contract` row still describes only the Mission Status contract. `docs/ci.md` was updated, but this row was not, and T014 did not ask for it. | Say "rule 5 per example; rules 1 to 4 and 6 over the fixture views from phase 3", and name the Spec Kit check in the `Gate: contract` row. |
| R1-08 | note | contract-fidelity | contract | scripts/spec-kit-contract/derivation.mjs:99-105 | A `task-count` item whose `path` names another feature's `tasks.md` passes invariants 1 to 8 (probe). The invariants in the table do not tie `task-count.path` to the feature, so this is not a failing rule. It is a hole a fixture could use. | Consider adding the path equality to invariant 7 in a later contract change. |
| R1-09 | note | contract-fidelity | contract | (phase scope) | Under constitution III the Rust structs of `studio_core::spec_kit` and the wire test come in phase 2. Phase 1 alone is one side of the contract, so it cannot land without phase 2. This follows the approved plan. | None for this phase. |

## Contract fidelity

- **Layout and ownership (FR-001, FR-008).** The contract is under `contracts/spec-kit/read-model/`, and its tooling is
  in `scripts/spec-kit-contract/`, which imports nothing from `scripts/contract/`. `layout.test.mjs` asserts that
  `LAYOUT` and `UPSTREAM_PATHS` never resolve under `contracts/spec-kit/` and that the vendored scripts never name it
  (trailing `/`, as R10 requires). `pnpm contract:drift` is in sync, and no `contracts/spec-kit/` path appears in its
  output.
- **Operations (FR-011, SC-001).** `spec-kit.routes.json` has the 8 operations of data-model.md § Operations.
  `NotFound` 404 is on exactly `getFeature`, `listDocuments`, `getDocumentContent` and `getTasks` (§ Errors).
- **Generation and byte check (FR-007).** `generate.mjs` writes the bundle (`x-count`), the examples and routes
  (`count`), the openapi-typescript 7.13.0 types and the R17 constants (no port list). `check.mjs` regenerates every
  file in memory and byte-compares them. It validates every example with Ajv 2020 and ajv-formats, and requires an
  example for every component, the `schemaVersion` equal to info.version's major.minor, and the CHANGELOG top entry
  equal to info.version. It runs rust-safe over the bundle and derivation and rule 5 per example, prints
  `validated <n> documents`, and exits 2 on zero documents or on an exception (fail closed). The UTF-8 byte rule of
  `DocumentContent` (R7, analysis C6) and the `NotFound` resource rule are added beyond ajv, as T002 requires.
- **Derivation (FR-003a, SC-004).** `stage-derivation.md` in the contract has the same rules and invariants as the
  feature's `contracts/stage-derivation.md` (only the link text differs). `stage-derivation.yaml` encodes rows 1 to 8
  faithfully, including row 5's `unknownLines > 0` requirement. My probes agree with the table: done with
  `unknownLines: 1` fails invariant 1 (expected implementing), and row 5 without `unknown-content` fails invariant 2.
  See R1-08 for one hole in the table itself.
- **Construct rule (FR-005).** Every R9 construct is rejected, with the rule and the JSON pointer, except `null`
  inside `enum` (R1-02, blocking). R1-05 lists the shapes outside R9's list.
- **Coherence.** All six rules are implemented as functions over a view. `check.mjs` applies rule 5 only, as T011
  and analysis A1 fix for phase 1. The `UNKNOWN_REASONS` sets match data-model.md lines 34, 35 and 59.
- **Wiring (T013).** `package.json` chains the three scripts in the R10 order, in the phase-1 form (without
  `no-copy` and `no-parse`, which come with T035).
- **Plants (T015).** The three new contract plants are anchored edits on tracked files, name no raw-tree path, and
  stop in `contract:check`. 008's entries are unchanged. The local proof leg proves them (below).
- **Terminology exception (T015a, R18, operator option A).** `SPEC_KIT_UPSTREAM_TERM_PATHS` holds exactly the six
  entries. The match is file-exact, or a prefix for the one directory entry that ends in `/`, on a `/`-normalised
  root-relative path. `scan` skips only those paths, and `FORBIDDEN`, `scannedFiles` and the CLI format are
  unchanged. README's hygiene row and the "Known limits" bullet now name the whole scope and the exception.
- **Lit and Svelte lenses.** The phase adds one generated types-only file to `packages/mission-ui/src/contract/` and
  one constants-only file to `packages/mission-shell/src/contract/`: no element, no screen, no I/O, no event. The no-io
  and data-driven lints are clean, and svelte-check is clean.

## Test quality

- **Scaffold.** `50ab52e` adds signatures only, each returning an empty result, and no test file. `tdd-check.json`
  shows the final tests failing against it (`final_tests_on_scaffold_exit: 1`).
- **Red.** `742c3cf` is tests only (six files). `red-commits` records it with exit 1. On the base, the tests fail to
  load their modules (counted as red, exit 2 to 1). On the scaffold, they fail on assertions.
- **No weakening.** `git diff 742c3cf..HEAD -- scripts/spec-kit-contract/*.test.mjs` is empty, and so is
  `git diff 36ba063..HEAD -- scripts/terminology.test.mjs`.
- **No skip, only, todo or conditional assertion** in any changed test file. Each check case names its file and rule
  through `assertNamed`, which also fails when any other file gets a problem. The at-cap case sits beside an
  over-cap one, so a check that never fires would fail it.
- **Coverage of the required cases.** T002 is covered: missing field, wrong type, unknown `Stage.state`, zero
  examples, hand-edited file (each of the five), version pattern, `Count` and `Size` ranges, over-cap and wrong size
  (multi-byte text). T003 has every R9 construct, the boolean discriminator and an all-allowed schema. T004 has rows
  1 to 8 with a wrong stage, rows 2 to 8 with an item removed, and invariants 3, 4 and 6 to 8. T005 has rule 5 on
  three fields, rules 1 to 4 and the rule-6 missing and extra reads. T006 has wiring and layout. The change-script
  cases of R10 belong to phase 3.
- **T015a.** The red commit `36ba063` reads the export through a namespace import. In
  `check-final-tests-on-base.log` both new cases fail on assertions (`not ok 8`, `not ok 9`, `assertion failures`),
  not on a load error, as T015a requires. The tree case has a positive control (every planted file is scanned), and
  the prefix-only path `spec-kit-extra.ts` is asserted as a finding.
- **Gap (R1-02).** No test plants `null` in an `enum`.

## Checks run

All checks ran on candidate `aa6aae5707a49d2cd04dd780aa73ca7c4197a7ff`, in this environment (4 vCPU Linux container,
Node v22.24.0, pnpm 11.18.0), unless a line says otherwise.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (rerun: the committed `tdd-check.json` named head 12a4ccd) | `pass`, head aa6aae5, `problems: []`; logs and json rewritten and committed with this round |
| `node scripts/spec-kit-contract/check.mjs` | exit 0, `spec-kit-contract: validated 54 documents` |
| `node --test scripts/spec-kit-contract/*.test.mjs` | 80 pass, 0 fail, 0 skipped |
| `pnpm contract:generate`, then `git status` over `contracts packages scripts` | exit 0, clean |
| `pnpm contract:check && pnpm test:contract` | exit 0, 395 tests pass, 162 s |
| `pnpm contract:drift` | exit 0, in sync (204 files), 0 lines naming `contracts/spec-kit/` |
| `npm run -s hygiene` | sync-check in sync, `hygiene: 0 finding(s)` |
| `pnpm test:scripts` | exit 0, 1624 pass, 0 fail |
| `pnpm test:terminology` | exit 0, `terminology: 304 file(s) scanned, 0 finding(s)`, 15 pass |
| `node scripts/gate-proof.mjs local --only contract --ref aa6aae5` | `contract ok (planted exit 1, 319321 ms)`, exit 0 |
| `pnpm lint`, `pnpm lint:no-io`, `pnpm lint:data-driven` | exit 0 each |
| `pnpm --filter ./packages/mission-shell typecheck` (svelte-check) | 0 errors, 0 warnings |
| CI, PR #126 run 53061263108 at 12a4ccd (relayed by the orchestrator, not observed by me) | all 24 jobs succeeded. Contract step 177 s, `proof (contract)` 401 s. 12a4ccd differs from aa6aae5 only by the review evidence files. |
| SonarCloud PR quality gate (relayed by the orchestrator, not observed by me) | two conditions reported: S2871 and duplication. Judged in R1-03 and R1-04. It is not a constitution gate. |
| `cargo fmt --check`, `cargo clippy -- -D warnings`, `cargo test` | not run: phase 1 changes no Rust file (no path under `crates/` in the diff) |

My scratch probes of rust-safe and derivation (R1-02, R1-05, R1-08) ran outside the repository. Nothing from them is
committed.

## Earlier findings

None: this is round 1.
