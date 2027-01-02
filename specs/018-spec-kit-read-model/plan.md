# Implementation Plan: Spec Kit read model, contract and client port

**Branch**: `claude/w2-design-speckit-018` | **Date**: 2026-12-22 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification `specs/018-spec-kit-read-model/spec.md`. The operator approved it on 2026-12-22,
FR-003a and FR-017 included (relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck). Triage record:
`triage/018-spec-kit-model-reader-detection.md`. Class: `cross-runtime-contract`. Areas: contract, frontend,
rust-host, ci-perf and docs-hygiene.

## Summary

This mission adds a Studio-owned OpenAPI 3.1 contract at `contracts/spec-kit/read-model/`. It has eight operations:
seven resource reads and a change stream. It also adds:

- a normative stage-derivation table;
- a construct rule that keeps the schema expressible in Rust;
- a version policy.

A new script directory, `scripts/spec-kit-contract/`, holds the generation and the check. The check:

- validates every example, hand-authored model fixture and change-script step;
- applies the construct, derivation and cross-operation coherence checks, the last two to every situation and to
  the view after every change-script step;
- runs a plain-text no-copy check and a no-parse check;
- counts the documents it validates, and fails at zero.

These scripts are chained into the existing `contract:*` npm scripts, so CI's contract job runs them without a
workflow change.

Further changes:

- **Port and stub.** A separate `SpecKitClient` port (ADR 0001) and a timer-free stub with failure, hold and stream
  controls live in `packages/mission-shell/src/client/spec-kit/`. The stub is exported only from `./testing`, and its
  tests run in the mission-shell `logic` project.
- **Rust side.** Serialization-only structs in the core crate, with a wire round-trip test over generated JSON only,
  complete the Rust side that constitution III requires.
- **Fixtures.**
  - The base corpus is generated outside the repository with Spec Kit 1.4.8 (`generic` integration, the 1.4.8
    command line in R11), scrubbed and committed as raw trees. `NOTICE` records the Spec Kit files they contain.
  - Hand-authored model YAML mirrors those trees, and is generated into a byte-checked fixtures JSON.
  - `PROVENANCE.md` maps each model file to its raw tree.
  - Nothing parses the raw trees.

## Technical Context

- **Language/Version:**
  - TypeScript 5.9.3 and Svelte 5 for the frontend package; Node 22.22.2 ESM for scripts (repository pins).
  - Rust at the workspace toolchain pin, edition as in `Cargo.toml`.
- **Primary Dependencies:** all are already present. No dependency is added; the lockfile does not change.
  - `openapi-typescript` 7.13.0, `ajv` 8.20.0 with `ajv-formats` 3.0.1, `yaml` 2.9.1 and
    `@apidevtools/json-schema-ref-parser`;
  - `serde` and `serde_json` in the core crate. The wire test reads generated JSON only, so it needs no YAML
    parser (R9).
- **Storage:** none. The contract files, the fixtures and the generated JSON are committed.
- **Testing:**
  - `node:test` for the scripts;
  - `vitest` for mission-shell, in its Node `logic` project (the one the mission-shell gate runs);
  - `cargo test` for the core crate;
  - gate-proof plants for the contract, rust and mission-shell gates.
- **Target Platform:** both hosts later (019 and 020). In this mission, the shell package and the core crate as
  libraries.
- **Project Type:** a pnpm and Cargo monorepo. Packages, scripts, contracts and crates.
- **Performance Goals,** relative budgets (drift gate Q1, option A). Each is 018's growth over main's CI figure
  measured at the phase-1 base (the merge of main at ab9a9b1), not an absolute ceiling:
  - The contract gate step grows by at most 20 s over its figure measured at the phase-1 base. That step is
    `pnpm contract:check && pnpm test:contract` and includes the new script suites. `no-copy.test.mjs` runs on small
    scratch trees, except for one clean-corpus case.
  - The contract proof leg grows by at most 70 s over its figure measured at the phase-1 base. It gains four plants,
    and each planted run stops inside `contract:check` before `test:contract`. Its clean run also carries the
    gate-step growth.
  - The mission-shell leg gains one plant, and the rust leg one plant. Their figures at the phase-1 base are recorded
    too, and neither is on the critical path.
  - `all` is not a stop condition for 018. Main's CI already takes longer than the 480 s `all` budget before 018
    adds anything; that overrun is main's, tracked in issue #233, and so are the stale figures in `docs/ci.md`
    § Performance budgets. 018 records its `all` time for information only.
  - Phase 1 first records the base figures (contract gate step, contract proof leg, mission-shell and rust legs)
    from main's CI run at the phase-1 base, then measures 018's growth on the branch's CI run. Phase 4 records the
    final gate and leg figures, with their growth over the base, in `docs/ci.md`. If any growth exceeds a budget
    above, the phase stops and the operator decides; this plan does not pick a mitigation in advance.
  - **Corpus size.** One empty 1.4.8 tree is about 356 KiB and 30 files, so six raw trees exceed 2 MiB before
    feature documents. PROVENANCE.md records the measured total. The no-copy window hashing is linear in total text
    size.
- **Constraints:**
  - Constitution I: the port and the stub perform no I/O.
  - Constitution II, as amended (triage 021): only the Spec Kit reader adapter reads a project's Spec Kit files,
    and the read rules bind the product hosts and their adapters. That reader is 019's; this mission parses no Spec
    Kit file (FR-019).
  - Constitution III: the schema, the generated types, the Rust structs, the examples, the fixtures and the wire
    test change together.
  - Constitution VII: hygiene. The C-009 terminology rule gets a narrow, exact-path exception for the Spec Kit
    read-model sources, where "feature" is Spec Kit's upstream term at the boundary (R18).
  - Files that missions 008 and 009 rewrite are not touched (R16).
- **Scale/Scope:**
  - 8 operations, about 25 component schemas;
  - 6 fixture situations;
  - 1 scripted change sequence of 6 events;
  - 4 implementation phases (see "Phases").

No item is marked NEEDS CLARIFICATION. The spec check notes SPEC-1-07, SPEC-1-09, SPEC-1-10, SPEC-2-02 to SPEC-2-08
and SPEC-3-01 to SPEC-3-04 are settled in [research.md](research.md), R5 to R15.

## Constitution Check

| Principle | Status | How |
|---|---|---|
| I. Screens perform no I/O | Pass | The port and the stub get their data by JSON import and are stepped by calls, with no timers (R5). The no-I/O gate covers `packages/*/src` (FR-013). |
| II. Explicit host and app boundaries | Pass | No reader, no host code and no file access to Spec Kit content. The raw trees are read only as plain text by the hygiene gate and the no-copy check. The no-parse check enforces this (R13). Amended principle II lets only the Spec Kit reader adapter read a project's Spec Kit files, and its read rules bind the product hosts and their adapters; that reader is 019's. |
| III. Rust and frontend contracts stay compatible | Pass | The serialization-only structs and the wire round-trip test against the same examples and fixtures, plus a field-set comparison derived from serde, with a per-class zero floor (R8, R9), satisfy it without an exception (operator answer Q1 A). Integer ranges are checked by ajv in the gate, not by the structs (R9, operator decision on PLAN-CONTRACT-1-008). |
| IV. Accessibility, keyboard and visual regression | N/A | No screen or story in this mission. The stub enables later stories. |
| V. Design-system conventions | N/A | No UI. |
| VI. Naming | Pass | Package scopes are unchanged. Rust names follow 005 (`studio-core`, `studio_core::spec_kit`), and no crate is added. The TypeScript names are `SpecKitClient` and `createSpecKitStub`. No `ocelle-` prefix is used. |
| VII. Public-repository hygiene | Pass | Generation happens in a scratch directory outside the repository. `redact-sandbox-paths.sh` runs before the commit. `pnpm hygiene` scans the corpus, the no-copy check keeps Studio's own records out (FR-016, FR-017), the no-parse entry allow-list keeps agent-local state out, and `NOTICE` records the third-party Spec Kit files (R11). Terminology (C-009, `scripts/terminology.mjs`): Spec Kit's upstream term "feature" is exempt only in the six exact paths of R18 (the generated types and lists, the port's lists, `src/client/spec-kit/`, `spec_kit.rs` and `spec_kit_wire.rs`); no UI component or story is covered, and the UI says "mission". Found during phase 1 and decided by the operator (option A). |
| VIII. Test-first, evidence-based acceptance | Pass | Every FR has a failing-first test or a plant, listed as red cases in R10, stage-derivation.md and no-copy.md. Every test runs in an active CI gate: the scripts in `contract`, the Rust test in `rust`, and the port and stub tests in the mission-shell `logic` project. A plant proves each of the three. SC-005 is the one manual check, named in the review checklist (R11). |
| IX. Independent review | Pass | Phase reviews with the class lenses contract, frontend, rust-host, ci-perf and docs-hygiene. |
| X. Signed-off, conventional commits | Pass | Flow rule. |

**Architectural?** No. ADR 0001 adds a port beside the existing one and moves no responsibility across the screen,
shell, host or core boundary. If the operator picks option 2 at the plan gate instead, the class question reopens.

**Re-check after Phase 1 design:** unchanged. The data model keeps every union discriminated with a string `const`
per branch. The `Stage` union was split on `state` for this reason, and `constitution` and `Tasks` use string `state`
tags.

**Re-check after plan squad round 1:** unchanged in status. Rows III, VII and VIII now name the mechanisms the round
added, and no exception is introduced.

**Re-check during phase 1 (C-009):** row VII gains one recorded exception. The terminology rule (C-009) found 44
uses of Spec Kit's upstream term "feature" in the two generated phase-1 files, and phases 2 and 4 would add more. The
operator chose option A: a narrow, exact-path-listed exception in `scripts/terminology.mjs`, tested in
`scripts/terminology.test.mjs` (research R18, tasks.md T015a). R18's "Exception record" gives the scope, rationale
and sunset criteria § Governance asks for, and a review at mission 019's design. The operator's id was recorded in
`approvals.md` by `record-gate.sh` at the re-approval gate (the `c009-exception` row, approvals.md:L13; VIII, IX). No
other principle changes status.

**Re-check during phase 4 (R19):** unchanged in status. Row III stays Pass: the generator fix makes the generated
TypeScript union tags equal the wire `const`s, which brings the frontend types closer to the contract; the schema
YAML, the bundle and the Rust code do not change (research R19, tasks.md T038a).

## Project Structure

### Documentation (this feature)

```text
specs/018-spec-kit-read-model/
├── spec.md, checklists/, reviews/spec/      # approved
├── plan.md                                  # this file
├── research.md                              # R1–R19
├── adr/0001-spec-kit-client-port.md         # FR-010 decision
├── data-model.md                            # component schemas
├── contracts/
│   ├── client-port.md                       # port, stub, scripted sequence, tests
│   ├── stage-derivation.md                  # normative table (FR-003a)
│   └── no-copy.md                           # normative "copied" (FR-017)
├── quickstart.md
└── tasks.md                                 # /speckit-tasks
```

### Source code (repository root)

```text
contracts/spec-kit/
├── README.md                                # ownership, version policy, layout
├── read-model/
│   ├── openapi.yaml                         # 8 operations, info.version 0.1.0
│   ├── schemas/*.yaml                       # component schemas (data-model.md)
│   ├── examples/*.yaml                      # ≥1 per schema; one truncated document
│   ├── changes.yaml                         # change script envelope (client-port.md), phase 3
│   ├── stage-derivation.md / .yaml          # normative table, human + machine form
│   └── CHANGELOG.md
└── fixtures/
    ├── PROVENANCE.md                        # FR-015, FR-015a mapping, entries, sizes, NOTICE pointer
    ├── raw/<situation>/                     # scrubbed `specify init` trees (never parsed)
    └── model/<situation>/*.yaml             # hand-authored contract-shaped documents
        └── <base>/steps/*.yaml              # the change script's replacement documents
contracts/fixtures/spec-kit.openapi.json     # generated dereferenced bundle, byte-checked (Rust and coverage oracle)
contracts/fixtures/spec-kit.{examples,routes}.json      # generated, byte-checked, with `count`
contracts/fixtures/spec-kit.{fixtures,changes}.json     # generated, byte-checked, with `count` (phase 3)

scripts/spec-kit-contract/
├── generate.mjs, check.mjs, rust-safe.mjs, derivation.mjs, coherence.mjs, no-copy.mjs, no-parse.mjs
└── *.test.mjs                               # one per script + wiring.test.mjs + layout.test.mjs + discriminator.test.mjs (R19)

packages/mission-ui/src/contract/spec-kit.types.generated.ts   # generated types
packages/mission-shell/src/contract/spec-kit.generated.ts      # schema-derived lists, generated (R17)
packages/mission-shell/src/contract/spec-kit-port.ts           # the port's own lists, hand-written (R17)
packages/mission-shell/src/client/spec-kit/{port.ts,stub.ts,index.ts}
packages/mission-shell/src/index.ts           # + one export line, the port only (shared with 009)
packages/mission-shell/src/testing.ts         # + one export line, createSpecKitStub (shared with 009)
packages/mission-shell/test/logic/spec-kit/*.test.ts            # run by the `logic` project in CI
packages/mission-shell/test/port-coverage.test.ts               # entry key lists grow (browser project)
packages/mission-shell/README.md                                # Entries table

crates/studio-core/src/spec_kit.rs            # serde structs only
crates/studio-core/src/lib.rs                 # + `pub mod spec_kit;`
crates/studio-core/tests/spec_kit_wire.rs

package.json                                  # contract:generate / contract:check / test:contract chain
gates/plants/contract/plant.json              # + 4 plants (append; shared with 008)
gates/plants/rust/plant.json                  # + 1 plant (append; targets already on studio-core)
gates/plants/mission-shell/plant.json         # + 1 plant (append; shared with 009)
scripts/terminology.mjs                       # + C-009 exact-path exception for Spec Kit's term (R18)
scripts/terminology.test.mjs                  # + its cases
eslint.config.mjs                             # ignore raw trees; stub.ts in the boundary ignores
NOTICE                                        # Spec Kit section
README.md                                     # contracts/fixtures/ contents; mission-shell layout row; Gate: hygiene row and Known limits terminology bullet (R18)
docs/ci.md                                    # contract gate row; performance table figures
```

**Structure decision.** The new contract and its scripts sit beside the vendored ones and never inside them. The
frontend pieces go into the existing `mission-shell` and `mission-ui` packages as new files. The Rust side is one new
module in the existing core crate.

## Paths shared with other missions (R16)

| Path | Shared with | 018's change | Order |
|---|---|---|---|
| `package.json` (scripts) | none listed by 008 or 009 | three script values chained | 018 rebases its line edits at landing |
| `gates/plants/contract/plant.json` | 008 | appends four plants | after 008 |
| `gates/plants/rust/plant.json` | 005 (targets renamed) | appends one plant | after 005 |
| `gates/plants/mission-shell/plant.json` | 009 (package-wide) | appends one plant | after 009 |
| `packages/mission-shell/src/index.ts` | 009 (package-wide) | one export line | after 009 |
| `packages/mission-shell/src/testing.ts` | 009 (package-wide) | one export line | after 009 |
| `packages/mission-shell/src/contract/` | 009 (package-wide) | two new files only | after 009 |
| `packages/mission-shell/test/port-coverage.test.ts` | 009 (package-wide) | the two entry key lists | after 009 |
| `packages/mission-shell/README.md` | 009 (package-wide) | the Entries table rows of `.` and `./testing` | after 009 |
| `packages/mission-ui/src/contract/` | 009 (package-wide); `LAYOUT.typesDir` of `scripts/contract/` (R10) | new generated file only | after 009 |
| `crates/studio-core/src/lib.rs` | 005 (rename), 006 (modules) | one `pub mod` line | 005 and 006 on main; independent of 006's modules |
| `eslint.config.mjs` | none known | one ignore glob; one entry in the shell boundary block's `ignores` | — |
| `docs/ci.md` | 008 (contract gate) | the `contract` gate row; performance table rows | after 008 |
| `README.md` | none known | the `contracts/fixtures/` paragraph and table; the `packages/mission-shell` layout row; the `Gate: hygiene` row's terminology clause and the "Known limits" `terminology` bullet (R18 exception, `crates/*` scope; T015a) | — |
| `scripts/terminology.mjs`, `scripts/terminology.test.mjs` | none known | one exported path list and its use in `scan` (R18); new test cases | — |
| `NOTICE` | none known | a Spec Kit section | — |

**Not touched:**

- 008's files: `scripts/contract/*`, `contracts/spec-kitty/**` (including `PIN.json`) and the
  `.github/workflows/*.yml` workflows;
- 009's files: `shell.ts`, `ui/*`, `controller/*`, `core/host.ts` and `intents/table.ts`;
- 008 and 009 both: `scripts/check-hygiene.mjs` and `scripts/hygiene/rules.mjs`;
- `eslint.data-driven.config.mjs` and its self-test (R17);
- `packages/mission-shell/test/package.test.ts`: no subpath is added to the `exports` map.

**Rust names from 005:**

- the crate `studio-core`, library `studio_core`;
- the module `studio_core::spec_kit`;
- the test target `spec_kit_wire`.

There is no new crate, header or environment variable. 019 builds its reader on these structs under the same names.

## Phases (input to /speckit-tasks)

The order follows the dependencies. Every phase is test-first (constitution VIII). The port and stub come after the
corpus, because the stub serves the generated fixtures JSON and its change script references fixture documents.

1. **Contract and gate (US1, P1).**
   - The schema, the examples, the derivation table and CHANGELOG.
   - `generate`, `check`, `rust-safe`, `derivation` and `coherence`, with the red cases of R10, the wiring test, the
     layout test, and plants 1 to 3 (schema violation, construct, stage flip). Over the examples, `coherence` applies
     its per-document rule (data-model.md § Coherence, rule 5); its red cases use in-test situations.
   - The generated types, runtime constants, bundle, examples and routes JSON.
   - Docs made untrue here: the `contract` row of `docs/ci.md`; the `contracts/fixtures/` paragraph and table of
     `README.md`; the `Gate: hygiene` row of `README.md`, whose terminology-scan clause must name the R18
     exception (`SPEC_KIT_UPSTREAM_TERM_PATHS`) and the rule's `crates/*` scope; and the "Known limits"
     `terminology` bullet of `README.md`, which must name the same full scope (`crates/*` included) and the same R18
     exception (T015a).
   - Covers FR-001 to FR-009 (FR-003a included), SC-001, SC-004 and SC-006 (contract part).
   - Paths: `contracts/spec-kit/README.md`, `contracts/spec-kit/read-model/**` (not `changes.yaml`),
     `scripts/spec-kit-contract/{generate,check,rust-safe,derivation,coherence}.mjs` and their tests,
     `scripts/spec-kit-contract/{wiring,layout}.test.mjs`, `contracts/fixtures/spec-kit.{openapi,examples,routes}.json`,
     `packages/mission-ui/src/contract/spec-kit.types.generated.ts`,
     `packages/mission-shell/src/contract/spec-kit.generated.ts`, `package.json`,
     `gates/plants/contract/plant.json`, `docs/ci.md`, `README.md`, `scripts/terminology.mjs`,
     `scripts/terminology.test.mjs`.
   - The C-009 exception of R18 (found during phase 1, decided by the operator, option A): the exact list of Spec Kit
     read-model paths where the upstream term "feature" is allowed, test-first in `scripts/terminology.test.mjs`.
     Phases 2 and 4 rely on it for `spec_kit.rs`, `spec_kit_wire.rs`, `spec-kit-port.ts` and `src/client/spec-kit/`.
2. **Rust side (US1, constitution III).**
   - The `spec_kit` module with the serialization-only structs and variant structs (R9).
   - The `spec_kit_wire` test over the bundle and the examples JSON: round trip, the field set from serde, the
     per-class zero floor, and its red tests. The fixtures class joins in phase 3.
   - The rust plant (a Rust-only `Option` field).
   - Covers FR-005a and SC-007 (examples).
   - Red tests sit in `tests/spec_kit_wire.rs`; the structs have no inline tests.
   - Paths: `crates/studio-core/src/spec_kit.rs`, `crates/studio-core/src/lib.rs`,
     `crates/studio-core/tests/spec_kit_wire.rs`, `gates/plants/rust/plant.json`.
3. **Fixture corpus (US3, P3).**
   - The raw trees from Spec Kit 1.4.8, scrubbed; the hand edits; the model YAML and the replacement documents;
     `PROVENANCE.md`; the `NOTICE` section.
   - `changes.yaml` and the generated fixtures and changes JSON.
   - `no-copy` and `no-parse`, with their red cases, and plant 4 (seeded copy).
   - The ESLint raw-tree ignore. Stylelint already covers only `packages/*/src`.
   - The model fixtures added to the contract check, the derivation check, the coherence check (all six rules, per
     situation; rules 1 to 4, rule 6 and the derivation invariants on the view after every step of `changes.yaml`,
     with the step red cases of R10), and the Rust wire test's fixtures class.
   - Docs made untrue here: `README.md`'s `contracts/fixtures/` table gains the fixtures and changes JSON.
   - Covers FR-015 to FR-019, SC-004 to SC-007 (fixtures) and the manual SC-005 check.
   - Paths: `contracts/spec-kit/fixtures/**`, `contracts/spec-kit/read-model/changes.yaml`,
     `contracts/fixtures/spec-kit.{fixtures,changes}.json`,
     `scripts/spec-kit-contract/{no-copy,no-parse}.mjs` and their tests,
     `scripts/spec-kit-contract/{check,generate,coherence}.mjs`, `scripts/spec-kit-contract/wiring.test.mjs`,
     `package.json`, `gates/plants/contract/plant.json`, `eslint.config.mjs`, `NOTICE`, `README.md`,
     `crates/studio-core/tests/spec_kit_wire.rs`.
4. **Port and stub (US2, P2).**
   - ADR 0001 applied: `SpecKitClient`, `checkEnvelope`, `createSeqTracker`, the port's lists (written by hand in
     `src/contract/spec-kit-port.ts`, never generated: research R17), and the stub with
     `fail` (per operation or per request), `hold`, `stream`, `skipSeq`, `advance` and `drain`.
   - The tests of [contracts/client-port.md](contracts/client-port.md) § Tests, under `test/logic/spec-kit/`, with
     the coverage test and its two seeded mutations.
   - The mission-shell plant: an anchored edit of `contracts/fixtures/spec-kit.routes.json` that adds the
     operation id `plantExtraOperation`. The coverage test fails and names it (`expectFailPattern`
     `plantExtraOperation`). The edit leaves the JSON's type valid, so `typecheck` passes and the failure comes from
     `test:logic`. This proves the `logic` project runs the spec-kit tests in CI. A removed entry of
     `SPEC_KIT_CLIENT_OPERATIONS` is not used, because `typecheck` would catch it first.
   - The no-I/O and data-driven gates.
   - Docs and tests made untrue here: the entry key lists in `test/port-coverage.test.ts`; the Entries table of
     `packages/mission-shell/README.md`; the `packages/mission-shell` row of the root `README.md` layout, which names
     only the `MissionStatusClient` port.
   - The measured performance figures in `docs/ci.md` (Technical Context).
   - First, the generated union tags (research R19, found at the start of phase 4, decided by the operator, option
     A): `generate.mjs` gives openapi-typescript an in-memory copy of each discriminator with a `mapping` built from
     the branch `const`s, so the generated types carry the wire tags. The test in
     `scripts/spec-kit-contract/discriminator.test.mjs` joins the phase's red commit, and the fix is the first green
     task (T038a). The schema YAML, the bundle, the ajv options and Rust do not change.
   - Covers FR-010 to FR-014, SC-002 and SC-003, plus FR-007 for the generated types (T038a).
   - Paths: `packages/mission-shell/src/contract/spec-kit-port.ts`,
     `packages/mission-shell/src/client/spec-kit/{port,stub,index}.ts`, `packages/mission-shell/src/index.ts`,
     `packages/mission-shell/src/testing.ts`, `packages/mission-shell/test/logic/spec-kit/*.test.ts`,
     `packages/mission-shell/test/port-coverage.test.ts`, `packages/mission-shell/README.md`, `eslint.config.mjs`,
     `gates/plants/mission-shell/plant.json`, `docs/ci.md`, `README.md`, and for T038a
     `scripts/spec-kit-contract/generate.mjs`, `scripts/spec-kit-contract/discriminator.test.mjs` and
     `packages/mission-ui/src/contract/spec-kit.types.generated.ts`.

**Review lenses:** computed per phase by `tooling/speckit/bin/review-plan.mjs phase N`, not a fixed list. The class
lenses (contract, frontend, rust-host, ci-perf, docs-hygiene) and the `lit`/`svelte` stack lenses apply where the
phase's paths call for them. 018 is listed in `architecture_legacy`, so it has no architecture review step.

The tasks stay profile-neutral, and the implementer of each phase comes from `route-implementer.mjs`. Phase 2 is
mostly Rust, but its task lines also name a Node test (T019, `scripts/spec-kit-contract/rust-scope.test.mjs`) and a
plant (T022, `gates/plants/rust/plant.json`), so it routes as a mixed phase and goes to `implementer-ivan`, as phases
1, 3 and 4 do. The tasks stay where they are. Phase 3 is mostly corpus and Node scripts; its one Rust edit adds the
fixtures class to `spec_kit_wire.rs`.

## Risks

- **008 or 009 land with different file shapes.** The paths are listed above, and this mission only appends to
  them. `/ocelle-land` merges main, never mid-run.
- **The agent run is not byte-reproducible.** SC-005 is defined by situations, not bytes, and is manual (R11).
- **A dynamically built raw-tree path slips past no-parse.** The phase-3 review checklist covers it (R13).
- **The contract proof leg outgrows its budget.** Phase 1 records the leg at the phase-1 base, then measures 018's
  growth; growth over +70 s stops the phase for the operator (Technical Context). Main's own `all` overrun is
  issue #233, not 018's.
- **SC-003 tightened from 1 to 2 seeded mutations (R15).** The spec now says 2 of 2; the operator re-approves spec
  and plan at the tasks gate.
- **Resolved: 014, 005, 006, 008 and 009 on main.** Red and green evidence uses 014's `story-setup.sh`, its
  mission-shell suite and its missing-module exceptions (FR-016, FR-018); the core crate is `studio-core`. The
  branch merged main (ab9a9b1) before phase 1.

## Complexity Tracking

No constitution violations. Nothing to justify.
