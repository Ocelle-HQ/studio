# Implementation Plan: studio-core follow-ups (#31)

**Branch**: `claude/w1-design-rust-006-core` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/006-studio-core-follow-ups/spec.md` (spec gate approved by the operator,
2026-12-21, with SPEC-3-01 carried into this plan as a binding constraint).

## Summary

Fifteen follow-ups of #31 in `crates/studio-core` (after the rename, `specs/005-rust-crate-rename`), in four phases:
the host-facing API first (route classification, terminal status after a supervisor panic), then the remaining API
(pin unreadable, stream generation, loopback refusing port 0), then robustness (retry drain, parse bound, ownership
scan off the worker, transient spawn retry), then test and packaging hygiene. Design decisions are in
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

**Target Platform**: Linux (CI), macOS and Windows compile targets; the ownership scan is Linux-only

**Project Type**: library crate used by two host applications (#20 desktop, #21 dashboard)

**Performance Goals**: SC-002 terminal state ≤ 1 s; SC-003 pathological document fails within budget + 100 ms;
SC-004 timer lateness ≤ 50 ms during the scan

**Constraints**: no change to the contract (`contracts/`), to the `ConnectionState` strings (constitution III), or to
`forward()`'s observable behaviour; `publish = false`

**Scale/Scope**: about 15 source files in one crate, 13 `loopback` call sites, about 25 new tests

**Semver**: **major** — FR-011 changes `ServiceEndpoint::loopback`'s signature (operator answer to SPEC-1-04). All
other items are additive (minor). This supersedes the approved triage record's `semver: minor` (SPEC-2-05); the PR
states it.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Screens perform no I/O | n/a | No screen changes. |
| II. Host and app boundaries | pass | Everything stays inside `crates/studio-core`; no responsibility moves between core and hosts (the classifier exposes the core's table, the hosts still own their proxies). Not architectural. |
| III. Contracts stay compatible | pass | No `contracts/` change; the panic state maps to the existing `"degraded: service-missing"` hint string, so `port.ts` is untouched (R2). The contract change log is not edited (FR-003). |
| VI. Naming | pass | Post-rename names only; this mission lands after `specs/005-rust-crate-rename`. |
| VII. Public-repository hygiene | pass | Evidence redacted with `redact-sandbox-paths.sh`; no absolute paths in tests' expected output. |
| VIII. Test-first | pass | Every behaviour item (FR-001 to FR-012) has a red test in `tests/` committed alone before its fix; new or changed public API makes the red test fail to compile, which counts (FR-017). FR-013 to FR-016 carry the evidence FR-017 names. No `tdd-exempt.md` is planned; if a phase needs one it records kind `rust-inline` and the reason. |
| IX. Independent review | pass | Each phase is reviewed by `reviewer-renata`; tasks are profile-neutral (implementer chosen by `route-implementer.mjs`, #52). |
| X. Signed-off commits | pass | All commits `-s`, conventional subjects. |

Re-check after Phase 1 design: unchanged, all pass.

## Project Structure

### Documentation (this feature)

```text
specs/006-studio-core-follow-ups/
├── spec.md
├── plan.md              # this file
├── research.md          # decisions R1–R10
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
crates/studio-core/
├── Cargo.toml                    # [[bin]] studio-fake-service → [[example]]
├── README.md                     # new: handling contract mismatches (FR-003)
├── src/
│   ├── lib.rs                    # re-exports: classify, RouteMatch; crate docs (FR-003)
│   ├── routes.rs                 # classify (FR-001)
│   ├── forward.rs                # pass_through_accepts extracted, behaviour unchanged (FR-001)
│   ├── contract.rs               # Digest::is_unavailable, Actual::PinUnreadable, parse bound (FR-002/003/007)
│   ├── facade.rs                 # unreadable_pin uses PinUnreadable (FR-003)
│   ├── sse.rs                    # ChangeStream endpoint/generation (FR-004)
│   ├── status.rs                 # DegradedReason::SupervisorPanicked, hint (FR-005)
│   ├── endpoint.rs               # loopback -> Result (FR-011)
│   └── supervisor/
│       ├── mod.rs                # watcher, drain, pin mapping, async owner check, spawn retry (FR-005/006/008/009/010)
│       └── spawner.rs            # unchanged API; called through the spawn hook
├── examples/
│   ├── studio-fake-service/main.rs   # moved from src/bin (FR-013); no per-launch logs (FR-015)
│   └── support/claims.rs             # moved from tests/common (FR-014); hardened (FR-012)
└── tests/
    ├── common/mod.rs             # scratch dirs hardened (FR-012); fake-service locator
    ├── routes_classify.rs        # FR-001
    ├── panic_status.rs           # FR-005
    ├── pin_unreadable.rs         # FR-002/003/010
    ├── stream_generation.rs      # FR-004
    ├── endpoint_port_zero.rs     # FR-011
    ├── retry_drain.rs            # FR-006
    ├── parse_bound.rs            # FR-007
    ├── owner_scan_blocking.rs    # FR-008
    ├── spawn_transient.rs        # FR-009
    ├── test_dirs.rs              # FR-012
    ├── packaging.rs              # FR-013/014/015 evidence checks
    └── readiness_race.rs         # FR-016
```

**Structure Decision**: one crate, existing layout. Test files are named by requirement so review can trace them;
the implementer may merge small ones into existing files if a reviewer can still find each requirement's tests.

## Phases

Each phase is one unit of `/speckit-story-implement` with its own review. Red tests first, committed alone, then the
change.

1. **Phase 1 — host-facing API (P1; FR-001, FR-005; FR-018)**: `classify` with the shared pass-through test
   (SPEC-3-01), and the panic watcher with `DegradedReason::SupervisorPanicked` and its hint value. Hosts #21 and #20
   consume these first.
2. **Phase 2 — remaining API (P2; FR-002, FR-003, FR-004, FR-010, FR-011)**: pin unreadable (facade and supervisor),
   stream generation, `loopback` returning `Result` with all callers, crate README section and crate docs.
3. **Phase 3 — robustness (P2; FR-006, FR-007, FR-008, FR-009)**: retry drain, parse bound and JSON-only shapes,
   ownership scan in `spawn_blocking` with the probe seam, transient spawn retry with the spawn seam.
4. **Phase 4 — tests and packaging (P3; FR-012 to FR-016)**: scratch and claim directories, fake service as an
   example, support module layout, no per-launch logs, readiness-race integration tests.

Phases are sequential: phase 4 moves the fake service, which phases 1–3's integration tests already use through the
locator helper introduced in phase 1 (so phase 4 only changes where the helper looks).

## Risks

- **Example target and filtered runs**: `cargo test -p studio-core --test x` does not build examples; the locator
  fails with a message naming `cargo build -p studio-core --examples`. CI runs the full `cargo test --workspace`,
  which builds them. Recorded in the crate README.
- **Hidden seams** (`SupervisorConfig` hooks for panic, ownership probe, spawn): `#[doc(hidden)]`, default to the
  production behaviour, and are covered by a test that the defaults are the production functions.
- **Hint value reuse**: hosts cannot tell a panic from a missing service by the hint string alone; they can by
  `CoreStatus::degraded`. A distinct string would be a contract change for a later mission if the hosts need it.
- **Residual parse thread** (R6): accepted and documented, bounded by `DOCUMENT_CAP`.
- **Cross-user port claims** (SPEC-3-02): two users on one machine do not share claims; documented in the crate
  README's testing section.

## Complexity Tracking

No constitution violations to justify.
