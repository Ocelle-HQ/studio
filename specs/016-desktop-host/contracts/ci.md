# Contract: gates and workflows (016)

## `Gate: rust` (job `rust`, changed)

`ciCommand` (the gate step and `gates/plants/rust/` agree exactly):

```text
cargo fmt --all --check
&& cargo clippy --workspace --exclude studio-desktop --all-targets --frozen -- -D warnings
&& cargo test --workspace --exclude studio-desktop --frozen
&& RUSTFLAGS='-D warnings' cargo check -p studio-core --all-targets --frozen --target x86_64-pc-windows-msvc
&& RUSTFLAGS='-D warnings' cargo check -p studio-core --all-targets --frozen --target aarch64-apple-darwin
```

pnpm-free, no apt, no target cache, timeout 5 min (leg 6 min). New plants: a workspace member missing from the
expected list (`workspace-check` fails); a Windows-only warning in `studio-core` (cross-target check fails); a Linux-only
test file without its `cfg` gate (cross-target `--all-targets` fails).

## `Gate: desktop` (job `desktop`, new)

Steps: checkout; toolchain; `Swatinem/rust-cache` (SHA-pinned, save on `main` only); apt install of the Tauri Linux
packages and `webkit2gtk-driver`, `xvfb`; `cargo install --locked tauri-driver --version 2.2.0`; frozen pnpm install;
then the gate step:

```text
pnpm --filter @ocelle/studio-desktop build
&& cargo fmt -p studio-desktop --check
&& cargo clippy -p studio-desktop --all-targets --frozen -- -D warnings
&& cargo test -p studio-desktop --frozen
&& pnpm --filter @ocelle/studio-desktop test
&& pnpm --filter @ocelle/studio-desktop e2e          # from phase 5
```

Timeout 15 min, leg 30 min (re-sized after measurement). Plants (`gates/plants/desktop/`): an added `connect-src`
origin (CSP test); an added capability permission (capability test); a field added to one side's wire type (fixture
test); an `emit` call in `src-tauri/src` (no-event-emit test); a clippy warning in `studio-desktop`. The proof-leg
matrix and `all` gain `desktop`.

## `desktop-installers.yml` (new workflow, not a gate)

Triggers: `push: branches [main]`, `workflow_dispatch`, `pull_request: paths [apps/desktop/**,
.github/workflows/desktop-installers.yml]`. Matrix and steps in research R16. Artifacts: `studio-desktop-linux-x86_64.AppImage`,
`studio-desktop-macos-aarch64.dmg`, `studio-desktop-windows-x86_64-setup.exe`. Signing steps present, skipped
without secrets. A step fails if `e2e-faults` is enabled in the release feature set (R10).

## `docs/ci.md` changes

Gate table and "Run budget per change" (jobs per run, the second workflow and its path filter), the desktop gate's
measured numbers, "Rust caching" (desktop-only cache and why), the installer cost per run.
