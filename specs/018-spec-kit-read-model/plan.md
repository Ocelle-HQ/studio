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

- validates every example and hand-authored model fixture;
- applies the construct and derivation checks;
- runs a plain-text no-copy check and a no-parse check;
- counts the documents it validates, and fails at zero.

These scripts are chained into the existing `contract:*` npm scripts, so CI's contract job runs them without a
workflow change.

Further changes:

- **Port and stub.** A separate `SpecKitClient` port (ADR 0001) and a timer-free stub with failure, hold and stream
  controls live in `packages/mission-shell/src/client/spec-kit/`.
- **Rust side.** Serialization-only structs in the core crate, with a wire round-trip test, complete the Rust side
  that constitution III requires.
- **Fixtures.**
  - The base corpus is generated outside the repository with Spec Kit 1.4.8 (`generic` integration, `--no-git`),
    scrubbed and committed as raw trees.
  - Hand-authored model YAML mirrors those trees.
  - `PROVENANCE.md` maps each model file to its raw tree.
  - Nothing parses the raw trees.

## Technical Context

- **Language/Version:**
  - TypeScript 5.9.3 and Svelte 5 for the frontend package; Node 22.22.2 ESM for scripts (repository pins).
  - Rust at the workspace toolchain pin, edition as in `Cargo.toml`.
- **Primary Dependencies:** all are already present. No dependency is added; the lockfile does not change.
  - `openapi-typescript` 7.13.0, `ajv` 8.20.0 with `ajv-formats` 3.0.1, `yaml` 2.9.1 and
    `@apidevtools/json-schema-ref-parser`;
  - `serde`, `serde_json` and `yaml_serde` in the core crate.
- **Storage:** none. The contract files, the fixtures and the generated JSON are committed.
- **Testing:**
  - `node:test` for the scripts;
  - `vitest` for mission-shell;
  - `cargo test` for the core crate;
  - gate-proof plants for the contract gate.
- **Target Platform:** both hosts later (019 and 020). In this mission, the shell package and the core crate as
  libraries.
- **Project Type:** a pnpm and Cargo monorepo. Packages, scripts, contracts and crates.
- **Performance Goals:** `pnpm contract:check` grows by at most 5 s on CI. The corpus is small: six situations, a
  few hundred KiB. The no-copy window hashing is linear in total text size.
- **Constraints:**
  - Constitution I: the port and the stub perform no I/O.
  - Constitution II: no Spec Kit file is parsed (FR-019).
  - Constitution III: the schema, the generated types, the Rust structs, the examples, the fixtures and the wire
    test change together.
  - Constitution VII: hygiene.
  - Files that missions 008 and 009 rewrite are not touched (R16).
- **Scale/Scope:**
  - 8 operations, about 25 component schemas;
  - 6 fixture situations;
  - 1 scripted change sequence of 5 events;
  - 3 or 4 implementation phases (see "Phases").

No item is marked NEEDS CLARIFICATION. The spec check notes SPEC-1-07, SPEC-1-09, SPEC-1-10, SPEC-2-02 to SPEC-2-08
and SPEC-3-01 to SPEC-3-04 are settled in [research.md](research.md), R5 to R15.

## Constitution Check

| Principle | Status | How |
|---|---|---|
| I. Screens perform no I/O | Pass | The port and the stub get their data by JSON import and are stepped by calls, with no timers (R5). The no-I/O gate covers `packages/*/src` (FR-013). |
| II. Explicit host and app boundaries | Pass | No reader, no host code and no file access to Spec Kit content. The raw trees are read only as plain text by the hygiene gate and the no-copy check. The no-parse check enforces this (R13). Reading Spec Kit files waits for triage 021. |
| III. Rust and frontend contracts stay compatible | Pass | The serialization-only structs and the wire round-trip test against the same examples and fixtures, plus the field-set comparison (R8, R9), satisfy it without an exception (operator answer Q1 A). |
| IV. Accessibility, keyboard and visual regression | N/A | No screen or story in this mission. The stub enables later stories. |
| V. Design-system conventions | N/A | No UI. |
| VI. Naming | Pass | Package scopes are unchanged. Rust names follow 005 (`studio-core`, `studio_core::spec_kit`), and no crate is added. The TypeScript names are `SpecKitClient` and `createSpecKitStub`. No `ocelle-` prefix is used. |
| VII. Public-repository hygiene | Pass | Generation happens in a scratch directory outside the repository. `redact-sandbox-paths.sh` runs before the commit. `pnpm hygiene` scans the corpus, and the no-copy check keeps Studio's own records out (FR-016, FR-017). |
| VIII. Test-first, evidence-based acceptance | Pass | Every FR has a failing-first test or a plant. SC-005 is the one manual check, named in the review checklist (R11). |
| IX. Independent review | Pass | Phase reviews with the class lenses contract, frontend, rust-host, ci-perf and docs-hygiene. |
| X. Signed-off, conventional commits | Pass | Flow rule. |

**Architectural?** No. ADR 0001 adds a port beside the existing one and moves no responsibility across the screen,
shell, host or core boundary. If the operator picks option 2 at the plan gate instead, the class question reopens.

**Re-check after Phase 1 design:** unchanged. The data model keeps every union discriminated with a `const` per
branch. The `Stage` union was split on `state` for this reason.

## Project Structure

### Documentation (this feature)

```text
specs/018-spec-kit-read-model/
├── spec.md, checklists/, reviews/spec/      # approved
├── plan.md                                  # this file
├── research.md                              # R1–R16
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
│   ├── changes.yaml                         # scripted sequence (client-port.md)
│   ├── stage-derivation.md / .yaml          # normative table, human + machine form
│   └── CHANGELOG.md
└── fixtures/
    ├── PROVENANCE.md                        # FR-015, FR-015a mapping
    ├── raw/<situation>/                     # scrubbed `specify init` trees (never parsed)
    └── model/<situation>/*.yaml             # hand-authored contract-shaped documents
contracts/fixtures/spec-kit.{examples,routes,changes}.json   # generated, byte-checked

scripts/spec-kit-contract/
├── generate.mjs, check.mjs, rust-safe.mjs, derivation.mjs, no-copy.mjs, no-parse.mjs
└── *.test.mjs                               # one per script + wiring.test.mjs

packages/mission-ui/src/contract/spec-kit.types.generated.ts   # generated
packages/mission-shell/src/client/spec-kit/{port.ts,stub.ts,index.ts}
packages/mission-shell/src/index.ts           # + one export line (shared with 009)
packages/mission-shell/test/spec-kit/*.test.ts

crates/studio-core/src/spec_kit.rs            # (kitty-core until 005 lands) serde structs only
crates/studio-core/src/lib.rs                 # + `pub mod spec_kit;`
crates/studio-core/tests/spec_kit_wire.rs

package.json                                  # contract:generate / contract:check / test:contract chain
gates/plants/contract/plant.json              # + 3 plants (append; shared with 008)
eslint.config.mjs                             # ignore contracts/spec-kit/fixtures/raw/**
```

**Structure decision.** The new contract and its scripts sit beside the vendored ones and never inside them. The
frontend pieces go into the existing `mission-shell` and `mission-ui` packages as new files. The Rust side is one new
module in the existing core crate.

## Paths shared with other missions (R16)

| Path | Shared with | 018's change | Order |
|---|---|---|---|
| `package.json` (scripts) | none listed by 008 or 009 | three script values chained | 018 rebases its line edits at landing |
| `gates/plants/contract/plant.json` | 008 | appends three plants | after 008 |
| `packages/mission-shell/src/index.ts` | 009 (package-wide) | one export line | after 009 |
| `packages/mission-ui/src/contract/` | 009 (package-wide) | new generated file only | after 009 |
| `crates/<core>/src/lib.rs` | 005 (rename), 006 (modules) | one `pub mod` line | after 005; independent of 006's modules |
| `eslint.config.mjs` | none known | one ignore glob | — |

**Not touched:**

- 008's files: `scripts/contract/*`, `contracts/spec-kitty/**` (including `PIN.json`) and the
  `.github/workflows/*.yml` workflows;
- 009's files: `shell.ts`, `ui/*`, `controller/*`, `core/host.ts` and `intents/table.ts`;
- 008 and 009 both: `scripts/check-hygiene.mjs` and `scripts/hygiene/rules.mjs`.

**Rust names from 005:**

- the crate `studio-core`, library `studio_core`;
- the module `studio_core::spec_kit`;
- the test target `spec_kit_wire`.

There is no new crate, header or environment variable. 019 builds its reader on these structs under the same names.

## Phases (input to /speckit-tasks)

The order follows the dependencies. Every phase is test-first (constitution VIII).

1. **Contract and gate (US1, P1).**
   - The schema, the examples, `changes.yaml`, the derivation table and CHANGELOG.
   - `generate`, `check`, `rust-safe` and `derivation` scripts, with tests, the wiring test and plants.
   - The generated types and JSON.
   - Covers FR-001 to FR-009 (FR-003a included), SC-001, SC-004 and SC-006 (contract part).
2. **Rust side (US1, constitution III).**
   - The `spec_kit` module with the serialization-only structs and the `FIELDS` constants.
   - The `spec_kit_wire` test over the examples. The model fixtures join it in phase 4.
   - Covers FR-005a and SC-007 (examples).
3. **Port and stub (US2, P2).**
   - ADR 0001 applied: `SpecKitClient`, the stub with `fail`, `hold`, `stream`, `skipSeq`, `advance` and `drain`.
   - The coverage test with two seeded mutations.
   - The no-I/O gate.
   - Covers FR-010 to FR-014, SC-002 and SC-003.
4. **Fixture corpus (US3, P3).**
   - The raw trees from Spec Kit 1.4.8, scrubbed; the hand edits; the model YAML; `PROVENANCE.md`.
   - The no-copy and no-parse checks, with tests and plants.
   - The ESLint ignore. Stylelint already covers only `packages/*/src`.
   - The model fixtures added to the contract check, the derivation check, the Rust wire test and the stub's
     situations.
   - Covers FR-015 to FR-019, SC-004 to SC-007 (fixtures) and the manual SC-005 check.

**Review lenses:** contract, frontend, rust-host, ci-perf and docs-hygiene.

The tasks stay profile-neutral, and the implementer comes from `route-implementer.mjs`. Phase 2 is Rust only and
phase 3 is TypeScript only, so a stack-routed implementer can take each (#52).

## Risks

- **008 or 009 land with different file shapes.** The paths are listed above, and this mission only appends to
  them. `/ocelle-land` merges main, never mid-run.
- **005 not on main when implementation starts.** The plan names both crate names. The tasks use `<core>`, resolved
  at phase start.
- **The agent run is not byte-reproducible.** SC-005 is defined by situations, not bytes, and is manual (R11).
- **A dynamically built raw-tree path slips past no-parse.** The phase-4 review checklist covers it (R13).
- **SC-003 tightened from 1 to 2 seeded mutations (R15).** Analysis checks this against the spec.

## Complexity Tracking

No constitution violations. Nothing to justify.
