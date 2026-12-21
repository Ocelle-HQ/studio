# Feature Specification: studio-core follow-ups (#31)

**Feature Branch**: `claude/w1-design-rust-006-core`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Deliver the #31 follow-ups in studio-core (renamed by triage 005): additive API
(unavailable pin, stream generation, route matcher), terminal status after a supervisor panic, retry drain, parse
deadline, blocking scan, transient spawn retry, port 0, and the test and packaging hygiene items, per triage 006."

**Triage**: `triage/006-studio-core-follow-ups.md` (mission, feature, approved). Issue: #31.

**Depends on**: the crate rename (triage 005, `specs/001-rust-crate-rename`) is merged first; all paths and names
below are the renamed ones (`crates/studio-core`, `crates/studio-stub`, `studio-fake-service`). The exit-race fix
(op 001, #62) is merged before this mission and is not repeated here.

## User Scenarios & Testing *(mandatory)*

The users are the two host applications (desktop #20, dashboard #21) and the people who build and maintain them. They
use the core as a library: it finds, starts and supervises the Mission Status service, checks its contract, reads from
it and streams its changes.

### User Story 1 - The dashboard proxy classifies a request path (Priority: P1)

The dashboard host's loopback proxy (#21) receives a browser request path and must know whether it is one of the
service's read routes, the change stream, or neither, using the same route table the core uses, rather than keeping a
second copy.

**Why this priority**: #21 builds its proxy on this; without it the host duplicates the core's route table and the two
drift.

**Independent Test**: Give the core each read route of the pinned contract, the stream route, routes with query
strings and encoded segments, and unknown paths; check the classification.

**Acceptance Scenarios**:

1. **Given** a path that matches one of the core's read routes, **When** the host asks the core to classify it,
   **Then** the core names that read operation.
2. **Given** the change-stream path, **When** classified, **Then** the core reports it as the stream operation.
3. **Given** a path that matches no route (including a known route with an extra segment, a different method's
   route, or a path that only matches after decoding an encoded slash), **When** classified, **Then** the core reports
   no match.
4. **Given** any classified path, **When** the core itself serves the same request, **Then** it uses the operation the
   classification named (one route table, no second copy).

---

### User Story 2 - A host sees supervision end after a supervisor panic (Priority: P1)

A host shows the service's supervision state. If the supervisor task panics, the host must see a final "stopped"
state, not the last state frozen forever.

**Why this priority**: Both hosts display this state; a frozen "running" after a panic misleads the user and hides a
fault.

**Independent Test**: Make the supervisor panic in a test, observe the published status.

**Acceptance Scenarios**:

1. **Given** a running supervisor, **When** its task panics, **Then** the published supervision state becomes a
   terminal stopped state within a bounded time, and the cause says the supervisor panicked.
2. **Given** that terminal state, **When** the host later asks for a retry, **Then** it receives the same "supervisor
   panicked" error it receives today, and the state stays stopped.
3. **Given** a supervisor that stops normally (quit), **When** it ends, **Then** the published state is the same as
   today (no change for the non-panic path).

---

### User Story 3 - A host tells a broken pin apart from a bad service (Priority: P2)

When the contract pin itself cannot be read, a host must be able to tell that apart from a service whose contract
could not be parsed, so it can show "this installation is broken" rather than "the service is incompatible".

**Why this priority**: Today both cases look the same to a host (an all-zero expected digest and the "unparseable"
outcome), so the host gives the user the wrong remedy.

**Independent Test**: Start the core with an unreadable pin, and separately with a readable pin and a service that
serves an unparseable contract; compare what the host is told.

**Acceptance Scenarios**:

1. **Given** a digest that stands for an unavailable pin, **When** a host asks whether it is unavailable, **Then** the
   answer is yes; for any digest of real content, no.
2. **Given** an unreadable pin, **When** the core reports the mismatch, **Then** the outcome is a distinct
   "pin unreadable" kind, not the "unparseable" kind.
3. **Given** a readable pin and an unparseable served contract, **When** the core reports the mismatch, **Then** the
   outcome is "unparseable", as today.
4. **Given** a host built against the earlier outcome set, **When** it receives the new kind, **Then** it still
   compiles (the outcome set is already marked as open to additions), and the README and the change log say that
   hosts should handle the new kind.

---

### User Story 4 - A host knows which service generation a stream belongs to (Priority: P2)

After a fast restart of the service, a host holding a change stream must be able to tell whether that stream is
bound to the current service generation or to a previous one.

**Why this priority**: Without it a host can keep showing events from a stream bound to a service that has since been
replaced.

**Independent Test**: Open a stream, restart the service, open another stream; compare the generation each reports
with the core's current generation.

**Acceptance Scenarios**:

1. **Given** a stream opened against service generation N, **When** the host asks the stream for its generation,
   **Then** it answers N, and the endpoint it is bound to.
2. **Given** the service restarted to generation N+1, **When** the host compares the old stream's generation with the
   core's current one, **Then** they differ; for a stream opened after the restart they match.

---

### User Story 5 - The core stays responsive and correct under faults (Priority: P2)

A host relies on the core not to stall its async runtime, not to hang on a hostile contract document, not to give up
permanently on a transient error, not to start the service twice on a double retry, and not to accept a meaningless
endpoint.

**Why this priority**: Each item is a reported defect in #31; together they decide whether a host stays usable when
the service or the machine misbehaves.

**Independent Test**: One test per behaviour below, each failing on the base commit.

**Acceptance Scenarios**:

1. **Given** a served contract document that is large and pathological (for example 4 MiB of `[`), **When** the core
   checks it during start, **Then** the check fails within the remaining start budget instead of taking seconds past
   it, and a document that starts with `{` or `[` is not retried as YAML.
2. **Given** the Linux ownership scan of listening sockets, **When** it runs, **Then** it does not block the async
   runtime's worker threads (other tasks on the same runtime keep making progress while it runs).
3. **Given** a spawn that fails once with a transient error (text file busy, or resource temporarily unavailable),
   **When** the core starts the service, **Then** it retries the spawn once and succeeds if the second attempt
   succeeds; a second transient failure, or any other spawn error, is reported as today ("cannot execute").
4. **Given** two retry requests sent in quick succession while supervision is stopped, **When** the supervisor
   handles them, **Then** exactly one discovery and at most one start follow.
5. **Given** a request to build a loopback service endpoint with port 0, **When** it is made, **Then** it is refused
   with an error; ports 1–65535 are accepted as today.
6. **Given** the supervisor receives a "pin unparseable" contract outcome (reachable only through the low-level
   supervisor entry point), **When** it maps it to a status, **Then** the mapping agrees with the facade's (or the
   difference is documented at the mapping, with a test that pins it).

---

### User Story 6 - Tests and packaging are safe and lean (Priority: P3)

A maintainer needs the core's tests to be safe on a shared machine, its release builds free of test-only binaries,
its source free of a dependency on its own test directory, and its test fakes free of output nobody reads; and wants
the readiness race covered by an integration test as well as unit tests.

**Why this priority**: These do not change what hosts see, but they remove a shared-`/tmp` risk and release-build
bloat before the hosts start shipping builds.

**Independent Test**: Inspect a release build's outputs, run the tests twice in parallel on one machine, and check
the source tree's module graph.

**Acceptance Scenarios**:

1. **Given** the core's tests creating scratch directories, **When** a directory of the same name already exists or
   another user could predict the name, **Then** the test does not reuse it: each scratch directory is newly created
   with an unpredictable name and owner-only permissions, and creation fails rather than accepting an existing
   directory.
2. **Given** a default release build of the workspace, **When** its binaries are listed, **Then** the test-only fake
   service is not among them; the core's tests still build and run it.
3. **Given** the fake service's source, **When** its dependencies are traced, **Then** it uses no file under the
   crate's `tests/` directory; shared code lives with the binary's own source.
4. **Given** the fake service's per-launch request logs, **When** the tests finish, **Then** either a test asserts on
   their contents or the fake no longer writes them.
5. **Given** the readiness race (a service that becomes ready at the same moment the start budget runs out or the
   child exits), **When** the integration test runs, **Then** the core's outcome is the one the unit tests specify,
   exercised through the public start path with a real child process, without duplicating op 001's unit test.

### Edge Cases

- A pin that is unreadable *and* a service that is unreachable: the pin outcome is reported, because it is checked
  first (unchanged order).
- A panic during the terminal "stopped" publication itself: the status must not be left half-written; the host sees
  either the last state or the terminal one, never neither.
- A transient spawn error on the retry attempt as well: reported as "cannot execute", with no third attempt.
- A retry request arriving while a start is in progress (not stopped): unchanged behaviour (drained only on entering
  the stopped state).
- A route path with trailing slash, repeated slashes or percent-encoded characters: classification follows the core's
  own serving rules exactly; there is no looser matcher for hosts.
- Non-Linux targets: the ownership scan does not exist there; requirements about it apply on Linux only.

## Requirements *(mandatory)*

### Functional Requirements

API (additive; nothing existing is removed or changes meaning except where stated):

- **FR-001**: The core MUST offer hosts a way to classify a request path as one of its read operations, the stream
  operation, or no match, using the same route table the core serves from (#31 "route matcher").
- **FR-002**: A digest MUST be able to say whether it stands for an unavailable pin.
- **FR-003**: An unreadable pin MUST be reported as its own mismatch kind, distinct from an unparseable served
  contract; the README and change notes MUST tell hosts to handle it.
- **FR-004**: A change stream MUST expose the service generation and endpoint it is bound to, and the core MUST expose
  its current generation, so a host can compare them.

Behaviour:

- **FR-005**: After a supervisor panic, the published supervision state MUST become a terminal stopped state naming
  the panic, within a bounded time; the non-panic paths MUST be unchanged.
- **FR-006**: Retry requests queued while supervision enters the stopped state MUST be drained, so two quick retries
  cause one discovery and at most one start.
- **FR-007**: Parsing a served contract document MUST be bounded by the remaining start budget, and a document that
  starts with `{` or `[` MUST NOT be retried as YAML.
- **FR-008**: The Linux listening-socket ownership scan MUST NOT run on an async worker thread.
- **FR-009**: A spawn that fails with a transient error (text file busy, resource temporarily unavailable) MUST be
  retried exactly once before being reported as "cannot execute".
- **FR-010**: The supervisor's mapping of a "pin unparseable" contract outcome MUST agree with the facade's, or carry
  a comment and a test that state the difference.
- **FR-011**: A loopback service endpoint with port 0 MUST be refused.

Tests and packaging:

- **FR-012**: Test scratch directories MUST be created fresh, with an unpredictable name and owner-only permissions,
  and creation MUST fail on an existing directory.
- **FR-013**: The test-only fake service MUST NOT be built by a default release build; the core's tests MUST still
  build and run it. The choice MUST be compatible with the workspace `default-members` that #20 adds (triage 007), and
  each spec MUST cite the other.
- **FR-014**: The fake service MUST NOT depend on files under the crate's `tests/` directory.
- **FR-015**: The fake service's per-launch request logs MUST either be asserted on by a test or no longer written.
- **FR-016**: An integration test MUST cover the readiness race through the public start path with a real child.

Across all:

- **FR-017**: Every behaviour change above MUST start with a test that fails on the base commit (constitution VIII),
  and no existing test may be removed, skipped or weakened.
- **FR-018**: The work MUST be deliverable in phases; the first phase MUST contain FR-001 and FR-005, which the hosts
  consume first.

### Key Entities

- **Route classification**: the result of classifying a path: a read operation, the stream operation, or no match.
- **Mismatch kind**: why a served contract is not the pinned one: digest differs, HTTP status, unparseable, transport
  failure, and now pin unreadable.
- **Service generation**: a counter that changes each time the core starts a new service instance; endpoints and
  streams are bound to one.
- **Supervision state**: what the host displays about the service's lifecycle, including the terminal stopped state.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Each of the fifteen #31 items maps to at least one requirement above and at least one test that fails
  on the base commit and passes after (traceable in tasks).
- **SC-002**: After a supervisor panic, a host observes the terminal stopped state within 1 second in 100% of 100
  test runs.
- **SC-003**: A 4 MiB pathological contract document fails the start check within the start budget plus 100 ms,
  instead of the about 11 s measured today.
- **SC-004**: While the ownership scan runs, an unrelated timer task on the same single-threaded runtime fires no more
  than 50 ms late.
- **SC-005**: A default release build of the workspace produces 0 test-only binaries.
- **SC-006**: Two retries sent back to back produce exactly 1 discovery in 100% of 100 test runs.
- **SC-007**: The hosts (#20, #21) can classify paths and read stream generations without copying any core table or
  constant.

## Assumptions

- The route matcher stays in this mission (the triage record's recommendation); the operator was not asked to move it
  into #21. If the operator moves it, FR-001 and its tests move with it.
- Names are those after the rename (triage 005). If the rename changes any name used here, the plan follows it.
- The existing unit tests of the readiness race and op 001's deterministic exit-race test stay as they are; FR-016
  adds an integration test, it does not replace them.
- "Bounded time" for the terminal state (FR-005) is checked at 1 second (SC-002); the exact mechanism is a plan
  decision.
- The new mismatch kind and the stream generation accessors are additive to `#[non_exhaustive]` or new API, so the
  change is semver-minor for a crate that is not published (`publish = false`).
- `default-members` itself is not added here (triage 007 folds it into #20); FR-013 only keeps the fake service out
  of default release builds in a way #20 can rely on.
