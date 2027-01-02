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

**Plan-gate amendments** (operator fork decisions of plan squad round 1, 2026-12-22, relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck; the operator allowed these amendments without re-recording the spec gate): K1 (a)
a seventh degraded cause, contract pin unreadable (FR-009 table, US4 Independent Test, US4-3, SC-006); K4 (a) the
`Sec-Fetch-Site` rule (FR-004, US2 Independent Test, US2-3, Edge Cases, SC-002); K3 (a) the entry passes the shell a
host with `openExternalLink`, `copyText` and `onWindowRefocus` (FR-015); K2 (b) a server and a bundle from different
builds are out of scope (Assumptions); a dashboard retry control is deferred to issue #102 (Assumptions). A1 (a)
(operator decision relayed by the same orchestrator session, 2026-12-22): the browser run of SC-001 (with US1's
Independent Test and US1-1 to US1-3), the rendered-banner check of SC-006 (with the rendered banner of US4's
Independent Test) and "serves the shell" of US5's Independent Test and US5-1 are deferred to the PR that re-activates
the dormant gate `dashboard-e2e` after #9–#14; the mission is accepted without them. Each affected line is marked
"Deferred (A1)".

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
events: every screen shows the stub's data and changes appear without a reload. Deferred (A1): the browser run
waits for `dashboard-e2e`.

**Acceptance Scenarios**:

1. **Given** the dashboard is started for a fixture project with the service override set to `studio-stub`, **When**
   the printed URL is opened, **Then** the bundle loads from that origin and the shell mounts in dashboard mode on
   the missions route. Deferred (A1).
2. **Given** the shell is mounted, **When** the user visits each destination, **Then** each of the nine reads is
   served through the dashboard's proxy and each screen reaches the same `ready`, `empty` or refusal view as with the
   fixture adapter for the same data. Deferred (A1): the browser run.
3. **Given** an open subscription, **When** the stub emits status-transition, mission-lifecycle and log-truncated
   events, **Then** the shell receives each as a raw `Change` of the matching kind, with the port's cursor rules, in
   order. Deferred (A1): the browser run.
4. **Given** a newly opened mission-scoped stream, **When** the stub sends its first event and the dashboard relays
   it, **Then** it reaches the browser's adapter within 100 ms of the stub sending it (SC-003 states the
   measurement).
5. **Given** the route is a hash route (`#/missions/...`), **When** the page is reloaded or the URL is shared within
   the machine, **Then** the same destination is shown.

---

### User Story 2 - The proxy cannot be used to reach or widen the service (Priority: P1)

A developer runs the dashboard on a machine where other users, other sites in the same browser, or a DNS-rebinding
page might try to reach it. The dashboard listens on loopback only, refuses foreign Host and Origin values, forwards
only the contract's read paths, and sends the service only the headers it allows.

**Why this priority**: Constitution II requires every host server to bind loopback only and enforce its own Host and
Origin checks; #21's acceptance lists each rule.

**Independent Test**: Start the dashboard against the stub, send requests with foreign Host, foreign Origin, cross-site
fetch metadata, a non-contract path, a non-GET method and hostile headers, then read the stub's request record: each
foreign request is refused with the stated status and never reaches the stub; each allowed one reaches it with exactly
the allowed headers.

**Acceptance Scenarios**:

1. **Given** the server's bind step is given any address other than `127.0.0.1` (the test drives that step
   directly, since the command line has no address option), **When** it runs, **Then** it refuses with a clear
   error before listening; and **Given** an address option is passed on the command line, **When** the dashboard
   starts, **Then** it exits non-zero as for any unknown option. No option widens the bind.
2. **Given** a request whose Host is not `127.0.0.1:<port>` or `localhost:<port>` for the dashboard's own port
   (the host name compared case-insensitively, so `LOCALHOST:<port>` is allowed), **When** it arrives, **Then** the
   dashboard answers 403 and forwards nothing.
3. **Given** a request with an Origin that is not the dashboard's own origin (either allowed Host form), **When** it
   arrives, **Then** the dashboard answers 403 and forwards nothing. A `GET` with no Origin is allowed if it passes
   the fetch metadata rule: **Given** a request with `Sec-Fetch-Site` other than `same-origin` or `none` (for example
   a no-cors subresource request from another site, which carries no Origin), **When** it arrives, **Then** the
   dashboard answers 403 and forwards nothing, unless it is a top-level navigation (`Sec-Fetch-Mode: navigate`,
   `Sec-Fetch-Dest: document`) to a bundle path, which is served.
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
(`503 stream_capacity_reached`, `docs/research/025-phase-4-upstream-status.md` §2).

**Independent Test**: Open several listeners on the same and different scopes, then restart the stub, refuse a stream
and drop the connection: the number of upstream streams equals the number of distinct scopes, each listener gets
exactly one `resync` per reconnect, mission-scoped streams resume after their last cursor with no event missed or
repeated, and a refused stream delivers one `refused` change.

**Acceptance Scenarios**:

1. **Given** three listeners on the same scope and one on another, **When** they subscribe, **Then** the dashboard
   holds exactly two upstream streams; unsubscribing the last listener of a scope closes its upstream stream. Scope
   identity is the `missionId` alone (absent or empty is the one unscoped scope); a cursor does not make a new scope.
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
   the dashboard closes the upstream stream, and the stub's open-stream count drops within a bound the plan states.
7. **Given** SSE frames split across network chunks (a frame across two chunks, several frames in one, a comment or
   keep-alive line, CRLF line ends), **When** the adapter parses them, **Then** it yields the same `Change` sequence
   as for whole frames.
8. **Given** a mission-scoped stream open with listeners at its latest cursor, **When** a new listener joins the same
   `missionId` with no cursor or with the cursor the shared stream last delivered, **Then** it receives the shared
   stream's later events with nothing before them; **When** it joins with any other cursor, **Then** it first
   receives one `resync` (refetch what you show) and then the shared stream's later events. No second upstream stream
   is opened in either case.
9. **Given** a stream frame whose `event` name the adapter does not know, **When** it is parsed, **Then** it is
   ignored and the stream continues. **Given** a frame whose `data` is not JSON, or a `status-transition` or
   `mission-lifecycle` frame on a mission-scoped stream without an `id`, **When** it is parsed, **Then** the adapter
   delivers nothing for it, ends that upstream stream and reconnects it as for a dropped connection (one `resync`,
   resume after the last good cursor).

---

### User Story 4 - Start without a usable service and understand why (Priority: P2)

A developer starts the dashboard where the service is missing, cannot run, keeps crashing or serves another contract.
The dashboard starts, serves the bundle and the shell shows a degraded banner with reason-specific text.

**Why this priority**: #18's roll-up acceptance for both hosts; the pinned service has no native macOS x64 binary and
later releases none for macOS (research 025 §7).

**Independent Test**: Start the dashboard with no binary, a file the operating system cannot run, a binary that exits
at once, a stub with a mismatching contract, an injected unreadable contract pin, an injected supervisor panic and an
injected macOS platform with no binary: in each case the page loads, the connection state and the banner text are
those of the degraded-cause table (FR-009), and the server keeps running. Deferred (A1): the rendered banner in the
page waits for `dashboard-e2e`.

**Acceptance Scenarios**:

1. **Given** no service binary is found, **When** the dashboard starts and the page loads, **Then** the connection
   state is `degraded: service-missing`, the banner shows the not-found text, and the server does not exit.
2. **Given** the binary cannot be executed, **When** the core gives up, **Then** the banner shows the cannot-execute
   text, which includes the OS quarantine explanation for an unsigned binary. **Given** the binary keeps crashing,
   **When** the core gives up, **Then** the banner shows the crashing text (without the quarantine explanation).
3. **Given** the service's contract digest differs from the pin, **When** the dashboard starts, **Then** the state is
   `degraded: contract-mismatch`, and the proxy forwards no read to that service. **Given** the dashboard cannot read
   its own contract pin (injected through the test seam the plan states), **When** it starts, **Then** the state is
   `degraded: contract-mismatch` and the banner shows the damaged-installation text (reinstall or rebuild the
   dashboard), not the incompatible-service text.
4. **Given** the page is open and connected, **When** the service crashes once and the core restarts it within its
   policy, **Then** the state goes to `reconnecting` and back to `connected` without a page reload, each open
   subscription receives one `resync`, and reads succeed. **Given** a degraded state whose cause is then removed
   (the binary appears), **When** the dashboard is restarted on the same port while the page stays open, **Then**
   the state returns to `connected` without a page reload and reads succeed.
5. **Given** the core's supervisor panics (injected through a test seam the plan states), **When** the page is open,
   **Then** the state is `degraded: service-missing`, the banner shows the supervisor-panicked text (restart the
   dashboard), and the server keeps running.
6. **Given** the host platform is macOS (injected through a test seam the plan states) and no service binary is
   found, **When** the page loads, **Then** the banner shows the macOS text instead of the not-found text.
7. **Given** the page is open and no read or stream is in flight, **When** the core changes state (degraded,
   reconnecting, ready), **Then** `connection.state` follows it through the host status stream (FR-014).

---

### User Story 5 - Run it from the README (Priority: P3)

A developer reads the README, builds the dashboard and runs it against the stub or a service, with the project root
and port they choose.

**Why this priority**: Needed to use the host, but not for the host's behaviour.

**Independent Test**: Follow the README's dashboard section in a clean checkout: the commands build and start the
dashboard against `studio-stub` and the printed URL serves the shell. Deferred (A1): "serves the shell" waits for
`dashboard-e2e`.

**Acceptance Scenarios**:

1. **Given** the README, **When** the developer runs the documented commands, **Then** the dashboard starts for the
   named project root, prints its loopback URL and serves the shell. Deferred (A1): "serves the shell".
2. **Given** the chosen port is in use, **When** the dashboard starts, **Then** it exits non-zero with a message
   naming the port.

### Edge Cases

- A Host header with the right name but a different port, a trailing dot or `[::1]`: refused with 403 (the bind is
  IPv4 loopback only). A host name differing only in case (`LOCALHOST:<port>`) is allowed (FR-003); a test covers it.
- An Origin of `null` or a `file://` page: refused with 403.
- A request from another site's page with no Origin (a no-cors image or script request) carries `Sec-Fetch-Site:
  cross-site` in current browsers: refused with 403 (FR-004). A link from another site that opens the dashboard's page
  is a top-level navigation and is served.
- Requests for the bundle (`/`, assets) and for the host status stream obey the same Host check; an Origin check
  applies to every request that carries one.
- A request with a method other than `GET` (or `HEAD`, if the plan keeps it) to a bundle path or the host status
  stream, with or without an Origin: answered 405 once the Host and Origin checks pass (a foreign Host or Origin gets
  403 first).
- A read answered 200 whose body is not JSON, or whose content type is not JSON, or a refusal status whose body is not
  a JSON problem: the adapter resolves it as `unavailable: 'transport'`; it never rejects.
- A stream request answered with a refusal status whose body is not a JSON problem: treated as a transport failure
  (backoff and `reconnecting`), not as a `refused` change.
- The service restarts on a new port: the proxy uses the new endpoint for the next request (it reads the current
  ready endpoint on each status transition) and a stream from an older core generation is dropped.
- The browser sends `Accept-Encoding: gzip` on `/events`: the stream is not compressed and not buffered.
- A forwarded read is in flight when the service crashes: the adapter resolves it as `unavailable: 'transport'`; it
  never rejects.
- The shell sets a route equal to the current one: the host does not push a history entry.
- A `routeChanged` fires synchronously during mount, `setRoute` or `setClient`: the host replaces the history entry.
- The dashboard is stopped with Ctrl-C or a termination signal: it awaits the core's `stop()` and the service process
  exits.
- The project root does not exist or is not a directory: the dashboard exits non-zero at start with a message naming
  it (FR-001). The project root exists but is not a Spec Kitty project: the dashboard starts and the shell shows the
  service's refusal; the dashboard does not inspect the project's files to decide (constitution II).

## Requirements *(mandatory)*

### Functional Requirements

**Server and security**

- **FR-001**: `apps/dashboard` MUST provide a headless server binary, crate `studio-dashboard`
  (`apps/dashboard/server`), that takes a project root and a port, uses `studio-core` for discovery, supervision, the
  contract digest check and forwarding, honours `STUDIO_MISSION_STATUS_SERVICE` through `studio-core`'s discovery
  unchanged, prints its URL and serves the dashboard bundle and the proxy from one origin. If the port is in use it
  MUST exit non-zero with a message naming the port. If the project root does not exist or is not a directory it
  MUST exit non-zero at start with a message naming it; whether an existing directory is a Spec Kitty project is left
  to the service, whose refusal the shell shows (the server does not read the project's files, constitution II).
- **FR-002**: The server MUST bind `127.0.0.1` only. The command line MUST have no address option (passing one exits
  non-zero as an unknown option), and the server's bind step MUST refuse any address other than `127.0.0.1` before
  listening; the #21 "non-loopback bind is refused" test drives that bind step directly. There MUST be no option or
  variable that widens the bind.
- **FR-003**: Every request MUST pass a Host allowlist of exactly `127.0.0.1:<port>` and `localhost:<port>` for the
  server's own port. The host name is compared case-insensitively (`LOCALHOST:<port>` is allowed, and a test says
  so); no other form (another port, a trailing dot, `[::1]`, another name) is allowed. Any other Host, or none, MUST
  get 403.
- **FR-004**: Every request that carries an Origin MUST have the server's own origin (`http://` plus either allowed
  Host form, host name compared as in FR-003); any other Origin, including `null`, MUST get 403. Every request that
  carries `Sec-Fetch-Site` MUST carry exactly one, with the value `same-origin` or `none`, else get 403, except a
  top-level navigation (`Sec-Fetch-Mode: navigate` and `Sec-Fetch-Dest: document`) to a bundle path. A `GET` without
  an Origin is allowed if it passes that rule; a request without `Sec-Fetch-Site` passes it. The Host check comes
  first, then the Origin check, then the `Sec-Fetch-Site` rule, then the path and method rules.
- **FR-005**: Under the API prefix the server MUST forward only requests that `studio_core::classify` reports as a
  read or the stream; a no-match path MUST get 404 locally and a method other than `GET` on a contract path MUST get
  405 locally (the plan decides `HEAD`). Targets `forward()` refuses MUST be answered locally and never forwarded.
  Outside the API prefix the server serves only the bundle and the host status stream (FR-021), both answered
  locally; a method other than `GET` (or `HEAD`, as decided above) on them MUST get 405.
- **FR-006**: Forwarded requests MUST carry upstream exactly what `studio-core`'s `forward()` sends (`Host`
  `127.0.0.1:<service port>` and the client's `Accept`) and nothing else; in particular no `Origin`, `Forwarded`,
  `X-Forwarded-*`, `Cookie`, `Authorization` or `Last-Event-ID`. Response headers relayed to the browser MUST be an
  allowlist the plan states.
- **FR-007**: Forwarded reads MUST have a response body size limit and a time limit set by the server (`forward()`
  sets none), stated in the plan; exceeding either ends the response so the adapter sees a transport failure.
  `/events` MUST be exempt.
- **FR-008**: `/events` MUST be relayed unbuffered: no compression, `Cache-Control: no-cache`, no server-side timeout
  on the stream, and the upstream stream closed when the browser disconnects, within a bound the plan states.
- **FR-009**: When the core is not ready the proxy MUST NOT forward, and MUST answer reads and `/events` locally so
  that the adapter reports the value in this table; the proxy MUST use the core's current ready endpoint, re-read on
  each status transition. The degraded causes are the core's (`MissingReason` and `DegradedReason`); the state column
  is the core's connection-state hint (a supervisor panic maps to `degraded: service-missing`, as mission 006 sets).
  The copy is set by the web entry through `setCopy` from the cause the host status stream (FR-021) reports; the
  words are fixed in the feature's `contracts/`, and each says what the user can do.

  | Core cause | Read answer | `connection.state` | Banner copy says |
  |------------|-------------|--------------------|------------------|
  | service not found (including a file without execute permission on Linux and macOS) | `unavailable: 'service-missing'` | `degraded: service-missing` | no runnable service binary was found; put `mission-status-api` on the PATH or point `STUDIO_MISSION_STATUS_SERVICE` at its absolute path, with execute permission on Linux and macOS |
  | service not found, host is macOS | `unavailable: 'service-missing'` | `degraded: service-missing` | the service may publish no native binary for macOS; see the README's platform limits |
  | cannot execute (found and executable, but starting it fails) | `unavailable: 'service-missing'` | `degraded: service-missing` | the binary was found but cannot be run, with the OS quarantine explanation for an unsigned binary and the case of a file that is not a program for this system |
  | crashing (the core gave up) | `unavailable: 'service-missing'` | `degraded: service-missing` | the service kept stopping and the dashboard stopped restarting it; restart the dashboard |
  | contract mismatch | `unavailable: 'contract-mismatch'` | `degraded: contract-mismatch` | the service speaks another contract version than this dashboard |
  | contract pin unreadable (the dashboard cannot read its own pin) | `unavailable: 'contract-mismatch'` | `degraded: contract-mismatch` | the dashboard's installation is damaged; reinstall or rebuild the dashboard |
  | supervisor panicked | `unavailable: 'service-missing'` | `degraded: service-missing` | the dashboard hit an internal fault and cannot recover; restart the dashboard |
  | starting, crashed or backing off (not degraded) | `unavailable: 'transport'` | `connecting` before the first ready or stopped state, `reconnecting` after | the shell's own connecting or reconnecting copy (no `setCopy`) |

  A `/events` request in any of these states is not a `refused` change: the adapter waits for the host status stream
  to report the core ready and then reconnects (one `resync`).
- **FR-010**: On Ctrl-C or a termination signal the server MUST await `stop()` of its core before exiting.
- **FR-021**: The server MUST serve a host status stream on a host-owned path outside the API prefix (never
  forwarded, under the same Host, Origin and method rules). On open, and on each core status transition, it MUST send
  the core's connection-state hint, the degraded cause of the FR-009 table (or none) and whether the host is macOS.
  It is the only way the adapter learns a core transition when no read or stream is in flight. It counts towards the
  browser's per-origin connection budget, as one more stream than the scopes (SC-004).

**HTTP adapter and shell wiring**

- **FR-011**: The HTTP adapter MUST implement the whole `MissionStatusClient` port in `apps/dashboard` with no I/O in
  `packages/*` (constitution I, II). Reads MUST resolve to the port's `Result` shapes exactly as the port defines
  them, and MUST NOT reject except with an `AbortError` when the caller aborted. A 200 answer whose content type is
  not JSON or whose body does not parse as JSON, and a declared refusal status whose body is not a JSON problem, MUST
  resolve to `unavailable: 'transport'`. The adapter does not validate a parsed body against the contract schema: the
  core's digest check pins the service's contract (FR-009).
- **FR-012**: The adapter MUST NOT use `EventSource`. It MUST read SSE over `fetch`, parse frames itself (chunk
  boundaries, comments, CRLF), and surface a refused stream as one `refused` change with `{ status, body }`. A frame
  with an `event` name it does not know MUST be ignored. A frame whose `data` does not parse as JSON, or a
  `status-transition` or `mission-lifecycle` frame without an `id` on a mission-scoped stream, MUST deliver nothing
  and MUST end that upstream stream, which then reconnects as after a dropped connection (FR-013). A refusal status
  whose body is not a JSON problem MUST be handled as a transport failure, not as `refused`.
- **FR-013**: The adapter MUST share one upstream stream per distinct scope among all listeners of that scope, close it
  when the last listener leaves, reconnect under its own bounded backoff policy, resume mission-scoped streams with
  `streamCursor` from the last cursor, deliver exactly one `resync` per reconnect to every open listener before
  further events, and never send `Last-Event-ID`. A scope is identified by its `missionId` alone (absent or empty is
  the one unscoped scope). The cursor of the listener that opens a shared stream is the stream's starting cursor. A
  listener that joins an open shared stream receives only the stream's later events; if it gave a cursor other than
  the one the stream last delivered (or started from, before any event), it first receives one `resync`, so it
  refetches what it shows instead of missing events silently.
- **FR-014**: The adapter's `connection.state` MUST start as `connecting` and change only on these events, forwarding
  only changes: it MUST take the core's connection-state hint from the host status stream (FR-021) when a status
  arrives, so the first status reporting the core ready sets `connected`; it MUST be `reconnecting` while the core is
  ready but the host status stream has been lost after first contact or a shared stream is retrying after a
  transport failure or `503 stream_capacity_reached`, and MUST return to the core's hint when both have recovered.
  A degraded hint wins over the adapter's own transport state. A stream `refused` change does not change the state.
- **FR-015**: The web entry MUST register the `mission-ui` elements, then mount the shell with `mode: 'dashboard'`
  and the HTTP adapter, use hash routing, replace the history entry for a `routeChanged` fired synchronously in mount,
  `setRoute` or `setClient` or flagged `replace` by mission 009's `routeChanged`, skip a route equal to the current
  one, and set the degraded copy of the FR-009 table through `setCopy` whenever the cause reported by the host status
  stream changes. The macOS copy is shown when the cause is "service not found" and the host status stream reports a
  macOS host, on any architecture; in every other case the cause's own copy is shown. The entry MUST pass the shell a
  host with `openExternalLink` (re-checks that the scheme is `http`, `https` or `mailto`, case-insensitively, and
  opens the link in a new browsing context without opener or referrer, never in its own window), `copyText` (the
  Clipboard API, reporting `manual` when it is absent or fails) and `onWindowRefocus` (fires when the page becomes
  visible again or the window regains focus), each covered by a unit test.
- **FR-016**: The proxy-to-adapter interface (forwarded paths and refusals, the 403/404/405 local answers, the degraded
  answers of the FR-009 table, the host status stream and its messages, the stream's SSE framing, the handling of an
  unknown event name and of a malformed frame or body, the refusal body, `503 stream_capacity_reached`, resume and the
  join rule of FR-013) MUST be documented in the feature's `contracts/` and pinned by shared fixtures that a Rust test
  and a TypeScript test both read; a change on one side only MUST fail a test (constitution III).

**Tests, packaging and docs**

- **FR-017**: Every #21 acceptance item MUST be a test against `studio-stub`: non-loopback bind refused; foreign Host
  and foreign Origin each 403; upstream headers asserted through `/__stub/last-request`; non-contract path and method
  refused; first-event latency (SC-003); end-to-end in a browser (Deferred (A1): the browser run). Stub scenarios
  MUST be selected at stub start-up, not through stub headers. Stub code changes only where a test needs one.
- **FR-018**: The dashboard web package's relation to `Gate: unit-tests` MUST be decided on purpose: its unit tests
  join the gate through a `test` script, as the README's `Gate: unit-tests` row on `main` describes (every workspace
  package's `test`). The server crate MUST build and test in `Gate: rust` as it is on `main` (a workspace member,
  `cargo test --workspace`), within the gates' budgets.
- **FR-019**: The README MUST document running the dashboard against `studio-stub` and a service, its options, the
  loopback-only rule, and the platform limits (unsigned service binaries; no native macOS x64 binary at rc.5).
- **FR-020**: `packages/mission-ui` and `packages/mission-shell` MUST be unchanged by this mission (#18).

### Key Entities

- **Dashboard server**: one process for one project root: the loopback listener, its `studio-core` instance and the
  proxy.
- **HTTP client**: the adapter of `MissionStatusClient` in the browser; owns the shared streams and the connection
  state.
- **Shared stream**: one upstream SSE connection per scope, with its listeners and its last cursor.
- **Forwarding rule**: the classification of a request (bundle, host status, read, stream, no match) and its local
  or forwarded answer.
- **Host status**: the core's connection-state hint, its degraded cause and whether the host is macOS, sent on the
  host status stream at open and on each core transition.
- **Degraded copy**: the cause-specific banner texts of the FR-009 table, passed to `setCopy`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Against `studio-stub`, all nine reads and all five `Change` kinds reach the shell in a browser test on
  Linux CI with zero failures. Deferred (A1): the browser run waits for `dashboard-e2e`.
- **SC-002**: Each security rule (non-loopback bind, foreign Host, foreign Origin, cross-site fetch metadata,
  non-contract path, wrong method, unsafe target, forbidden upstream headers) has a test, and in each refused case the stub records zero forwarded
  requests.
- **SC-003**: The first event of a stream reaches the adapter within 100 ms of the stub sending it, measured from a
  timestamp the stub records at send to a timestamp the test records at receipt on the same machine. Each sample is
  the first event of a newly opened stream (so first-event buffering is measured); the result is the median of at
  least 20 such streams in one run, with no single sample above a tolerance the plan states and justifies for CI
  runners.
- **SC-004**: With N listeners over K distinct scopes (scope identity per FR-013) the dashboard holds exactly K
  upstream streams, for at least N = 10 and K = 3, including listeners that join a scope with differing cursors.
- **SC-005**: Across a forced reconnect of a mission-scoped stream, zero events are lost or repeated for the listeners
  open before it, and every open listener receives exactly one `resync`.
- **SC-006**: Each of the seven rows of the FR-009 degraded-cause table (not found, not found on macOS, cannot
  execute, crashing, contract mismatch, contract pin unreadable, supervisor panicked) gives its `connection.state` and
  its own banner text with the server still running, in seven tests; the macOS, pin-unreadable and panic rows inject
  the platform, the unreadable pin and the panic through test seams the plan states. One further test shows a core transition reaching the page with no read or stream in flight, and
  a recovery to `connected` without a page reload (US4 scenarios 4 and 7). Deferred (A1): the check of the banner
  rendered in the page waits for `dashboard-e2e`.
- **SC-007**: After Ctrl-C or a termination signal, zero service processes remain, in a test on Linux.

## Assumptions

- Missions 005 (PR #95) and 006 (PR #91) are on `main`; 006 provides `classify`, the stream generation and
  `SupervisorPanicked`.
- Mission 016 (#20) is not a prerequisite (operator decision G3 a, gate drift-main): this mission uses the
  `Gate: rust` and `Gate: unit-tests` shape as it is on `main` and adds the dashboard web package to the README's
  `Gate: unit-tests` row.
- Mission 009 (PR #68) is on `main` (explicit `ShellOptions`, `routeChanged` with `replace`); the entry uses the
  `replace` flag together with the synchronous-call rule.
- Real-service wiring, install convention and liveness are #22; the pin stays `service-v0.1.0-rc.5` (research 025
  §7). The rc.5 service's own Host and Origin rules match this proxy's (research 025 §7: no change needed).
- Fonts, tokens and the bundle's CSP content are #15; the server serves the bundle with the headers the plan states.
- No authentication: the dashboard is a single-user loopback tool; another local OS user who can reach loopback is
  outside the threat model beyond the Host and Origin checks.
- The default port and whether the dashboard opens a browser itself are left to the plan; the README states them.
- The dashboard never calls the core's `retry()` on its own and offers no retry control in this mission: a degraded
  (stopped) core recovers by restarting the dashboard; the core's own restarts within its policy recover without
  one. A retry control is deferred to issue #102 (operator decision recorded at the spec gate).
- The dashboard server and its bundle are built from one checkout and run together; a server and a bundle from
  different builds (version skew) are out of scope, with no version check (operator decision at the plan gate, research
  D-18).
- The implementer profile is not named here; phases keep the Rust server and the TypeScript adapter apart where
  practical so path routing (#52) can choose.
