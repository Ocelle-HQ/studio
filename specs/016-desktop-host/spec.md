# Feature Specification: Desktop host, a Tauri 2 app over studio-core

**Feature Branch**: `claude/w2-design-hosts-016`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Build the Tauri 2 desktop host in apps/desktop over studio-core (#20, triage 016): a
Tauri adapter of MissionStatusClient over commands plus Channels carrying raw Change values and connection state,
shell mount in desktop mode with one client per project, desktop-only intents, reason-specific degraded copy, native
About with licence and notices, exit-hook clean-up, the Gate: rust decision for Tauri with the #27 workspace items
folded in by triage 007, cross-target checks and unsigned installer CI for Linux, macOS and Windows, all against
studio-stub; no real-service wiring (#22)." Operator answers to spec check 1 (2026-12-22, relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck): Q1 (FR-012) A, retry is a native menu item only (`Core::retry()`, or a restart of
the project's core after `SupervisorPanicked`), no shell change, `packages/mission-shell` stays unchanged (FR-023);
Q2 (FR-021) A, the macOS installer targets Apple silicon only (`aarch64-apple-darwin`); Q3 (FR-021) A, the installer
workflow runs on pushes to `main`, on `workflow_dispatch` and on pull requests touching `apps/desktop/**` or the
installer workflow, and its runner-minute cost is stated in `docs/ci.md`; Q4 (FR-016, US6) A, the Windows Job Object,
`PATHEXT` and the macOS exit hook are proven by cross-target compilation plus Linux-runnable unit tests, and native
runtime on macOS and Windows is recorded as "not run in CI" in the README and the review evidence.

**Plan-gate amendments** (operator fork decisions of plan squad round 1, 2026-12-22, relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck; the operator allowed these amendments without re-recording the spec gate): D1 (a)
"Open Folder…" is a native menu item that raises the native folder picker (FR-013, US3-4, Native menu); D2 (a) each
recent-projects entry keeps the project data last read while that project was open and the picker lists and opens it
from that data; an entry whose project was never read successfully (for example one first opened while the service
was missing) is listed without it and is a recorded limit (FR-013, US3-5); D4 (a) the
desktop crate's macOS and Windows compile proof is a cross-target check in its gate (FR-016); D5 (b) the native menu
offers Zoom In, Zoom Out and Actual Size (FR-014, US5-5, SC-009); D6 (a) About shows the name, version, licence name
and a pointer to the Notices item, and `NOTICE` is read through that item (FR-014, US5, SC-009). F1 (A) and O1 (a),
recorded as amendments after the tasks analysis (operator decision of 2026-12-22, relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck): FR-021, US7 scenario 4 and SC-005 (the installer workflow and its three unsigned
installers) are deferred to the pull request that re-activates the dormant `desktop-bundle` gate, which lands the
workflow (O1); FR-008's end-to-end run on Linux CI (and US1's independent test, which is that run), SC-001, the
webview half of SC-002 (request record and loopback listener), the running-app part of SC-003, the data part of
SC-008, US1 scenarios 1, 2 and 6 and US5-2's built-bundle check are deferred to the pull requests that re-activate
the dormant gates `desktop-e2e` and `desktop-bundle` after #9–#14 (F1). This mission is accepted without them; its
review evidence and README record them as not run. Each affected line below carries a "Deferred (F1)" or
"Deferred (O1)" mark.

**Triage**: `triage/016-desktop-host-tauri.md` (mission, cross-runtime-contract, approved). Issues: #20, #27 (folded
by triage 007). Parent epic: #18.

**Names**: this spec uses the names of mission 005 (`specs/005-rust-crate-rename/contracts/names.md`, PR #95):
`studio-core` (`studio_core`), `studio-stub`, `studio-desktop`, `studio-dashboard`, `STUDIO_MISSION_STATUS_SERVICE`.
Mission 005 lands before this mission's first code commit (Assumptions).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse a project's missions live in the desktop app (Priority: P1)

A developer opens the installed desktop app, picks a Spec Kitty project folder and sees its missions, work packages,
artifacts, drift and ops in the shared mission screens. When the project's state changes, the screens update without
a manual refresh. The webview never talks to the network: every read and every change goes through the app's native
side, which runs and talks to the read service.

**Why this priority**: This is the desktop host's reason to exist (#20, #18). Every other story builds on a running
app with a working client.

**Independent Test**: On Linux, start the built app (real webview, shell mounted) with `STUDIO_MISSION_STATUS_SERVICE`
set to the built `studio-stub`, open a fixture project, navigate every shell destination, then make the stub emit
stream events, a malformed frame and a malformed read body: each screen shows the stub's data, the change appears
without a user action, the malformed input never closes a subscription or rejects a read, and the webview makes no
network request (FR-008). *Deferred (F1): this run is FR-008's end-to-end run (plan-gate amendments).*

**Acceptance Scenarios**:

1. **Given** the app is started with the service override pointing at `studio-stub` and a fixture project, **When**
   the project is opened, **Then** the shell mounts in desktop mode and the missions list shows the stub's missions.
   *Deferred (F1).*
2. **Given** an open project, **When** the user visits each of the shell's destinations, **Then** every read of the
   `MissionStatusClient` port (the nine read operations) is served through the app's native side and each screen
   reaches its `ready`, `empty` or refusal view exactly as it does with the fixture adapter for the same data.
   *Deferred (F1).*
3. **Given** a mission-scoped or unscoped subscription is open, **When** the stub emits status-transition,
   mission-lifecycle and log-truncated events, **Then** the shell receives each as a raw `Change` of the matching kind
   with the cursor the port defines, in order, and no view-model is built on the native side.
4. **Given** a subscription is open, **When** the stream is refused (400, 409 or 404 as the contract declares), at
   the start or when the stream is reopened, **Then** the shell receives exactly one `refused` change with the
   refusal's status and body and nothing after it, and the stream is not reopened.
5. **Given** a subscription is open, **When** the service connection drops and is re-established, **Then** each open
   subscription receives exactly one `resync` change before any further event, and the connection state passes
   through `reconnecting` back to `connected`; `connection.onChange` listeners hear `connected` before the
   subscription hears its `resync`.
6. **Given** the built app runs with its real webview on Linux CI, **When** a full session runs (open, navigate,
   stream, switch project), **Then** the webview's own record of the requests it made lists none outside the app's
   asset and IPC origins, a request the test issues from the webview to a loopback listener started by the test is
   refused and the listener receives no connection, and the content security policy restricts `connect-src` so that
   any network request from the webview would be refused. *Deferred (F1); the CSP test of FR-007 runs in this
   mission.*
7. **Given** a mission-scoped subscription has delivered changes, **When** the stub ends the stream with a malformed
   frame (and, in separate runs, with event data that does not decode, and by closing the connection), **Then**
   nothing is delivered for the bad frame, the subscription stays open, the stream is reopened after the last cursor
   delivered, the subscription receives exactly one `resync` before any further change, and the later changes arrive
   in order with none lost or repeated.
8. **Given** an open subscription, **When** the stub emits an event kind the contract does not declare, **Then**
   nothing is delivered for it, the subscription stays open and later changes arrive.
9. **Given** an open project, **When** the stub answers a read with `200` and a body that is not valid JSON, **Then**
   the read resolves `{ ok: false, unavailable: 'transport' }` without rejecting, the screen shows its error view, and
   the next read with a valid answer resolves normally.

---

### User Story 2 - Start without a usable service and understand why (Priority: P1)

A developer starts the app on a machine where the read service is missing, cannot be executed (for example it is
unsigned and quarantined by Gatekeeper or SmartScreen), keeps crashing, or serves a different contract than the one
Studio pins. The app does not crash; it shows the shell's degraded banner with text that names the actual cause and
what to do about it.

**Why this priority**: #20 and #18 make degraded start an acceptance item. The pinned service release's binaries are
verified by `.sha256` checksums only (no signature or attestation was found), and it has no macOS x64 build
(`docs/research/025-phase-4-upstream-status.md` §7), so this is the first thing many users will see.

**Independent Test**: Start the app with no service binary on `PATH` and no override, then with an override pointing
at a non-executable file, a binary that exits at once, and a stub serving a mismatching contract: each start shows the
banner with its reason-specific text and the app stays responsive. The OS- and architecture-specific texts are
checked on Linux by selecting the copy for an injected OS and architecture. *Deferred (F1): the starts of the
running app (SC-003's running-app part); the copy selection runs in this mission.*

**Acceptance Scenarios**:

1. **Given** no service binary is found, **When** the app starts and a project is opened, **Then** the connection
   state becomes `degraded: service-missing`, the banner shows the not-found text (what the service is and how to
   point the app at it), and the app does not crash or exit.
2. **Given** the service binary exists but cannot be executed, **When** the app starts, **Then** the banner shows the
   cannot-execute text, which explains OS quarantine of an unsigned binary for the current OS (Gatekeeper on macOS,
   SmartScreen on Windows, missing execute permission on Linux) and how to allow it.
3. **Given** the service is killed at every launch, **When** the core gives up (three launches per start, five failed
   starts), **Then** the state is `degraded: service-missing` with the crashing text.
4. **Given** the app runs on macOS on an x64 machine (only a build from source can, since the macOS installer is
   Apple silicon only, FR-021) and no override is set, **When** the service is not found, **Then** the not-found text
   states that the pinned service release has no native macOS x64 binary.
5. **Given** the service serves a contract whose digest differs from the pin, **When** the app starts, **Then** the
   state becomes `degraded: contract-mismatch` with the contract-mismatch text, and no read is served from the
   mismatching service.
6. **Given** a project is open and its state is degraded, **When** the user chooses the Retry item of the app's
   native menu (by pointer or by keyboard through the menu), **Then** the host calls `Core::retry()` on that
   project's core (or, after `SupervisorPanicked`, stops that core and starts a new one for the same project), and
   the connection state leaves the degraded state if the cause is gone. No shell banner action exists (FR-012).
7. **Given** no project is open, or the open project's state is not degraded, **When** the user opens the native
   menu, **Then** the Retry item is disabled.
8. **Given** the degraded state reaches the shell, **When** the banner first shows, **Then** it already shows the
   host's reason-specific text, never the shell's generic text first.

---

### User Story 3 - Switch between projects (Priority: P2)

A developer moves between Spec Kitty projects: from the project picker, from the recent-projects list, from the
shell's open-project dialog, or by choosing a folder through the native menu's Open Folder… item. Each project gets
its own client and its own service process; nothing from the previous project leaks into the next.

**Why this priority**: The port has no project identity, so a project switch is the one place where client lifetime
is decided. Getting it wrong shows one project's data under another's name.

**Independent Test**: Open fixture project A, subscribe, switch to fixture project B and back to the picker: the
first client's subscriptions are closed, its service process is stopped, the shell is given B's client (or
remounted, FR-009; the plan uses `setClient`) and shows only B's data, and returning to the picker mounts no client.

**Acceptance Scenarios**:

1. **Given** project A is open with open subscriptions, **When** the user opens project B, **Then** A's
   subscriptions are unsubscribed, A's core is stopped (its service process has exited), a new client is created for
   B, and the shell is remounted (or given B's client) with the missions route.
2. **Given** a project is open, **When** the user returns to the project picker, **Then** the shell has no client and
   shows the picker, and no service process for the previous project is running.
3. **Given** the shell reports a route change synchronously during mount, `setRoute` or `setClient`, **When** the host
   records it, **Then** it replaces the current history entry instead of adding one, so Back never returns to a
   route the user did not visit.
4. **Given** the user chooses the Open Folder… item of the app's native menu (by pointer or by keyboard through the
   menu), **When** they pick a directory in the native folder dialog, **Then** the app opens it as a project;
   cancelling the dialog changes nothing. The shell's own "open folder" dialog is served by `listFolders`
   (scenario 6) and opens the folder it confirms.
5. **Given** a project was opened before and its project data was read successfully while it was open, **When** the
   picker lists recent projects, **Then** it is listed with the project data last read while it was open (or as
   unavailable when its folder is gone), and opening it from the list opens that project. An entry whose project was
   never read successfully (for example a project first opened while the service was missing) is listed without
   that data and is not openable from the list; this is a recorded limit (plan-gate decision D2), and the project is
   opened again through the shell's open-folder dialog or the native Open Folder… item.
6. **Given** the shell asks the host to list the folders of a location, **When** the host lists it, **Then** it
   answers the location and its sub-folders; for a location that cannot be read the listing fails, the shell shows
   its listing error and the app does not crash.
7. **Given** the shell has registered a window-refocus listener, **When** the app window becomes focused or visible
   again after losing focus or being hidden, **Then** the listener is called once for that return, and after the
   shell unsubscribes it is not called again.

---

### User Story 4 - Copy commands and open links safely (Priority: P2)

From the mission screens a developer copies a suggested command to the clipboard and opens an external link (an
issue, a pull request). The app does both natively and never navigates its own window away from the app.

**Why this priority**: These are the desktop-only intents #20 names; without them screen intents do nothing.

**Independent Test**: Trigger the copy-command and open-link intents from a screen: the clipboard holds the exact
text, the link opens in the system browser only after the destination is shown and confirmed, declining opens
nothing, and a non-http(s)/mailto link is refused. The confirmation is a native OS dialog reached through a seam that
the Linux tests replace with a scripted answer (FR-013).

**Acceptance Scenarios**:

1. **Given** a screen emits a copy-command intent, **When** the host handles it, **Then** the exact text is on the
   system clipboard and the shell is told `copied`; if the clipboard cannot be written the shell is told `manual`.
2. **Given** a screen emits an open-link intent with an http, https or mailto href, **When** the host handles it,
   **Then** it re-checks the scheme case-insensitively, shows a native confirmation dialog whose text contains the
   full destination, and opens the href in the system default handler exactly once only after the user confirms; the
   app's own window is never navigated.
3. **Given** the confirmation is shown, **When** the user declines (the Cancel button, Escape, or closing the dialog),
   **Then** nothing is opened, the app window does not navigate, and a later open-link intent asks again.
4. **Given** the confirmation is shown, **When** the user uses only the keyboard, **Then** they can reach and choose
   either labelled button (Open, Cancel). This is the OS dialog's own keyboard behaviour: the Linux test asserts the
   dialog's text and its two labelled buttons through the seam, and the keyboard run on the OS dialog is recorded as
   not run in CI.
5. **Given** an open-link intent whose href has any other scheme, **When** the host handles it, **Then** no
   confirmation is shown and nothing is opened.

---

### User Story 5 - See the version, licence and notices (Priority: P3)

A user opens About from the app menu and reads the app version and the licence, and opens the licence, `NOTICE` and
the third-party notices from the same menu.

**Why this priority**: Required for distribution (#20, #3), but not for using the app.

**Independent Test**: On Linux, check the About text the app builds (version equal to the package version, the
licence name, the line pointing to the Notices item, and the fallback line when the third-party notices are absent),
check the native menu definition (About, the three licence items and the three zoom items present, labelled, with
their submenu, mnemonic and accelerator), check that each licence item resolves to a file present in the built bundle,
and check that the zoom items change the webview's zoom factor. Opening and closing the OS dialog by keyboard is the
OS's behaviour and is recorded as not run in CI. *Deferred (F1): the built-bundle part; until then asserted against
the resource list and the repository files.*

**Acceptance Scenarios**:

1. **Given** the app is running, **When** the user chooses About from the native menu, **Then** an OS About dialog
   (not a webview window and not a shell route) shows the app name, the app version, the licence name (Apache-2.0)
   and a line saying that the notices are opened through the Notices item of the same menu; the text of `NOTICE` is
   read through that item (scenario 2), not in the About dialog.
2. **Given** the app is running, **When** the user chooses the Licence, Notices or Third-party notices item of the
   native menu, **Then** the matching file bundled with the app (`LICENSE`, `NOTICE`, the third-party notices) opens
   read-only in the system default viewer, and the app window does not navigate. *Deferred (F1): the check that
   each file is present in the built bundle; until then it is asserted against the bundle's resource list and the
   repository files.*
3. **Given** the About dialog is open, **When** the user uses only the keyboard, **Then** they can close it (Escape or
   its labelled button). This is the OS dialog's own behaviour and is recorded as not run in CI; the menu items that
   reach About and the licence files are labelled and reachable through the native menu by keyboard.
4. **Given** the third-party notices file is not produced yet (#3 not landed), **When** About is opened, **Then** it
   states that the third-party notices are in the source distribution, without an error, and the Third-party notices
   menu item is absent or disabled.
5. **Given** the app is running, **When** the user chooses Zoom In, Zoom Out or Actual Size from the native menu (by
   pointer, by keyboard through the menu or by its accelerator), **Then** the webview's zoom factor grows, shrinks or
   returns to 1, so the text of every screen can be enlarged without a webview permission.

---

### User Story 6 - Quit cleanly on every OS (Priority: P2)

A user quits the app, closes its last window or the OS ends the session. No read-service process is left running,
on Linux, macOS or Windows.

**Why this priority**: An orphaned service keeps a port and a project lock; #20's core notes name the gaps on macOS
(no parent-death signal, Tauri exits with `std::process::exit`) and Windows (`stop()` kills only the leader).

**Independent Test**: On Linux in CI, start the app against a stub that spawns a child process, quit through each
Linux exit path of FR-015 and assert no stub or child process remains. On macOS and Windows, the clean-up and
discovery code is proven by cross-target compilation and by unit tests that run on Linux; native runtime on those
OSes is recorded as "not run in CI" in the README and the review evidence (operator answer Q4).

**Acceptance Scenarios**:

1. **Given** a project is open and its service is running on Linux, **When** the app exits through the menu Quit
   item, the last window's close, `SIGTERM` or `SIGINT` (each a separate test), **Then** the host awaits the core's
   `stop()` before the process exits, and the service process (and every process it started) has exited.
2. **Given** the service on Windows starts child processes, **When** the core stops it, **Then** the whole process
   tree ends, not only the leader. Proven by cross-target compilation; the Job Object behaviour at runtime is
   recorded as not run in CI.
3. **Given** the service override or the `PATH` search on Windows names a binary without its extension, **When**
   discovery runs, **Then** it finds the binary through the `PATHEXT` extensions in their order. Proven by
   cross-target compilation and by a unit test that runs on Linux over an injected `PATHEXT` and file set; native
   runtime is recorded as not run in CI.
4. **Given** a project is open on macOS, **When** the app quits through its exit hook (the app menu's Quit, the Dock,
   logout), **Then** the host awaits `stop()` of every core before the process exits. Proven by compilation of the
   macOS build and by a unit test that runs on Linux over the host's exit sequence; native runtime is recorded as not
   run in CI.

---

### User Story 7 - Maintainers get installers and a workspace that builds on purpose (Priority: P2)

A maintainer pushes a change and CI checks that the desktop host builds, that `studio-core` compiles for Windows and
Apple targets, and produces unsigned installers for Linux (AppImage), macOS (Apple silicon) and Windows. Adding a
crate to the workspace no longer edits `studio-core`'s tests; `cargo build --release` builds only what ships; the
README says which packages run in the unit-test gate.

**Why this priority**: #20's acceptance needs installers; #27 (folded in by triage 007) needs the workspace items,
and both depend on the same gate decision.

**Independent Test**: Run the CI workflow on the branch: the rust gate and the desktop build pass within their
budgets, the cross-target checks pass, and the installer job uploads one unsigned installer per OS. Locally, run the
release build and list its outputs, and add a dummy workspace member to see which check fails. *Deferred (O1): the
installer job.*

**Acceptance Scenarios**:

1. **Given** the workflow runs on a change, **When** `Gate: rust` runs, **Then** it stays pnpm-free, passes
   `cargo fmt --check`, clippy with warnings as errors and the tests for every crate it builds, and finishes within
   its budget in `docs/ci.md`.
2. **Given** the desktop host needs a built frontend and webkit2gtk to compile, **When** CI runs, **Then** the desktop
   crate is compiled, linted and tested in exactly one gate, chosen by FR-020, and that gate is proven by its plant.
3. **Given** CI runs, **When** the cross-target check runs, **Then** `studio-core` checks warning-free for
   `x86_64-pc-windows-msvc` and `aarch64-apple-darwin`, and its Linux-only test suites are gated so that
   `--all-targets` builds on those targets.
4. **Given** the installer workflow runs (on a push to `main`, on `workflow_dispatch`, or on a pull request touching
   `apps/desktop/**` or the installer workflow), **When** it finishes, **Then** it has produced an unsigned Linux
   AppImage, an unsigned macOS installer for `aarch64-apple-darwin` and an unsigned Windows installer as workflow
   artifacts, the signing steps are present and skipped when the signing secrets are absent, and no secret is added
   by this mission. *Deferred (O1): to the `desktop-bundle` re-activation pull request.*
5. **Given** the workspace, **When** a member is added or removed, **Then** no test in `studio-core` changes; the
   workspace-membership check lives outside the product crate and runs in a named gate whose plant proves it.
6. **Given** the root `Cargo.toml`, **When** `cargo build --release` runs, **Then** it builds the `default-members`
   only, which agree with FR-020, and no test or fake-service binary is among its outputs.
7. **Given** the README, **When** a contributor reads the testing section, **Then** it states which packages run in
   `Gate: unit-tests` and that any `apps/*` package with a `test` script joins it.

---

### Edge Cases

- The user picks a folder that is not a Spec Kitty project: the core starts and the service refuses or reports it the
  way the contract defines; the shell shows that state; the app does not crash.
- The same project is opened twice in a row: no second service process is left running.
- A project switch happens while reads are in flight: results of the old client are dropped and never reach the new
  shell; a read never resolves after its client is replaced.
- A stream from an older core generation arrives after a retry or restart: it is dropped (006's stream generation),
  and the subscription's stream is reopened against the current core (FR-024).
- The core's supervisor panics (`DegradedReason::SupervisorPanicked`, mission 006): the state is
  `degraded: service-missing`, and the Retry menu item restarts the host's core for that project rather than calling
  `retry()` on the dead one.
- The connection state hint repeats the same value: only changes are forwarded to the client's `onChange` listeners.
- A Channel message arrives for a subscription the webview has already unsubscribed: it is ignored, and the native
  side closes the upstream stream.
- The core's change stream ends without a refusal (any `UnavailableReason`: a non-stream answer, connection refused,
  dropped, idle, malformed frame, malformed data, frame too large, body too large, timeout): the subscription stays
  open and the stream is reopened (FR-024); a scoped stream resumes after the last cursor delivered.
- A change's data does not decode into the port's `Change` for its kind: handled as malformed data (FR-024).
- The core reports an undeclared event kind (`Diagnostic(UnknownEvent)`): nothing is delivered and the subscription
  continues.
- A reopened stream is refused (for example a stale cursor): exactly one `refused`, then the subscription ends.
- A scoped stream drops after delivering `log-truncated`: its stored cursor was dropped, so it is reopened without a
  cursor (port "Subscription lifecycle").
- The window is closed while a folder dialog, the link confirmation or About is open: exit clean-up still runs.
- The app is quit during the core's start-up (discovery, launch or contract check still running): `stop()` still ends
  any process already started.
- A read's body is large (artifact content): a body up to `studio-core`'s body cap (16 MiB) reaches the webview with
  the same decoded value, and the test uses a body close to the cap; a body over the cap, a `200` whose body is not
  valid JSON, or any other transport failure becomes `{ ok: false, unavailable: 'transport' }`, never a rejection.
- The OS clipboard is unavailable (headless Linux session): copy reports `manual`.
- A recent project's folder was moved or deleted: it is still listed, as an unavailable entry that cannot be opened
  from the list (US3 scenario 5). If the folder disappears after the listing (or an open names it by key or location),
  opening it starts no core, the host shows a native message that the folder is missing, the picker stays shown, and
  the app does not crash.
- A folder in a `listFolders` location cannot be read: it is left out of the listing; a location that cannot be read
  at all makes the listing fail (US3 scenario 6).
- The recent-projects store is corrupt or unreadable: listing recent projects fails so the shell shows its listing
  error (`ProjectsListing { ok: false }`), the app does not crash, and opening a folder still works.

## Requirements *(mandatory)*

### Functional Requirements

**Host and client adapter**

- **FR-001**: `apps/desktop` MUST be a Tauri 2 application whose native crate is `studio-desktop`
  (`apps/desktop/src-tauri`) and whose web entry registers the `mission-ui` elements and then mounts the shell with
  `mode: 'desktop'`. It MUST use `studio-core` for discovery, supervision, the contract digest check, reads and the
  change stream, and MUST honour `STUDIO_MISSION_STATUS_SERVICE` through `studio-core`'s discovery unchanged.
- **FR-002**: The desktop adapter MUST implement the whole `MissionStatusClient` port (nine reads, `subscribe`,
  `connection`) in `apps/desktop`, with no I/O in `packages/*` (constitution I, II). Reads MUST go through native
  commands; each open subscription MUST be served through its own Tauri Channel. The plain Tauri event system MUST
  NOT carry stream data, and a check that can fail (the plan names it) MUST fail if stream data is sent through it.
- **FR-003**: Each read MUST resolve to exactly the port's `Result` shapes: a `200` body as `{ ok: true, value }`; a
  declared problem status as `{ ok: false, refusal: { status, body } }`; service missing or contract mismatch as
  `{ ok: false, unavailable: 'service-missing' | 'contract-mismatch' }`; any other failure (default problem, undeclared
  status, timeout, IPC error, a `200` or declared problem body that is not valid JSON, a body over `studio-core`'s
  body cap) as `{ ok: false, unavailable: 'transport' }`. A read MUST NOT reject except with an `AbortError` when the
  caller aborted it.
- **FR-004**: Channel messages MUST carry the port's raw `Change` values (`status-transition`, `mission-lifecycle`,
  `log-truncated`, `refused`, `resync`) with the port's cursor rules, and connection-state changes. They MUST NOT carry
  view-models or derived screen state; the shell owns the refresh policy.
- **FR-005**: The adapter's `connection.state` MUST start as `connecting` and MUST follow `studio-core`'s
  `connection_state_hint`, forwarding a state only when it differs from the last one forwarded.
- **FR-024**: Each subscription MUST follow the port's "Subscription lifecycle"
  (`kitty-specs/phase0-bootstrap-01M4V5KK/contracts/client-port.md`): it stays open across state changes until it is
  unsubscribed or ended by `refused`; a mission-scoped subscription resumes after the last cursor it delivered and
  drops that cursor after delivering `log-truncated`; an unscoped one reopens live; one `resync` is delivered after
  each reconnect and before any further change, never on first contact; `connection.onChange` listeners hear a state
  change before the subscription hears its `resync`. Each outcome of `studio-core`'s change stream MUST map as
  follows, with a test per outcome that fails if the subscription closes, a change after the resume point is lost or
  repeated, or the `resync` is missing:
  - a change: the `Change` of the matching kind; a change whose data does not decode into the port's `Change` for its
    kind is handled as `MalformedData`;
  - a diagnostic (`UnknownEvent`): nothing is delivered and the subscription continues;
  - a declared refusal: exactly one `refused` change with its status and body; the subscription ends and its stream
    is not reopened;
  - an end without a refusal (every `UnavailableReason`: `Status`, `ConnectRefused`, `Dropped`, `Idle`,
    `MalformedFrame`, `MalformedData`, `FrameTooLarge`, `BodyTooLarge`, `Timeout`, and any reason added later), or a
    stream dropped because its core generation is gone: nothing is delivered for it, the subscription stays open, and
    the adapter reopens the stream against the current core once the core is ready, with a bounded backoff the plan
    states. The reopen counts as a reconnect for that subscription (one `resync` first).

  The connection state follows only `connection_state_hint` (FR-005): one stream ending does not change it.
- **FR-006**: The command and Channel payloads MUST be pinned on both sides: a Rust test serializes each payload kind
  from shared fixtures and a TypeScript test decodes the same fixtures into the port's types; a field added, renamed
  or removed on one side only MUST fail a test (constitution III). The shared fixtures live in one directory,
  `apps/desktop/ipc-fixtures/`, which both runtimes' tests read with no copy. The payload contract is documented in
  the feature's `contracts/`.
- **FR-007**: The webview MUST make no network request. The app's content security policy MUST restrict
  `connect-src` to the IPC origins Tauri needs and nothing else, and a test MUST assert the policy and fail on any
  added network origin. Tauri capabilities MUST grant the webview only the commands and plugins this spec uses, to
  the main window and the app's own origin only (no remote URL); a test MUST assert the exact permission set and fail
  on any added permission, any other window or origin, or any permission that lets the webview emit events.
- **FR-008**: The adapter MUST be tested end-to-end against `studio-stub` on Linux CI with the real webview: the
  built app with its real frontend runs, the shell is mounted in desktop mode, and an automation driver (the plan
  names it) drives the shell through every read and a stream with each `Change` kind, through commands and Channels.
  Tests of the native side alone may be added but do not count for SC-001, SC-002 or US1 scenario 6. During that run
  webview network activity MUST be observed by two checks that can fail: the webview's own record of the requests it
  made (its resource-timing entries, read out at the end of the run) lists none outside the app's asset and IPC
  origins, and a loopback listener the test starts receives no connection when the test issues a request to it from
  the webview. *Deferred (F1): the end-to-end run is written in this mission and runs from the `desktop-e2e`
  re-activation pull request after #9–#14.*

**Shell wiring and project lifetime**

- **FR-009**: The host MUST hold one client and one `studio-core` instance per open project. Opening another project
  MUST unsubscribe every subscription, stop the previous core (awaiting `stop()`), create a new client and remount the
  shell or call `setClient` with it; returning to the picker MUST call `setClient(null)` and leave no core running.
- **FR-010**: The host MUST record routes the shell reports. A `routeChanged` that fires synchronously inside mount,
  `setRoute` or `setClient`, or that the shell marks as a replace (mission 009's `replace` flag, when present), MUST
  replace the current history entry; any other MUST push one.
- **FR-011**: The host MUST provide reason-specific degraded copy through `setCopy` after mount and before any
  degraded state reaches the shell, so the shell's generic text never shows first: separate texts for
  `MissingReason::NotFound`, `CannotExecute` (with the current OS's quarantine explanation) and `Crashing`, for the
  contract mismatch, for `SupervisorPanicked`, and for macOS x64 where the pinned service release has no native
  binary. Where retrying can help, the text names the Retry menu item (FR-012). Each text MUST be valid whether or not
  data is already loaded (the override replaces the banner text in both cases), and a long candidate path wraps in
  the shell's banner (shell-owned, no shell change). The OS- and architecture-specific texts MUST be chosen by one
  function of the OS and architecture, tested on Linux for Linux, macOS (`aarch64`, `x86_64`) and Windows. The copy
  MUST NOT echo environment variables other than the candidate path `studio-core` already reports as safe, and MUST
  contain no absolute user paths of the developer's machine in fixtures or tests (constitution VII).
- **FR-012**: The user MUST be able to retry from a degraded state without restarting the app, through a Retry item
  in the app's native menu only (operator answer Q1). The item acts on the open project: it calls `Core::retry()` on
  that project's core, or after `SupervisorPanicked` stops that core and starts a new one for the same project. It is
  enabled only while a project is open and its state is degraded, and it is labelled and reachable by keyboard
  through the native menu. There is no shell banner action and no `ShellHost` change.
- **FR-013**: The host MUST implement the desktop `ShellHost` members: `openProject`, `listRecentProjects`,
  `listFolders`, `copyText`, `openExternalLink` with the obligations stated on `ShellHost` (re-validate the scheme,
  never navigate the app window, show the destination first), and `onWindowRefocus`. "Open folder" is also offered as
  an Open Folder… item of the native menu that raises the native folder picker and opens the chosen folder as a
  project (plan-gate decision D1). Recent projects MUST be stored by the native side only, never in browser storage;
  each entry keeps the project data last read while it was open, so the picker can list and open it without
  starting a core (plan-gate decision D2; an entry never read successfully is listed without that data, a recorded
  limit, US3-5). The
  open-link confirmation MUST be a native OS dialog raised by the native side (not webview UI and not a shell route):
  its text contains the full destination, it has two labelled buttons (Open, Cancel), and Cancel, Escape or closing
  it declines, after which nothing is opened and no window navigates. Its keyboard operation, focus indicator and
  accessible names are the OS dialog's own (constitution IV). The native side MUST reach the dialog and the system
  opener through a seam that tests replace with a scripted answer, so that Linux tests assert the text shown, the
  labelled buttons, the decline path and the confirm path (the href opened exactly once); the keyboard run on the OS
  dialog is recorded as not run in CI (constitution VIII).

**About and clean-up**

- **FR-014**: The app MUST offer About from its native menu as an OS About dialog (not a webview window and not a
  shell route) showing the app name, the version (equal to the `studio-desktop` package version), the licence name
  (Apache-2.0) and a line pointing to the Notices item, through which `NOTICE` is read (plan-gate decision D6). The
  native menu MUST also offer Licence, Notices and Third-party notices items that open `LICENSE`, `NOTICE` and the
  third-party notices bundled with the build (#3 produces them) read-only in the system default viewer; until the
  notices exist, About says they are in the source distribution and the Third-party notices item is absent or
  disabled. The native menu MUST also offer Zoom In, Zoom Out and Actual Size, with accelerators, which change the
  webview's zoom factor from the native side with no webview permission (plan-gate decision D5). Every menu item is
  labelled, has a mnemonic and is reachable by keyboard through the native menu; the dialog's keyboard operation,
  focus indicator and accessible names are the OS's own (constitution IV). Because both About and the link
  confirmation are OS dialogs, no Studio UI element, story or visual baseline is added (constitution IV, V) and no
  `visual` area is needed (triage 016). Tests on Linux MUST cover the About text (version, licence name, the Notices
  pointer, the fallback line), the menu definition (items present, labelled, with submenu, mnemonic and accelerator),
  that each licence item resolves to a file present in the built bundle and that each zoom item changes the zoom
  factor; the keyboard runs on the OS dialog and on the native menu are recorded as not run in CI. *Deferred (F1):
  the built-bundle part; until then asserted against the resource list and the repository files.*
- **FR-015**: On every exit path the host MUST await `stop()` of every running core before the process exits. The exit
  paths, each with its own Linux CI test, are: the menu Quit item, the last window's close, `SIGTERM` (also how a
  Linux session end reaches the app) and `SIGINT`. The macOS quit through the app's exit hook (the app menu's Quit,
  the Dock, logout) and Windows session end are proven as FR-016 states. `SIGKILL` is excluded: the host cannot run
  code on it.
- **FR-016**: On Windows, `studio-core` MUST place the service in a Job Object so that stopping it ends its whole
  process tree, and discovery MUST resolve a name without an extension through `PATHEXT`. On other OSes their
  behaviour MUST be unchanged. These, and the macOS exit hook of FR-015, are proven by cross-target compilation
  (FR-017 for `studio-core`; for the desktop crate a cross-target check for `x86_64-pc-windows-msvc` and
  `aarch64-apple-darwin` in its gate on every change, plan-gate decision D4, plus the installer builds, deferred by O1)
  plus unit
  tests that run on Linux for the logic separable from the OS calls (`PATHEXT` resolution over an injected `PATHEXT`
  and file set, the host's exit sequence). Their native runtime on macOS and Windows, including the Job Object
  behaviour, is not run in CI and is recorded as "not run in CI" in the README and the review evidence (operator
  answer Q4, constitution VIII).

**Workspace, gates and installers**

- **FR-017**: `studio-core` MUST check warning-free for `x86_64-pc-windows-msvc` and `aarch64-apple-darwin` in CI, and
  its Linux-only test suites MUST be gated so that `--all-targets` builds for those targets.
- **FR-018**: The workspace-membership check MUST move out of `studio-core`'s tests into a workspace-check crate or a
  script, run in a named gate, and be added to that gate's plant (triage 007). A check that no longer runs MUST NOT
  count as a pass.
- **FR-019**: The root `Cargo.toml` MUST declare `default-members` that agree with FR-020, and `cargo build --release`
  MUST build no test or fake-service binary (agreeing with mission 006's fake-service packaging).
- **FR-020**: The plan MUST choose and justify one way for Tauri to coexist with `Gate: rust`: a `build.rs`
  placeholder `dist` in `Gate: rust`, or `default-members` without the desktop plus a separate desktop gate. Either
  way `Gate: rust` stays pnpm-free and within its budget, the desktop crate is compiled, linted and tested in exactly
  one gate, every new gate has a plant, and the cache policy for each Rust job is stated in `docs/ci.md`.
- **FR-021**: A CI workflow MUST build unsigned installers for Linux (an AppImage only, in this mission), macOS (Apple
  silicon only, `aarch64-apple-darwin`; operator answer Q2) and Windows, and upload them as workflow artifacts.
  Signing steps MUST be wired and skipped when their secrets are absent; this mission adds no secret. The workflow
  MUST run on pushes to `main`, on `workflow_dispatch`, and on pull requests that touch `apps/desktop/**` or the
  installer workflow file, and on no other trigger; its runner-minute cost per run MUST be stated in `docs/ci.md`
  (operator answer Q3). *Deferred (O1): the workflow, its check and its cost text land in the `desktop-bundle`
  re-activation pull request; this mission lands the dormant gate, its plants, the release-binary check and the
  workflow's contract.*
- **FR-022**: The README MUST state which packages run in `Gate: unit-tests`, that any `apps/*` package with a `test`
  script joins it, how to run the desktop app against `studio-stub`, and the platform limits of this mission: native
  runtime on macOS and Windows (Job Object, `PATHEXT`, the macOS exit hook) is "not run in CI", the keyboard runs on
  the OS dialogs and the keyboard operation of the native menu are not run in CI, the binaries are unsigned, and the
  macOS installer is Apple silicon only.
- **FR-023**: `packages/mission-ui` and `packages/mission-shell` MUST be unchanged by this mission (#18; operator
  answer Q1).

### Key Entities

- **Desktop client**: the Tauri adapter of `MissionStatusClient` for one project; owns its subscriptions and its
  connection state; replaced on project switch.
- **Command payload**: the request and the `Result`-shaped response of one read across IPC.
- **Channel message**: one item on a subscription's Channel: a raw `Change` or a connection-state change.
- **Project session**: one open project on the native side: its `studio-core` instance, its service process and its
  open streams.
- **Degraded copy**: the reason-specific banner texts the host passes to `setCopy`.
- **Native menu**: the app menu holding Open Folder…, Retry, About, Licence, Notices, Third-party notices, Zoom In,
  Zoom Out, Actual Size and Quit, each with a submenu per OS, a mnemonic and, where the plan gives one, an
  accelerator.
- **Installer artifact**: an unsigned installer per OS produced by CI (deferred by O1 to the `desktop-bundle`
  re-activation pull request).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Against `studio-stub`, all nine reads and all five `Change` kinds reach the mounted shell in the real
  webview of the desktop app, shown by one end-to-end test run on Linux CI with zero failures. *Deferred (F1).*
- **SC-002**: During that end-to-end run, the webview's own request record lists zero requests outside the app's
  asset and IPC origins and the test's loopback listener receives zero connections from the webview; the CSP test
  fails when any network origin is added to `connect-src`. *Deferred (F1): the webview half (request record and
  listener); the CSP test runs in this mission.*
- **SC-003**: Each of the six degraded texts (not found, cannot execute, crashing, contract mismatch, supervisor
  panicked, macOS x64 not found) is selected for its cause, in tests that run on Linux with the OS and architecture
  injected where the text depends on them; the five causes the Linux app can reach (not found, cannot execute,
  crashing, contract mismatch, supervisor panicked) each show their own banner text in the running app with the app
  still responsive, in five tests, none of which crashes the app. *Deferred (F1): the running-app part; the
  selection tests run in this mission.*
- **SC-004**: After exiting through each Linux exit path of FR-015 (menu Quit, last window closed, `SIGTERM`,
  `SIGINT`), zero service processes (and zero processes they started) remain, in a test per exit path.
- **SC-005**: One CI run produces three unsigned installers (a Linux AppImage, a macOS installer for
  `aarch64-apple-darwin`, a Windows installer), each downloadable as a workflow artifact. *Deferred (O1): to the
  `desktop-bundle` re-activation pull request.*
- **SC-006**: `Gate: rust` stays pnpm-free and within its documented budget, and the cross-target checks pass for both
  named targets with zero warnings.
- **SC-007**: Adding or removing a workspace member changes zero files under `crates/studio-core`, and
  `cargo build --release` produces zero test or fake-service binaries.
- **SC-008**: Switching projects ten times in a row leaves exactly one running service process (the current
  project's) and shows only the current project's data. *Deferred (F1): the data part; the process part runs in
  this mission.*
- **SC-009**: The About text shows a version equal to the `studio-desktop` package version, the licence name and
  the line pointing to the Notices item, and the fallback line when the third-party notices are absent, in tests on
  Linux; the native menu test fails if Open Folder…, About, Retry, a licence item or a zoom item is missing,
  unlabelled, or has the wrong submenu, mnemonic or accelerator; a test fails if a zoom item does not change the zoom
  factor; the keyboard runs on the OS About dialog and the native menu are recorded as not run in CI.
- **SC-010**: Each `studio-core` stream outcome of FR-024 has a test that fails if the subscription closes, a change
  after the resume point is lost or repeated, or the `resync` is missing; a malformed read body yields `transport`,
  never a rejection.
- **SC-011**: Through the confirmation seam, declining an open-link confirmation opens nothing and confirming opens
  the exact href once, in tests on Linux; an href of any other scheme shows no confirmation.

## Assumptions

- Mission 005 (PR #95) is on `main` before this mission's first code commit, so the crate and variable names above
  exist. If it is not, the plan uses the names on `main` at that time.
- Mission 006 (PR #91) lands before implementation: `SupervisorPanicked`, the stream generation and the retry drain
  are used as it specifies them. Mission 009 (PR #68) is on `main` (explicit `ShellOptions`, `MountedShell`, and
  `ShellHost.routeChanged(route, change?: { replace })` in `packages/mission-shell/src/core/host.ts`): the host
  follows the `replace` flag, and FR-010's synchronous-call rule is kept only as the fallback for a call that carries
  no `change`.
- Mission 014 (`specs/014-story-test-ts-suites`: story-runner suites selected by changed paths, with its red-on-base
  rules for a missing new Rust item or a missing new relative module) is on `main` and in this branch before phase 1.
  Op 034 (#225), the follow-up op to 014 that adds the `apps/*` vitest suites (desktop TypeScript, dashboard web) and
  a desktop cargo leg (default-members scope plus an opt-in `studio-desktop` and `e2e-faults` leg), is on `main` and
  in this branch before phase 3: without it the red and green evidence of phases 3 to 5 cannot be recorded
  (constitution VIII), so the run stops at phase 3 until it lands (decision of 2026-12-22, relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck; confirmed at the drift-main gate, operator decision G1: phases 1 and 2 run while
  op 034 is not yet on `main`).
- Getting the real read service onto the user's machine (fetch, verify, bundle, `java -jar` on macOS after rc.5,
  install convention, a path setting) is #22 and #79, not this mission. Discovery stays as `studio-core` has it
  (override variable, then `PATH`); the pin stays `service-v0.1.0-rc.5`
  (`docs/research/025-phase-4-upstream-status.md` §7).
- CI has Linux runners for runtime tests and adds no macOS or Windows test job. macOS and Windows behaviour (exit
  clean-up, Job Objects, `PATHEXT`, quarantine copy) is proven by cross-target compilation and by unit tests that run
  on Linux where the logic allows; native runtime on those OSes is recorded as "not run in CI" in the README and the
  review evidence (operator answer Q4).
- If `studio-stub` cannot yet serve a malformed frame, undecodable event data, an undeclared event kind or a read
  body that is not valid JSON, the plan adds them as test-only stub scenarios; no such scenario ships in a release
  build (FR-019).
- Ocelle tokens, fonts, `font-src` and engine minimums are #15. This mission sets only `connect-src` and what Tauri
  needs to load its own assets.
- The third-party notices are produced by #3 (triage 010, PR #74); this mission displays them if present.
- Settings, trusted tool paths and first-launch flows (#70, #79, #85) build on this host later.
- Out of scope (drift-main gate, operator decision G4): the `ShellHost` settings members of mission 030
  (`specs/030-tool-vocabulary`) and `studio_core::settings` are not implemented by this host; they land with #79 and
  #80. Vocabulary difference, pending #217: this mission's degraded cause `supervisor-panicked` (FR-011,
  contracts/ipc.md) is its own cause, while 030 maps a supervisor panic to `crashing`.
- Landing order with mission 017 (#21, dashboard host): this mission is not a prerequisite of 017 (drift-main gate,
  operator decision G3), and neither mission assumes that the other lands first. With no `ShellHost` change (FR-012),
  017 gets no new shell member from this mission.
- The implementer profile is not named here; phases keep Rust (`apps/desktop/src-tauri`, `crates/*`) and TypeScript
  work apart where practical so path routing (#52) can choose.
