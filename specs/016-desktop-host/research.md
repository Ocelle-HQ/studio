# Research: Desktop host (016)

Each entry: **Decision**, **Rationale**, **Alternatives considered**. Names are mission 005's (`studio-core`,
`studio-stub`, `studio-desktop`, `STUDIO_MISSION_STATUS_SERVICE`); `studio-core`'s API is as mission 006
(`specs/006-studio-core-follow-ups/contracts/rust-api.md`, PR #91) specifies it.

## R1. Dependencies on other missions

- **Decision**: 005 (rename) and 006 (`SupervisorPanicked`, stream generation, retry drain, fake service as an
  example) are on `main` before phase 1. 009 (`ShellOptions`, `MountedShell`, `routeChanged(route, { replace })`) is
  used when on `main`; the history rule (R11) works with or without its `replace` flag. 016 lands before 017.
- **Rationale**: phase 1 edits `default-members` and the test tree that 005 renames and 006 restructures; the stream
  lifecycle (R9) relies on 006's generation; the Retry item relies on `SupervisorPanicked`.
- **Alternatives**: planning against `kitty-*` names (rejected: double edits, triage 016).

## R2. The web bundle and `mission-ui`'s `@spec-kitty/*` imports (fork F1)

- **Finding**: 19 files under `packages/mission-ui/src/elements` import `@spec-kitty/elements` or
  `@spec-kitty/styles/*?inline`. #8 removed `@spec-kitty/*` from the lockfile; `gates/dormant.json` keeps
  `typecheck`, `storybook-build`, `unit-tests` and `visual` dormant for this reason until #9–#14 (open). A Vite build
  that imports `mission-ui`'s element registration fails to resolve those modules.
- **Decision**: phases 1–4 do not bundle `mission-ui`: the native crate and the `desktop` gate build against a minimal
  web entry (`index.html` plus a script that mounts nothing), and the adapter's tests are Node vitest over fixtures.
  Phases 5–6 register `mission-ui` and need F1's answer (plan.md, "Forks").
- **Rationale**: keeps the mission moving without an exception to principle V and without a fake acceptance.
- **Alternatives**: alias stand-in (F1-B, needs an exception); dropping element registration (violates FR-001).

## R3. `Gate: rust` and Tauri (FR-020)

- **Decision**: **`default-members` without the desktop, plus a separate `desktop` gate.**
  - `Gate: rust` runs over the workspace excluding `studio-desktop` (`--exclude studio-desktop`), stays pnpm-free, no
    apt step, no target cache, 5-minute timeout. It gains the cross-target checks (R15) and the workspace check (R14).
  - `Gate: desktop` (new job id `desktop`) installs the Tauri Linux packages (`libwebkit2gtk-4.1-dev`,
    `libayatana-appindicator3-dev`, `librsvg2-dev`, `webkit2gtk-driver`, `xvfb`), does a frozen pnpm install, builds
    the web entry, then runs `cargo fmt --check -p studio-desktop`, clippy `-D warnings` and tests for
    `studio-desktop`, the `apps/desktop` vitest project and (from phase 5) the end-to-end run. It is the only gate that
    compiles `studio-desktop` (FR-020: exactly one gate).
  - Cache: `Gate: rust` keeps "no target cache"; `desktop` uses `Swatinem/rust-cache` pinned to a 40-hex SHA, keyed on
    `Cargo.lock` and the job, saving only on `main` (docs/ci.md "Rust caching" gains the rationale: this job exceeds
    the 2-minute revisit threshold).
  - Budgets (targets, re-sized after the first measured runs to ~2× p95 as docs/ci.md requires): gate 15 min
    timeout, proof leg 30 min; plants listed in contracts/ci.md.
- **Rationale**: `generate_context!` needs `frontendDist` and Linux needs webkit2gtk headers; doing that in
  `Gate: rust` would add apt (~1 min) and a cold Tauri compile (~4–6 min) to a 5-minute, pnpm-free gate. A separate
  gate keeps the first-feedback path fast and puts the desktop's cost where it belongs.
- **Alternatives**: `build.rs` placeholder `dist` inside `Gate: rust` (rejected: budget and apt); a desktop job
  that is not a gate (rejected: principle "every gate job proven by its plant", and the host would not be required).
  Cost of running on every PR is fork F2.

## R4. Version pins

- **Decision**: the newest stable release at least 14 days old on the plan date (2026-12-22, cutoff 2026-12-08):
  `tauri 2.13.0` (2026-11-28), `tauri-build 2.8.0` (2026-11-28), `tauri-plugin-dialog 2.9.0` (2026-11-30),
  `tauri-plugin-clipboard-manager 2.5.0` (2026-10-14), `tauri-plugin-opener 2.7.3` (2026-11-10), `windows-sys 0.101.0`
  (2026-11-30), `tauri-driver 2.2.0` (2026-11-28); npm `@tauri-apps/api 2.13.0`, `@tauri-apps/cli 2.13.0`
  (2026-11-28). All need Rust ≤ 1.94; the toolchain is 1.98.1. Pins are `=x.y.z` in `[workspace.dependencies]`;
  npm pins are exact and pass `minimumReleaseAge`. The implementer re-checks the rule at phase 3's start and records
  any newer eligible version in the phase's commit.
- **Rationale**: the workspace pin policy (Cargo.toml comment, docs/ci.md "Supply chain").
- **Alternatives**: `tauri 2.13.1` (2026-12-12, under 14 days).

## R5. IPC encoding and fixtures (FR-002–FR-006)

- **Decision**: one generic read command `studio_read { op, params }` returning a `ReadResultWire` that mirrors the
  port's `Result` (contracts/ipc.md); `studio_subscribe { scope, channel }` returns a subscription id and streams
  `ChannelMessage`s on that subscription's own `Channel`; `studio_unsubscribe { id }`; a `studio_connection { channel }`
  Channel for state messages when no subscription is open. JSON throughout (Tauri's default serde), `serde` structs
  with `deny_unknown_fields` on the Rust side and a hand-written decoder on the TypeScript side that rejects unknown
  or missing fields. Change `data` is passed as the service's JSON value unchanged; the TypeScript decoder checks it
  against the port's `Change` shape for its kind and treats a mismatch as `MalformedData` (R9).
- **Fixtures**: `apps/desktop/ipc-fixtures/<message-kind>/<case>.json`, one file per case; Rust `tests/ipc_fixtures.rs`
  serializes each wire value built in Rust and compares it byte-for-byte (canonical JSON) with the file; vitest
  `test/ipc-fixtures.test.ts` decodes every file into the port type and re-encodes it. A field present on one side only
  fails one of the two. Both read the directory in place (no copy); a test fails if a fixture directory has no test
  case on either side.
- **Rationale**: one command keeps the capability list short and the op table single-sourced (`studio-core`'s
  routes); JSON fixtures are what both runtimes read natively.
- **Alternatives**: one command per read (nine permissions, nine places to drift); raw bytes (no gain).

## R6. CSP (FR-007)

- **Decision**: `tauri.conf.json` `app.security.csp` sets `default-src 'self'` and
  `connect-src ipc: http://ipc.localhost` (Tauri 2's IPC origins on Linux/macOS and Windows) and nothing else this
  mission owns; `freezePrototype: true`; no `dangerousDisableAssetCspModification`. Font and style sources are #15.
  `tests/csp.rs` parses the shipped `tauri.conf.json`, asserts `connect-src` is exactly that set and that no directive
  lists `http:`, `https:`, `ws:`, `wss:`, `*` or a host other than `ipc.localhost`. A plant adds an origin.
- **Rationale**: the CSP is the enforcement; the end-to-end run is the observation (R8).

## R7. Capabilities (FR-007, FR-002)

- **Decision**: `capabilities/main.json`: `windows: ["main"]`, no `remote`, permissions exactly the app's own command
  permissions (`allow-studio-read`, `allow-studio-subscribe`, `allow-studio-unsubscribe`, `allow-studio-connection`,
  `allow-studio-host-*` from the app manifest in `build.rs`) and nothing from `core:event`, `core:window`, dialog,
  clipboard or opener plugins (those are used from Rust only). `tests/capabilities.rs` asserts the exact set, the
  window list and the absence of `remote`. **No stream data on the event system**: `tests/no_event_emit.rs` scans
  `src-tauri/src` for `emit`, `emit_to`, `emit_filter` and `Emitter` and fails on any match; the capability test also
  fails if any `core:event:*` permission appears, so the webview cannot listen or emit.
- **Rationale**: least privilege; a test that fails on drift (FR-007's "exact permission set").

## R8. Real-webview end-to-end on Linux CI (FR-008)

- **Decision**: build the app (`tauri build --debug --no-bundle`), run `tauri-driver` (2.2.0) with
  `WebKitWebDriver` under `xvfb-run`, and drive it over W3C WebDriver from a small fetch-based client in
  `apps/desktop/e2e/` (no new npm dependency). The app is started with `STUDIO_MISSION_STATUS_SERVICE` set to the
  built `studio-stub` and a scratch fixture project; stub scenarios are selected at stub start-up.
  - Requests observed two ways: at the end, `performance.getEntriesByType('resource')` (plus navigation) read through
    `executeScript` must list only `tauri:`/`ipc:`/`http://tauri.localhost`/`http://ipc.localhost` URLs; and the test
    starts a TCP listener on `127.0.0.1:<random>`, has the webview `fetch` it, expects a rejection, and asserts the
    listener accepted zero connections.
  - Process checks (exit paths, project switching) read the stub's pid files under the scratch root, as
    `studio-core`'s `host_exit.rs` does.
- **Rationale**: the official Tauri route for Linux WebDriver; no browser substitute counts (spec).
- **Alternatives**: Playwright against a plain browser (not the webview; rejected by FR-008); WebdriverIO (a large
  dependency tree for ~10 calls).

## R9. Subscription lifecycle on the native side (FR-024, SPEC-2-01)

- **Decision**: each subscription is a task in `src-tauri/src/stream.rs` that owns its scope and last cursor:
  - **States**: `Open` → (stream ends without refusal / generation gone) → `Reopening` → `Open` (one `resync` sent
    first) or `Ended` (refused). The task waits for the core's `Ready` before each reopen attempt; while `Ready`, it
    retries with backoff 250 ms, 500 ms, 1 s, 2 s, then 5 s steady, with no attempt cap (the core's own give-up turns
    the state degraded, which pauses reopening until the core is ready again).
  - **Exactly one `resync` per outage**: the `resync` is sent once, on the first successful reopen after a loss,
    however many attempts failed and however many state changes happened in between. A refusal on a reopen sends one
    `refused` and ends.
  - **Ordering with the connection state**: every Channel carries state messages too (contracts/ipc.md), each with a
    session-wide sequence number `seq`. When an outage changed the state, the task sends the `connected` state
    message on its own Channel before its `resync`, so the ordering holds within one Channel; the adapter forwards a
    state to `connection.onChange` only when its `seq` is greater than the last forwarded one (dedup across Channels)
    and the state differs (FR-005). When only one stream reopened and the state never changed, no state message is
    sent and the `resync` alone is delivered: the spec's "state before resync" rule applies only to reconnects that
    changed the state.
  - **Combined outage** (the core restarts while streams end): the state messages go out as the hint changes; each
    subscription reopens after `Ready`, sending its `connected` message (same `seq`, deduplicated) then its `resync`.
  - **Cursor rules**: resume after the last cursor delivered; after `log-truncated` the stored cursor is dropped and
    the reopen is live; unscoped streams reopen live.
  - **Malformed data detected in TypeScript**: the adapter calls `studio_stream_reset { id, cursor }` with the last
    cursor it delivered; the task closes the stream and reopens as for `MalformedData`.
- **Rationale**: puts the lifecycle next to the core's generation and status; Channels are ordered individually,
  not across each other, so the ordering guarantee must live inside each Channel.
- **Alternatives**: one shared Channel for all subscriptions (violates FR-002's "own Channel"); lifecycle in TypeScript
  (no access to generation or status without more IPC).

## R10. Test-only path to `SupervisorPanicked` (SPEC-2-02)

- **Decision**: `studio-desktop` has a Cargo feature `e2e-faults`, off by default. With it, and only with it, the
  native side reads `STUDIO_DESKTOP_E2E_FAULT=supervisor-panic` at session start and builds the core with 006's hidden
  `SupervisorHooks` (or a panicking `Discovery`) so the supervisor panics. The `desktop` gate's end-to-end build enables
  the feature; the installer workflow and `default-members` builds never do. `tests/release_features.rs` asserts the
  feature is not in `default`, and the installer workflow fails if `cargo tree -e features -p studio-desktop
  --release` lists `e2e-faults`.
- **Rationale**: SC-003 needs the panicked text in the running app; the fault must not exist in a shipped binary.

## R11. Degraded copy and history (FR-010, FR-011, SPEC-2-03, SPEC-2-04)

- **Decision**: state messages carry `cause` (`not-found`, `cannot-execute`, `crashing`, `contract-mismatch`,
  `supervisor-panicked`, or none) and the core's safe `detail`. `copy/degraded-copy.ts` exports one function
  `degradedCopy(cause, os, arch, detail) → ShellCopyOverrides`; `os`/`arch` come once from `studio_platform`. The
  session keeps the last applied copy key `(cause, os, arch, detail)` and calls `setCopy` **before** forwarding a state
  whenever that key changed — including a cause change under the same `degraded: service-missing` state (SPEC-2-03) —
  so the banner never shows generic or stale text. Degraded tests start the app, **open a project** (no core runs
  before that, SPEC-2-04), and assert the banner. History: a `routeChanged` received while the host is inside
  `mountShell`, `setRoute` or `setClient` (a synchronous flag the host sets around each call), or with 009's
  `replace: true`, calls `history.replaceState`; others `pushState`; a route equal to the current one is not pushed.
- **Rationale**: one selection function testable on Linux for every OS/arch (FR-011); the copy key makes "set again
  on cause change" explicit.

## R12. Native seams (FR-013, FR-014, SPEC-2-05, SPEC-2-06)

- **Decision**: a `NativeUi` trait in `src-tauri/src/native.rs` with `confirm_open_link(href) -> bool`,
  `show_folder_missing(path)`, `pick_folder() -> Option<PathBuf>`, `show_about(AboutText)` and
  `open_bundled(kind) -> Result<(), OpenError>`. Production uses `tauri-plugin-dialog` (message/ask dialogs with
  labelled Open/Cancel) and `tauri-plugin-opener`; tests use a scripted recorder. Assertions:
  - link: the dialog text contains the full href, the buttons are labelled Open and Cancel, decline opens nothing,
    confirm opens exactly once, other schemes never reach the dialog;
  - folder missing: opening a recent project whose folder is gone calls `show_folder_missing` once, starts no core,
    and leaves the picker shown;
  - licence files (SPEC-2-05): `open_bundled(kind)` resolves the resource path inside the app's resource directory;
    the test asserts the path is inside that directory, the file exists in the built bundle's resources and its bytes
    equal the repository's `LICENSE`/`NOTICE`/notices. "Read-only" is a property of the installed resource directory
    and is not tested (recorded in quickstart §6).
- **Rationale**: the OS dialogs cannot be driven on Linux CI; the seam tests everything but the OS's own rendering and
  keyboard handling, which are recorded as not run.

## R13. Recent projects and folders (FR-013)

- **Decision**: `recent-projects.json` in Tauri's `app_data_dir`, `{ "version": 1, "entries": [{ "key", "location",
  "openedAt" }] }`, newest first, at most 10, written to a temp file and renamed. Unreadable or invalid → the listing
  fails (`ProjectsListing { ok: false }`) and the file is left as is; opening a folder still works and rewrites it.
  `listFolders` uses `std::fs::read_dir`, directories only, sorted by name, unreadable entries skipped, an unreadable
  location fails. `key` is a hash of the canonical path (no path in logs).

## R14. Workspace check and `default-members` (#27, FR-018, FR-019)

- **Decision**: `crates/workspace-check` (`publish = false`, no library code) holds `tests/members.rs`, moved from
  `studio-core/tests/workspace.rs` with the expected members updated (`studio-core`, `studio-stub`, `studio-desktop`,
  `studio-dashboard`, `workspace-check`). It runs in `Gate: rust` through `cargo test --workspace --exclude
  studio-desktop`; a rust-gate plant removes a member and must fail. `default-members = ["crates/studio-core",
  "apps/desktop/src-tauri", "apps/dashboard/server"]`: `cargo build --release` builds the shipping crates; the stub
  and the workspace check are not default; 006 moves the fake service to an example, so no test binary is built. A
  test in `workspace-check` asserts `default-members` equals that list and that no default member has a `[[bin]]`
  other than its product binary.
- **Rationale**: keeps the check in Cargo and in the rust gate (triage 007), not in a pnpm gate.

## R15. Cross-target checks (FR-017)

- **Decision**: `rust-toolchain.toml` lists the targets `x86_64-pc-windows-msvc` and `aarch64-apple-darwin` (std
  only, no linker needed for `check`). `Gate: rust` appends `cargo check -p studio-core --all-targets --frozen
  --target x86_64-pc-windows-msvc` and the same for `aarch64-apple-darwin`, with `RUSTFLAGS=-D warnings`. Every
  `studio-core` test file that needs Linux (`/proc`, `PR_SET_PDEATHSIG`, signals, `host_exit.rs`, supervision,
  latency) starts with `#![cfg(target_os = "linux")]`; tests of pure logic stay portable. Estimated +40 s to the gate.
- **Rationale**: compile proof for FR-016 and the Q4 answer.

## R16. Installer workflow (FR-021)

- **Decision**: `.github/workflows/desktop-installers.yml`, triggers exactly: `push` to `main`, `workflow_dispatch`,
  `pull_request` with `paths: ['apps/desktop/**', '.github/workflows/desktop-installers.yml']`. Matrix:
  `ubuntu-22.04` (AppImage; older glibc widens compatibility), `macos-14` (`--target aarch64-apple-darwin`, `.dmg`),
  `windows-2022` (NSIS `.exe`). Steps: checkout, toolchain, pnpm frozen install, `pnpm --filter
  @ocelle/studio-desktop tauri build --bundles <kind>`, upload-artifact (actions pinned to SHAs). Signing steps (Apple
  certificate import and notarization, Windows signtool) run only when their secrets are set (`if: env.X != ''`
  through a step-level env); this mission adds no secret. Not a gate; not in `all`.
- **Cost** (estimate; replaced by measured numbers after the first run): Linux ~12 min, macOS ~15 min (×10
  multiplier for private repos; this repository is public, so standard runners are free), Windows ~15 min; ~42
  runner-minutes per run. Stated in `docs/ci.md` with the "Run budget per change" table updated (a second workflow, path
  filtered).
- **Alternatives**: `tauri-apps/tauri-action` (another third-party action to pin and review for little gain).

## R17. macOS PATH and the service

- **Decision**: no change to discovery order; the not-found copy on macOS says a GUI app gets a minimal `PATH` and
  points to the override variable; the macOS x64 text (source builds only) states rc.5 has no native x64 binary.
  Getting the service onto the machine stays with #22/#79.
