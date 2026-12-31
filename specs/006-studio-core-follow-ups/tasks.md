---

description: "Task list for the studio-core follow-ups of Studio #31"
---

# Tasks: studio-core follow-ups (Studio #31)

**Input**: Design documents from `specs/006-studio-core-follow-ups/` (spec.md, plan.md, research.md R1–R11,
data-model.md, contracts/rust-api.md, quickstart.md, reviews/plan/round-1).

**Prerequisites**: the crate rename (`specs/005-rust-crate-rename`), op 004 (`ops/004-supervisor-exit-race`) and
mission 014 (the `tdd-check.sh` change, see Notes) are on `main`, and `main` is merged into this branch before
phase 1, so they are on the base of every phase. All paths are the post-rename ones (`crates/studio-core`,
`studio-fake-service`, `studio_core`).

**Tests**: required. Constitution VIII and FR-017: every behaviour item (FR-001 to FR-012) starts with a red test in
`crates/studio-core/tests/`, committed alone; FR-013 to FR-016 carry the evidence FR-017 names. No `tdd-exempt.md` is
planned; if a phase needs one, it records `reviews/phase-N/tdd-exempt.md` with `kind: rust-inline` and the reason.

**Organization**: four phases, exactly the plan's Phases, each one unit of implementation and review. Tasks are
profile-neutral: they assume nothing about who implements a phase.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: the user story (spec.md) the task serves; a task that serves the whole phase carries every story of it
- Every task names its files and the FR / SC it serves

## Rules that hold in every phase

- **Red before green.** Each phase opens with its red tests. A new public signature a red test needs is first added
  as a **scaffold** commit (signature only, body `unimplemented!("Studio #31: ...")` or a neutral value, no test file),
  so the red tests compile and fail on their assertions: the story tooling (`red.sh`, `tdd-check.sh`) records a red
  commit only on an assertion failure (exit 1) and treats a compile error as unusable evidence (exit 2). Every phase
  has exactly one scaffold commit (T002, T014, T028, T043), recorded with `scaffold.sh N`: with mission 014 the
  "final tests on scaffold" check is what lets the final tests' build failure on the phase base count as red (Notes).
  The red commit changes only files under `crates/studio-core/tests/` (and the feature directory). `scaffold.sh`
  refuses a scaffold commit that changes any file under `crates/*/tests/**` (`test_pathspec`), so a stub a test-side
  helper needs (in `tests/common/`) enters with the red commit, never with the scaffold (phase 4, D3).
- **Existing tests** are edited only mechanically (FR-017: edited, not weakened), and every edit to a test binary that
  exists on the phase base (including `crates/studio-core/tests/common/mod.rs`, which almost every binary includes)
  must build against the phase base's code as well as against the scaffold and HEAD (phase 2 OP-01, phase 2 OP-02, D1 to D3). Reason:
  `tdd-check.sh` check 2 compiles HEAD's changed test files against the phase base, and `story-suites.mjs`
  `compileRed` accepts a base build error only when it has an unresolved-item code (E0425, E0412, E0433, E0599,
  E0432) and its test binary fails on the scaffold (condition 3, judged per binary). An existing binary passes on the
  scaffold, so any base build error in it leaves the check at `fail`, which `verdict.sh` does not approve. Only the
  phase's new test binaries may fail to build on the base, and only with those codes; an error without a code (such
  as rustc's "couldn't read" for a `#[path]` target that is missing) is refused outright, and an error in
  `tests/common/mod.rs` or a module it includes counts against every binary that includes `common` (analysis U6). So
  the shared test modules must build fully on the phase base, and no test file may `#[path]`-include a file that is
  missing on the phase base. Per phase: the existing `loopback` callers build their endpoint with
  `ServiceEndpoint::try_from(SocketAddr::from(([127, 0, 0, 1], port))).expect(..)`, which is public and returns a
  `Result` both before and after the scaffold, and the new binary `endpoint_port_zero.rs` asserts through `.err()`
  (phase 2, T018, D1); the four existing `SupervisorConfig` literals (`tests/supervision.rs` two,
  `tests/panic_status.rs`, `tests/pin_unreadable.rs`) and `src/facade.rs` stay unchanged, because `SupervisorConfig`
  gains no field and the hooks travel through the hidden `spawn_supervisor_with_hooks` (phase 3, D2); the claim code
  the tests use stays in `tests/common/claims.rs`, included by the plain `pub mod claims;` of `tests/common/mod.rs`
  that exists on every base, and is changed in place, never deleted (phase 4, D3); the fake-service path goes through
  one locator helper (phases 1 and 4). No test is removed, skipped or `#[ignore]`d.
- **Regression assertions** (behaviour the base already has) go into a test function that also asserts the new
  behaviour, or are added with the green change, so that every new test function in a red commit fails.
- **References to the issue**: new code comments, the crate README and the root README cite "Studio #31", never a bare
  issue number (`scripts/hygiene/legacy-refs.mjs` rewrites bare legacy numbers in `forward.rs`).
- **Timing and repeat evidence** is taken under load (quickstart.md: a second terminal loops
  `while cargo test --workspace --frozen -q; do :; done`), and each measured worst case goes into research.md R11.
- **Evidence** is redacted with `tooling/speckit/bin/redact-sandbox-paths.sh` before it is committed under
  `specs/006-studio-core-follow-ups/reviews/phase-N/`. A check that did not run is reported as not run.

---

## Phase 1: Host-facing API (Priority: P1) — User Story 1, User Story 2 (FR-001, FR-005, FR-018)

**Goal**: hosts classify request targets with the core's own route table, and see a terminal stopped state after a
supervisor panic. Hosts #21 and #20 consume this phase first (FR-018).

**Independent test**: `routes_classify` and `panic_status` pass; every case below fails on the phase base.

### Preconditions and scaffold

- [x] T001 [US1] [US2] Merge `main` into this branch before phase 1 (as missions 008–010 do), then confirm the phase
  base has the rename, op 004 and mission 014: `crates/studio-core/Cargo.toml` exists, `crates/kitty-core` does not,
  `ops/004-supervisor-exit-race` is merged, and mission 014 has landed on `main` (`.specify/extensions/story/scripts/tdd-check.sh`
  counts a build failure of the final tests on the phase base as red when the "final tests on scaffold" check gives an
  assertion red); stop and report if any is missing. No repository file changes besides the merge (plan § Phases,
  spec "Depends on", Notes)
- [X] T002 [US1] [US2] Scaffold commit (no test file): in `crates/studio-core/src/routes.rs` add
  `#[non_exhaustive] pub enum RouteMatch { Read { operation_id: &'static str }, Stream, NoMatch }`
  (data-model.md `RouteMatch.Read.operation_id`), `pub fn classify(target: &str) -> RouteMatch` with an
  `unimplemented!` body, and `#[doc(hidden)] pub fn all_operations() -> impl Iterator<Item = &'static RouteEntry>`;
  re-export `classify` and `RouteMatch` in `crates/studio-core/src/lib.rs`; add the unused variant
  `DegradedReason::SupervisorPanicked` in `crates/studio-core/src/status.rs` (data-model.md
  `DegradedReason.SupervisorPanicked`) (FR-001, FR-005; contracts/rust-api.md)

### Red tests (commit alone, then `red.sh 1 phase`)

- [X] T003 [P] [US1] Write `crates/studio-core/tests/routes_classify.rs` (FR-001, SC-007; research.md R1;
  data-model.md `RouteMatch` rule order):
  - every read entry of `routes::all_operations()`: the target `ReadRequest::target` builds, with and without query
    pairs, classifies as `Read { operation_id }` of that entry (US1 scenarios 1, 4);
  - the stream target: open a stream with `ContractClient::open` against a test server that records the request
    target; the recorded target classifies as `RouteMatch::Stream` (US1 scenario 2, 4);
  - no two templates of `routes::all_operations()` match one path (overlap check);
  - every Edge Cases shape of spec.md with its listed result: trailing slash, `//`, no prefix, bare `/api/v1` and
    `/api/v1/`, query string (and empty `?`), `/api/v1/missions/a%20b` matches undecoded, literal `;`, `%2F` `%5C`
    `%3B` in any case, `.`/`..` segments also as `%2e`, `/api/v1/pr%6Fject`, `/api/v1/Project`, `#`, a literal
    backslash and a non-ASCII byte anywhere including the query string; the same `;`/`%2F`/`.` characters only in
    the query string do not change the result (US1 scenarios 3, 5);
  - the `http::Uri` branch (SPEC-3-01): `/api/v1/project?x=a b`, `/api/v1/missions/a b`, `/api/v1/project?x="`
    classify as `NoMatch`, and `ContractClient::forward` of each against a closed loopback port returns
    `InvalidParameter("path_and_query")`; `/api/v1/project?x={` classifies as the project read (US1 scenario 5)
- [X] T004 [P] [US2] Write `crates/studio-core/tests/panic_status.rs`, its own test binary with a panic counter as
  `tests/panic_probe.rs` has (FR-005, SC-002; research.md R2; data-model.md `DegradedReason.SupervisorPanicked`):
  - a `Discovery` that panics in `locate()` (before any publish): within 1 s the status is `Stopped` +
    `SupervisorPanicked`, generation 1, `attempt: 0`, `left_initial_start: true`;
  - a `PortPicker` that panics in `pick()` (after the first `Starting`): the same terminal status with the last
    published generation;
  - in both: `connection_state_hint` returns `Some("degraded: service-missing")`; a later retry runs no discovery and
    publishes nothing; `stop()` returns `SupervisorPanicked` (US2 scenarios 1, 2);
  - in the same test function as a new assertion: a quit publishes today's status unchanged (US2 scenario 3)

### Green

- [X] T005 [US1] In `crates/studio-core/src/forward.rs` extract `pub(crate) fn pass_through_accepts(target: &str) ->
  bool` (prefix `/api/v1/`, `is_safe_target`, successful `http::Uri` parse) and make `ContractClient::forward` call it;
  its refusals and `InvalidParameter("path_and_query")` stay unchanged (FR-001, SPEC-3-01; research.md R1)
- [X] T006 [US1] Implement `classify` and `all_operations` in `crates/studio-core/src/routes.rs` over the one embedded
  `table()`, in the rule order of data-model.md `RouteMatch` (pass-through test first, cut at `?`, strip `/api/v1`,
  segment match, literal exact, placeholder non-empty, no decoding) (FR-001, SC-007)
- [X] T007 [US2] In `crates/studio-core/src/supervisor/mod.rs` run the state machine as an inner task under a watcher
  task: a `LastStatus` sink wrapper starting at generation 1 (data-model.md `DegradedReason` § `LastStatus`), on
  `Err(e) if e.is_panic()` one terminal publish of `Stopped` + `SupervisorPanicked`; `SupervisorHandle` holds the
  watcher, dropping it aborts the inner task through an abort-on-drop guard; `join()` keeps mapping a panic to
  `SupervisorPanicked` (FR-005; research.md R2)
- [X] T008 [US2] In `crates/studio-core/src/status.rs` map `(Stopped, SupervisorPanicked)` to
  `Some("degraded: service-missing")` in `connection_state_hint`; no new `ConnectionState` string (FR-005,
  constitution III; contracts/rust-api.md)
- [X] T009 [P] [US1] [US2] Introduce one fake-service locator helper in `crates/studio-core/tests/common/mod.rs`
  (still `env!("CARGO_BIN_EXE_studio-fake-service")`) and switch the `FAKE` constants of
  `crates/studio-core/tests/supervision.rs`, `crates/studio-core/tests/status_mapping.rs` and
  `crates/studio-core/tests/host_exit.rs` to it, mechanically (plan § Phases 1; prepares FR-013)
- [X] T010 [P] [US1] [US2] Create `crates/studio-core/README.md` with "Host guidance" (`classify` and `RouteMatch`:
  forward only `Read`/`Stream`, answer `NoMatch` locally; after `SupervisorPanicked` restart the host's core) and
  "Known limits" (a panic and a missing service share the hint value; tell them apart by `CoreStatus::degraded`),
  citing Studio #31 (FR-001, FR-005; contracts/rust-api.md § Host guidance)
- [X] T011 [P] [US1] [US2] In the root `README.md` core section add `RouteMatch` to the wildcard list, a hint-table row
  for a supervisor panic and a `classify` entry linking to `crates/studio-core/README.md` (FR-001, FR-005)
- [X] T012 [US2] Run `panic_status` 100 times under load (quickstart.md) and record its worst case against 1 s in
  `specs/006-studio-core-follow-ups/research.md` R11 (SC-002)

### Acceptance

- [X] T013 [US1] [US2] Phase 1 evidence, on the tested commit, redacted into
  `specs/006-studio-core-follow-ups/reviews/phase-1/`: `cargo fmt --all --check`;
  `cargo clippy --workspace --all-targets --frozen -- -D warnings`; `cargo test --workspace --frozen`;
  `npm run hygiene`; `cargo build -p studio-core --examples --frozen` then the quickstart loops for `routes_classify`
  (1 run) and `panic_status` (100 runs, under load); `.specify/extensions/story/scripts/tdd-check.sh 1`
  (FR-001, FR-005, FR-017, FR-018, SC-002, SC-007)

**Checkpoint**: hosts can consume `classify` and the terminal panic state.

---

## Phase 2: Remaining API (Priority: P2) — User Story 3, User Story 4, User Story 5 (FR-002, FR-003, FR-004, FR-010, FR-011)

**Goal**: a broken pin is its own mismatch kind (facade and supervisor), a stream names its generation and endpoint,
and the loopback constructor refuses port 0.

**Independent test**: `pin_unreadable`, `stream_generation` and `endpoint_port_zero` pass; each fails on the phase base.

### Scaffold

- [X] T014 [US3] [US4] [US5] Scaffold commit (no test file): `Digest::is_unavailable` with an `unimplemented!` body and
  the unused variant `Actual::PinUnreadable { detail: String }` in `crates/studio-core/src/contract.rs`
  (data-model.md `Digest.is_unavailable`, `Actual.PinUnreadable.detail`); `ChangeStream::endpoint` and
  `ChangeStream::generation` with `unimplemented!` bodies in `crates/studio-core/src/sse.rs` (data-model.md
  `ChangeStream.endpoint`, `ChangeStream.generation`); `ServiceEndpoint::loopback(port: u16) -> Result<ServiceEndpoint,
  EndpointError>` returning `Ok` for every port as today, `TryFrom<SocketAddr>` moved to a private infallible
  constructor, the inline unit test `generation_zero_is_loopback_only` and the doc comments in
  `crates/studio-core/src/endpoint.rs` and `crates/studio-core/src/status.rs` updated (data-model.md
  `ServiceEndpoint.loopback`). The integration tests stop compiling until T018 (FR-002, FR-003, FR-004, FR-011;
  research.md R9)

### Red tests (commit alone, then `red.sh 2 phase`)

- [X] T015 [P] [US3] [US5] Write `crates/studio-core/tests/pin_unreadable.rs` (FR-002, FR-003, FR-010; research.md R3):
  - a core started with an unreadable pin publishes `Mismatch { expected, actual: Actual::PinUnreadable { .. } }`,
    not `Unparseable`, and `expected.is_unavailable()` is true; a digest of real content (the digest a served
    contract reports in a digest mismatch) gives false (US3 scenarios 1, 2);
  - a readable pin with a service that serves an unparseable contract still gives `Actual::Unparseable` (US3
    scenario 3);
  - an unreadable pin with an unreachable service reports the pin outcome (Edge Cases: pin checked first);
  - the low-level supervisor entry point (`spawn_supervisor`) given an unparseable pin publishes the same
    `PinUnreadable` mismatch, not `ServiceMissing(CannotExecute)` (US5 scenario 6)
- [X] T016 [P] [US4] Write `crates/studio-core/tests/stream_generation.rs` (FR-004; research.md R4): a stream opened
  against generation N reports N and its endpoint; a stream that never connected (its only item "unavailable" or
  "refused") reports the generation and endpoint it was opened against; after a restart to N+1 the old stream's
  generation differs from `core.status().generation` and a new stream's matches (US4 scenarios 1, 2)
- [X] T017 [P] [US5] Write `crates/studio-core/tests/endpoint_port_zero.rs` (FR-011; data-model.md
  `ServiceEndpoint.loopback`): `loopback(0)` is `Err(EndpointError::ZeroPort)`; in the same test function `loopback(1)`
  and `loopback(65535)` are `Ok` (US5 scenario 5). The port-0 assertion is written
  `assert_eq!(ServiceEndpoint::loopback(0).err(), Some(EndpointError::ZeroPort));`, so that on the phase base (where
  `loopback` returns `ServiceEndpoint`) the binary fails to build only with E0599, an unresolved-item code; comparing
  the `Result` itself with `Err(..)` gives E0308 there, which `compileRed` refuses (analysis I9, operator decision D1;
  in the implemented phase 2 the phase 2 OP-01 fix commit makes this change, see T018)
- [X] T018 [US5] Mechanically change every `loopback` call of a test binary that exists on the phase base to
  `ServiceEndpoint::try_from(SocketAddr::from(([127, 0, 0, 1], port))).expect("a non-zero port")`, where `port` is
  the call's existing argument (add `use std::net::SocketAddr;` or write the full path where the file lacks it), so
  that the file builds on the phase base (where `loopback` returns `ServiceEndpoint`) as well as on the scaffold and
  at HEAD (where it returns a `Result`). `TryFrom<SocketAddr>` is public and returns
  `Result<ServiceEndpoint, EndpointError>` on all three trees (`crates/studio-core/src/endpoint.rs`: base `a8ab7d7d`
  lines 71-84, scaffold `40d783c1` from line 78, HEAD `f3cb4ff5` lines 81-94). Prerequisite: T014. Modifies (find
  them with `grep -rn "::loopback(" crates/studio-core/tests`): `crates/studio-core/tests/common/mod.rs` (2 calls),
  `crates/studio-core/tests/reads.rs` (2), `crates/studio-core/tests/stream.rs` (2),
  `crates/studio-core/tests/latency.rs`, `crates/studio-core/tests/status_mapping.rs`,
  `crates/studio-core/tests/contract_check.rs` and `crates/studio-core/tests/routes_classify.rs` (1 each): seven
  files, 10 calls; in the fix round also `crates/studio-core/tests/endpoint_port_zero.rs` (line 8 only, D1), eight
  files in all. The phase's new binaries `endpoint_port_zero.rs` and `stream_generation.rs` keep calling `loopback`:
  they cover its `Result`. No assertion changes what it checks (FR-011, FR-017; research.md R9; phase 2 OP-01, D1)
  - **Fix round (phase 2 OP-01)**: phase 2 is implemented and its red commit `8f8d1060` made these callers
    `::loopback(..).expect("a non-zero port")`, which does not build on the base (E0599), so `tdd-check.sh 2`
    reports `fail` (round 1, R1-01). The red commit is not rewritten. One fix commit on top of HEAD changes eight
    files and nothing else: in the seven files listed above (10 calls) it replaces each
    `ServiceEndpoint::loopback(<arg>).expect("a non-zero port")` (and the
    `studio_core::endpoint::ServiceEndpoint::loopback(port).expect(..)` spelling in `latency.rs` and
    `contract_check.rs`) by the `try_from` form, keeping `<arg>` (`port`, `4173`, `4001`); and in
    `crates/studio-core/tests/endpoint_port_zero.rs` it replaces line 8,
    `assert_eq!(ServiceEndpoint::loopback(0), Err(EndpointError::ZeroPort));`, by
    `assert_eq!(ServiceEndpoint::loopback(0).err(), Some(EndpointError::ZeroPort));` (D1, analysis I9: the old line
    gives E0308 on the base; the new one asserts the same value, gives only E0599 on the base, and still fails on the
    scaffold, where `loopback(0)` is `Ok`). Afterwards `grep -rn "::loopback(" crates/studio-core/tests` lists only
    `endpoint_port_zero.rs` and `stream_generation.rs`. The fix commit is not a red commit: it is not recorded with
    `red.sh`; `red-commits`, `scaffold.sha`, `base.sha` and every `src/` file stay as they are. T026 is then redone

### Green

- [X] T019 [US3] Implement `Digest::is_unavailable` (true exactly for the all-zero placeholder) in
  `crates/studio-core/src/contract.rs` and make `unreadable_pin` in `crates/studio-core/src/facade.rs` publish
  `Actual::PinUnreadable` (data-model.md `Digest.is_unavailable`, `Actual.PinUnreadable.detail`) (FR-002, FR-003)
- [X] T020 [US5] In `crates/studio-core/src/supervisor/mod.rs` map `CheckOutcome::PinUnparseable` to
  `StartOutcome::Mismatch(Mismatch { expected: Digest::unavailable(), actual: Actual::PinUnreadable { .. } })`
  (FR-010; research.md R3)
- [X] T021 [US4] In `crates/studio-core/src/sse.rs` store the private `endpoint: ServiceEndpoint` in every
  `ChangeStream` `ContractClient::open` returns (live and ended) and implement `endpoint()` and `generation()`
  (data-model.md `ChangeStream.endpoint`, `ChangeStream.generation`) (FR-004)
- [X] T022 [US5] In `crates/studio-core/src/endpoint.rs` make `loopback(0)` return `Err(EndpointError::ZeroPort)`
  (data-model.md `ServiceEndpoint.loopback`) (FR-011)
- [X] T023 [P] [US3] [US4] Crate-level docs in `crates/studio-core/src/lib.rs`: hosts match `Actual` with a wildcard
  arm and handle `PinUnreadable` as a broken installation; stream generation vs `CoreStatus::generation` (FR-003,
  FR-004)
- [X] T024 [P] [US3] [US4] In `crates/studio-core/README.md` add "Handling contract mismatches" (`PinUnreadable`,
  `Digest::is_unavailable`, broken installation, not an incompatible service) and the stream-generation host guidance
  (drop a stream whose generation is older) (FR-003, FR-004; contracts/rust-api.md § Host guidance)
- [X] T025 [P] [US3] [US4] In the root `README.md` core section rewrite the "A broken pin" paragraph for
  `Actual::PinUnreadable` and `Digest::is_unavailable`, add a stream-generation entry, both linking to
  `crates/studio-core/README.md`; `contracts/spec-kitty/mission-status/CHANGELOG.md` is not touched (FR-003, US3
  scenario 4)

### Acceptance

- [X] T026 [US3] [US4] [US5] Phase 2 evidence, redacted into `specs/006-studio-core-follow-ups/reviews/phase-2/`:
  `cargo fmt --all --check`; `cargo clippy --workspace --all-targets --frozen -- -D warnings`;
  `cargo test --workspace --frozen`; `npm run hygiene`; `cargo build -p studio-core --examples --frozen` then the
  quickstart runs of `pin_unreadable`, `stream_generation`, `endpoint_port_zero` (1 run each);
  `grep -rn "::loopback(" crates/ apps/` shows that every remaining call takes the `Result` and that no test binary
  which exists on the phase base calls `loopback` (only `endpoint.rs`'s unit test, `endpoint_port_zero.rs` and
  `stream_generation.rs`); `git diff --stat <phase base> -- contracts/` is empty;
  `.specify/extensions/story/scripts/tdd-check.sh 2` reports `pass` (FR-002, FR-003, FR-004, FR-010, FR-011, FR-017).
  Prerequisites: T015 to T025. Modifies: the `evidence-*.log`, `evidence.md`, `tdd-check.json` and `check-*.log`
  files under `specs/006-studio-core-follow-ups/reviews/phase-2/`
  - **Redo after the phase 2 OP-01 fix commit (T018)**: rerun every command above at the fix commit and overwrite the
    evidence files it wrote (`evidence-fmt.log`, `evidence-clippy.log`, `evidence-test.log`, `evidence-hygiene.log`,
    `evidence-examples.log`, `evidence-pin_unreadable.log`, `evidence-stream_generation.log`,
    `evidence-endpoint_port_zero.log`, `evidence-loopback-grep.log`, `evidence-contracts-diff.log`, `evidence.md`),
    then rerun `tdd-check.sh 2`, which rewrites `tdd-check.json` and its `check-*.log` files. Before it, in a
    throwaway worktree of the phase base with the fix commit's `crates/studio-core/tests/` laid over it, run each
    existing test binary (every `tests/*.rs` that exists on the base, `cargo test -p studio-core --frozen --test
    <name>`) and record in `evidence.md` that each builds and passes there (`latency` stays ignored, as on the base).
    `check-final-tests-on-base.log` must show build errors only in the new binaries (`pin_unreadable`,
    `stream_generation`, `endpoint_port_zero`), every one with a code from E0425, E0412, E0433, E0599, E0432 (no
    E0308, no error without a code), and none in an existing binary or in `tests/common/`;
    `check-final-tests-on-scaffold.log` must show those three binaries failing on assertions or `unimplemented!`.
    Also record `git diff 8f8d1060..HEAD -- crates/studio-core/tests/` in `evidence.md`: it holds only the T018
    call-site changes and the D1 rewrite of `endpoint_port_zero.rs` line 8 (the same value asserted through
    `.err()`), so the review can check that no test was weakened after red; quote the `endpoint_port_zero.rs` hunk
    separately. The red-phase logs (`red-phase.log`, `check-red-phase.log`) stay valid: the red commit is unchanged

**Checkpoint**: the documented API of the mission is complete; the PR records the semver-major item (FR-011).

---

## Phase 3: Robustness (Priority: P2) — User Story 5 (FR-006, FR-007, FR-008, FR-009)

**Goal**: double retries drain, contract parsing is bounded, the ownership scan leaves the async workers, and a
transient spawn error is retried once.

**Independent test**: `retry_drain`, `parse_bound`, `owner_scan_blocking` and `spawn_transient` pass; each red case
fails on the phase base.

### Decision D2 (phase 2 OP-02, analysis I10 and I13)

Operator decision D2, option (a) of open question phase 2 OP-02 (phase 2 round 2; operator, 2026-12-29, relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck). `SupervisorConfig` gains **no** field. The hooks travel through a separate hidden
entry point, `#[doc(hidden)] pub fn spawn_supervisor_with_hooks(config: SupervisorConfig, hooks: SupervisorHooks,
sink: Arc<dyn StatusSink>, runtime: &Handle) -> SupervisorHandle`, and `spawn_supervisor` delegates to it with
`SupervisorHooks::default()`. Consequences:

- the four `SupervisorConfig` literals in existing test binaries (`crates/studio-core/tests/supervision.rs` two, in
  `fn config` of the rig and in the dying-host child; `crates/studio-core/tests/panic_status.rs` one;
  `crates/studio-core/tests/pin_unreadable.rs` one, `supervisor_config`) and the literal in
  `crates/studio-core/src/facade.rs` stay unchanged. Phase 3 edits no test file that exists on its base, so every
  existing binary builds and passes there;
- the new binaries T029 to T032 import `spawn_supervisor_with_hooks` and `SupervisorHooks` with
  `use studio_core::supervisor::{spawn_supervisor_with_hooks, SupervisorHooks};` and build `hooks`-free
  `SupervisorConfig` literals, which build on the base, the scaffold and HEAD alike. On the phase base the only
  build error of each is E0432 at that `use` (an unresolved-item code; rustc reports no follow-on error for the
  names of a failed import), and each fails on the scaffold, so `compileRed` accepts it. A hook closure writes its
  parameter and return types out (`|pid: i32, port: u16| -> Option<bool> { .. }`,
  `|attempt: u32| -> Option<std::io::Error> { .. }`), so that a closure whose expected type the failed import hides
  cannot add an E0282 on the base;
- T033 is removed (the ID stays, so later IDs do not move).

### Preconditions and scaffold

- [X] T027 [US5] Re-read `match_verdict`, `owner_check` and `foreign_listener` in
  `crates/studio-core/src/supervisor/mod.rs` on the phase base (after op 004) and record any difference from research.md
  R7 in the phase report and green commit body (FR-008; research.md R7)
- [X] T028 [US5] Scaffold commit (no test file), in `crates/studio-core/src/supervisor/mod.rs` only:
  `#[doc(hidden)] pub struct SupervisorHooks` (`Clone`) with `ownership_probe` and `spawn_fault` and `impl Default`
  holding the production behaviour (procfs scan on Linux, `None` elsewhere; no injected spawn fault), and
  `#[doc(hidden)] pub fn spawn_supervisor_with_hooks(config: SupervisorConfig, hooks: SupervisorHooks, sink:
  Arc<dyn StatusSink>, runtime: &Handle) -> SupervisorHandle` whose body is the neutral value the scaffold rule allows:
  it drops `hooks` and returns `spawn_supervisor(config, sink, runtime)` unchanged, so nothing consults the hooks yet
  and no behaviour changes. A neutral body rather than `unimplemented!` lets the scaffold check show each new test
  failing on the behaviour it tests (no drain, no pre-pass, probe and injector never called), not on a stub.
  `SupervisorConfig`, `spawn_supervisor`, `src/facade.rs` and every test file are untouched (D2). Run
  `scaffold.sh 3` (data-model.md § SupervisorHooks and spawn_supervisor_with_hooks, `SupervisorHooks.ownership_probe`,
  `SupervisorHooks.spawn_fault`;
  contracts/rust-api.md hidden table) (FR-008, FR-009). Prerequisite: T027. Modifies:
  `crates/studio-core/src/supervisor/mod.rs`

### Red tests (commit alone, then `red.sh 3 phase`)

Every red-test file below is a new binary. Each reaches the supervisor through `spawn_supervisor_with_hooks`
(imported with `use` as in Decision D2) with a `SupervisorConfig` literal that has no `hooks` field; T029 and T030
pass `SupervisorHooks::default()`. On the phase base each fails to build with E0432 only; on the scaffold (neutral
`spawn_supervisor_with_hooks`) and at the red commit each fails on its assertions. No existing test file is edited in
this phase. Every wait in T029 to T032 is bounded, so that on the scaffold a test fails instead of hanging
(`story-test.sh` has no run timeout; analysis U8): status and stop waits go through the `tests/common/mod.rs`
`HARNESS_DEADLINE` helpers (`within`, or `tokio::time::timeout(HARNESS_DEADLINE, ..)`), and a blocking wait on a
`std::sync` primitive uses `recv_timeout`/`wait_timeout` with `HARNESS_DEADLINE`. T030 keeps its own per-case
timeout and `shutdown_background`.

- [X] T029 [P] [US5] Write `crates/studio-core/tests/retry_drain.rs` through `spawn_supervisor_with_hooks` (with
  `SupervisorHooks::default()`) with a counting `Discovery` whose first `locate()` fails at once and whose later calls
  wait on a gate, then fail (research.md R5). The gate is released for good, not one-shot (a flag behind a `Condvar`,
  or the test drops the channel's sender), so every `locate()` after the release returns at once; the wait itself is
  bounded by `HARNESS_DEADLINE`. Sequence: after the first `Stopped`, send two retries back to back, then release
  the gate; wait (bounded) for the next `Stopped`; send one further retry and wait (bounded) for the next `Stopped`;
  then `within("stop", handle.stop())`. Only after `handle.stop()` has returned does the test read the discovery
  count, and it asserts exactly 3: the supervisor processes commands in order, so every earlier retry has run by then,
  and the count is 2 after the double retry and 3 after the single one with the drain (US5 scenarios 4 and 7, SC-006,
  Edge Cases) (FR-006). On the scaffold (neutral body, old machine, no drain) the queued second retry runs its own
  discovery, so the count is 3 after the double retry and 4 at the end, and the test fails reliably and promptly on
  that assertion; no count is read before `stop()` returns, so the result does not depend on timing. The
  operator-accepted drain→publish window (PLAN-CORRECTNESS-1-006 (a); research.md R5; plan § Risks) is not asserted
  either way: a retry that lands after the drain and before the `Stopped` publish is honoured, which FR-006's first
  sentence does not name; spec.md stays as approved and the window is recorded here, in the plan and in R5 (analysis
  I3). Prerequisite: T028. Adds: `crates/studio-core/tests/retry_drain.rs`
- [X] T030 [P] [US5] Write `crates/studio-core/tests/parse_bound.rs`, every case on a runtime the test builds and ends
  with `shutdown_background`, every start attempt through `spawn_supervisor_with_hooks` with
  `SupervisorHooks::default()` (FR-007, SC-003; research.md R6; `Actual::Unparseable` and `Transport(Timeout)` as
  data-model.md § Actual defines them). The case numbers below are the ones research.md R11 and the quickstart
  `parse_bound` row use (`parse_bound` 1 to 4; analysis I2):
  1. 4 MiB of `[` (JSON-led): the start check fails as `Unparseable` within budget + 100 ms, not retried as YAML;
  2. `x: ` followed by 4 MiB of `[` (YAML-led flow nesting): refused by the nesting pre-pass as `Unparseable`
     (`"nesting deeper than 128"`) within budget + 100 ms;
  3. **compact same-line block nesting** (verify-1 note on PLAN-RUST-HOST-1-001): a YAML-led document of 129 levels
     written on one line as `- - - … - x` (129 `- ` indicators) is refused by the pre-pass as `Unparseable` with
     `"nesting deeper than 128"`, and a 4 MiB document of repeated `- ` indicators is refused within budget + 100 ms;
     in the same test function, 128 compact levels on one line that starts at column 0 and has no other block
     indicator (`- - … - x`, 128 `- `) are not refused by the pre-pass;
  4. deadline: a document that matches the pin but is not JSON-led (the pinned bundle in YAML form padded towards
     `DOCUMENT_CAP` with content that keeps the digest), its parse time measured first and above the budget the test
     sets: the first start attempt ends as budget spent, not a contract mismatch, within budget + 100 ms

  Prerequisite: T028. Adds: `crates/studio-core/tests/parse_bound.rs`
- [X] T031 [P] [US5] Write `crates/studio-core/tests/owner_scan_blocking.rs` through `spawn_supervisor_with_hooks`
  with `SupervisorHooks { ownership_probe: <injected>, ..SupervisorHooks::default() }`: on a current-thread runtime,
  an injected `ownership_probe` that records that it ran and then blocks 300 ms; the test asserts that the probe ran
  (so the binary fails where the hooks are not consulted, as on the scaffold) and that an unrelated timer fires no
  more than 50 ms late while the scan runs (US5 scenario 2, SC-004; data-model.md `SupervisorHooks.ownership_probe`)
  (FR-008). Prerequisite: T028. Adds: `crates/studio-core/tests/owner_scan_blocking.rs`
- [X] T032 [P] [US5] Write `crates/studio-core/tests/spawn_transient.rs` hook tests through
  `spawn_supervisor_with_hooks` with `SupervisorHooks { spawn_fault: <injected>, ..SupervisorHooks::default() }`,
  counting attempts only through the injector (data-model.md `SupervisorHooks.spawn_fault`; research.md R8): `ETXTBSY`
  on attempt 1 → ready, injector called twice; `EAGAIN` on attempt 1 → ready; transient on attempts 1 and 2 → cannot
  execute, called exactly twice (Edge Cases: no third attempt); `EACCES` on attempt 1 → cannot execute, called once
  (US5 scenario 3) (FR-009). On the scaffold the injector is never called, so every case fails on its count.
  Prerequisite: T028. Adds: `crates/studio-core/tests/spawn_transient.rs`
- T033 removed by operator decision D2 (2026-12-29): `SupervisorConfig` gains no `hooks` field, so the four
  `SupervisorConfig` literals in existing test binaries (`tests/supervision.rs` two, `tests/panic_status.rs`,
  `tests/pin_unreadable.rs`) stay unchanged and no task edits them. The ID is kept so later IDs do not move

### Green

- [X] T034 [US5] In `crates/studio-core/src/contract.rs`: shape rule after skipping ASCII whitespace and a UTF-8 BOM
  (`{`/`[` → JSON only, BOM stripped from the bytes given to `serde_json`); a linear nesting pre-pass before
  `yaml_serde` that counts flow nesting outside quoted scalars and comments, block indentation depth, and compact
  same-line block indicators (`- - - x`) as nesting, refusing above 128 as `Actual::Unparseable`; one deadline at
  `check_contract` entry applied to the fetch and to the `spawn_blocking` parse, a late parse reported as
  `Actual::Transport(TransportFailure::Timeout)` (FR-007; research.md R6)
- [X] T035 [US5] Add to `crates/studio-core/tests/parse_bound.rs` the regression case a UTF-8 BOM followed by the
  pinned bundle (JSON) still matches (it passes on the base through the YAML retry, so it lands with T034, not in the
  red commit) (FR-007; PLAN-RUST-HOST-1-003)
- [X] T036 [US5] In `crates/studio-core/src/supervisor/mod.rs` make `Machine::publish_stopped` drain the command queue
  with `try_recv` before publishing: drop `Cmd::Retry`, keep `Stop`/`Quit` in order in a local `VecDeque` that
  `stopped()` reads before `rx`; the drain→publish window stays as accepted (PLAN-CORRECTNESS-1-006 (a); see T029)
  (FR-006; research.md R5)
- [X] T037 [US5] In `crates/studio-core/src/supervisor/mod.rs` first invert the scaffold's delegation (D2):
  `spawn_supervisor_with_hooks` holds the body that starts the machine and keeps `hooks` in it, and
  `spawn_supervisor` becomes `spawn_supervisor_with_hooks(config, SupervisorHooks::default(), sink, runtime)`, so the
  facade and every existing caller run with the production hooks. Then keep `match_verdict` synchronous with its exit
  guard; only after the guard passes run `hooks.ownership_probe` in `spawn_blocking`, then re-check the child's exit
  before accepting the match; make `foreign_listener` async the same way; the existing unit tests stay unchanged
  (FR-008; research.md R7)
- [X] T038 [US5] In `crates/studio-core/src/supervisor/mod.rs` `start()`: consult `hooks.spawn_fault(attempt)` before
  each real spawn through the spawner thread; retry once, immediately, with a fresh `Command` on `ETXTBSY` or `EAGAIN`;
  any other error or a second transient one keeps `ServiceMissing(CannotExecute)` (FR-009; research.md R8)
- [X] T039 [US5] Add to `crates/studio-core/tests/spawn_transient.rs` the real regression check (passes on the base, so
  not in the red commit): copy the fake service (through the locator helper) into the test's own scratch directory
  (the existing `TempDir` helper of `crates/studio-core/tests/common/mod.rs`, used as it is; phase 4 hardens it), point
  a `FixedDiscovery` at the copy, start through `spawn_supervisor_with_hooks` with `SupervisorHooks::default()` (the
  binary already imports it, D2), hold only the copy open for writing, assert "cannot execute"; the shared fake is
  never opened for writing (FR-009; PLAN-CI-PERF-1-001)
- [X] T040 [P] [US5] In `crates/studio-core/README.md` add to "Host guidance" that `TransportFailure::Timeout` during
  the start check also covers a contract parse that outlived the start budget, and to "Known limits" the leftover
  parse thread (one per check, its measured worst case, a host's runtime drop waits for it) (FR-007; research.md R6;
  contracts/rust-api.md § Host guidance)
- [X] T041 [US5] Run `parse_bound`, `owner_scan_blocking` and `retry_drain` 100 times each under load, measure the
  slowest 4 MiB document the pre-pass admits (not asserted) over at least these admitted shapes: the staircase of
  verify-3 (about 128 lines, each indented past the previous line's indicators and carrying about 128 − i compact
  indicators, real nesting about 8 Ki), repeated or padded to 4 MiB (one staircase is only about 1.4 MB, so
  measuring it alone understates the worst case); flow nesting held at 128 and repeated to 4 MiB; 128 compact levels per line
  repeated to 4 MiB; and record each worst case against its threshold in
  `specs/006-studio-core-follow-ups/research.md` R11, one row per `parse_bound` case 1 to 4 as T030 numbers them, with
  the leftover-parse row naming the shape that gave the worst case beside its value (SC-003, SC-004, SC-006;
  research.md R6)

### Acceptance

- [X] T042 [US5] Phase 3 evidence, redacted into `specs/006-studio-core-follow-ups/reviews/phase-3/`:
  `cargo fmt --all --check`; `cargo clippy --workspace --all-targets --frozen -- -D warnings`;
  `cargo test --workspace --frozen`; `npm run hygiene`; `cargo build -p studio-core --examples --frozen` then the
  quickstart runs of `retry_drain`, `parse_bound`, `owner_scan_blocking` (100 runs each, under load) and
  `spawn_transient` (1 run); `.specify/extensions/story/scripts/tdd-check.sh 3`, expected `pass`:
  `check-final-tests-on-base.log` shows build errors only in the four new binaries (`retry_drain`, `parse_bound`,
  `owner_scan_blocking`, `spawn_transient`), each E0432 at the `use` of `spawn_supervisor_with_hooks` /
  `SupervisorHooks` (no E0560, E0063, E0282 or error without a code), and none in an existing binary or in
  `tests/common/`; `check-final-tests-on-scaffold.log` shows those four failing on assertions;
  `git diff <phase base> HEAD --stat -- crates/studio-core/tests/` lists only the four new files (D2: no existing
  test file and no `SupervisorConfig` literal changed) (FR-006, FR-007, FR-008, FR-009, FR-017, SC-003, SC-004,
  SC-006). Prerequisites: T034 to T041. Modifies: the evidence files and `tdd-check.json` under
  `specs/006-studio-core-follow-ups/reviews/phase-3/`

### Review round 2 fixes (operator decisions R2-01 (b) refined, R2-02 as changed by U16 (refuse every `%TAG`))

Added after phase 3 review round 2 (`reviews/phase-3/round-2.md`, R2-01 blocking, R2-02 note), for the fix round
(`speckit-story-fix 3`, round 2, red tag `fix-2`). Operator decisions (R2-01: operator, 2026-12-29/30, revised from
(a) after I16, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, and refined by the operator, 2026-12-30,
R2-01 (b) refined after the 2378ae16 analysis, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, then
weighted by scalar bytes with the replay-time binding check after the 7d0b7ead analysis (U15 (a), I23): operator,
2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; R2-02: operator, 2026-12-29, relayed by the
same session, changed to refusing every `%TAG` directive after the 97b9f6a7 analysis (U16 (refuse every `%TAG`)):
operator, 2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; plan.md § Operator decisions R2-01 and
R2-02, which holds the definitions these tasks use; research.md R6; spec.md FR-007, US5 scenario 1; and U18 (b):
operator, 2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, which moves nesting and `%TAG` onto the
events pass and drops the textual nesting scan): an events-only libyaml pass refuses **collection depth above 128** at
the 129th open collection as `Actual::Unparseable { detail: "nesting deeper than 128" }` and **every `%TAG`
directive** as `Actual::Unparseable { detail: "%TAG directive" }` (R2-02, U16 (refuse every `%TAG`): libyaml copies
the prefix into every node that uses the handle, so the directive itself, not its count, is the hazard), both over
the first two documents; since U19 (a) (operator, 2026-12-30, relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck, after the 651c6bc4 analysis) a token-only libyaml scan that runs first refuses the
directive at its token, before libyaml's parser runs its quadratic duplicate check, replacing U18 (b)'s byte-0
early-out, and the events pass keeps its DOCUMENT-START check as a backstop; the same pass refuses **alias expansion
over the budget**, on the first document, as `Actual::Unparseable` with `"alias expansion over 6291456 events"`
(`ALIAS_EXPANSION_CAP = DOCUMENT_CAP / 2 * 3`) or `"alias expansion over 4194304 bytes"` (`ALIAS_EXPANSION_BYTE_CAP =
DOCUMENT_CAP`, replayed scalar bytes), and **an alias rebound through a reused anchor name** with `"alias expansion
through a reused anchor name"` (R2-01 (b) refined and weighted). Each item below is a fix-round sub-item of the phase 3
task it extends (`T030-R2` extends T030, and so on); the IDs of T027 to T042 do not move, and phase 4 keeps T043 on.
Order: T030-R2, then T034-R2, then T040-R2 and T041-R2 (either order), then T042-R2. R2-03 to R2-05 are notes and get no
task here; the fix note records them as notes. The red tests are in `tests/`, so this fix round records no
`tdd-exempt.md`.

- [x] T030-R2 [US5] Red, committed alone as `test(006-studio-core-follow-ups): phase 3 review round 2 red`, then
  `.specify/extensions/story/scripts/red.sh 3 fix-2` (must report `"recorded": true`). Add five test functions to
  `crates/studio-core/tests/parse_bound.rs` (items 1 to 4 and 6) and adjust one existing function there (item 5
  below; a phase 3 binary that does not exist on the phase base, so the rule "Existing tests" does not bind it; no
  other test file changes). All five call the public `digest_of` directly and assert the refusal detail; only
  function 6 also asserts wall time, and only after its detail. Every document of functions 1 to 4 and item 5 is
  under 1 kB (assert it); each document added for analysis U18 is under 600 bytes; function 6's one document is
  121,780 bytes (assert it is under 128 KiB). **Red-commit safety**: no
  document may make `yaml_serde` build a large value on the red commit, where no budget exists. The chains below are
  safe because `yaml_serde` stops a document after 100 × its event count of alias jumps (`repetition limit
  exceeded`), a few thousand here, and the self-references at its depth limit (`recursion limit exceeded`); a planner
  probe ran every document below through `yaml_serde` 0.10.7 and each failed (or parsed) within 4 ms. No document
  holds a large anchor with several aliases to it (the R2-01 shape at size would abort the test process instead of
  failing an assertion). Add beside `TOO_DEEP`: `const BUDGET: &str = "alias expansion over 6291456 events";`,
  `const BYTES: &str = "alias expansion over 4194304 bytes";`,
  `const REUSED: &str = "alias expansion through a reused anchor name";` and
  `const TAGS: &str = "%TAG directive";`. Helpers (sizes and totals as plan.md defines them, events and
  replayed scalar bytes; the planner's prototype of the weighted counter, 2026-12-30, gave exactly these totals, and
  every event total below is unchanged from the events-only counter):
  - `head()`: seven lines, `l0: &a0 x`, then `l<k>: &a<k> [*a<k-1>, …]` for k = 1 to 6, each with 8 aliases to the
    previous name. Sizes: `a0` 1, `a1` 18, `a2` 154, `a3` 1,242, `a4` 9,946, `a5` 79,578, `a6` 636,634 events, and
    8^k bytes for `a<k>` (`a6` 262,144); the lines alone total 727,512 events and 299,592 bytes.
  - `defs()`: `head()` + `l7: &f [*a6, *a6, *a6, *a6, *a6, *a6]\n`, 342 bytes. `f` is 3,819,812 events and 1,572,864
    bytes; the definitions alone total 4,547,316 events (72 % of the event cap) and 1,872,456 bytes (45 % of the byte
    cap); one more `*f` makes 8,367,128 events (133 %) and 3,445,320 bytes (82 %), so every `defs()` case below is
    decided by events. An alias to `f` is over the budget only if the pass counts the aliases inside anchors
    (recursion).
  - `laughs()`: `l0: &a lol`, then `l<k>: &<n> [*<m>, …]` for k = 1 to 7 with 10 aliases each, 347 bytes; `lol` is
    3 bytes, so it crosses the **byte** cap first, at the first alias of `l7` (4,925,842 events, 6,333,330 bytes).
  - `long_head(v)`: six lines, `l0: &b0 <v>`, then `l<k>: &b<k> [*b<k-1>, …]` for k = 1 to 5, each with 8 aliases to
    the previous name, used with three values of `v`, where `X` is 64 × `x`: `X` (a scalar anchor), `[X]` (the string
    inside a sequence anchor) and `{X: 1}` (the string as a mapping key; `b0` then has 65 bytes). With `v = X` the
    lines total 90,888 events and 2,396,672 bytes (57 %), `b4` is 9,946 events and 262,144 bytes and `b5` 79,578
    events and 2,097,152 bytes; one more `*b5` makes 4,493,824 bytes, over the byte cap while the events stay under
    3 % of theirs. With `[X]` the same alias is refused at 310,898 events and 4,493,824 bytes, with `{X: 1}` at
    381,114 events and 4,564,040 bytes. Each document is under 340 bytes. This replaces the analysis's suggestion of
    `defs()` with a 10-byte `a0` (refused too, at 5,617,360 bytes, but with a nominal replay of about 18.7 MB): the
    full replay of every `long_head` case is about 4.5 MB, and on the red commit none of it happens (below).
  - `tag()`: the line `%TAG !e! tag:example.com,2026:\n`.
  - `deep()`: `z: ` + 129 × `[` + `\n`.
  - "not refused by `X`" means `digest_of` is `Ok`, or `Err` with a detail other than each `X` named.
  1. `alias_expansion_over_the_budget_is_refused_by_the_pre_pass`:
     - `laughs()` is `Err` with detail exactly `BYTES`;
     - each of these is `Err` with detail exactly `BUDGET`:
       - self-references, an alias to an anchor still open: `a: &a [1, *a]\n`; `--- &r\nl0: x\nz: *r\n` (the root
         after a marker); `&r\nl0: x\nz: *r\n` (the root anchored without `---`, analysis U11); `&k\na: *k\n` (an
         anchor alone before an implicit key anchors the root mapping, U11); and the reused name of analysis I20,
         P8b, whose id the still-open `c` takes: `a: &a 1\nb: &a 2\nc: &c\n  k: [1]\n  z: *a\n`; and analysis I25,
         `x: &a 1\ny: &a [*a, &g 5]\n`, where the alias meets the open slot of the reused name before `g` takes over
         its id (`yaml_serde` would give `y` = `[5, 5]`; the pass refuses at the alias, plan.md § Operator decisions
         R2-01 and R2-02, slot `Open`);
       - `defs()` followed by an alias to `f` in each node position: `p: *f\n` and the merge key `p:\n  <<: *f\n`;
         `p:\n  - *f\n` and the compact nested entry `p:\n- - *f\n`; the explicit key `? *f\n: 2\n`; the implicit
         block key `*f : 1\n`; `p: [1, *f]\n` and the flow continuation `p: [1,\n  *f]\n`; `p: {k: *f}\n`;
       - multi-line anchors (analysis C6), each `head()` + the anchor `f` below + `p: *f\n`, where only a count that
         follows the whole node makes `p: *f` exceed the cap (totals 8,367,128 to 8,367,134): (a) a block mapping
         `l7: &f\n` + `  k<i>: *a6\n` for i = 1 to 6; (b) PyYAML's sequence at its key's column, `l7: &f\n` +
         6 × `- *a6\n`; (c) after an explicit key, `? &f\n` + 6 × `- *a6\n` + `: v\n`, and after a line-leading `:`,
         `? k\n: &f\n` + 6 × `- *a6\n` (analysis U13); (d) a column-0 flow continuation,
         `l7: &f\n  k: [*a6,\n*a6, *a6, *a6, *a6, *a6]\n`, and a column-0 quoted continuation,
         `l7: &f\n  q: "abc\nzzz"\n  k: [*a6, *a6, *a6, *a6, *a6, *a6]\n` (analysis U12); (e) the anchor alone on its
         line, `l7:\n  &f\n` + `  k<i>: *a6\n` for i = 1 to 6, the same with `  !!map &f`, and under a sequence entry,
         `l7:\n-\n  &f\n` + `  k<i>: *a6\n` (analysis U11); (f) tab separation, `l7:\t&f [*a6 ×6]\n` with
         `p:\t*f\n` instead of `p: *f\n`, and `l7: &f\t[*a6 ×6]\n` with `p: {q:\t*f}\n` (analysis U14);
       - a reused name (analysis I20, P8): `head()` + `r1: &a0 1\nr2: &g [*a6, *a6, *a6, *a6, *a6]\np: *a0\n`. Reusing
         `a0` takes id 7, which the new anchor `g` then overwrites, so `*a0` names `g` (7,093,859); a pass that
         resolves to the most recent anchor named `a0` counts 1;
       - an unknown alias after the over-budget one (analysis I21): `defs()` + `p: *f\nq: *undefined\n`;
     - regression guards, none refused by `BUDGET`, `BYTES`, `REUSED` or `TOO_DEEP`: `defs()` alone; `defs()` followed
       by `p: "*f"\n`, `p: '*f'\n`, `p: x*f\n`, `p: x *f\n`, `p: 1 # *f\n`, `p: |\n  *f\n`, the plain-scalar
       continuation `p: foo\n  *f\n` (the scalar `foo *f`) and the unknown alias `p: *undefined\n`;
       `defs()` + `q: *undefined\np: *f\n` (the pass stops at the unknown alias, after which `yaml_serde` loads
       nothing, I21); `defs()` +
       `--- *f\n` (an alias in a second document, which `yaml_serde` never replays); `head()` + `r1: &a0 1\np: *a0\n`
       (727,513) and `head()` + `r1: &a0 1\nr2: &g [*a6 ×5]\n` (3,910,682); and `&k a: *k\n` (the anchor is on the
       key scalar, already closed) equals `digest_of(b"a: a\n")`;
     - a shared-ref bundle is admitted with the digest of its alias-free equivalent: `digest_of(shared)` is `Ok` and
       equals `digest_of(expanded)`, where `shared` is these lines, each ending in `\n`:
       `problem: &p {type: object, properties: {title: {type: string}}}`, `actor: &id001`, `  kind: human`,
       `  handle: someone`, `history:`, `- actor: *id001`, `- actor: *id001`, `base: &b {k: 1}`, `m:`, `  <<: *b`,
       `  n: 2`, `paths:`, `  a: {responses: {'400': *p, '500': *p}}`, `  b:`, `  - *p` (several aliases to
       small anchors, PyYAML's `&id001` form under a column-0 sequence, a merge key; the document has 62 node events
       of its own, and its aliases expand to 52 events and 151 bytes) and `expanded` is the same document with no `&`
       and each alias replaced by its anchor's content in flow form (`yaml_serde` does not apply merge keys, so `<<`
       stays a key in both).

     On the red commit the budget documents fail inside `yaml_serde` (`"not YAML (repetition limit exceeded)"` or
     `"recursion limit exceeded …"`), so the function fails on its first assertion (`laughs()`, `BYTES`); the guards
     and the bundle already hold there.
  2. `a_tag_directive_is_refused_by_the_pre_pass` (analysis U16; plan.md § Operator decisions R2-01 and R2-02, R2-02):
     each of these is `Err` with detail exactly `TAGS`: `tag()` + `---\na: !e!x 1\n` (one directive, used); `tag()` +
     `---\na: 1\n` (declared, not used); `%YAML 1.2\n` + `tag()` + `---\na: 1\n`; `---\na: 1\n...\n` + `tag()` +
     `---\nb: 1\n` (in a second document, whose directives the token scan reads before the second document's `---`,
     so this is the scan's refusal, not `yaml_serde`'s "more than one document"); `--- |\n  text\n` + `tag()` + `---\nb:
     1\n` (a column-0 directive after a top-level block scalar with indented content, which libyaml reads as a directive
     of the second document; U18 (b) replaces the earlier `--- |\ntext\n` form, on which libyaml stops at `text` before
     the directive, see the guards); the five U18 shapes (analysis P38-P41), each followed by `tag()` + `---\na: !e!x
     1\n`: `a: b\n  "\n`, `- |\n "\n`, `a: |1\n  x\n "\n`, `k: [#,"\n]\n` and `k: {"a":","}\n` (each under 60 bytes;
     libyaml ends the first document at the column-0 `%TAG` and reads it as a directive of the second, where the round 1
     code gives "more than one document" in microseconds); and the U16 shape at small size, `%TAG !e! tag:` + 256 ×
     `a` + `\n---\n` + 64 × `- !e!x 1\n` (850 bytes; on the red commit libyaml copies about 17 kB of tags); and, one per
     line break other than `\n` (analysis U17: libyaml starts a line at column 0 after each of them), `# c<br>%TAG !e!
     tag:example.com,2026:<br>---<br>a: !e!x 1<br>` with `<br>` being `\r`, then `\u{85}` (NEL), then `\u{2028}` (LS),
     then `\u{2029}` (PS) throughout (four documents, each under 60 bytes; the round 1 pre-pass splits on `\n` only, so
     each is one comment line to it, and on the red commit each parses `Ok` in microseconds, which keeps the function
     failing on its first assertion). In the same function: `%YAML 1.2\n---\na: 1\n` equals `digest_of(b"a: 1\n")`; none
     of these is refused by `TAGS`: `a: !!str 1\n` (a tag through the default `!!` handle); the column-0 case of
     analysis C4, `--- "abc\n%TAG !e! x\n"\n` (a column-0 `%TAG` line inside a multi-line quoted scalar, which libyaml
     does not read as a directive); `a: |\n  %TAG !e! x\nb: 1\n` (`%TAG` text in block-scalar content); `# %TAG !e!
     x\nb: 1\n` (a comment); and `--- |\ntext\n` + `tag()` + `---\nb: 1\n`, which is `Err` with `yaml_serde`'s "more
     than one document" (libyaml's scanner reads `text`, at column 0 below the top-level block scalar's indent, as a
     plain scalar and the `%TAG` line as its continuation, so no directive token exists; the token scan stops at the
     scanner error "mapping values are not allowed in this context" and the events pass admits at the same error;
     planner probe, U19 (a)). Every `TAGS` case of this function is refused by the token scan (planner probe of the
     scan, 2026-12-30), with the detail unchanged. On the red commit the first document parses (`Ok`, the expanded tag
     `tag:example.com,2026:x` is accepted untyped), so the function fails on the detail assertion.
  3. `the_first_refusal_in_stream_order_decides` (analysis U10, U18; plan.md § Operator decisions R2-01 and R2-02,
     order of checks and precedence, U18 (b)): `deep()` + `laughs()` is exactly `TOO_DEEP`, and `laughs()` + `deep()`
     is exactly `BYTES` (the alias over the byte cap in `laughs()`'s last line comes before the 129th collection);
     `tag()` + `---\n` + `laughs()` is exactly `TAGS` (the token scan), and `laughs()` + `...\n` + `tag()` +
     `---\nb: 1\n` is exactly `TAGS` (U19 (a): the token scan reaches the second document's directive and runs before
     the events pass counts any alias; under U18 (b) this case gave `BYTES`); `deep()` + `...\n` + `tag()` +
     `---\nb: 1\n` is exactly `TOO_DEEP` (the token scan stops at the 129th open `[` token, before the directive) and
     `tag()` + `---\n` + `deep()` is exactly `TAGS`.
     Real collection depth, as libyaml reads it (U18 (b)), each exactly `TOO_DEEP`:
     - `# c\r` + 129 × `- ` + `x\r` (264 bytes; libyaml takes the `\r` as a line break, analysis U17);
     - the five U18 shapes (analysis P38-P41), each followed by 129 × `[` and `\n`: `a: b\n  "\nc: ` + `[`¹²⁹,
       `- |\n "\n- ` + `[`¹²⁹, `a: |1\n  x\n "\nb: ` + `[`¹²⁹, `k: [#,"\n` + `[`¹²⁹ and
       `k: {"a":","}\nc: ` + `[`¹²⁹ (138-146 bytes; the round 1 code admits each, and `yaml_serde` stops at its
       recursion limit in under 1 ms);
     - a two-line staircase: 64 × `- `, `\n`, 128 spaces, 65 × `- `, `x\n` (389 bytes; the round 1 count is 66, the
       real depth 129; the round 1 code admits it to `yaml_serde`'s recursion limit).

     Not refused by `TOO_DEEP`: `# c\r` + 128 × `- ` + `x\r`; the staircase's twin with 64 × `- ` on its second line
     (depth 128; `Ok`); and `x: ` + 127 × `[` + `http://x` + 127 × `]` + `\n` (real depth 128, `Ok`; the round 1 count
     took the `:` inside the plain scalar for an implicit pair and refused it). On the red commit `deep()` + `laughs()`
     holds, `laughs()` + `deep()` gives `TOO_DEEP` instead of `BYTES` (the round 1 pre-pass scans the whole document
     for nesting before anything else), so the function fails on that assertion. Its remaining cases are small and
     end within milliseconds there: the `TAGS` cases fail inside `yaml_serde` or give `TOO_DEEP`, the U18 and
     staircase forms reach `yaml_serde`'s recursion limit, and `x: http` gives `TOO_DEEP`.
  4. `replayed_bytes_and_rebound_aliases_are_refused_by_the_pre_pass` (analysis U15 and I23; plan.md § Operator
     decisions R2-01 and R2-02, size and total, replay-time binding):
     - each of these is `Err` with detail exactly `BYTES`: `long_head(X)` + `p: *b5\n`, `long_head([X])` +
       `p: *b5\n` and `long_head({X: 1})` + `p: *b5\n` (the bytes of a scalar anchor, of a string written inside a
       collection anchor, and of a mapping key, each carried through five levels of nested aliases);
     - each of these is `Err` with detail exactly `REUSED`: analysis P30, `x: &a 1\ny: &a 2\np: [*a, *a]\nw: &g [1, 2,
       3, 4, 5]\n` (50 bytes; `p`'s aliases resolve to id 1, which `g` then takes over), and analysis P32, `head()` +
       `r1: &a0 1\np: [*a0, *a0]\nr2: &g [*a6, *a6, *a6, *a6, *a6]\n` (361 bytes; refused at `&g` with 727,514 events
       counted; the events-only counter admitted it at 3,910,684 while `yaml_serde` would replay about 10.3 M);
     - guards, none refused by `BUDGET`, `BYTES` or `REUSED`: `long_head(X)` alone (2,396,672 bytes);
       `long_head(X)` + `p: *b4\n` (2,658,816 bytes) and `long_head({X: 1})` + `p: *b4\n` (2,700,360 bytes);
     - guards with digests: `x: &a 1\ny: &a 2\np: [*a, *a]\n` (a reused name, no later anchor) equals
       `digest_of(b"x: 1\ny: 2\np: [2, 2]\n")`; `x: &a 1\np: *a\ny: &a 2\nw: &g [1]\n` (the alias resolved to
       the first `a`, id 0, before the reuse; `g` takes over id 1, which no alias used) equals
       `digest_of(b"x: 1\np: 1\ny: 2\nw: [1]\n")`;
     - a shared-ref bundle with modest strings is admitted with the digest of its alias-free equivalent:
       `digest_of(shared_text)` is `Ok` and equals `digest_of(expanded_text)`, where `D` is the 93-byte description
       `A problem details object as defined by RFC 9457 and returned with every 4xx and 5xx response.` (no comma, so
       it stays one plain scalar in flow context), `shared_text` is `problem: &p {type: object, description: D}\n` +
       `errors: {'400': *p, '404': *p, '409': *p, '500': *p}\n` (188 bytes; its aliases expand to 24 events and 456
       bytes) and `expanded_text` is the same with `&p ` removed and each `*p` replaced by
       `{type: object, description: D}` (665 bytes).

     On the red commit the three `long_head` refusals and P32 fail inside `yaml_serde` with
     `"not YAML (repetition limit exceeded)"` (planner probe through `digest_of` at `4d35af68`, release: within 3 ms,
     peak under 6 MB), and P30 parses (`Ok`, `p` being two copies of `w`), so the function fails on its first `BYTES`
     assertion; the guards and the bundle already hold there (the `long_head` guards give the repetition-limit error,
     which none of the three details matches).

  5. Adjust the round 1 function `nesting_after_a_document_marker_or_a_byte_order_mark_is_refused_by_the_pre_pass`
     (analysis U18; plan.md § Operator decisions R2-01 and R2-02, U18 bullet, outcomes that change). Five of its
     documents are ones libyaml stops on with an error before the 129th collection, so under real depth they keep
     `yaml_serde`'s own detail: "`--- - - …`" (block sequence entries are not allowed after `--- ` on its line),
     "`... [`" (did not find expected <document start>, reported as "more than one document"), "`--- [` after an
     unclosed quoted scalar" (found unexpected document indicator), "`--- [` after an unclosed flow collection" (did
     not find expected node content) and "a byte-order mark on a later line, then `- - …`" (did not find expected
     key). Move them out of the refused list into a second list whose documents must each be `Err` with a detail other
     than `TOO_DEEP`; the other fourteen documents stay exactly `TOO_DEEP`, and the admitted function beside it is
     unchanged (planner probe of every document against libyaml-rs 0.3.0, 2026-12-30). On the red commit the five
     give `TOO_DEEP`, so the function fails on that assertion; each document is under 300 bytes.

  6. `many_tag_directives_after_a_blank_line_are_refused_before_the_duplicate_check` (analysis U19; plan.md
     § Operator decisions R2-01 and R2-02, U19 bullet). The one document is built in the test: `\n`, then
     `%TAG !h<i>! p\n` for i = 0 to 8,191 (8,192 distinct handles, one-byte prefixes), then `---\na: 1\n`, 121,780
     bytes (assert the length). The leading `\n` is the shape that evaded U18 (b)'s byte-0 early-out. Call
     `digest_of` on it three times, timing each call with `Instant` and asserting right after each call, before
     anything else, that it is `Err` with detail exactly `TAGS`. The detail assertion is the primary one. Only after
     the three calls, assert that the fastest of the three is under `Duration::from_millis(250)`, with a message that
     gives all three times.
     - *Red commit*: `yaml_serde` runs libyaml's duplicate check over all 8,192 handles (about 33.5 M `strcmp`s) and
       parses `Ok` in about 1.35 s in the test profile (0.10 s in release; planner probe, unloaded, scratch build of
       libyaml-rs 0.3.0 and `yaml_serde` 0.10.7, 2026-12-30). The function therefore fails on its first detail
       assertion within seconds, with no timing taken. Memory stays small: the handles and prefixes are copied once.
     - *Scaffold*: the same, through the JSON-then-YAML order.
     - *After the fix*: the token scan refuses at the second token, in about 0.35 ms in the test profile, so the bound
       has a margin of about 700 times. A fix that relied on the events pass's DOCUMENT-START backstop alone would
       spend about the red commit's 1.35 s in the duplicate check, five times the bound, and fail it.
     - *Why n = 8,192*: at 16,384 the red commit takes 4.8 s in the test profile, and the analysis's 256 KiB
       (20,489 directives, 1.2-1.6 s in release) would take over 10 s unoptimised. At 4,096 (0.28 s) the backstop-only
       time would sit too close to the bound.
     - *Not flaky under load*: the bound is fixed, not derived from a measured parse (review round 1, R1-03), and it
       applies to the fastest of three calls, so one call descheduled under load cannot fail it. T042-R2's 100 runs
       under load record its worst case in R11.

  Prerequisite: none (T042 done). Modifies: `crates/studio-core/tests/parse_bound.rs`; `red.sh` adds
  `specs/006-studio-core-follow-ups/reviews/phase-3/red-fix-2.log` and `check-red-fix-2.log` and modifies
  `specs/006-studio-core-follow-ups/reviews/phase-3/red-commits`
- [x] T034-R2 [US5] Implement the token scan and the events pass exactly as plan.md § Operator decisions R2-01 and
  R2-02 defines them (R2-01, R2-02, U18 (b) and U19 (a)), in two steps, committed together as the green change:
  1. **Manifests (the direct dependency).** In the root `Cargo.toml` `[workspace.dependencies]` add
     `libyaml-rs = "=0.3.0"` with the comment `# published 2026-03-11; already locked through yaml_serde`, and in
     `crates/studio-core/Cargo.toml` `[dependencies]` add `libyaml-rs = { workspace = true }`. Refresh the lockfile
     offline (`cargo check -p studio-core --offline`, not `cargo update`). `git diff Cargo.lock` must show exactly one
     added line, `"libyaml-rs",` in the `dependencies` list of the `studio-core` package, and no `[[package]]` added
     or changed; `.github/security-age-exceptions.json` stays unchanged (libyaml-rs 0.3.0 was published
     2026-03-11, so the supply-chain gate's 14-day rule needs no entry); `npm run hygiene` passes (`cargo-pins`).
  2. **`crates/studio-core/src/contract.rs`.** In `parse_document`, after the JSON-led branch:
     - the **token scan** (U19 (a); plan.md § Operator decisions R2-01 and R2-02, U19 bullet), which replaces U18
       (b)'s byte-0 early-out (no textual check is written): in the wrapper submodule below, a second heap-allocated
       libyaml-rs parser set up as `yaml_serde` 0.10.7 sets up its own (UTF-8 encoding, input string, the same
       `bytes`, byte-order mark included), driven only by `yaml_parser_scan` (never `yaml_parser_parse` on it), each
       token deleted with `yaml_token_delete` before the next and on every early return, `Drop` calling
       `yaml_parser_delete`. From each token's type alone it keeps `opened` (set by the first token other than
       STREAM-START and VERSION-DIRECTIVE) and `depth` (+1 at BLOCK-SEQUENCE-START, BLOCK-MAPPING-START,
       FLOW-SEQUENCE-START and FLOW-MAPPING-START, -1 and never below 0 at BLOCK-END, FLOW-SEQUENCE-END and
       FLOW-MAPPING-END). It refuses at a TAG-DIRECTIVE token with the fixed detail `"%TAG directive"` (no limit
       constant). It stops and goes on to the events pass at STREAM-END, at a DOCUMENT-START token when `opened` is
       already set (the second document's `---`), at the collection-start token that makes `depth` `MAX_NESTING + 1`,
       and when `yaml_parser_scan` fails (a scanner error, which the next stages meet at the same place). The wrapper
       hands the rest of `contract.rs` a safe outcome only (refuse, or go on). No byte-order mark is skipped (libyaml
       reads `\u{FEFF}%TAG …` as a scanner error, not a directive). The textual nesting scan of T034 is removed:
       `nesting_exceeds`, `NestingScan`, `FlowLevel` and their helpers (`is_document_marker`, `is_blank_or_end`) are
       deleted along with every line split, so no U17 splitter is written. `MAX_NESTING` (128) stays and now bounds the
       events pass's depth and the token scan's depth stop;
     - then the **events pass** (the alias pass of R2-01, extended by U18 (b)) on the same `bytes`: one private,
       heap-allocated libyaml-rs parser wrapper set up as
       `yaml_serde` 0.10.7's `src/libyaml/parser.rs` (UTF-8 encoding, input string), `Drop` calling
       `yaml_parser_delete`, each event deleted before the next and on every early return, anchor names copied out
       first, every `unsafe` block with a `// SAFETY:` comment. The wrapper is an inline private submodule of
       `contract.rs` (for example `mod libyaml_events { … }`) whose first lines are
       `#![deny(clippy::undocumented_unsafe_blocks)]` (analysis L16) and `#![deny(unsafe_op_in_unsafe_fn)]` (analysis
       L17: every unsafe operation inside an `unsafe fn` of the wrapper is in its own commented `unsafe` block); every
       libyaml-rs call and every `unsafe` block of the pass is inside it, and it hands the counting code safe values
       (the event kind, the copied anchor or alias name, a Scalar event's `data.scalar.length`, and for a
       DocumentStart event whether it carries a `%TAG` directive, read as
       `data.document_start.tag_directives.start != data.document_start.tag_directives.end` by comparing the two
       pointers, with no dereference, before the event is deleted). **Depth and `%TAG` (U18 (b))**, checked over the
       first two documents: a depth counter, +1 at each SequenceStart and MappingStart, -1 at each SequenceEnd and
       MappingEnd, refusing with `format!("nesting deeper than {MAX_NESTING}")` at the start event that makes it
       `MAX_NESTING + 1` (before that event is counted for the budget); a DocumentStart that carries a directive refuses
       with `"%TAG directive"` (the backstop of U19 (a): unreachable once the token scan has gone on, kept for a later
       change to the scan's stop rules). Within the pass the first refusing event in stream order decides. **The
       budget** counts the first document only and stops counting at its `DocumentEnd`; in the second document the pass
       ignores anchors and aliases and reads on for depth and `%TAG` only. The counting: `names` (`HashMap` from the
       copied name to id, with `id = names.len()` before the insert) and `slots` (`Vec` of `Open` / `Closed { events,
       bytes }`, each with a `used` flag, pushed or overwritten at `id`); an anchor event whose `id < slots.len()` and
       whose slot is `used` refuses with `"alias expansion through a reused anchor name"` (I23), otherwise the slot
       becomes `Open` and unused; the document's own node-event and scalar-byte counts; a running total of replayed
       events and bytes; a stack of open collections (anchor id, own node-event count, own scalar-byte count and both
       total components at the start); a scalar anchor closes with size (1, its `data.scalar.length`), a collection
       anchor at its end event with (own node events since its start + total events added inside it, own scalar bytes
       since its start + total bytes added inside it); an alias marks its slot `used`, refuses when the slot is `Open`
       with the events detail (a self-reference, or after a reused name an id a later anchor may take over, I25),
       otherwise adds both components of its size and refuses when the total's events exceed `const ALIAS_EXPANSION_CAP:
       usize = DOCUMENT_CAP / 2 * 3;` with `format!("alias expansion over {ALIAS_EXPANSION_CAP} events")`, else when the
       total's bytes exceed `const ALIAS_EXPANSION_BYTE_CAP: usize = DOCUMENT_CAP;` with `format!("alias expansion over
       {ALIAS_EXPANSION_BYTE_CAP} bytes")`; the pass admits at the second `DocumentEnd` or at `StreamEnd`, at an unknown
       alias in the first document and at a libyaml error;
     - then `yaml_serde::from_slice`, unchanged.

     Update the doc comments of the module (**Bounded parsing**), `digest_of`, `parse_document`'s passes and
     `MAX_NESTING`'s neighbours to name the five refusal details, the order (JSON routing, token scan, events pass,
     `yaml_serde`) and the precedence (a directive the scan reaches first, then stream order within the events pass),
     say that depth is real collection depth counted on libyaml's events, say why a single `%TAG` directive is refused
     (libyaml copies its prefix into every node that uses its handle) and why it is refused at its token (libyaml's
     parser compares every `%TAG` handle with every earlier one before DOCUMENT-START,
     `yaml_parser_append_tag_directive`), say why the scan stops at 129 open collections (libyaml's simple-key walk
     grows with flow depth) and that the events pass's DOCUMENT-START check is a backstop, and
     say that the wrapper is an `unsafe` wrapper over libyaml-rs's C-style API (c2rust-transpiled Rust, no foreign
     code), not FFI; drop the doc comment of the removed textual scan. Every existing test still passes, every
     `parse_bound` case included, with the five R1-01 documents as T030-R2 item 5 adjusts them, and T030-R2 item 6
     meets its 250 ms bound (FR-007; research.md R6).

  Prerequisite: T030-R2. Modifies: `Cargo.toml`, `crates/studio-core/Cargo.toml`, `Cargo.lock`,
  `crates/studio-core/src/contract.rs`
- [x] T040-R2 [P] [US5] In `crates/studio-core/README.md`: in "Known limits", rewrite the entry "The leftover parse is
  bounded for nesting, not for every document": nesting is now bounded by real collection depth, counted on the
  parser's own events (more than 128 levels refused; a few deep documents the old textual count admitted are now
  refused, U18 (b)); the pre-pass now also refuses any `%TAG` directive (detail
  `"%TAG directive"`, with one sentence on why: the parser copies the directive's prefix into every node that uses its
  handle, so one directive in a few hundred kilobytes can allocate gigabytes; and one on when: at its token, in a
  first scan that runs before the parser compares any `%TAG` handles, so a stream of hundreds of thousands of
  directives is refused in milliseconds, with T041-R2's 4 MiB figure, where the parser's own duplicate check would
  have taken minutes, 465 s at 4 MiB in release per analysis U19), alias expansion over 6,291,456 parser
  events or over 4,194,304 replayed scalar bytes, and an alias rebound through a reused anchor name (all four details
  quoted; the event cap is as many events as the densest document within the
  4 MiB size cap holds, the byte cap is that size cap), and a bundle that shares objects through aliases is admitted
  within the budget; the leftover parse is bounded by the largest of the nesting worst case and the largest admitted
  expansions (the figures T041-R2 records), each including the libyaml scans the checks add; remove the sentences
  that call `%TAG` directives and aliases unbounded, their timings (the round 1 directive-count timings and "over a
  minute in release", which analysis U19 found understated, included), any mention of a limit of 16 directives, and
  "about 100 kB … can exhaust memory". In "Host guidance", add the `Actual::Unparseable` details as
  contracts/rust-api.md § Host guidance now lists them (FR-007; R2-01, R2-02 as changed by U16 (refuse every `%TAG`),
  U18 (b), U19 (a); analysis I19). Prerequisite: T034-R2. Modifies:
  `crates/studio-core/README.md`
- [x] T041-R2 [US5] In `crates/studio-core/examples/leftover_parse.rs` stop reporting `%TAG` directives and aliases as
  "not bounded by the pre-pass". Measure instead, worst of 5, unloaded, each printed with its size and outcome
  (`parsed` or the refusal detail):
  - **the largest admitted expansions** (analysis C5, U15), each found by raising n until the outcome becomes a
    refusal, printing n and the refusal detail at n + 1, and each required to be `parsed` at n. Measure them before
    the 4 MiB nesting shapes, each in its own process (or first in the run) so that the `VmHWM` printed after it from
    `/proc/self/status` on Linux belongs to it:
    - *events*: the R2-01 shape with empty items, `a: &a ['','',…]` then `b: [*a,*a,…]` (n items, n aliases, 0
      bytes): n = 2,507, total n(n + 2) = 6,290,063 events; n = 2,508 is refused with the events detail (analysis I22,
      recomputed for the event count; planner probe 0.65 s, 0.49 GB in release);
    - *bytes, many short strings*: the same shape with one-letter items, `a: &a [x,x,…]`: n = 2,048, total n² =
      4,194,304 bytes (exactly the byte cap) and 4,198,400 events; n = 2,049 is refused with the bytes detail (planner
      probe 0.57 s, 0.45 GB);
    - *bytes, one long string*: `a: &a ` + a 4,096-byte plain scalar, then `b: [*a,*a,…]`: n = 1,024 aliases
      (exactly the byte cap) is `parsed`, n = 1,025 is refused with the bytes detail (planner probe 5 ms, 11 MB);
  - **the events pass's own cost**: the densest alias-free shape, 16,384 lines of 128 compact `?` indicators (4 MiB,
    6,275,074 events), with its outcome;
  - **refused blowups**, each timed until the refusal and printed with its detail: the R2-01 shape with `1` items
    grown to `DOCUMENT_CAP` (refused with the bytes detail); analysis P33 at size, `a: &a ` + a 2 MiB plain scalar
    and `b:` with as many aliases as fill 4 MiB (refused with the bytes detail at the third alias; before the
    weighted budget this was about 1.1 TB of value); and `laughs()`'s seven-level chain (refused with the bytes
    detail);
  - **`%TAG`** (analysis U16, U18 (b), U19 (a)): time the refusal of analysis P36c, `%TAG !e! tag:` + a 2 MiB prefix,
    `---`, then `- !e!x 1` lines up to 4 MiB, and of the same document behind `%YAML 1.2\n`. Each must be refused
    with `"%TAG directive"` by the token scan, before any tag copy (before U16 `yaml_serde` aborted on it after 2.3 s;
    planner probe of the scan behind `%YAML 1.2`: 13.9 ms in release);
  - **the `%TAG` duplicate check is never reached** (analysis U19; plan.md § Operator decisions R2-01 and R2-02, U19
    bullet): the analysis's shapes at 4 MiB, each n `%TAG` lines with distinct handles and one-byte prefixes filling
    the document. *Blank*: `\n`, then `%TAG !<h>! p\n` with the handles `<h>` the distinct words over
    `[0-9a-zA-Z_-]` in shortlex order (318,915 directives), then `---\na: 1\n`. *T041-R2's first form*:
    `%YAML 1.2\n`, then `%TAG !h<i>! p\n` for i = 1 to n (253,258), then `---\na: 1\n`. *Comment*: as blank with
    `# c\n` first. *Second document*: as blank with `a: 1\n...\n` first and `---\nb: 1\n` last. Each must be refused
    with `"%TAG directive"`, which the example checks: any other outcome fails the measurement. Print n, the time to
    the refusal and `VmHWM`, in each profile. Run each in its own child process with a 60 s limit; a run that hits
    the limit fails the measurement. Before U19 (a) the events pass took 465 s, 323 s, 25.2 s (comment, 1 MiB) and
    27.5 s (second document, 1 MiB) in release (analysis U19). The planner probe of the scan alone refused each 4 MiB
    shape within 3.3 ms in release;
  - **the token scan's own cost** (U19 (a)): the slowest admitted shape the planner found for the scan, content held
    at flow depth 127 (`x: ` + 127 `[`, then `a,` repeated to 4 MiB, then `a` and 127 `]`), printed with its outcome
    (`parsed`) and the time of the whole parse (planner probe, release: scan 1.10 s, events pass 1.11 s, `yaml_serde`
    1.56 s);
  - **nesting under real depth** (U18 (b)): time the refusal of the staircase of T041 (now refused with
    `"nesting deeper than 128"`) and of each U18 shape (analysis P38-P41) grown to 4 MiB with `[` (for example
    `a: b\n  "\nc: ` + `[` up to 4 MiB; at 556b4ec5 these ran 51-53 s at 128 KiB and past 60 s at 4 MiB), each
    printed with its refusal detail; and as the check that tag copies stay linear without a directive, the densest
    default-handle shape, `k: [` + `!!a,` × n + `a]\n` filled to 4 MiB (each node's tag copy is
    `tag:yaml.org,2002:a`; the key keeps it off the JSON-led path, and the last item carries no tag because a tag may
    be followed by `,` but not by `]`, analysis C7), printed with its outcome, time and `VmHWM`; its outcome must be
    `parsed` (the analysis measured 0.34 s, 211 MB, 1,048,584 events and 19.9 MB of tag copies in release), and a
    refusal or a parse error fails the measurement.

  The admitted nesting shapes stay as they are (flow nesting held at 128, 128 compact levels per line, the marker,
  byte-order-mark, implicit-pair and duplicate-key forms); their times now include the events pass, and the staircase
  moves from the admitted shapes to the refused ones. Re-run
  `cargo run -p studio-core --example leftover_parse --frozen` and the same with `--release`, and replace
  `evidence-leftover-parse-test.log` and `evidence-leftover-parse-release.log` (redacted). In
  `specs/006-studio-core-follow-ups/research.md` R11, leftover-parse row: drop the "Not bounded by the pre-pass" clause;
  record the three largest admitted expansions (n, time, peak), the densest alias-free shape and the refusal times with
  their logs; state the leftover bound as the largest of those expansions and the nesting worst case, updating 7.91 s /
  1.68 s only if the new run exceeds it; drop the round 1 `%TAG` directive-count figures, and record instead: the
  P36c refusals (at byte 0 and behind `%YAML 1.2`, both by the token scan); the four 4 MiB duplicate-check shapes
  refused by the token scan, with n, time and peak, beside the analysis's U18 (b) figures (465 s at 4 MiB, release);
  the token scan's own cost on the flow-depth-127 shape; and the default-handle tag shape (analysis I19); record the
  staircase and the U18 shapes as refused, with their refusal times; attribute the review's alias figures to
  `round-2.md` if kept. This example is the evidence for the alias shape at size: no automated test covers it, because a
  test at size would also run on the scaffold in `tdd-check.sh` check 3, where no budget exists, and could exhaust
  memory there (analysis C5, accepted; the fix note says so) (SC-003; research.md R6). Prerequisite: T034-R2. Modifies:
  `crates/studio-core/examples/leftover_parse.rs`, `specs/006-studio-core-follow-ups/research.md`, the two evidence logs
  under `specs/006-studio-core-follow-ups/reviews/phase-3/`
- [x] T042-R2 [US5] Fix-round evidence, redacted into `specs/006-studio-core-follow-ups/reviews/phase-3/`, with names
  that do not overwrite round 1's (`evidence-round-2-*.log`): `cargo fmt --all --check`;
  `cargo clippy --workspace --all-targets --frozen -- -D warnings`; `cargo test --workspace --frozen`;
  `npm run hygiene`; the `unsafe` lints (analysis L16, L17, `evidence-round-2-unsafe-lint.log`):
  `grep -n 'undocumented_unsafe_blocks\|unsafe_op_in_unsafe_fn\|unsafe\|^mod \|^}' crates/studio-core/src/contract.rs`,
  showing the `#![deny(clippy::undocumented_unsafe_blocks)]` and `#![deny(unsafe_op_in_unsafe_fn)]` lines at the top of
  the wrapper submodule and every `unsafe` of the file inside that submodule's lines, then two negative runs, each in
  its own scratch copy of HEAD outside the repository (`git archive HEAD`), with the same clippy command: (1) after
  deleting one `// SAFETY:` comment in the wrapper, which must fail with `clippy::undocumented_unsafe_blocks` at that
  block; (2) after removing the `unsafe { … }` around one operation inside an `unsafe fn` of the wrapper (keeping the
  operation), or, when the wrapper declares no `unsafe fn`, after adding one to the submodule whose body dereferences a
  raw pointer with no block, which must fail with error E0133 under `unsafe_op_in_unsafe_fn` (the clean run above is the
  passing half of both); `git diff <phase base> HEAD -- Cargo.lock` (`evidence-round-2-lockfile.log`: only
  `"libyaml-rs",` added to studio-core's dependencies, no package added); `node scripts/supply-chain/check.mjs --online`
  (`evidence-round-2-supply-chain.log`; expected to pass with 0 entries; if index.crates.io or api.osv.dev cannot be
  reached from the sandbox, the log says so and CI's `supply-chain` gate is the evidence);
  `cargo build -p studio-core --examples --frozen` then `parse_bound` 100 runs under load
  (`evidence-parse_bound-round-2.log`; the timing cases 1 to 4 are unchanged, so their R11 rows change only if a
  worst case rises; T030-R2 item 6's fastest-of-three time is recorded in its R11 row, worst case and median);
  `.specify/extensions/story/scripts/tdd-check.sh 3`, expected `pass` with the same base and scaffold results as T042:
  on the base, build errors only `E0432`, only in new binaries (cargo may stop after the first failing target, as the
  recorded run did after `spawn_transient.rs`, so not every new binary need appear), and on the scaffold the new
  binaries failing on assertions; `red-fix-2.log` showing the five new functions and the round 1 function T030-R2 item 5
  adjusts failing on an assertion, not an abort, a signal or a build error (function 6 on its detail assertion, after
  about 1.4 s); and
  `git diff <phase base> HEAD --stat -- crates/studio-core/tests/` still listing only the four new files. The fix note
  `round-2-fixes.md` (speckit-story-fix step 6) gives R2-01 as fixed under option (b) refined and weighted (analysis U15
  (a), I23 and I25 included) and R2-02 as fixed under U16 (refuse every `%TAG`) (every `%TAG` directive refused), both
  with the red test of T030-R2, U18 as decided under option (b) (nesting on the events pass) and U19 as decided under
  option (a) (the token scan refuses `%TAG` first, with T030-R2 item 6 and T041-R2's 4 MiB refusals as evidence, and
  the two-documents scope accepted); records analysis C5 as accepted with the T041-R2 example as evidence; and names
  the libyaml-rs wrapper as a phase review focus for what the lints cannot check (both parsers stay on the heap and
  never move, every event and every token is deleted on every early return, `Drop` deletes each parser) (analysis
  L16, L17) (FR-007, FR-017, SC-003). Prerequisites: T030-R2, T034-R2, T040-R2, T041-R2. Modifies: the
  evidence files, `tdd-check.json` and `round-2-fixes.md` under `specs/006-studio-core-follow-ups/reviews/phase-3/`

**Checkpoint**: every behaviour item of User Story 5 is covered.

---

## Phase 4: Tests and packaging (Priority: P3) — User Story 6 (FR-012, FR-013, FR-014, FR-015, FR-016)

**Goal**: safe scratch and claim directories, no test-only binary in a release build, no fake-service dependency on
`tests/`, no unread logs, and a readiness-race integration test.

**Independent test**: `test_dirs` and `packaging` pass at HEAD and fail at the red commit; `readiness_race` passes
100 of 100 under load; the packaging evidence of quickstart.md shows no `studio-fake-service` in a release build.

**Decision D3 (analysis I8, U6, U7).** Operator decision D3, option (a) (operator, 2026-12-29, relayed by
orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): the claim code the tests use stays test-side in
`crates/studio-core/tests/common/claims.rs`, included by the plain `pub mod claims;` that `tests/common/mod.rs`
already declares on the phase 4 base, and gains the `check_claim_dir` and `create_fresh` stubs. The fake service
example gets its own duplicate copy, `crates/studio-core/examples/support/claims.rs`, so it depends on nothing under
`tests/` (FR-014). No test file `#[path]`-includes a file that is missing on the phase 4 base (so U7's path spelling
is moot), and `tests/common/mod.rs` builds fully on the base. One placement differs from the decision as relayed:
`scaffold.sh` refuses a scaffold commit that changes any file under `crates/*/tests/**`, so the two test-side stubs
enter with the red commit (as the scratch-name and staleness stubs of `tests/common/mod.rs` already do), and the
scaffold T043 adds only the example-side copy.

**Why each edited existing test file builds on the phase 4 base.** `tdd-check.sh` check 2 overlays HEAD's version of
every test file the phase changed on the base (and check 3 on the scaffold); a deleted file is not overlaid, so the
base keeps its own copy.

- `crates/studio-core/tests/common/claims.rs` (red commit: stubs; T047: bodies, claim directory): changed in place,
  never deleted, so its HEAD version, with `check_claim_dir` and `create_fresh`, is what the base build sees. It uses
  only `std`, `libc` (a normal unix dependency of the crate) and public `studio_core` items the base has
  (`studio_core::supervisor::PortPicker` today). It must also compile as a module of the base's and the scaffold's
  `src/bin/studio-fake-service.rs`, which still `#[path]`-includes it there and gets HEAD's copy through the overlay:
  so no dev-dependency, no `crate::` or `super::` path and no item of `tests/common/mod.rs`.
- `crates/studio-core/tests/common/mod.rs` (red commit: stubs of the scratch-name helper and the staleness check;
  T048; review round 2 fix round, T048-R2: the dep-info rule of operator decision phase 4 OP-01): `std` only, plus
  `claims::create_fresh` from the overlaid `claims.rs`. The locator computes the fake's path from
  `std::env::current_exe()`, never from `env!("CARGO_BIN_EXE_studio-fake-service")` (HEAD has no such bin), and from
  T048-R2 on reads the dep-info file beside the fake with `std::fs` only (no new dependency, no `env!` the base lacks).
  It keeps `pub mod claims;`. T048-R2 drops the `crate_dir` parameter of `check_fake_service`; its only callers are
  `fake_service()` in the same file and `Layout::check` in `tests/packaging.rs`, and both files are overlaid
  together, so the base and the scaffold builds see the new signature on both sides.
- `crates/studio-core/tests/packaging.rs` is new in phase 4 (absent on the base), so the rule "Existing tests" does
  not bind it; T045-R2 and T048-R2 edit it with `std` and `mod common;` only, so its overlay still builds on the base
  and on the scaffold, where it fails at run time as before (the manifest case, the locator finding no example-built
  fake), while its scratch-layout staleness cases pass there (Notes, "Phase 4 and the scaffold check").
- No other existing test file is edited in phase 4: `tests/supervision.rs` and `tests/host_exit.rs` keep
  `use common::claims::{..}`, which resolves on every tree; the review round 2 fix round leaves
  `tests/common/claims.rs` unchanged.

The new binaries (`test_dirs.rs`, `packaging.rs`, later `readiness_race.rs`) reach the claim code and the helpers
only through `mod common;`, so they build on the base too. The phase's final tests therefore build on the base and
fail there at run time (the manifest case of `packaging`, every test that launches the fake through the locator), so
check 2 gives exit 1 without `compileRed`; check 3 gives exit 1 on the scaffold for the same reasons (Notes).

### Scaffold

- [X] T043 [US6] Scaffold commit (no test file, no behaviour; examples side only): add
  `crates/studio-core/examples/support/claims.rs`, the fake service example's own copy of the claim code (D3, FR-014):
  (a) a verbatim **copy** (not a move) of the code of `crates/studio-core/tests/common/claims.rs` (`claim_path`,
  `release_port`, `claim_listener`, `unique_port`, `ClaimingPorts` and their private helpers, unchanged) and (b) the
  two new signatures, `pub fn check_claim_dir(path: &Path, euid: u32)` (creates `path` with
  `DirBuilder::new().mode(0o700).create()` when it is missing, then checks it; panics with the path named on
  refusal) and `pub fn create_fresh(path: &Path) -> std::io::Result<()>` (fails on an existing path), each with an
  `unimplemented!("Studio #31: ...")` body (data-model.md § Test-support entities "Scratch directory", "Port-claim
  directory"). Its module doc comment is written for both copies and names no path containing `tests/` (the T053
  grep must find no `tests/` under `examples/`). Nothing references the file yet and `examples/support/` has no
  `main.rs`, so cargo builds no new target and no behaviour changes; the fake service, `crates/studio-core/Cargo.toml`
  and every file under `crates/studio-core/tests/` are untouched. Run `scaffold.sh 4` (FR-012, FR-014; research.md
  R10). Prerequisite: T042. Adds: `crates/studio-core/examples/support/claims.rs`

### Red tests (commit alone, then `red.sh 4 phase`)

The red commit adds the `check_claim_dir` and `create_fresh` signatures, with `unimplemented!("Studio #31: ...")`
bodies, to `crates/studio-core/tests/common/claims.rs`, which then holds exactly the scaffold's
`examples/support/claims.rs` (byte-identical, doc comment included). The scratch-name helper and the locator's
staleness check live in `crates/studio-core/tests/common/mod.rs`, so their new signatures also enter the red commit
as `unimplemented!` stubs; `TempDir::new` and `fake_service()` are not changed in the red commit. The red tests reach
all of them through `mod common;` and fail on their assertions or on the stubs' panics (see Notes for what the
scaffold check cannot see there). Modifies: `crates/studio-core/tests/common/claims.rs`,
`crates/studio-core/tests/common/mod.rs`; adds the two files below. Prerequisite: T043.

- [X] T044 [P] [US6] Write `crates/studio-core/tests/test_dirs.rs`, through `mod common;`
  (`common::claims::{check_claim_dir, create_fresh}` and the scratch helper), touching only paths under its own private
  scratch directory, never the shared claim location (FR-012; research.md R10; data-model.md § Test-support entities
  "Scratch directory", "Port-claim directory"):
  - `check_claim_dir(path, euid)` refuses a symbolic link, a regular file, a group-writable and an other-writable
    directory, and a directory with a foreign owner (simulated by passing a different `euid`), each with a message
    naming the path; called on a missing path, `check_claim_dir` itself creates the directory with mode 0700, and a
    conforming existing one is reused unchanged (US6 scenario 6; analysis U4: no other public function creates it);
  - `create_fresh(path)` refuses an existing directory and creates a new one with mode 0700 (US6 scenario 1);
  - **unpredictable names** (analysis U1; US6 scenario 1, FR-012): two scratch directories created back to back by
    the scratch helper of `crates/studio-core/tests/common/mod.rs` with the same label get different names; neither
    name contains the process id in decimal (today's `<label>-<pid>-<counter>` name fails here); each name carries a
    random component of at least 16 hex digits (64 bits), so it cannot be derived from the pid, the label and a
    counter; each directory has mode 0700. That the random component is keyed per process rather than derived from
    the time is checked in review of T048 (`RandomState`), not by a test
- [X] T045 [P] [US6] Write `crates/studio-core/tests/packaging.rs`, through `mod common;` for the locator and its
  staleness check (FR-013, FR-014, FR-015; research.md R10; data-model.md § Test-support entities "Fake-service
  locator"):
  - `crates/studio-core/Cargo.toml` declares no `[[bin]]` for `studio-fake-service` and declares an `[[example]]`
    for it (US6 scenario 2); in the same test function, as a regression assertion beside that new behaviour,
    `crates/studio-core/tests/common/claims.rs` and `crates/studio-core/examples/support/claims.rs` (read through
    `env!("CARGO_MANIFEST_DIR")`) are byte-identical, so the duplicated claim code of D3 cannot drift;
  - after a supervised run the fake's working directory holds `requests.log` and no `requests-*.log` (US6 scenario 4);
  - the locator's staleness check, run on a private scratch copy of the crate layout: a missing fake is refused with a
    message naming `cargo build -p studio-core --examples`; a fake older than a file under `src/` or under `examples/`
    is refused; a fake newer than every file under `src/` and `examples/` is accepted, and so is a fake older than a
    file under `tests/` only (fixes-1 rationale: a test-only change does not rebuild the example). `Cargo.toml` and
    `Cargo.lock` are not compared (operator decision (a) on analysis I1; known limit, research.md R10), so no case
    asserts on them
  - **amended by operator decision phase 4 OP-01** (phase 4 review round 2, option A; plan.md § Phase 4 operator
    decisions OP-01 and OP-02): the staleness check compares the fake with the dep-info file cargo writes beside it,
    `<target>/<profile>/examples/studio-fake-service.d`, not with every file under `src/` and `examples/`. The fake is
    stale when that file is missing, or when the fake is older than any file it lists; a dep-info file that cannot be
    read is refused; every refusal names `cargo build -p studio-core --examples`, which clears it whenever the examples build succeeds. A file the
    dep-info file does not list (`examples/leftover_parse.rs`, a non-source file under `src/`, `tests/`) never makes
    the fake stale, and the fake's inputs outside the crate (`contracts/fixtures/mission-status.{openapi,routes}.json`,
    `crates/studio-stub/src/lib.rs`, N-02) are compared. The cases above that this changes, and the new ones, are
    T045-R2's (§ Review round 2 fixes)

### Green

- [X] T046 [US6] Move the fake service to an example: `git mv crates/studio-core/src/bin/studio-fake-service.rs
  crates/studio-core/examples/studio-fake-service/main.rs` and replace the `[[bin]]` entry of
  `crates/studio-core/Cargo.toml` with an `[[example]]` named `studio-fake-service`; no `required-features`, no
  `default-members` change (FR-013, SC-005; research.md R10)
- [X] T047 [US6] Implement the claim code in both copies with the same edit, so that
  `crates/studio-core/tests/common/claims.rs` and `crates/studio-core/examples/support/claims.rs` stay byte-identical
  (D3; T045 asserts it): implement `check_claim_dir` and `create_fresh` (only bodies and private items change, no
  public item is added, renamed or re-signed); the claim directory becomes `<tmp>/studio-core-test-ports-<euid>`: the
  private `claim_dir()` calls `check_claim_dir(path, geteuid())`, which creates the directory with
  `DirBuilder::new().mode(0o700).create()` when it is missing (an `AlreadyExists` race with another process falls
  through to the check) and then checks it, and `create_fresh(path)` uses `DirBuilder::new().mode(0o700).create()`
  (data-model.md § Test-support entities "Port-claim directory", "Scratch directory"). The fake service example
  (`crates/studio-core/examples/studio-fake-service/main.rs`, moved by T046) switches its include from
  `#[path = "../../tests/common/claims.rs"]` to `#[path = "../support/claims.rs"]`, so it depends on nothing under
  `tests/` (FR-014); `tests/common/mod.rs` keeps `pub mod claims;` and the integration tests keep
  `use common::claims::{..}`. `tests/common/claims.rs` is **not** deleted: a deleted test file is not overlaid by
  `tdd-check.sh` check 2, so the base build would compile its own copy, which lacks `create_fresh`, and
  `tests/common/mod.rs` would fail there for every binary that includes it (analysis U6). The edit keeps the
  constraints of "Why each edited existing test file builds on the phase 4 base" above (only `std`, `libc` and
  public `studio_core` items; compiles inside the base's `src/bin/studio-fake-service.rs`) and keeps the shared
  module doc comment free of any path containing `tests/` (FR-012, FR-014; analysis I4, U4, I8, U6). Prerequisite:
  T046. Modifies: `crates/studio-core/tests/common/claims.rs`, `crates/studio-core/examples/support/claims.rs`,
  `crates/studio-core/examples/studio-fake-service/main.rs`
- [X] T048 [US6] In `crates/studio-core/tests/common/mod.rs` name scratch directories with
  `std::collections::hash_map::RandomState` (no pid in the name) and make `TempDir::new` create them through
  `claims::create_fresh` (fails on an existing path; `claims` is the module `tests/common/mod.rs` already declares,
  whose HEAD version the base build sees, so this builds on the phase 4 base, analysis U6); point the locator at
  `<target>/<profile>/examples/studio-fake-service` next to the test executable (from `std::env::current_exe()`, no
  `env!("CARGO_BIN_EXE_studio-fake-service")`) with the staleness check of T045, comparing the fake with every file
  under the crate's `src/` and `examples/` only (from `env!("CARGO_MANIFEST_DIR")`); `std` only besides `claims`.
  A manifest- or lockfile-only change is not compared (operator decision (a) on analysis I1): cargo does not always
  relink the example after one, so no refusal there would have a working remedy; the gap is a known limit (research.md
  R10, crate README T051) (FR-012, FR-013; research.md R10; data-model.md § Test-support entities "Fake-service
  locator"). Prerequisite: T047. Modifies: `crates/studio-core/tests/common/mod.rs`.
  **Amended by operator decision phase 4 OP-01** (phase 4 review round 2, option A; plan.md § Phase 4 operator
  decisions OP-01 and OP-02, which holds the rule and the reading rules): the staleness check compares the fake with the dep-info file
  cargo writes beside it, `<target>/<profile>/examples/studio-fake-service.d`, instead of with the files under
  `src/` and `examples/`: refused when the fake is missing, when the dep-info file is missing (stale) or cannot be
  read, and when the fake is older than any file it lists, each refusal naming its path and
  `cargo build -p studio-core --examples`, which clears it whenever the examples build succeeds; `check_fake_service(fake: &Path)` loses its
  `crate_dir` parameter. `Cargo.toml` and `Cargo.lock` stay uncompared (not in the dep-info file). T048-R2 implements
  it (§ Review round 2 fixes)
- [X] T049 [US6] In `crates/studio-core/examples/studio-fake-service/main.rs` stop writing `requests-<n>.log`;
  `requests.log` stays (FR-015)
- [X] T050 [US6] Write `crates/studio-core/tests/readiness_race.rs` (FR-016 coverage, no failing-first per FR-017)
  through `Core::start` with a real child and an injected `PortPicker`, using only modes the fake service already
  has (no change to `crates/studio-core/examples/studio-fake-service/main.rs`): (a) the fake in `ready` mode answers
  the matching contract at once → `Ready`; (b) the fake in `never-ready` mode (it writes its launch record and never
  binds the port, so readiness never comes), with a short start budget → `BudgetSpent`, then the policy's give-up;
  (c) the fake in `exit-at-start` mode exits at once without listening, and the test's own server on the picked port
  answers the matching contract only after `/proc/<pid>/stat` shows `Z` or `/proc/<pid>` is gone (pid from the
  `launch-<n>.json` record the fake writes before exiting) → the outcome is the exit. The same-moment tie stays with
  the existing unit tests of `crates/studio-core/src/supervisor/mod.rs` (PLAN-CORRECTNESS-1-003 (a)); op 004's unit
  test is not duplicated (US6 scenario 5, SC-008; analysis U2). It reaches the fake and the claim code only through
  `mod common;`, so it builds on the phase 4 base (D3). Prerequisite: T048. Adds:
  `crates/studio-core/tests/readiness_race.rs`
- [X] T051 [P] [US6] In `crates/studio-core/README.md` add "Testing": filtered runs (`--test x`) need
  `cargo build -p studio-core --examples` at the same revision first, and the locator refuses a missing fake or one
  older than a file under `src/` or `examples/`; known limit: a change to `Cargo.toml` or `Cargo.lock` alone is not
  detected, so after one rebuild the examples before a filtered run (the full `cargo test --workspace` always does);
  the per-user claim directory `<tmp>/studio-core-test-ports-<euid>` and the cross-user port-race limit (SPEC-3-02)
  (FR-012, FR-013; research.md R10). The staleness sentence is amended by operator decision phase 4 OP-01 (the dep-info
  rule, T051-R2), and the README's leftover-parse known limit gains operator decision phase 4 OP-02's figures
  (T051-R2)
- [X] T052 [US6] Run `readiness_race` 100 times under load and record the result in
  `specs/006-studio-core-follow-ups/research.md` R11 (SC-008)

### Acceptance

- [X] T053 [US6] Phase 4 evidence, redacted into `specs/006-studio-core-follow-ups/reviews/phase-4/`:
  `cargo fmt --all --check`; `cargo clippy --workspace --all-targets --frozen -- -D warnings`;
  `cargo test --workspace --frozen`; `npm run hygiene`; `cargo build -p studio-core --examples --frozen` then the
  quickstart runs of `test_dirs`, `packaging` (1 run each) and `readiness_race` (100 runs, under load); the
  quickstart § Packaging evidence block from a fresh `CARGO_TARGET_DIR` (`cargo build --release --workspace --frozen`
  and `find "$t/release" -maxdepth 1 -type f -perm -u+x` show no `studio-fake-service`; `ls "$t/debug/examples"`
  shows it; `grep -rn "tests/" crates/studio-core/examples` has no match); two concurrent
  `cargo test -p studio-core --frozen` runs both pass; `git diff <red commit> HEAD --
  crates/studio-core/tests/test_dirs.rs crates/studio-core/tests/packaging.rs crates/studio-core/tests/common/`
  (which includes `tests/common/claims.rs`) for the review to confirm no assertion was weakened after red (analysis
  C2); `cmp crates/studio-core/tests/common/claims.rs crates/studio-core/examples/support/claims.rs` at the red
  commit and at HEAD (identical, D3);
  `.specify/extensions/story/scripts/tdd-check.sh 4`, expected `pass`: `check-final-tests-on-base.log` shows no build
  error at all (D3: every final test file builds on the base) and a run-time red (exit 1, at least the manifest case
  of `packaging`), and `check-final-tests-on-scaffold.log` an assertion or panic red (exit 1) (FR-012 to FR-017,
  SC-001, SC-005, SC-008). Prerequisites: T044 to T052. Modifies: the evidence files and `tdd-check.json` under
  `specs/006-studio-core-follow-ups/reviews/phase-4/`

### Review round 2 fixes (operator decisions phase 4 OP-01 option A, phase 4 OP-02)

Added after phase 4 review round 2 (`reviews/phase-4/round-2.md`, the operator round: phase 4 OP-01 and OP-02, both blocking,
on round 1's R1-01 and N-02, `reviews/phase-4/round-1.md`), for the fix round (`speckit-story-fix 4`, round 2, red tag
`fix-2`). Operator decisions (operator, 2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck: "R1-01
option A, plus the phase 3 docs ride-along, yes"; plan.md § Phase 4 operator decisions OP-01 and OP-02, which holds the
definitions these tasks use; research.md R10 and R11; data-model.md § Test-support entities "Fake-service locator"):
**Phase 4 OP-01, option A**: the fake-service locator compares the fake with the dep-info file cargo writes beside it,
`<target>/<profile>/examples/studio-fake-service.d`; the fake is stale when that file is missing or when the fake is
older than any file it lists; a dep-info file that cannot be read is refused; every refusal names
`cargo build -p studio-core --examples`, which clears it whenever the examples build succeeds. **Phase 4 OP-02**: the phase 3 docs touch-up (phase 3 review
round 3, R3-01 and R3-02), deferred at the phase 3 accept, rides along: a peak of about 0.9 GB (833 to 965 MB
measured) for admitted alias-free 4 MiB documents beside the about 0.5 GB alias-expansion figure, and the 6.33 s
worst case as a range by machine of about 5.8 to 6.8 s. research.md R10 already carries phase 4 OP-01's rule and R11 phase 4 OP-02's
figures (planner). Each
item below is a fix-round sub-item of the phase 4 task it extends (`T045-R2` extends T045, and so on); the IDs of
T043 to T053 do not move. Order: T045-R2, then T048-R2, then T051-R2 and T052-R2 (either order), then T053-R2. N-01
is a note with no change. The red test is in `tests/`, so this fix round records no `tdd-exempt.md`. Every test file
the fix edits (`tests/packaging.rs`, `tests/common/mod.rs`) keeps building on the phase 4 base f22923a0 under
`tdd-check.sh`'s overlay ("Why each edited existing test file builds on the phase 4 base" above); `tests/common/claims.rs`
does not change.

- [X] T045-R2 [US6] Red, committed alone as `test(006-studio-core-follow-ups): phase 4 review round 2 red`, then
  `.specify/extensions/story/scripts/red.sh 4 fix-2` (must report `"recorded": true`). Only
  `crates/studio-core/tests/packaging.rs` changes, with `std` and `mod common;` only; `tests/common/mod.rs` is not
  touched, so the new cases call today's `check_fake_service(&fake, &crate_dir)` through `Layout::check` and fail on
  their assertions, not on a build error (phase 4 OP-01; R1-01, N-02):
  - **Layout.** The scratch layout gains, each created at `OLD`: a non-source `src/notes/README.txt` under the crate;
    and, beside the crate directory under the layout's own scratch root (outside `src/` and `examples/`),
    `contracts/fixtures/mission-status.openapi.json`, `contracts/fixtures/mission-status.routes.json`,
    `contracts/fixtures/with space.json` (a name with a space) and `studio-stub/src/lib.rs`. `build_fake(secs)` also
    writes the dep-info file beside the fake (`<fake>.d`, the fake's name with the extension `d`) in cargo's form: one
    line, `<fake>: ` followed by the absolute paths of the inputs separated by single spaces, a space inside a path
    written `\ `. The inputs it lists: `src/lib.rs`, `src/supervisor/mod.rs`, `examples/studio-fake-service/main.rs`,
    `examples/support/claims.rs` and the four files outside the crate. Not listed: `Cargo.toml`,
    `examples/leftover_parse.rs`, `src/notes/README.txt` and the `tests/` files. The three existing staleness
    functions stay as they are and still pass on the candidate and after the fix (their changed files are listed, and
    `tests/` is not); a helper that writes the dep-info file from a list of lines may be added for the cases below.
  - Three new functions, each starting with the positive control that a fresh fake (`build_fake(BUILT)`) is accepted:
    1. `a_file_the_dep_info_does_not_list_never_makes_the_fake_stale`: with `examples/leftover_parse.rs` at `LATER`,
       then also `src/notes/README.txt` and `Cargo.toml` at `LATER`, the check is `Ok(())` each time (R1-01; on the
       candidate the first is refused, naming `examples/leftover_parse.rs`);
    2. `a_fake_older_than_an_input_outside_the_crate_is_refused`: for each of
       `contracts/fixtures/mission-status.openapi.json`, `contracts/fixtures/mission-status.routes.json`,
       `contracts/fixtures/with space.json` and `studio-stub/src/lib.rs` in turn at `LATER` (then back at `OLD`), the
       check is refused with a message naming that file (its path as written on disk, the space unescaped) and
       `REMEDY` (N-02; the candidate accepts each); then, with the dep-info file rewritten to list also a file that
       does not exist (`contracts/fixtures/gone.json`), the check is refused naming that path and `REMEDY` (a listed
       file whose time cannot be read counts as newer);
    3. `a_missing_or_unreadable_dep_info_is_refused_with_the_build_command`: with every input at `OLD` and the fake
       at `BUILT`, each of these is refused with a message naming the dep-info path and `REMEDY`: the dep-info file
       removed; an empty file; a file holding only a `#` comment line; a file whose bytes are not UTF-8 (for example
       `0xff 0xfe`). No case relies on file permissions (the tests may run as root), and no case puts a directory at
       the dep-info path: cargo never leaves one there and the examples build would not clear it, so testing it would
       contradict "the build command clears it whenever the examples build succeeds" (analysis U20, I31). The candidate accepts each.
  - **Red-commit safety**: on the candidate these fail on `assert_eq!`/`expect_err`, nothing else; the red log must show
    exactly the three new functions failing and every other test passing. `red.sh` writes `red-fix-2.log` and the
    `fix-2` line of `red-commits` under `specs/006-studio-core-follow-ups/reviews/phase-4/`, committed with the fix
    note (T053-R2).
  Prerequisite: T053. Modifies: `crates/studio-core/tests/packaging.rs`
- [X] T048-R2 [US6] In `crates/studio-core/tests/common/mod.rs` replace the staleness rule with phase 4 OP-01's dep-info
  rule exactly as plan.md § Phase 4 operator decisions OP-01 and OP-02 defines it: `check_fake_service(fake: &Path) ->
  Result<(), String>` reads `fake.with_extension("d")`; refuses, in this order, a missing fake (naming the fake), a
  missing dep-info file (naming it), a dep-info file that cannot be read (not readable as UTF-8 text, or no
  `<target>: <inputs>` line with at least one input; naming it), and a fake older than any listed file, a listed file
  whose time cannot be read counting as newer (naming that file); each message also names
  `cargo build -p studio-core --examples`. Reading: `#` lines skipped, a trailing `\` continues the line, the target
  split at the first `: ` or a line-ending `:`, inputs split at unescaped spaces with `\ ` unescaped to a space, the
  inputs of every rule line counted. `fake_service()` calls `check_fake_service(&fake)` and no longer reads
  `env!("CARGO_MANIFEST_DIR")`; the private `newest_file` walk goes if nothing else uses it; the doc comments of both
  functions state the rule, the `Cargo.toml` / `Cargo.lock` known limit and research.md R10, and no sentence of
  them states the old "older than any file under `src/` or `examples/`" rule. In `crates/studio-core/tests/packaging.rs` change
  only the call in `Layout::check` to `check_fake_service(&self.fake)`; no assertion, case or helper of T045 or
  T045-R2 changes (the T053-R2 diff shows it). `std` only besides `claims`; both files keep building on the phase 4
  base under the overlay ("Why each edited existing test file builds on the phase 4 base") (FR-013; research.md R10;
  data-model.md § Test-support entities "Fake-service locator"). Prerequisite: T045-R2. Modifies:
  `crates/studio-core/tests/common/mod.rs`, `crates/studio-core/tests/packaging.rs`
- [X] T051-R2 [P] [US6] In `crates/studio-core/README.md`:
  - "Testing" (phase 4 OP-01; R1-01 named lines 125 and 134, about lines 123 to 134 at ba4268d2): the first bullet keeps that
    `cargo test` builds the examples first, so `cargo test --workspace` needs nothing more (true under the dep-info
    rule; T053-R2's probe checks it); the filtered-runs bullet states that the tests refuse, naming
    `cargo build -p studio-core --examples`, a fake that is missing, one whose dep-info file
    (`<target>/<profile>/examples/studio-fake-service.d`) is missing or cannot be read, and one older than any file
    that dep-info file lists, which includes the contract fixtures and `crates/studio-stub/src/lib.rs` the fake
    embeds; that a change to a file it does not list (another example, a non-source file, `tests/`) is not compared,
    because cargo does not rebuild the fake for it; and that the named command clears a refusal whenever the examples
    build succeeds (a listed input deleted but still referenced makes that build fail, naming it; analysis I31). The
    known-limit bullet keeps `Cargo.toml` and `Cargo.lock` (not in the dep-info file), with "the full
    `cargo test --workspace` always does" kept only as a statement about rebuilding the examples. Add the second
    known limit of research.md R10 in one sentence (absolute paths; a `build.dep-info-basedir` is not supported).
    Remove every sentence that states the old `src/` / `examples/` rule;
  - "Known limits", the leftover-parse entry (phase 4 OP-02; phase 3 review round 3, R3-01 and R3-02): state the 6.33 s
    release figure for content held at flow depth 127 as measured on one machine, with a range by machine of about
    5.8 to 6.8 s; after the about 0.5 GB peak of the largest admitted alias expansions, add that admitted alias-free
    4 MiB documents peak higher, at about 0.9 GB (833 to 965 MB measured), so the alias caps do not set the parse's
    worst-case memory. Figures as research.md R11 gives them; no other figure changes.
  Docs only, no red (FR-007, FR-013; research.md R10, R11). Prerequisite: T048-R2. Modifies:
  `crates/studio-core/README.md`
- [X] T052-R2 [US6] Re-run `readiness_race` 100 times under load at the fix candidate (it reaches the fake through
  the changed locator) and update the readiness-race row of `specs/006-studio-core-follow-ups/research.md` R11 with
  the commit, the result and the run-time range, keeping the 1cab4f6f result beside it; check that R11's leftover-parse
  row and the README's known limit give the same phase 4 OP-02 figures (the planner wrote the R11 wording; no fresh
  measurement is asked for them, plan.md § Phase 4 operator decisions OP-01 and OP-02, phase 4 OP-02) (SC-008). Prerequisite: T048-R2.
  Modifies: `specs/006-studio-core-follow-ups/research.md`, `evidence-round-2-readiness_race.log` under
  `specs/006-studio-core-follow-ups/reviews/phase-4/`
- [X] T053-R2 [US6] Fix-round evidence, redacted into `specs/006-studio-core-follow-ups/reviews/phase-4/`, with names
  that do not overwrite round 1's (`evidence-round-2-*.log`): `cargo fmt --all --check`;
  `cargo clippy --workspace --all-targets --frozen -- -D warnings`; `cargo test --workspace --frozen`;
  `npm run hygiene`; `cargo build -p studio-core --examples --frozen` then the quickstart run of `packaging` (1 run);
  **the staleness probe** (`evidence-round-2-staleness-probe.log`), in a disposable worktree of the fix candidate
  with a fresh `CARGO_TARGET_DIR` under the session scratch directory (edits never committed, both removed
  afterwards), after `cargo test -p studio-core --frozen` passes there once: (a) R1-01's reproduction, one comment line
  appended to `examples/leftover_parse.rs`, then `cargo build -p studio-core --examples --frozen`,
  `cargo test -p studio-core --frozen --test packaging` and the full `cargo test -p studio-core --frozen` all pass,
  and so does the same after a new `src/notes/README.txt`; (b) N-02, `touch contracts/fixtures/mission-status.routes.json`,
  then `cargo test -p studio-core --frozen --test packaging` fails, naming that file and the build command, and passes
  after `cargo build -p studio-core --examples --frozen`; (c) the dep-info file deleted, then emptied, each time a
  filtered `packaging` run fails naming it and the build command, and passes after the examples build (show the
  file's head after each rebuild); the fake's mtime before and after each step. If any refusal is not cleared by the
  examples build, stop and report it to the planner and the operator (phase 4 OP-01 says that command clears each of these whenever the examples build succeeds); do
  not work around it. Also: `.specify/extensions/story/scripts/tdd-check.sh 4`, expected `pass` with the same base and
  scaffold results as T053 (no base build error at all; run-time red on the base and the scaffold); `red-fix-2.log`
  showing exactly T045-R2's three functions failing on an assertion, not on a build error, an abort or a signal;
  `git diff <fix-2 red commit> HEAD -- crates/studio-core/tests/` showing only T048-R2's `tests/common/mod.rs` change
  and the one `Layout::check` line of `tests/packaging.rs` (`evidence-round-2-diffs.log`); and
  `git diff f22923a0 HEAD --stat -- crates/studio-core/tests/` listing only `tests/common/claims.rs`,
  `tests/common/mod.rs` and the three new files `test_dirs.rs`, `packaging.rs` and `readiness_race.rs`. The fix note `round-2-fixes.md` (speckit-story-fix step 6) gives
  phase 4 OP-01 as fixed under option A with T045-R2's red test (R1-01 and N-02 with it), phase 4 OP-02 as fixed with no red test
  (docs only: README and R11), and N-01 as a note with no change (FR-013, FR-017, SC-008). Prerequisites: T045-R2,
  T048-R2, T051-R2, T052-R2. Modifies: the evidence files, `red-commits`, `tdd-check.json` and `round-2-fixes.md`
  under `specs/006-studio-core-follow-ups/reviews/phase-4/`

### Review round 6 fix (operator decision phase 4 OP-05 option A)

Added after phase 4 review round 6 (`reviews/phase-4/round-6.md`, the operator round: phase 4 OP-05, blocking): after
the merge of `origin/main`, `mission_status_health` does not cover `DegradedReason::SupervisorPanicked`. The row it
gets is spec.md FR-019 (an amendment to `specs/030-tool-vocabulary/spec.md` FR-016, which is not changed). The red
row is in `tests/`, so this fix round records no `tdd-exempt.md`.

- [ ] T054 [US2] Red first, then green (phase 4 OP-05, option A; FR-019): in
  `crates/studio-core/tests/settings_health.rs` add a row for `DegradedReason::SupervisorPanicked` that expects
  (`Availability::Unavailable`, `Some(Reason::Crashing)`) in every `SupervisionState`; then in
  `crates/studio-core/src/settings/health.rs` add a named `DegradedReason::SupervisorPanicked` arm of
  `mission_status_health` with that result, with no wildcard or catch-all arm, and update the module and function
  doc comments to cite FR-019 beside FR-016. No change to the Rust or TypeScript vocabularies, their fixtures or
  `specs/030-tool-vocabulary/spec.md`. Prerequisite: T053-R2. Modifies: `crates/studio-core/tests/settings_health.rs`,
  `crates/studio-core/src/settings/health.rs`

**Checkpoint**: all fifteen Studio #31 items delivered; every R11 row has a measured value.

---

## Traceability

| Requirement | Phase | Tasks |
|---|---|---|
| FR-001 route classification | 1 | T002, T003, T005, T006, T010, T011 |
| FR-002 `Digest::is_unavailable` | 2 | T014, T015, T019 |
| FR-003 `PinUnreadable` + docs | 2 | T014, T015, T019, T023, T024, T025 |
| FR-004 stream generation | 2 | T014, T016, T021, T023, T024, T025 |
| FR-005 terminal state after a panic | 1 | T002, T004, T007, T008, T010, T011, T012 |
| FR-006 retry drain | 3 | T029, T036, T041 (the accepted drain→publish window is recorded at T029, not tested; analysis I3) |
| FR-007 parse bound | 3 | T030, T034, T035, T040, T041; review round 2 (aliases, `%TAG`, depth on the events pass): T030-R2, T034-R2, T040-R2, T041-R2, T042-R2; phase 4 review round 2 (README figures, phase 4 OP-02): T051-R2 |
| FR-008 ownership scan off the worker | 3 | T027, T028, T031, T037, T041 |
| FR-009 transient spawn retry | 3 | T028, T032, T038, T039 |
| FR-010 supervisor pin mapping | 2 | T015, T020 |
| FR-011 `loopback` refuses port 0 | 2 | T014, T017, T018, T022 |
| FR-012 scratch and claim directories | 4 | T043, T044, T047, T048, T051 |
| FR-013 fake service out of release builds | 1, 4 | T009, T045, T046, T048, T051, T053; review round 2 (the dep-info staleness rule, phase 4 OP-01): T045-R2, T048-R2, T051-R2, T053-R2 |
| FR-014 no dependency on `tests/` | 4 | T043, T047, T053 |
| FR-015 no unread logs | 4 | T045, T049 |
| FR-016 readiness-race integration test | 4 | T050, T052, T052-R2 |
| FR-017 red first / evidence | all | T013, T026, T042, T053; review round 2 fix rounds (red and evidence): phase 3 T030-R2, T042-R2; phase 4 T045-R2, T053-R2 |
| FR-018 phase 1 holds FR-001 and FR-005 | 1 | T001–T013 |
| FR-019 `SupervisorPanicked` row of the 030 FR-016 mapping (phase 4 OP-05) | 4 | T054 |
| SC-001 Studio #31 items traceable | all | the item table below, T053 |
| SC-002 / SC-003 / SC-004 / SC-006 / SC-008 | 1, 3, 4 | T012, T041, T052, T052-R2 |
| SC-005 / SC-007 | 4, 1 | T053, T003 |

### Studio #31 items (SC-001; analysis U3)

The fifteen items of Studio #31 as the triage record (`triage/006-studio-core-follow-ups.md` § Issues read) lists
them, each with its requirement and tasks:

| # | Studio #31 item | Requirement | Tasks |
|---|---|---|---|
| 1 | `Digest::is_unavailable()` and then `Actual::PinUnreadable` | FR-002, FR-003 | T014, T015, T019, T023–T025 |
| 2 | the generation or endpoint a `ChangeStream` is bound to | FR-004 | T014, T016, T021, T023–T025 |
| 3 | a terminal `Stopped` after a supervisor panic | FR-005 | T002, T004, T007, T008, T010–T012 |
| 4 | drain queued `Retry` on entering `stopped()` | FR-006 | T029, T036, T041 |
| 5 | a public route matcher (`route_for(path)` / `stream_operation()`) for the dashboard proxy | FR-001 | T002, T003, T005, T006, T010, T011 |
| 6 | a deadline on contract parsing | FR-007 | T030, T034, T035, T040, T041, T030-R2, T034-R2, T040-R2, T041-R2, T051-R2 |
| 7 | the `/proc/net/tcp` scan on `spawn_blocking` | FR-008 | T027, T028, T031, T037, T041 |
| 8 | one retry of a transient `ETXTBSY`/`EAGAIN` at spawn | FR-009 | T028, T032, T038, T039 |
| 9 | the `PinUnparseable` supervisor mapping | FR-010 | T015, T020 |
| 10 | refuse port 0 | FR-011 | T014, T017, T018, T022 |
| 11 | random 0700 scratch directories | FR-012 | T043, T044, T047, T048, T051 |
| 12 | the test-only fake service out of release builds | FR-013 | T009, T045, T046, T048, T051, T053, T045-R2, T048-R2, T051-R2, T053-R2 |
| 13 | the shared code out of the `src` → `tests` `#[path]` include | FR-014 | T043, T047, T053 |
| 14 | the unread `requests-<n>.log` files | FR-015 | T045, T049 |
| 15 | an integration test for the readiness race | FR-016 | T050, T052, T052-R2 |

**Out of scope**: `Core::timings()`, which Studio #31 names only as "possibly" beside item 2. FR-004 asks for the
stream's generation and endpoint and notes that the core's current generation is already public; no requirement or
task adds `Core::timings()` (plan § Summary). A host that needs it raises a new issue.

### Task prerequisites

Each task's prerequisite task IDs (its files are named in the task itself). "Red" means the phase's red commit is
recorded with `red.sh N phase`, which needs every red-test task of the phase.

| Task | Prerequisites | Task | Prerequisites |
|---|---|---|---|
| T001 | none | T028 | T027 |
| T002 | T001 | T029–T032 (T033 removed, D2) | T028 |
| T003, T004 | T002 | T034 | red (T029–T032) |
| T005 | red (T003, T004) | T035 | T034 |
| T006 | T005 | T036 | red (T029–T032) |
| T007, T008 | red (T003, T004) | T037 | T036 |
| T009 | red (T003, T004) | T038 | T037 |
| T010, T011 | T006, T008 | T039 | T038 |
| T012 | T007, T008, T009 | T040 | T034 |
| T013 | T005–T012 | T041 | T034–T037 |
| T014 | T013 | T042 | T034–T041 |
| T015–T018 | T014 | T043 | T042 |
| T019, T021, T022 | red (T015–T018) | T044, T045 | T043 |
| T020 | red (T015–T018) | T046 | red (T044, T045) |
| T023–T025 | T019, T021 | T047 | T046 |
| T026 | T019–T025 | T048 | T047 |
| T027 | T026 | T049 | T046 |
|  |  | T050 | T048 |
|  |  | T051 | T048 |
|  |  | T052 | T050 |
|  |  | T053 | T044–T052 |
|  |  | T054 | T053-R2 |

## Dependencies and execution order

- **Phases are sequential** (plan § Phases): 1 → 2 → 3 → 4. Phase 4 moves the fake service that phases 1–3's
  integration tests reach through the locator helper of T009, so phase 4 only changes where the helper looks.
- **Within a phase**: preconditions and scaffold → red tests (one red commit) → green → evidence. Green tasks that edit
  `crates/studio-core/src/supervisor/mod.rs` (T007; T020; T036, T037, T038) run in order. T018 must be in the same red
  commit as T015–T017, because the scaffold T014 breaks the integration tests' `loopback` calls (in the implemented
  phase 2 the phase 2 OP-01 fix commit completes T018 after green, see T018). Phase 3 edits no existing test file (T033
  removed by D2); in phase 4 the test-side claim stubs enter with the red commit (D3).
- **User stories**: US1 and US2 are independent of each other; US3, US4 and the US5 items of phase 2 are independent
  of each other; US5 in phase 3 depends on the hooks scaffold T028; US6 depends on the locator helper T009.

## Parallel opportunities

- Phase 1: T003 ∥ T004 (red); T009 ∥ T010 ∥ T011 alongside T005–T008.
- Phase 2: T015 ∥ T016 ∥ T017 (red); T023 ∥ T024 ∥ T025 once T019–T022 are done.
- Phase 3: T029 ∥ T030 ∥ T031 ∥ T032 (red); T034 (contract.rs) ∥ the supervisor chain T036 → T037 → T038; T040 ∥ T041.
- Phase 4: T044 ∥ T045 (red, after the scaffold T043); T049 after T046; T051 after T048.

## Implementation strategy

- **MVP**: phase 1 alone (US1 and US2, both P1) is what hosts #21 and #20 need first (FR-018); it can be reviewed and
  consumed before the rest.
- **Increments**: phase 2 completes the documented API (the one semver-major item, FR-011, lands here); phase 3 makes
  the core robust; phase 4 is test and packaging hygiene with no host-visible change.

## Notes

- **Red evidence on the phase base depends on mission 014 (operator decision on analysis C1).** `tdd-check.sh` runs
  each phase's final test files against the phase base. Phases 1 to 3 use API the phase adds (`classify`, the new
  variants and accessors, the `loopback` `Result`, `SupervisorHooks` and `spawn_supervisor_with_hooks`), so on the
  base their new binaries do not compile and `story-test.sh` exits 2. The operator folded this into mission 014,
  which changes `tdd-check.sh` so that a build failure of the final tests on the phase base counts as red when the
  phase has a scaffold commit and the "final tests on scaffold" check gives an assertion red (exit 1), as FR-017
  intends. This mission's implementation therefore depends on mission 014 having landed on `main`, with `main` merged
  into this branch before phase 1 (T001), and every phase has a scaffold commit (T002, T014, T028, T043). Mission 014
  judges that build failure per test binary (`story-suites.mjs` `compileRed`): a base build error counts only with an
  unresolved-item code (E0425, E0412, E0433, E0599, E0432), never without a code, and only in a binary that fails on
  the scaffold; an error in `tests/common/` counts against every binary that includes it. An existing binary passes
  on the scaffold, so only the phase's new binaries may fail to build on the base; every edit to an existing binary,
  and every shared test module, must build there (rule "Existing tests", phase 2 OP-01, D1 to D3; phase 2 round 1 R1-01
  found this after T018 had been implemented with `.expect(..)` on `loopback`).
- **Expected `tdd-check.sh` results (analysis I11).** Each phase's `tdd-check.sh N` is expected to report `pass`, on
  these conditions, which the tasks now meet:
  - phase 1: reported `pass` (approved);
  - phase 2: only after the phase 2 OP-01 fix commit (T018, with D1's `endpoint_port_zero.rs` line 8); the base run then has
    E0599 only, in the three new binaries, all of which fail on the scaffold (T026 redo checks it). The phase 2
    round 1 record (`fail`) predates that fix;
  - phase 3: E0432 only, in the four new binaries, all of which fail on the neutral scaffold (D2; T042 checks it);
  - phase 4: no base build error at all, the final tests failing at run time on the base and on the scaffold (D3;
    T053 checks it).

  A `fail` is a finding for the review, not something the implementer works around.
- **Operator decisions D1 to D3 (operator, 2026-12-29, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck).**
  Taken at one gate on analysis findings I8 to I13, U6, U7 and phase 2 round 2 OP-01 / OP-02:

  | Decision | Findings | What it decides | Where |
  |---|---|---|---|
  | D1 | I9 (phase 2) | `endpoint_port_zero.rs:8` becomes `assert_eq!(ServiceEndpoint::loopback(0).err(), Some(EndpointError::ZeroPort));` in the same phase 2 OP-01 fix commit; T018 lists the file, T026's redo checks that the base log has only coded unresolved-item errors in new binaries | T017, T018, T026 |
  | D2 | phase 2 OP-02, I10, I13 (phase 3) | option (a): no `SupervisorConfig` field; the scaffold adds `SupervisorHooks` (`Default`) and the hidden `spawn_supervisor_with_hooks(config, hooks, sink, runtime)`, `spawn_supervisor` delegates with `SupervisorHooks::default()`; the four test literals and `src/facade.rs` stay unchanged; T033 removed; T029 to T032 import `spawn_supervisor_with_hooks` with `use` (E0432 on base) | Decision D2, T028 to T033, T037, T039, T042 |
  | D3 | I8, U6, U7 (phase 4) | option (a): the claim code the tests use stays in `tests/common/claims.rs` (plain `pub mod claims;`, present on base) and gains the two stubs; `examples/support/claims.rs` is the example's duplicate copy (FR-014 holds); no `#[path]` include of a file missing on base; `tests/common/mod.rs` builds fully on base | Decision D3, T043 to T050, T053 |

  Two points the planner settled within these decisions: (1) D3 placed the test-side stubs in the scaffold, but
  `scaffold.sh` refuses a scaffold that changes a file under `crates/*/tests/**`, so they enter with the red commit
  and the scaffold T043 adds only the example's copy; (2) D2's scaffold body of `spawn_supervisor_with_hooks` is the
  neutral value the scaffold rule allows (it ignores `hooks` and calls `spawn_supervisor`), not `unimplemented!`, so
  the scaffold check fails T029 to T032 on the behaviour they test; T031 asserts that its probe ran for that reason.
  Analysis I11 and I12 are fixed in the same change (these Notes, plan.md Constitution Check VIII; T018's file count,
  research.md R9 and plan.md call counts).
- **Operator decisions R2-01 and R2-02.** On phase 3 review round 2: R2-01 option (b) (operator, 2026-12-29/30, revised
  from (a) after I16, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck), an alias expansion budget, refined by
  the operator, 2026-12-30, R2-01 (b) refined after the 2378ae16 analysis, relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck: after the textual pre-pass, an events-only libyaml-rs pass refuses a document whose
  aliases, counted recursively in libyaml node events with anchor ids resolved as `yaml_serde`'s loader resolves them,
  expand to more than `ALIAS_EXPANSION_CAP = DOCUMENT_CAP / 2 * 3` = 6,291,456 events
  (`"alias expansion over 6291456 events"`), or that holds an alias to an anchor still open, and admits a bundle that
  shares objects through aliases within it; libyaml-rs 0.3.0 becomes a direct dependency (already locked, no exception).
  After the 7d0b7ead analysis (operator, 2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): the
  budget is weighted by replayed scalar bytes, keys included, with `ALIAS_EXPANSION_BYTE_CAP = DOCUMENT_CAP`
  (`"alias expansion over 4194304 bytes"`, U15 option (a)); an anchor that takes over a slot an alias already resolved
  to is refused (`"alias expansion through a reused anchor name"`, I23); the wrapper denies
  `clippy::undocumented_unsafe_blocks` (L16); and the bundle's count is worded as its aliases' expansion (I24). R2-02
  (operator, 2026-12-29, relayed by the same session; changed after the 97b9f6a7 analysis, U16 (refuse every `%TAG`):
  operator, 2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): the textual pre-pass refuses every
  `%TAG` directive (`"%TAG directive"`), because libyaml copies the prefix into every node that uses its handle; the
  first record's limit of 16 directives is withdrawn. In the same change the wrapper also denies
  `unsafe_op_in_unsafe_fn` (L17), the plan's tag wording is corrected (A3), and an alias to an open slot after a reused
  name keeps the events detail with corrected reasoning and a test (I25). After the 19f3597d analysis (no new decision):
  the pre-pass splits lines with one splitter at libyaml's breaks, `\n`, `\r\n`, a lone `\r`, NEL, LS and PS, for the
  directive check and the nesting count alike (U17); T041-R2's tag shape reaches libyaml (C7); the U16 label is spelled
  out (A4); and the description is 93 bytes (I26). After the 556b4ec5 analysis, U18 option (b) (operator, 2026-12-30,
  relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): nesting and `%TAG` move onto the libyaml events pass
  (refused at the 129th open collection and at a DOCUMENT-START that carries a `%TAG` directive, over the first two
  documents, before any node is built); the textual nesting scan, its scalar, comment, block-scalar and indentation
  tracking and the U17 splitter's role in it are dropped; a textual early-out refuses a stream whose first bytes are
  `%TAG` and a blank; the first refusing event in stream order decides; PLAN-RUST-HOST-1-001 (a)'s bound becomes real
  collection depth (the staircase change is accepted); and libyaml's `%TAG` duplicate check before DOCUMENT-START, when
  the early-out is evaded, is an open measurement (T041-R2). After the 651c6bc4 analysis, U19 option (a) (operator,
  2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): that measurement found the duplicate check
  quadratic (465 s at 4 MiB in release behind one leading `\n`), so a token-only libyaml scan runs first and refuses
  at the first TAG-DIRECTIVE token, before libyaml's parser compares any handles. It stops at the second document's
  `---`, at STREAM-END, at the 129th open collection token and at a scanner error. It replaces the byte-0 early-out,
  and the events pass keeps its DOCUMENT-START check as a backstop. A directive the scan reaches decides first. The
  two-documents scope is accepted. T030-R2 gains item 6 (the evading shape, with a 250 ms bound after the detail),
  and function 3's `laughs()` + `...` + `tag()` case now expects `TAGS`. The first record of R2-01, option (a) (refuse
  every alias, `"alias node (*name)"`), is withdrawn, and with it the open point about an alias-free served bundle
  (analysis I16); so is the textual span count of the first (b) record. Where: spec.md FR-007 and US5 scenario 1,
  plan.md § Operator decisions R2-01 and R2-02 (definitions), Technical Context and § Risks (leftover parse, events pass
  cost, unsafe wrapper), research.md R6, data-model.md § Actual, contracts/rust-api.md § Host guidance, quickstart.md
  `parse_bound` row, and phase 3 § Review round 2 fixes (T030-R2 to T042-R2), which also fix analysis C3, I17, U10, C4,
  I18 and C5, after the 2378ae16 analysis U11, U12, U13, U14, I20, I21, C6 and I22, after the 7d0b7ead analysis U15,
  I23, L16 and I24, and after the 97b9f6a7 analysis U16, L17, A3 and I25, and after the 19f3597d analysis U17, C7, A4
  and I26, and after the 556b4ec5 analysis U18, and after the 651c6bc4 analysis U19; I19 stays with T040-R2 and T041-R2,
  which now replace the `%TAG` "not bounded" statements with U19's refusal figures.
- **Phase 4 and the scaffold check (analysis C2, I4, D3).** Every final test file of phase 4 that also exists on the
  base (`tests/common/mod.rs`, `tests/common/claims.rs`) is changed in place, so `tdd-check.sh` overlays its HEAD
  version on the base (check 2) and on the scaffold (check 3); the tests never include `examples/support/claims.rs`.
  Both overlays compile, and both runs give a run-time red (exit 1): the manifest case of `packaging` fails on the
  `[[bin]]` entry and tests that launch the fake fail because the locator finds no example-built fake. Because the
  overlays carry HEAD's `claims.rs` and `common/mod.rs`, the claim, scratch-name and staleness cases of `test_dirs`
  and `packaging` pass on the base and on the scaffold: neither check can show that they fail against pre-change
  code. The red commit shows it (those cases fail there on the stubs), and T053 records the diff from the red commit
  to HEAD of `tests/test_dirs.rs`, `tests/packaging.rs` and `tests/common/` (including `claims.rs`), which the phase 4
  review checks for weakened assertions. HEAD's `tests/common/claims.rs` is also compiled inside the base's and the
  scaffold's `src/bin/studio-fake-service.rs` (its `#[path]` include picks up the overlaid copy), hence the
  constraints on that file in Decision D3.
  The review round 2 fix round keeps this: its staleness cases (T045-R2) also pass on the base and the scaffold under
  the overlay, the fix-2 red commit shows them failing against the candidate's rule, and T053-R2 records the diff
  from that red commit to HEAD.
- **Operator decisions phase 4 OP-01 and OP-02.** On phase 4 review round 1's R1-01 and N-02, in the operator round
  (`reviews/phase-4/round-2.md`): operator, 2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck.
  Phase 4 OP-01, option A: the fake-service locator compares the fake with the dep-info file cargo writes beside it
  (`<target>/<profile>/examples/studio-fake-service.d`); the fake is stale when that file is missing or when the fake
  is older than any file it lists; a dep-info file that cannot be read is refused; each refusal names
  `cargo build -p studio-core --examples`, which clears it whenever the examples build succeeds. Phase 4 OP-02: phase 3 review round 3's R3-01 and R3-02 docs
  touch-up rides along with phase 4 (about 0.9 GB peak, 833 to 965 MB measured, for admitted alias-free 4 MiB
  documents; the 6.33 s worst case as about 5.8 to 6.8 s by machine). Recorded in plan.md § Phase 4 operator decisions
  OP-01 and OP-02, research.md R10 and R11, data-model.md, quickstart.md, the amended T045, T048 and T051, and phase 4
  § Review round 2 fixes (T045-R2 to T053-R2). Three points the planner settled within phase 4 OP-01 and OP-02,
  all in plan.md § Phase 4 operator decisions OP-01 and OP-02: (1) the refusal keeps naming the crate-scoped
  `cargo build -p studio-core --examples`, the command the locator, README and quickstart already name, for the
  decision's `cargo build --examples`; (2) a listed file whose time cannot be read (deleted since the build) counts as
  newer than the fake, which the same command clears whenever the examples build succeeds (while the deleted file is
  still referenced, the build itself fails and names it; analysis I31); (3) the crate README edits are the implementer's (T051-R2), not
  the planner's as the decision record has it, because the planner's scope cannot write `crates/` (analysis I29).
  T045-R2 case 3 tests no directory at the dep-info path: cargo never leaves one there and the examples build would
  not clear it (analysis U20).
- **The old staleness test name survives on purpose (analysis I30).** After T048-R2,
  `a_fake_older_than_a_file_under_src_or_examples_is_refused` in `crates/studio-core/tests/packaging.rs` names the
  replaced rule, though its cases change only files the dep-info file lists (`src/supervisor/mod.rs`,
  `examples/support/claims.rs`) and still hold. T045-R2 keeps the existing staleness functions as they are and
  T048-R2 forbids any other change to that file, so the name is not changed in this fix round; a later change may
  rename it (for example to `…older_than_a_listed_src_or_examples_file…`) without weakening anything.
