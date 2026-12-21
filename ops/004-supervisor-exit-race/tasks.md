# Tasks: The supervisor's "exit wins" race holds on Linux

**Input**: [op.md](op.md), [spec.md](spec.md), [plan.md](plan.md)

**Tests**: required. Class `bug-fix`. The red test is inline (see plan.md, "Test approach"), so this phase records
`tdd-exempt.md` with kind `rust-inline`. The reproduction is still committed alone, before the fix, and shown
failing on every run.

## Format: `[ID] [P?] [Story] Description`. Each task gives its prerequisites and the exact paths it touches.

## Phase 1: The supervisor's "exit wins" race holds on Linux

**Goal**: `race` returns `Raced::Exited` for a child that has already exited, whatever else is ready (US1, FR-001 to
FR-006).

**Independent test**: the new deterministic test passes 500/500, and the existing
`a_child_that_has_exited_beats_a_ready_future` passes 1000/1000 (`--exact`).

### Tests (red) for User Story 1

- [ ] T001 [US1] Add the deterministic reproduction to the inline `tests` module of
  `crates/kitty-core/src/supervisor/mod.rs`: the helper `exited_guard_the_driver_has_not_seen()` and the tests
  `an_exit_the_driver_has_not_delivered_still_beats_a_ready_future` (spec scenarios 1 and 2) and
  `a_live_child_loses_to_a_ready_future` (scenario 3). Follow plan.md "Test approach", steps 1 to 7. Use a
  `current_thread` runtime, keep the child blocked on `read` until stdin is dropped, and wait for `Z` in `/proc`
  with no `.await` and no fixed delay. Do not change `race` or the existing tests.
  Prerequisites: none.
  Modifies: `crates/kitty-core/src/supervisor/mod.rs`.
- [ ] T002 [US1] Commit T001 alone (`test(op-001): ...`, signed off). Then run
  `.specify/extensions/story/scripts/red.sh 1 phase` on it. Expected: `red: true`, `tests_only: false`,
  `recorded: false`, and `red-phase.log` showing the deterministic test failing because the ready future won.
  Run the loop from `ops/004-supervisor-exit-race/repro/` for the new test, `--exact`, 500 runs (expected 500
  failures). Record the commit SHA, the commands and the counts, redacted, in the results file. Write
  `tdd-exempt.md` (`kind: rust-inline`, with a `reason:` that names the SHA and the counts).
  Prerequisites: T001.
  Adds: `ops/004-supervisor-exit-race/repro/results.md`,
  `ops/004-supervisor-exit-race/reviews/phase-1/tdd-exempt.md`, and `red-phase.log` in the same directory
  (written by `red.sh`).

### Implementation for User Story 1

- [ ] T003 [US1] In `race` (`crates/kitty-core/src/supervisor/mod.rs`), check `guard.try_wait()` at the top of
  every loop iteration, before the `biased` `select!`. `Ok(Some(status))` returns `Raced::Exited(Ok(status))`,
  `Err(e)` returns `Raced::Exited(Err(e))`, and `Ok(None)` falls through to the unchanged `select!`. Update the
  doc comment of `race` to say the exit is checked synchronously because the pidfd reaper reports `Pending` until
  the driver turns. Do not add any `pub` item, and do not change `ChildGuard` or `spawner`.
  Prerequisites: T002.
  Modifies: `crates/kitty-core/src/supervisor/mod.rs`.
- [ ] T004 [US1] Verify the fix and record the green evidence. Run the new test 500 times with the repro loop
  (0 failures expected) and `supervisor::tests::a_child_that_has_exited_beats_a_ready_future` 1000 times with
  `--exact` (0 failures expected). Then run `cargo fmt --check`,
  `cargo clippy --workspace --all-targets -- -D warnings` and `cargo test --workspace`. Append the counts and the
  candidate SHA, redacted, to the results file.
  Prerequisites: T003.
  Modifies: `ops/004-supervisor-exit-race/repro/results.md`.

### Documentation

- [ ] T005 [US1] Remove the "Known flake (pre-existing, not changed here)" paragraph about
  `a_child_that_has_exited_beats_a_ready_future` from `docs/ci.md` (about lines 199 to 203). Leave no reference
  to the test in that file.
  Prerequisites: T004.
  Modifies: `docs/ci.md`.

## Dependencies

T001 → T002 → T003 → T004 → T005. All tasks are sequential (no `[P]`): T001 and T003 change the same file, and
T005 only follows a green T004.
