# Implementation Plan: Spec Kit reader and file watcher (Rust)

**Branch**: `claude/037-spec-kit-reader` | **Date**: 2027-01-02 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification `specs/037-spec-kit-reader/spec.md`, approved by the operator on 2027-01-02
(`approvals.md`, row `spec`). It carries operator answer B (schema 0.1 unchanged, no outline; #37 derives headings).
Squad round 1 changed the approved spec by operator answer (a) to PLAN-CORRECTNESS-1-001: the feature directory is
always `specs/`, and `.specify/feature.json` is neither read nor watched, which replaces the earlier design call that
a `feature.json` move emits `changed` events. It also wrote operator answer (a) to PLAN-TESTABILITY-1-001 into
FR-025 (phase 1's `no-behaviour` exemption) and aligned FR-003 with R2's port mapping. The operator re-approves the
spec at the plan gate. Triage record:
`triage/037-spec-kit-reader.md`. Class: `cross-runtime-contract`. Areas: contract, rust-host, lit, svelte,
security, ci-perf and docs-hygiene.

## Summary

A new crate, `crates/studio-spec-kit`, is principle II's Spec Kit reader adapter. It reads a Spec Kit repository
from disk into the read model 0.1 documents through the existing `studio_core::spec_kit` structs. Its reads are
stateless, and each document passes a schema and single-read coherence check against the generated bundle before it
is returned. A `notify` watcher with reader-managed, non-recursive watches inside the root feeds a pure debounce and
mapping state machine that emits the contract's change events per subscription. All file access goes through one
safe-open function:

- it takes relative paths only;
- it canonicalizes them under the root;
- it opens regular files only, read-only and non-blocking;
- on Linux it verifies the opened handle itself; elsewhere the check-to-open window is a documented limit;
- it starts no process.

Caps bound every read, queue and watch. The existing wire test also gains enum and requiredness drift checks (#236),
first. Two hygiene lists open by one entry each for the crate: the no-parse allow-list, and the C-009 term list
(operator decision D-1, recorded). The rust plant that targets `TaskCount` moves to a struct the reader never builds.

The read model's schema, the generated TypeScript, the stub, the hosts and the screens do not change. Two contract
prose files gain one line each (R11).

## Technical Context

- **Language/Version:** Rust at the workspace pin (`rust-toolchain.toml`, 1.98.1), edition 2021. Node 22 ESM for the
  two guard scripts.
- **Primary Dependencies:**
  - existing: `studio-core` (path, `studio_core::spec_kit` only), `serde` and `serde_json` (workspace pins), `libc`
    (workspace pin, for the `O_NONBLOCK` constant in `safe.rs` only);
  - new: `notify` `=9.0.0` and its transitive crates (research R8, operator decision D-2), each at least 14 days old,
    checked by the supply-chain gate. There is no Markdown, YAML, regex, JSON-schema, async-runtime or `tempfile`
    crate.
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
  - CI growth over main at the phase-1 base, medians of at least three runs a side: the `rust` gate step ≤ +45 s,
    `proof (rust)` ≤ +60 s, and `contract` and `hygiene` ≤ +10 s each (research R13). An overrun stops the phase for
    the operator.
- **Constraints:**
  - constitution II (one reader, read-only, no execution);
  - III (no read-model change: the schema, structs and generated files stay as they are);
  - VI (`studio-` prefix);
  - VII (no absolute paths in diagnostics, logs or evidence; redaction before commit);
  - VIII (red tests in `tests/`).
- **Scale/Scope:**
  - 1 crate with about 10 source modules and 12 test targets;
  - 1 test file extended in `studio-core`, 1 in its workspace test;
  - 2 guard lists, 1 plant, 2 contract prose lines;
  - 6 phases.

No item is marked NEEDS CLARIFICATION. Open question Q-1 (§ Operator decisions) is needed before phase 3. The design
questions triage left open are answered in [research.md](research.md):

- crate and dependency direction: R1;
- the `specify` CLI: not used (spec FR-010);
- the watcher crate and its age: R8;
- latency on CI: R10 and R13;
- workflow runs from files: R14;
- landing order: § Paths shared with other missions.

## Constitution Check

| Principle | Status | How |
|---|---|---|
| I. Screens perform no I/O | N/A | No package or screen changes. #37 derives headings itself (operator answer B). |
| II. Explicit host and app boundaries | Pass | The crate is the one Spec Kit reader adapter. Every open goes through `safe_open` (R3): regular files only, read-only and non-blocking, no symlink out of the root, the opened handle verified on Linux. The watcher watches only directories inside the root, never through a symlink (R9). `boundary.rs` proves no process, write or FFI route (word-bounded API paths, `#![forbid(unsafe_code)]`, `studio_core` reached only through `studio_core::spec_kit`, seeded pass and fail samples), and the tree snapshots prove nothing is written. Runs are read from files only, and the `specify` CLI is not called (FR-010). No host, route or IPC code is added. **FR-001's exclusivity** ("no other crate, app or package reads or watches"): in this mission no other crate, app or package changes (§ Not touched, checked by `scope-check.sh` at every phase); after it, #35 holds the rule for the hosts, as the crate README states. |
| III. Rust and frontend contracts stay compatible | Pass | No schema, struct or generated-type change (answer B). The two contract prose lines (R11) change no schema, example or fixture, so no version change. The wire test gets stricter (#236, R12) before anything else lands, and the reader validates against the same bundle (R7). |
| IV. Accessibility, keyboard and visual regression | N/A | No UI. |
| V. Design-system conventions | N/A | No UI. |
| VI. Naming | Pass | `studio-spec-kit` / `studio_spec_kit` (R1). |
| VII. Public-repository hygiene | Pass | Diagnostics and test messages use root-relative paths (R10). Evidence is redacted before commit. The no-parse list gains only `crates/studio-spec-kit/tests/` (R11). The C-009 term list gains `crates/studio-spec-kit/` under the operator's recorded `c009-exception` decision (D-1, option a). |
| VIII. Test-first, evidence-based acceptance | Pass | Phases 2 to 5 are red first with `red.sh`; phases 3, 4 and 5 commit a scaffold with `scaffold.sh` before the red commit, so their red is by assertion. Phase 1 changes only a test file, so `tdd-check.sh` check 2 cannot fail there; it records `tdd-exempt.md` kind `no-behaviour` (operator answer (a) to PLAN-TESTABILITY-1-001, written into spec FR-025 as its one exception), and its seeded cases are still shown failing against an accept-all stub (R12). Phase 6 is documentation only and records `tdd-exempt.md` kind `docs-only` if `tdd-check.sh` requires it. All Rust tests are integration tests under `tests/` (R10). The latency test runs in the normal `cargo test`. No check is reported as passing without running. |
| IX. Independent review | Pass | Phase reviews with the computed lenses (§ Phases), plus Architect Andy's receipts (the class has Andy). |
| X. Signed-off, conventional commits | Pass | Flow rule. |

**Architectural?** The class is `cross-runtime-contract` (triage 037). The crate adds a new adapter at the host/core
edge that principle II reserved for it. It moves no existing responsibility across the screen, shell, host or core
boundary, and the core gains no dependency. Architect Andy reviews the dependency edge (R1) and the API (R2) at
every receipt.

**Re-check after squad round 1:** unchanged in status. The design still adds no read-model field, no screen I/O and
no host code. The changes are the fixed feature directory (FR-004), the stronger handle check and boundary scan, the
reader-managed watch set, the phase 1 exemption, the scaffolds, the plant retarget and the two prose lines.

## Operator decisions

- **D-1 (decided): the C-009 exception for the reader crate.** Option a, recorded in `approvals.md` as
  `c009-exception` (2027-01-02): the directory entry `crates/studio-spec-kit/` in `SPEC_KIT_UPSTREAM_TERM_PATHS`,
  with the scope, rationale and sunset of 018 R18, pinned by `terminology.test.mjs`. For the record, the options
  were:
  - Option A: the directory entry. 018 R18 § Decision admits a directory entry that holds Spec Kit code only, and
    R18 § Review requires the per-path decision that was recorded.
  - Option B: no exception. Not viable: `terminology.mjs`'s rule is `/\bfeature\b/i`, which matches `fn feature(`,
    `reader.feature(id)` and `ResourceRef::Feature`. The API method for `getFeature`, the `NotFound` feature resource
    and the stream's resource type would all have to be renamed or built without naming the variant, which is the
    identifier-only avoidance 018 R18 rejected (alternative C).
  - Option C: exact file entries, one per source and test file. The list grows with every new file.
- **D-2 (decided): new crates vs a stdlib poller (R8).** Option a, recorded in `approvals.md` as `watcher-backend`
  (2027-01-02): `notify` `=9.0.0`.
- **Squad round 1 forks (decided, `reviews/plan/round-1/refute.md`):**
  - PLAN-CORRECTNESS-1-001 (a): the feature directory is always `specs/`; `feature.json` is neither read nor watched
    (spec FR-004, R5). PLAN-CORRECTNESS-1-006 is moot under it.
  - PLAN-CONTRACT-1-003 (a): every non-stock file at depth 1 or 2 is kind `unknown`; the reader never emits `other`
    (R6).
  - PLAN-RUST-HOST-1-001 (a): the handle check uses std only, `/proc/self/fd` on Linux; macOS and other Unix are a
    documented limit beside Windows (R3).
  - PLAN-CI-PERF-1-001 (a): the rust plant is retargeted in **phase 2** (R13). Option (a) in `refute.md` named
    phase 3; the move to phase 2, strictly before the reader's first `TaskCount` literal, is the operator's
    instruction, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck on 2027-01-02. Phase 3 re-runs the
    `gate-proof.mjs leg --gate rust` evidence.
  - PLAN-TESTABILITY-1-001 (a): phase 1 records `tdd-exempt.md` kind `no-behaviour` (R12).
- **Q-1 (open, needed before phase 3): a workflow run whose `state.json` gives no `workflow_id`.** The spec's edge
  case lists a run with an unreadable `state.json` "with state `unknown` where its id is known", but the schema
  requires `workflow` as a `Name` with no unknown form, and the file gives none (R14). Options:
  - (a) skip such a run with `unreadable-run`, and amend the spec edge case to say a run is listed only when its
    `state.json` gives a `workflow_id`;
  - (b) list it with `workflow` set to its run id, documented as a placeholder in the crate README;
  - (c) raise it as a read-model change under FR-026 (an unknown form for `workflow`), with a fixture.
- **Q-2 (open, at the plan gate): security and ci-perf lens coverage.** The computed lenses (§ Phases) give no phase
  the `security` lens, although phases 4 and 5 are the trust boundary, and only phase 2 the `ci-perf` lens, although
  phases 3 and 5 carry the CI cost. The operator decides whether that is acceptable or the reviews of phases 4 and 5
  add `security` and phases 3 and 5 add `ci-perf` by hand.

## Project Structure

### Documentation (this feature)

```text
specs/037-spec-kit-reader/
├── spec.md, checklists/, reviews/spec/     # approved; FR-003, FR-004, FR-025 changed in squad round 1, re-approved at the plan gate
├── plan.md                                 # this file
├── research.md                             # R1–R14
├── data-model.md                           # the reader's own types and watcher state
├── contracts/
│   ├── reader-api.md                       # the Rust API (normative behaviour), with the test surface
│   └── event-mapping.md                    # file change → ResourceRef table (normative)
├── quickstart.md
└── tasks.md                                # /speckit-tasks
```

### Source code (repository root)

```text
Cargo.toml                                   # + member crates/studio-spec-kit (phase 3); + notify in [workspace.dependencies] (phase 5)
Cargo.lock                                   # + studio-spec-kit (phase 3); + its libc edge (phase 4); + notify's crates (phase 5)
crates/studio-spec-kit/
├── Cargo.toml                               # publish = false via workspace; deps studio-core, serde, serde_json, libc, notify
├── README.md                                # what it reads, the limits (R3, R9), FR-001's exclusivity after #35
├── src/
│   ├── lib.rs                               # #![forbid(unsafe_code)]; Reader, Limits, Found, errors, re-exports
│   ├── safe.rs                              # safe_open, walk (R3)
│   ├── locate.rs                            # specs/, feature ids (R5)
│   ├── parse.rs                             # text, headings, tasks, checklists, front matter, kinds (R6)
│   ├── stage.rs                             # the stage-derivation rows (R6)
│   ├── project.rs, runs.rs                  # project fields; workflow runs from files (FR-009, R14)
│   ├── schema.rs                            # validator over the embedded bundle, single-read coherence (R7)
│   ├── diag.rs                              # Diagnostic, categories
│   ├── testing.rs                           # doc-hidden test surface (contracts/reader-api.md § Test surface)
│   ├── debounce.rs                          # pure debouncer + mapping table (R9)
│   └── watch.rs                             # notify thread, watch set, subscriptions, queues (R9)
└── tests/
    ├── snapshot.rs, coherence.rs, derivation.rs, schema.rs, api.rs    # phase 3 (api.rs extended in phase 5)
    ├── damaged.rs, limits.rs, trust.rs, boundary.rs                    # phase 4
    ├── stream.rs, watch.rs, latency.rs                                 # phase 5
    └── common/mod.rs                                                   # temp trees, tree snapshots, fixture loading
crates/studio-core/tests/spec_kit_wire.rs    # + enum and requiredness drift (phase 1)
crates/studio-core/tests/workspace.rs        # + the new member (phase 3)
scripts/spec-kit-contract/no-parse.mjs       # + crates/studio-spec-kit/tests/ (phase 2)
scripts/spec-kit-contract/no-parse.test.mjs  # + its cases (phase 2)
scripts/terminology.mjs                      # + crates/studio-spec-kit/ (D-1 option a, phase 2)
scripts/terminology.test.mjs                 # + its cases (phase 2)
gates/plants/rust/plant.json                 # plantOnlyField overlay: TaskCount → EvidenceWorkflowRun (phase 2)
contracts/spec-kit/README.md                 # one prose line: the reader's tests read the raw trees (phase 2)
contracts/spec-kit/fixtures/PROVENANCE.md    # the same line (phase 2)
docs/ci.md                                   # budgets and base figures (phase 2); growth (phase 6)
README.md                                    # layout row for crates/studio-spec-kit, linking its README (phase 6)
```

**Structure decision.** One new crate beside `studio-core` and `studio-stub`. The core crate only gains tests.
Nothing under `apps/` or `packages/` changes; under `contracts/` only the two prose lines change.

## Paths shared with other missions

| Path | Shared with | 037's change | Order |
|---|---|---|---|
| `Cargo.toml` | 016 (desktop crate, deps), 034-apps-story-suites (`default-members`) | one member line; one workspace dependency | independent; at landing, add the crate to `default-members` if 034's rule is on main |
| `Cargo.lock` | 016 | new entries | regenerated by `cargo` at the landing merge, then `cargo fetch --locked` and the supply-chain check rerun |
| `crates/studio-core/tests/workspace.rs` | 016 (adds its member) | one expected member | textual merge at landing |
| `crates/studio-core/tests/spec_kit_wire.rs` | none known | phase 1 | — |
| `scripts/spec-kit-contract/no-parse.mjs`, `scripts/terminology.mjs` and their tests | none known | one list entry each | — |
| `gates/plants/rust/plant.json` | any mission that edits the rust plants | the `plantOnlyField` overlay's target | at landing, rerun `node scripts/gate-proof.mjs leg --gate rust --jobs 1` if main changed the file |
| `contracts/spec-kit/README.md`, `contracts/spec-kit/fixtures/PROVENANCE.md` | #40 (corpus) | one prose line each | textual merge at landing |
| `README.md`, `docs/ci.md` | 016, 017, 031 (docs rows) | one layout row; budget and performance rows | textual merge at landing |

**Not touched:**

- `crates/studio-core/src/**`, including `spec_kit.rs`;
- `contracts/**` except the two prose lines above (no schema, example, fixture or generated file);
- `packages/**` and `apps/**`;
- `.github/workflows/*`;
- `gates/**` except `gates/plants/rust/plant.json`; no plant is added (R13);
- `.github/security-age-exceptions.json`.

## Phases (input to /speckit-tasks)

Phases are in implementation order. Every phase is red first (constitution VIII), except as stated for phases 1
and 6. The router picks each phase's implementer from its paths (`route-implementer.mjs`): the all-Rust phases (1,
3, 4, 5) route to `rust-randy`, and phases 2 and 6, whose paths match no specialist, to `implementer-ivan`. Every
path a phase's tasks name is listed with it.

1. **Wire drift (#236, US5).** Prerequisites: none.
   - The enum value-set and requiredness comparisons of R12 in `spec_kit_wire.rs`, with four seeded schema copies:
     both directions of the enum drift and both directions of the requiredness drift.
   - The mission's first code, so any later change meets the stricter test.
   - Red evidence: `reviews/phase-1/tdd-exempt.md`, kind `no-behaviour` (the phase changes only a test file; check 2
     cannot fail). The seeded cases are committed first against an accept-all comparator stub, and that commit's
     failing log is phase evidence; it is not recorded with `red.sh` (R12).
   - Covers FR-024 and SC-005.
   - Paths: `crates/studio-core/tests/spec_kit_wire.rs`.
2. **Guards, the rust plant, contract prose and the CI base (FR-023, D-1, SC-006).** Prerequisites: phase 1.
   - The no-parse allow-list entry `crates/studio-spec-kit/tests/` and its test cases: the exact list; a `src/` file
     naming the raw trees still fails; the real tree passes.
   - The C-009 directory entry `crates/studio-spec-kit/` (D-1 option a) and its test cases: the exact list, an
     unlisted sibling crate still fails, and the real tree is clean.
   - The `plantOnlyField` overlay in `gates/plants/rust/plant.json` retargeted from `TaskCount` to
     `EvidenceWorkflowRun`, same expected text; evidence `node scripts/gate-proof.mjs leg --gate rust --jobs 1`
     proven (R13).
   - One prose line each in `contracts/spec-kit/README.md` and `contracts/spec-kit/fixtures/PROVENANCE.md`: only
     `crates/studio-spec-kit/tests/` reads the raw trees, as the snapshot oracle (R11).
   - `docs/ci.md` § Performance budgets: research R13's four budgets and the base figures, each the median of at
     least three main runs at the phase-1 base, with run and job ids.
   - Red: the `no-parse.test.mjs` and `terminology.test.mjs` cases, with `red.sh`.
   - Covers FR-023, D-1 and the base half of SC-006.
   - Paths: `scripts/spec-kit-contract/no-parse.mjs`, `scripts/spec-kit-contract/no-parse.test.mjs`,
     `scripts/terminology.mjs`, `scripts/terminology.test.mjs`, `gates/plants/rust/plant.json`,
     `contracts/spec-kit/README.md`, `contracts/spec-kit/fixtures/PROVENANCE.md`, `docs/ci.md`.
3. **Crate and reads (US1).** Prerequisites: phase 2, and the operator's answer to Q-1.
   - First task: read the pinned Spec Kit 1.4.8 source and record the exact run and step status set, with file and
     line, in the phase evidence (R14).
   - Scaffold commit (`scaffold.sh 3`), before the red commit: the workspace member line, `Cargo.lock`, the crate
     manifest, and `src/lib.rs` and `src/testing.rs` with signatures only (bodies `todo!()` or empty) for `Reader`,
     `Reader::open`, `Reader::open_with`, the seven reads, `Limits` with `validate`, `OpenError`, `ReaderError`,
     `Found`, `Diagnostic`, `schema::validate`, and `testing::Hooks` with `before_validate` and `on_open`.
   - The crate: `Limits`, `Found`, the errors, `safe_open` in its basic form (relative path, canonical prefix
     check, regular file, read-only), feature location (`specs/` only), parsing with the kind rule, stage rows,
     project fields, runs from files (R14), and the schema validator with single-read coherence.
   - The `snapshot`, `coherence` (rules 1 to 6), `derivation`, `schema` (including `Malformed` on each read) and
     `api` (`Reader: Send + Sync`) tests, and the workspace member test.
   - The crate README, with FR-001's exclusivity after #35.
   - At the end, `node scripts/gate-proof.mjs leg --gate rust --jobs 1` again (R13).
   - Covers FR-001 to FR-012 (FR-011 as "no outline"), FR-021 and SC-001.
   - Paths: `Cargo.toml`, `Cargo.lock`, `crates/studio-spec-kit/Cargo.toml`, `crates/studio-spec-kit/README.md`,
     `crates/studio-spec-kit/src/lib.rs`, `crates/studio-spec-kit/src/safe.rs`, `crates/studio-spec-kit/src/locate.rs`,
     `crates/studio-spec-kit/src/parse.rs`, `crates/studio-spec-kit/src/stage.rs`,
     `crates/studio-spec-kit/src/project.rs`, `crates/studio-spec-kit/src/runs.rs`,
     `crates/studio-spec-kit/src/schema.rs`, `crates/studio-spec-kit/src/diag.rs`,
     `crates/studio-spec-kit/src/testing.rs`, `crates/studio-spec-kit/tests/snapshot.rs`,
     `crates/studio-spec-kit/tests/coherence.rs`, `crates/studio-spec-kit/tests/derivation.rs`,
     `crates/studio-spec-kit/tests/schema.rs`, `crates/studio-spec-kit/tests/api.rs`,
     `crates/studio-spec-kit/tests/common/mod.rs`, `crates/studio-core/tests/workspace.rs`.
4. **Damaged input, limits and trust boundary (US2, US4).** Prerequisites: phase 3.
   - Scaffold commit (`scaffold.sh 4`): `testing::Hooks` gains `after_check` and `after_metadata`; the diagnostic
     categories `not-a-regular-file`, `handle-unverified`, `changed-during-read`; the crate's `libc` dependency.
   - The partial-result rules (R6), including the UTF-8 rule on both sides of the cap, and the run cases (R14).
   - The full `safe_open` (R3): loop detection, the non-blocking open, the regular-file check on the handle, the
     Linux `/proc/self/fd` check, the path-based check and its README limit elsewhere.
   - Every cap and every `Limits` field at its bound, and the sparse-file case (R4).
   - `document_content` bound to the listed documents (contracts/reader-api.md).
   - Diagnostics.
   - The `damaged`, `limits`, `trust` and `boundary` tests, each case with the before/after tree snapshot.
   - Covers FR-017 to FR-020, the damaged, hostile and cap parts of FR-022, SC-002 and SC-004.
   - Paths: `Cargo.lock`, `crates/studio-spec-kit/Cargo.toml`, `crates/studio-spec-kit/src/lib.rs`,
     `crates/studio-spec-kit/src/safe.rs`, `crates/studio-spec-kit/src/locate.rs`,
     `crates/studio-spec-kit/src/parse.rs`, `crates/studio-spec-kit/src/project.rs`,
     `crates/studio-spec-kit/src/runs.rs`, `crates/studio-spec-kit/src/schema.rs`,
     `crates/studio-spec-kit/src/diag.rs`, `crates/studio-spec-kit/src/testing.rs`,
     `crates/studio-spec-kit/tests/damaged.rs`, `crates/studio-spec-kit/tests/limits.rs`,
     `crates/studio-spec-kit/tests/trust.rs`, `crates/studio-spec-kit/tests/boundary.rs`,
     `crates/studio-spec-kit/tests/common/mod.rs`, `crates/studio-spec-kit/README.md`.
5. **Watcher and change stream (US3).** Prerequisites: phase 4.
   - The `notify` dependency. The first task lists the new locked crates with their versions and dates, and checks
     them with `node scripts/supply-chain/check.mjs`. If one fails the age rule, the phase stops for the operator
     (FR-027). The supply-chain check is run as a command; its script is not edited.
   - Scaffold commit (`scaffold.sh 5`), after the dependency commit: `Reader::subscribe` and
     `Reader::subscribe_with`, `Subscription`, `StreamItem`, `EndReason`, `testing::EventSource`, `SourceEvent`,
     `Debouncer`, `Probe`, `Settled`, with signatures only.
   - The watch set of R9 (explicit `Config`, non-recursive watches, ancestors, caps, failed adds), the pure debouncer
     and mapping ([contracts/event-mapping.md](contracts/event-mapping.md)), and subscriptions with seq at delivery,
     overflow, gap and the three end reasons.
   - The `stream`, `watch` and `latency` tests, and `api.rs` extended (`Subscription: Send`, two threads on an
     `Arc<Reader>` with a subscription open).
   - Covers FR-013 to FR-016, the watcher parts of FR-022, FR-027 and SC-003.
   - Paths: `Cargo.toml`, `Cargo.lock`, `crates/studio-spec-kit/Cargo.toml`, `crates/studio-spec-kit/src/lib.rs`,
     `crates/studio-spec-kit/src/testing.rs`, `crates/studio-spec-kit/src/debounce.rs`,
     `crates/studio-spec-kit/src/watch.rs`, `crates/studio-spec-kit/tests/stream.rs`,
     `crates/studio-spec-kit/tests/watch.rs`, `crates/studio-spec-kit/tests/latency.rs`,
     `crates/studio-spec-kit/tests/api.rs`, `crates/studio-spec-kit/tests/common/mod.rs`,
     `crates/studio-spec-kit/README.md`.
6. **Docs and CI figures (SC-006).** Prerequisites: phase 5.
   - The root `README.md` layout row for `crates/studio-spec-kit`, linking the crate README, which holds the limits
     (the check-to-open window on macOS, other Unix and Windows; in-root symlinked folders not watched; no CLI; no
     outline, which is #37's; the backend proven on Linux only). The root README has no "Known limits" section, and
     its "Known limitations" section is about lint gates, so the limits stay in the crate README.
   - `docs/ci.md` § Performance budgets: the branch figures, each the median of at least three runs at the final
     head with run and job ids, and the growth of each median over the phase 2 base (R13).
   - Growth over budget stops the phase for the operator.
   - Red evidence: documentation only, so the phase records `tdd-exempt.md` (kind `docs-only`) if `tdd-check.sh`
     requires it.
   - Covers SC-006.
   - Paths: `README.md`, `docs/ci.md`.

**Review lenses**, computed with `phaseLenses` of `tooling/speckit/bin/review-plan.mjs` from the class, the areas
and the paths above (at review time `node tooling/speckit/bin/review-plan.mjs phase N` recomputes them from
`tasks.md` and the diff):

| Phase | Lenses |
|---|---|
| 1 | `contract`, `rust-host` |
| 2 | `contract`, `ci-perf`, `docs-hygiene` |
| 3 | `contract`, `rust-host`, `docs-hygiene` |
| 4 | `contract`, `rust-host`, `docs-hygiene` |
| 5 | `contract`, `rust-host`, `docs-hygiene` |
| 6 | `contract`, `docs-hygiene` |

No phase draws `security`, and only phase 2 draws `ci-perf`, under the current `area_paths`; that gap is open
question Q-2. `lit` and `svelte` see no path of theirs.

## Risks

- **Latency flakes on a loaded runner.** The test spaces its edits 120 ms apart and asserts p95, not max. It prints
  the count, p50, p95 and max, in its failure message too. It runs in two required jobs per CI run (the `rust` gate
  step and the clean-tree run of `proof (rust)`), so a flake can fail either. **Rerun rule:** one rerun of the failed
  job; both distributions are recorded as phase evidence; a second failure goes to the operator. The target is not
  relaxed and the test is not ignored without the operator's decision.
- **Snapshot exceptions creep in.** The exception table starts empty. Each entry names its PROVENANCE.md hand edit,
  and the `contract` lens reviews every entry.
- **notify behaviour differs on macOS and Windows.** CI is Linux only. The debouncer, the mapping and the stream
  rules are platform-free and fully tested. Only the backend integration is Linux-proven, a limit the crate README
  and the PR state.
- **The inotify watch limit.** A large tree can exhaust the OS watch limit before `max_watches`; the failed add gives
  `watch-failed` and a `reset` `gap` (R9), never a silent miss.
- **034-apps-story-suites lands `default-members` first.** The crate must then be added to it at the landing merge,
  or its tests leave the phase suite. The landing checklist names this.
- **The supply-chain age rule blocks a transitive crate.** The phase pins down with `cargo update --precise`. If no
  version passes, it stops for the operator.
- **The rust plant.** If a later change makes the reader or any workspace code build `EvidenceWorkflowRun` by
  literal, `boundary.rs` fails first; the plant must then move again.

## Complexity Tracking

No constitution violations. D-1 follows the exception process 018 R18 set for new paths. It is a recorded operator
decision, not a violation.
