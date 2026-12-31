# Quickstart: validating the desktop host (016)

Run from the repository root on Linux (ubuntu-24.04 or equivalent) with the packages of
`.github/actions/desktop-env` installed (research R3). Paths are relative; scratch roots come from the tests' own temp
helpers. From phase 3 on, check before a run that `pkg-config --exists webkit2gtk-4.1` exits 0 and `xvfb-run` is on
`PATH`: op 034's `studio-desktop` and `e2e-faults` legs exit 2 without them (tasks T031, T041).

## 1. Workspace and `Gate: rust` (phase 1)

```bash
cargo test -p studio-workspace-check --frozen              # members, default-members, release outputs (R14), and
                                                           # cross_target.rs: studio-core's library for both extra targets (T113)
cargo build --release --frozen && ls target/release        # manual cross-check of the release-outputs test
# then the exact Gate: rust command from contracts/ci.md
```

The first command runs `cross_target.rs`, which runs nested `cargo check` for `x86_64-pc-windows-msvc` and
`aarch64-apple-darwin`, so both targets of `rust-toolchain.toml` must be installed (`rustup` installs them with the
pinned toolchain; otherwise `rustup target add x86_64-pc-windows-msvc aarch64-apple-darwin`); a missing target fails
the test, it is never skipped.

Expected: pass; `default-members` is `studio-core` and the dashboard server (no `studio-desktop`); no `studio-stub`,
fake-service or desktop binary in `target/release`; both cross-target checks warning-free.

## 2. `studio-core` on Windows, `is_live`, stub scenarios (phase 2)

```bash
cargo test -p studio-core --test pathext --frozen
cargo test -p studio-core --test reap_actions --frozen
cargo test -p studio-core --test stream --frozen            # ChangeStream::is_live
cargo test -p studio-stub --frozen                         # per-project scenario selection, pid-and-child scenario
RUSTFLAGS='-D warnings' cargo check -p studio-core --all-targets --frozen --target x86_64-pc-windows-msvc
```

Expected: candidates in `PATHEXT` order (directory skipped, extension present, empty or absent `PATHEXT`); the
stop/finish decision table; `is_live` true for a live stream and false for an ended one; Windows check clean. Job
Object runtime: not run in CI (§7).

## 3. Desktop crate, `desktop` gate, IPC contract (phase 3)

```bash
pnpm --filter @ocelle/studio-desktop build:minimal
pnpm --filter @ocelle/studio-desktop typecheck
cargo test -p studio-desktop --test ipc_fixtures --frozen
pnpm --filter @ocelle/studio-desktop test                  # ipc-fixtures, contract event examples, index.html
# then the exact phase-3 desktop gate command from contracts/ci.md ("How it grows": no exit_paths line yet)
```

Expected: every fixture read by the sides contracts/ipc.md names; request and result directions both pinned;
`index.html` has `lang="en"` and a `<title>` equal to the window title; both `studio-desktop` cross-target checks
clean. The phase-3 evidence lists every new `Cargo.lock` package with its publish date (R4) and the measured gate,
leg and cache numbers.

## 4. Native host (phase 4)

```bash
cargo build -p studio-stub --frozen
xvfb-run -a cargo test -p studio-desktop --frozen
xvfb-run -a cargo test -p studio-desktop --features e2e-faults --frozen --test exit_paths
# then the exact desktop gate command from contracts/ci.md, which gains the exit_paths line in this phase (T074)
```

Expected: every FR-024 outcome test (`stream_lifecycle`), the session tests (concurrent opens, ten switches leave one
stub process, open then `studio_close_project` leaves zero stub and child processes, stop-all after the open has
answered while the core is still `Starting` leaves zero stub and child processes, recent entries listed with their
stored `Project` and a never-read entry without it), the seam tests (link parsing and confirmation, clipboard, folder missing, About text, licence files),
the menu tests (structure, mnemonics, accelerators, Retry, zoom, Open Folder…), CSP, navigation, capabilities,
no-event-emit, exit-sequence tests, and the four exit-path tests (zero stub and child processes).

## 5. Web adapter (phase 5)

```bash
pnpm --filter @ocelle/studio-desktop typecheck:full
pnpm --filter @ocelle/studio-desktop test
```

Expected: the real `tauri-client.ts` over a scripted transport: fixture round-trips, decoder rejections, first-state
handling, epoch drops and resets, unsubscribe before the id, stale reads never resolved; copy selection for linux,
macos/aarch64, macos/x86_64, windows; `session.ts` over a recording fake shell (`setClient` only, close on `/projects`);
history push/replace, hash start route and `popstate`; refocus once per return; `listRecentProjects` and `listFolders`
reject on `{ ok: false }` and on a decode failure, so the shell shows its listing error. No test imports the shell's
run-time entry; `typecheck:full` typechecks `src/main.ts`, the web entry (FR-001), with no diagnostic but an unresolved
`@spec-kitty/*` module inside `packages/mission-ui`.

## 6. End-to-end (phase 6; dormant gate `desktop-e2e` until #9–#14)

```bash
node --test apps/desktop/e2e/run.test.mjs  # launcher failures; active, in the desktop gate's ciCommand
cargo build -p studio-stub --frozen
pnpm --filter @ocelle/studio-desktop e2e   # full app with e2e-faults, tauri-driver under xvfb-run
```

Expected once `mission-ui` builds: nine reads and five change kinds reach the shell; the buffered resource-timing
record is non-empty, holds the app's assets and one navigation, and lists only app/IPC origins; the loopback listener
sees zero connections; five degraded causes show their texts after opening a project; ten project switches show only
the current project's data; a keyboard-only switch keeps focus in the shell; a zoom item changes the zoom factor.
Until then this run is recorded as not run (research R22).

## 7. Not run in CI (recorded, constitution VIII)

Native runtime on macOS and Windows (Job Object tree kill, the suspended start and resume, `PATHEXT` on a real system,
the macOS exit hook); the keyboard runs on the OS About, link-confirmation, folder-picker and folder-missing dialogs;
keyboard operation of the native menu itself (its definition, mnemonics and accelerators are asserted); "read-only" of
the installed resource directory. A lasting limit (plan-gate amendment D2, spec US3-5): a recent-projects entry whose
project was never read successfully, for example one first opened while the service was missing, is listed without
last-seen data and cannot be opened from the list (research R13, R22). Until #9–#14: the criteria of research R22. Evidence instead: cross-target checks
(`studio-core` and `studio-desktop`), the installer builds when active, Linux unit tests over the seams.

## 8. Installers (phase 7)

```bash
node --test apps/desktop/scripts/check-release-binary.test.mjs   # active, in the desktop gate's ciCommand
```

Phase 7 lands only the dormant `desktop-bundle` gate, its plants and `check-release-binary.mjs` with its test; the
workflow, its vitest check and its `docs/ci.md` cost text land in the pull request that re-activates `desktop-bundle`
(operator decision O1, option a), and SC-005 is recorded as not run until then. In that pull request, run
`desktop-installers.yml` by `workflow_dispatch`. Expected: three unsigned artifacts; the `sign` job skipped (not a push
to `main`); the release-binary check passes.
