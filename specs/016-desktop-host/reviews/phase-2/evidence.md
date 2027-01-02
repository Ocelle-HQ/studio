# Phase 2 evidence (T030): `studio-core` on Windows, `is_live`, stub scenarios

Phase base `46a422ba` (routing record `f364cdb7`). Commits of the phase:

| Commit | Subject |
|---|---|
| `cb0953b6` | chore(016): phase 2 scaffold |
| `669b66bb` | test(016): phase 2 red — PATHEXT, reap table, is_live, stub scenarios |
| `ac6a4216` | feat(016): phase 2 — studio-core on Windows, is_live, stub scenarios |

All runs below are on Linux (x86_64) at `ac6a4216`, the tested candidate, with the pinned toolchain 1.98.1.

## T016: preconditions

`units.sh --require-phase 1` printed `{"ok":true,"phase":1,"problems":[]}` (exit 0); `base.sh 2` had recorded
`46a422ba`.

## Red (T022)

`red.sh 2 phase` at `669b66bb`: `"tests_only":true`, `"red":true`, `"exit_code":1` (log: `red-phase.log`). Every new
test failed on its assertions against the scaffold's neutral bodies: `pathext` 9 of 9, `reap_actions` 5 of 5, the two
`is_live` cases of `stream` (23 others passed), and `scenarios` 9 of 9 (the stub ignored the scenario file: no
malformed items, no pid files, no load error).

## Quickstart §2

```text
$ cargo test -p studio-core --test pathext --frozen
test result: ok. 9 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out
$ cargo test -p studio-core --test reap_actions --frozen
test result: ok. 5 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out
$ cargo test -p studio-core --test stream --frozen
test a_stream_opened_with_a_200_event_stream_head_is_live_before_any_item ... ok
test a_stream_that_ended_at_open_is_not_live ... ok
test result: ok. 25 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out
$ cargo test -p studio-stub --frozen
     Running tests/scenarios.rs
test a_malformed_stream_frame_is_selected_from_the_project ... ok
test malformed_change_data_is_selected_from_the_project ... ok
test an_unknown_event_kind_comes_first_and_the_stream_goes_on ... ok
test a_malformed_read_body_is_selected_from_the_project ... ok
test reads_follow_the_sequence_one_request_at_a_time ... ok
test streams_follow_the_sequence_one_open_at_a_time ... ok
test a_step_that_does_not_fit_its_operation_stops_the_stub_before_it_listens ... ok
test pid_and_child_writes_both_pids_and_refuses_connections_until_the_serve_delay_ends ... ok
test pid_and_child_without_a_delay_serves_once_both_pids_are_written ... ok
test result: ok. 9 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out
(every other studio-stub test binary: ok, 0 failed)
$ RUSTFLAGS='-D warnings' cargo check -p studio-core --all-targets --frozen --target x86_64-pc-windows-msvc
    Checking studio-stub v0.0.0 (<repo>/crates/studio-stub)
    Checking studio-core v0.0.0 (<repo>/crates/studio-core)
    Finished `dev` profile [unoptimized + debuginfo] target(s)
$ RUSTFLAGS='-D warnings' cargo check -p studio-core --all-targets --frozen --target aarch64-apple-darwin
    Checking studio-stub v0.0.0 (<repo>/crates/studio-stub)
    Checking studio-core v0.0.0 (<repo>/crates/studio-core)
    Finished `dev` profile [unoptimized + debuginfo] target(s)
```

Both cross-target checks were run after touching `crates/studio-core/src/lib.rs` and `crates/studio-stub/src/lib.rs`,
so both crates were checked afresh: no warning, exit 0. They prove that the Job Object code (`windows-sys` 0.101.0,
`cfg(windows)`) compiles for Windows, and that the `studio-stub` library with the T028 scenarios (built as
`studio-core`'s dev-dependency and embedded by the `studio-fake-service` example) compiles warning-free for both
targets. The pid-and-child code in the library uses `std::process::Command`, `std::fs` and `tokio::time::sleep` only;
the child mode is parsed in `src/main.rs`; no `std::os::unix` or signal code was added to the library.

## `Gate: rust`

The exact command of contracts/ci.md, at `ac6a4216`:

```text
cargo fmt --all --check
&& RUSTFLAGS='-D warnings' cargo check -p studio-core --all-targets --frozen --target x86_64-pc-windows-msvc
&& RUSTFLAGS='-D warnings' cargo check -p studio-core --all-targets --frozen --target aarch64-apple-darwin
&& cargo clippy --workspace --exclude studio-desktop --all-targets --frozen -- -D warnings
&& cargo test --workspace --exclude studio-desktop --frozen
```

Exit 0 in 36 s (warm target directory): every step clean, 48 test binaries, 367 tests passed, 0 failed, 1 ignored
(the existing `latency.rs` measurement `change_relay_latency`, "NFR-003 measurement, not a gate"). Note for re-runs: a test binary built inside a temporary worktree (as `red.sh` does with a
shared target directory) keeps that worktree's `CARGO_MANIFEST_DIR`; `cross_target.rs` then fails with `NotFound`
until `cargo clean -p studio-workspace-check` rebuilds it. That happened once here and is not a code failure.

## T024: supply chain

`windows-sys 0.101.0` and `windows-link 0.101.0` added (both published 2026-11-30); `cargo-lock-ages.md` lists them.
`node scripts/supply-chain/check.mjs --online`: pass, 65 crates at least 14 days old, exit 0.

## Other checks

- `pnpm run hygiene`: `hygiene: 0 finding(s)`, exit 0.
- `node --test scripts/hygiene/cargo-pins.test.mjs`: 21 pass, 0 fail.
- `tooling/speckit/bin/scope-check.sh implement f364cdb7`: `ok: true`.
- Not part of CI, for the record: `cargo clippy -p studio-core --lib --target x86_64-pc-windows-msvc -- -D warnings`
  reports `needless_return` in `ChildGuard::signal_group` and `large_enum_variant` on `StartOutcome`. Both are also
  reported at the phase base `46a422ba` (the same command over the base's tree), so they are not new.

## Not run (FR-016, quickstart §7)

CI and this run have Linux only. Not run, proven by the cross-target compilation above and by the Linux tests of the
logic that does not need the OS:

- the Windows Job Object at runtime: the tree kill on `stop()`, `finish()` and the guard's drop
  (`JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`), the active-process-count probe;
- the suspended start (`CREATE_SUSPENDED`), the job assignment and the resume of the main thread through the thread
  snapshot, and the failure path that kills a service that cannot be placed in a job;
- `PATHEXT` discovery on a real Windows system (the resolution rules are `tests/pathext.rs`, over an injected file
  set);
- the macOS exit path (no parent-death signal; the host awaits `stop()`).

The stop/finish decision table for all three OSes is `tests/reap_actions.rs`, which runs on Linux. The residual risk
is recorded in `crates/studio-core/README.md` ("Known limits").
