# Implementation Plan: studio-core follow-ups (Studio #31)

**Branch**: `claude/w1-design-rust-006-core` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/006-studio-core-follow-ups/spec.md` (spec gate approved by the operator,
2026-12-21, with SPEC-3-01 carried into this plan as a binding constraint).

## Summary

Fifteen follow-ups of Studio #31 in `crates/studio-core` (after the rename, `specs/005-rust-crate-rename`), in four
phases: the host-facing API first (route classification, terminal status after a supervisor panic), then the
remaining API (pin unreadable, stream generation, loopback refusing port 0), then robustness (retry drain, parse
bound, ownership scan off the worker, transient spawn retry), then test and packaging hygiene. Design decisions are in
[research.md](./research.md), the public API changes in [contracts/rust-api.md](./contracts/rust-api.md), the types
in [data-model.md](./data-model.md), the validation runs in [quickstart.md](./quickstart.md).

**Studio #31 items and scope**: tasks.md § Traceability maps each of the fifteen Studio #31 items to its requirement
and tasks (SC-001). `Core::timings()`, which Studio #31 names only as "possibly" beside the stream-generation item, is
**out of scope**: FR-004 requires the stream's generation and endpoint only, and no requirement or task adds it.

**Binding constraint (operator spec gate, SPEC-3-01)**: the pass-through's refusal precedes classification. Any target
`forward()` refuses, for any reason including an `http::Uri` parse failure, classifies as no match (research R1).

## Technical Context

**Language/Version**: Rust 1.98.1 (`rust-toolchain.toml`), edition 2021

**Primary Dependencies**: tokio 1.54.1, hyper 1.13.0, http (via hyper), serde_json, yaml_serde, sha2, libc (all
existing exact pins); libyaml-rs 0.3.0 becomes a **direct** dependency of studio-core in phase 3 (R2-01 refined, §
Operator decisions R2-01 and R2-02): it is the version yaml_serde 0.10.7 already locks, so `Cargo.lock` gains no
package and the supply-chain gate needs no exception

**Storage**: N/A (scratch and port-claim directories in the system temp directory, tests only)

**Testing**: `cargo test --workspace` (unit, integration in `crates/studio-core/tests/`), `cargo clippy -D warnings`,
`cargo fmt --check`; repeat loops for SC-002, SC-006, SC-008

**Target Platform**: Linux (CI, `ubuntu-24.04`). Non-Linux targets (macOS, Windows) are **not verified by this
mission**: no CI job builds them, and the unix-only code this mission adds (the errno values of FR-009, the claim
directory's mode and owner checks and `geteuid` in FR-012) is not checked there. That check is left to the CI work
that adds those targets (operator decision, PLAN-CI-PERF-1-005 (b)). The ownership scan is Linux-only; off Linux the
default ownership probe answers "cannot tell" (`None`).

**Project Type**: library crate used by two host applications (#20 desktop, #21 dashboard)

**Performance Goals**: SC-002 terminal state ≤ 1 s; SC-003 pathological document fails within budget + 100 ms;
SC-004 timer lateness ≤ 50 ms during the scan

**Constraints**: no change to the contract (`contracts/`), to the `ConnectionState` strings (constitution III), or to
`forward()`'s observable behaviour; `publish = false`

**Scale/Scope**: about 15 source files in one crate; 12 `loopback` calls on the phase 2 base (10 in seven of the
core's integration test files, `routes_classify.rs` from phase 1 included; 1 unit test in `endpoint.rs`; 1 production
caller: `TryFrom<SocketAddr>` in `endpoint.rs`) and 2 doc-comment mentions (`endpoint.rs`, `status.rs`), none in
`crates/studio-stub` or `apps/` (R9); about 30 new tests

**Semver**: **major** — FR-011 changes `ServiceEndpoint::loopback`'s signature (operator answer to SPEC-1-04). All
other documented items are additive (minor). This supersedes the approved triage record's `semver: minor` (SPEC-2-05);
the PR states it. The `#[doc(hidden)]` test seams (`SupervisorHooks`, `supervisor::spawn_supervisor_with_hooks`,
`routes::all_operations`) are not part of the documented API and are exempt from semver. `SupervisorConfig` gains no
field (operator decision D2), so no struct literal breaks (contracts/rust-api.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Screens perform no I/O | n/a | No screen changes. |
| II. Host and app boundaries | pass | Everything stays inside `crates/studio-core`; no responsibility moves between core and hosts (the classifier exposes the core's table, the hosts still own their proxies). Not architectural. |
| III. Contracts stay compatible | pass | No `contracts/` change; the panic state maps to the existing `"degraded: service-missing"` hint string, so `port.ts` is untouched (R2). The contract change log is not edited (FR-003). |
| VI. Naming | pass | Post-rename names only; this mission lands after `specs/005-rust-crate-rename`. |
| VII. Public-repository hygiene | pass | Evidence redacted with `redact-sandbox-paths.sh`; no absolute paths in tests' expected output. |
| VIII. Test-first | pass | Every behaviour item (FR-001 to FR-012) has a red test in `tests/` committed alone before its fix; new or changed public API makes the red test fail to compile, which counts (FR-017). FR-013 to FR-016 carry the evidence FR-017 names. Repeat and timing evidence is taken under load, alongside the full gate, not on an idle machine (quickstart, R11); non-Linux targets are stated as not verified rather than claimed (Technical Context). Edits to existing tests are mechanical only (edited, not weakened) and must build on the phase base, because the scaffold check passes an existing test binary and so a base build error in it is never counted as red; an error in `tests/common/` counts against every binary that includes it, and an error without a code is refused (tasks.md rule "Existing tests", phase 2 OP-01, D1 to D3): the existing `loopback` callers build their endpoint through the public, fallible `ServiceEndpoint::try_from(SocketAddr)` and `endpoint_port_zero.rs` asserts through `.err()` (FR-011, T018, D1); phase 3 edits no existing test, because the hooks travel through the hidden `spawn_supervisor_with_hooks` and `SupervisorConfig` gains no field (D2); phase 4 changes `tests/common/claims.rs` and `tests/common/mod.rs` in place, using only items the base has, and includes no file the base lacks (D3). No `tdd-exempt.md` is planned: every new test, including the classifier's table checks (through the hidden `routes::all_operations`), lives in `tests/`. If a phase does need one it records kind `rust-inline` and the reason. **Conditions of this pass (analysis C1 and I11, operator decisions)**: the story tooling's check of the final tests on the phase base reports a build failure as unusable (exit 2) unless mission 014's `compileRed` accepts it, so `tdd-check.sh N` reports `pass` only (1) with mission 014 on `main` and merged in before phase 1 and one scaffold commit in every phase (§ Phases, § Risks); (2) in phase 2, after the phase 2 OP-01 fix commit with D1 (the base run then has E0599 only, in the three new binaries; the phase 2 round 1 `fail` predates it); (3) in phase 3, with D2 (E0432 only, in the four new binaries); (4) in phase 4, with D3 (no base build error at all). The tasks meet each condition and their evidence tasks (T026, T042, T053) check it; until a phase's check reports `pass`, VIII rests on these conditions. Red-first itself is kept in every phase: each has a red commit that `red.sh` records. |
| IX. Independent review | pass | Each phase is reviewed by `reviewer-renata`; tasks are profile-neutral (implementer chosen by `route-implementer.mjs`, #52). |
| X. Signed-off commits | pass | All commits `-s`, conventional subjects. |

Re-check after Phase 1 design: unchanged, all pass. Re-checked after squad round 1 fixes: still all pass (VIII row
updated). Re-checked after the analysis fixes: all pass, VIII with the mission 014 caveat in its row. Re-checked
after operator decisions D1 to D3 (2026-12-29, § Operator decisions D1 to D3): all pass, VIII with the conditions in
its row (analysis I11). Re-checked after operator decisions R2-01 and R2-02 (2026-12-29, § Operator decisions R2-01
and R2-02): all pass, unchanged (the phase 3 fix round commits its red test in `tests/` before the change, VIII; no
`contracts/` change, III). Re-checked after R2-01 was revised from (a) to (b) (2026-12-29/30, analysis I16): all pass,
unchanged (same red-first order, every red document under 1 kB and safe on the red commit, VIII; no `contracts/`
change, III; the decision carries the operator and the relaying session, IX). Re-checked after R2-01 (b) was refined
to a count of libyaml events (2026-12-30, after the 2378ae16 analysis): all pass, unchanged (the red test stays in
`tests/` and is committed before the change, every red document is under 1 kB and fails fast on the red commit,
VIII; no `contracts/` change, III; the refinement carries the operator and the relaying session, IX; the new direct
dependency is already locked and older than 14 days, so no security age exception is added). Re-checked after the
weighted budget, the replay-time binding and the `unsafe` lint (2026-12-30, analysis U15, I23, L16 of the 7d0b7ead
analysis): all pass, unchanged (the new red cases are in `tests/`, under 1 kB and fail on an assertion on the red
commit, VIII; no `contracts/` change, III; U15 (a) carries the operator and the relaying session, IX). Re-checked
after refusing every `%TAG` directive and the `unsafe_op_in_unsafe_fn` deny (2026-12-30, analysis U16 (refuse every
`%TAG`), L17, A3, I25 of the 97b9f6a7 analysis): all pass, unchanged (the changed `%TAG` cases stay in `tests/`,
under 1 kB, and fail on an assertion on the red commit, VIII; no `contracts/` change, III; U16 (refuse every `%TAG`)
carries the operator and the relaying session, IX). Re-checked after the one line splitter of the pre-pass (2026-12-30,
analysis U17, C7, A4, I26 of the 19f3597d analysis): all pass, unchanged (the new line-break cases are in `tests/`,
under 1 kB, and parse `Ok` or fail inside `yaml_serde` within milliseconds on the red commit, after each function's
first failing assertion, VIII; no `contracts/` change, III; no new operator decision, the spec already refuses the
directive, IX). Re-checked after moving nesting and `%TAG` onto the libyaml events pass (2026-12-30, analysis U18 of the
556b4ec5 analysis, operator decision U18 (b)): all pass, unchanged (the new and adjusted cases stay in `tests/`, each
new document is under 600 bytes and parses `Ok` or fails inside `yaml_serde` within milliseconds on the red commit,
VIII; no `contracts/` change, III; U18 (b) carries the operator and the relaying session, IX). Re-checked after the
token scan that refuses `%TAG` first (2026-12-30, analysis U19 of the 651c6bc4 analysis, operator decision U19 (a)):
all pass, unchanged (the new case is in `tests/` and committed before the change; it is about 120 kB, above the
1 kB rule of the other red documents, and on the red commit it parses `Ok` in about 1.4 s unoptimised and fails on
its detail assertion, VIII; its wall-time bound is checked only after the detail and has a margin of several hundred
times over the fixed code, R11; no `contracts/` change, III; U19 (a) carries the operator and the relaying session,
IX).

## Project Structure

### Documentation (this feature)

```text
specs/006-studio-core-follow-ups/
├── spec.md
├── plan.md              # this file
├── research.md          # decisions R1–R11
├── data-model.md        # new and changed types
├── quickstart.md        # validation runs
├── contracts/
│   └── rust-api.md      # public Rust API delta
├── checklists/requirements.md
├── reviews/spec/        # spec checks 1–3
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
Cargo.toml                        # [workspace.dependencies] gains libyaml-rs = "=0.3.0" (phase 3, R2-01 refined)
Cargo.lock                        # studio-core's dependency list gains "libyaml-rs"; no new package (phase 3)
README.md                         # root; core section (`### Kitty core` before the 005 rename): RouteMatch in the
                                  # wildcard list, hint row for a supervisor panic, classify entry (phase 1); broken-pin
                                  # paragraph, stream-generation entry (phase 2); entries link to the crate README
crates/studio-core/
├── Cargo.toml                    # libyaml-rs = { workspace = true } (phase 3); [[bin]] studio-fake-service →
│                                 # [[example]] (phase 4)
├── README.md                     # new (phase 1), sections listed below
├── src/
│   ├── lib.rs                    # re-exports: classify, RouteMatch; crate docs (FR-003)
│   ├── routes.rs                 # classify (FR-001); #[doc(hidden)] all_operations (table checks from tests/)
│   ├── forward.rs                # pass_through_accepts extracted, behaviour unchanged (FR-001)
│   ├── contract.rs               # Digest::is_unavailable, Actual::PinUnreadable, BOM strip, token scan on libyaml
│   │                             # (any %TAG; U19 (a)), events pass on libyaml (depth, %TAG backstop, expansion
│   │                             # budget; U18 (b)), parse deadline → Transport(Timeout) (FR-002/003/007)
│   ├── facade.rs                 # unreadable_pin uses PinUnreadable (FR-003); its SupervisorConfig literal unchanged (D2)
│   ├── sse.rs                    # ChangeStream endpoint/generation (FR-004)
│   ├── status.rs                 # DegradedReason::SupervisorPanicked, hint (FR-005)
│   ├── endpoint.rs               # loopback -> Result (FR-011); TryFrom<SocketAddr> via a private constructor
│   └── supervisor/
│       ├── mod.rs                # watcher + LastStatus (FR-005), drain (FR-006), pin mapping (FR-010), sync exit
│       │                         # guard then async owner check (FR-008), spawn retry (FR-009), SupervisorHooks and
│       │                         # the hidden spawn_supervisor_with_hooks (D2)
│       └── spawner.rs            # unchanged; every real spawn still goes through the spawner thread
├── examples/
│   ├── studio-fake-service/main.rs   # moved from src/bin (FR-013); no per-launch logs (FR-015)
│   └── support/claims.rs             # phase 4 scaffold: the example's own copy of the claim code of
│                                     # tests/common/claims.rs plus the check_claim_dir and create_fresh signatures;
│                                     # kept byte-identical to it (D3, FR-014); per-user dir (FR-012)
└── tests/
    ├── common/mod.rs             # create_fresh scratch dirs (FR-012); fake-service locator with staleness check
    ├── common/claims.rs          # claim code the tests use, stays here (D3); gains check_claim_dir, create_fresh
    ├── supervision.rs            # existing; its two SupervisorConfig literals stay unchanged (D2)
    ├── routes_classify.rs        # FR-001
    ├── panic_status.rs           # FR-005 (own binary: panicking Discovery and PortPicker, panic counter)
    ├── pin_unreadable.rs         # FR-002/003/010
    ├── stream_generation.rs      # FR-004
    ├── endpoint_port_zero.rs     # FR-011
    ├── retry_drain.rs            # FR-006
    ├── parse_bound.rs            # FR-007
    ├── owner_scan_blocking.rs    # FR-008
    ├── spawn_transient.rs        # FR-009
    ├── test_dirs.rs              # FR-012
    ├── packaging.rs              # FR-013/015 evidence checks
    └── readiness_race.rs         # FR-016
```

**Crate README sections** (`crates/studio-core/README.md`):

- **Handling contract mismatches** (FR-003, phase 2): `Actual::PinUnreadable` and `Digest::is_unavailable`; treat it
  as a broken installation.
- **Host guidance** (phases 1–2): `classify` and `RouteMatch` (phase 1), `DegradedReason::SupervisorPanicked` and its
  hint (phase 1), stream generation (phase 2); the content of contracts/rust-api.md § Host guidance.
- **Testing** (phase 4): filtered runs (`--test x`) need `cargo build -p studio-core --examples` at the same revision
  first, and the locator refuses a missing fake, a missing or unreadable dep-info file beside it, or a fake older than
  any file that dep-info file lists, and that command clears every refusal whenever the examples build succeeds (§ Phase 4 operator decisions OP-01 and
  OP-02, phase 4 OP-01); the known limit that a `Cargo.toml`- or `Cargo.lock`-only change is not detected (R10); the per-user claim
  directory (`<tmp>/studio-core-test-ports-<euid>`) and the cross-user limit (SPEC-3-02).
- **Known limits** (phases 1 and 3): the hint value shared by a panic and a missing service (phase 1); the leftover
  parse after a deadline (R6) with its measured worst case from R11 and the note that dropping the host's runtime
  waits for it, and that documents whose aliases expand past 6,291,456 parser events or 4,194,304 scalar bytes,
  that rebind an alias through a reused anchor name, or with a `%TAG` directive are refused (phase 3).

**Structure Decision**: one crate, existing layout. Test files are named by requirement so review can trace them;
the implementer may merge small ones into existing files if a reviewer can still find each requirement's tests.

**References to the issue**: new code comments, the crate README and the root README cite "Studio #31", never a bare
"#31": `scripts/hygiene/legacy-refs.mjs` rewrites bare legacy numbers in the code files it covers (it lists
`forward.rs`, which phase 1 edits).

## Phases

Each phase is one unit of `/speckit-story-implement` with its own review. Red tests first, committed alone, then the
change. Tasks stay profile-neutral.

**Precondition (operator decision on analysis C1)**: implementation depends on mission 014 having landed on `main`.
Mission 014 changes `tdd-check.sh` so that a build failure of the final tests on the phase base counts as red when
the "final tests on scaffold" check gives an assertion red. `main` is merged into this branch before phase 1, as for
missions 008–010 (tasks.md T001). Every phase therefore has exactly one scaffold commit with no behaviour and no test
file, recorded with `scaffold.sh N`: phase 1 `classify`/`RouteMatch`/`SupervisorPanicked`, phase 2 the new accessors,
variant and `loopback` signature, phase 3 `SupervisorHooks` and the hidden `spawn_supervisor_with_hooks` with a
neutral body (D2), phase 4 `examples/support/claims.rs`, the example's copy of the existing claim code with the
`check_claim_dir` and `create_fresh` signatures (D3). A stub that a test-side helper needs enters with the red commit
instead, because `scaffold.sh` refuses a scaffold that changes a file under `crates/*/tests/**`.

1. **Phase 1 — host-facing API (P1; FR-001, FR-005; FR-018)**: `classify` with the shared pass-through test
   (SPEC-3-01) and the hidden `routes::all_operations`; the panic watcher with `LastStatus` (initial generation 1) and
   `DegradedReason::SupervisorPanicked` with its hint value. No panic hook: the red tests use a panicking `Discovery`
   and a panicking `PortPicker` through public API. Docs: the crate README is created (host guidance for `classify`
   and the panic, known limit of the shared hint value); the root README gets `RouteMatch` in the wildcard list, the
   hint row and a `classify` entry. The fake-service locator helper is introduced here (still `CARGO_BIN_EXE_*`).
   Hosts #21 and #20 consume this phase first.
   Paths: `crates/studio-core/src/{routes.rs,forward.rs,lib.rs,status.rs,supervisor/mod.rs}`,
   `crates/studio-core/README.md` (new), `README.md`, `crates/studio-core/tests/{routes_classify.rs,panic_status.rs}`
   (new), `crates/studio-core/tests/common/mod.rs`.
2. **Phase 2 — remaining API (P2; FR-002, FR-003, FR-004, FR-010, FR-011)**: pin unreadable (facade and supervisor),
   stream generation, `loopback` returning `Result` with all 12 calls and the production caller in `TryFrom<SocketAddr>`
   moved to a private infallible constructor (the callers in existing test binaries switch to the public
   `TryFrom<SocketAddr>` so they still build on the phase base, phase 2 OP-01; the new `endpoint_port_zero.rs` asserts
   through `.err()` so that it fails to build on the base only with E0599, D1), crate README "Handling contract mismatches" and stream-generation
   guidance, crate docs, root README broken-pin paragraph and stream-generation entry.
   Paths: `crates/studio-core/src/{contract.rs,facade.rs,sse.rs,endpoint.rs,status.rs,lib.rs,supervisor/mod.rs}`,
   `crates/studio-core/README.md`, `README.md`, the integration tests that call `loopback`,
   `crates/studio-core/tests/{pin_unreadable.rs,stream_generation.rs,endpoint_port_zero.rs}` (new).
3. **Phase 3 — robustness (P2; FR-006, FR-007, FR-008, FR-009)**: `SupervisorHooks` (ownership probe, spawn fault
   injector) reaches the machine through the hidden `spawn_supervisor_with_hooks(config, hooks, sink, runtime)`;
   `spawn_supervisor` delegates to it with `SupervisorHooks::default()`, and `SupervisorConfig` gains no field (D2),
   so `src/facade.rs` and the four literals in existing tests stay unchanged. The scaffold commit (required, see
   Precondition) adds `SupervisorHooks` and `spawn_supervisor_with_hooks` with a neutral body (it ignores the hooks
   and calls `spawn_supervisor`); the new tests import `spawn_supervisor_with_hooks` with `use`, so on the base they
   fail to build with E0432 only and on the scaffold they fail on their assertions. Then retry drain with the
   gated-discovery test; parse bound (BOM strip, a textual nesting pre-pass in round 1; from the review round 2 fix
   round, a token-only libyaml scan refusing any `%TAG` directive, then an events-only libyaml pass refusing collection
   depth above 128, alias expansion over 6,291,456 events or 4,194,304 scalar bytes and an alias rebound through a
   reused anchor name, which replaces the textual nesting pre-pass; deadline as transport timeout; the alias budget,
   the `%TAG` refusal, the move onto the events pass and the token scan come from phase 3 review round 2 and the
   analyses after it, § Operator decisions R2-01 and R2-02); ownership scan in
   `spawn_blocking` behind the sync exit guard; transient spawn retry. Docs: the crate README's known limit for the
   leftover parse, with R11's measured worst case.
   Paths: `crates/studio-core/src/{contract.rs,supervisor/mod.rs}`, `crates/studio-core/README.md`,
   `crates/studio-core/tests/{retry_drain.rs,parse_bound.rs,
   owner_scan_blocking.rs,spawn_transient.rs}` (new), `specs/006-studio-core-follow-ups/research.md` (R11 values);
   in the review round 2 fix round also `Cargo.toml`, `crates/studio-core/Cargo.toml` and `Cargo.lock` (the direct
   libyaml-rs dependency, T034-R2) and `crates/studio-core/examples/leftover_parse.rs` (T041-R2).
4. **Phase 4 — tests and packaging (P3; FR-012 to FR-016)**: scratch directories (`create_fresh`) and the per-user
   claim directory (`check_claim_dir`), fake service as an example, support module layout, no per-launch logs,
   readiness-race integration tests (using the fake's existing `ready`, `never-ready` and `exit-at-start` modes);
   crate README "Testing" section. The claim code the tests use stays in `tests/common/claims.rs` (D3), which
   `tests/common/mod.rs` includes with the plain `pub mod claims;` that exists on the base; the fake service example
   gets a byte-identical copy at `examples/support/claims.rs` (FR-014: the example includes nothing under `tests/`;
   `packaging.rs` asserts the copies match). A scaffold commit first adds that example copy with the
   `check_claim_dir` and `create_fresh` signatures (no test file, no behaviour; nothing references it); the red commit
   adds the same two stubs to `tests/common/claims.rs`; the green step implements both copies with one edit and does
   not delete the test-side file. Every test file the phase changes builds on the base (no `#[path]` include of a
   file the base lacks; `tests/common/claims.rs` keeps to `std`, `libc` and public `studio_core` items, because the
   base's fake binary also includes HEAD's copy during `tdd-check.sh`), so the base run fails at run time, not at
   build time (analysis I8, U6). `check_claim_dir` creates a missing directory with mode 0700 and then checks it
   (analysis U4).
   Paths: `crates/studio-core/Cargo.toml`, `crates/studio-core/src/bin/studio-fake-service.rs` →
   `crates/studio-core/examples/studio-fake-service/main.rs` (rename), `crates/studio-core/examples/support/claims.rs`
   (new in the scaffold), `crates/studio-core/tests/common/claims.rs` (red commit and green step),
   `crates/studio-core/tests/common/mod.rs`,
   `crates/studio-core/README.md`, `crates/studio-core/tests/{test_dirs.rs,packaging.rs,readiness_race.rs}` (new),
   `specs/006-studio-core-follow-ups/research.md` (R11 values). In the review round 2 fix round (§ Phase 4 operator
  decisions OP-01 and OP-02) the locator's staleness check compares the fake with the dep-info file cargo writes
  beside it instead of with every file under `src/` and `examples/` (phase 4 OP-01), and the crate README and R11
  carry the phase 3 docs touch-up (phase 4 OP-02); paths: `crates/studio-core/tests/{packaging.rs,common/mod.rs}`,
  `crates/studio-core/README.md`, `specs/006-studio-core-follow-ups/research.md` (R11 values) and the fix-round
  evidence under `specs/006-studio-core-follow-ups/reviews/phase-4/`.

Phases are sequential: phase 4 moves the fake service, which phases 1–3's integration tests already use through the
locator helper introduced in phase 1 (so phase 4 only changes where the helper looks and adds its staleness check).

### Operator decisions D1 to D3

Operator, 2026-12-29, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, on analysis findings I8 to I13, U6,
U7 and phase 2 round 2 OP-01 / OP-02 (tasks.md Notes has the table):

- **D1 (phase 2, I9)**: `endpoint_port_zero.rs:8` becomes
  `assert_eq!(ServiceEndpoint::loopback(0).err(), Some(EndpointError::ZeroPort));` in the phase 2 OP-01 fix commit (T018);
  T026's redo checks that the base log holds only coded unresolved-item errors, in new binaries only.
- **D2 (phase 3, phase 2 OP-02, I10, I13), option (a)**: no `SupervisorConfig` field; `SupervisorHooks` and the hidden
  `spawn_supervisor_with_hooks` instead, `spawn_supervisor` delegating with the defaults; the existing literals and
  `src/facade.rs` unchanged; T033 removed; the new tests use `spawn_supervisor_with_hooks`.
- **D3 (phase 4, I8, U6, U7), option (a)**: the test-side `tests/common/claims.rs` keeps the claim code and gains the
  two stubs; `examples/support/claims.rs` is the example's duplicate; no test file includes a file the base lacks;
  `tests/common/mod.rs` builds fully on the base. Because `scaffold.sh` refuses test files in a scaffold, the
  test-side stubs enter with the red commit and the scaffold adds the example copy.

### Operator decisions R2-01 and R2-02

On phase 3 review round 2 findings R2-01 (blocking) and R2-02 (note) (`reviews/phase-3/round-2.md`; tasks.md phase 3,
§ Review round 2 fixes). R2-01: operator, 2026-12-29/30, revised from (a) after I16, relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck; refined by the operator, 2026-12-30, R2-01 (b) refined after the 2378ae16
analysis, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; weighted by scalar bytes after the 7d0b7ead
analysis (U15, option (a)): operator, 2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, which
also directed the replay-time binding (I23) and the `unsafe` lint (L16). R2-02: operator, 2026-12-29, relayed by the
same session; changed from a limit of 16 directives to refusing every `%TAG` directive after the 97b9f6a7 analysis
(U16 (refuse every `%TAG`)): operator, 2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck. R2-01
adds an events-only libyaml pass, so that it bounds the leftover parse (SPEC-1-10) for aliases, and R2-02 refuses the
`%TAG` directive; together with nesting these are the shapes whose `yaml_serde` cost grows faster than the document.
After the 556b4ec5 analysis (U18) the operator moved nesting and `%TAG` onto that events pass and dropped the textual
scan of PLAN-RUST-HOST-1-001 (a) (research.md R6), keeping only a textual `%TAG` early-out (**U18, option (b)**:
operator, 2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; the U18 bullet below). After the
651c6bc4 analysis (U19) the operator replaced that early-out with a token-only libyaml scan that refuses at the first
`%TAG` directive token, ahead of libyaml's quadratic duplicate check (**U19, option (a)**: operator, 2026-12-30,
relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; the U19 bullet below).

- **R2-01, option (b): an alias expansion budget, counted on libyaml's events and weighted by scalar bytes.** Option
  (b) replaced option (a) (refuse every alias, the first record of 2026-12-29) after analysis I16, and was then
  refined from a byte count over textual anchor spans to a count of the events of the parser `yaml_serde` itself
  uses: operator, 2026-12-30, R2-01 (b) refined after the 2378ae16 analysis, relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck. After the 7d0b7ead analysis each replayed event also carries its scalar's bytes,
  with a second cap on them (U15, option (a)), and an anchor that takes over a slot an alias already resolved to is
  refused (I23): operator, 2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck.
  - **Why (b).** Analysis I16 found that the upstream YAML dumper writes PyYAML aliases for a shared object
    (`actor: &id001` / `actor: *id001` in `contracts/spec-kitty/mission-status/examples/WorkPackage.*.yaml`) and that
    a dereferenced bundle repeats many targets (`Problem.yaml` 20 times, `MissionId.yaml` 16, `ActorHandle.yaml` 15),
    so under (a) every start check against a bundle served as aliased YAML would have been a final mismatch. Under
    (b), a bundle that shares objects through aliases is admitted within the budget; what is refused is expansion,
    the cost R2-01 measured (each alias makes `yaml_serde` replay its anchor: a 40 kB document reached 4.7 GB in
    release, and a 100 kB one aborted the host on an allocation failure through the production start path within the
    10 s budget).
  - **Why refined.** The 2378ae16 analysis (U11 to U14, I20, I21, C6) found that the textual span rules under-count
    `yaml_serde`'s replay in valid shapes: an anchor alone on its line, an anchored root without `---`, a flow or
    quoted continuation at a lower indent, an indentless sequence after `? &x` or `: &x`, a tab as separator, a
    reused anchor name. Each was an unbounded bypass or a self-reference with about 128× amplification. Counting
    the events of the same parser leaves no shape for a second scanner to read differently.
  - **Why weighted (U15) and why the binding check (I23).** The 7d0b7ead analysis found two gaps in what the event
    count measures. An event is not a unit of cost: `yaml_serde` copies every replayed scalar, keys included, into a
    new `String`, so an alias to a long scalar counted 1 but copied the whole scalar (P33: 1.05 MB with 1,500
    aliases to a 1 MiB scalar was admitted at 0.02 % of the cap and built a 1.57 GB value; at 4 MiB that is about
    1.1 TB, the allocation abort R2-01 was raised for). And `yaml_serde` binds an alias to a node only when it
    replays it, through the final id-to-node map (`de.rs` L486), which a later anchor may overwrite after a reused
    name, so the count at alias time measured the wrong node (P30, P31: an 804 kB document admitted at 3 % of the
    cap aborted on an allocation failure).
  - **Order of checks** in `parse_document` (U19 (a), which replaced U18 (b)'s byte-0 early-out; the first that
    refuses decides):
    1. a JSON-led document goes to `serde_json` only (unchanged; it skips everything below);
    2. the **token scan** (U19 bullet below): libyaml-rs's scanner alone (`yaml_parser_scan`, tokens only, no parser,
       no events), set up as `yaml_serde` sets up its parser, over the same bytes. It refuses at the first
       TAG-DIRECTIVE token (`"%TAG directive"`). It stops and hands over to the events pass, refusing nothing, at the
       DOCUMENT-START token that opens the second document, at STREAM-END, at the token that opens the 129th open
       collection, or at a scanner error;
    3. the **events pass**: one events-only streaming parse of the same bytes with libyaml-rs, building no tree
       (below). It refuses at the 129th open collection (`"nesting deeper than 128"`), with one of the alias budget's
       three details (events, bytes, reused anchor name), or, as a backstop the token scan leaves unreachable, at a
       DOCUMENT-START event that carries a `%TAG` directive (`"%TAG directive"`), or admits. The alias budget counts
       the first document only; depth and the backstop are checked over the first two documents (below). Every
       refusal of this pass happens before any node is built;
    4. `yaml_serde::from_slice`, as today.

    **Precedence (U19 (a))**: a `%TAG` directive that the token scan reaches decides first, wherever it lies in the
    first two documents. The scan reaches every TAG-DIRECTIVE token before the second document's DOCUMENT-START token,
    unless 129 collections opened by tokens are still open before it, or a scanner error comes first. So
    `laughs()` + `...` + a second document with a directive gives `"%TAG directive"`, not the bytes detail (the alias
    budget is an events-pass check, which runs after the scan). Otherwise, within the events pass, a depth refusal
    and an alias refusal each happen at one event, and the earliest of those events decides: an alias that goes over
    the budget before a later 129th collection gives the budget's detail. `deep()` + `...` + a second document with a
    directive gives `"nesting deeper than 128"`, because the scan stops at the 129th `[` token before the directive.
    This replaces U18 (b)'s rule that the first refusing event in stream order decides across all three checks.
  - **The parse.** The events pass (called the alias pass before U18) sets up libyaml exactly as `yaml_serde`
    0.10.7's `src/libyaml/parser.rs` does (`yaml_parser_initialize`, `yaml_parser_set_encoding(YAML_UTF8_ENCODING)`,
    `yaml_parser_set_input_string`) over the same `bytes` that `yaml_serde` gets, byte-order mark included, so both
    see the same event stream. It calls `yaml_parser_parse` one event at a time and releases each event with
    `yaml_event_delete` before the next. Node events are Scalar, SequenceStart, SequenceEnd, MappingStart, MappingEnd
    and Alias. **How far it reads (U18 (b))**: `yaml_serde` replays only the first document, then loads the second in
    full, tags included, before it refuses it as "more than one document" (`de.rs` L129-147, `loader.rs`
    `next_document`), and never reads a third. So the alias budget counts the first document only and stops counting
    at its `DocumentEnd`, while the depth and `%TAG` checks go on through the second document. The pass ends,
    admitting, at the second `DocumentEnd` or at `StreamEnd`. In the second document it ignores anchors and aliases,
    which `yaml_serde` never replays there.
  - **Anchor names and ids, as `yaml_serde`'s loader assigns them** (`src/loader.rs` L83-115; analysis I20). Two
    tables: `names`, from anchor name to id, and `slots`, from id to `Open` or `Closed(size)`. On a node event that
    carries an anchor: `id = names.len()` taken before the insert, then `names.insert(name, id)`, then slot `id` is set
    to `Open` (pushed when `id == slots.len()`, overwritten otherwise). A reused name does not grow `names`, so the
    next new anchor takes the same id and overwrites that slot: after `a: &a 1`, `b: &b 2`, `c: &a 3` and
    `d: &c [9, 9, 9]`, an alias `*a` names `d`'s node, as in `yaml_serde` (analysis P8). An alias resolves through
    both tables, `names[name]` and then `slots[id]`, and marks slot `id` as **used**.
  - **Replay-time binding (analysis I23).** `yaml_serde` resolves the name to an id when it loads the alias
    (`loader.rs` L79) but the id to a node only when it replays it, through the final `document.aliases` map
    (`de.rs` L486). So the binding that counts is the last node written to the id, not the node the slot held at the
    alias. The pass therefore refuses at an anchor event that overwrites a slot (`id < slots.len()`, possible only
    after a reused name) already marked used, with the detail
    `"alias expansion through a reused anchor name"`; the overwrite of an unused slot is allowed and leaves it unused.
    P30 (`x: &a 1\ny: &a 2\np: [*a, *a]\nw: &g [1, 2, 3, 4, 5]\n`) is refused at `&g`: `p`'s aliases resolved to
    id 1, which `g` takes over, and `yaml_serde` would replay `w` for both. Aliases after the overwrite resolve to the
    new node through the same tables and are counted against it (P8 above), so they need no check; an alias inside the
    overwriting node meets an `Open` slot (P8b). When an anchor inside an open collection overwrites that
    collection's own slot, the collection's end event sets the slot to the collection's size, which is at least the
    inner node's, so the pass counts at least what `yaml_serde` replays there. **Why a separate detail**: the
    expansion in P30 is 10 events, so `"alias expansion over 6291456 events"` would misstate the cause; the
    `"alias expansion"` prefix keeps it in the budget family for a host that groups the details.
  - **Size and total, in events and bytes (U15 (a)).** Every size and the running total have two components, events
    and bytes, which grow together. The **bytes of a scalar** are libyaml's `data.scalar.length` for its Scalar
    event: the length of the parsed value, after escapes, line folding and indentation are processed, which is
    exactly what `yaml_serde` copies into `Scalar.value` (`libyaml/parser.rs` L120-122) and then into a `String` for
    each replay. A mapping key is a Scalar event and counts the same way. Every scalar counts its length whatever type
    it resolves to (`1`, `true`, `~` count 1, 4 and 1 byte, although `serde_json` stores no string for them), which can
    only count more. Tags, anchor names and alias names count 0 bytes: `yaml_serde` copies none of them into the
    value. Replay only compares a tag (`visit_scalar`, where core tags such as `!!str` select the type) or passes it by
    reference (`EnumAccess`, `de.rs` L1211-1252); only a resolved tag that starts with `!` (a local tag such as
    `!foo`) goes through `visit_enum`, which `serde_json::Value` refuses, while a verbatim `!<tag:x>` tag or a
    `tag:yaml.org,2002:` tag from the `!!` handle is accepted untyped (analysis A3; `parse_tag`, `de.rs` L1192-1203).
    Either way no tag byte is copied at replay. (The tags libyaml and the loader copy at load time are bounded by the
    `%TAG` refusal, R2-02 below.) The running total starts at (0, 0) and counts **replayed** content only;
    the document's own scalars are bounded by `DOCUMENT_CAP` and never count against it. A scalar's anchor closes at
    once with size (1, its bytes). A collection's anchor closes at the collection's matching end event, with:
    - events = the node events from its start event to its end event, both included (an alias event inside counts
      1), plus the total's events at its end minus at its start;
    - bytes = the bytes of the anchor's own Scalar events between its start and end (each counted once, keys
      included; an alias event contributes 0 bytes of its own), plus the total's bytes at its end minus at its start.

    So a nested alias inside the anchor contributes the size of its target, both components, recursively, while a
    string written in the anchor itself counts its bytes once in the anchor's size, and again each time an alias
    replays the anchor. A stack with one entry per open collection (its anchor id if any, and the document's own
    node-event count, own scalar-byte count and the total's two components at its start) finds the matching end. On an
    alias:
    - slot `Closed(events, bytes)`: the total grows by both. If the total's events are now over
      `ALIAS_EXPANSION_CAP`, the pass refuses with the events detail; otherwise, if its bytes are now over
      `ALIAS_EXPANSION_BYTE_CAP`, with the bytes detail. The events are checked first, so an alias that takes both over
      at once gives the events detail;
    - slot `Open`: the alias names its own node or an enclosing one (`a: &a [1, *a]`, `&r` on an unmarked root with
      `*r` inside, or a reused id that points at an open node, analysis P8b). The pass refuses with the events detail.
      Without a reused name this is a self-reference: the expansion has no finite size, and `yaml_serde` would recurse
      until its depth limit. After a reused name the open slot's id can still be taken over by a later anchor, which
      `yaml_serde` would replay in its place: `x: &a 1\ny: &a [*a, &g 5]\n` parses in `yaml_serde` with `y` =
      `[5, 5]`, because `g` takes over id 1 (analysis I25). At the alias the pass cannot know whether such an anchor
      follows, and both outcomes are refused: with no later anchor the alias is a self-reference, and a later anchor
      that takes over the slot, which the alias has marked used, would be refused with the reused-name detail. The
      pass refuses at the alias, the first point where the document is certain to be refused, and reports the events
      detail for every open slot (I25, decided: one rule, no lookahead, no extra state per slot);
    - no such name (analysis I21): the pass stops and admits. `yaml_serde`'s loader ends the document at that alias
      (`UnknownAnchor`), replays only the events before it, which are exactly the events the pass has counted with
      the total within both caps, and then reports `"not YAML (unknown anchor …)"` as today. The replay before an
      unknown alias is therefore bounded by the count; the 2378ae16 rationale ("stops before anything is built") was
      wrong and is withdrawn;
    - the merge key's alias (`<<: *x`) counts like any other: `yaml_serde` replays it the same way and applies no
      merge when it builds a JSON value.
  - **libyaml's own errors.** When `yaml_parser_parse` fails, the pass stops and admits. `yaml_serde`'s loader stops
    at the same event, replays at most what the pass counted, and returns its `"not YAML (…)"` detail, so the document
    is `Unparseable` as today. When the over-budget alias or the 129th open collection comes before the error, that
    refusal comes first (a `%TAG` directive token before it has already been refused by the token scan). A document on
    which libyaml stops before its 129th collection is therefore admitted by the pass and keeps `yaml_serde`'s detail:
    every event `yaml_serde` loads before the error has passed the depth check (U18 (b); five round 1 cases change
    detail for this reason, see the U18 bullet).
  - **Caps and details.** `const ALIAS_EXPANSION_CAP: usize = DOCUMENT_CAP / 2 * 3;`, that is 6,291,456 node events,
    and `const ALIAS_EXPANSION_BYTE_CAP: usize = DOCUMENT_CAP;`, that is 4,194,304 replayed scalar bytes. The pass
    refuses the document as `Actual::Unparseable` with one of three details, at whichever comes first:
    - `format!("alias expansion over {ALIAS_EXPANSION_CAP} events")`, that is `"alias expansion over 6291456 events"`,
      at the first alias that takes the total's events strictly over their cap (exactly 6,291,456 is admitted), or at
      an alias to an `Open` slot;
    - `format!("alias expansion over {ALIAS_EXPANSION_BYTE_CAP} bytes")`, that is
      `"alias expansion over 4194304 bytes"`, at the first alias that takes the total's bytes strictly over their cap
      (exactly 4,194,304 is admitted) while the events stay within theirs;
    - `"alias expansion through a reused anchor name"`, at an anchor that overwrites a used slot (above).
  - **Derivation of the event cap**: it is the most node events that a `DOCUMENT_CAP` document without aliases can make
    libyaml produce. A `?` indicator opens a mapping (a start and an end event) and leaves a null value: 3 events for
    its 2 bytes. The densest shape found is lines of 128 compact `?` indicators (127 `? ` then `?\n`: 256 bytes and
    383 node events; the 128 `?` of a line open 128 nested mappings, the most the depth bound admits, and the
    shape stays admitted under U18 (b), planner probe). 16,384 such lines fill 4 MiB exactly and produce 6,275,074
    node events with libyaml-rs 0.3.0. No denser shape was found: every unit of up to 4 bytes
    over `?`, `-`, `:`, `[`, `]`, `{`, `}`, `,`, `!`, `&`, `*`, space, line break and `a`, repeated to 16 KiB at the top
    level and inside `[ ]` and `{ }`, stays at or below 3 events per 2 bytes (planner probe, a scratch build outside
    the repository, 2026-12-30). The cap applies that density to the whole size cap: 3/2 × 4,194,304. So an admitted
    document makes `yaml_serde` replay at most as many events as the densest alias-free document it accepts anyway
    already contains, and the leftover parse stays within about twice the alias-free work. Planner probe (release,
    unloaded, one run, scratch build): the largest admitted event expansion, the R2-01 shape with empty items,
    `a: &a ['','',…]` / `b: [*a,*a,…]` with n = 2,507 (total n(n + 2) = 6,290,063 events and 0 bytes; n = 2,508 is
    refused), parsed in 0.65 s with a 0.49 GB peak, and an alias-free 4 MiB flow sequence of 2,097,151 one-letter
    scalars took 0.67 s and 0.48 GB. T041-R2 measures both as evidence (round 2 measured n = 2,000 with `1` items at
    0.44 to 0.59 s and 0.30 GB; the earlier planner figure for n = 2,507 with `1` items, 0.83 s and 0.48 GB, is for a
    document the byte cap now refuses). `yaml_serde`'s own repetition limit
    (at most 100 × the event count of alias jumps) already stops deep chains of small anchors, but not a few aliases
    to one large anchor, which is the R2-01 shape; the budget covers both.
  - **Derivation of the byte cap**: a `DOCUMENT_CAP` document holds at most about `DOCUMENT_CAP` bytes of scalar
    values of its own (escapes such as `\L` and `\P` turn 2 bytes into a 3-byte character, so at most 1.5 × 4 MiB).
    Capping the replayed bytes at `DOCUMENT_CAP` makes `yaml_serde` copy at most as many scalar bytes again as the
    largest alias-free document it accepts anyway already contains, which is the same discipline as the event cap
    (at most about twice the alias-free work), now for memory as well as events. The R2-01 shape changes limit: with
    one-letter items, `a: &a [x,x,…]` / `b: [*a,*a,…]` replays n² bytes and n(n + 2) events, so the bytes decide;
    n = 2,048 (exactly 4,194,304 bytes, 4,198,400 events) is admitted and n = 2,049 is refused with the bytes detail.
    The same shape with empty items (`''`, 0 bytes) is still decided by events, at n = 2,507 admitted and n = 2,508
    refused. Planner probe (release, unloaded, one run, scratch build, 2026-12-30): n = 2,048 with `x` items parsed in
    0.57 s with a 0.45 GB peak, and n = 2,507 with `''` items in 0.65 s with 0.49 GB, both about the alias-free
    4 MiB sequence above; one 4,096-byte scalar replayed 1,024 times (exactly the byte cap) parsed in 5 ms with
    11 MB, and 1,025 aliases are refused. T041-R2 measures these.
  - **Complexity and memory.** Time: one libyaml scan of the first two documents (the scan `yaml_serde`'s loader then
    repeats; about 0.26 s for a 4 MiB document in release, planner probe) plus O(1) expected work per node event: one
    hash lookup on a copied name per anchor or alias, one push or pop per collection. The first refusal stops it, so
    libyaml scans only the bytes before the refusing event (planner probe, release, 2026-12-30, scratch build: `x: ` +
    4 MiB of `[` refused at the 129th collection in 1.5 ms, 4 MiB of `- ` in 0.07 ms). libyaml's directive processing
    ahead of DOCUMENT-START, quadratic in the number of distinct `%TAG` handles (analysis U19), never runs on a `%TAG`
    directive here: the token scan has refused every one the parser would process (U19 bullet). The token scan's own
    cost and memory are in the U19 bullet. Memory: libyaml's own buffers and stacks; `names`, one entry per distinct
    anchor name, the name copied because libyaml frees it with its event; `slots`, at most one entry more than `names`;
    and the open-collection stack, one entry per open collection, at most 128 (the 129th refuses). That is O(distinct
    anchors), at most O(n) for n ≤ `DOCUMENT_CAP`, and never more than `yaml_serde`'s loader keeps for the same
    document, which holds the same name table and every event, plus one used flag per slot. Each component of a size or
    of the total stays below twice its cap plus the document's own events or scalar bytes, so nothing overflows a
    `usize`.
  - **Unsafe code.** libyaml-rs exposes only libyaml's C-style API (raw pointers, `unsafe fn`). The pass keeps it in
    one private wrapper in `contract.rs`, modelled on `yaml_serde`'s `src/libyaml/parser.rs`: the parser lives on the
    heap so it never moves after `yaml_parser_initialize`; it borrows the input for its whole life; `Drop` calls
    `yaml_parser_delete`; every event is deleted, also on an early return; anchor names are copied out before
    `yaml_event_delete`; every `unsafe` block has a `// SAFETY:` comment. The crate already uses `unsafe` for its libc
    calls. libyaml-rs is libyaml transpiled to Rust (c2rust), not a foreign library, so no foreign code or linking is
    involved; the wrapper is an `unsafe` wrapper over its C-style API. **Lint (analysis L16)**: the wrapper is a
    private submodule of `contract.rs` (`mod libyaml_events { … }`, inline) whose first line is
    `#![deny(clippy::undocumented_unsafe_blocks)]`, so the clippy gate (`cargo clippy … -- -D warnings`, which does
    not enable this restriction lint by default) fails on any `unsafe` block in it without a `// SAFETY:` comment.
    The token scan (U19 (a)) lives in the same submodule, with its own heap-allocated parser set up the same way and
    deleted by `Drop`, and calls `yaml_token_delete` on every token it receives, also on an early return; it hands the
    rest of `contract.rs` only a safe outcome (refuse, or go on to the events pass).
    Beside it stands `#![deny(unsafe_op_in_unsafe_fn)]` (analysis L17): the clippy lint checks only `unsafe` blocks,
    and in edition 2021 the body of an `unsafe fn` may call libyaml-rs or dereference a raw pointer with no block at all
    (`unsafe_op_in_unsafe_fn` is allow-by-default), so without the second deny an `unsafe fn` in the wrapper would
    escape the `// SAFETY:` rule. With it, every unsafe operation inside an `unsafe fn` needs its own `unsafe` block
    (rustc error E0133 otherwise, in `cargo build` as well as clippy), and so its own comment. Every
    libyaml-rs call stays inside that submodule; the rest of `contract.rs` calls only its safe functions. T042-R2's
    clippy log and its two scratch negative runs are the evidence, and its fix note names the wrapper (event deletion
    on every early return, `Drop`) as a phase review focus.
  - **Dependency and supply chain.** `libyaml-rs = "=0.3.0"` joins the root `[workspace.dependencies]` (an exact pin,
    as the hygiene rule `cargo-pins` requires, with the comment `# published 2026-03-11`) and
    `crates/studio-core/Cargo.toml` (`libyaml-rs = { workspace = true }`). It is the version `yaml_serde` 0.10.7
    already locks, so `Cargo.lock` gains no package; only studio-core's own `dependencies` list gains
    `"libyaml-rs"`. The `supply-chain` gate (`node scripts/supply-chain/check.mjs --online`, docs/ci.md "Supply
    chain") checks every registry crate in `Cargo.lock` against its index.crates.io `pubtime` and refuses one younger
    than 14 days without a cargo entry in `.github/security-age-exceptions.json`. libyaml-rs 0.3.0 is already in that
    set and was published 2026-03-11T18:39:38Z, 294 days before 2026-12-30, so it **passes without an exception**;
    the exceptions file stays empty.
  - Not chosen: (a) (refuse every alias; the first record, withdrawn after I16), the textual span count (the first
    record of (b), withdrawn after the 2378ae16 analysis), (c) (a child process with rlimits) and (d) (narrowing US5
    scenario 1 and SC-003).
- **R2-02, U16 (the gate's option (a), refuse every `%TAG` directive; listed as option (b) in the 97b9f6a7 analysis
  report): every `%TAG` directive is refused.** Operator, 2026-12-30, relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck, after the 97b9f6a7 analysis (U16); it replaces the first record of R2-02 (option
  (a'), at most 16 directives, operator, 2026-12-29), whose limit constant and count detail are withdrawn. A document is
  refused at its first `%TAG` directive as `Actual::Unparseable { detail: "%TAG directive" }`, a fixed text (there is
  no limit to name). Since U18 (b) libyaml itself decides what a directive is, and since U19 (a) (the U19 bullet
  below) the token scan refuses at the first TAG-DIRECTIVE token libyaml's scanner produces in the first two
  documents, before libyaml's parser processes any directive; the events pass keeps its DOCUMENT-START check as a
  backstop. **How the event exposes it** (libyaml-rs 0.3.0; the backstop): a
  `YAML_DOCUMENT_START_EVENT` carries `data.document_start.tag_directives`, a `{ start, end }` pair of
  `*mut yaml_tag_directive_t` (`src/yaml.rs` L493-511). `yaml_parser_parse_document_start` sets both to null for an
  implicit document, which cannot hold a directive (`src/parser.rs` L263-266). For an explicit document it sets them to
  the `%TAG` directives read before its `---` (L304-307, from `yaml_parser_process_directives`, L1174-1315), or to null
  and null when there were none. The default `!` and `!!` handles never enter that list: they go only onto the
  parser's own stack (L1266-1283), while the list gets the directive tokens alone (L1256). So the pass refuses when
  `start != end`. It compares the two pointers only, with no dereference, before it deletes the event. The token scan
  matches the token type `YAML_TAG_DIRECTIVE_TOKEN` and reads nothing of the token. `%YAML` and
  reserved directives are not refused (`yaml_serde` already refuses a second `%YAML`, and libyaml-rs stops at a
  reserved one with "found unknown directive name", which `yaml_serde` reports as not YAML, as today). Tags themselves
  are not refused: `!!str`, `!local` and verbatim `!<…>` tags reach `yaml_serde` as today. **Which documents**: the
  first two, which are all `yaml_serde` loads (it loads the second in full, tags included, before it refuses it as
  "more than one document", `de.rs` L129-147). A `%TAG` directive in a third or later document is therefore no longer
  refused with this detail. Such a stream stays `Unparseable` with `yaml_serde`'s "more than one document", and no
  node of the third document is ever built. **Lines (analysis U17)**: the U17 line splitter is withdrawn together with
  the textual tracking it served. libyaml applies its own break set (`\n`, `\r\n`, a lone `\r`, NEL, LS and PS:
  `IS_BREAK`, `src/macros.rs` L253-265; `SKIP_LINE` resetting the column, `src/scanner.rs` L41-56) and reads a
  directive at `column == 0 && '%'` (`src/scanner.rs` L234), so the token scan sees every directive libyaml reads,
  whatever break comes before it. T030-R2 keeps the four break-kind cases (analysis P37) as tests of that.
  **Why the directive, not the count, is the hazard**: libyaml builds each tagged node's tag as
  `malloc(prefix_len + suffix_len + 1)` and copies the handle's prefix into it (libyaml-rs 0.3.0 `src/parser.rs`
  L500-524), and `yaml_serde`'s loader keeps that copy, one `Tag` box per event, for the whole document
  (`src/libyaml/parser.rs` L119, L158-162). A `%TAG` prefix is written once and may be as long as the document allows,
  while each use of its handle costs a few bytes (`!e!x`), so the copies grow as prefix length × tagged nodes, with no
  alias at all. One directive suffices: analysis P36b, one directive with a 256 KiB prefix and 8,000 nodes `- !e!x 1`
  (334 kB), parsed `Ok` with a 2.05 GB peak in 0.85 s; P36c, a 2 MiB prefix and 233,000 nodes (4 MiB, about 489 GB of
  copies), made `yaml_serde` abort on an allocation failure after 2.3 s. The alias pass as first planned made the same
  copies (and freed each one) because it did not stop at DOCUMENT-START, and its scan was still running after 60 s,
  past any start budget, in a `spawn_blocking` thread the deadline cannot stop. A limit on the count bounds nothing,
  and the refusal has to come before the first tagged node event, because libyaml-rs makes the copies as it builds
  each node event, after DOCUMENT-START. The token scan refuses before the parser runs at all, so no copy is made.
  Without `%TAG` only the default prefixes remain, `!` (1 byte) and `!!` (`tag:yaml.org,2002:`, 18 bytes), and a
  verbatim `!<…>` tag spells its whole text in the document, so each node's tag copy is at most 18 bytes longer than the
  tag text the document itself holds, and tag copies grow linearly with the document (T041-R2 measures the densest such
  shape). In YAML 1.2 (§ 6.8.2) a `%TAG` directive only declares a shorthand handle; hand-written contracts rarely
  declare one and generated bundles have none, so a served contract that uses one changes outcome, to a final mismatch.
  Not chosen: the report's (a), a cap on prefix length, and its (c), a textual count of prefix length × handle uses, and
  the first record's limit of 16.
- **U18, option (b): nesting and `%TAG` on the libyaml events pass.** Operator, 2026-12-30, relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck, after the 556b4ec5 analysis (U18). That analysis found that the textual pre-pass
  decided "inside a quoted scalar" differently from libyaml-rs's scanner in four places (P38-P41): a quote at the start
  of a plain-scalar continuation line, block-scalar content indented less than the pre-pass expected, a comment right
  after `[`, `{`, `,` or a closing quote, and the quoted value after an adjacent flow `:`. Behind each one the pre-pass
  skipped the lines that followed. Admitted 128 KiB documents took 51-53 s in `yaml_serde` (release), a 4 MiB one ran
  past 60 s, and a `%TAG` hidden the same way reached 2.05 GB at 334 kB. Option A (state libyaml's scanner rules in the
  textual scan) was not chosen.
  - **Depth.** The events pass keeps a depth counter: +1 at each SequenceStart and MappingStart event, -1 at each
    SequenceEnd and MappingEnd. It refuses at the 129th open collection, the start event that makes the depth 129,
    with the detail `"nesting deeper than 128"` (`MAX_NESTING`, unchanged), before it counts that event for the alias
    budget. It counts in the first and the second document (above). PLAN-RUST-HOST-1-001 (a)'s bound is therefore real
    collection depth, as libyaml reads it, for every event `yaml_serde` loads.
  - **`%TAG`.** At a DocumentStart event whose `tag_directives.start != tag_directives.end`, the pass refuses with
    `"%TAG directive"` (R2-02 above). An implicit document carries none, and libyaml stops with "did not find expected
    <document start>" when directives are not followed by `---`. Since U19 (a) this is a backstop: the token scan
    refuses first (U19 bullet below).
  - **Before any node is built.** Both refusals happen in the pass, which builds no tree and runs before
    `yaml_serde`. libyaml makes a `%TAG` prefix copy only at a tagged node event after DOCUMENT-START, so the `%TAG`
    refusal comes before every copy.
  - **Dropped.** The textual nesting scan (`NestingScan`: flow nesting, the indentation stack, compact same-line
    indicators, the quoted-scalar, comment and block-scalar tracking and the R1-01 refinements) and the U17 splitter's
    role in it are removed. No line-based check remains.
  - **The early-out (withdrawn by U19 (a)).** U18 (b) kept one textual check: refuse when the bytes start, at byte 0,
    with `%TAG` and a space or a tab. Anything before the directive (`%YAML 1.2`, a comment, a blank line) evaded it,
    and libyaml then processed every directive before DOCUMENT-START, quadratically (the open measurement of U18 (b),
    which the 651c6bc4 analysis took: U19). The token scan replaces it (U19 bullet below). Two of its properties carry
    over to the scan: a byte-order mark is not skipped (libyaml-rs skips a column-0 BOM as one column,
    `src/scanner.rs` L929, so `\u{FEFF}%TAG …` is a scanner error, "found character that cannot start any token",
    which `yaml_serde` keeps), and column-0 `%TAG` text inside a multi-line quoted scalar (the C4 guard
    `--- "abc\n%TAG !e! x\n"\n`) is not refused, because libyaml's scanner reads it as scalar text.
  - **Order and precedence**: § R2-01, Order of checks: JSON routing, then (since U19 (a)) the token scan, then the
    events pass (depth, alias budget, `%TAG` backstop; the budget on the first document only), then `yaml_serde`.
    Within the events pass the first refusing event in stream order decides; a `%TAG` directive the scan reaches
    decides before both (U19 (a)).
  - **Outcomes that change (the staircase change is accepted).** Compared with the round 1 textual counter, which was
    neither an upper nor a lower bound on depth:
    - *Refused now, admitted before*: every document whose real collection depth passes 128 while the textual count
      stayed at or below it. These include the staircase of verify-3, compact indicators carried onto deeper-indented
      lines (smallest form: 64 `- ` on a line, then a line indented 128 columns with 65 `- ` and `x`, 389 bytes, count
      66, real depth 129, which the round 1 code at 556b4ec5 admits to `yaml_serde`'s recursion limit, planner
      probe). They also include the four U18 shapes P38-P41 followed by deep nesting, and a `%TAG` behind those
      shapes.
    - *Admitted now, refused before*: documents the counter over-counted. One example is a `:` inside a plain scalar
      in a flow sequence, which rule 3 counted as an implicit pair: `x: ` + 127 `[` + `http://x` + 127 `]`, real depth
      128, refused at 556b4ec5 with `"nesting deeper than 128"`, parsed `Ok` by `yaml_serde` (planner probe).
    - *Detail changes, still `Unparseable`*: a document on which libyaml stops with an error before its 129th
      collection now gets `yaml_serde`'s own detail instead of `"nesting deeper than 128"`. Five round 1 cases do:
      `--- ` + 129 compact `- ` on the marker's line ("block sequence entries are not allowed in this context");
      `a: 1\n... ` + 129 `[` ("did not find expected <document start>", reported by `yaml_serde` as "more than one
      document"); `--- [` after an unclosed quoted scalar ("found unexpected document indicator") and after an
      unclosed flow collection ("did not find expected node content"); a byte-order mark on a later line before 129
      compact `- ` ("did not find expected key"). The planned `--- |\ntext\n` + `%TAG` case is another: libyaml's
      scanner reads `text`, at column 0 below the top-level block scalar's indent, as a plain scalar and the `%TAG`
      line as its continuation, so no directive is read and `yaml_serde` gives "more than one document" (the reason
      corrected with U19 (a), planner probe; the outcome is unchanged). Its indented form
      `--- |\n  text\n` + `%TAG` reaches the directive and is refused with `"%TAG directive"`. A `%TAG` in a third
      or later document is refused by `yaml_serde` as "more than one document" (R2-02 above).
    - *Precedence*: an alias refusal now wins over a later 129th collection. `laughs()` + `deep()` gives the bytes
      detail (T030-R2 function 3). U18 (b) also let it win over a later document's `%TAG` (`laughs()` + `...` +
      `tag()`); since U19 (a) the token scan refuses that directive first (U19 bullet below).
- **U19, option (a): a token scan refuses `%TAG` before libyaml's parser sees a directive.** Operator, 2026-12-30,
  relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, after the 651c6bc4 analysis (U19). That analysis took the
  measurement U18 (b) left open. With the byte-0 early-out evaded by one leading `\n`, a comment, `%YAML 1.2` or a
  `...` boundary, the events pass refused only after libyaml's duplicate check: 465 s in release on 4 MiB (318,915
  distinct directives, 56 MB peak), so a leftover parse ran about 455 s past a 10 s start budget, against FR-007's
  "the parse a deadline cuts off is bounded as well". Options (B), a textual cap on line-start `%TAG`, and (C),
  accepting the cost as a known limit, were not chosen.
  - **Where the quadratic check lives.** In libyaml-rs 0.3.0's parser, not its scanner.
    `yaml_parser_parse_document_start` calls `yaml_parser_process_directives` (`src/parser.rs` L1174-1315) for an
    explicit document, and that passes each TAG-DIRECTIVE token to `yaml_parser_append_tag_directive` (L1318-1355).
    That function compares the new handle with `strcmp` against every handle already on `parser.tag_directives`
    (`strcmp`, `src/lib.rs` L163-167, takes two `strlen`s and a full slice compare), then copies the handle and the
    prefix with `yaml_strdup`. The scanner makes one TAG-DIRECTIVE token per directive and compares nothing:
    `yaml_parser_fetch_directive` (`src/scanner.rs` L570-583) calls `yaml_parser_scan_directive` (L966) and
    `yaml_parser_scan_tag_directive_value` (L1231), which read the handle and the prefix once. A scan that stops at the
    first such token therefore does no duplicate check at all.
  - **The scan.** A second private parser in the wrapper submodule (§ R2-01, Unsafe code), set up exactly as the
    events pass and `yaml_serde` set up theirs: on the heap, `yaml_parser_initialize`,
    `yaml_parser_set_encoding(YAML_UTF8_ENCODING)`, `yaml_parser_set_input_string` over the same `bytes`, byte-order
    mark included. It calls `yaml_parser_scan` one token at a time and never `yaml_parser_parse` on that parser
    (libyaml-rs forbids mixing the two on one parser). It deletes each token with `yaml_token_delete` before the next
    and on every early return, and `Drop` calls `yaml_parser_delete`. It reads only each token's type and keeps two
    values: `opened`, set by the first token other than STREAM-START and VERSION-DIRECTIVE, and `depth`, +1 at each
    BLOCK-SEQUENCE-START, BLOCK-MAPPING-START, FLOW-SEQUENCE-START and FLOW-MAPPING-START token, and -1 (never below 0)
    at each BLOCK-END, FLOW-SEQUENCE-END and FLOW-MAPPING-END token. Per token:
    1. TAG-DIRECTIVE: **refuse** with `"%TAG directive"`;
    2. STREAM-END: stop;
    3. DOCUMENT-START: stop if `opened` is set (this token opens the second document, below); otherwise set `opened`;
    4. a collection start that makes `depth` `MAX_NESTING + 1` (129): stop;
    5. any other token: set `opened` and go on.

    When `yaml_parser_scan` fails (a scanner error), the scan stops. "Stop" means: the scan refuses nothing and the
    events pass runs.
  - **The token that marks the second document's content.** The scan stops at the first DOCUMENT-START token that
    comes after any token other than STREAM-START and VERSION-DIRECTIVE. That token is the `---` of the second document,
    except in a stream that starts with a `...` marker: the DOCUMENT-END token sets `opened`, so the scan stops at the
    first document's `---`. That case is safe: libyaml opens an implicit document on the `...` and fails at once with
    "did not find expected node content", so it processes no directive (measured on `...\n---\na: 1\n` + n `%TAG`
    lines + `---\nb: 1\n` at 48 B, 64 KiB and 256 KiB: the scan stops after 3 tokens and `digest_of` gives
    `"not YAML (did not find expected node content, while parsing a block node)"`). libyaml's
    parser processes directives only in `yaml_parser_parse_document_start`, and only for an explicit document. That document's directives must be followed by its `---`, or libyaml stops with "did not find
    expected <document start>" (also after a `...`). The first document is either explicit, with nothing but
    directives before its `---`, or implicit: its first token is content, and it carries no directive. So the
    second document's directives come after the first document's content or `---` and before the second `---`: the
    scan sees them all. A directive token after the stop belongs to a third document, or is misplaced inside the
    second one. In both cases neither the events pass nor `yaml_serde` makes libyaml process it: both stop at the
    second DocumentEnd (`de.rs` L129-147), and a misplaced directive is a parser error. Examples: in
    `---\na: 1\n...\n%TAG …\n---\nb: 1\n` the directive comes before the second `---` and is refused. In
    `a: 1\n---\nb: 1\n%TAG …\n---\nc: 1\n` the first document is implicit, so the first `---` opens the second
    document and the scan stops there. The directive heads a third document and stays with `yaml_serde`'s "more than
    one document", as R2-02 states for third documents.
  - **Depth stop (needed for a linear scan).** libyaml-rs's scanner keeps one simple-key slot per open flow level and
    walks them on every token fetch (`yaml_parser_stale_simple_keys`, `src/scanner.rs` L338-371, and the loop in
    `yaml_parser_fetch_more_tokens`, L178-211). The events pass never let that walk grow, because it refuses at the
    129th collection. A scan without the stop does let it grow. Planner probe, release: `x: ` + n `[` took 0.28 s at
    16 KiB and 7.5 s at 64 KiB, did not end within 120 s at 256 KiB, and ran past 10 minutes at 4 MiB. And 4 MiB of
    `- ` builds about 2 Mi indentation levels and queues as many BLOCK-END tokens at the end. The stop keeps both
    stacks at 129 entries or fewer. Handing over there is safe, because token depth never exceeds event depth. Every
    collection-start token yields one start event, and the parser adds start events of its own (an indentless sequence,
    a single pair in a flow sequence). So when the token depth reaches 129, the event depth at that point is 129 or
    more. The events pass then refuses there or earlier with `"nesting deeper than 128"`, unless an alias refusal or a
    libyaml error comes first, and the parser consumes no token after it. Its one effect on outcomes is precedence: a
    directive after the 129th open collection token gives the depth detail.
  - **Scanner errors.** The scan stops at a scanner error and refuses nothing. The events pass drives the same
    scanner over the same bytes, so its parser receives the same tokens and meets the same error at the same place,
    unless a parser error or a depth or alias refusal comes first. libyaml processes no directive past the error.
    Before it, no TAG-DIRECTIVE token came (the scan would have refused there). `yaml_serde` then reports the error as
    today. Examples, each probed: `\u{FEFF}%TAG …` ("found character that cannot start any token"), `%FOO x\n` +
    `%TAG …` ("found unknown directive name"), and `--- ` + 129 compact `- ` ("block sequence entries are not allowed
    in this context").
  - **It replaces the byte-0 early-out.** A stream that starts with `%TAG` and a blank yields the TAG-DIRECTIVE token
    right after STREAM-START, so the scan refuses it as fast as the early-out did. No textual check remains.
  - **The events pass keeps its DOCUMENT-START check, as a backstop.** Once the scan has gone on, the check cannot
    fire. At STREAM-END and at the second document's `---` the scan has refused every directive the parser would
    process. At the depth stop, the events pass refuses or stops no later than that token. At a scanner error, the
    parser stops there too. It is kept because it costs one pointer comparison per DocumentStart and no state. It also
    makes a later change to the scan's stop rules fail safe: a directive the scan missed would still be refused before
    any tag copy, though after the duplicate check. No test can reach it. T030-R2 function 6's wall-time bound is what
    tells the scan from the backstop alone.
  - **Order and precedence.** § R2-01, Order of checks: JSON routing, the token scan, the events pass, `yaml_serde`.
    A directive the scan reaches decides first. Within the events pass the earliest refusing event decides.
  - **Cost and memory.** Time: one tokens-only scan of the bytes up to its stop. That is linear: constant work per
    token, plus the scanner's walk over at most 129 simple-key slots. Planner probe (release unless stated, unloaded,
    one run each, a scratch build of libyaml-rs 0.3.0 outside the repository, 2026-12-30):
    - *refusals at the first TAG-DIRECTIVE token*, the analysis's 4 MiB shapes:
      - blank lead, 318,915 directives: 3.3 ms, the first run in the process (465 s under U18 (b));
      - the T041-R2 shape, `%YAML 1.2`, 253,258 directives: 0.08 ms (323 s);
      - a comment first: 0.08 ms;
      - a second document after `...`: 0.09 ms;
      - P36c behind `%YAML 1.2`: 13.9 ms;
      - T030-R2 function 6's document: 0.35 ms unoptimised;
    - *depth stops*: `x: ` + 4 MiB of `[` 1.5-2.1 ms, `--- ` + 4 MiB of `[` 1.4 ms, 4 MiB of `- ` 0.09 ms;
    - *full scans of admitted 4 MiB documents*:
      - lines of 128 compact `?`: 135 ms;
      - a flow sequence of one-letter scalars: 216 ms;
      - `k: v` lines: 176 ms;
      - `k: [!!a,…]`: 106 ms;
      - one plain scalar: 29 ms;
      - the slowest found, content held at flow depth 127 (`x: ` + 127 `[`, then `a,` repeated, then 127 `]`):
        1.10 s. On the same document the events pass took 1.11 s and `yaml_serde` 1.56 s.

    Memory, each bounded by a constant at the stop rules:
    - libyaml's input buffers;
    - the tokens the scanner holds back while a simple key is unresolved. A simple key goes stale at the end of its
      line or 1,024 characters on;
    - the simple-key and indentation stacks, at most 129 entries each;
    - one token's handle and prefix at a time.

    The process peak with the scan alone was 6.4-6.7 MB on every 4 MiB shape, the document included. An admitted
    YAML-led document is now scanned by libyaml three times: by the scan, by the events pass and by `yaml_serde`'s
    loader. T041-R2 measures the leftover figures with all three.
  - **Outcomes that change** (compared with U18 (b)):
    - *Same outcome and detail, now fast*: every `%TAG` behind an evading first line is refused in milliseconds, not
      after the duplicate check.
    - *Detail changes, still `Unparseable`*:
      - a directive in the second document behind an earlier alias refusal now gives `"%TAG directive"`, not the
        budget's detail (`laughs()` + `...` + `tag()` + `---\nb: 1\n`, T030-R2 function 3). The same holds behind a
        depth refusal that the token count does not reach (depth from the parser's own start events);
      - a column-0 directive that libyaml's parser would reject as misplaced now gives `"%TAG directive"`, not
        libyaml's error. An example is a directive inside a multi-line flow collection in a YAML-led document,
        `k: [a,\n%TAG …\n]\n` (planner probe; a document whose first byte is `[` goes to `serde_json` only).
    - *Unchanged*:
      - a directive in a third document;
      - `\u{FEFF}%TAG …`;
      - the C4 guard, `%TAG` text in block-scalar content or a comment;
      - `deep()` + `...` + `tag()` (`"nesting deeper than 128"`, depth stop);
      - `--- |\ntext\n` + `tag()` + `---\nb: 1\n`. Here libyaml's scanner reads the `%TAG` line as a continuation of
        the plain scalar `text`, so no directive token exists. The scan stops at the scanner error "mapping values are
        not allowed in this context" at the prefix's final `:`, and `yaml_serde` still gives "more than one document"
        (planner probe).
  - **Two-documents scope (analysis U19 task 3), accepted by the operator with U19 (a).** `yaml_serde` replays the
    first document. It then loads the second in full and replays nothing from it, and never pulls a third (`de.rs`
    L127-147). `yaml_parser_parse_document_end` (`src/parser.rs` L376-379) empties the tag stack between documents.
    The second document's `anchors` and `aliases` maps are fresh (`loader.rs` L59-115). Its scalar values and anchor
    names grow linearly, the `%TAG` refusal covers its tag copies, and its aliases resolve to ids only. Depth in it
    adds no cost hazard, and checking it is harmless. So the alias budget counts the first document only, and the
    scan, the depth check and the backstop cover the first two documents. The analysis's one exception, the duplicate
    check before the second document's DOCUMENT-START, is what the scan now removes.
  - **Tests.** T030-R2 function 6 (new) is the evading shape: one `\n`, then 8,192 `%TAG` lines with distinct
    handles. It asserts exactly `"%TAG directive"` first, then a fixed wall-time bound with a wide margin (tasks.md
    T030-R2 item 6). Function 3's `laughs()` + `...` + `tag()` case expects `"%TAG directive"`. Every `%TAG` case of
    function 2 is now refused by the scan, with the detail unchanged. T041-R2 measures the analysis's 4 MiB shapes as
    refusals.
- **Precedence** (§ R2-01, Order of checks; U19 (a)): a `%TAG` directive token that the token scan reaches decides
  first. The scan reaches every one before the second document's `---`, unless 129 collections opened by tokens are
  still open before it or a scanner error comes first. Then, within the events pass, a refusal happens at one event:
  the 129th open collection's start, the alias that takes a total over its cap or meets an `Open` slot, the anchor
  that overwrites a used slot, or (the unreachable backstop) a DOCUMENT-START with a `%TAG` directive. The earliest of
  these decides. A libyaml error or an unknown alias in the first document before any of them leaves the document to
  `yaml_serde` (its detail, as today). JSON-led documents are unaffected: they skip both passes, and JSON has neither
  aliases nor directives.
  A refusal stays a final mismatch (data-model.md § Actual).
- **Served bundle with aliases (analysis I16, resolved by the revision)**: nothing in this repository shows how the
  service serialises the document it serves at `/api/v1/openapi.yaml` (JSON, alias-free YAML, or YAML dumped with
  aliases on, as the example files suggest). Under (b) all three are checked as usual; a served document is refused
  for its aliases only when they expand past 6,291,456 events, more than the densest alias-free document within the
  4 MiB size cap holds, or past 4,194,304 replayed scalar bytes, as much as such a document holds itself; PyYAML never
  reuses an anchor name, so the reused-name check does not touch its output. No confirmation from the operator is
  needed before phase 3 is approved.

### Phase 4 operator decisions OP-01 and OP-02

On phase 4 review round 1 finding R1-01 (blocking) and note N-02 (`reviews/phase-4/round-1.md`), decided in the
operator round, phase 4 review round 2 (`reviews/phase-4/round-2.md`, OP-01 and OP-02, both blocking; tasks.md
phase 4, § Review round 2 fixes). The artifacts call them phase 4 OP-01 and phase 4 OP-02, and phase 2 round 2's
decisions of the same IDs (`reviews/phase-2/round-2.md`: the caller fix commit and the `SupervisorConfig` question)
phase 2 OP-01 and phase 2 OP-02; the IDs are the operator's and stay as recorded (analysis I28). Decided by the
operator, 2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck,
"R1-01 option A, plus the phase 3 docs ride-along, yes". R1-01 is a design conflict, not an implementer slip: T045,
T048 and data-model.md § "Fake-service locator" made the locator refuse a fake older than any file under `src/` or
`examples/`, but cargo relinks the fake only when one of its own inputs changes, so an edit to a file the fake does
not compile (R1-01's probe: one comment line in `examples/leftover_parse.rs`, or a non-source `src/notes/README.txt`)
left every run that launches the fake refused, with no remedy that clears it, and N-02 found the fake's real inputs
outside `src/` and `examples/` never compared.

- **Phase 4 OP-01, option A: the locator compares the fake with the dep-info file cargo writes beside it.**
  - **Rule.** Beside the fake, `<target>/<profile>/examples/studio-fake-service`, cargo writes the dep-info file
    `<target>/<profile>/examples/studio-fake-service.d`, which lists the inputs it compiled the fake from (on this
    tree: the files under `src/` the crate compiles, `examples/studio-fake-service/main.rs`,
    `examples/support/claims.rs`, `contracts/fixtures/mission-status.openapi.json`,
    `contracts/fixtures/mission-status.routes.json` and `crates/studio-stub/src/lib.rs`, round 1 R1-01 and N-02). The
    locator refuses, in this order, each refusal naming the path it is about: a missing fake (names the fake); a
    missing dep-info file, which makes the fake stale (names the dep-info file); a dep-info file it cannot read (names
    the dep-info file); a fake older than any file the dep-info file lists (names that file). It accepts the fake
    otherwise. Every refusal names the build command, `cargo build -p studio-core --examples` (the crate-scoped form of
    the decision's `cargo build --examples`; the locator, the README and the quickstart already name it), and that
    command clears it whenever the examples build succeeds: cargo rebuilds and relinks the fake exactly when a file
    its dep-info lists has changed, and the examples build writes the dep-info file. The one case where the build does
    not succeed is a listed input deleted since the build but still referenced: the examples build itself then fails
    and names that input (cargo's "couldn't read"), until the reference goes too (analysis I31). T053-R2's probe shows
    each refusal it makes cleared by that command.
  - **Reading the dep-info file.** It "cannot be read" when it cannot be opened or read as UTF-8 text, or when it holds
    no rule line `<target>: <inputs>` with at least one input (an empty file, say). Lines that start with `#` are
    skipped; a line that ends in `\` continues on the next; the target is split from its inputs at the first `: `, or
    at a `:` that ends the line, so a Windows drive letter is not taken for the separator; inputs are separated by
    unescaped spaces, and `\ ` is a space inside a path (cargo escapes spaces so). The inputs of every rule line count.
    A listed file the locator cannot read the time of (deleted since the build, say) counts as newer than the fake:
    refused, naming it. Once nothing references it, the examples build succeeds and its rewritten dep-info file no
    longer lists it; while something still references it, the examples build itself fails, naming it, so the build
    command clears this refusal only once that build succeeds (analysis I31). A directory at the dep-info path is not
    a state cargo leaves, so the "clears it whenever the examples build succeeds" above does not cover it and no test
    case builds it
    (analysis U20; T045-R2 case 3 tests a missing, an empty, a comment-only and a non-UTF-8 dep-info file).
  - **No longer compared.** Any file the dep-info file does not list: `examples/leftover_parse.rs` and any other
    example, a non-source file under `src/`, and `tests/` (as before). Cargo does not rebuild the fake for such a
    change, so the old rule's refusal there had no remedy (R1-01).
  - **Now compared.** N-02's inputs, `contracts/fixtures/mission-status.openapi.json`,
    `contracts/fixtures/mission-status.routes.json` and `crates/studio-stub/src/lib.rs`: a filtered run after a change
    to one of them is refused until the examples are rebuilt.
  - **Known limits that stay.** `Cargo.toml` and `Cargo.lock` are not in the dep-info file, so a manifest- or
    lockfile-only change is still not compared (operator decision (a) on analysis I1, unchanged; research.md R10).
    The listed paths are used as cargo writes them, absolute, because the workspace sets no `build.dep-info-basedir`;
    such a setting would make them relative, which the locator does not support (research.md R10).
  - **Signature.** `check_fake_service(fake: &Path) -> Result<(), String>`, the dep-info path derived from `fake`
    (`fake.with_extension("d")`, which also gives `studio-fake-service.d` for a `.exe`). The `crate_dir` parameter
    goes; T048-R2 changes the one call line in `Layout::check` of `tests/packaging.rs` to match, and nothing else in
    that file after T045-R2's red commit.
  - **Why A.** R1-01's other candidate, narrowing the trees to `src/`, `examples/studio-fake-service/` and
    `examples/support/`, still refuses for a non-source file under `src/` and still misses N-02's inputs. The
    dep-info file is cargo's own record, so the locator and cargo's rebuild decision read the same inputs.
- **Phase 4 OP-02: the phase 3 docs touch-up rides along with phase 4.** Phase 3 review round 3's notes R3-01 and R3-02
  (`reviews/phase-3/round-3.md`), deferred at the phase 3 accept, become phase 4 docs work: the crate README's known
  limit and research.md R11 give a peak of about 0.9 GB (833 to 965 MB measured: 4 MiB at flow depth 126 of implicit
  pairs `a: b,` 833 MB and of explicit keys `? a,` 965 MB, both parsed, in release through `digest_of`, phase 3
  review round 3) for admitted alias-free 4 MiB documents, beside the about 0.5 GB of the largest admitted alias
  expansions, and the worst case (content held at flow depth 127, 6.33 s worst of 5 in release) as a range by machine
  of about 5.8 to 6.8 s (round 3: single release runs of 5.81, 6.60 and 6.76 s on the reviewer's machine). The figures
  are already measured, so no fresh measurement is asked; research.md R11 carries them (planner), T051-R2 the README.
  Docs only: no behaviour change and no red test (the fix note says so).
- **Points the planner settled within phase 4 OP-01 and OP-02** (for the re-approval gate):
  1. The refusal names the crate-scoped `cargo build -p studio-core --examples`, the command the locator, the README
     and the quickstart already name, for the decision's `cargo build --examples`.
  2. A listed file whose time cannot be read (deleted since the build) counts as newer than the fake. The same
     command clears that refusal whenever the examples build succeeds; while the deleted file is still referenced,
     the build itself fails and names it (analysis I31). The operator's "always clears it" (phase 4 review round 2)
     concerns the unreadable dep-info file and holds as stated.
  3. The crate README edits go to the implementer in the fix round (T051-R2), not to the planner before re-analysis
     as the decision record has it ("planner-pim amends tasks, data-model, R10 and the README"): the planner's scope
     (`tooling/speckit/bin/scope-check.sh`, role `planner`) covers the feature's spec directory only and cannot write
     `crates/`. The outcome is the same text, and the next phase 4 review round checks it (analysis I29).

## Risks

- **Example target and filtered runs**: `cargo test -p studio-core --test x` does not build examples. The locator is
  valid only after an example build at the same revision: it panics when the fake is missing, when the dep-info file
  cargo writes beside it is missing or cannot be read, and when the fake is older than any file that dep-info file
  lists (stale), with a message naming `cargo build -p studio-core --examples`, which clears each of them whenever the examples build succeeds (R10;
  § Phase 4 operator decisions OP-01 and OP-02, phase 4 OP-01). CI runs the full `cargo test --workspace`, which builds them. The
  quickstart builds the examples and the test executable before every filtered loop. Recorded in the crate README's
  Testing section.
- **Manifest-only changes are not detected (known limit, operator decision (a) on analysis I1)**: the locator does
  not compare the fake with the crate's `Cargo.toml` or the workspace `Cargo.lock`. Cargo does not always relink the
  example after a manifest- or lockfile-only change, so a refusal there would have no working remedy. A filtered run
  after such a change can use a fake built before it; the full `cargo test --workspace` (CI) rebuilds the examples
  and is not affected. Recorded in R10 and the crate README's Testing section.
- **Red-evidence tooling (analysis C1)**: without mission 014, `tdd-check.sh` reports every phase `fail`, because
  the final tests do not build on the phase base (exit 2). Implementation does not start until mission 014 is on
  `main` and merged in (§ Phases, Precondition). Mission 014 counts a base build error per test binary and only in a
  binary that fails on the scaffold, refuses an error without a code, and counts an error in `tests/common/` against
  every binary that includes it, so an edit to an existing test file that does not build on the base still gives
  `fail` (phase 2 round 1 R1-01): such edits use API the base already has (phase 2 OP-01, D1), phase 3 edits no existing test
  (D2), and phase 4 keeps the claim code test-side and includes no file the base lacks (D3; a `#[path]` include of a
  missing file gives rustc's code-less "couldn't read" error, analysis I8). In phase 4 the base and scaffold checks
  overlay HEAD's test-side helpers (`tests/common/mod.rs`: locator staleness check (from the review round 2 fix round,
  the dep-info rule of phase 4 OP-01), scratch names;
  `tests/common/claims.rs`: claim and scratch-directory functions), so they cannot show those cases red; the red
  commit does, and the phase 4 evidence records the red-to-HEAD diff of the phase's test files for review (analysis
  C2).
- **Hidden seams** (`SupervisorHooks`: ownership probe, spawn fault injector, passed through the hidden
  `spawn_supervisor_with_hooks`, D2): `#[doc(hidden)]`; `SupervisorHooks::default()` is the production behaviour
  (procfs scan on Linux, "cannot tell" elsewhere; no injected fault, so every spawn goes through the spawner thread),
  and `spawn_supervisor` (so the facade) uses it. Covered behaviourally: the existing
  foreign-listener (`NotOwned`) and supervision tests run with the defaults and so exercise the real scan and spawner.
  No identity test (closures cannot be compared, and fn-pointer comparison fails the clippy gate).
- **Hint value reuse**: hosts cannot tell a panic from a missing service by the hint string alone; they can by
  `CoreStatus::degraded`. A distinct string would be a contract change for a later mission if the hosts need it.
  Recorded in the crate README's Known limits.
- **Leftover parse thread** (R6, SPEC-1-10): a parse that outlives its deadline keeps one blocking-pool thread busy,
  and dropping the host's runtime waits for it. The checks before `yaml_serde` bound that work for every document it
  sees, refusing it as `Actual::Unparseable` (§ Operator decisions R2-01 and R2-02, Order of checks; U18 (b), U19 (a)).
  First, the token scan refuses any `%TAG` directive in the first two documents, at its token, before libyaml's parser
  processes a directive (detail `"%TAG directive"`; R2-02, U16 (refuse every `%TAG`), U19 (a)). Then the events pass
  refuses, at the first such event in stream order:
  - collection depth above 128, counted on libyaml's start and end events over the first two documents (detail
    `"nesting deeper than 128"`; `parse_bound` cases 2 and 3; PLAN-RUST-HOST-1-001 (a), real depth since U18 (b));
  - alias expansion over `ALIAS_EXPANSION_CAP` = 6,291,456 libyaml node events (detail
    `"alias expansion over 6291456 events"`) or over `ALIAS_EXPANSION_BYTE_CAP` = 4,194,304 replayed scalar bytes
    (detail `"alias expansion over 4194304 bytes"`);
  - an alias rebound through a reused anchor name (detail `"alias expansion through a reused anchor name"`) (R2-01
    (b) refined and weighted, U15 (a), I23).

  An admitted document therefore has at most 128 levels of nesting in every event `yaml_serde` loads. It makes
  `yaml_serde` handle at most its own events plus 6,291,456 replayed ones, about as many as the densest alias-free
  4 MiB document holds, and copy at most 4 MiB of replayed scalar bytes, about as many as its own scalars hold. With
  `%TAG` refused before any node event, libyaml's per-node tag copies are at most 18 bytes more than the tag text the
  document holds (only the default `!` and `!!` prefixes remain, R2-02), so they grow linearly with the document too.
  The one shape that was neither nesting nor alias (analysis U16: 334 kB reached 2.05 GB, 4 MiB aborted the host)
  builds no node. **Correction (analysis U18)**: the textual counter's bound of "about 8 Ki" real nesting within 4 MiB
  never held. Its scalar tracking departed from libyaml (P38-P41), so admitted documents nested without bound: 128 KiB
  took 51-53 s and 4 MiB ran past 60 s. Since U18 (b) the bound is 128 real levels. So the slowest admitted document
  is either a nesting shape at depth 128 or one of the largest expansions the budget admits (the event shape with
  empty items, the byte shape with one-letter items). T041-R2 measures them, with the densest default-handle tag shape
  (`k: [` + `!!a,` × n + `a]`, which must parse) as a check of the linear claim. The crate README's Known limits and
  R11 record the largest, without listing aliases or `%TAG` as unbounded. **`%TAG` duplicate check (analysis U19)**:
  under U18 (b) a `%TAG` behind an evading first line was refused only after libyaml's quadratic duplicate check,
  465 s at 4 MiB in release. Since U19 (a) the token scan refuses at the first directive token, before the parser runs
  that check (planner probe: every 4 MiB shape of the analysis refused within 3.3 ms). All three libyaml scans of an
  admitted document now count towards the leftover parse: the token scan, the events pass and `yaml_serde`'s loader.
  For content held at flow depth 127 the planner probe gave 1.10 s, 1.11 s and 1.56 s in release, about 3.8 s in all.
  T041-R2 measures the leftover figures with the scan included.
- **Events pass and token scan cost** (R2-01 refined, U18 (b), U19 (a)): every YAML-led document is now scanned by
  libyaml three times, by the token scan, by the events pass and by `yaml_serde`'s loader, inside the same parse
  deadline. Without `%TAG` directives both extra scans are linear (about 0.26 s for the events pass on 4 MiB in
  release; 0.03-0.22 s for the token scan on the 4 MiB shapes measured, 1.10 s for content held at flow depth 127,
  planner probe), because a node's tag copy is then at most 18 bytes longer than its own text. The token scan stops
  at the 129th open collection token, so it never grows libyaml's simple-key walk past 129 slots: without that stop,
  `x: ` + 64 KiB of `[` took 7.5 s and 4 MiB ran past 10 minutes (U19 bullet). Each pass stops at its first refusal,
  so a deep document costs only the bytes before its 129th collection (planner probe: 1.5-2.1 ms for `x: ` + 4 MiB of
  `[`). A `%TAG` directive is refused at its token, before libyaml's parser compares any handles or makes any tag copy.
  The alias pass as first planned, which read on, ran for more than 60 s on analysis P36c; the U18 (b) events pass,
  behind an evaded early-out, spent 465 s in the duplicate check (analysis U19). The second document is scanned too,
  linearly. The deadline still cuts the whole parse off, so a start never waits past its budget for it;
  `parse_bound` case 4 only gets slower to parse, which it requires anyway. T041-R2 re-measures the nesting shapes
  with both passes included.
- **Unsafe wrapper over libyaml-rs** (R2-01 refined, analysis L16, L17; the token scan of U19 (a) in the same
  submodule): libyaml-rs (libyaml transpiled to Rust, no
  foreign code) has no safe API, so `contract.rs` gains `unsafe` calls. They are confined to one private submodule
  modelled on `yaml_serde`'s own wrapper (§ Operator decisions R2-01 and R2-02, Unsafe code), under
  `#![deny(clippy::undocumented_unsafe_blocks)]` and `#![deny(unsafe_op_in_unsafe_fn)]` (analysis L17), so the
  clippy gate refuses an `unsafe` block without a `// SAFETY:` comment there and rustc refuses an unsafe operation
  in an `unsafe fn` outside such a block; every existing `parse_bound` case plus T030-R2 runs through it. What the
  lints cannot check (each parser never moves, every event and every token is deleted on every early return, `Drop`
  deletes each parser) is a phase review focus that T042-R2's fix note names.
- **Retry drain window** (R5): a retry that lands between the drain and the publish of `Stopped` is honoured;
  accepted by the operator (PLAN-CORRECTNESS-1-006 (a)). This is narrower than the letter of FR-006's first
  sentence; spec.md stays as approved, and the window is recorded here, in R5 and beside FR-006's coverage in
  tasks.md (T029, Traceability), where it is noted as not tested (analysis I3).
- **Duplicated claim code** (D3): `tests/common/claims.rs` and `examples/support/claims.rs` hold the same code;
  `packaging.rs` asserts they are byte-identical and T047 edits both at once, so they cannot drift unnoticed.
- **Cross-user port claims** (SPEC-3-02): each user has their own claim directory, so two users on one machine can
  race for the same port; documented in the crate README's Testing section.
- **Timing under load**: repeat and timing evidence is taken alongside the full gate (quickstart); R11 records each
  assertion's measured worst case against its threshold.
- **Unverified targets**: macOS and Windows are not built by this mission (Technical Context).

## Complexity Tracking

No constitution violations to justify.
