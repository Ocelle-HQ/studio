# Implementation Plan: Spec Kit reader and file watcher (Rust)

**Branch**: `claude/037-spec-kit-reader` | **Date**: 2027-01-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification `specs/037-spec-kit-reader/spec.md`, approved by the operator on 2027-01-02
(`approvals.md`, row `spec`). It carries operator answer B (schema 0.1 unchanged, no outline; #37 derives headings)
and the design call that a `feature.json` move emits `changed` events, not a reset. Triage record:
`triage/037-spec-kit-reader.md`. Class: `cross-runtime-contract`. Areas: contract, rust-host, lit, svelte,
security, ci-perf and docs-hygiene.

## Summary

A new crate, `crates/studio-spec-kit`, is principle II's Spec Kit reader adapter. It reads a Spec Kit repository
from disk into the read model 0.1 documents through the existing `studio_core::spec_kit` structs. Its reads are
stateless, and each document passes a schema check against the generated bundle before it is returned. A `notify`
watcher feeds a pure debounce and mapping state machine that emits the contract's change events per subscription.
All file access goes through one safe-open function:

- it takes relative paths only;
- it canonicalizes them under the root;
- on Unix it checks the opened handle;
- it opens read-only and starts no process.

Caps bound every read and queue. The existing wire test also gains enum and requiredness drift checks (#236), first.
Two hygiene lists open by one entry each for the crate: the no-parse allow-list, and the C-009 term list, which is
operator decision D-1.

The contract, the generated TypeScript, the stub, the hosts and the screens do not change.

## Technical Context

- **Language/Version:** Rust at the workspace pin (`rust-toolchain.toml`, 1.98.1), edition 2021. Node 22 ESM for the
  two guard scripts.
- **Primary Dependencies:**
  - existing: `studio-core` (path), `serde` and `serde_json` (workspace pins);
  - new: `notify` `=9.0.0` and its transitive crates (research R8), each at least 14 days old, checked by the
    supply-chain gate. There is no Markdown, YAML, regex, JSON-schema, async-runtime or `tempfile` crate.
- **Storage:** none. The reader writes nothing. Tests write only in per-test temporary directories.
- **Testing:**
  - `cargo test` integration tests under `crates/studio-spec-kit/tests/` and `crates/studio-core/tests/`;
  - `node:test` for the two guards.

  Oracles:
  - the generated fixtures JSON (`contracts/fixtures/spec-kit.fixtures.json`) over 018's raw trees;
  - the generated bundle (`contracts/fixtures/spec-kit.openapi.json`);
  - the normative coherence and derivation text.
- **Target Platform:** a library for both hosts (later, #35). Linux, macOS and Windows. CI runs ubuntu-24.04 only.
- **Project Type:** a pnpm and Cargo monorepo. One new crate.
- **Performance Goals:**
  - p95 ≤ 250 ms from file operation to event at the crate boundary, over 100 edits on the CI runner (FR-016).
  - CI growth over main at the phase-1 base: the `rust` gate step ≤ +45 s, `proof (rust)` ≤ +60 s, and `contract`
    and `hygiene` ≤ +10 s each (research R13). An overrun stops the phase for the operator.
- **Constraints:**
  - constitution II (one reader, read-only, no execution);
  - III (no contract change: the schema, structs and generated files stay as they are);
  - VI (`studio-` prefix);
  - VII (no absolute paths in diagnostics, logs or evidence; redaction before commit);
  - VIII (red tests in `tests/`).
- **Scale/Scope:**
  - 1 crate with about 8 source modules and 10 test targets;
  - 1 test file extended in `studio-core`;
  - 2 guard lists;
  - 6 phases.

No item is marked NEEDS CLARIFICATION. The spec check notes are settled in the spec (checks 1 to 3). The design
questions triage left open are answered in [research.md](research.md):

- crate and dependency direction: R1;
- the `specify` CLI: not used (spec FR-010);
- the watcher crate and its age: R8;
- latency on CI: R10 and R13;
- landing order: § Paths shared with other missions.

## Constitution Check

| Principle | Status | How |
|---|---|---|
| I. Screens perform no I/O | N/A | No package or screen changes. #37 derives headings itself (operator answer B). |
| II. Explicit host and app boundaries | Pass | The crate is the one Spec Kit reader adapter. Every open goes through `safe_open` (R3): read-only, no symlink out of the root, handle check on Unix. No `Command`, no write API, proven by the `boundary` source-scan test. Runs are read from files only, and the `specify` CLI is not called (FR-010). No host, route or IPC code is added. |
| III. Rust and frontend contracts stay compatible | Pass | No schema, struct or generated-type change (answer B). The wire test gets stricter (#236, R12) before anything else lands, and the reader validates against the same bundle (R7). |
| IV. Accessibility, keyboard and visual regression | N/A | No UI. |
| V. Design-system conventions | N/A | No UI. |
| VI. Naming | Pass | `studio-spec-kit` / `studio_spec_kit` (R1). |
| VII. Public-repository hygiene | Pass, with D-1 | Diagnostics and test messages use root-relative paths (R10). Evidence is redacted before commit. The no-parse list gains only `crates/studio-spec-kit/tests/` (R11). The C-009 term list gains `crates/studio-spec-kit/` only with the operator's `c009-exception` decision (D-1), as 018 R18 requires for each new path. |
| VIII. Test-first, evidence-based acceptance | Pass | Every phase is red first with `red.sh`. All tests are integration tests under `tests/` (R10). The latency test runs in the normal `cargo test` of the `rust` gate. No check is reported as passing without running. |
| IX. Independent review | Pass | Phase reviews with the class lenses, plus Architect Andy's receipts (the class has Andy). |
| X. Signed-off, conventional commits | Pass | Flow rule. |

**Architectural?** The class is `cross-runtime-contract` (triage 037). The crate adds a new adapter at the host/core
edge that principle II reserved for it. It moves no existing responsibility across the screen, shell, host or core
boundary, and the core gains no dependency. Architect Andy reviews the dependency edge (R1) and the API (R2) at
every receipt.

**Re-check after Phase 1 design:** unchanged. The design adds no contract field, no screen I/O and no host code.

## Operator decisions

- **D-1 (needed before phase 2; 018 R18 § Review): the C-009 exception for the reader crate.** The crate uses Spec
  Kit's upstream term "feature" in comments, test names and JSON literals, as `spec_kit.rs` and `spec_kit_wire.rs`
  do.
  - Option A (recommended): add the directory entry `crates/studio-spec-kit/` to `SPEC_KIT_UPSTREAM_TERM_PATHS`. It
    has the same scope, rationale and sunset as R18, and `terminology.test.mjs` pins it.
  - Option B: no exception. The crate avoids the bare word. Identifiers such as `feature_id` and `FeatureDetail`
    already pass the `\bfeature\b` rule, so this means comments and test names say "Spec Kit unit", and the JSON
    literal `"feature"` is built from the core's serde output, never written as text.
  - Option C: exact file entries, one per source and test file. The list grows with every new file.

  Record with `tooling/speckit/bin/record-gate.sh c009-exception option-<a|b|c> "<note>"`. With option B, phase 2
  drops its terminology task.
- **D-2 (at the plan gate): new crates vs a stdlib poller (R8).**
  - Option A (recommended): `notify` `=9.0.0`, about 14 new locked crates, all at least 14 days old.
  - Option B: no new crate. A stdlib polling watcher at 100 ms over the capped tree. It is identical on every
    platform, and its cost grows with the tree.

  The plan assumes A. If B is chosen, phase 5 swaps the backend and keeps the debouncer, the mapping and all stream
  tests.

## Project Structure

### Documentation (this feature)

```text
specs/037-spec-kit-reader/
├── spec.md, checklists/, reviews/spec/     # approved
├── plan.md                                 # this file
├── research.md                             # R1–R13
├── data-model.md                           # the reader's own types and watcher state
├── contracts/
│   ├── reader-api.md                       # the Rust API (normative behaviour)
│   └── event-mapping.md                    # file change → ResourceRef table (normative)
├── quickstart.md
└── tasks.md                                # /speckit-tasks
```

### Source code (repository root)

```text
Cargo.toml                                   # + member crates/studio-spec-kit; + notify in [workspace.dependencies] (phase 5)
Cargo.lock                                   # + studio-spec-kit (phase 3); + notify's crates (phase 5)
crates/studio-spec-kit/
├── Cargo.toml                               # publish = false via workspace; deps studio-core, serde, serde_json, notify
├── README.md                                # what it reads, the limits, the known Windows check-to-open window (R3)
├── src/
│   ├── lib.rs                               # Reader, Limits, Found, ReaderError, re-exports
│   ├── safe.rs                              # safe_open, walk (R3)
│   ├── locate.rs                            # feature directory, feature ids (R5)
│   ├── parse.rs                             # text, headings, tasks, checklists, front matter, kinds (R6)
│   ├── stage.rs                             # the stage-derivation rows (R6)
│   ├── project.rs, runs.rs                  # project fields; workflow runs from files (FR-009, FR-010)
│   ├── schema.rs                            # validator over the embedded bundle (R7)
│   ├── diag.rs                              # Diagnostic, categories
│   ├── debounce.rs                          # pure debouncer + mapping table (R9)
│   └── watch.rs                             # notify thread, subscriptions, queues (R9)
└── tests/
    ├── snapshot.rs, coherence.rs, schema.rs                  # phase 3
    ├── damaged.rs, limits.rs, trust.rs, boundary.rs          # phase 4
    ├── stream.rs, watch.rs, latency.rs                       # phase 5
    └── common/mod.rs                                         # temp trees, fixture loading
crates/studio-core/tests/spec_kit_wire.rs    # + enum and requiredness drift (phase 1)
crates/studio-core/tests/workspace.rs        # + the new member (phase 3)
scripts/spec-kit-contract/no-parse.mjs       # + crates/studio-spec-kit/tests/ (phase 2)
scripts/spec-kit-contract/no-parse.test.mjs  # + its cases (phase 2)
scripts/terminology.mjs                      # + crates/studio-spec-kit/ if D-1 = A (phase 2)
scripts/terminology.test.mjs                 # + its cases (phase 2)
README.md                                    # layout row for crates/studio-spec-kit; Known limits (phase 6)
docs/ci.md                                   # performance figures, base and growth (phase 6)
```

**Structure decision.** One new crate beside `studio-core` and `studio-stub`. The core crate only gains tests.
Nothing under `apps/`, `packages/` or `contracts/` changes.

## Paths shared with other missions

| Path | Shared with | 037's change | Order |
|---|---|---|---|
| `Cargo.toml` | 016 (desktop crate, deps), 034-apps-story-suites (`default-members`) | one member line; one workspace dependency | independent; at landing, add the crate to `default-members` if 034's rule is on main |
| `Cargo.lock` | 016 | new entries | regenerated by `cargo` at the landing merge, then `cargo fetch --locked` and the supply-chain check rerun |
| `crates/studio-core/tests/workspace.rs` | 016 (adds its member) | one expected member | textual merge at landing |
| `crates/studio-core/tests/spec_kit_wire.rs` | none known | phase 1 | — |
| `scripts/spec-kit-contract/no-parse.mjs`, `scripts/terminology.mjs` and their tests | none known | one list entry each | — |
| `README.md`, `docs/ci.md` | 016, 017, 031 (docs rows) | one layout row; performance rows | textual merge at landing |

**Not touched:**

- `crates/studio-core/src/**`, including `spec_kit.rs`;
- `contracts/**`, `packages/**` and `apps/**`;
- `.github/workflows/*`;
- `gates/**`, where no plant is added (R13);
- `.github/security-age-exceptions.json`.

## Phases (input to /speckit-tasks)

Every phase is red first (constitution VIII). The router picks each phase's implementer from its paths
(`route-implementer.mjs`). The phases are cut so that the all-Rust phases route to `rust-randy`, and the Node and
documentation phases to `implementer-ivan`. Every path a phase's tasks name is listed with it.

1. **Wire drift (#236, US5).**
   - The enum value-set and requiredness comparisons of R12 in `spec_kit_wire.rs`, with a seeded red case for each.
   - The mission's first code, so any later change meets the stricter test.
   - Covers FR-024 and SC-005.
   - Paths: `crates/studio-core/tests/spec_kit_wire.rs`.
2. **Guards (FR-023, D-1).**
   - The no-parse allow-list entry `crates/studio-spec-kit/tests/` and its test cases. These are the exact list; a
     `src/` file naming the raw trees still fails.
   - With D-1 = A, the C-009 directory entry `crates/studio-spec-kit/` and its test cases: the exact list, an unlisted
     sibling crate still fails, and the real tree is clean.
   - Covers FR-023 and the D-1 decision.
   - Paths: `scripts/spec-kit-contract/no-parse.mjs`, `scripts/spec-kit-contract/no-parse.test.mjs`,
     `scripts/terminology.mjs`, `scripts/terminology.test.mjs`.
3. **Crate and reads (US1).**
   - The crate with `Limits`, `Found`, `ReaderError`, `safe_open` in its basic form (relative path, canonical prefix
     check), feature location, parsing, stage rows, project fields, runs from files, and the schema validator.
   - The `snapshot`, `coherence` and `schema` tests.
   - The workspace member test.
   - The crate README.
   - Covers FR-001 to FR-012 (FR-011 as "no outline"), FR-021 and SC-001.
   - Paths: `Cargo.toml`, `Cargo.lock`, `crates/studio-spec-kit/Cargo.toml`, `crates/studio-spec-kit/README.md`,
     `crates/studio-spec-kit/src/*.rs` (not `debounce.rs` and `watch.rs`), `crates/studio-spec-kit/tests/snapshot.rs`,
     `crates/studio-spec-kit/tests/coherence.rs`, `crates/studio-spec-kit/tests/schema.rs`,
     `crates/studio-spec-kit/tests/common/mod.rs`, `crates/studio-core/tests/workspace.rs`.
4. **Damaged input, limits and trust boundary (US2, US4).**
   - The partial-result rules (R6).
   - The full `safe_open`: the loop detection and the Unix handle check (R3).
   - Every cap at its bound (R4).
   - Diagnostics.
   - The `damaged`, `limits`, `trust` and `boundary` tests.
   - Covers FR-017 to FR-020, the damaged, hostile and cap parts of FR-022, SC-002 and SC-004.
   - Paths: `crates/studio-spec-kit/src/*.rs`, `crates/studio-spec-kit/tests/damaged.rs`,
     `crates/studio-spec-kit/tests/limits.rs`, `crates/studio-spec-kit/tests/trust.rs`,
     `crates/studio-spec-kit/tests/boundary.rs`, `crates/studio-spec-kit/tests/common/mod.rs`,
     `crates/studio-spec-kit/README.md`.
5. **Watcher and change stream (US3).**
   - The `notify` dependency. The first task lists the new locked crates with their versions and dates, and checks
     them with `node scripts/supply-chain/check.mjs`. If one fails the age rule, the phase stops for the operator
     (FR-027).
   - The pure debouncer and mapping ([contracts/event-mapping.md](contracts/event-mapping.md)).
   - Subscriptions, queues, overflow, gap and ended.
   - The `stream`, `watch` and `latency` tests.
   - Covers FR-013 to FR-016, the watcher parts of FR-022, FR-027 and SC-003.
   - Paths: `Cargo.toml`, `Cargo.lock`, `crates/studio-spec-kit/Cargo.toml`, `crates/studio-spec-kit/src/debounce.rs`,
     `crates/studio-spec-kit/src/watch.rs`, `crates/studio-spec-kit/src/lib.rs`,
     `crates/studio-spec-kit/tests/stream.rs`, `crates/studio-spec-kit/tests/watch.rs`,
     `crates/studio-spec-kit/tests/latency.rs`, `crates/studio-spec-kit/tests/common/mod.rs`,
     `crates/studio-spec-kit/README.md`.
   - The supply-chain check is run as a command; its script is not edited.
6. **Docs and CI figures (SC-006).**
   - The root `README.md` layout row for `crates/studio-spec-kit` and its Known limits (Windows check-to-open window;
     no CLI; no outline, which is #37's).
   - `docs/ci.md` § Performance budgets: the base figures from main's CI at the phase-1 base, and the branch's growth
     per R13.
   - Growth over budget stops the phase for the operator.
   - Red evidence: a docs check is not behaviour, so the phase records `tdd-exempt.md` (kind `docs-only`) if
     `tdd-check.sh` requires it.
   - Covers SC-006.
   - Paths: `README.md`, `docs/ci.md`.

**Review lenses:** computed per phase by `node tooling/speckit/bin/review-plan.mjs phase N`. The Rust phases draw
`rust-host`, `security` and `ci-perf`. Phases 1 and 3 also draw `contract`. Phase 2 draws `contract`, `security` and
`docs-hygiene`. `lit` and `svelte` see no path of theirs and confirm that nothing changed there.

## Risks

- **Latency flakes on a loaded runner.** The test spaces its edits 120 ms apart and asserts p95, not max. It prints
  the distribution as evidence. A flaky p95 is reported to the operator. The target is not relaxed and the test is
  not ignored without the operator's decision.
- **Snapshot exceptions creep in.** The exception table starts empty. Each entry names its PROVENANCE.md hand edit,
  and the `contract` lens reviews every entry.
- **notify behaviour differs on macOS and Windows.** CI is Linux only. The debouncer, the mapping and the stream
  rules are platform-free and fully tested. Only the backend integration is Linux-proven, a limit the README and
  the PR state.
- **034-apps-story-suites lands `default-members` first.** The crate must then be added to it at the landing merge,
  or its tests leave the phase suite. The landing checklist names this.
- **The supply-chain age rule blocks a transitive crate.** The phase pins down with `cargo update --precise`. If no
  version passes, it stops for the operator (D-2 option B is the fallback).

## Complexity Tracking

No constitution violations. D-1 follows the exception process 018 R18 set for new paths. It is a recorded operator
decision, not a violation.
