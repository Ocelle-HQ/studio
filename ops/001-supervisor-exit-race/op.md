---
op: 001
triage: triage/004-supervisor-exit-race.md
issues: [62]
class: bug-fix
mode_of_work: task_execution
accountable: "human:MOES-Media"
semver: patch
status: started
---

# Op 001: The supervisor's "exit wins" race holds on Linux

## Intent

This op closes GitHub issue #62 ("kitty-core supervisor: a ready future can beat a child that has already exited").
The orchestrator opened #62 after triage 004 was decided, so the triage record cannot name it; this record does.

`race` in `crates/kitty-core/src/supervisor/mod.rs` promises that the child's exit wins over every other ready
branch. On Linux it does not always: a child that has already exited can lose to a ready future. The op makes the
promise hold on every platform, proves it with a deterministic test that fails on every run before the fix, and
retires the "Known flake" note in `docs/ci.md`.

### Root cause (with evidence)

- tokio is pinned at `1.54.1` (`Cargo.lock`). On Linux, `tokio::process` waits for a child through its pidfd reaper
  (tokio `src/process/unix/pidfd_reaper.rs`, `PidfdReaperInner::poll`). That poll first asks the I/O driver whether
  the pidfd is readable (`registration().poll_read_ready`) and returns `Pending` until the driver has delivered that
  readiness. It only calls `try_wait()` after that. So `Child::wait()` stays `Pending` for a child that is already a
  zombie until the runtime has turned its I/O driver since the exit.
- `race` (`supervisor/mod.rs`, around line 203) runs
  `tokio::select! { biased; exit = guard.wait() => ..., cmd = rx.recv() => ..., done = &mut fut => ... }`.
  `biased;` only fixes the order of the polls. When `guard.wait()` polls `Pending`, a ready `fut` wins even though
  the child has exited.
- In contrast, `Child::try_wait()` (tokio `src/process/mod.rs`, around line 1413) calls `waitid` synchronously and
  caches the status (`FusedChild::Done`). `exit_beats_match` and `foreign_listener` in the same module already use
  it and are not affected.
- The test `a_child_that_has_exited_beats_a_ready_future` passes most of the time only because its helper
  `exited_guard()` waits for the zombie with `tokio::time::sleep`. That turns the driver, so the readiness has
  usually been delivered before `race` runs, but not always.

### Failure rate before the fix

- CI on `main`: runs 50801486381 (job 156776458343) and 50805008429 (job 156788416571) failed with "round 0: the
  ready future beat the exit" at `crates/kitty-core/src/supervisor/mod.rs:705`. Their reruns passed.
- Local runs, the existing test alone (`--exact`), 1000 runs each on a 4-CPU container: **5/1000 failed idle,
  3/1000 failed with four CPU-busy loops**.
- `docs/ci.md` records 2 failures in 5 rust proof legs. A failure in the leg's third planted run turns the leg red.
- A scratch prototype (not committed) made the race deterministic. The child exits only when its stdin closes, and
  the test waits for the zombie with a blocking wait, so the driver never turns. There, `race` returned the ready
  future **500/500** times. With a synchronous `guard.try_wait()` before the `select!`, it passed 500/500, and the
  original test passed 1000/1000.

## Acceptance

Each check below fails before the change.

1. **Deterministic reproduction.** A new test in the supervisor's inline test module hands `race` a child that is
   already a zombie, which the runtime's driver has not yet seen, together with `std::future::ready(())`. The test
   asserts `Raced::Exited(Ok(status))` with exit code 3. On the reproduction commit (the test without the fix), the
   test fails in **every one of 500 runs** of the loop under `ops/001-supervisor-exit-race/repro/`. After the fix
   it passes in 500 of 500. Its timing never depends on a sleep: it waits on the child's state, not on a delay.
2. **The original test is stable.** `supervisor::tests::a_child_that_has_exited_beats_a_ready_future`, unchanged,
   passes **1000 of 1000** isolated runs (`--exact`) after the fix (before: 5/1000 failed).
3. **The known-flake note is gone.** `docs/ci.md` no longer has the "Known flake (pre-existing, not changed here)"
   paragraph about this test. A grep for `a_child_that_has_exited_beats_a_ready_future` in `docs/ci.md` finds
   nothing (before: one match).
4. **Nothing else regresses.** `cargo fmt --check`, `cargo clippy -- -D warnings` and `cargo test` pass for the
   workspace on the tested candidate. The two other exit tests in the module (`an_exited_child_beats_a_match`,
   `the_exit_guard_alone_refuses_a_match_from_an_exited_child`) and `crates/kitty-core/tests/supervision.rs` pass
   unchanged.

## Constitution principles touched

- **VIII. Test-first, evidence-based acceptance.** `race`, `ChildGuard` and `spawner::spawn_child` are private or
  `pub(crate)`. The only public way to reach `race` is `spawn_supervisor`, which offers no deterministic way to
  hold the driver still while a child exits. So the red test is inline, and the phase records `tdd-exempt.md` with
  kind `rust-inline` (allowed for class `bug-fix`). A test seam reachable from `tests/` would be new public surface,
  which an op may not add. The red evidence is still recorded: the test is committed alone before the fix, and its
  failure on that commit is logged together with the 500-run loop (plan.md, "Test approach").
- **VII. Public-repository hygiene.** Logs and loop results are redacted with
  `tooling/speckit/bin/redact-sandbox-paths.sh` before they are committed.
- **IX and X.** Independent review for class `bug-fix`. Signed-off, conventional commits. No check is skipped or
  retried in CI.
- Not touched: I, III, IV, V, VI. II is respected: the change stays inside `crates/kitty-core` and moves no
  responsibility across a boundary.
