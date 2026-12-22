# Feature Specification: Dashboard host, a loopback proxy and same-origin bundle

**Feature Branch**: `claude/w2-design-hosts-017`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Build the dashboard host in apps/dashboard over studio-core (#21, triage 017): a
headless axum binary bound to 127.0.0.1 only that serves the same-origin bundle and proxies only the contract's GET
paths through forward() with its own Host allowlist and Origin check, exact loopback Host and no Origin, Forwarded or
X-Forwarded-* upstream, unbuffered SSE on /events, plus an HTTP adapter of MissionStatusClient that streams SSE over
fetch with its own reconnect and one upstream stream per scope, mounted in dashboard mode with hash routing; degraded
modes and all #21 acceptance proven against studio-stub; no real-service wiring (#22)."

**Triage**: `triage/017-dashboard-host-proxy.md` (mission, cross-runtime-contract, approved). Issue: #21. Parent
epic: #18.

**Names**: this spec uses the names of mission 005 (`specs/005-rust-crate-rename/contracts/names.md`, PR #95):
`studio-core` (`studio_core`), `studio-stub`, `studio-dashboard`, `STUDIO_MISSION_STATUS_SERVICE`,
`X-Studio-Stub-*`. It uses mission 006's public route matcher `studio_core::classify` (PR #91). Both land before
this mission's first code commit (Assumptions).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse a project's missions live in a browser (Priority: P1)

A developer runs the dashboard for a Spec Kitty project and opens the printed local URL in a browser. The shared
mission screens show the project's missions, work packages, artifacts, drift and ops, and update as the project
changes. The browser talks only to the dashboard's own origin; the read service is never exposed to it.

**Why this priority**: This is the dashboard host's reason to exist (#21, #18).

**Independent Test**: Start the dashboard with `STUDIO_MISSION_STATUS_SERVICE` pointing at the built `studio-stub`
and a fixture project, load the URL in a headless browser, navigate every destination and make the stub emit stream
events: every screen shows the stub's data and changes appear without a reload.

**Acceptance Scenarios**:

1. **Given** the dashboard is started for a fixture project with the service override set to `studio-stub`, **When**
   the printed URL is opened, **Then** the bundle loads from that origin and the shell mounts in dashboard mode on
   the missions route.
2. **Given** the shell is mounted, **When** the user visits each destination, **Then** each of the nine reads is
   served through the dashboard's proxy and each screen reaches the same `ready`, `empty` or refusal view as with the
   fixture adapter for the same data.
3. **Given** an open subscription, **When** the stub emits status-transition, mission-lifecycle and log-truncated
   events, **Then** the shell receives each as a raw `Change` of the matching kind, with the port's cursor rules, in
   order.
4. **Given** the stub emits an event on a mission-scoped stream, **When** it is relayed, **Then** it reaches the
   browser's adapter within 100 ms of the stub sending it (SC-003 states the measurement).
5. **Given** the route is a hash route (`#/missions/...`), **When** the page is reloaded or the URL is shared within
   the machine, **Then** the same destination is shown.

---

### User Story 2 - The proxy cannot be used to reach or widen the service (Priority: P1)

A developer runs the dashboard on a machine where other users, other sites in the same browser, or a DNS-rebinding
page might try to reach it. The dashboard listens on loopback only, refuses foreign Host and Origin values, forwards
only the contract's read paths, and sends the service only the headers it allows.

**Why this priority**: Constitution II requires every host server to bind loopback only and enforce its own Host and
Origin checks; #21's acceptance lists each rule.

**Independent Test**: Start the dashboard against the stub, send requests with foreign Host, foreign Origin, a
non-contract path, a non-GET method and hostile headers, then read `/__stub/last-request`: each foreign request is
refused with the stated status and never reaches the stub; each allowed one reaches it with exactly the allowed
headers.

**Acceptance Scenarios**:

1. **Given** the dashboard is asked to listen on any address other than `127.0.0.1`, **When** it starts, **Then** it
   refuses to start with a clear error and a non-zero exit; no option widens the bind.
2. **Given** a request whose Host is not `127.0.0.1:<port>` or `localhost:<port>` for the dashboard's own port,
   **When** it arrives, **Then** the dashboard answers 403 and forwards nothing.
3. **Given** a request with an Origin that is not the dashboard's own origin (either allowed Host form), **When** it
   arrives, **Then** the dashboard answers 403 and forwards nothing. A `GET` with no Origin is allowed.
4. **Given** a request for a path under the API prefix that is not one of the contract's read or stream paths
   (classified as no match), **When** it arrives, **Then** the dashboard answers 404 locally; a contract path with any
   method other than `GET` (or `HEAD`, if the plan keeps it) is answered 405; neither is forwarded.
5. **Given** an allowed `GET` carrying `Origin`, `Forwarded`, `X-Forwarded-*`, `Cookie`, `Authorization` and
   `Last-Event-ID`, **When** it is forwarded, **Then** the stub's last request shows `Host` exactly
   `127.0.0.1:<service port>`, the `Accept` the browser sent, and none of the others.
6. **Given** a target that `forward()` refuses as unsafe (a `..` or encoded separator), **When** it arrives,
   **Then** the dashboard answers it locally (404) and nothing is forwarded.
7. **Given** a forwarded read whose response is larger than the read body limit, or slower than the read time
   limit, **When** the limit is reached, **Then** the dashboard ends the response and the adapter reports
   `unavailable: 'transport'`; the limits do not apply to `/events`.

---

### User Story 3 - The stream survives disconnects and resumes (Priority: P1)

A developer leaves the dashboard open while the service restarts, the laptop sleeps, or the network stack hiccups.
The adapter reconnects on its own, resumes mission-scoped streams from the last cursor, tells the shell to refetch
what it shows, and never opens more upstream streams than it needs.

**Why this priority**: `EventSource` cannot express a refused stream or controlled resume (#21), and browsers cap
HTTP/1.1 connections per origin at about six, so a naive adapter starves reads. The service caps streams at 128
(`503 stream_capacity_reached`, research 025 §7).

**Independent Test**: Open several listeners on the same and different scopes, then restart the stub, refuse a stream
and drop the connection: the number of upstream streams equals the number of distinct scopes, each listener gets
exactly one `resync` per reconnect, mission-scoped streams resume after their last cursor with no event missed or
repeated, and a refused stream delivers one `refused` change.

**Acceptance Scenarios**:

1. **Given** three listeners on the same scope and one on another, **When** they subscribe, **Then** the dashboard
   holds exactly two upstream streams; unsubscribing the last listener of a scope closes its upstream stream.
2. **Given** a mission-scoped stream that has delivered events with cursors, **When** the connection drops and the
   adapter reconnects, **Then** it resumes with the last cursor through `streamCursor` (never `Last-Event-ID`), each
   listener receives one `resync` before further events, and no event is lost or repeated.
3. **Given** an unscoped stream (no cursor), **When** it reconnects, **Then** each listener receives one `resync` and
   the shell refetches what it shows.
4. **Given** the stream request is refused (400, 409 `StreamRefusal` or 404), **When** the adapter reads the refusal,
   **Then** each listener of that scope receives exactly one `refused` change with `{ status, body }` and nothing
   after it, and the adapter does not reconnect that scope.
5. **Given** the service answers `503 stream_capacity_reached` or is unreachable, **When** the adapter retries,
   **Then** it backs off under its own bounded policy and the connection state shows `reconnecting`, not a refusal.
6. **Given** the browser closes the tab or the adapter unsubscribes, **When** the browser side disconnects, **Then**
   the dashboard closes the upstream stream promptly and the service's stream count drops.
7. **Given** SSE frames split across network chunks (a frame across two chunks, several frames in one, a comment or
   keep-alive line, CRLF line ends), **When** the adapter parses them, **Then** it yields the same `Change` sequence
   as for whole frames.

---

### User Story 4 - Start without a usable service and understand why (Priority: P2)

A developer starts the dashboard where the service is missing, cannot run, keeps crashing or serves another contract.
The dashboard starts, serves the bundle and the shell shows a degraded banner with reason-specific text.

**Why this priority**: #18's roll-up acceptance for both hosts; the pinned service has no native macOS x64 binary and
later releases none for macOS (research 025 §7).

**Independent Test**: Start the dashboard with no binary, a non-executable file, a binary that exits at once and a
stub with a mismatching contract: in each case the page loads, the banner shows the matching text and the server
keeps running.

**Acceptance Scenarios**:

1. **Given** no service binary is found, **When** the dashboard starts and the page loads, **Then** the connection
   state is `degraded: service-missing`, the banner shows the not-found text, and the server does not exit.
2. **Given** the binary cannot be executed or keeps crashing, **When** the core gives up, **Then** the banner shows
   the cannot-execute or crashing text, including the OS quarantine explanation for an unsigned binary.
3. **Given** the service's contract digest differs from the pin, **When** the dashboard starts, **Then** the state is
   `degraded: contract-mismatch`, and the proxy forwards no read to that service.
4. **Given** a degraded state whose cause is removed (the binary appears), **When** the core's supervision recovers or
   the dashboard is restarted, **Then** the state returns to `connected` and reads succeed.

---

### User Story 5 - Run it from the README (Priority: P3)

A developer reads the README, builds the dashboard and runs it against the stub or a service, with the project root
and port they choose.

**Why this priority**: Needed to use the host, but not for the host's behaviour.

**Independent Test**: Follow the README's dashboard section in a clean checkout: the commands build and start the
dashboard against `studio-stub` and the printed URL serves the shell.

**Acceptance Scenarios**:

1. **Given** the README, **When** the developer runs the documented commands, **Then** the dashboard starts for the
   named project root, prints its loopback URL and serves the shell.
2. **Given** the chosen port is in use, **When** the dashboard starts, **Then** it exits non-zero with a message
   naming the port.

### Edge Cases

- A Host header with the right name but a different port, upper-case letters, a trailing dot or `[::1]`: refused with
  403 (the bind is IPv4 loopback only).
- An Origin of `null` or a `file://` page: refused with 403.
- Requests for the bundle (`/`, assets) obey the same Host check; an Origin check applies to every request that
  carries one.
- The service restarts on a new port: the proxy uses the new endpoint for the next request (it reads the current
  ready endpoint on each status transition) and a stream from an older core generation is dropped.
- The browser sends `Accept-Encoding: gzip` on `/events`: the stream is not compressed and not buffered.
- A forwarded read is in flight when the service crashes: the adapter resolves it as `unavailable: 'transport'`; it
  never rejects.
- The shell sets a route equal to the current one: the host does not push a history entry.
- A `routeChanged` fires synchronously during mount, `setRoute` or `setClient`: the host replaces the history entry.
- The dashboard is stopped with Ctrl-C or a termination signal: it awaits the core's `stop()` and the service process
  exits.
- The project root does not exist or is not a Spec Kitty project: the dashboard reports it at start or shows the
  service's refusal; it does not crash.

## Requirements *(mandatory)*

### Functional Requirements

**Server and security**

- **FR-001**: `apps/dashboard` MUST provide a headless server binary, crate `studio-dashboard`
  (`apps/dashboard/server`), that takes a project root and a port, uses `studio-core` for discovery, supervision, the
  contract digest check and forwarding, honours `STUDIO_MISSION_STATUS_SERVICE` through `studio-core`'s discovery
  unchanged, prints its URL and serves the dashboard bundle and the proxy from one origin.
- **FR-002**: The server MUST bind `127.0.0.1` only. A configured address other than `127.0.0.1` MUST make it exit
  non-zero before listening; there MUST be no option that widens the bind.
- **FR-003**: Every request MUST pass a Host allowlist of exactly `127.0.0.1:<port>` and `localhost:<port>` for the
  server's own port (case-insensitive host name, no other form); any other Host, or none, MUST get 403.
- **FR-004**: Every request that carries an Origin MUST have the server's own origin (`http://` plus either allowed
  Host form); any other Origin, including `null`, MUST get 403. A `GET` without an Origin is allowed.
- **FR-005**: Under the API prefix the server MUST forward only requests that `studio_core::classify` reports as a
  read or the stream; a no-match path MUST get 404 locally and a method other than `GET` on a contract path MUST get
  405 locally (the plan decides `HEAD`). Targets `forward()` refuses MUST be answered locally and never forwarded.
- **FR-006**: Forwarded requests MUST carry upstream exactly what `studio-core`'s `forward()` sends (`Host`
  `127.0.0.1:<service port>` and the client's `Accept`) and nothing else; in particular no `Origin`, `Forwarded`,
  `X-Forwarded-*`, `Cookie`, `Authorization` or `Last-Event-ID`. Response headers relayed to the browser MUST be an
  allowlist the plan states.
- **FR-007**: Forwarded reads MUST have a response body size limit and a time limit set by the server (`forward()`
  sets none), stated in the plan; exceeding either ends the response so the adapter sees a transport failure.
  `/events` MUST be exempt.
- **FR-008**: `/events` MUST be relayed unbuffered: no compression, `Cache-Control: no-cache`, no server-side timeout
  on the stream, and the upstream stream closed when the browser disconnects.
- **FR-009**: When the core is degraded (service missing, contract mismatch, supervisor panicked), the proxy MUST NOT
  forward and MUST answer so that the adapter reports the matching `unavailable` value; how the adapter learns the
  degraded reason is part of the proxy-to-adapter contract (FR-016). The proxy MUST use the core's current ready
  endpoint, re-read on each status transition.
- **FR-010**: On Ctrl-C or a termination signal the server MUST await `stop()` of its core before exiting.

**HTTP adapter and shell wiring**

- **FR-011**: The HTTP adapter MUST implement the whole `MissionStatusClient` port in `apps/dashboard` with no I/O in
  `packages/*` (constitution I, II). Reads MUST resolve to the port's `Result` shapes exactly as the port defines
  them, and MUST NOT reject except with an `AbortError` when the caller aborted.
- **FR-012**: The adapter MUST NOT use `EventSource`. It MUST read SSE over `fetch`, parse frames itself (chunk
  boundaries, comments, CRLF), and surface a refused stream as one `refused` change with `{ status, body }`.
- **FR-013**: The adapter MUST share one upstream stream per distinct scope among all listeners of that scope, close it
  when the last listener leaves, reconnect under its own bounded backoff policy, resume mission-scoped streams with
  `streamCursor` from the last cursor, deliver exactly one `resync` per reconnect to every open listener before
  further events, and never send `Last-Event-ID`.
- **FR-014**: The adapter's `connection.state` MUST start as `connecting` and reflect the core's state and the
  adapter's own transport state, forwarding only changes.
- **FR-015**: The web entry MUST register the `mission-ui` elements, then mount the shell with `mode: 'dashboard'`
  and the HTTP adapter, use hash routing, replace the history entry for a `routeChanged` fired synchronously in mount,
  `setRoute` or `setClient` (or flagged `replace` by mission 009, when present), skip a route equal to the current
  one, and set reason-specific degraded copy through `setCopy` (not found, cannot execute with the OS quarantine
  explanation, crashing, contract mismatch, macOS without a native service binary).
- **FR-016**: The proxy-to-adapter interface (forwarded paths and refusals, the 403/404/405 local answers, degraded
  answers, the stream's SSE framing, the refusal body, `503 stream_capacity_reached` and resume) MUST be documented in
  the feature's `contracts/` and pinned by shared fixtures that a Rust test and a TypeScript test both read; a change on
  one side only MUST fail a test (constitution III).

**Tests, packaging and docs**

- **FR-017**: Every #21 acceptance item MUST be a test against `studio-stub`: non-loopback bind refused; foreign Host
  and foreign Origin each 403; upstream headers asserted through `/__stub/last-request`; non-contract path and method
  refused; first-event latency (SC-003); end-to-end in a browser. Stub scenarios MUST be selected at stub start-up,
  not through stub headers. Stub code changes only where a test needs one.
- **FR-018**: The dashboard web package's relation to `Gate: unit-tests` MUST be decided on purpose: its unit tests
  join the gate through a `test` script, as the README note from mission 016 describes. The server crate MUST build
  and test in the Rust gate shape mission 016 sets (`default-members`, `Gate: rust`), within the gates' budgets.
- **FR-019**: The README MUST document running the dashboard against `studio-stub` and a service, its options, the
  loopback-only rule, and the platform limits (unsigned service binaries; no native macOS x64 binary at rc.5).
- **FR-020**: `packages/mission-ui` and `packages/mission-shell` MUST be unchanged by this mission (#18).

### Key Entities

- **Dashboard server**: one process for one project root: the loopback listener, its `studio-core` instance and the
  proxy.
- **HTTP client**: the adapter of `MissionStatusClient` in the browser; owns the shared streams and the connection
  state.
- **Shared stream**: one upstream SSE connection per scope, with its listeners and its last cursor.
- **Forwarding rule**: the classification of a request (bundle, read, stream, no match) and its local or forwarded
  answer.
- **Degraded copy**: the reason-specific banner texts passed to `setCopy`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Against `studio-stub`, all nine reads and all five `Change` kinds reach the shell in a browser test on
  Linux CI with zero failures.
- **SC-002**: Each security rule (non-loopback bind, foreign Host, foreign Origin, non-contract path, wrong method,
  unsafe target, forbidden upstream headers) has a test, and in each refused case the stub records zero forwarded
  requests.
- **SC-003**: The first event of a stream reaches the adapter within 100 ms of the stub sending it, measured from a
  timestamp the stub records at send to a timestamp the test records at receipt on the same machine, as the median of
  at least 20 events in one run with no single event above a tolerance the plan states and justifies for CI runners.
- **SC-004**: With N listeners over K distinct scopes the dashboard holds exactly K upstream streams, for at least
  N = 10 and K = 3.
- **SC-005**: Across a forced reconnect of a mission-scoped stream, zero events are lost or repeated, and every
  listener receives exactly one `resync`.
- **SC-006**: Each of the four degraded causes (not found, cannot execute, crashing, contract mismatch) shows its own
  banner text with the server still running, in four tests.
- **SC-007**: After Ctrl-C or a termination signal, zero service processes remain, in a test on Linux.

## Assumptions

- Missions 005 (PR #95) and 006 (PR #91) are on `main` before this mission's first code commit; 006 provides
  `classify`, the stream generation and `SupervisorPanicked`. If 006 slips, the operator decides whether to wait or
  to accept a local matcher with a sunset (triage 017).
- Mission 016 (#20) lands first and sets the `Gate: rust`, `default-members` and `Gate: unit-tests` shape; this
  mission follows it and rebases onto it.
- Mission 009 (PR #68) is used if on `main` (explicit `ShellOptions`, `routeChanged` with `replace`); otherwise the
  synchronous-call rule alone applies.
- Real-service wiring, install convention and liveness are #22; the pin stays `service-v0.1.0-rc.5` (research 025
  §7). The rc.5 service's own Host and Origin rules match this proxy's (research 025 §7: no change needed).
- Fonts, tokens and the bundle's CSP content are #15; the server serves the bundle with the headers the plan states.
- No authentication: the dashboard is a single-user loopback tool; another local OS user who can reach loopback is
  outside the threat model beyond the Host and Origin checks.
- The default port and whether the dashboard opens a browser itself are left to the plan; the README states them.
- The implementer profile is not named here; phases keep the Rust server and the TypeScript adapter apart where
  practical so path routing (#52) can choose.
