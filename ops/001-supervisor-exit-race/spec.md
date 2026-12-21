# Spec: The supervisor's "exit wins" race holds on Linux

**Op**: [op.md](op.md) (triage 004, closes #62) | **Class**: bug-fix | **Semver**: patch

## Intent

When a supervised child has already exited, the supervisor must treat it as exited, every time. That holds whatever
else is ready at the same moment (a contract answer, the end of a poll pause, a command) and whether or not the async
runtime has delivered the exit notification yet. Today, on Linux, a ready future can win against an exited child.
This happens 5 times in 1000 runs of the unit test, and twice it turned `main` red in CI.

## User Story 1: An exited child always wins the race (Priority: P1)

As the operator of a Studio host, I want the supervisor to report a child that has died as exited. It must never
act on an answer or a timer that happened to be ready at the same time. Crash causes, restart decisions and CI
results then do not depend on scheduler timing.

**Independent test**: the deterministic reproduction test in the supervisor's inline test module (plan.md), run in
a loop with the script under `ops/001-supervisor-exit-race/repro/`.

### Acceptance scenarios

1. **Given** a child that has exited (a zombie that nothing has waited for) and whose exit the runtime's I/O driver
   has not yet delivered, **When** `race` runs with a future that is already ready, **Then** it returns
   `Raced::Exited` with the child's exit status (code 3). It never returns `Raced::Done`.
2. **Given** the same child after the first scenario, **When** `race` runs again, **Then** it again returns
   `Raced::Exited` with the same status. The child is reaped once, and the status is the one that was cached.
3. **Given** a child that has not exited, **When** `race` runs with a ready future, **Then** it returns
   `Raced::Done`, as today. The fix does not make a live child look exited.
4. **Given** an exited child whose readiness the driver *has* delivered (the existing test), **When** `race` runs
   twenty times with a ready future, **Then** every round returns `Raced::Exited` with code 3, in 1000 of 1000
   isolated runs.

### Edge cases

- `try_wait` returns an error: `race` returns `Raced::Exited(Err(e))`, as a failed `wait()` does today.
- A `Retry` command makes `race` loop. The exit check runs again before each `select!`, not only on entry.
- On macOS and Windows, tokio does not use the pidfd reaper. The fix relies on no Linux-only behaviour. CI runs
  Linux only, and the reproduction test is Linux-only (it reads `/proc`), like the module's existing tests.

## Requirements

- **FR-001**: `race` returns `Raced::Exited` whenever the child's leader has exited when `race` starts, or when its
  loop comes round again. This holds whatever other branch is ready and whether or not the runtime has delivered
  the exit.
- **FR-002**: `ChildGuard`'s reaping semantics do not change. The exit status is read once and then served from
  tokio's cache. `reaped` is set by the same path that reads the status. `finish()` still sends exactly one
  post-reap SIGKILL to the group.
- **FR-003**: No new public surface. No `pub` or `#[doc(hidden)] pub` item is added, and no signature changes.
- **FR-004**: A deterministic reproduction test fails on every run without the fix. It uses a `current_thread`
  runtime and does not await between the child's exit and the call to `race`. It waits for the child's state, never
  for a fixed delay.
- **FR-005**: The existing tests in `crates/kitty-core/src/supervisor/mod.rs` stay as they are and pass.
- **FR-006**: The "Known flake" paragraph about this test is removed from `docs/ci.md`.

## Out of scope

Every #31 item (triage 006), the crate rename (#6, triage 005), #27 (triage 007), and changes to `exited_guard()`.

## Success criteria

- **SC-001**: Reproduction test: 500/500 failures on the reproduction commit, 0/500 failures after the fix.
- **SC-002**: Original test: 0/1000 failures after the fix (before: 5/1000 idle, 3/1000 under load).
- **SC-003**: The rust gate and its proof legs pass with no retry.
