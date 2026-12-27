# Plan: The supervisor's "exit wins" race holds on Linux

**Op**: [op.md](op.md) | **Spec**: [spec.md](spec.md) | **Class**: bug-fix | **Semver**: patch

## Summary

Before each `select!` in `race`, check synchronously whether the child has exited (`guard.try_wait()`), so the exit
no longer depends on the I/O driver having delivered the pidfd readiness. Prove the defect first with a
deterministic inline reproduction, committed on its own, and then retire the "Known flake" note in `docs/ci.md`.

## Files to change

| Path | Change |
|---|---|
| `crates/kitty-core/src/supervisor/mod.rs` | `race`: a `try_wait()` check at the top of each loop iteration, and its doc comment. Inline `tests` module: a new helper and a new deterministic test. Existing tests unchanged. |
| `docs/ci.md` | Remove the "Known flake (pre-existing, not changed here)" paragraph (around lines 199 to 203). |
| `ops/004-supervisor-exit-race/reviews/phase-1/tdd-exempt.md` | New: `kind: rust-inline`, with the reason. |
| `ops/004-supervisor-exit-race/repro/results.md` | New: the loop results before and after the fix (redacted). |

No other file changes. `race_commands` has no child, so the assumption does not apply to it. `exit_beats_match` and
`foreign_listener` already use `try_wait()`. No other `biased` select in the workspace races a child's exit.
`process.rs` (`ChildGuard`) and `spawner.rs` are not changed.

## Approach

In `race`, at the start of every loop iteration (so it runs again after a `Retry`):

- `guard.try_wait()` returning `Ok(Some(status))` returns `Raced::Exited(Ok(status))`;
- `Err(e)` returns `Raced::Exited(Err(e))`;
- `Ok(None)` falls through to the existing `biased` `select!`, which stays as it is. It still catches an exit that
  happens while the select is pending.

Reaping semantics (FR-002): `ChildGuard::try_wait` sets `reaped`. tokio's `Child::try_wait` caches the status
(`FusedChild::Done`) and disarms `kill_on_drop`, which is exactly what the `wait()` path does today. So later calls
to `race`, `wait`, `stop` or `finish` behave the same, and `finish` sends its single post-reap SIGKILL. The cost is
one non-blocking `waitid` per loop iteration. The fix is platform-neutral, because `try_wait` exists on every
platform.

## Test approach (red first)

**Where the test lives.** `race`, `Raced`, `ChildGuard` and `spawner::spawn_child` are private or `pub(crate)`. Code
in `tests/` reaches `race` only through `spawn_supervisor`. There, the futures raced against the exit are a contract
check over TCP and a timer, and both turn the driver, so no test from `tests/` can hold the driver still between the
exit and the poll. A seam for `tests/` would be new public surface, which an op may not add. The test therefore goes
in the existing `#[cfg(all(test, target_os = "linux"))] mod tests`, and the phase records
`ops/004-supervisor-exit-race/reviews/phase-1/tdd-exempt.md` with `kind: rust-inline` and this reason.

**The reproduction must be deterministic** (fail on every run before the fix, no sleep for timing):

1. Use a `current_thread` runtime (`#[tokio::test(flavor = "current_thread")]`, stated explicitly), so no other
   worker can turn the driver.
2. Build `sh -c 'read _; exit 3'` with `stdin` piped and `stdout`/`stderr` null, so `ChildGuard::new` starts no
   drain tasks. Spawn it with `spawner::spawn_child(&Handle::current(), command).await`. The child is blocked on
   `read`, so it cannot exit while that await parks the driver. A child that exits on its own (`sh -c 'exit 3'`)
   reproduced only 49 of 51 times for this reason.
3. Take the child's stdin and drop it. The child reads EOF and exits.
4. Wait for the leader's state to become `Z` in `/proc/<pid>/stat`, synchronously and with no `.await`: a loop over
   `std::fs::read_to_string` with a 5 s deadline that fails the test. `process::procfs::parse_stat` can parse the
   line. The loop waits on the state, not on a delay; a `std::thread::yield_now()` between reads is fine.
5. Wrap the child in `ChildGuard::new(child, OutputCapture::new().begin_child())` and call
   `race(&mut guard, &mut rx, std::future::ready(())).await` with nothing awaited between steps 3 and 5.
6. Assert `Raced::Exited(Ok(status))` with `status.code() == Some(3)`. Every other variant fails with a message
   naming it ("the ready future beat an exited child the driver had not seen").
7. Call `race` a second time on the same guard and assert the same status (spec scenario 2).

Spec scenario 3 (a live child still loses to a ready future) is covered by a second small test in the same module.
It uses the same helper up to step 2 (stdin kept open), asserts `Raced::Done(())`, then drops stdin and lets the
guard go.

Suggested names: helper `exited_guard_the_driver_has_not_seen()`, tests
`an_exit_the_driver_has_not_delivered_still_beats_a_ready_future` and `a_live_child_loses_to_a_ready_future`.

**Red evidence.**
- Commit the new helper and tests alone, with no change to `race`. Then run
  `.specify/extensions/story/scripts/red.sh 1 phase` on that commit. It reports `tests_only: false` (inline Rust is
  source) and `recorded: false`, and it should report `red: true`. Its log `reviews/phase-1/red-phase.log` must
  show the deterministic test failing with the message from step 6, and the live-child test passing.
- Then run the failure-rate loop from `ops/004-supervisor-exit-race/repro/` (added separately by the orchestrator)
  for the new test, `--exact`, 500 runs. The expected result is 500 failures.
- Record the commit SHA, the command and the counts in `ops/004-supervisor-exit-race/repro/results.md`, and name
  that SHA in `tdd-exempt.md`.

**Green evidence.** After the fix, on the tested candidate:
- the new test passes 500 of 500 loop runs;
- `supervisor::tests::a_child_that_has_exited_beats_a_ready_future` passes 1000 of 1000 (`--exact`);
- `cargo fmt --check`, `cargo clippy --workspace --all-targets -- -D warnings` and `cargo test --workspace` pass.

Append these results to `repro/results.md`, redacted with `tooling/speckit/bin/redact-sandbox-paths.sh`.

## Constitution Check

| Principle | Status |
|---|---|
| I, III, IV, V, VI | Not touched: no screens, contracts, UI or names. |
| II. Host and app boundaries | Pass. The change stays inside `crates/kitty-core`. Not architectural. |
| VII. Public-repo hygiene | Pass. Logs and results are redacted before commit. No absolute paths in the repository. |
| VIII. Test-first | Pass with the `rust-inline` exemption (allowed for `bug-fix`). The red test is still committed alone, before the fix, and shown failing on every run. The reviewer judges the exemption against the reason above. |
| IX. Independent review | Bug-fix review depth. The operator merges. |
| X. Commits | Signed off and conventional. CI checks are not skipped or retried. |

No new public surface and no design decision were found, so this stays an op.

## Merge of main before Phase 1

Operator directive (2026-12-21, relayed by the orchestrator): the lane merged `origin/main` into this branch at
1eb559e (a merge, not a rebase, run by the lane itself outside any delegated step) before `base.sh 1`, to bring in
#64's session settings. Every phase fold and the landing fold (`/ocelle-land` step 7) start at
`reviews/phase-1/base.sha` (or a later remap commit), never at the PR base, because `fold-history.sh` refuses a range
that holds a merge commit.
