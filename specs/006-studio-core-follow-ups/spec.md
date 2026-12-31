# Feature Specification: studio-core follow-ups (Studio #31)

**Feature Branch**: `claude/w1-design-rust-006-core`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Deliver the #31 follow-ups in studio-core (renamed by triage 005): additive API
(unavailable pin, stream generation, route matcher), terminal status after a supervisor panic, retry drain, parse
deadline, blocking scan, transient spawn retry, port 0, and the test and packaging hygiene items, per triage 006."

**Triage**: `triage/006-studio-core-follow-ups.md` (mission, feature, approved). Issue: #31.

**Depends on**: the crate rename (triage 005, `specs/005-rust-crate-rename`) is merged first; all paths and names
below are the renamed ones (`crates/studio-core`, `crates/studio-stub`, `studio-fake-service`). The exit-race fix
(op 004, `ops/004-supervisor-exit-race`, #62) is merged before this mission and is not repeated here.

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
strings and encoded segments, the edge-case shapes listed under Edge Cases, and unknown paths; check the
classification against the expected result of each.

The input is a request target as the browser sent it to the proxy and as the core's pass-through accepts it: a path
that carries the service prefix `/api/v1`, optionally followed by `?` and a query string. It carries no method: every
route in the pinned route table is a `GET`, and the host classifies only `GET` requests. The query string does not
affect the result, with one exception: a `#`, a literal backslash or a non-ASCII byte anywhere in the target, the
query string included, makes it no match, because the pass-through refuses those anywhere. Path segments are
compared as sent, without percent-decoding; a literal segment of a route matches only its exact, case-sensitive text,
and a placeholder segment matches any one non-empty segment.

**Acceptance Scenarios**:

1. **Given** a path that matches one of the core's read routes, with or without a query string, **When** the host
   asks the core to classify it, **Then** the core names that read operation.
2. **Given** the change-stream path, with or without a query string, **When** classified, **Then** the core reports
   it as the stream operation.
3. **Given** a path that matches no route (including a known route with an extra or a missing segment, a route
   without the `/api/v1` prefix, or a path that only matches after decoding an encoded slash), **When** classified,
   **Then** the core reports no match.
4. **Given** any read operation and any path values for which the core builds a request target that its own
   pass-through accepts, **When** that target (with or without query pairs) is classified, **Then** the result names
   that read operation; the target the core builds for the change stream classifies as the stream operation (one
   route table, no second copy).
5. **Given** a target that the core's pass-through refuses (for example one whose path has `//`, a literal
   semicolon, an encoded slash, backslash or semicolon, or a `.` or `..` segment, or one with a `#`, a literal
   backslash or a non-ASCII byte anywhere, the query string included), **When** classified, **Then** the core reports no
   match; conversely, every target that classifies as a read or stream operation is accepted by the pass-through.

---

### User Story 2 - A host sees supervision end after a supervisor panic (Priority: P1)

A host shows the service's supervision state. If the supervisor task panics, the host must see a final "stopped"
state, not the last state frozen forever.

**Why this priority**: Both hosts display this state; a frozen "running" after a panic misleads the user and hides a
fault.

**Independent Test**: Make the supervisor panic in a test, observe the published status.

**Acceptance Scenarios**:

1. **Given** a running supervisor, **When** its task panics, **Then** the published supervision state becomes a
   terminal stopped state within a bounded time, and the cause says the supervisor panicked; a host that derives
   its connection display from the core's connection-state hint gets a degraded display for it, not "nothing to
   show" (which value is a plan decision).
2. **Given** that terminal state, **When** the host later asks for a retry, **Then** the retry changes nothing (the
   state stays stopped and no discovery runs), and asking the core to stop then returns the "supervisor panicked"
   error, as it does today.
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
   compiles (the outcome set is already marked as open to additions), and the core crate's README (a new
   `crates/studio-core/README.md` section) and the crate-level API documentation say that hosts should handle the
   new kind. The contract's change log (`contracts/spec-kitty/mission-status/CHANGELOG.md`) is not one of them: the
   contract does not change.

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
   **Then** it answers N, and the endpoint it is bound to. This holds as well for a stream that never connected and
   only carries its final "unavailable" or "refused" item: it reports the generation and endpoint it was opened
   against.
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
   it, and a document whose first character, after any leading whitespace and a UTF-8 byte-order mark are skipped,
   is `{` or `[` is not retried as YAML. A document whose aliases together expand to more content than any document
   within the 4 MiB size cap could hold, in parser events or in scalar bytes, whose alias would be rebound to a later
   node through a reused anchor name, or that has a `%TAG` directive, is refused as unparseable whatever
   its own size, while a document whose aliases expand to less (a bundle that shares objects, strings included,
   through anchors and aliases) is checked as usual (FR-007).
2. **Given** the Linux ownership scan of listening sockets, **When** it runs, **Then** it does not block the async
   runtime's worker threads (other tasks on the same runtime keep making progress while it runs).
3. **Given** a spawn that fails once with a transient error (text file busy, or resource temporarily unavailable),
   **When** the core starts the service, **Then** it retries the spawn once and succeeds if the second attempt
   succeeds; a second transient failure, or any other spawn error, is reported as today ("cannot execute").
4. **Given** two retry requests sent in quick succession while supervision is stopped, **When** the supervisor
   handles them, **Then** exactly one discovery and at most one start follow.
5. **Given** a request to build a loopback service endpoint with port 0, **When** it is made, **Then** the
   constructor returns an error instead of an endpoint; ports 1–65535 return the endpoint, as today. This changes the
   constructor's signature (see the API notes and Assumptions).
6. **Given** the supervisor receives a "pin unparseable" contract outcome (reachable only through the low-level
   supervisor entry point), **When** it maps it to a status, **Then** it reports the same "pin unreadable" mismatch
   kind the facade reports (User Story 3), not "cannot execute".
7. **Given** supervision has entered a stopped state other than the terminal state of a supervisor panic, and the
   host has observed it, **When** the host then sends one retry, **Then** that retry is always honoured: exactly one
   discovery follows. Only retries queued before the stopped state was published are dropped. After the terminal
   state of a supervisor panic a retry changes nothing (User Story 2, scenario 2).

---

### User Story 6 - Tests and packaging are safe and lean (Priority: P3)

A maintainer needs the core's tests to be safe on a shared machine, its release builds free of test-only binaries,
its source free of a dependency on its own test directory, and its test fakes free of output nobody reads; and wants
the readiness race covered by an integration test as well as unit tests.

**Why this priority**: These do not change what hosts see, but they remove a shared-`/tmp` risk and release-build
bloat before the hosts start shipping builds.

**Independent Test**: Inspect a release build's outputs, run the tests twice in parallel on one machine (both runs
share the port-claim location and never claim the same port), and check the source tree's module graph.

**Acceptance Scenarios**:

1. **Given** the core's tests creating their per-test scratch directories, **When** a directory of the same name
   already exists or another user could predict the name, **Then** the test does not reuse it: each scratch
   directory is newly created with an unpredictable name and owner-only permissions, and creation fails rather than
   accepting an existing directory.
2. **Given** a default release build of the workspace, **When** its binaries are listed, **Then** the test-only fake
   service is not among them; the core's tests still build and run it.
3. **Given** the fake service's source, **When** its dependencies are traced, **Then** it uses no file under the
   crate's `tests/` directory; shared code lives with the binary's own source.
4. **Given** the fake service's per-launch request logs, **When** the tests finish, **Then** either a test asserts on
   their contents or the fake no longer writes them.
5. **Given** the readiness race (a service that becomes ready at the same moment the start budget runs out or the
   child exits), **When** the integration test runs through the public start path with a real child process,
   **Then**: a service whose matching answer arrives before the start budget runs out is reported ready, and one
   that becomes ready only after the budget is spent is reported as a failed start (budget spent); a child that has
   exited wins over a matching answer received at the same moment (the outcome is the exit, as the existing unit
   tests specify). The test makes each race deterministic (no failure in 100 repeated runs) and does not duplicate
   op 004's unit test.
6. **Given** the port-claim location that every test process of the same user shares (so that parallel runs never
   claim the same port), **When** the tests find it missing, **Then** they create it with owner-only permissions;
   **When** it already exists and is a directory owned by the current user that only that user can write to, **Then**
   they reuse it, and parallel runs still share it; **When** it is a symbolic link, not a directory, owned by another
   user, or writable by its group or by other users, **Then** the tests refuse it with a message that names it, and
   claim no port through it.

### Edge Cases

- A pin that is unreadable *and* a service that is unreachable: the pin outcome is reported, because it is checked
  first (unchanged order).
- A transient spawn error on the retry attempt as well: reported as "cannot execute", with no third attempt.
- A retry request arriving while a start is in progress (not stopped): unchanged behaviour. Only retries queued
  before the stopped state is published are dropped; a retry sent after the host observed a stopped state is
  honoured (User Story 5, scenario 7), except after the terminal state of a supervisor panic, where it changes
  nothing (User Story 2, scenario 2).
- Route classification shapes (User Story 1), each with its expected result:
  - trailing slash (`/api/v1/project/`): no match;
  - repeated slashes anywhere in the path (`/api/v1//project`): no match;
  - no `/api/v1` prefix (`/project`), or the bare prefix (`/api/v1` or `/api/v1/`): no match;
  - a query string (`/api/v1/project?x=1`, or an empty one after `?`): classified as the path without it, unless
    it holds one of the whole-target characters below;
  - a percent-encoded character inside a placeholder value (`/api/v1/missions/a%20b`): matches, the value is not
    decoded;
  - in the path: a literal semicolon (`/api/v1/project;x`), an encoded slash, backslash or semicolon (`%2F`,
    `%5C`, `%3B`, any case), or a `.`/`..` segment, also spelled with `%2e`: no match (the same characters in the
    query string do not affect the result);
  - a literal segment spelled with percent-encoding or in another case (`/api/v1/pr%6Fject`, `/api/v1/Project`): no
    match;
  - anywhere in the target, path or query string: a `#`, a literal backslash (`/api/v1/project?x=\`), or any
    non-ASCII byte (`/api/v1/project?x=é`): no match.
  There is no looser matcher for hosts.
- Non-Linux targets: the ownership scan does not exist there; requirements about it apply on Linux only.

## Requirements *(mandatory)*

### Functional Requirements

API (additive: nothing existing is removed or changes meaning, except the loopback endpoint constructor, whose
signature FR-011 changes):

- **FR-001**: The core MUST offer hosts a way to classify a request target as one of its read operations, the
  stream operation, or no match, using the same route table the core builds its request targets from (#31 "route
  matcher"). The input is a path with the `/api/v1` prefix and an optional query string, and no method; the query
  string does not affect the result, except that a `#`, a literal backslash or a non-ASCII byte anywhere in the
  target, the query string included, makes it no match (the pass-through refuses those in the whole target);
  segments are compared as sent, without decoding; the edge-case shapes have the
  results listed under Edge Cases. Every target the core builds for a read operation (or the stream) and that its
  pass-through accepts MUST classify as that operation; every target the pass-through refuses MUST classify as no
  match. The pass-through itself is unchanged.
- **FR-002**: A digest MUST be able to say whether it stands for an unavailable pin.
- **FR-003**: An unreadable pin MUST be reported as its own mismatch kind, distinct from an unparseable served
  contract; a new section of `crates/studio-core/README.md` and the crate-level API documentation MUST tell hosts
  to handle it. The contract change log is not changed, because the contract is not (constitution III).
- **FR-004**: A change stream MUST expose the service generation and endpoint it is bound to, and the core MUST expose
  its current generation, so a host can compare them. A stream that never connected reports the generation and
  endpoint it was opened against. The core's current generation is already public; only the stream's accessors are
  new.

Behaviour:

- **FR-005**: After a supervisor panic, the published supervision state MUST become a terminal stopped state naming
  the panic, within a bounded time, and the core's connection-state hint MUST map it to a degraded display rather
  than to nothing; the non-panic paths MUST be unchanged.
- **FR-006**: Retry requests queued before supervision publishes the stopped state MUST be drained, so two quick
  retries cause one discovery and at most one start. A retry sent after a stopped state was published (so after a
  host could observe it) MUST always be honoured: exactly one discovery follows it. The one exception is the
  terminal stopped state of a supervisor panic (FR-005): a retry after it changes nothing and no discovery runs.
- **FR-007**: Parsing a served contract document MUST be bounded by the remaining start budget, and a document whose
  first character, after any leading whitespace and a UTF-8 byte-order mark are skipped, is `{` or `[` MUST NOT be
  retried as YAML. Any other document MUST be refused as unparseable, before its YAML value is built, when it nests
  deeper than 128 levels, when it contains a `%TAG` directive, when the expanded size of its aliases
  (`*name`), added up over every alias and counting the aliases inside an aliased anchor, exceeds what a document
  within the 4 MiB size cap holds, measured in events and scalar bytes (6,291,456 YAML parser events, as many as the
  densest such document holds, or 4,194,304 bytes of replayed scalar values, keys included, as many as the size cap),
  or when an anchor takes over, through a reused anchor name, the node an earlier alias resolved to, so that the parse
  a deadline cuts off is bounded as well (operator decisions PLAN-RUST-HOST-1-001 (a), R2-01 (b) and R2-02 of
  phase 3 review round 2; R2-01: operator, 2026-12-29/30, revised from (a) after I16, relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck, and refined by the operator, 2026-12-30, R2-01 (b) refined after the 2378ae16
  analysis, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck, then weighted by scalar bytes after the
  7d0b7ead analysis (U15 (a)): operator, 2026-12-30, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck; R2-02:
  operator, 2026-12-29, relayed by the same session, then changed from a limit of 16 directives to refusing every
  `%TAG` directive after the 97b9f6a7 analysis (U16 (refuse every `%TAG`)): operator, 2026-12-30, relayed by
  orchestrator session_01PdRUzLLMTUsYhrGHpfXHck). A `%TAG` directive is refused whatever its count, because the YAML
  parser copies its prefix into every node that uses its handle, so one short directive can make a small document
  allocate gigabytes. A bundle that shares objects through anchors and aliases is admitted within that budget; only a
  document whose aliases expand past it or are rebound through a reused anchor name, or that has a `%TAG` directive,
  changes outcome, to a final mismatch.
- **FR-008**: The Linux listening-socket ownership scan MUST NOT run on an async worker thread.
- **FR-009**: A spawn that fails with a transient error (text file busy, resource temporarily unavailable) MUST be
  retried exactly once before being reported as "cannot execute".
- **FR-010**: The supervisor MUST report a "pin unparseable" contract outcome as the same "pin unreadable" mismatch
  kind the facade reports (FR-003), not as "cannot execute".
- **FR-011**: The loopback service endpoint constructor MUST return a result and MUST refuse port 0 with an error;
  ports 1–65535 MUST yield the endpoint as today. This is a breaking change to the constructor's signature (semver
  major for this item); every caller in the workspace is updated with it.

Tests and packaging:

- **FR-012**: Per-test scratch directories MUST be created fresh, with an unpredictable name and owner-only
  permissions, and creation MUST fail on an existing directory. The port-claim location is in scope too, but it is
  shared on purpose by every test process of the same user, so it keeps one stable location per user instead: it
  MUST be created with owner-only permissions, and an existing one MUST be refused unless it is a directory (not a
  symbolic link) owned by the current user and not writable by its group or by other users.
- **FR-013**: The test-only fake service MUST NOT be built by a default release build; the core's tests MUST still
  build and run it. The choice MUST be compatible with the workspace `default-members` that #20 adds (triage 007).
  The plan cites the #20 spec once it exists; that cross-citation is checked in review, not by a test.
- **FR-014**: The fake service MUST NOT depend on files under the crate's `tests/` directory.
- **FR-015**: The fake service's per-launch request logs MUST either be asserted on by a test or no longer written.
- **FR-016**: An integration test MUST cover the readiness race through the public start path with a real child.

Across all:

- **FR-017**: Each behaviour change, FR-001 to FR-012, MUST start with a test that fails on the base commit
  (constitution VIII); a test that does not compile on the base commit because the API it uses is new or changed
  counts as failing. FR-013 to FR-016 are packaging, layout and test-coverage items with no failing-first test; their
  evidence is: FR-013, a listing of a default release build's binaries without the fake service, plus the core's
  tests passing; FR-014, a file or module-graph check showing the fake service's sources use nothing under the
  crate's `tests/` directory; FR-015, either the test that asserts on the logs or a check that the fake writes none;
  FR-016, the new integration test's passing runs (SC-008). No existing test may be removed, skipped or weakened.
- **FR-018**: The work MUST be deliverable in phases; the first phase MUST contain FR-001 and FR-005, which the hosts
  consume first.

Amendments:

- **FR-019**: Amendment to the mapping of core health to the `mission-status` observation in
  `specs/030-tool-vocabulary/spec.md` FR-016 (operator decision phase 4 OP-05, option A, `reviews/phase-4/round-6.md`):
  the mapping MUST also cover the variant FR-005 adds, with one row in addition to that table:
  `DegradedReason::SupervisorPanicked`, with any `SupervisionState`, maps to availability `unavailable` and reason
  `crashing`. It is matched by name, with no wildcard or catch-all arm, and a test asserts (`unavailable`,
  `crashing`) for it in every `SupervisionState`. 030's spec, the Rust and TypeScript vocabularies and their fixtures
  are not changed. A dedicated reason for a supervisor panic is the follow-up Studio #217
  (https://github.com/Ocelle-HQ/studio/issues/217).

### Key Entities

- **Route classification**: the result of classifying a path: a read operation, the stream operation, or no match.
- **Mismatch kind**: why a served contract is not the pinned one: digest differs, HTTP status, unparseable, transport
  failure, and now pin unreadable.
- **Service generation**: a counter that changes each time the core starts a new service instance; endpoints and
  streams are bound to one.
- **Supervision state**: what the host displays about the service's lifecycle, including the terminal stopped state.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Each of the fifteen #31 items maps to at least one requirement above (traceable in tasks). Each
  behaviour item (FR-001 to FR-012) has at least one test that fails on the base commit and passes after; each of
  FR-013 to FR-016 has the evidence FR-017 names for it.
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
- **SC-008**: The readiness-race integration test (FR-016) passes in 100% of 100 repeated runs.

## Assumptions

- The route matcher stays in this mission (the triage record's recommendation); the operator was not asked to move it
  into #21. If the operator moves it, FR-001 and its tests move with it.
- Names are those after the rename (triage 005). If the rename changes any name used here, the plan follows it.
- The existing unit tests of the readiness race and op 004's deterministic exit-race test stay as they are; FR-016
  adds an integration test, it does not replace them.
- "Bounded time" for the terminal state (FR-005) is checked at 1 second (SC-002); the exact mechanism is a plan
  decision.
- The new mismatch kind, the cause that names a supervisor panic (FR-005), the route classification and the stream
  generation accessors are additive to `#[non_exhaustive]` or new API, so they are semver-minor. The loopback
  constructor change (FR-011) is breaking, so this item is semver-major (operator answer to SPEC-1-04, 2026-12-21);
  the crate is not published (`publish = false`), so no external consumer is affected. The approved triage record
  still says `semver: minor`; the plan's semver line and the PR record the major item (or the operator amends the
  triage record).
- `default-members` itself is not added here (triage 007 folds it into #20); FR-013 only keeps the fake service out
  of default release builds in a way #20 can rely on.
