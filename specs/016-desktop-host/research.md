# Research: Desktop host (016)

Each entry: **Decision**, **Rationale**, **Alternatives considered**. Names are mission 005's (`studio-core`,
`studio-stub`, `studio-desktop`, `STUDIO_MISSION_STATUS_SERVICE`); `studio-core`'s API is as mission 006
(`specs/006-studio-core-follow-ups/contracts/rust-api.md`, PR #91) specifies it. Operator decisions of the plan gate
(2026-12-22, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck) are cited as F1, F2 and D1–D6 (plan.md
"Decisions at the plan gate").

## R1. Dependencies on other missions

- **Decision**: 005 (rename) and 006 (`SupervisorPanicked`, stream generation, retry drain, fake service as an
  example) are on `main` before phase 1. 009 (`ShellOptions`, `MountedShell`, `routeChanged(route, { replace })`) is
  on `main` (`packages/mission-shell/src/core/host.ts`: `routeChanged?(route, change?: { readonly replace: boolean })`):
  the history rule (R11) follows the `replace` flag and keeps the synchronous-call rule only as the fallback for a
  call without `change`. 016 is not a prerequisite of 017 (operator decision G3, plan.md), so no landing order
  between them is assumed here.
- **Story runner** (decision of 2026-12-22, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck): mission 014
  (`specs/014-story-test-ts-suites`) is on `main` and in this branch before phase 1. It rewrites
  `tooling/speckit/bin/story-test.sh` with suites selected by the paths a phase changes (`node`, `contract`, `cargo`,
  `mission-shell`; contracts/story-suites.md of 014), makes a changed test file that no selected suite runs exit 2,
  and in `tdd-check`'s final-tests-on-base run counts as red a build failure on new Rust items (its FR-016) and a
  missing new relative module after a scaffold (its FR-018); red commits are not affected by either rule. The
  follow-up op to 014, op 034 (#225, a governance-security op of the 014 lane, after 014 lands), adds the `apps/*`
  vitest suites
  (desktop TypeScript, dashboard web, each with its package `typecheck`), an opt-in `studio-desktop` leg and an opt-in
  `e2e-faults` leg. Its cargo scope rule: the cargo suite tests every workspace member, whatever `default-members`
  says, except opt-in-only crates; `studio-desktop` leaves the default scope only once it depends on `tauri` or
  `apps/desktop/package.json` exists (both happen in 016 phase 3), and the phase HEAD's tree decides the scope for
  every run of a phase (each red commit, the final tests on base and on the scaffold, and HEAD). A desktop `.rs` file,
  `Cargo.toml` or `build.rs` that mentions `e2e-faults` is an `e2e-faults` input. Each phase from 3 on names the legs
  it opts in to (tasks.md, **Legs**). It is on `main` and in this branch before phase 3: phases 3 to 5 record their
  TypeScript and `studio-desktop` red and green evidence through it, and phase 4's `exit_paths` through the
  `e2e-faults` leg. Phases 1 and 2 need 014 only; phases 6 and 7 add Node tests (`*.test.mjs`, 014's `node`
  suite) and need op 034 only for the `apps/desktop` paths they also change. Neither is merged into this branch during
  a run: a missing one stops the run at its phase (tasks T001, T031). At the drift-main gate (operator decision G1,
  recorded at 2af74bf) op 034 is not yet on `main`: phases 1 and 2 run now, and T031 keeps phase 3 from starting
  until op 034 is on `main` and in this branch.
- **Rationale**: phase 1 edits `default-members` and the test tree that 005 renames and 006 restructures; the stream
  lifecycle (R9) relies on 006's generation; the Retry item relies on `SupervisorPanicked`; without 014 and op 034
  the story runner runs no `apps/desktop` test, so `red.sh` and `tdd-check.sh` could not judge phases
  3 to 5 (constitution VIII).
- **Alternatives**: planning against `kitty-*` names (rejected: double edits, triage 016).

## R2. The web bundle and `mission-ui`'s `@spec-kitty/*` imports (F1, decided)

- **Finding**: 19 files under `packages/mission-ui/src` (16 of them under `elements/`) import `@spec-kitty/elements`
  or `@spec-kitty/styles/*?inline`. #8 removed `@spec-kitty/*` from the lockfile; `gates/dormant.json` keeps
  `typecheck`, `storybook-build`, `unit-tests` and `visual` dormant for this reason until #9–#14 (open). A Vite build
  that imports `mission-ui`'s element registration fails to resolve those modules. `MissionShell.svelte` imports
  `@moes-media/mission-ui`, and `mount.ts` imports `MissionShell.svelte`, so any module that imports `mountShell` at
  run time pulls the elements in.
- **Decision (operator, F1 option A as worded)**: gate now everything that does not need the bundle; the bundle build
  and the end-to-end run are written now and registered as dormant gates with their plants (`desktop-e2e`,
  `desktop-bundle`, contracts/ci.md), re-activated when #9–#14 land; the affected success criteria are recorded as not
  run until then (plan.md). Concretely:
  - one `index.html` whose module script is `src/entry.ts`, resolved by Vite mode: mode `minimal`
    (`build:minimal`, the active `desktop` gate) aliases it to `src/minimal.ts`, which mounts nothing and imports no
    shell or `mission-ui` module; the default mode (`build`, dormant gates and installers) aliases it to `src/main.ts`,
    which registers the `mission-ui` elements and mounts the shell (FR-001);
  - `src/main.ts` is the only module with a run-time import of `@moes-media/mission-shell/shell`; every other module
    (`host/session.ts` among them) imports the shell's types only and takes the mount function as a parameter, so
    the adapter and host logic run in the Node vitest project now (R11);
  - the `typecheck` script (`tsc --noEmit` over `src`, `test`, `e2e`) excludes `src/main.ts`; `typecheck:full`
    includes it. The active `desktop` gate runs `typecheck` in phases 3 and 4 and `typecheck:full` from phase 5, when
    `src/main.ts` exists, so FR-001's web entry is typechecked by an active gate (analysis U3); the dormant
    `desktop-bundle` gate runs `typecheck:full` too. Typechecking needs no bundle: `tsc` follows the run-time import
    into `mission-shell` and `mission-ui` as it already does for the type-only imports, the script tolerates only an
    unresolved `@spec-kitty/*` module inside `packages/mission-ui`, and an ambient `*.svelte` module declaration in
    `apps/desktop/src/svelte-modules.d.ts` resolves the shell's `.svelte` imports for `tsc` (the `mission-shell` gate's
    `svelte-check` checks those files). Phase 5 confirms this with a probe; a diagnostic the script does not tolerate
    stops the phase and goes to the operator (tasks T089).
- **Rationale**: keeps the mission moving without an exception to principle V and without a fake acceptance.
- **Alternatives**: alias stand-in (F1-B, needs an exception, not chosen); a follow-up mission for phases 6–7 (F1-C,
  not chosen); dropping element registration (violates FR-001).

## R3. `Gate: rust` and Tauri (FR-020); the desktop gate's cost (F2, decided)

- **Decision**: **`default-members` without the desktop, plus a separate `desktop` gate** (FR-020's second option;
  R14 lists the members).
  - `Gate: rust` runs over the workspace excluding `studio-desktop` (`--exclude studio-desktop`), stays pnpm-free, no
    apt step, 5-minute timeout. It gains the cross-target checks (R15) and the workspace check (R14). Whether it
    takes a target cache is re-evaluated in phase 1 against the measured time (contracts/ci.md).
  - `Gate: desktop` (job id `desktop`) runs in the environment of the composite action
    `.github/actions/desktop-env` (toolchain, rust-cache, apt packages, crate fetch, frozen pnpm install), shared with
    its proof-leg entry and the installer workflow's Linux job so the three cannot drift. Its command
    (contracts/ci.md) is the only place `studio-desktop` is compiled, linted and tested (FR-020: exactly one gate),
    including its macOS and Windows cross-target checks (D4).
  - Cache: `Swatinem/rust-cache` pinned to a 40-hex SHA with one `shared-key` for the gate and its leg, default
    `cache-targets`, `cache-all-crates: false`, saved on `main` only. `docs/ci.md` "Rust caching" gains the rationale
    (this job exceeds the 2-minute revisit line), the measured compressed size and how many entries the 10 GB quota
    holds (phase 3).
- **F2 decision (operator, option A)**: `desktop` is a required gate on every pull request with that desktop-only
  cache; the budgets of the gate and its proof leg are set from measured numbers in phase 3 and recorded in
  `docs/ci.md`. The estimate (contracts/ci.md) puts the leg at 30–45 min, on `all`'s critical path, so the
  "Normal PR completion" row is restated from the measured leg.
- **Rationale**: `generate_context!` needs `frontendDist` and Linux needs webkit2gtk headers; doing that in
  `Gate: rust` would add apt (~1 min) and a cold Tauri compile (~4–6 min) to a 5-minute, pnpm-free gate. A host that
  is compiled only sometimes rots, and `docs/ci.md` has a "no path filters" rule for gates.
- **Alternatives**: `build.rs` placeholder `dist` inside `Gate: rust` (rejected: budget and apt); a desktop job that is
  not a gate (rejected: "every gate job proven by its plant", and the host would not be required); F2 option B, the
  end-to-end run moved into the installer workflow (rejected by the operator; its costs: that run would be
  non-required, skipped by the path filter on `crates/studio-core` and shell-package changes, and would need a debug
  `e2e-faults` build in a separate, non-blocking job beside the guarded release builds, because R10 keeps the feature
  out of release builds; under F1 the e2e is dormant until #9–#14 either way).

## R4. Version pins

- **Decision**: the newest stable release at least 14 days old on the plan date (2026-12-22, cutoff 2026-12-08):
  `tauri 2.13.0` (2026-11-28), `tauri-build 2.8.0` (2026-11-28), `tauri-plugin-dialog 2.9.0` (2026-11-30),
  `tauri-plugin-clipboard-manager 2.5.0` (2026-10-14), `tauri-plugin-opener 2.7.3` (2026-11-10), `windows-sys 0.101.0`
  (2026-11-30), `tauri-driver 2.2.0` (2026-11-28); npm `@tauri-apps/api 2.13.0`, `@tauri-apps/cli 2.13.0`
  (2026-11-28). Each declares a `rust-version` of 1.94 or lower, so the 1.98.1 toolchain builds them. `url` (the
  WHATWG parser of R12) is added as a direct workspace dependency at the version Tauri's tree resolves, if that version
  passes the same rule. Pins are `=x.y.z` in `[workspace.dependencies]`; npm pins are exact and pass
  `minimumReleaseAge`. The implementer re-checks the rule at phase 3's start and records any newer eligible version in
  the phase's commit.
- **Transitive packages** (Cargo has no release-age setting; `docs/ci.md` "Supply chain"): the enforcement is the
  active `supply-chain` gate on `main` (`node scripts/supply-chain/check.mjs --online`), which checks every crate in
  `Cargo.lock` against the 14-day rule on every run, with exceptions only in `.github/security-age-exceptions.json`.
  Phases 2 and 3 run it after updating the lockfile, and also list every `Cargo.lock` package that `windows-sys`
  (phase 2) or the Tauri tree (phase 3) adds or changes, with its crates.io publish date, as evidence; anything
  published less than 14 days before the phase's date is pinned back with `cargo update -p <crate> --precise
  <version>` to the newest version at least 14 days old. The lists are committed as phase evidence, redacted with
  `tooling/speckit/bin/redact-sandbox-paths.sh`. This mission adds no check of its own.
- **Rationale**: the workspace pin policy (Cargo.toml comment, docs/ci.md "Supply chain").
- **Alternatives**: `tauri 2.13.1` (2026-12-12, under 14 days).

## R5. IPC encoding and fixtures (FR-002–FR-006)

- **Decision**: one generic read command `studio_read { session, op, params }` returning a `ReadResultWire` that
  mirrors the port's `Result`; `studio_subscribe { session, scope, channel }` returns a subscription id and streams
  `ChannelMessage`s on that subscription's own `Channel`; `studio_connection` for state messages; `studio_app_events`
  for native-initiated project opens (D1). JSON throughout (Tauri's default serde). Every request and result shape,
  the params encoding, the stale answers and the `ReadOutcome` and `StreamOpenError` mappings are in
  contracts/ipc.md. Rust request types use `deny_unknown_fields`; the TypeScript decoder rejects unknown or missing
  fields. Change `data` passes unchanged; the TypeScript decoder checks it against the port's `Change` shape for its
  kind and treats a mismatch as `MalformedData` (R9).
- **Fixtures**: `apps/desktop/ipc-fixtures/<message-kind>/<case>.json`, one file per case, hand-written from
  contracts/ipc.md and committed alone in phase 3 before either side's types (phase 3's red commit is the two
  sides' fixture tests); neither test can write or bless a fixture. Both directions are pinned: for requests
  TypeScript encodes and compares, Rust deserializes and asserts the resulting `ReadRequest`/`StreamScope`; for
  results Rust serializes and compares, TypeScript decodes and re-encodes. Rejection cases are split by the side
  that decodes (`invalid/request/` Rust, `invalid/result/` TypeScript). Change fixtures' `data` equal the
  contract's event examples, and the decoder runs over every event example in
  `contracts/fixtures/mission-status.examples.json` (contracts/ipc.md "Fixtures"). Both tests read the directory in
  place (no copy).
- **Rationale**: one command keeps the capability list short and the op table single-sourced (`studio-core`'s
  routes); JSON fixtures are what both runtimes read natively; a fixture generated from one side cannot catch that
  side's drift.
- **Alternatives**: one command per read (nine permissions, nine places to drift); raw bytes (no gain); fixtures
  written from the Rust side (rejected: the Rust test could not fail).

## R6. CSP and navigation (FR-007, FR-013)

- **Decision**: `tauri.conf.json` `app.security.csp` sets `default-src 'self'`,
  `connect-src ipc: http://ipc.localhost` (Tauri 2's IPC origins on Linux/macOS and Windows), `form-action 'none'`,
  `base-uri 'none'`, `object-src 'none'`, and nothing else this mission owns; `freezePrototype: true`; no
  `dangerousDisableAssetCspModification`. Font and style sources are #15. `tests/csp.rs` parses the shipped
  `tauri.conf.json`, asserts `connect-src` is exactly that set, that the three `'none'` directives are present, and
  that no directive lists `http:`, `https:`, `ws:`, `wss:`, `*` or a host other than `ipc.localhost`. A plant adds an
  origin.
- **Navigation**: CSP does not govern top-level navigation, and Tauri allows a navigation unless a handler vetoes it
  (tauri 2.13.0 `src/manager/webview.rs`). The main window is built with an `on_navigation` predicate
  (`src-tauri/src/navigation.rs`, a pure function) that allows only the app's own origins (`tauri://localhost`,
  `http://tauri.localhost`) and a new-window handler that denies every request. `tests/navigation.rs` asserts the
  predicate over allowed and refused URLs (http, https, mailto, file, data, javascript, other hosts); a plant widens
  it.
- **Rationale**: the CSP and the navigation predicate are the enforcement; the end-to-end run is the observation (R8).

## R7. Capabilities (FR-007, FR-002)

- **Decision**: `capabilities/main.json`: `windows: ["main"]`, no `remote`, permissions exactly the thirteen command
  permissions of contracts/ipc.md (`allow-studio-platform`, `allow-studio-app-events`, `allow-studio-open-project`,
  `allow-studio-close-project`, `allow-studio-list-recent`, `allow-studio-list-folders`, `allow-studio-copy-text`,
  `allow-studio-open-link`, `allow-studio-read`, `allow-studio-subscribe`, `allow-studio-unsubscribe`,
  `allow-studio-stream-reset`, `allow-studio-connection`; tauri-utils 2.8.0 `src/acl/build.rs` derives one identifier
  per command, `allow-` plus the name with `_` as `-`) and nothing from `core:event`, `core:window`, `core:webview`,
  dialog, clipboard or opener plugins (used from Rust only; zoom is native, R18). `build.rs`'s manifest command list,
  the `generate_handler!` list and the contracts/ipc.md table are equal, and `tests/capabilities.rs` asserts the three
  equalities, the exact permission set, the window list and the absence of `remote`. **No stream data on the event
  system**: `tests/no_event_emit.rs` scans `src-tauri/src` for `emit`, `emit_to`, `emit_filter` and `Emitter` and
  fails on any match; the capability test also fails if any `core:event:*` permission appears.
- **Rationale**: least privilege; a test that fails on drift (FR-007's "exact permission set").

## R8. Real-webview end-to-end on Linux CI (FR-008; dormant gate `desktop-e2e`)

- **Decision**: written in phase 6 and registered dormant (F1). The `e2e` script builds the full app
  (`tauri build --debug --no-bundle --features e2e-faults`), runs `tauri-driver` (2.2.0) with `WebKitWebDriver` under
  `xvfb-run`, and drives it over W3C WebDriver from a small fetch-based client in `apps/desktop/e2e/` (no new npm
  dependency). It exits non-zero when the driver, the display, the stub binary or any test of
  `e2e/expected.json` is missing. The app is started with `STUDIO_MISSION_STATUS_SERVICE` set to the built
  `studio-stub`; the gate command builds the stub first (contracts/ci.md).
  - **Stub scenarios**: the core launches the service with only the project root and port after `env_clear()`, so
    the stub's command-line selection is unreachable. Each fixture project carries its scenario in the stub's
    per-project fixtures directory (`<project-root>/.studio-stub/fixtures`, the name since 005), with per-request
    sequencing where a scenario needs it (for example a malformed body on the first read, a valid one on the next);
    phase 2 adds what is missing and a stub test proves each scenario is selected this way.
  - **Requests observed two ways**: from the first script, under `e2e-faults` only, a Tauri initialization script
    raises the resource-timing buffer and installs a buffered `PerformanceObserver`; at the end the test reads the
    record through `executeScript` and asserts it is non-empty, contains the app's own assets and exactly one
    navigation entry, and lists only `tauri:`/`ipc:`/`http://tauri.localhost`/`http://ipc.localhost` URLs. The test
    also starts a TCP listener on `127.0.0.1:<random>`, has the webview `fetch` it, expects a rejection, and asserts
    the listener accepted zero connections. The plant makes the web entry fetch a loopback URL.
  - **Process checks**: exit paths (SC-004) are not WebDriver tests; `src-tauri/tests/exit_paths.rs` launches the built
    app directly (its pid is known) in the active `desktop` gate (R19). Project switching's process count (SC-008) and the
    return to the picker (US3-2, FR-009: open over the stub, `studio_close_project`, zero stub and child processes)
    are `src-tauri/tests/session.rs` over the real core and the stub (active); the e2e asserts the data half. The stub
    gains a test-only scenario that writes its pid and forks a child that writes its own pid under the scratch root,
    with an optional serve delay before it accepts connections, so `session.rs` can stop the session while the core is
    still `Starting` after the open has answered (spec Edge Cases); the stub is not a default member, so no release
    build contains it (FR-019).
- **Rationale**: the official Tauri route for Linux WebDriver; no browser substitute counts (spec).
- **Alternatives**: Playwright against a plain browser (not the webview; rejected by FR-008); WebdriverIO (a large
  dependency tree for ~10 calls); reading the resource-timing list without a buffered observer (rejected: an empty or
  truncated list passes).

## R9. Subscription lifecycle on the native side (FR-024, SPEC-2-01)

- **Decision**: each subscription is a task in `src-tauri/src/stream.rs` that owns its scope, last cursor, epoch and
  backoff step, and reads the core through a change-source seam:
  - **Seam**: a `ChangeSource` trait (open a stream for a scope, read the status and the stream generation); the
    production implementation wraps `studio_core::Core`; tests use a scripted source. Backoff steps, the ready wait and
    idle timings are injected (`StreamTimings`), so native integration tests over the stub do not wait for the core's
    production 30 s/90 s timings.
  - **"Open ok"** is `ChangeStream::is_live()` (contracts/rust-api.md): the reopen succeeded when the returned stream is
    live, whether or not an item has arrived; a stream that ended at open (`is_live()` false) is a failed attempt.
  - **States**: `Open` → (stream ends without refusal / generation gone / reset / task panic) → `Reopening` → `Open`
    (one `resync` sent first) or `Ended` (refused). The task waits for the core's `Ready` before each reopen attempt;
    while `Ready`, it retries with backoff 250 ms, 500 ms, 1 s, 2 s, then 5 s steady, with no attempt cap (the core's
    own give-up turns the state degraded, which pauses reopening until the core is ready again).
  - **Backoff reset**: `backoff_step` returns to 0 only after a reopened stream has delivered a change, or stayed live
    for 30 s. A malformed event at a fixed position, which makes every reopen succeed and then fail, therefore climbs
    to the 5 s step instead of reopening every 250 ms; a lifecycle test with a stub replaying the same malformed event
    asserts the bounded reopen rate and one `resync` per successful reopen.
  - **Exactly one `resync` per outage**: sent once, on the first live reopen after a loss, however many attempts
    failed and however many state changes happened in between. A refusal on a reopen sends one `refused` and ends.
  - **Open errors** (`StreamOpenError`, contracts/ipc.md): `EmptyMission` opens unscoped; `CursorWithoutMission` sends
    exactly one `refused` (400, the contract's `cursor_without_mission` body) and ends; `NotReady` and
    `ContractMismatch` wait for `Ready`. A stream refusal whose body is not JSON is an end without refusal.
  - **Ordering with the connection state**: every Channel's first message is the session's current state, and every
    Channel carries later state messages, each with a session-wide `seq`. When an outage changed the state, the task
    sends the `connected` state message on its own Channel before its `resync`; the adapter forwards a state only
    when its `seq` is greater than the last forwarded one and the state differs (FR-005). When only one stream
    reopened and the state never changed, no state message is sent and the `resync` alone is delivered.
  - **Combined outage** (the core restarts while streams end): the state messages go out as the hint changes; each
    subscription reopens after `Ready`, sending its `connected` message (same `seq`, deduplicated) then its `resync`.
  - **Cursor rules**: resume after the last cursor delivered; after `log-truncated` the stored cursor is dropped and
    the reopen is live; unscoped streams reopen live.
  - **Malformed data detected in TypeScript**: the adapter calls `studio_stream_reset { id, epoch, cursor }` with the
    epoch of the bad message and the last cursor it delivered, and drops every later message of that epoch. The task
    accepts a reset whose epoch is current, bumps the epoch, closes the stream and reopens from the reset's cursor as
    for `MalformedData`; changes already sent in the old epoch are dropped by the adapter, so nothing is repeated, and
    the resume point is the adapter's own, so nothing is lost.
  - **Panics**: the task runs under a supervisor that holds the Channel; a panic (`JoinError::is_panic`) restarts the
    task as `Reopening` from its cursor (one `resync`). The Channel therefore never goes silent while subscribed (a
    Tauri 2 `Channel` gives the webview no close notification, so the guarantee lives on the native side).
  - **Tests** (`src-tauri/tests/stream_lifecycle.rs`, over the scripted source): one per `UnavailableReason`
    (`Status`, `ConnectRefused`, `Dropped`, `Idle`, `MalformedFrame`, `MalformedData`, `FrameTooLarge`,
    `BodyTooLarge`, `Timeout`), a generation change, a diagnostic, a declared refusal at start and on reopen, each
    `StreamOpenError`, a quiet unscoped reopen (live, no item, one `resync`), a reopen failing repeatedly (one
    `resync`), a reset interleaved with in-flight changes and with an outage, a task panic, the first-message rule;
    each fails if the subscription closes, a change after the resume point is lost or repeated, or the `resync` is
    missing.
- **Rationale**: puts the lifecycle next to the core's generation and status; Channels are ordered individually,
  not across each other, so the ordering guarantee must live inside each Channel.
- **Alternatives**: one shared Channel for all subscriptions (violates FR-002's "own Channel"); lifecycle in TypeScript
  (no access to generation or status without more IPC); "open ok" as "no failure within a time window" (rejected:
  fragile).

## R10. Test-only faults and hooks (SPEC-2-02)

- **Decision**: `studio-desktop` has a Cargo feature `e2e-faults`, off by default. With it, and only with it, the
  native side reads environment variables with the prefix `STUDIO_DESKTOP_E2E_`:
  - `STUDIO_DESKTOP_E2E_FAULT=supervisor-panic`: the session builds its core with a panicking `Discovery` set through
    `CoreConfig::discovery` (the only injection point `Core::start` has; 006's `SupervisorHooks` do not reach a core
    built that way), so the supervisor panics;
  - `STUDIO_DESKTOP_E2E_OPEN=<folder>`: opens that folder at start (exit-path tests, R19);
  - `STUDIO_DESKTOP_E2E_ACTION=quit-menu | close-window`: once the session is `connected`, dispatches the Quit menu id
    through the same `handle_menu` the menu uses, or closes the main window through the window API (R18, R19).
- **Release guard**: `src-tauri/src/lib.rs` has
  `#[cfg(all(feature = "e2e-faults", not(debug_assertions)))] compile_error!("e2e-faults must not be enabled in a
  release build");` (the e2e build is `--debug`). The `desktop` gate's cross-target checks are `--release`, so a plant
  that adds the feature to `default` fails there; `tests/release_features.rs` asserts the feature is not in `default`;
  the installer and `desktop-bundle` builds run `apps/desktop/scripts/check-release-binary.mjs`, which fails if the
  release binary contains `STUDIO_DESKTOP_E2E_`. `cargo tree` is not used (it has no `--release` flag and would not see
  the features `tauri build` was given).
- **Lint**: the `desktop` gate runs clippy a second time with `--features e2e-faults`, so that code is linted while
  the e2e gate is dormant.
- **Rationale**: SC-003 and SC-004 need these paths in the running app; the faults must not exist in a shipped binary.

## R11. Degraded copy, history and the web host (FR-009–FR-011, FR-013, SPEC-2-03, SPEC-2-04)

- **Degraded copy**: state messages carry `cause` (`not-found`, `cannot-execute`, `crashing`, `contract-mismatch`,
  `supervisor-panicked`, or none) and the core's safe `detail`. `copy/degraded-copy.ts` exports one function
  `degradedCopy(cause, os, arch, detail) → ShellCopyOverrides`; `os`/`arch` come once from `studio_platform`; where
  retrying can help the text names the Retry item by its menu path for that OS (R18: File › Retry on every OS). The
  host keeps the last applied copy key `(cause, os, arch, detail)` and calls `setCopy` **before** forwarding a state
  whenever that key changed, including a cause change under the same `degraded: service-missing` state (SPEC-2-03).
  Degraded tests open a project first (no core runs before that, SPEC-2-04).
- **One mounted shell, `setClient` only**: the shell is mounted once at start with no client on `/projects`. Opening a
  project (from the picker, the shell's open-project dialog or the native menu's `AppMessage`) marks the previous
  client replaced, then calls `setClient(newClient, '/missions')` on the same shell; it never remounts
  (`destroy()` unmounts the whole app and loses focus; `setClient` keeps the shell's own focus handling, FR-009,
  US3-1). A `routeChanged` to `/projects` while a project is open is the return to the picker: the host calls
  `setClient(null)`, then awaits `studio_close_project` (FR-009, US3-2).
- **`host/session.ts`** takes the mount function as a parameter and imports the shell's types only; `main.ts` passes
  the real `mountShell`. Vitest drives it over a recording fake `MountedShell` (`setClient` calls in order, no
  `destroy`, the close command after `setClient(null)`).
- **History** (`host/history.ts`, over an injected `History`/`Location` pair): routes are stored as `#<route>`, the
  form `routeHref` produces; the start route comes from `location.hash` (`/projects` when empty). A `routeChanged`
  with 009's `change.replace` true calls `history.replaceState`, and one with `replace` false `pushState` (009 is on
  `main`, so the shell passes the flag on every call); only a call that carries no `change` falls back to the
  synchronous-call rule, replacing when received while the host is inside `mountShell`, `setRoute` or `setClient` (a
  synchronous flag the host sets around each call) and pushing otherwise; a route equal to the current one is not
  pushed. Under 009 the shell fires `routeChanged` for a host-set route only to canonicalise it, with
  `replace: true`, so a call inside those methods is still a replace and FR-010 holds either way. On `popstate` the
  host calls `setRoute(route from hash)`; the shell's canonicalisation inside it is therefore a replace. Vitest
  round-trips Back and Forward over a fake History.
- **Refocus** (`host/refocus.ts`): `onWindowRefocus` listens to the DOM `visibilitychange` (to visible) and the window
  `focus` event (no Tauri window permission); one return from a loss (blur or hidden) calls the listener once even
  when both events fire; no call without a prior loss; none after the unsubscribe. Vitest over a fake event target.
- **Adapter transport** (`client/transport.ts`): the adapter takes an injected `IpcTransport` (`invoke`,
  `openChannel`); production wraps `@tauri-apps/api`'s `invoke` and `Channel` (which need
  `window.__TAURI_INTERNALS__`); vitest drives the real `tauri-client.ts` over a scripted transport fed from
  `ipc-fixtures` (no DOM-environment dependency).
- **Unsubscribe before the id**: the port's `subscribe` returns its unsubscribe synchronously while `studio_subscribe`
  answers `{ id }` later. An unsubscribe before the answer sets a pending flag; when the id arrives the adapter calls
  `studio_unsubscribe` at once and delivers nothing; a `{ stale: true }` answer clears the flag. Vitest covers both.
- **Rationale**: one selection function testable on Linux for every OS/arch (FR-011); the copy key makes "set again
  on cause change" explicit; every host rule is a Node test now, independent of the bundle (F1).

## R12. Native seams (FR-013, FR-014, SPEC-2-05, SPEC-2-06)

- **Decision**: a `NativeUi` trait in `src-tauri/src/native.rs`, async throughout, so no blocking dialog call runs on
  the main thread (tauri-plugin-dialog 2.9.0 forbids its blocking calls there):
  `confirm_open_link(&LinkPrompt) -> bool`, `show_folder_missing(&str)`, `pick_folder() -> Option<PathBuf>`,
  `show_about(&AboutText)`, `open_bundled(BundledFile) -> Result<(), OpenError>`, `open_url(&Url) -> Result<(),
  OpenError>`, `write_clipboard(&str) -> bool`. Production implements the dialogs with the plugin's callback API
  completing a `oneshot`, the opener with `tauri-plugin-opener`, the clipboard with
  `tauri-plugin-clipboard-manager`. `studio_open_link` and `studio_open_project` are async commands; menu handlers
  spawn onto the async runtime. Tests use a scripted recorder.
- **Link** (`src-tauri/src/link.rs`, pure): parse the href with the `url` crate (WHATWG); refuse a parse failure, any
  control or bidi-override character in the input, and any scheme other than `http`, `https`, `mailto` (checked on the
  parsed URL); the prompt shows the ASCII (punycode) host on its own line, then the serialised URL (the full
  destination, FR-013); confirm opens exactly that serialised URL, once. Seam tests: decline opens nothing; confirm
  opens once; userinfo (`https://example.org@evil.test/`) shows the real host; a bidi override, a control character,
  an unparsable href and every other scheme never reach the dialog; a very long URL is shown whole.
- **Clipboard**: `studio_copy_text` answers `copied` when `write_clipboard` returns true, else `manual`; Rust tests for
  both outcomes (US4-1).
- **Folder missing**: opening a recent project whose folder is gone calls `show_folder_missing` once, starts no core,
  answers `folder-missing`, and the picker stays shown.
- **About** (operator decision D6, option a): `AboutText { name, version, licence: "Apache-2.0", notices_pointer,
  third_party_fallback: Option<String> }`; `notices_pointer` says that the notices are opened through the Notices item
  of the Help menu; `NOTICE` (84 lines) is read through that item in the system viewer, not in the dialog. Tests
  assert the version equals the crate version, the licence name, the pointer and the fallback line.
- **Licence files** (SPEC-2-05): `open_bundled(kind)` resolves the resource path inside the app's resource directory;
  the test (T056) asserts the path is inside that directory, the file is listed in `tauri.conf.json`'s resource list
  and the repository file it names exists with the bytes of `LICENSE`/`NOTICE`/notices (R22). The check that the
  file is present in the built bundle's resources is deferred by the spec's plan-gate amendment F1 until
  `desktop-bundle` is re-activated, and is recorded as not run until then (R22). "Read-only" is a property of the
  installed resource directory and is not tested (quickstart §7).
- **Test app**: tests build the app through the same `build_app<R: Runtime>(builder, deps)` function `main.rs` uses,
  with `tauri::test::mock_builder()` (dev-dependency `tauri` with feature `test`); test Channels record their
  messages. Only `exit_paths.rs` starts the real binary (R19).
- **Rationale**: the OS dialogs cannot be driven on Linux CI; the seam tests everything but the OS's own rendering and
  keyboard handling, which are recorded as not run.

## R13. Recent projects and folders (FR-013)

- **Decision**: `recent-projects.json` in Tauri's `app_data_dir`, `{ "version": 1, "entries": [{ "key", "location",
  "openedAt", "project"? }] }`, newest first, at most 10, written to a temp file and renamed. `key` is a hash of the
  canonical path (no path in logs). Unreadable or invalid → the listing fails (`{ ok: false }`) and the file is left as
  is; opening a folder still works and rewrites it.
- **Last-seen project** (operator decision D2, option a): each entry stores the last `Project` read while that
  project was open: the native side reads `getProject` once each time the session reaches `connected`, and also
  stores the value of every `studio_read` of `getProject` for the current session that answers 200. The listing
  returns it as `project`, so the row is openable and shows the last-seen data without starting a core (FR-009). An
  entry whose folder is missing at listing time is returned with `state: "unavailable"`; one that never had a
  successful `getProject` is returned without `project` and shows the shell's error stub, which cannot be opened from
  the list (for example a project first opened only while the service was missing, US2's first run). This is the
  recorded never-read limit of spec US3-5 (plan-gate amendment D2): it is listed in quickstart §7, R22 and the phase-7
  README limits, and the project is opened again through the shell's open-folder dialog or Open Folder…, after which
  a successful read stores its `Project`. `src-tauri/tests/session.rs` asserts both arms over the stub: a project
  opened while the stub answers is listed with its stored `Project`, and one opened while the service is missing is
  listed without `project`. A missing folder's entry (`state: "unavailable"`) is a plain row that `mission-ui` does not
  let the user open; if the folder disappears between listing and opening, or an open names it by key or location,
  the open answers `folder-missing` and the native message is shown (R12).
- **Folders**: `studio_list_folders("")` resolves to the user's home directory (never logged); a leading `parent`
  entry except at a filesystem root; sub-directories only, sorted by name, unreadable ones skipped; `valid` when the
  folder holds `.kittify/` and `kitty-specs/` (the shell's own hint text), an existence-only test that opens, reads
  or lists nothing under them (constitution II; spec 021 D3 (ii) rules that checking a `.specify/` or `.kittify/`
  marker exists is not reading state, and the `kitty-specs/` check is the same existence-only kind of check); the
  answered `location` is the canonical
  form; an unreadable location fails (contracts/ipc.md). `src-tauri/tests/folders.rs` has one test per rule over a
  scratch tree.
- **Open Folder…** (operator decision D1, option a): the native menu item calls `NativeUi::pick_folder`; a chosen
  folder is opened natively (as `studio_open_project { location }` would) and announced to the webview on the
  `studio_app_events` Channel; cancel changes nothing. There is no webview folder-picker command.

## R14. Workspace check and `default-members` (#27, FR-018, FR-019)

- **Decision**: `crates/studio-workspace-check` (`publish = false`, no library code; the `studio-` prefix that
  constitution VI requires of every crate, operator decision G2 at the drift-main gate) holds `tests/members.rs`,
  moved from `studio-core/tests/workspace.rs` with the expected members updated (`studio-core`, `studio-stub`,
  `studio-desktop`, `studio-dashboard`, `studio-workspace-check`). It runs in `Gate: rust` through `cargo test
  --workspace --exclude studio-desktop`; a rust-gate plant drops a member from `members.rs`'s expected list and must
  fail (contracts/ci.md). `default-members = ["crates/studio-core",
  "apps/dashboard/server"]`, which agrees with R3 (FR-019, FR-020): the desktop binary is built only by the `desktop`
  gate and `tauri build`; the stub and the workspace check are not default; 006 moves the fake service to an example.
- **Release outputs** (SC-007): `tests/release_outputs.rs` in `studio-workspace-check` reads `cargo metadata --frozen
  --no-deps` and asserts `default-members` equals that list, that `studio-desktop` is not among them, and that the
  `bin` targets of the default members are exactly the product binaries (`studio-dashboard`'s server). `cargo build`
  without target flags builds only the library and `bin` targets of the default members, so this is the set of
  binaries `cargo build --release` produces, checked without a release build inside the 5-minute gate. A plant adds a
  `[[bin]]` to a default member. Quickstart §1 keeps the manual release build and listing.
- **Rationale**: keeps the check in Cargo and in the rust gate (triage 007), not in a pnpm gate; R3 and R14 agree.

## R15. Cross-target checks (FR-017)

- **Decision**: `rust-toolchain.toml` lists the targets `x86_64-pc-windows-msvc` and `aarch64-apple-darwin` (std
  only, no linker needed for `check`). `Gate: rust` runs `cargo check -p studio-core --all-targets --frozen
  --target <t>` for both, with `RUSTFLAGS=-D warnings`, right after `cargo fmt` (contracts/ci.md).
- **Probe** (`RUSTFLAGS='-D warnings' cargo check -p kitty-core --all-targets --frozen --keep-going --target
  x86_64-pc-windows-msvc`, at `efdc595`): `contract_check`, `discovery`, `latency`, `panic_isolation`, `panic_probe`,
  `reads`, `status_mapping` and `stream` fail, because `tests/common/claims.rs` uses `std::os::fd`, `std::os::unix`,
  `libc` and `MetadataExt`, and `status_mapping` imports Linux-only helpers of `tests/common/mod.rs`. So:
  - the Unix-only helpers in `tests/common/` are gated (`#[cfg(target_os = "linux")]` or `unix` as each needs), and a
    test file that uses them is gated with them;
  - phase 1 re-runs the probe for both targets with `--keep-going` after 005 and 006 land, records the list of files
    that become Linux-only and those that stay portable (redacted evidence), and gates only the former;
  - phase 1 records the failing cross-target checks with that probe before the cfg gates fix them; its red commit
    is the `studio-workspace-check` tests (`members.rs`, `release_outputs.rs`), because neither `ci.yml` nor a
    cross-target check is a test file the story runner can record (tasks.md Notes, "Red commits and
    `test_pathspec`"). The library's own check gets a second red commit (below, "Since 006, phase-1 probe").
- **Since 006 (drift check against `main` 36397b6)**: `claims.rs` exists twice, byte for byte, as
  `crates/studio-core/tests/common/claims.rs` (included by `tests/common/mod.rs`) and
  `crates/studio-core/examples/support/claims.rs` (included by the `studio-fake-service` example through
  `#[path = "../support/claims.rs"] mod claims;`), and `crates/studio-core/tests/packaging.rs` fails when the two
  differ. `--all-targets` also builds the examples `studio-fake-service` and `leftover_parse`, and some test files are
  already gated (`tests/supervision.rs` `#![cfg(unix)]`, `tests/host_exit.rs` `#![cfg(target_os = "linux")]`). So
  the probe covers the examples as well as the test files, and a gate inside `claims.rs` is made in both copies
  identically, or the gate goes on the `mod claims;` sites (`tests/common/mod.rs` and the example's `main.rs`)
  instead; either way the packaging parity test stays green (tasks T002, T009).
- **Since 006, phase-1 probe** (`ddae5e0`, `reviews/phase-1/cross-target-probe.md`): the probe above was taken
  before 006, when the `studio-core` library compiled for both targets. On the phase-1 base it does not:
  `ChildGuard::pgid()` (`crates/studio-core/src/supervisor/process.rs`) is `#[cfg(target_os = "linux")]`, and
  `Supervisor::probe_owner` (`src/supervisor/mod.rs`, 006) calls it on every target, so the library fails `E0599` on
  both and `--keep-going` checks no test file or example. The `pgid` field exists on every target and
  `default_ownership_probe` ignores the value off Linux. Operator decision phase-1-scope = (a) (plan.md "Decisions
  during the implementation"): phase 1 removes the `cfg`, with no Linux behaviour change (T113), before T009 gates
  the test files. With that change applied locally, the library, the `studio-stub` library and both examples check
  clean with `-D warnings` on both targets; 19 test files fail on Windows (`common/claims.rs` and the Linux-only
  helpers of `common/mod.rs`) and 6 on macOS (the Linux-only helpers), which T009 gates or keeps portable from the
  probe's candidate lists, confirmed by re-running the probe after T113.
  - Red evidence: `crates/studio-workspace-check/tests/cross_target.rs` runs
    `cargo check -p studio-core --lib --frozen --target <t>` with `RUSTFLAGS=-D warnings` for both targets and fails
    on the `E0599` before T113, a test the story runner can run. A missing target fails it (no skip). `red.sh`
    records one `phase` red per phase, so this second red commit is evidenced by its redacted run log
    (`reviews/phase-1/red-t113.log`) and by `cross_target.rs` failing in `tdd-check.sh`'s final-tests run against the
    scaffold (`reviews/phase-1/check-final-tests-on-scaffold.log`). The final-tests-on-base run does not check it: that
    run is refused because the moved `members.rs` passes on the scaffold by construction (analysis I16, phase-1
    review R1-01), and the operator accepted that refusal at the phase-1 gate (`reviews/phase-1/operator-accepted.md`;
    relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck) (tasks T113).
- **Timing**: re-estimated at +60–90 s cold for both targets (std plus the dependency tree checked twice), replacing
  the earlier +40 s; measured in phase 1 (contracts/ci.md).
- **Rationale**: compile proof for FR-016 and the Q4 answer.

## R16. Installer workflow (FR-021; bundle step dormant until #9–#14)

- **Decision**: `.github/workflows/desktop-installers.yml`, triggers exactly: `push` to `main`, `workflow_dispatch`,
  `pull_request` with `paths: ['apps/desktop/**', '.github/workflows/desktop-installers.yml']`; a per-ref
  `concurrency` group cancelling superseded pull-request runs (no trigger change). Matrix: `ubuntu-22.04` (AppImage;
  older glibc widens compatibility), `macos-14` (`--target aarch64-apple-darwin`, `.dmg`), `windows-2022` (NSIS `.exe`).
  The `build` job: checkout, toolchain, on Linux the apt step of `.github/actions/desktop-env` (same package list),
  pnpm frozen install, `pnpm --filter @ocelle/studio-desktop build`, `tauri build --bundles <kind>`, the release-binary
  check (R10), upload-artifact (actions pinned to SHAs). Signing runs only in a separate `sign` job, on `push` to
  `refs/heads/main`, bound to a protected environment, over the downloaded unsigned artifacts; each step also skips
  while its secret is absent; this mission adds no secret (contracts/ci.md, with the vitest check of the conditions).
  Not a gate; not in `all`.
- **macOS/Windows compile proof on every change** is the `desktop` gate's cross-target check (D4), not this
  workflow, so a `studio-core`, `Cargo.lock` or toolchain change that this workflow's path filter skips is still
  checked.
- **Bundle dormant**: the Linux bundle step is the dormant gate `desktop-bundle` until #9–#14. **Landing** (operator
  decision O1, option a): the workflow file, `apps/desktop/test/installer-workflow.test.ts` and the installer cost
  text in `docs/ci.md` land in the pull request that re-activates `desktop-bundle`, not in this mission; this
  mission lands the dormant gate, its plants, `apps/desktop/scripts/check-release-binary.mjs` and the workflow's
  contract (contracts/ci.md). SC-005 is recorded as not run until then (R22).
- **Cost** (estimate, written to `docs/ci.md` by the re-activation pull request; replaced by measured numbers after the
  first run): Linux ~12 min, macOS ~15 min (×10 multiplier
  for private repos; this repository is public, so standard runners are free), Windows ~15 min; ~42 runner-minutes per
  run. `docs/ci.md` states the runner-minutes per pull-request push that touches `apps/desktop/**` and per merged
  change, and that superseded pull-request runs are cancelled; no installer cache is added.
- **Alternatives**: `tauri-apps/tauri-action` (another third-party action to pin and review for little gain); signing
  in the build job behind `if: secret != ''` (rejected: branch-controlled code would run in a job that can read the
  secrets).

## R17. macOS PATH and the service

- **Decision**: no change to discovery order; the not-found copy on macOS says a GUI app gets a minimal `PATH` and
  points to the override variable; the macOS x64 text (source builds only) states rc.5 has no native x64 binary.
  Getting the service onto the machine stays with #22/#79.

## R18. Native menu (FR-012, FR-014; operator decisions D1, D5)

- **Structure** (`src-tauri/src/menu.rs`, built per OS from one table):

  | Submenu | Item | Mnemonic (Linux, Windows) | Accelerator |
  |---|---|---|---|
  | macOS app menu "Studio" | About Studio, Quit Studio | – (macOS menus have none) | Quit: Cmd+Q |
  | File (`&File`) | Open Folder…, Retry, separator, Quit (Linux/Windows) | O, R, Q | Ctrl/Cmd+O, Ctrl/Cmd+R, Ctrl+Q |
  | View (`&View`) | Zoom In, Zoom Out, Actual Size | I, O, A | Ctrl/Cmd+=, Ctrl/Cmd+-, Ctrl/Cmd+0 |
  | Help (`&Help`) | About Studio (Linux/Windows), Licence, Notices, Third-party notices | A, L, N, T | – |

  Retry is in File on every OS, so `degradedCopy` names "File › Retry". The Third-party notices item is absent when
  the notices file is not bundled.
- **Zoom** (D5, option b): Zoom In, Zoom Out and Actual Size are handled in Rust through the main webview's
  `set_zoom` (steps 1.1×, bounded 0.5–3.0, Actual Size 1.0); no webview permission and no `zoomHotkeysEnabled`. The
  menu test asserts the items; `tests/menu.rs` asserts the zoom factor each item sets over the mock runtime.
- **Behaviour**: `on_menu_event` calls a pure `handle_menu(id, &state) -> MenuAction`, executed over a session seam:
  Retry calls `retry()` when degraded, restarts the core after `SupervisorPanicked`, and is disabled otherwise
  (enabled state recomputed on every state change); Quit runs the exit sequence (R19); Open Folder… runs R13's flow;
  About and the licence items call the `NativeUi` seam. `tests/menu.rs` asserts per item: submenu, label, mnemonic,
  accelerator, enabled state, and the action over the seams.
- **Not run in CI**: keyboard operation of the native menu itself (opening it with the keyboard, moving through it) is
  the OS's; it is recorded in quickstart §7 and the README limits (FR-022). The definition is asserted.

## R19. Exit coordination (FR-015, FR-016)

- **Decision** (`src-tauri/src/exit.rs`): `Core::stop()` is async, and tauri-runtime-wry 2.13.0 raises
  `RunEvent::ExitRequested` only for the last window's close and `AppHandle::exit`/`request_exit`, while loop
  destruction (macOS app-menu Quit, Dock, logout) raises only `RunEvent::Exit`. So:
  - `ExitRequested`: prevent it once, set the `exiting` guard, stop every session on the async runtime, then call
    `app.exit(code)`; a second `ExitRequested` while `exiting` is not prevented;
  - `RunEvent::Exit`: if the stop-all has not completed, block on it with a 10 s bound before returning;
  - SIGTERM and SIGINT (Unix, a signal task on the async runtime) call the same path as `ExitRequested`;
  - the menu Quit item calls the same path.
- **Tests**: `tests/exit.rs` over the mock runtime and a recording session seam: each entry (ExitRequested, Exit
  without a prior ExitRequested, signal, menu Quit) awaits every stop before exit, and the bound holds (FR-016's Linux
  unit test over the exit sequence). `tests/exit_paths.rs` launches the built binary with `e2e-faults`
  (`STUDIO_DESKTOP_E2E_OPEN`, `STUDIO_DESKTOP_E2E_ACTION`) under `xvfb-run` against the stub's pid-and-child scenario
  and asserts zero stub and child processes after menu Quit, last-window close, SIGTERM and SIGINT, one test each
  (SC-004).

## R20. Session serialisation and panic containment (FR-003, FR-009, FR-024)

- **Decision**: one async mutex (`SessionManager`) over the whole stop-then-start of open, close and exit; an open
  takes a ticket on entry, and an open whose ticket is no longer the latest when it gets the lock is abandoned
  (`superseded`), so two quick opens leave one live core. Command bodies run under `catch_unwind` (async bodies through
  a spawned task whose `JoinError::is_panic` is mapped) to the answers contracts/ipc.md lists. Tests: concurrent opens
  assert one live core (`tests/session.rs`, also over the real stub: ten switches leave one service process, SC-008's
  process half; open a project over the stub's pid-and-child scenario, then `studio_close_project`, and zero stub and
  child processes remain, US3-2 and FR-009's return to the picker); a panicking read double resolves `transport`; a panicking subscription task reopens with one
  `resync`.

## R21. Contract review routing (operator decision D3, option b)

- **Finding**: `tooling/speckit/governance/classes.json` area patterns route `contracts/**`,
  `packages/*/src/contract/**`, `crates/*/src/contract.rs` and `scripts/contract/**` to the contract area and
  `apps/desktop/src-tauri/**` to rust-host; `apps/desktop/ipc-fixtures/**` and `apps/desktop/src/client/**` match no
  area, so a later IPC change escapes the contract review constitution III asks for.
- **Decision**: this mission leaves the governance file unchanged (a change under `tooling/speckit/` is class
  governance-security, a different route from this mission's class). The gap is recorded here, in plan.md and in
  contracts/ipc.md, and issue #125 adds the area patterns as a separate governance-security change before the first
  post-016 change to those files. This mission's own IPC work is reviewed by the contract lens through its class.

## R22. Dormant gates and criteria not run until #9–#14 (F1), with the O1 deferral beside them

- **Decision**: `desktop-e2e` (phase 6) and `desktop-bundle` (phase 7) are added to `gates/dormant.json` with reasons
  and plant directories; they have no job and never count as coverage (`docs/ci.md` "Dormant gates"). Until they are
  re-activated, these are recorded as **not run** in the review evidence and the README: SC-001; SC-002's request-record
  and listener half (the CSP-test half runs); SC-003's running-app half (the selection half runs); SC-008's
  "shows only the current project's data" half (the process half runs); US1's independent test and scenarios 1, 2, 6;
  US5-2's "file present in the built bundle" (asserted against the resource list in `tauri.conf.json` and the
  repository files until the bundle builds).
- **Recorded beside them, deferred by O1, not F1**: FR-021, US7 scenario 4 and SC-005 (the installer workflow and its
  three unsigned installers) land in the pull request that re-activates `desktop-bundle` (spec plan-gate amendment
  O1); they are recorded as not run in the same places.
- **Lasting limit recorded beside them** (not tied to #9–#14, plan-gate amendment D2): a recent-projects entry whose
  project was never read successfully (for example a project first opened while the service was missing) is listed
  without last-seen data and cannot be opened from the list (spec US3-5, R13). It is recorded in the README limits
  (phase 7) and quickstart §7, and stays after the dormant gates are re-activated.
