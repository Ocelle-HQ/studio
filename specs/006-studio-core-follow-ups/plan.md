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

**Binding constraint (operator spec gate, SPEC-3-01)**: the pass-through's refusal precedes classification. Any target
`forward()` refuses, for any reason including an `http::Uri` parse failure, classifies as no match (research R1).

## Technical Context

**Language/Version**: Rust 1.98.1 (`rust-toolchain.toml`), edition 2021

**Primary Dependencies**: tokio 1.54.1, hyper 1.13.0, http (via hyper), serde_json, yaml_serde, sha2, libc (all
existing exact pins); **no new dependency**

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

**Scale/Scope**: about 15 source files in one crate; 11 `loopback` calls (9 in the core's integration tests, 1 unit
test in `endpoint.rs`, 1 production caller: `TryFrom<SocketAddr>` in `endpoint.rs`) and 2 doc-comment mentions
(`endpoint.rs`, `status.rs`), none in `crates/studio-stub` or `apps/` (R9); about 30 new tests

**Semver**: **major** — FR-011 changes `ServiceEndpoint::loopback`'s signature (operator answer to SPEC-1-04). All
other documented items are additive (minor). This supersedes the approved triage record's `semver: minor` (SPEC-2-05);
the PR states it. The `#[doc(hidden)]` test seams (`SupervisorConfig::hooks`, `routes::all_operations`) are not part
of the documented API and are exempt from semver; adding the `hooks` field breaks struct literals of the hidden
`SupervisorConfig`, which is noted, not reclassified (contracts/rust-api.md).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Screens perform no I/O | n/a | No screen changes. |
| II. Host and app boundaries | pass | Everything stays inside `crates/studio-core`; no responsibility moves between core and hosts (the classifier exposes the core's table, the hosts still own their proxies). Not architectural. |
| III. Contracts stay compatible | pass | No `contracts/` change; the panic state maps to the existing `"degraded: service-missing"` hint string, so `port.ts` is untouched (R2). The contract change log is not edited (FR-003). |
| VI. Naming | pass | Post-rename names only; this mission lands after `specs/005-rust-crate-rename`. |
| VII. Public-repository hygiene | pass | Evidence redacted with `redact-sandbox-paths.sh`; no absolute paths in tests' expected output. |
| VIII. Test-first | pass | Every behaviour item (FR-001 to FR-012) has a red test in `tests/` committed alone before its fix; new or changed public API makes the red test fail to compile, which counts (FR-017). FR-013 to FR-016 carry the evidence FR-017 names. Repeat and timing evidence is taken under load, alongside the full gate, not on an idle machine (quickstart, R11); non-Linux targets are stated as not verified rather than claimed (Technical Context). Edits to existing tests are mechanical only (edited, not weakened): the `loopback` callers take the `Result` (FR-011), two `SupervisorConfig` literals in `tests/supervision.rs` gain `hooks: SupervisorHooks::default()`, and phase 4 changes where the locator finds the fake. No `tdd-exempt.md` is planned: every new test, including the classifier's table checks (through the hidden `routes::all_operations`), lives in `tests/`. If a phase does need one it records kind `rust-inline` and the reason. |
| IX. Independent review | pass | Each phase is reviewed by `reviewer-renata`; tasks are profile-neutral (implementer chosen by `route-implementer.mjs`, #52). |
| X. Signed-off commits | pass | All commits `-s`, conventional subjects. |

Re-check after Phase 1 design: unchanged, all pass. Re-checked after squad round 1 fixes: still all pass (VIII row
updated).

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
README.md                         # root; core section (`### Kitty core` before the 005 rename): RouteMatch in the
                                  # wildcard list, hint row for a supervisor panic, classify entry (phase 1); broken-pin
                                  # paragraph, stream-generation entry (phase 2); entries link to the crate README
crates/studio-core/
├── Cargo.toml                    # [[bin]] studio-fake-service → [[example]] (phase 4)
├── README.md                     # new (phase 1), sections listed below
├── src/
│   ├── lib.rs                    # re-exports: classify, RouteMatch; crate docs (FR-003)
│   ├── routes.rs                 # classify (FR-001); #[doc(hidden)] all_operations (table checks from tests/)
│   ├── forward.rs                # pass_through_accepts extracted, behaviour unchanged (FR-001)
│   ├── contract.rs               # Digest::is_unavailable, Actual::PinUnreadable, BOM strip, nesting pre-pass,
│   │                             # parse deadline → Transport(Timeout) (FR-002/003/007)
│   ├── facade.rs                 # unreadable_pin uses PinUnreadable (FR-003); hooks: SupervisorHooks::default()
│   ├── sse.rs                    # ChangeStream endpoint/generation (FR-004)
│   ├── status.rs                 # DegradedReason::SupervisorPanicked, hint (FR-005)
│   ├── endpoint.rs               # loopback -> Result (FR-011); TryFrom<SocketAddr> via a private constructor
│   └── supervisor/
│       ├── mod.rs                # watcher + LastStatus (FR-005), drain (FR-006), pin mapping (FR-010), sync exit
│       │                         # guard then async owner check (FR-008), spawn retry (FR-009), SupervisorHooks
│       └── spawner.rs            # unchanged; every real spawn still goes through the spawner thread
├── examples/
│   ├── studio-fake-service/main.rs   # moved from src/bin (FR-013); no per-launch logs (FR-015)
│   └── support/claims.rs             # moved from tests/common (FR-014); per-user dir, check_claim_dir (FR-012)
└── tests/
    ├── common/mod.rs             # create_fresh scratch dirs (FR-012); fake-service locator with staleness check
    ├── supervision.rs            # existing; two SupervisorConfig literals gain hooks: SupervisorHooks::default()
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
  first, and the locator refuses a missing or stale fake; the per-user claim directory
  (`<tmp>/studio-core-test-ports-<euid>`) and the cross-user limit (SPEC-3-02).
- **Known limits** (phases 1 and 3): the hint value shared by a panic and a missing service (phase 1); the leftover
  parse after a deadline (R6) with its measured worst case from R11 and the note that dropping the host's runtime
  waits for it (phase 3).

**Structure Decision**: one crate, existing layout. Test files are named by requirement so review can trace them;
the implementer may merge small ones into existing files if a reviewer can still find each requirement's tests.

**References to the issue**: new code comments, the crate README and the root README cite "Studio #31", never a bare
"#31": `scripts/hygiene/legacy-refs.mjs` rewrites bare legacy numbers in the code files it covers (it lists
`forward.rs`, which phase 1 edits).

## Phases

Each phase is one unit of `/speckit-story-implement` with its own review. Red tests first, committed alone, then the
change. Tasks stay profile-neutral.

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
   stream generation, `loopback` returning `Result` with all 11 calls and the production caller in `TryFrom<SocketAddr>`
   moved to a private infallible constructor, crate README "Handling contract mismatches" and stream-generation
   guidance, crate docs, root README broken-pin paragraph and stream-generation entry.
   Paths: `crates/studio-core/src/{contract.rs,facade.rs,sse.rs,endpoint.rs,status.rs,lib.rs,supervisor/mod.rs}`,
   `crates/studio-core/README.md`, `README.md`, the integration tests that call `loopback`,
   `crates/studio-core/tests/{pin_unreadable.rs,stream_generation.rs,endpoint_port_zero.rs}` (new).
3. **Phase 3 — robustness (P2; FR-006, FR-007, FR-008, FR-009)**: `SupervisorHooks` (ownership probe, spawn fault
   injector) with the mechanical `hooks: SupervisorHooks::default()` edits to `src/facade.rs` and the two literals in
   `tests/supervision.rs`, landed in a no-behaviour commit before the FR-008/FR-009 red commits (recommended, not
   required); retry drain with the gated-discovery test; parse bound (BOM strip, nesting pre-pass, deadline as
   transport timeout); ownership scan in `spawn_blocking` behind the sync exit guard; transient spawn retry. Docs: the
   crate README's known limit for the leftover parse, with R11's measured worst case.
   Paths: `crates/studio-core/src/{contract.rs,facade.rs,supervisor/mod.rs}`, `crates/studio-core/README.md`,
   `crates/studio-core/tests/supervision.rs`, `crates/studio-core/tests/{retry_drain.rs,parse_bound.rs,
   owner_scan_blocking.rs,spawn_transient.rs}` (new), `specs/006-studio-core-follow-ups/research.md` (R11 values).
4. **Phase 4 — tests and packaging (P3; FR-012 to FR-016)**: scratch directories (`create_fresh`) and the per-user
   claim directory (`check_claim_dir`), fake service as an example, support module layout, no per-launch logs,
   readiness-race integration tests; crate README "Testing" section.
   Paths: `crates/studio-core/Cargo.toml`, `crates/studio-core/src/bin/studio-fake-service.rs` →
   `crates/studio-core/examples/studio-fake-service/main.rs` (rename), `crates/studio-core/tests/common/claims.rs` →
   `crates/studio-core/examples/support/claims.rs` (rename), `crates/studio-core/tests/common/mod.rs`,
   `crates/studio-core/README.md`, `crates/studio-core/tests/{test_dirs.rs,packaging.rs,readiness_race.rs}` (new),
   `specs/006-studio-core-follow-ups/research.md` (R11 values).

Phases are sequential: phase 4 moves the fake service, which phases 1–3's integration tests already use through the
locator helper introduced in phase 1 (so phase 4 only changes where the helper looks and adds its staleness check).

## Risks

- **Example target and filtered runs**: `cargo test -p studio-core --test x` does not build examples. The locator is
  valid only after an example build at the same revision: it panics when the fake is missing, and when the fake is
  older than any file under the crate's `src/` or `examples/` (stale), with a message naming
  `cargo build -p studio-core --examples` (R10). CI runs the full `cargo test --workspace`, which builds them. The
  quickstart builds the examples and the test executable before every filtered loop. Recorded in the crate README's
  Testing section.
- **Hidden seams** (`SupervisorConfig::hooks: SupervisorHooks`: ownership probe, spawn fault injector):
  `#[doc(hidden)]`; `SupervisorHooks::default()` is the production behaviour (procfs scan on Linux, "cannot tell"
  elsewhere; no injected fault, so every spawn goes through the spawner thread). Covered behaviourally: the existing
  foreign-listener (`NotOwned`) and supervision tests run with the defaults and so exercise the real scan and spawner.
  No identity test (closures cannot be compared, and fn-pointer comparison fails the clippy gate).
- **Hint value reuse**: hosts cannot tell a panic from a missing service by the hint string alone; they can by
  `CoreStatus::degraded`. A distinct string would be a contract change for a later mission if the hosts need it.
  Recorded in the crate README's Known limits.
- **Leftover parse thread** (R6): a parse that outlives its deadline keeps one blocking-pool thread busy, and
  dropping the host's runtime waits for it. The nesting pre-pass bounds that work for every document shape; the
  measured worst case (R11) is recorded in the crate README's Known limits.
- **Retry drain window** (R5): a retry that lands between the drain and the publish of `Stopped` is honoured;
  accepted by the operator (PLAN-CORRECTNESS-1-006 (a)).
- **Cross-user port claims** (SPEC-3-02): each user has their own claim directory, so two users on one machine can
  race for the same port; documented in the crate README's Testing section.
- **Timing under load**: repeat and timing evidence is taken alongside the full gate (quickstart); R11 records each
  assertion's measured worst case against its threshold.
- **Unverified targets**: macOS and Windows are not built by this mission (Technical Context).

## Complexity Tracking

No constitution violations to justify.
