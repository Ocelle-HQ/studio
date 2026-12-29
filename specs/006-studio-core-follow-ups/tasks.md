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
  The red commit changes only files under `crates/studio-core/tests/` (and the feature directory).
- **Existing tests** are edited only mechanically (FR-017: edited, not weakened), and every edit to a test binary that
  exists on the phase base (including `crates/studio-core/tests/common/mod.rs`, which almost every binary includes)
  must build against the phase base's code as well as against the scaffold and HEAD (OP-01, OP-02). Reason:
  `tdd-check.sh` check 2 compiles HEAD's changed test files against the phase base, and `story-suites.mjs`
  `compileRed` accepts a base build error only when it has an unresolved-item code (E0425, E0412, E0433, E0599,
  E0432) and its test binary fails on the scaffold (condition 3, judged per binary). An existing binary passes on the
  scaffold, so any base build error in it leaves the check at `fail`, which `verdict.sh` does not approve. Only the
  phase's new test binaries may fail to build on the base, and only with those codes. So: the existing `loopback`
  callers build their endpoint with `ServiceEndpoint::try_from(SocketAddr::from(([127, 0, 0, 1], port))).expect(..)`,
  which is public and returns a `Result` both before and after the scaffold (phase 2, T018); the four existing
  `SupervisorConfig` literals (`tests/supervision.rs` two, `tests/panic_status.rs`, `tests/pin_unreadable.rs`) are
  subject to the open question OP-02 in phase 3; the fake-service path goes through one locator helper (phases 1
  and 4). No test is removed, skipped or `#[ignore]`d.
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
  and `loopback(65535)` are `Ok` (US5 scenario 5)
- [ ] T018 [US5] Mechanically change every `loopback` call of a test binary that exists on the phase base to
  `ServiceEndpoint::try_from(SocketAddr::from(([127, 0, 0, 1], port))).expect("a non-zero port")`, where `port` is
  the call's existing argument (add `use std::net::SocketAddr;` or write the full path where the file lacks it), so
  that the file builds on the phase base (where `loopback` returns `ServiceEndpoint`) as well as on the scaffold and
  at HEAD (where it returns a `Result`). `TryFrom<SocketAddr>` is public and returns
  `Result<ServiceEndpoint, EndpointError>` on all three trees (`crates/studio-core/src/endpoint.rs`: base `a8ab7d7d`
  lines 71-84, scaffold `40d783c1` from line 78, HEAD `f3cb4ff5` lines 81-94). Prerequisite: T014. Modifies (find
  them with `grep -rn "::loopback(" crates/studio-core/tests`): `crates/studio-core/tests/common/mod.rs` (2 calls),
  `crates/studio-core/tests/reads.rs` (2), `crates/studio-core/tests/stream.rs` (2),
  `crates/studio-core/tests/latency.rs`, `crates/studio-core/tests/status_mapping.rs`,
  `crates/studio-core/tests/contract_check.rs` and `crates/studio-core/tests/routes_classify.rs` (1 each). The
  phase's new binaries `endpoint_port_zero.rs` and `stream_generation.rs` keep calling `loopback`: they cover its
  `Result`. No assertion changes (FR-011, FR-017; research.md R9; OP-01)
  - **Fix round (OP-01)**: phase 2 is implemented and its red commit `8f8d1060` made these callers
    `::loopback(..).expect("a non-zero port")`, which does not build on the base (E0599), so `tdd-check.sh 2`
    reports `fail` (round 1, R1-01). The red commit is not rewritten. One fix commit on top of HEAD, changing only
    the eight files listed above, replaces each `ServiceEndpoint::loopback(<arg>).expect("a non-zero port")` (and the
    `studio_core::endpoint::ServiceEndpoint::loopback(port).expect(..)` spelling in `latency.rs` and
    `contract_check.rs`) by the `try_from` form, keeping `<arg>` (`port`, `4173`, `4001`), and changes nothing else.
    Afterwards `grep -rn "::loopback(" crates/studio-core/tests` lists only `endpoint_port_zero.rs` and
    `stream_generation.rs`. The fix commit is not a red commit: it is not recorded with `red.sh`; `red-commits`,
    `scaffold.sha`, `base.sha` and every `src/` file stay as they are. T026 is then redone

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

- [ ] T026 [US3] [US4] [US5] Phase 2 evidence, redacted into `specs/006-studio-core-follow-ups/reviews/phase-2/`:
  `cargo fmt --all --check`; `cargo clippy --workspace --all-targets --frozen -- -D warnings`;
  `cargo test --workspace --frozen`; `npm run hygiene`; `cargo build -p studio-core --examples --frozen` then the
  quickstart runs of `pin_unreadable`, `stream_generation`, `endpoint_port_zero` (1 run each);
  `grep -rn "::loopback(" crates/ apps/` shows that every remaining call takes the `Result` and that no test binary
  which exists on the phase base calls `loopback` (only `endpoint.rs`'s unit test, `endpoint_port_zero.rs` and
  `stream_generation.rs`); `git diff --stat <phase base> -- contracts/` is empty;
  `.specify/extensions/story/scripts/tdd-check.sh 2` reports `pass` (FR-002, FR-003, FR-004, FR-010, FR-011, FR-017).
  Prerequisites: T015 to T025. Modifies: the `evidence-*.log`, `evidence.md`, `tdd-check.json` and `check-*.log`
  files under `specs/006-studio-core-follow-ups/reviews/phase-2/`
  - **Redo after the OP-01 fix commit (T018)**: rerun every command above at the fix commit and overwrite the
    evidence files it wrote (`evidence-fmt.log`, `evidence-clippy.log`, `evidence-test.log`, `evidence-hygiene.log`,
    `evidence-examples.log`, `evidence-pin_unreadable.log`, `evidence-stream_generation.log`,
    `evidence-endpoint_port_zero.log`, `evidence-loopback-grep.log`, `evidence-contracts-diff.log`, `evidence.md`),
    then rerun `tdd-check.sh 2`, which rewrites `tdd-check.json` and its `check-*.log` files. Before it, in a
    throwaway worktree of the phase base with the fix commit's `crates/studio-core/tests/` laid over it, run each
    existing test binary (every `tests/*.rs` that exists on the base, `cargo test -p studio-core --frozen --test
    <name>`) and record in `evidence.md` that each builds and passes there (`latency` stays ignored, as on the base).
    `check-final-tests-on-base.log` must show build errors only in the new binaries (`pin_unreadable`,
    `stream_generation`, `endpoint_port_zero`) with unresolved-item codes, and
    `check-final-tests-on-scaffold.log` must show those three binaries failing on assertions or `unimplemented!`.
    Also record `git diff 8f8d1060..HEAD -- crates/studio-core/tests/` in `evidence.md`: it holds only the T018
    call-site changes (no assertion change), so the review can check that no test was weakened after red. The
    red-phase logs (`red-phase.log`, `check-red-phase.log`) stay valid: the red commit is unchanged

**Checkpoint**: the documented API of the mission is complete; the PR records the semver-major item (FR-011).

---

## Phase 3: Robustness (Priority: P2) — User Story 5 (FR-006, FR-007, FR-008, FR-009)

**Goal**: double retries drain, contract parsing is bounded, the ownership scan leaves the async workers, and a
transient spawn error is retried once.

**Independent test**: `retry_drain`, `parse_bound`, `owner_scan_blocking` and `spawn_transient` pass; each red case
fails on the phase base.

### Open question OP-02 (operator decision needed before phase 3 starts)

Phase 3 as planned adds the field `#[doc(hidden)] pub hooks: SupervisorHooks` to `SupervisorConfig` (T028). Four
`SupervisorConfig` struct literals exist in test binaries on the phase 3 base (checked with
`grep -rn "SupervisorConfig {" crates/studio-core/tests` at `f3cb4ff5`): `crates/studio-core/tests/supervision.rs`
two (in `fn config` of the test rig, line 462, and in the dying-host child, line 1574),
`crates/studio-core/tests/panic_status.rs` one (line 183) and `crates/studio-core/tests/pin_unreadable.rs` one
(`supervisor_config`, line 97); the fifth literal is `crates/studio-core/src/facade.rs` (line 238, not a test).
Each lists every field. **No form of these four literals builds both on the phase 3 base and after the field
exists**: `SupervisorConfig` (`crates/studio-core/src/supervisor/mod.rs` lines 60-73 at `f3cb4ff5`) has no `Default`,
no constructor and no other base-available value a `..` struct update could start from, so a literal without
`hooks` gives E0063 (missing field) at HEAD and a literal with it gives E0560 (no such field) on the base. Neither
code is an unresolved-item code, and the three binaries pass on the scaffold, so `tdd-check.sh 3` would report
`fail` (the R1-01 conflict, round 1 R1-05). Two further points rule out the suggested scaffold-only change:

- adding the field with a `Default` (or a `..SupervisorConfig::default()` update) in the phase 3 scaffold commit does
  not help: `tdd-check.sh` check 2 compiles every test file changed between the phase base and HEAD against the
  phase base, whichever commit changed it, so the four edited literals still meet a base without the field (E0560)
  or without `Default` (E0599 in a binary that passes on the scaffold);
- the new binaries T029 to T032 must not write `hooks:` in a `SupervisorConfig` literal either: E0560 is not an
  unresolved-item code, so even one new binary doing it fails condition 1 of `compileRed`.

Options for the operator (the planner does not choose; a design change needs the operator):

- **(a) Hooks outside `SupervisorConfig` (smallest change that keeps the tooling as it is; planner's suggestion).**
  `SupervisorConfig` gains no field. The phase 3 scaffold adds `#[doc(hidden)] pub struct SupervisorHooks` as
  planned and `#[doc(hidden)] pub fn spawn_supervisor_with_hooks(config: SupervisorConfig, hooks: SupervisorHooks,
  sink, runtime) -> SupervisorHandle` with an `unimplemented!` body, beside the unchanged `spawn_supervisor`; green
  makes `spawn_supervisor` call it with `SupervisorHooks::default()` and keeps the hooks in the machine. The four test
  literals and the facade literal do not change (T033 is dropped, T028 no longer edits `src/facade.rs`). New tests
  that inject a hook import `spawn_supervisor_with_hooks` and `SupervisorHooks` with `use`, so on the base they fail
  with E0432 (an unresolved-item code) and on the scaffold by `unimplemented!` or assertion. Changes beside
  tasks.md: data-model.md § SupervisorConfig, contracts/rust-api.md hidden table (row `SupervisorConfig::hooks`
  becomes the new function, which breaks no literal), plan.md (Semver line, § Phases phase 3, project tree,
  Constitution Check VIII), research.md R7 and R8 where they name the field.
- **(b) Tooling change** (round 1 R1-01 option (b), extended): a separate tooling mission lets `compileRed` accept
  E0560 / E0063 on lines the phase changed in files that exist on the base. It weakens the gate and needs its own
  review; phase 3 waits for it.
- **(c) Keep the field and accept `tdd-check.sh 3` = `fail` in writing.** `verdict.sh` refuses an approval whose
  `tdd_check` is not `pass` or `exempt`, so this needs (b) or a waiver mechanism as well.

Until the operator decides, T028 and T033 below stand as planned and phase 3 does not start.

### Preconditions and scaffold

- [ ] T027 [US5] Re-read `match_verdict`, `owner_check` and `foreign_listener` in
  `crates/studio-core/src/supervisor/mod.rs` on the phase base (after op 004) and record any difference from research.md
  R7 in the phase report and green commit body (FR-008; research.md R7)
- [ ] T028 [US5] Scaffold commit (no test file): `#[doc(hidden)] pub struct SupervisorHooks` (`Clone`) with
  `ownership_probe` and `spawn_fault` and `impl Default` holding the production behaviour (procfs scan on Linux,
  `None` elsewhere; no injected spawn fault), and the `#[doc(hidden)] pub hooks: SupervisorHooks` field of
  `SupervisorConfig`, in `crates/studio-core/src/supervisor/mod.rs`, not yet consulted by the machine; the literal in
  `crates/studio-core/src/facade.rs` gains `hooks: SupervisorHooks::default()` (data-model.md
  `SupervisorConfig.hooks`, `SupervisorHooks.ownership_probe`, `SupervisorHooks.spawn_fault`). The four literals in
  test files (T033) are not edited here (FR-008, FR-009; contracts/rust-api.md hidden table). **Blocked on OP-02**:
  as written, the four test literals cannot build on the phase 3 base (open question above)

### Red tests (commit alone, then `red.sh 3 phase`)

- [ ] T029 [P] [US5] Write `crates/studio-core/tests/retry_drain.rs` through `spawn_supervisor` with a counting
  `Discovery` whose first `locate()` fails at once and whose later calls block on a `std::sync` channel until the test
  has sent both retries, then fail (research.md R5): after the first `Stopped`, two back-to-back retries give exactly
  one more discovery (US5 scenario 4, SC-006); after observing that drained `Stopped`, one further retry gives exactly
  one more discovery (US5 scenario 7, Edge Cases) (FR-006). The operator-accepted drain→publish window
  (PLAN-CORRECTNESS-1-006 (a); research.md R5; plan § Risks) is not asserted either way: a retry that lands after the
  drain and before the `Stopped` publish is honoured, which FR-006's first sentence does not name; spec.md stays as
  approved and the window is recorded here, in the plan and in R5 (analysis I3)
- [ ] T030 [P] [US5] Write `crates/studio-core/tests/parse_bound.rs`, every case on a runtime the test builds and ends
  with `shutdown_background` (FR-007, SC-003; research.md R6; `Actual::Unparseable` and `Transport(Timeout)` as data-model.md
  § Actual defines them). The case numbers below are the ones research.md R11 and the quickstart `parse_bound` row
  use (`parse_bound` 1 to 4; analysis I2):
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
- [ ] T031 [P] [US5] Write `crates/studio-core/tests/owner_scan_blocking.rs`: on a current-thread runtime, an injected
  `ownership_probe` that blocks 300 ms; an unrelated timer fires no more than 50 ms late while the scan runs (US5
  scenario 2, SC-004; data-model.md `SupervisorHooks.ownership_probe`) (FR-008)
- [ ] T032 [P] [US5] Write `crates/studio-core/tests/spawn_transient.rs` hook tests counting attempts only through the
  injector (data-model.md `SupervisorHooks.spawn_fault`; research.md R8): `ETXTBSY` on attempt 1 → ready, injector
  called twice; `EAGAIN` on attempt 1 → ready; transient on attempts 1 and 2 → cannot execute, called exactly twice
  (Edge Cases: no third attempt); `EACCES` on attempt 1 → cannot execute, called once (US5 scenario 3) (FR-009)
- [ ] T033 [US5] Mechanically add `hooks: SupervisorHooks::default()` to the four `SupervisorConfig` literals in
  existing test binaries: `crates/studio-core/tests/supervision.rs` (two: `fn config` of the rig and the dying-host
  child), `crates/studio-core/tests/panic_status.rs` (one) and `crates/studio-core/tests/pin_unreadable.rs` (one,
  `supervisor_config`); no assertion changes (FR-017; data-model.md `SupervisorConfig.hooks`). Prerequisite: T028.
  **Blocked on OP-02**: this edit gives E0560 on the phase 3 base in binaries that pass on the scaffold, so
  `tdd-check.sh 3` cannot pass; under option (a) of the open question this task is dropped and the four literals
  stay unchanged

### Green

- [ ] T034 [US5] In `crates/studio-core/src/contract.rs`: shape rule after skipping ASCII whitespace and a UTF-8 BOM
  (`{`/`[` → JSON only, BOM stripped from the bytes given to `serde_json`); a linear nesting pre-pass before
  `yaml_serde` that counts flow nesting outside quoted scalars and comments, block indentation depth, and compact
  same-line block indicators (`- - - x`) as nesting, refusing above 128 as `Actual::Unparseable`; one deadline at
  `check_contract` entry applied to the fetch and to the `spawn_blocking` parse, a late parse reported as
  `Actual::Transport(TransportFailure::Timeout)` (FR-007; research.md R6)
- [ ] T035 [US5] Add to `crates/studio-core/tests/parse_bound.rs` the regression case a UTF-8 BOM followed by the
  pinned bundle (JSON) still matches (it passes on the base through the YAML retry, so it lands with T034, not in the
  red commit) (FR-007; PLAN-RUST-HOST-1-003)
- [ ] T036 [US5] In `crates/studio-core/src/supervisor/mod.rs` make `Machine::publish_stopped` drain the command queue
  with `try_recv` before publishing: drop `Cmd::Retry`, keep `Stop`/`Quit` in order in a local `VecDeque` that
  `stopped()` reads before `rx`; the drain→publish window stays as accepted (PLAN-CORRECTNESS-1-006 (a); see T029)
  (FR-006; research.md R5)
- [ ] T037 [US5] In `crates/studio-core/src/supervisor/mod.rs` keep `match_verdict` synchronous with its exit guard;
  only after the guard passes run `hooks.ownership_probe` in `spawn_blocking`, then re-check the child's exit before
  accepting the match; make `foreign_listener` async the same way; the existing unit tests stay unchanged (FR-008;
  research.md R7)
- [ ] T038 [US5] In `crates/studio-core/src/supervisor/mod.rs` `start()`: consult `hooks.spawn_fault(attempt)` before
  each real spawn through the spawner thread; retry once, immediately, with a fresh `Command` on `ETXTBSY` or `EAGAIN`;
  any other error or a second transient one keeps `ServiceMissing(CannotExecute)` (FR-009; research.md R8)
- [ ] T039 [US5] Add to `crates/studio-core/tests/spawn_transient.rs` the real regression check (passes on the base, so
  not in the red commit): copy the fake service (through the locator helper) into the test's own scratch directory
  (the existing `TempDir` helper of `crates/studio-core/tests/common/mod.rs`; phase 4 hardens it), point a
  `FixedDiscovery` at the copy, hold only the copy open for writing, assert "cannot execute"; the shared fake is never
  opened for writing (FR-009; PLAN-CI-PERF-1-001)
- [ ] T040 [P] [US5] In `crates/studio-core/README.md` add to "Host guidance" that `TransportFailure::Timeout` during
  the start check also covers a contract parse that outlived the start budget, and to "Known limits" the leftover
  parse thread (one per check, its measured worst case, a host's runtime drop waits for it) (FR-007; research.md R6;
  contracts/rust-api.md § Host guidance)
- [ ] T041 [US5] Run `parse_bound`, `owner_scan_blocking` and `retry_drain` 100 times each under load, measure the
  slowest 4 MiB document the pre-pass admits (not asserted) over at least these admitted shapes: the staircase of
  verify-3 (about 128 lines, each indented past the previous line's indicators and carrying about 128 − i compact
  indicators, real nesting about 8 Ki), repeated or padded to 4 MiB (one staircase is only about 1.4 MB, so
  measuring it alone understates the worst case); flow nesting held at 128 and repeated to 4 MiB; 128 compact levels per line
  repeated to 4 MiB; and record each worst case against its threshold in
  `specs/006-studio-core-follow-ups/research.md` R11, one row per `parse_bound` case 1 to 4 as T030 numbers them, with
  the leftover-parse row naming the shape that gave the worst case beside its value (SC-003, SC-004, SC-006;
  research.md R6)

### Acceptance

- [ ] T042 [US5] Phase 3 evidence, redacted into `specs/006-studio-core-follow-ups/reviews/phase-3/`:
  `cargo fmt --all --check`; `cargo clippy --workspace --all-targets --frozen -- -D warnings`;
  `cargo test --workspace --frozen`; `npm run hygiene`; `cargo build -p studio-core --examples --frozen` then the
  quickstart runs of `retry_drain`, `parse_bound`, `owner_scan_blocking` (100 runs each, under load) and
  `spawn_transient` (1 run); `.specify/extensions/story/scripts/tdd-check.sh 3` (FR-006, FR-007, FR-008, FR-009,
  FR-017, SC-003, SC-004, SC-006)

**Checkpoint**: every behaviour item of User Story 5 is covered.

---

## Phase 4: Tests and packaging (Priority: P3) — User Story 6 (FR-012, FR-013, FR-014, FR-015, FR-016)

**Goal**: safe scratch and claim directories, no test-only binary in a release build, no fake-service dependency on
`tests/`, no unread logs, and a readiness-race integration test.

**Independent test**: `test_dirs` and `packaging` pass and fail on the phase base; `readiness_race` passes 100 of 100
under load; the packaging evidence of quickstart.md shows no `studio-fake-service` in a release build.

### Scaffold

- [ ] T043 [US6] Scaffold commit (no test file, no behaviour; examples side only): add
  `crates/studio-core/examples/support/claims.rs` holding (a) a verbatim **copy** (not a move) of the existing claim
  code of `crates/studio-core/tests/common/claims.rs` (`claim_path`, `release_port`, `claim_listener`, `unique_port`,
  `ClaimingPorts` and their private helpers, unchanged) and (b) the two new signatures,
  `pub fn check_claim_dir(path: &Path, euid: u32)` (creates `path` with `DirBuilder::new().mode(0o700).create()`
  when it is missing, then checks it; panics with the path named on refusal) and
  `pub fn create_fresh(path: &Path) -> std::io::Result<()>` (fails on an existing path), each with an
  `unimplemented!("Studio #31: ...")` body (data-model.md § Test-support entities "Scratch directory", "Port-claim
  directory"). The file is thus a superset of every public item the phase's final test files
  (`crates/studio-core/tests/common/mod.rs` and the integration tests) use from it, by name and signature (analysis
  I4). Nothing references the file yet and `examples/support/` has no `main.rs`, so cargo builds no new target and no
  behaviour changes; the fake service, `crates/studio-core/Cargo.toml` and `crates/studio-core/tests/common/claims.rs`
  are untouched (that file still serves the fake service and the tests until T047). Run `scaffold.sh 4` (FR-012,
  FR-014; research.md R10; analysis C2, I4, U4)

### Red tests (commit alone, then `red.sh 4 phase`)

The red tests reach `check_claim_dir` and `create_fresh` through `#[path = "../examples/support/claims.rs"]` (the
scaffold T043, which also holds the copied claim code the other test files use), so they compile on the scaffold and
fail on their assertions or on the stubs' panics. The scratch-name helper and the
locator's staleness check live in `crates/studio-core/tests/common/mod.rs`, a test file, so their new signatures
enter the red commit as `unimplemented!` stubs (see Notes for what the scaffold check cannot see there).

- [ ] T044 [P] [US6] Write `crates/studio-core/tests/test_dirs.rs`, touching only paths under its own private scratch
  directory, never the shared claim location (FR-012; research.md R10; data-model.md § Test-support entities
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
- [ ] T045 [P] [US6] Write `crates/studio-core/tests/packaging.rs` (FR-013, FR-015; research.md R10; data-model.md §
  Test-support entities "Fake-service locator"):
  - `crates/studio-core/Cargo.toml` declares no `[[bin]]` for `studio-fake-service` and declares an `[[example]]`
    for it (US6 scenario 2);
  - after a supervised run the fake's working directory holds `requests.log` and no `requests-*.log` (US6 scenario 4);
  - the locator's staleness check, run on a private scratch copy of the crate layout: a missing fake is refused with a
    message naming `cargo build -p studio-core --examples`; a fake older than a file under `src/` or under `examples/`
    is refused; a fake newer than every file under `src/` and `examples/` is accepted, and so is a fake older than a
    file under `tests/` only (fixes-1 rationale: a test-only change does not rebuild the example). `Cargo.toml` and
    `Cargo.lock` are not compared (operator decision (a) on analysis I1; known limit, research.md R10), so no case
    asserts on them

### Green

- [ ] T046 [US6] Move the fake service to an example: `git mv crates/studio-core/src/bin/studio-fake-service.rs
  crates/studio-core/examples/studio-fake-service/main.rs` and replace the `[[bin]]` entry of
  `crates/studio-core/Cargo.toml` with an `[[example]]` named `studio-fake-service`; no `required-features`, no
  `default-members` change (FR-013, SC-005; research.md R10)
- [ ] T047 [US6] Switch to the claim code in the scaffold file: implement `check_claim_dir` and `create_fresh` in
  `crates/studio-core/examples/support/claims.rs` (the claim code copied there by T043 is already present; only
  bodies and private items change, no public item used by the tests is added, renamed or re-signed) and delete
  `crates/studio-core/tests/common/claims.rs`; the example uses `examples/support/claims.rs` as a module, and
  `crates/studio-core/tests/common/mod.rs` and the integration tests include it with a `#[path]` to
  `examples/support/claims.rs` (tests depend on support, never the reverse); the claim directory becomes
  `<tmp>/studio-core-test-ports-<euid>`: the private `claim_dir()` calls `check_claim_dir(path, geteuid())`, which
  creates the directory with `DirBuilder::new().mode(0o700).create()` when it is missing (an `AlreadyExists` race
  with another process falls through to the check) and then checks it, and `create_fresh(path)` uses
  `DirBuilder::new().mode(0o700).create()` (data-model.md § Test-support entities "Port-claim directory", "Scratch
  directory") (FR-012, FR-014; analysis I4, U4)
- [ ] T048 [US6] In `crates/studio-core/tests/common/mod.rs` name scratch directories with
  `std::collections::hash_map::RandomState` (no pid in the name) and create them through `create_fresh` (fails on an
  existing path); point the locator at `<target>/<profile>/examples/studio-fake-service` next to the test executable
  with the staleness check of T045, comparing the fake with every file under the crate's `src/` and `examples/` only.
  A manifest- or lockfile-only change is not compared (operator decision (a) on analysis I1): cargo does not always
  relink the example after one, so no refusal there would have a working remedy; the gap is a known limit (research.md
  R10, crate README T051) (FR-012, FR-013; research.md R10; data-model.md § Test-support entities "Fake-service
  locator")
- [ ] T049 [US6] In `crates/studio-core/examples/studio-fake-service/main.rs` stop writing `requests-<n>.log`;
  `requests.log` stays (FR-015)
- [ ] T050 [US6] Write `crates/studio-core/tests/readiness_race.rs` (FR-016 coverage, no failing-first per FR-017)
  through `Core::start` with a real child and an injected `PortPicker`, using only modes the fake service already
  has (no change to `crates/studio-core/examples/studio-fake-service/main.rs`): (a) the fake in `ready` mode answers
  the matching contract at once → `Ready`; (b) the fake in `never-ready` mode (it writes its launch record and never
  binds the port, so readiness never comes), with a short start budget → `BudgetSpent`, then the policy's give-up;
  (c) the fake in `exit-at-start` mode exits at once without listening, and the test's own server on the picked port
  answers the matching contract only after `/proc/<pid>/stat` shows `Z` or `/proc/<pid>` is gone (pid from the
  `launch-<n>.json` record the fake writes before exiting) → the outcome is the exit. The same-moment tie stays with
  the existing unit tests of `crates/studio-core/src/supervisor/mod.rs` (PLAN-CORRECTNESS-1-003 (a)); op 004's unit
  test is not duplicated (US6 scenario 5, SC-008; analysis U2)
- [ ] T051 [P] [US6] In `crates/studio-core/README.md` add "Testing": filtered runs (`--test x`) need
  `cargo build -p studio-core --examples` at the same revision first, and the locator refuses a missing fake or one
  older than a file under `src/` or `examples/`; known limit: a change to `Cargo.toml` or `Cargo.lock` alone is not
  detected, so after one rebuild the examples before a filtered run (the full `cargo test --workspace` always does);
  the per-user claim directory `<tmp>/studio-core-test-ports-<euid>` and the cross-user port-race limit (SPEC-3-02)
  (FR-012, FR-013; research.md R10)
- [ ] T052 [US6] Run `readiness_race` 100 times under load and record the result in
  `specs/006-studio-core-follow-ups/research.md` R11 (SC-008)

### Acceptance

- [ ] T053 [US6] Phase 4 evidence, redacted into `specs/006-studio-core-follow-ups/reviews/phase-4/`:
  `cargo fmt --all --check`; `cargo clippy --workspace --all-targets --frozen -- -D warnings`;
  `cargo test --workspace --frozen`; `npm run hygiene`; `cargo build -p studio-core --examples --frozen` then the
  quickstart runs of `test_dirs`, `packaging` (1 run each) and `readiness_race` (100 runs, under load); the
  quickstart § Packaging evidence block from a fresh `CARGO_TARGET_DIR` (`cargo build --release --workspace --frozen`
  and `find "$t/release" -maxdepth 1 -type f -perm -u+x` show no `studio-fake-service`; `ls "$t/debug/examples"`
  shows it; `grep -rn "tests/" crates/studio-core/examples` has no match); two concurrent
  `cargo test -p studio-core --frozen` runs both pass; `git diff <red commit> HEAD --
  crates/studio-core/tests/test_dirs.rs crates/studio-core/tests/packaging.rs crates/studio-core/tests/common/`
  for the review to confirm no assertion was weakened after red (analysis C2);
  `.specify/extensions/story/scripts/tdd-check.sh 4` (FR-012 to FR-017, SC-001, SC-005, SC-008)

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
| FR-007 parse bound | 3 | T030, T034, T035, T040, T041 |
| FR-008 ownership scan off the worker | 3 | T027, T028, T031, T037, T041 |
| FR-009 transient spawn retry | 3 | T028, T032, T038, T039 |
| FR-010 supervisor pin mapping | 2 | T015, T020 |
| FR-011 `loopback` refuses port 0 | 2 | T014, T017, T018, T022 |
| FR-012 scratch and claim directories | 4 | T043, T044, T047, T048, T051 |
| FR-013 fake service out of release builds | 1, 4 | T009, T045, T046, T048, T051, T053 |
| FR-014 no dependency on `tests/` | 4 | T043, T047, T053 |
| FR-015 no unread logs | 4 | T045, T049 |
| FR-016 readiness-race integration test | 4 | T050, T052 |
| FR-017 red first / evidence | all | T013, T026, T042, T053 |
| FR-018 phase 1 holds FR-001 and FR-005 | 1 | T001–T013 |
| SC-001 Studio #31 items traceable | all | the item table below, T053 |
| SC-002 / SC-003 / SC-004 / SC-006 / SC-008 | 1, 3, 4 | T012, T041, T052 |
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
| 6 | a deadline on contract parsing | FR-007 | T030, T034, T035, T040, T041 |
| 7 | the `/proc/net/tcp` scan on `spawn_blocking` | FR-008 | T027, T028, T031, T037, T041 |
| 8 | one retry of a transient `ETXTBSY`/`EAGAIN` at spawn | FR-009 | T028, T032, T038, T039 |
| 9 | the `PinUnparseable` supervisor mapping | FR-010 | T015, T020 |
| 10 | refuse port 0 | FR-011 | T014, T017, T018, T022 |
| 11 | random 0700 scratch directories | FR-012 | T043, T044, T047, T048 |
| 12 | the test-only fake service out of release builds | FR-013 | T009, T045, T046, T048, T053 |
| 13 | the shared code out of the `src` → `tests` `#[path]` include | FR-014 | T043, T047, T053 |
| 14 | the unread `requests-<n>.log` files | FR-015 | T045, T049 |
| 15 | an integration test for the readiness race | FR-016 | T050, T052 |

**Out of scope**: `Core::timings()`, which Studio #31 names only as "possibly" beside item 2. FR-004 asks for the
stream's generation and endpoint and notes that the core's current generation is already public; no requirement or
task adds `Core::timings()` (plan § Summary). A host that needs it raises a new issue.

### Task prerequisites

Each task's prerequisite task IDs (its files are named in the task itself). "Red" means the phase's red commit is
recorded with `red.sh N phase`, which needs every red-test task of the phase.

| Task | Prerequisites | Task | Prerequisites |
|---|---|---|---|
| T001 | none | T028 | T027 |
| T002 | T001 | T029–T033 | T028 |
| T003, T004 | T002 | T034 | red (T029–T033) |
| T005 | red (T003, T004) | T035 | T034 |
| T006 | T005 | T036 | red (T029–T033) |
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

## Dependencies and execution order

- **Phases are sequential** (plan § Phases): 1 → 2 → 3 → 4. Phase 4 moves the fake service that phases 1–3's
  integration tests reach through the locator helper of T009, so phase 4 only changes where the helper looks.
- **Within a phase**: preconditions and scaffold → red tests (one red commit) → green → evidence. Green tasks that edit
  `crates/studio-core/src/supervisor/mod.rs` (T007; T020; T036, T037, T038) run in order. T018 must be in the same red
  commit as T015–T017, because the scaffold T014 breaks the integration tests' `loopback` calls (in the implemented
  phase 2 the OP-01 fix commit completes T018 after green, see T018). T033's placement waits for the open question
  OP-02 (phase 3).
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
  each phase's final test files against the phase base. Every phase's tests use API or files the phase adds
  (`classify`, the new variants and accessors, the `loopback` `Result`, `SupervisorHooks`,
  `examples/support/claims.rs`), so on the base they do not compile and `story-test.sh` exits 2. The operator folded
  this into mission 014, which changes `tdd-check.sh` so that a build failure of the final tests on the phase base
  counts as red when the phase has a scaffold commit and the "final tests on scaffold" check gives an assertion red
  (exit 1), as FR-017 intends. This mission's implementation therefore depends on mission 014 having landed on `main`,
  with `main` merged into this branch before phase 1 (T001), and every phase has a scaffold commit (T002, T014, T028,
  T043). Mission 014 judges that build failure per test binary (`story-suites.mjs` `compileRed`): a base build error
  counts only with an unresolved-item code (E0425, E0412, E0433, E0599, E0432) and only in a binary that fails on the
  scaffold. An existing binary passes on the scaffold, so only the phase's new binaries may fail to build on the base;
  every edit to an existing binary must build there (rule "Existing tests", OP-01, OP-02; phase 2 round 1 R1-01 found
  this after T018 had been implemented with `.expect(..)` on `loopback`). With that in place each phase's
  `tdd-check.sh N` is expected to report `pass`; a `fail` is a finding for the review, not something the implementer
  works around.
- **Phase 4 and the scaffold check (analysis C2, I4).** The "final tests on scaffold" check overlays HEAD's
  versions of the changed files under `crates/*/tests/**` on the scaffold, but not `examples/`, so it compiles them
  against the scaffold's `examples/support/claims.rs`. The phase 4 scaffold (T043) therefore holds a copy of the
  existing claim code (everything `tests/common/mod.rs` and the integration tests use: `claim_listener`,
  `claim_path`, `release_port`, `unique_port`, `ClaimingPorts`) beside the `check_claim_dir` and `create_fresh`
  stubs, and T047 adds no public item there that the tests use. With that, the overlay compiles and the scaffold
  check gives an assertion or panic red (exit 1): `test_dirs` fails on the stubs, the manifest case of `packaging`
  fails on the `[[bin]]` entry, and tests that launch the fake fail because the locator finds no example-built fake.
  The scratch-name helper and the locator's staleness check live in `crates/studio-core/tests/common/mod.rs`, a test
  file: the scaffold check overlays their final versions, so it cannot show that the final staleness and naming
  cases still fail against pre-change code. T053 therefore records the diff from the red commit to HEAD of
  `tests/test_dirs.rs`, `tests/packaging.rs` and `tests/common/`, and the phase 4 review checks it for weakened
  assertions.
