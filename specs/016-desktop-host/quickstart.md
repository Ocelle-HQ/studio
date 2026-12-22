# Quickstart: validating the desktop host (016)

Run from the repository root on Linux (ubuntu-24.04 or equivalent) with the Tauri Linux packages installed
(research R3). Paths are relative; scratch roots come from the tests' own temp helpers.

## 1. Workspace and `Gate: rust` (phase 1)

```bash
cargo test -p workspace-check --frozen                     # members and default-members
cargo build --release --frozen && ls target/release        # only the default members' product binaries
# then the exact Gate: rust command from contracts/ci.md
```

Expected: pass; no `studio-stub` or fake-service binary in `target/release`; both cross-target checks warning-free.

## 2. `studio-core` on Windows (phase 2)

```bash
cargo test -p studio-core --test pathext --frozen
RUSTFLAGS='-D warnings' cargo check -p studio-core --all-targets --frozen --target x86_64-pc-windows-msvc
```

Expected: candidates in `PATHEXT` order; Windows check clean. Job Object runtime: not run in CI (§6).

## 3. Native host (phase 3)

```bash
cargo test -p studio-desktop --frozen     # fixtures, CSP, capabilities, no-event-emit, lifecycle, seams, exit, menu
```

Expected: every FR-024 outcome test, the seam tests (link, folder missing, licence files), the copy-key and menu
tests pass.

## 4. Web adapter (phase 4)

```bash
pnpm --filter @ocelle/studio-desktop test
```

Expected: fixture round-trips, decoder rejections, copy selection for linux, macos/aarch64, macos/x86_64, windows,
history push/replace rules, stale reads dropped.

## 5. End-to-end (phase 5, after F1)

```bash
cargo build -p studio-stub --frozen
pnpm --filter @ocelle/studio-desktop e2e   # builds the app with e2e-faults, runs tauri-driver under xvfb-run
```

Expected: nine reads and five change kinds reach the shell; resource-timing lists only app/IPC origins; the
loopback listener sees zero connections; five degraded causes show their texts after opening a project; each Linux
exit path leaves zero stub processes; ten project switches leave one stub process.

## 6. Not run in CI (recorded, constitution VIII)

Native runtime on macOS and Windows (Job Object tree kill, `PATHEXT` on a real system, the macOS exit hook); the
keyboard runs on the OS About, link-confirmation and folder-missing dialogs; "read-only" of the installed resource
directory. Evidence instead: cross-target checks, the installer builds, Linux unit tests over the seams.

## 7. Installers (phase 6)

Run `desktop-installers.yml` by `workflow_dispatch`. Expected: three unsigned artifacts; signing steps skipped; the
`e2e-faults` check passes.
