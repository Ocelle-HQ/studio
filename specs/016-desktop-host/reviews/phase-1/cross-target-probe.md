# Phase 1 cross-target probe (T002, research R15)

Phase base: `ddae5e0` (`reviews/phase-1/base.sha`). Toolchain 1.98.1 with the targets `x86_64-pc-windows-msvc` and
`aarch64-apple-darwin` installed locally (`rustup target list --installed`).

Command, per target `<t>`:

```text
RUSTFLAGS='-D warnings' cargo check -p studio-core --all-targets --frozen --keep-going --target <t>
```

## Result on the phase base: the `studio-core` library does not compile for either target

Both targets exit 101 with one error in the library itself, before any test file or example is checked:

```text
error[E0599]: no method named `pgid` found for mutable reference `&mut ChildGuard` in the current scope
   --> crates/studio-core/src/supervisor/mod.rs:704:26
error: could not compile `studio-core` (lib) due to 1 previous error
error: could not compile `studio-core` (lib test) due to 1 previous error
```

Cause: `ChildGuard::pgid()` in `crates/studio-core/src/supervisor/process.rs:233` is
`#[cfg(target_os = "linux")]`, but `Supervisor::probe_owner` (`crates/studio-core/src/supervisor/mod.rs:704`, added
with mission 006, Studio #31) calls it on every target. The `default_ownership_probe` it feeds already has a
`not(target_os = "linux")` branch that ignores the value, and the `pgid` field exists on every target. Because the
library fails, `--keep-going` checks no test file and no example on the base: the base probe alone yields no
Linux-only list.

This is not in research R15's probe (taken at `efdc595`, before 006) and no phase-1 task changes
`crates/studio-core/src`. It blocks T009 (the Linux-only list), T010 to T012 (the `Gate: rust` cross-target steps
cannot pass) and T015 ("both cross-target checks clean"). Reported for an operator decision; not fixed here.

## Supplementary probe (local, not committed)

To give the decision the full picture, the probe was run again with one local edit that was reverted at once and is
in no commit: the `#[cfg(target_os = "linux")]` line above `ChildGuard::pgid()` removed. With it, the library, the
`studio-stub` library (dev-dependency) and both examples (`studio-fake-service`, `leftover_parse`) check clean with
`-D warnings` on both targets, and these test files fail.

### `x86_64-pc-windows-msvc` (19 test files fail)

- `crates/studio-core/tests/common/claims.rs`: `std::os::fd`, `std::os::unix`, `libc`, `MetadataExt` (`uid`, `ino`,
  `dev`, `mode`), `as_raw_fd`; every test file that has `mod common;` fails through it.
- `crates/studio-core/tests/common/mod.rs`: the Linux-only helpers `gone`, `live_fakes_of`, `wait_gone`,
  `wait_no_fakes` (`#[cfg(target_os = "linux")]`) are used ungated by the files below.
- Own causes in the test file (besides `common`):
  - `parse_bound.rs`: `std::os::fd`, `as_raw_fd`, `libc`
  - `spawn_transient.rs`: `libc`, `wait_no_fakes`
  - `test_dirs.rs`: `std::os::unix`, `PermissionsExt`/`DirBuilderExt`/`MetadataExt` (`mode`, `from_mode`, `uid`,
    `ino`)
  - `owner_scan_blocking.rs`, `pin_unreadable.rs`, `readiness_race.rs`: `wait_no_fakes` / `wait_gone`
  - `packaging.rs`: `wait_gone`
  - `status_mapping.rs`: imports `gone`, `live_fakes_of`, `wait_gone`, `wait_no_fakes`
- Failing only through `common` (portable once `common` is): `contract_check.rs`, `discovery.rs`, `latency.rs`,
  `panic_isolation.rs`, `panic_probe.rs`, `panic_status.rs`, `reads.rs`, `retry_drain.rs`, `routes_classify.rs`,
  `stream.rs`, `stream_generation.rs`.

### `aarch64-apple-darwin` (6 test files fail)

`claims.rs` compiles on macOS (Unix). Only the Linux-only helpers of `common/mod.rs` fail, in
`owner_scan_blocking.rs`, `packaging.rs`, `pin_unreadable.rs`, `readiness_race.rs`, `spawn_transient.rs`,
`status_mapping.rs`.

### Already gated on the base

- `crates/studio-core/tests/supervision.rs` `#![cfg(unix)]`
- `crates/studio-core/tests/host_exit.rs` `#![cfg(target_os = "linux")]`
- `crates/studio-core/examples/studio-fake-service/main.rs`: `mod claims;` and the Unix code already `#[cfg(unix)]`,
  with a `#[cfg(not(unix))]` fallback
- `crates/studio-core/tests/common/mod.rs`: `gone`, `live_fakes_of`, `kill_fakes_of` and their helpers
  `#[cfg(target_os = "linux")]`

### Candidate lists for T009 (valid only once the library compiles for both targets)

- Linux-only (file-level gate): `owner_scan_blocking.rs`, `packaging.rs`, `pin_unreadable.rs`, `readiness_race.rs`,
  `spawn_transient.rs`, `status_mapping.rs` (Linux-only helpers); `parse_bound.rs`, `test_dirs.rs` (Unix APIs:
  `unix` would do for these two, `target_os = "linux"` if they also use Linux helpers).
- Portable if `common/claims.rs` is gated `#[cfg(unix)]` at its `mod claims;` site and the `common` items that use it
  are gated with it: the eleven files of "Failing only through `common`" plus `config_defaults.rs`,
  `endpoint_port_zero.rs`, `settings_canonical.rs`, `settings_health.rs`, `settings_parity.rs`, `workspace.rs` (moved
  by T004), which the probe did not report. Whether each of the eleven stays portable depends on which `common` items
  it uses; T009 confirms with both checks.
- `studio-stub` library and examples: no change needed.
