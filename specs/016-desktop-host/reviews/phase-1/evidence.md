# Phase 1 evidence (T015): workspace and `Gate: rust`

Phase base `ddae5e0`. Commits of the phase:

| Commit | Subject |
|---|---|
| `2a9ccb8f` | chore(016): phase 1 scaffold — studio-workspace-check crate |
| `e397e0d4` | test(016): phase 1 red — workspace members and release outputs |
| `892e740f` | feat(016): phase 1 — workspace default-members, toolchain targets, test docs (partial) |
| `4d1d9616` | test(016): phase 1 red — studio-core library for Windows and Apple silicon (T113) |
| `74b94348` | fix(016): studio-core ChildGuard::pgid on every target (T113) |
| `0b92c1c5` | feat(016): phase 1 — cfg-gate studio-core's Unix-only tests (T009) |
| `fce70e62` | feat(016): phase 1 — Gate: rust with cross-target checks and seven plants (T010, T011) |
| `85cd3e3c` | fix(016): plant_member_rust fails at cargo test, not at rustfmt (T011) |
| `bef280a2` | docs(016): phase 1 — rust gate command, measured timings, leg timeout (T012, T014) |

## T001: prerequisites

`git fetch origin`: origin/main was `9013b30bb5932dc1e15a66da4df93ad3ffda738b`. On that ref and on this branch's
`HEAD` (checked with `git ls-tree` / `git grep` against each ref):

- 005: `crates/studio-core/Cargo.toml` exists; `crates/kitty-core` does not.
- 006: `SupervisorPanicked` is in `crates/studio-core/src` (`facade.rs`, `lib.rs`, `settings/health.rs`, `status.rs`,
  `supervisor/mod.rs`); the stream generation is there (`ChangeStream::generation`, `lib.rs` "Stream generations").
- 014: `tooling/speckit/bin/story-suites.mjs` exists, and `tooling/speckit/bin/story-test.sh` selects suites by the
  changed paths (`STORY_TEST_REQUIRED` from `story-suites.mjs`).

Nothing was missing; `main` was not merged.

## Quickstart §1

`cargo test -p studio-workspace-check --frozen` at `bef280a2`, exit 0:

```text
     Running tests/cross_target.rs
test studio_core_library_checks_for_windows ... ok
test studio_core_library_checks_for_apple_silicon ... ok
test result: ok. 2 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.47s
     Running tests/members.rs
test workspace_members_are_exactly_the_expected_packages ... ok
test workspace_members_live_at_the_expected_paths ... ok
test result: ok. 2 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.01s
     Running tests/release_outputs.rs
test default_members_are_exactly_the_core_and_the_dashboard_server ... ok
test the_desktop_host_is_not_a_default_member ... ok
test default_members_build_only_the_dashboard_server_binary ... ok
test result: ok. 3 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.02s
```

`cargo build --release --frozen && ls target/release`:

```text
build
deps
examples
incremental
libstudio_core.d
libstudio_core.rlib
studio-dashboard
studio-dashboard.d
```

The only binary is `studio-dashboard`: no `studio-stub`, `studio-fake-service` (an example, in no release directory)
or `studio-desktop` binary.

## Cross-target checks

Both `RUSTFLAGS='-D warnings' cargo check -p studio-core --all-targets --frozen --target <t>` checks exit 0 for
`x86_64-pc-windows-msvc` and `aarch64-apple-darwin`. They passed as part of each of the three cold gate runs and the
three proof-leg clean runs below, and in the probe re-run after T009 (`--keep-going`, both exit 0).

## T113: the library fix, red then green

- Red commit `4d1d9616` adds only `crates/studio-workspace-check/tests/cross_target.rs`. Its evidence is
  `reviews/phase-1/red-t113.log` (redacted), the output of
  `cargo test -p studio-workspace-check --test cross_target --frozen` at that commit: cargo exit 101, both tests
  failed on their assertion, each message carrying cargo's
  ``error[E0599]: no method named `pgid` found for mutable reference `&mut ChildGuard` `` at
  `crates/studio-core/src/supervisor/mod.rs:704:26`. It is not recorded with `red.sh` (T113 step 2 says why).
- Green commit `74b94348` removes the one `#[cfg(target_os = "linux")]` line on `ChildGuard::pgid()` and carries the
  log. Then `cross_target` passes (2 of 2), `cargo test -p studio-core --frozen` passes (270 tests, 0 failed) and
  `cargo clippy -p studio-core --all-targets --frozen -- -D warnings` is clean.
- The nested `cargo check` did not block on the outer run's build-directory lock, in the main target directory and in
  the gate runs' fresh one, so no `--target-dir` under `CARGO_TARGET_TMPDIR` was needed.

## T009: the Linux-only list, confirmed

After T113, T002's probe command was re-run for both targets. The failures were identical to the supplementary probe
of `reviews/phase-1/cross-target-probe.md`: on Windows the same 19 test files with the same causes, and on macOS the
same 6. Gated with attributes only (no assertion changed; one explanatory comment added above an import):

- `#![cfg(target_os = "linux")]`: `owner_scan_blocking.rs`, `packaging.rs`, `pin_unreadable.rs`,
  `readiness_race.rs`, `spawn_transient.rs`, `status_mapping.rs` (as listed).
- `#![cfg(unix)]`: `parse_bound.rs`, `test_dirs.rs` (as listed).
- `tests/common/mod.rs`: `mod claims;` is `#[cfg(unix)]`. Both `claims.rs` copies are untouched and byte for byte
  equal; the example's `mod claims;` was already `#[cfg(unix)]`.
- **Difference from the candidate list.** The probe listed eleven files as portable "once `common` is". But
  `common`'s `TempDir` (built on `claims::create_fresh`) and `CoreRig` (built on `claims::ClaimingPorts` and `TempDir`)
  need `claims.rs`, so they are `#[cfg(unix)]` too. Six of the eleven use them and are gated `#![cfg(unix)]`:
  `discovery.rs`, `panic_probe.rs`, `panic_status.rs`, `reads.rs`, `retry_drain.rs`, `stream_generation.rs`. Making
  `TempDir` portable would need new non-Unix code, which T009 (attributes only) does not allow. The imports that
  only `CoreRig` uses are `#[cfg(unix)]` or `#[cfg_attr(not(unix), allow(unused_imports))]`.
- Portable (compiled for Windows and macOS): `contract_check.rs`, `latency.rs`, `panic_isolation.rs`,
  `routes_classify.rs`, `stream.rs`, `config_defaults.rs`, `endpoint_port_zero.rs`, `settings_canonical.rs`,
  `settings_health.rs`, `settings_parity.rs`.
- Already gated on the base: `supervision.rs` (`unix`) and `host_exit.rs` (`linux`). The examples and the
  `studio-stub` library needed no change.
- Packaging parity: `cargo test -p studio-core --test packaging --frozen` passes (9 of 9, after the
  `cargo build -p studio-core --examples` the test names as its remedy).

## T012: `Gate: rust` and its proof

The exact command of contracts/ci.md passes, and its proof leg is proven:
`node scripts/gate-proof.mjs leg --gate rust --jobs 1 --out <scratch>` reports
`gate-proof: rust proven (clean 0, planted 1, ...)`. Per-run lines of the last leg (run 3 below):

```text
gate-proof: rust run clean worker 0 start 0 ms exit 0 94778 ms stage -
gate-proof: rust run plant 0 'plant_fmt_rust' worker 0 start 94779 ms exit 1 510 ms stage -
gate-proof: rust run plant 1 'plant_clippy_rust' worker 0 start 95303 ms exit 101 2742 ms stage -
gate-proof: rust run plant 2 'test plant_test_rust ... FAILED' worker 0 start 98056 ms exit 101 24847 ms stage -
gate-proof: rust run plant 3 'plant_member_rust' worker 0 start 122908 ms exit 101 31787 ms stage -
gate-proof: rust run plant 4 'plant_release_bin_rust' worker 0 start 154706 ms exit 101 44179 ms stage -
gate-proof: rust run plant 5 'plant_windows_rust' worker 0 start 198903 ms exit 101 858 ms stage -
gate-proof: rust run plant 6 'plant_unix_test_rust' worker 0 start 199772 ms exit 101 868 ms stage -
gate-proof: rust runs 8, sum 200569 ms, jobs 1, leg 200644 ms
gate-proof: rust proven (clean 0, planted 1, 200644 ms)
```

Each plant fails at its declared step:

- `plant_fmt_rust` fails at fmt.
- `plant_windows_rust` and `plant_unix_test_rust` fail at the Windows cross-target check (under 1 s).
- `plant_clippy_rust` fails at clippy.
- `plant_test_rust`, `plant_member_rust` and `plant_release_bin_rust` fail at `cargo test`.

The release-bin plant was also checked by hand: fmt, the Windows check and clippy pass, then `release_outputs` fails
with `("studio-core", "plant_release_bin_rust")` among the bin targets.

The first leg, at `fce70e62`, was proven too, but `plant_member_rust` was refused by `cargo fmt --check` (exit 1,
0.5 s): its longer assertion message broke rustfmt's layout. `85cd3e3c` writes the overlay in rustfmt's layout, and
from then on the plant fails in `cargo test` (exit 101). `node --test scripts/gate-proof/gate-proof.test.mjs`
passes (87 of 87) at `fce70e62`, `85cd3e3c` and `bef280a2`; `node scripts/gate-proof.mjs coverage` reports
`gate-proof: coverage ok`.

## T014: measured numbers (local, not CI)

Measured on a 4-vCPU Linux machine (2.3 GHz Xeon, 15 GB). The toolchain and both targets were installed and the
crates fetched. Each run used an empty `CARGO_TARGET_DIR`, as CI has no cache. CI has not run this branch: it is not
pushed during the run, so the CI job time, including toolchain install and fetch, is **not measured**.

| Run | Gate step (cold) | Proof leg (clean + 7 plants) |
|---|---|---|
| 1 | 100.5 s | 200.6 s |
| 2 | 97.2 s | 202.8 s |
| 3 | 97.2 s | 199.1 s |

The leg's clean runs took 93.5-98.1 s. The `cross_target` test took 5.18-5.43 s of the test step. The leg timeout
moved from 6 to 7 minutes (about 2 × the 202.8 s p95), and the rust job keeps its 5 minutes. docs/ci.md "Rust
caching" records the re-evaluation: the job is estimated just past the 2-minute line, and no cache is added yet, with
the reasons.

## `tdd-check.sh 1` (analysis I16)

Not run in this step: it writes `reviews/phase-1/tdd-check.json`, which the implement role does not write. Its
expected outcome is **fail**, as analysis I16 explains:

- On base, every final test of the phase is an orphan, because `studio-workspace-check` does not exist there.
  `compileRed` accepts that only when each orphan's test binary fails on the scaffold.
- `members.rs`, a moved test, passes on the scaffold by construction, because the scaffold already lists the crate in
  `members` (`red-phase.log`: 2 passed at `e397e0d4`). So the base run is refused as unusable evidence.
- The tests were not weakened or worked around.

The phase's red evidence is therefore:

- `red-phase.log`: `release_outputs.rs` red at `e397e0d4`, three assertion failures.
- `red-t113.log`: `cross_target.rs` red at `4d1d9616`, two `E0599` assertion failures.
- On the scaffold (`2a9ccb8f`), the T113 fault (`E0599`) still stands, so `cross_target.rs` is expected to fail there
  as well; whether `check-final-tests-on-scaffold.log` lists it as a failed binary is for the `tdd-check` run to show.

The decision on the refused base run is the operator's, at the phase gate.
