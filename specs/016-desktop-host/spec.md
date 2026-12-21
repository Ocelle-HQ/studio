# Feature Specification: Desktop host, a Tauri 2 app over studio-core

**Feature Branch**: `claude/w2-design-hosts-016`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "Build the Tauri 2 desktop host in apps/desktop over studio-core (#20, triage 016): a
Tauri adapter of MissionStatusClient over commands plus Channels carrying raw Change values and connection state,
shell mount in desktop mode with one client per project, desktop-only intents, reason-specific degraded copy, native
About with licence and notices, exit-hook clean-up, the Gate: rust decision for Tauri with the #27 workspace items
folded in by triage 007, cross-target checks and unsigned installer CI for Linux, macOS and Windows, all against
studio-stub; no real-service wiring (#22)."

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

**Independent Test**: Start the app with `STUDIO_MISSION_STATUS_SERVICE` set to the built `studio-stub`, open a
fixture project, navigate every shell destination, then make the stub emit stream events: each screen shows the
stub's data, and the change appears without a user action.

**Acceptance Scenarios**:

1. **Given** the app is started with the service override pointing at `studio-stub` and a fixture project, **When**
   the project is opened, **Then** the shell mounts in desktop mode and the missions list shows the stub's missions.
2. **Given** an open project, **When** the user visits each of the shell's destinations, **Then** every read of the
   `MissionStatusClient` port (the nine read operations) is served through the app's native side and each screen
   reaches its `ready`, `empty` or refusal view exactly as it does with the fixture adapter for the same data.
3. **Given** a mission-scoped or unscoped subscription is open, **When** the stub emits status-transition,
   mission-lifecycle and log-truncated events, **Then** the shell receives each as a raw `Change` of the matching kind
   with the cursor the port defines, in order, and no view-model is built on the native side.
4. **Given** a subscription is open, **When** the stream is refused (400, 409 or 404 as the contract declares),
   **Then** the shell receives exactly one `refused` change with the refusal's status and body and nothing after it.
5. **Given** a subscription is open, **When** the service connection drops and is re-established, **Then** each open
   subscription receives exactly one `resync` change before any further event, and the connection state passes
   through `reconnecting` back to `connected`.
6. **Given** the app is running, **When** the webview's network activity is observed for a full session (open,
   navigate, stream, switch project), **Then** the webview makes no network request, and its content security policy
   restricts `connect-src` so that any network request from the webview would be refused.

---

### User Story 2 - Start without a usable service and understand why (Priority: P1)

A developer starts the app on a machine where the read service is missing, cannot be executed (for example it is
unsigned and quarantined by Gatekeeper or SmartScreen), keeps crashing, or serves a different contract than the one
Studio pins. The app does not crash; it shows the shell's degraded banner with text that names the actual cause and
what to do about it.

**Why this priority**: #20 and #18 make degraded start an acceptance item. The pinned service release ships unsigned
binaries and none for macOS x64 (research 025 §7), so this is the first thing many users will see.

**Independent Test**: Start the app with no service binary on `PATH` and no override, then with an override pointing
at a non-executable file, a binary that exits at once, and a stub serving a mismatching contract: each start shows the
banner with its reason-specific text and the app stays responsive.

**Acceptance Scenarios**:

1. **Given** no service binary is found, **When** the app starts and a project is opened, **Then** the connection
   state becomes `degraded: service-missing`, the banner shows the not-found text (what the service is and how to
   point the app at it), and the app does not crash or exit.
2. **Given** the service binary exists but cannot be executed, **When** the app starts, **Then** the banner shows the
   cannot-execute text, which explains OS quarantine of an unsigned binary for the current OS (Gatekeeper on macOS,
   SmartScreen on Windows, missing execute permission on Linux) and how to allow it.
3. **Given** the service is killed at every launch, **When** the core gives up (three launches per start, five failed
   starts), **Then** the state is `degraded: service-missing` with the crashing text.
4. **Given** the app runs on macOS on an x64 machine and no override is set, **When** the service is not found,
   **Then** the not-found text states that the pinned service release has no native macOS x64 binary.
5. **Given** the service serves a contract whose digest differs from the pin, **When** the app starts, **Then** the
   state becomes `degraded: contract-mismatch` with the contract-mismatch text, and no read is served from the
   mismatching service.
6. **Given** a degraded state, **When** the user asks to retry, **Then** the core retries discovery and launch and the
   connection state leaves the degraded state if the cause is gone. How the user asks is FR-012.

---

### User Story 3 - Switch between projects (Priority: P2)

A developer moves between Spec Kitty projects: from the project picker, from the recent-projects list, or by choosing
a folder. Each project gets its own client and its own service process; nothing from the previous project leaks into
the next.

**Why this priority**: The port has no project identity, so a project switch is the one place where client lifetime
is decided. Getting it wrong shows one project's data under another's name.

**Independent Test**: Open fixture project A, subscribe, switch to fixture project B and back to the picker: the
first client's subscriptions are closed, its service process is stopped, the shell is remounted for B and shows only
B's data, and returning to the picker mounts no client.

**Acceptance Scenarios**:

1. **Given** project A is open with open subscriptions, **When** the user opens project B, **Then** A's
   subscriptions are unsubscribed, A's core is stopped (its service process has exited), a new client is created for
   B, and the shell is remounted (or given B's client) with the missions route.
2. **Given** a project is open, **When** the user returns to the project picker, **Then** the shell has no client and
   shows the picker, and no service process for the previous project is running.
3. **Given** the shell reports a route change synchronously during mount, `setRoute` or `setClient`, **When** the host
   records it, **Then** it replaces the current history entry instead of adding one, so Back never returns to a
   route the user did not visit.
4. **Given** the user chooses "open folder", **When** they pick a directory in the native folder dialog, **Then** the
   app opens it as a project; cancelling the dialog changes nothing.
5. **Given** a project was opened before, **When** the picker lists recent projects, **Then** it is listed, and
   opening it from the list opens that project.

---

### User Story 4 - Copy commands and open links safely (Priority: P2)

From the mission screens a developer copies a suggested command to the clipboard and opens an external link (an
issue, a pull request). The app does both natively and never navigates its own window away from the app.

**Why this priority**: These are the desktop-only intents #20 names; without them screen intents do nothing.

**Independent Test**: Trigger the copy-command and open-link intents from a screen: the clipboard holds the exact
text, the link opens in the system browser after the destination is shown, and a non-http(s)/mailto link is refused.

**Acceptance Scenarios**:

1. **Given** a screen emits a copy-command intent, **When** the host handles it, **Then** the exact text is on the
   system clipboard and the shell is told `copied`; if the clipboard cannot be written the shell is told `manual`.
2. **Given** a screen emits an open-link intent with an http, https or mailto href, **When** the host handles it,
   **Then** it re-checks the scheme case-insensitively, shows the destination to the user and opens it in the system
   default handler only after the user confirms; the app's own window is never navigated.
3. **Given** an open-link intent whose href has any other scheme, **When** the host handles it, **Then** nothing is
   opened.

---

### User Story 5 - See the version, licence and notices (Priority: P3)

A user opens About from the app menu and reads the app version, the Apache-2.0 licence and the third-party notices.

**Why this priority**: Required for distribution (#20, #3), but not for using the app.

**Independent Test**: Open About from the menu by keyboard: the dialog shows the version equal to the package
version, the licence text and the notices, and closes with Escape.

**Acceptance Scenarios**:

1. **Given** the app is running, **When** the user chooses About from the native menu, **Then** a native dialog (not a
   shell route) shows the app version, the Apache-2.0 licence (`LICENSE`), `NOTICE` and the third-party notices
   bundled with the build.
2. **Given** the About dialog is open, **When** the user uses only the keyboard, **Then** every control in it is
   reachable, has an accessible name and a visible focus indicator, and Escape closes it.
3. **Given** the third-party notices file is not produced yet (#3 not landed), **When** About is opened, **Then** it
   shows `LICENSE` and `NOTICE` and states that the third-party notices are in the source distribution, without an
   error.

---

### User Story 6 - Quit cleanly on every OS (Priority: P2)

A user quits the app, closes its last window or the OS ends the session. No read-service process is left running,
on Linux, macOS or Windows.

**Why this priority**: An orphaned service keeps a port and a project lock; #20's core notes name the gaps on macOS
(no parent-death signal, Tauri exits with `std::process::exit`) and Windows (`stop()` kills only the leader).

**Independent Test**: On Linux in CI, start the app against a stub that spawns a child process, quit through each exit
path and assert no stub or child process remains. On macOS and Windows, the clean-up code compiles in the
cross-target check and is covered by the tests the plan names for those targets.

**Acceptance Scenarios**:

1. **Given** a project is open and its service is running, **When** the user quits through the menu, the window
   close button or the OS quit request, **Then** the host awaits the core's `stop()` before the process exits, and
   the service process (and every process it started) has exited.
2. **Given** the service on Windows starts child processes, **When** the core stops it, **Then** the whole process
   tree ends, not only the leader.
3. **Given** the service override or the `PATH` search on Windows names a binary without its extension, **When**
   discovery runs, **Then** it finds the binary through the `PATHEXT` extensions in their order.

---

### User Story 7 - Maintainers get installers and a workspace that builds on purpose (Priority: P2)

A maintainer pushes a change and CI checks that the desktop host builds, that `studio-core` compiles for Windows and
Apple targets, and produces unsigned installers for Linux (AppImage first), macOS and Windows. Adding a crate to the
workspace no longer edits `studio-core`'s tests; `cargo build --release` builds only what ships; the README says
which packages run in the unit-test gate.

**Why this priority**: #20's acceptance needs installers; #27 (folded in by triage 007) needs the workspace items,
and both depend on the same gate decision.

**Independent Test**: Run the CI workflow on the branch: the rust gate and the desktop build pass within their
budgets, the cross-target checks pass, and the installer job uploads one unsigned installer per OS. Locally, run the
release build and list its outputs, and add a dummy workspace member to see which check fails.

**Acceptance Scenarios**:

1. **Given** the workflow runs on a change, **When** `Gate: rust` runs, **Then** it stays pnpm-free, passes
   `cargo fmt --check`, clippy with warnings as errors and the tests for every crate it builds, and finishes within
   its budget in `docs/ci.md`.
2. **Given** the desktop host needs a built frontend and webkit2gtk to compile, **When** CI runs, **Then** the desktop
   crate is compiled, linted and tested in exactly one gate, chosen by FR-020, and that gate is proven by its plant.
3. **Given** CI runs, **When** the cross-target check runs, **Then** `studio-core` checks warning-free for
   `x86_64-pc-windows-msvc` and `aarch64-apple-darwin`, and its Linux-only test suites are gated so that
   `--all-targets` builds on those targets.
4. **Given** the installer workflow runs, **When** it finishes, **Then** it has produced an unsigned Linux AppImage, a
   macOS installer and a Windows installer as workflow artifacts, the signing steps are present and skipped when the
   signing secrets are absent, and no secret is added by this mission.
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
- A stream from an older core generation arrives after a retry or restart: it is dropped (006's stream generation).
- The core's supervisor panics (`DegradedReason::SupervisorPanicked`, mission 006): the state is
  `degraded: service-missing`, and retry restarts the host's core for that project rather than calling `retry()` on
  the dead one.
- The connection state hint repeats the same value: only changes are forwarded to the client's `onChange` listeners.
- A Channel message arrives for a subscription the webview has already unsubscribed: it is ignored, and the native
  side closes the upstream stream.
- The window is closed while a folder dialog or About is open: exit clean-up still runs.
- The app is quit during the core's start-up (discovery, launch or contract check still running): `stop()` still ends
  any process already started.
- A read's payload is very large (artifact content): it reaches the webview intact; a transport failure becomes
  `{ ok: false, unavailable: 'transport' }`, never a rejection.
- The OS clipboard is unavailable (headless Linux session): copy reports `manual`.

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
  NOT carry stream data.
- **FR-003**: Each read MUST resolve to exactly the port's `Result` shapes: a `200` body as `{ ok: true, value }`; a
  declared problem status as `{ ok: false, refusal: { status, body } }`; service missing or contract mismatch as
  `{ ok: false, unavailable: 'service-missing' | 'contract-mismatch' }`; any other failure (default problem, undeclared
  status, timeout, IPC error) as `{ ok: false, unavailable: 'transport' }`. A read MUST NOT reject except with an
  `AbortError` when the caller aborted it.
- **FR-004**: Channel messages MUST carry the port's raw `Change` values (`status-transition`, `mission-lifecycle`,
  `log-truncated`, `refused`, `resync`) with the port's cursor rules, and connection-state changes. They MUST NOT carry
  view-models or derived screen state; the shell owns the refresh policy.
- **FR-005**: The adapter's `connection.state` MUST start as `connecting` and MUST follow `studio-core`'s
  `connection_state_hint`, forwarding a state only when it differs from the last one forwarded.
- **FR-006**: The command and Channel payloads MUST be pinned on both sides: a Rust test serializes each payload kind
  from shared fixtures and a TypeScript test decodes the same fixtures into the port's types; a field added, renamed
  or removed on one side only MUST fail a test (constitution III). The payload contract is documented in the
  feature's `contracts/`.
- **FR-007**: The webview MUST make no network request. The app's content security policy MUST restrict
  `connect-src` to the IPC origins Tauri needs and nothing else, and a test MUST assert the policy and fail on any
  added network origin. Tauri capabilities MUST grant the webview only the commands and plugins this spec uses.
- **FR-008**: The adapter MUST be tested against `studio-stub`: an end-to-end test drives the running app (or its
  native side with the real adapter) through every read and a stream with each `Change` kind, through Channels.

**Shell wiring and project lifetime**

- **FR-009**: The host MUST hold one client and one `studio-core` instance per open project. Opening another project
  MUST unsubscribe every subscription, stop the previous core (awaiting `stop()`), create a new client and remount the
  shell or call `setClient` with it; returning to the picker MUST call `setClient(null)` and leave no core running.
- **FR-010**: The host MUST record routes the shell reports. A `routeChanged` that fires synchronously inside mount,
  `setRoute` or `setClient`, or that the shell marks as a replace (mission 009's `replace` flag, when present), MUST
  replace the current history entry; any other MUST push one.
- **FR-011**: The host MUST provide reason-specific degraded copy through `setCopy` after mount: separate texts for
  `MissingReason::NotFound`, `CannotExecute` (with the current OS's quarantine explanation) and `Crashing`, for the
  contract mismatch, for `SupervisorPanicked`, and for macOS x64 where the pinned service release has no native
  binary. The copy MUST NOT echo environment variables other than the candidate path `studio-core` already reports
  as safe, and MUST contain no absolute user paths of the developer's machine in fixtures or tests (constitution VII).
- **FR-012**: The user MUST be able to retry from a degraded state without restarting the app, which calls
  `Core::retry()` (or restarts the project's core after `SupervisorPanicked`). The retry is offered as
  [NEEDS CLARIFICATION: a native menu item only (no shell change), or an additive optional `ShellHost.retryService`
  with a banner action in `packages/mission-shell` (a shell contract change, a new view state with its story and
  visual baseline, area `visual` added)?].
- **FR-013**: The host MUST implement the desktop `ShellHost` members: `openProject`, `listRecentProjects`,
  `listFolders` and a native folder picker for "open folder", `copyText`, `openExternalLink` with the obligations
  stated on `ShellHost` (re-validate the scheme, never navigate the app window, show the destination first), and
  `onWindowRefocus`. Recent projects MUST be stored by the native side only, never in browser storage.

**About and clean-up**

- **FR-014**: The app MUST offer About from its native menu as a native dialog showing the version (equal to the
  `studio-desktop` package version), `LICENSE`, `NOTICE` and the third-party notices the build bundles (#3 produces
  them; until then the dialog says where they are). It MUST be operable by keyboard with accessible names and a
  visible focus indicator (constitution IV).
- **FR-015**: On every exit path (menu quit, last window closed, OS quit or session end) the host MUST await
  `stop()` of every running core before the process exits.
- **FR-016**: On Windows, `studio-core` MUST place the service in a Job Object so that stopping it ends its whole
  process tree, and discovery MUST resolve a name without an extension through `PATHEXT`. On other OSes their
  behaviour MUST be unchanged.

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
- **FR-021**: A CI workflow MUST build unsigned installers for Linux (AppImage first), macOS and Windows and upload
  them as workflow artifacts. Signing steps MUST be wired and skipped when their secrets are absent; this mission adds
  no secret. When the workflow runs (every pull request, `main` only, or on demand) MUST be stated in `docs/ci.md`
  with its runner-minute cost. The macOS installer targets
  [NEEDS CLARIFICATION: Apple silicon only (`aarch64-apple-darwin`, matching the pinned service's only native macOS
  binary), or a universal build including x64 (an x64 app whose service has no native binary)?].
- **FR-022**: The README MUST state which packages run in `Gate: unit-tests`, that any `apps/*` package with a `test`
  script joins it, how to run the desktop app against `studio-stub`, and the platform limits of this mission (no
  macOS or Windows runtime test in CI, unsigned binaries).
- **FR-023**: `packages/mission-ui` MUST be unchanged by this mission (#18). `packages/mission-shell` MUST be
  unchanged except for what FR-012's answer requires.

### Key Entities

- **Desktop client**: the Tauri adapter of `MissionStatusClient` for one project; owns its subscriptions and its
  connection state; replaced on project switch.
- **Command payload**: the request and the `Result`-shaped response of one read across IPC.
- **Channel message**: one item on a subscription's Channel: a raw `Change` or a connection-state change.
- **Project session**: one open project on the native side: its `studio-core` instance, its service process and its
  open streams.
- **Degraded copy**: the reason-specific banner texts the host passes to `setCopy`.
- **Installer artifact**: an unsigned installer per OS produced by CI.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Against `studio-stub`, all nine reads and all five `Change` kinds reach the shell through the desktop
  app, shown by one end-to-end test run on Linux CI with zero failures.
- **SC-002**: During that end-to-end run the webview makes zero network requests, and the CSP test fails when any
  network origin is added to `connect-src`.
- **SC-003**: Each of the five degraded causes (not found, cannot execute, crashing, contract mismatch, supervisor
  panicked) leads to its own banner text with the app still responsive, in five tests, none of which crashes the app.
- **SC-004**: After quitting through each exit path on Linux, zero service processes (and zero processes they
  started) remain, in a test per exit path.
- **SC-005**: One CI run produces three unsigned installers (Linux AppImage, macOS, Windows), each downloadable as a
  workflow artifact.
- **SC-006**: `Gate: rust` stays pnpm-free and within its documented budget, and the cross-target checks pass for both
  named targets with zero warnings.
- **SC-007**: Adding or removing a workspace member changes zero files under `crates/studio-core`, and
  `cargo build --release` produces zero test or fake-service binaries.
- **SC-008**: Switching projects ten times in a row leaves exactly one running service process (the current
  project's) and shows only the current project's data.
- **SC-009**: About is reachable and closable by keyboard alone, and shows a version equal to the package version.

## Assumptions

- Mission 005 (PR #95) is on `main` before this mission's first code commit, so the crate and variable names above
  exist. If it is not, the plan uses the names on `main` at that time.
- Mission 006 (PR #91) lands before implementation: `SupervisorPanicked`, the stream generation and the retry drain
  are used as it specifies them. Mission 009 (PR #68) is used if on `main` (explicit `ShellOptions`, `MountedShell`,
  `routeChanged` with `replace`); otherwise FR-010 relies on the synchronous-call rule alone.
- Getting the real read service onto the user's machine (fetch, verify, bundle, `java -jar` on macOS after rc.5,
  install convention, a path setting) is #22 and #79, not this mission. Discovery stays as `studio-core` has it
  (override variable, then `PATH`); the pin stays `service-v0.1.0-rc.5` (research 025 §7).
- CI has Linux runners for runtime tests. macOS and Windows behaviour (exit clean-up, Job Objects, `PATHEXT`,
  quarantine copy) is proven by cross-target compilation and by unit tests that run on Linux where the logic allows;
  runtime on those OSes is not tested in CI, and the README says so.
- Ocelle tokens, fonts, `font-src` and engine minimums are #15. This mission sets only `connect-src` and what Tauri
  needs to load its own assets.
- The third-party notices are produced by #3 (triage 010, PR #74); this mission displays them if present.
- Settings, trusted tool paths and first-launch flows (#70, #79, #85) build on this host later.
- Landing order with mission 017 (#21, dashboard host): this mission lands first; its gate and `default-members`
  decision is the one 017 inherits.
- The implementer profile is not named here; phases keep Rust (`apps/desktop/src-tauri`, `crates/*`) and TypeScript
  work apart where practical so path routing (#52) can choose.
