# Research: studio-core follow-ups (#31)

All paths are the post-rename ones (`crates/studio-core`, `crates/studio-stub`, `studio-fake-service`, `studio_core`),
per `specs/005-rust-crate-rename`. Facts were read on the pre-rename tree (`crates/kitty-core`) at the branch base.

## R1. Route classification (FR-001, binding constraint SPEC-3-01)

- **Decision**: a new `routes::classify(target: &str) -> RouteMatch` (re-exported at the crate root). It first applies
  the pass-through's own acceptance test, extracted from `ContractClient::forward` into one `pub(crate) fn
  pass_through_accepts(target: &str) -> bool`: the `/api/v1/` prefix, `is_safe_target`, and a successful parse as an
  `http::Uri` (the same parse `Request::builder().uri()` does in `forward`). Any refusal, for any reason, is
  `RouteMatch::NoMatch` (operator spec gate, SPEC-3-01). `forward` calls the same function, so the two can never
  disagree; its observable behaviour is unchanged (same refusals, same `InvalidParameter("path_and_query")`).
  Only then is the query string cut off and the path matched segment by segment against the embedded table: a literal
  segment matches its exact text, a `{name}` segment any one non-empty segment, compared as sent.
- **Rationale**: one table (`table()` in `routes.rs`) serves `ReadRequest::target`, the stream target and the
  classifier, so SC-007 holds by construction. Running the pass-through test first is the only way to make
  "refused ⇒ no match" true for refusals the spec does not enumerate (http::Uri parse failures, the 65534-byte limit).
- **Alternatives**: a regex per route (a second representation of the table, rejected); enumerating the http::Uri
  refusals in the classifier (drifts with the `http` version, rejected).

## R2. Terminal status after a supervisor panic (FR-005, SPEC-2-04)

- **Decision**: `spawn_supervisor` runs the state machine as an inner task and a small watcher task that awaits its
  `JoinHandle`. On `Err(e) if e.is_panic()` the watcher publishes one terminal status through the same sink:
  `state: Stopped`, `degraded: DegradedReason::SupervisorPanicked` (new variant; `DegradedReason` is already
  `#[non_exhaustive]`), the last published `generation`, `attempt: 0`, `left_initial_start: true`. The last
  published status is kept by a thin sink wrapper (`LastStatus`) shared with the watcher. `SupervisorHandle` holds the
  watcher's handle; aborting it (on drop) aborts the inner task through an abort-on-drop guard, so A-05 is unchanged.
  `join()` maps "inner task panicked" to `SupervisorPanicked` as today.
- **Hint value**: `connection_state_hint` maps `(Stopped, SupervisorPanicked)` to `"degraded: service-missing"`. The
  `ConnectionState` strings are a contract with `packages/mission-shell/src/client/port.ts` (constitution III); a new
  string would make this a cross-runtime contract change. "service-missing" is the closest existing meaning (the
  service cannot be supervised any more and a retry cannot fix it).
- **Retry and stop after the panic**: the command channel's receiver is dropped with the panicked task, so
  `SupervisorHandle::retry` is a no-op (send fails silently, as today) and `stop()` returns `SupervisorPanicked`, as
  today (US2 scenario 2). `Core::retry` still sends only from `Stopped`; it sends into a closed channel and nothing runs.
- **Bound (SC-002)**: the watcher publishes as soon as the runtime polls the finished `JoinHandle`; the test asserts
  ≤ 1 s over 100 runs.
- **Test seam**: a hidden `SupervisorConfig` hook that panics the machine on a chosen event (for example the first
  `Starting`), `#[doc(hidden)]`, default off. Red tests go in `tests/`.
- **Alternatives**: `catch_unwind` inside the machine (does not cover a panic in a nested task, and unwinding through
  a half-updated machine is worse than a clean terminal publish); a new `SupervisionState::Panicked` (breaks
  exhaustive matches on a non-`#[non_exhaustive]` enum, rejected).

## R3. Pin unreadable (FR-002, FR-003, FR-010)

- **Decision**: `Digest::is_unavailable(&self) -> bool` (true only for `Digest::unavailable()`, the all-zero
  placeholder). New `Actual::PinUnreadable { detail: String }` (`Actual` is `#[non_exhaustive]`). The facade's
  `unreadable_pin` uses it instead of `Unparseable`. The supervisor maps `CheckOutcome::PinUnparseable` to
  `StartOutcome::Mismatch(Mismatch { expected: Digest::unavailable(), actual: Actual::PinUnreadable { .. } })`, the
  same status the facade publishes, instead of `ServiceMissing(CannotExecute)`.
- **Docs**: new `crates/studio-core/README.md` with a "Handling contract mismatches" section, plus the crate-level doc
  comment in `lib.rs`. The contract's `CHANGELOG.md` is untouched (constitution III: the contract does not change).

## R4. Stream generation (FR-004)

- **Decision**: `ChangeStream` gains a private `endpoint: ServiceEndpoint` set by `ContractClient::open` (live and
  `ended` streams alike) and two accessors `endpoint()` and `generation()`. The core's current generation is already
  `CoreStatus::generation`; no new core accessor.

## R5. Retry drain (FR-006)

- **Decision**: `Machine::publish_stopped` first drains the command queue with `try_recv`, dropping `Cmd::Retry` and
  keeping `Stop`/`Quit` in order (re-queued in a local `VecDeque` the `stopped()` loop reads before `rx`). Retries sent
  after the publish land in `rx` and are honoured by `stopped()`.
- **Test**: through `spawn_supervisor` with a discovery that fails (fast `Stopped`): send two retries back to back
  after observing `Stopped`; count discoveries via the hidden `FailureLog` / a counting `Discovery`. 100 runs (SC-006).

## R6. Parse bound (FR-007, SPEC-1-10)

- **Decision**: `digest_of` looks at the first byte after skipping ASCII whitespace and a UTF-8 BOM; `{` or `[`
  means JSON only (no YAML retry). `check_contract` computes one deadline at entry (`read_timeout`, which
  `await_ready` already caps at the remaining start budget) and applies it to the fetch and to the `spawn_blocking`
  parse; a parse that outlives it is `Actual::Unparseable { detail: "parsing the contract document took longer than
  the remaining start budget" }`.
- **Residual work (SPEC-1-10)**: a blocking-pool thread cannot be cancelled. It is bounded by the input: the document
  is capped at `DOCUMENT_CAP` (4 MiB), JSON-shaped input now fails in `serde_json` (recursion limit 128) in
  milliseconds, and at most one leftover parse exists per start attempt (`MAX_ATTEMPTS` per start). This is recorded as
  an accepted residual, not hidden.

## R7. Ownership scan off the worker (FR-008, SPEC-1-07)

- **Decision**: `owner_check`/`foreign_listener` become `async` and run `group_owns_listener` in `spawn_blocking`.
  Seam: a hidden `SupervisorConfig::ownership_probe: Arc<dyn Fn(i32, u16) -> Option<bool> + Send + Sync>`, default
  the procfs scan. The test injects a probe that blocks 300 ms and asserts an unrelated timer on a current-thread
  runtime fires ≤ 50 ms late (SC-004). `tdd-exempt.md` is not needed: the test is in `tests/`.

## R8. Transient spawn retry (FR-009, SPEC-1-08)

- **Decision**: in `start()`, a spawn error whose `raw_os_error()` is `ETXTBSY` or `EAGAIN` is retried once,
  immediately, with a fresh `Command`; any other error, or a second transient one, keeps today's
  `ServiceMissing(CannotExecute)`. Seam: a hidden `SupervisorConfig::spawn` hook (default `spawner::spawn_child`) so a
  test can fail the first call with `ETXTBSY`. A second, real test holds the binary open for writing so every spawn
  fails with `ETXTBSY` and asserts "cannot execute" after exactly two attempts.

## R9. Port 0 (FR-011)

- **Decision**: `ServiceEndpoint::loopback(port) -> Result<ServiceEndpoint, EndpointError>` returning the existing
  `EndpointError::ZeroPort` for 0. 13 call sites in the workspace (tests and the stub's tests) are updated in the same
  commit. Semver: **major** for this item (operator answer to SPEC-1-04); the plan's semver line records it and
  supersedes the triage record's `minor`.

## R10. Test and packaging hygiene (FR-012 to FR-016)

- **Scratch directories (FR-012)**: no new dependency (`tempfile` would need a new exact pin under the supply-chain
  policy). `DirBuilder::new().mode(0o700).create()` (fails on an existing path) with a name from
  `std::collections::hash_map::RandomState` (randomly keyed SipHash over pid, time and a counter).
- **Port-claim directory (FR-012, SPEC-3-02)**: stays `<tmp>/studio-core-test-ports`, one per user. Created with mode
  0700; an existing one is accepted only if `symlink_metadata` shows a directory, `uid == geteuid()` and
  `mode & 0o022 == 0`; otherwise the helper panics with a message naming the path. **Cross-user note**: two users on
  one machine get no shared claim location, so they can race for the same port; a refused claim directory makes the
  second user's tests fail loudly rather than share. The fake service uses the same claim code (it is not test-only
  code in that sense) and gets the same checks.
- **Fake service out of release builds (FR-013)**: move it from `[[bin]]` to an `[[example]]`
  (`examples/studio-fake-service/main.rs`). `cargo build --release` builds no examples; `cargo test` builds them. Tests
  locate it next to their own executable (`<target>/<profile>/examples/studio-fake-service`) through one helper that
  panics with "build it with `cargo build -p studio-core --examples`" when missing (for `--test` filtered runs).
  Compatible with any `default-members` #20 adds (triage 007): examples are never part of a default build. The #20
  spec is cited here once it exists (review check, not a test).
  - Alternatives: `required-features` on the bin (needs `--features` in the CI rust gate, a CI change outside this
    class); a separate test-support crate (still built by `cargo build --release` until #20 adds `default-members`).
- **Layout (FR-014)**: the claim code moves to `examples/support/claims.rs`; the example uses it as a module and the
  integration tests include it with `#[path = "../examples/support/claims.rs"]` (tests depend on support, never the
  reverse).
- **Unread logs (FR-015)**: the fake stops writing `requests-<n>.log`; `requests.log`, which tests read, stays. A test
  asserts no `requests-*.log` exists after a supervised run.
- **Readiness race (FR-016)**: three deterministic integration tests through `Core::start` with a real child and an
  injected `PortPicker` (already public): (a) the fake answers the matching contract at once → `Ready`; (b) the fake
  withholds readiness until a signal file the test never writes, with a short start budget → `BudgetSpent` (then the
  policy's give-up); (c) the launched child exits at once without listening, the test's own server on the picked port
  answers the matching contract only after `/proc/<pid>/stat` shows the child as a zombie (pid from a file the child
  writes) → the exit wins. Each runs 100 times without failure (SC-008). Op 004's unit test is not duplicated.
