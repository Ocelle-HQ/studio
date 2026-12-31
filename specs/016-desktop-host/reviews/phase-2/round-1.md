---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: approved
base: 46a422bae275207c11590e0224ba7b723b37709a
head: 1568f91360c506a8a19594230db7fb1910452d4c
tdd_check: pass
lenses: [contract, rust-host, docs-hygiene]
---

# Phase 2 review, round 1

Candidate: `1568f913` (branch `claude/w2-design-hosts-016`), base `46a422ba`, class `cross-runtime-contract`. Lenses
from `node tooling/speckit/bin/review-plan.mjs phase 2`: `contract`, `rust-host`, `docs-hygiene` (dropped areas:
frontend, security, ci-perf, a11y; stack lens `rust-host`). `architecture-check.sh required` prints
`{"applicable":false}`, so no Architect Andy receipt is bound. The code at `1568f913` is the code at `515b714a`
(`git diff 515b714a 1568f913` touches only the four `check-*.log` files and `tdd-check.json` of this directory), so
`tdd-check.json` (head `515b714a`, status `pass`, no problems) judges the code of this candidate.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | other | rust-host | crates/studio-core/src/supervisor/process.rs:260-404, crates/studio-core/src/discovery.rs:171-205 | The Windows Job Object at runtime (suspended start, assignment, resume through the thread snapshot, tree kill on `stop()`/`finish()`/drop, active-process probe) and `PATHEXT` on a real Windows system were not run here or in CI. The operator accepted this gap in writing (spec.md clarification Q4 A: cross-target compilation plus Linux unit tests, native runtime recorded as not run); evidence.md "Not run" and the README "Known limits" record it. | None. |
| R1-02 | note | other | rust-host | crates/studio-stub/src/lib.rs:704-716 | A scenario step is consumed by every request that passes the guard, also when a fixture or example header then wins over it. This is the documented rule ("every request that passed the guard counts", lib.rs crate docs), so a test mixing headers and sequences must count those requests. | None; keep in mind for phase 4/6 host tests. |
| R1-03 | note | other | rust-host | crates/studio-core/src/supervisor/process.rs:511 | evidence.md reports that `cargo clippy -p studio-core --lib --target x86_64-pc-windows-msvc -- -D warnings` (not part of `Gate: rust`) shows `needless_return` and `large_enum_variant`, both present at the base too. Not new, not gated. | None in this phase. |

## Contract fidelity

- **`pathext_resolve`** (contracts/rust-api.md row 4, FR-016; discovery.rs:96-136): signature matches the contract
  exactly; `#[doc(hidden)]`, compiled on every OS. Per directory: an as-is try only when the name has an extension,
  then `PATHEXT` entries in order (trimmed, empties skipped, absent or entry-less value gives `.COM;.EXE;.BAT;.CMD`);
  first candidate accepted by `is_regular_file` wins, directories are rejected by the injected check. The Windows
  search (`DefaultDiscovery::search`, discovery.rs:190) and the explicit choice (configured path, service
  variable; discovery.rs:171) call it with the real `usable` check on a path without an extension; a relative
  explicit path stays `NotFound`. Non-Windows search is byte-for-byte the old loop (absolute entries only, `join`,
  `usable`). `PATHEXT` is read once in `from_process`, `new` uses the default list, as the module docs say.
- **`reap_actions`, `OsKind`, `ReapActions`** (row 5; process.rs:203-247, re-exported at supervisor/mod.rs:43-44):
  pure; the doc table matches the code. Unix `stop()` is unchanged in effect: SIGTERM, bounded wait `grace`, SIGKILL,
  wait `KILL_WAIT` (now inside the same branch condition, process.rs:563). Unix `finish()` is unchanged: the one
  post-reap SIGKILL guarded by `post_reap_kill_sent`, then the probe on `group_alive(pgid)` (process.rs:588). Windows: `stop()`
  terminates the job before and (if the leader has not exited within `grace`) after the bounded wait, then waits for
  the leader; `finish()` terminates the job and probes the active-process count, an unreadable count counting as
  alive within the deadline (process.rs:542). This matches contract row 2 ("`stop()` terminates the job, then
  waits for the leader as today; `finish()` ... terminates the job, and the probe reads the active-process count").
- **Job Object** (rows 1-2; process.rs:260 `mod job`, 464 `ChildGuard::contain`, mod.rs:627): `CREATE_SUSPENDED` is set only under
  `cfg(windows)` in `build_command`, the only command builder of the launch path (mod.rs:696); every launch goes
  through `ChildGuard::contain` (mod.rs:627), which creates the job with `JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE`,
  assigns the process, resumes its threads via a Toolhelp thread snapshot, and on any failure drops the child
  (`kill_on_drop`) and reports `MissingReason::CannotExecute`. The job handle is owned by the guard; drop closes it.
  Handles are closed exactly once through `Owned`. `windows-sys =0.101.0` with exactly the five features of the
  contract (Cargo.toml), `cfg(windows)` only; `Cargo.lock` adds only `windows-sys 0.101.0` and `windows-link 0.101.0`
  (both 31 days old, cargo-lock-ages.md).
- **`ChangeStream::is_live`** (row 6, FR-024; sse.rs:406, 589): `opened_live` is set `true` only where the
  live stream is built after a 200 event-stream head, `false` in the private `ended` constructor; it does not change
  when the stream later ends, as documented.
- **Stub scenarios** (T021/T028, research R8): selected from `<root>/.studio-stub/fixtures/studio-stub.scenario.json`
  when the stub is launched with only the project root and port; unknown operations, unknown steps, empty sequences
  and misfit steps are refused at load (exit 1, stderr names the operation, not the path). Per-route atomic counters
  give per-request sequencing with the last step repeating. Pid-and-child writes `stub.pid`, starts itself with the
  internal flag as a child that writes `child.pid` atomically (temp file + rename), waits for it (5 s bound, kills the
  child on failure), then waits `serveDelayMs` (interruptible by shutdown) before binding loopback
  (`Ipv4Addr::LOCALHOST`). The library part uses `std::process`, `std::fs` and Tokio's timer only; the child mode is
  parsed in `main.rs` before any runtime starts; the cross-target checks below confirm both targets build
  warning-free.
- **README / docs** (T029): host guidance for macOS (await `stop()`), Windows (job), macOS GUI `PATH`
  (prefer `STUDIO_MISSION_STATUS_SERVICE`), `is_live`, and the residual risk, all citing "Studio #20"; no bare issue
  number in added lines.
- **Tasks:** T016-T030 are ticked and their work is present; the tasks.md diff since base only ticks boxes. Nothing
  outside the phase's paths changed besides `Cargo.lock` (T024) and this feature's review directory.

## Test quality

- Red: `red-phase.log` at `669b66bb` (exit 1) shows `pathext` 9/9, `reap_actions` 5/5 failing on assertions
  against the scaffold's neutral bodies; `tdd-check.json` counts the base run as compile-red (E0599 in `stream.rs`,
  the new `is_live`), the scaffold run exit 1 and head exit 0. Scaffold `cb0953b6` adds signatures and neutral bodies
  only, no test file.
- `git diff 669b66bb..HEAD -- crates/*/tests` is empty: no test changed after the red commit; no `#[ignore]`, skip or
  only.
- `pathext.rs` asserts both the result and the exact ordered list of candidates checked, so order, the never-bare
  rule, directory skipping, defaults, trimming and cross-directory precedence can each fail independently.
- `reap_actions.rs` spells out all 12 rows of `OsKind x leader_exited x group_alive` plus invariants.
- `stream.rs` (two cases): live before any item (stalling fake after the head); refused connection not live before
  and after its `Unavailable(ConnectRefused)` item; a 503 at open not live.
- `scenarios.rs` launches the real binary with `env_clear()` and only the two launch arguments, and judges each
  scenario through `studio-core`'s own client: malformed frame, malformed data, unknown event then the replay,
  malformed read body, read and stream sequences, misfit step (exit 1, operation named, no path), pid-and-child with
  delay (both pids, child's ppid is the stub on Linux, connection refused before the delay, served after it) and
  without delay. Scratch roots are per-test temp directories removed on drop, the pattern of the existing stub tests.
- The Windows-only runtime paths have no runnable test here; accepted gap (R1-01).

## Checks run

All on candidate `1568f91360c506a8a19594230db7fb1910452d4c` (code identical to `515b714a`), Linux x86_64, toolchain
1.98.1.

| Command | Result |
|---|---|
| `Gate: rust` (contracts/ci.md): `cargo fmt --all --check && RUSTFLAGS='-D warnings' cargo check -p studio-core --all-targets --frozen --target x86_64-pc-windows-msvc && RUSTFLAGS='-D warnings' cargo check -p studio-core --all-targets --frozen --target aarch64-apple-darwin && cargo clippy --workspace --exclude studio-desktop --all-targets --frozen -- -D warnings && cargo test --workspace --exclude studio-desktop --frozen`, in a fresh target directory | pass, exit 0: 48 test binaries, 367 passed, 0 failed, 1 ignored (the existing `latency.rs` measurement) |
| The same command first run in the shared `target/` | exit 101: `studio-stub` `tests/binary.rs` `the_default_fixtures_directory_is_the_studio_one_and_the_old_one_is_not_read` failed with "mission-status.routes.json: No such file", because the stub binary had been built in a removed temporary worktree and its baked `CARGO_MANIFEST_DIR` (`main.rs:43`) pointed there. Not a code failure: the fresh-target run above passes the same test. |
| `npm run hygiene` | pass, `hygiene: 0 finding(s)` |
| `node --test scripts/hygiene/cargo-pins.test.mjs` | pass, 21 pass, 0 fail |
| `node scripts/supply-chain/check.mjs --online` | pass, 65 crates at least 14 days old |
| `tdd-check.sh 2` | not re-run: `tdd-check.json` (status `pass`, head `515b714a`) judges the same code as this candidate |
| Windows / macOS native runtime | not run (no such runner here); accepted gap, R1-01 |

## Earlier findings

None: this is the first round of phase 2.
