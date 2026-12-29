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
| VIII. Test-first | pass | Every behaviour item (FR-001 to FR-012) has a red test in `tests/` committed alone before its fix; new or changed public API makes the red test fail to compile, which counts (FR-017). FR-013 to FR-016 carry the evidence FR-017 names. Repeat and timing evidence is taken under load, alongside the full gate, not on an idle machine (quickstart, R11); non-Linux targets are stated as not verified rather than claimed (Technical Context). Edits to existing tests are mechanical only (edited, not weakened) and must build on the phase base, because the scaffold check passes an existing test binary and so a base build error in it is never counted as red; an error in `tests/common/` counts against every binary that includes it, and an error without a code is refused (tasks.md rule "Existing tests", OP-01, D1 to D3): the existing `loopback` callers build their endpoint through the public, fallible `ServiceEndpoint::try_from(SocketAddr)` and `endpoint_port_zero.rs` asserts through `.err()` (FR-011, T018, D1); phase 3 edits no existing test, because the hooks travel through the hidden `spawn_supervisor_with_hooks` and `SupervisorConfig` gains no field (D2); phase 4 changes `tests/common/claims.rs` and `tests/common/mod.rs` in place, using only items the base has, and includes no file the base lacks (D3). No `tdd-exempt.md` is planned: every new test, including the classifier's table checks (through the hidden `routes::all_operations`), lives in `tests/`. If a phase does need one it records kind `rust-inline` and the reason. **Conditions of this pass (analysis C1 and I11, operator decisions)**: the story tooling's check of the final tests on the phase base reports a build failure as unusable (exit 2) unless mission 014's `compileRed` accepts it, so `tdd-check.sh N` reports `pass` only (1) with mission 014 on `main` and merged in before phase 1 and one scaffold commit in every phase (§ Phases, § Risks); (2) in phase 2, after the OP-01 fix commit with D1 (the base run then has E0599 only, in the three new binaries; the phase 2 round 1 `fail` predates it); (3) in phase 3, with D2 (E0432 only, in the four new binaries); (4) in phase 4, with D3 (no base build error at all). The tasks meet each condition and their evidence tasks (T026, T042, T053) check it; until a phase's check reports `pass`, VIII rests on these conditions. Red-first itself is kept in every phase: each has a red commit that `red.sh` records. |
| IX. Independent review | pass | Each phase is reviewed by `reviewer-renata`; tasks are profile-neutral (implementer chosen by `route-implementer.mjs`, #52). |
| X. Signed-off commits | pass | All commits `-s`, conventional subjects. |

Re-check after Phase 1 design: unchanged, all pass. Re-checked after squad round 1 fixes: still all pass (VIII row
updated). Re-checked after the analysis fixes: all pass, VIII with the mission 014 caveat in its row. Re-checked
after operator decisions D1 to D3 (2026-12-29, § Operator decisions D1 to D3): all pass, VIII with the conditions in
its row (analysis I11). Re-checked after operator decisions R2-01 and R2-02 (2026-12-29, § Operator decisions R2-01
and R2-02): all pass, unchanged (the phase 3 fix round commits its red test in `tests/` before the change, VIII; no
`contracts/` change, III).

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
│   ├── contract.rs               # Digest::is_unavailable, Actual::PinUnreadable, BOM strip, pre-pass (nesting,
│   │                             # aliases, %TAG count), parse deadline → Transport(Timeout) (FR-002/003/007)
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
  first, and the locator refuses a missing fake or one older than a file under `src/` or `examples/`; the known limit
  that a `Cargo.toml`- or `Cargo.lock`-only change is not detected (R10); the per-user claim directory
  (`<tmp>/studio-core-test-ports-<euid>`) and the cross-user limit (SPEC-3-02).
- **Known limits** (phases 1 and 3): the hint value shared by a panic and a missing service (phase 1); the leftover
  parse after a deadline (R6) with its measured worst case from R11 and the note that dropping the host's runtime
  waits for it, and that documents with an alias or more than 16 `%TAG` directives are refused (phase 3).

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
   `TryFrom<SocketAddr>` so they still build on the phase base, OP-01; the new `endpoint_port_zero.rs` asserts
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
   gated-discovery test; parse bound (BOM strip, pre-pass refusing nesting above 128, any alias and more than 16
   `%TAG` directives, deadline as transport timeout; the alias and `%TAG` refusals come from phase 3 review round 2,
   § Operator decisions R2-01 and R2-02); ownership scan in
   `spawn_blocking` behind the sync exit guard; transient spawn retry. Docs: the crate README's known limit for the
   leftover parse, with R11's measured worst case.
   Paths: `crates/studio-core/src/{contract.rs,supervisor/mod.rs}`, `crates/studio-core/README.md`,
   `crates/studio-core/tests/{retry_drain.rs,parse_bound.rs,
   owner_scan_blocking.rs,spawn_transient.rs}` (new), `specs/006-studio-core-follow-ups/research.md` (R11 values).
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
   `specs/006-studio-core-follow-ups/research.md` (R11 values).

Phases are sequential: phase 4 moves the fake service, which phases 1–3's integration tests already use through the
locator helper introduced in phase 1 (so phase 4 only changes where the helper looks and adds its staleness check).

### Operator decisions D1 to D3

Operator, 2026-12-29, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, on analysis findings I8 to I13, U6,
U7 and phase 2 round 2 OP-01 / OP-02 (tasks.md Notes has the table):

- **D1 (phase 2, I9)**: `endpoint_port_zero.rs:8` becomes
  `assert_eq!(ServiceEndpoint::loopback(0).err(), Some(EndpointError::ZeroPort));` in the OP-01 fix commit (T018);
  T026's redo checks that the base log holds only coded unresolved-item errors, in new binaries only.
- **D2 (phase 3, OP-02, I10, I13), option (a)**: no `SupervisorConfig` field; `SupervisorHooks` and the hidden
  `spawn_supervisor_with_hooks` instead, `spawn_supervisor` delegating with the defaults; the existing literals and
  `src/facade.rs` unchanged; T033 removed; the new tests use `spawn_supervisor_with_hooks`.
- **D3 (phase 4, I8, U6, U7), option (a)**: the test-side `tests/common/claims.rs` keeps the claim code and gains the
  two stubs; `examples/support/claims.rs` is the example's duplicate; no test file includes a file the base lacks;
  `tests/common/mod.rs` builds fully on the base. Because `scaffold.sh` refuses test files in a scaffold, the
  test-side stubs enter with the red commit and the scaffold adds the example copy.

### Operator decisions R2-01 and R2-02

operator, 2026-12-29, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, on phase 3 review round 2 findings
R2-01 (blocking) and R2-02 (note) (`reviews/phase-3/round-2.md`; tasks.md phase 3, § Review round 2 fixes). Both
extend the linear pre-pass of PLAN-RUST-HOST-1-001 (a) (research.md R6), so that it bounds the leftover parse
(SPEC-1-10) for the two shapes besides nesting whose `yaml_serde` cost grows faster than the document:

- **R2-01, option (a): any alias is refused.** The pre-pass refuses a document that contains an alias node: a `*`
  where a node starts, outside quoted scalars, comments and block-scalar content, in block or flow context (a mapping
  value, a sequence entry, a flow entry, an explicit key, after a document marker, the `<<: *base` of a merge key).
  The name is not resolved, so an undefined alias is refused the same way. A `*` inside a plain scalar (`a*b`,
  `x: a *b`) is not an alias. Anchors (`&name`) without an alias stay admitted. It is refused as
  `Actual::Unparseable { detail: "alias node (*name)" }`, in the style of `"nesting deeper than 128"`. Reason: every
  alias makes `yaml_serde` copy its anchor, so memory grows with the square of the document: a 40 kB document reached
  4.7 GB in release, and a 100 kB one made the host process abort on an allocation failure through the production
  start path within the 10 s budget (review round 2). Options (b) (a cap on aliases, which also needs an anchor-size
  bound a linear pass cannot measure), (c) (a child process with rlimits) and (d) (narrowing US5 scenario 1 and
  SC-003) were not chosen.
- **R2-02, option (a'): at most 16 `%TAG` directives.** The pre-pass refuses a document with more than 16 `%TAG`
  directives, counted over the whole stream: a line that starts with `%TAG` at column 0, outside quoted scalars and
  block-scalar content, which is where libyaml's scanner reads a directive. The 17th refuses it as
  `Actual::Unparseable { detail: "more than 16 %TAG directives" }`, the text built from a constant
  (`MAX_TAG_DIRECTIVES = 16`) as the nesting detail is from `MAX_NESTING`. `%YAML` and reserved directives are not
  counted (`yaml_serde` already refuses a second `%YAML`, and it keeps no list of reserved ones to check against).
  **Why 16**: in YAML 1.2 (§ 6.8.2) a `%TAG` directive declares a shorthand handle for a tag prefix; each handle may be
  declared once per document, the primary `!` and secondary `!!` handles have defaults, and the specification's own
  examples declare one or two. Hand-written documents have no use for more than a few named handles, and generated
  bundles have none. The check is quadratic (each directive is compared with every earlier one): 8,000 directives
  took 0.13 s and 64,000 (1.27 MB) 12.9 s in release, a few nanoseconds per comparison, so 16 directives (120
  comparisons) cost well under a microsecond, while about 190,000 fit in 4 MiB (over a minute, extrapolated). 16
  leaves room for any realistic use at no measurable cost. Refusing every `%TAG` (option (a)) was not chosen.
- **Precedence**: the pre-pass is still one linear scan, and the first offending construct in document order decides
  the detail (nesting, alias or the 17th `%TAG`). JSON-led documents are unaffected: they skip the pre-pass, and JSON
  has neither aliases nor directives. A refusal stays a final mismatch, like a nesting refusal (data-model.md
  § Actual).
- **Open point for the operator (not decided here)**: the example files under
  `contracts/spec-kitty/mission-status/examples/` (for example `WorkPackage.canceled.yaml`) carry PyYAML-style anchors
  and aliases (`&id001`, `*id001`), so the upstream generator's YAML dumper does emit aliases when one object is
  shared. The pin is JSON and `contracts/spec-kitty/mission-status/openapi.yaml` has no alias, which agrees with the
  decision's premise, but nothing in this repository shows how the service serialises the document it serves at
  `/api/v1/openapi.yaml`. If that serialiser emitted an alias, every start check against it would end as a final
  mismatch. Confirm that the served bundle is alias-free (or served as JSON) before phase 3 is approved; the
  decision is applied here as given.

## Risks

- **Example target and filtered runs**: `cargo test -p studio-core --test x` does not build examples. The locator is
  valid only after an example build at the same revision: it panics when the fake is missing, and when the fake is
  older than any file under the crate's `src/` or `examples/` (stale), with a message naming
  `cargo build -p studio-core --examples` (R10). CI runs the full `cargo test --workspace`, which builds them. The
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
  `fail` (phase 2 round 1 R1-01): such edits use API the base already has (OP-01, D1), phase 3 edits no existing test
  (D2), and phase 4 keeps the claim code test-side and includes no file the base lacks (D3; a `#[path]` include of a
  missing file gives rustc's code-less "couldn't read" error, analysis I8). In phase 4 the base and scaffold checks
  overlay HEAD's test-side helpers (`tests/common/mod.rs`: locator staleness check, scratch names;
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
  and dropping the host's runtime waits for it. The pre-pass bounds that work for every document `yaml_serde` sees by
  refusing it as `Actual::Unparseable` on the first of: nesting above 128, counted over flow nesting, block indentation
  depth and compact same-line block indicators (`- `, `? `, `: ` on one line) (detail `"nesting deeper than 128"`;
  `parse_bound` cases 2 and 3; PLAN-RUST-HOST-1-001 (a)); any alias node (detail `"alias node (*name)"`; R2-01 (a));
  more than 16 `%TAG` directives (detail `"more than 16 %TAG directives"`; R2-02 (a')) (§ Operator decisions R2-01
  and R2-02). With aliases and directives refused, the slowest admitted 4 MiB document is a nesting shape; its
  measured worst case (R11) is recorded in the crate README's Known limits, which no longer lists aliases or `%TAG`
  as unbounded.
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
