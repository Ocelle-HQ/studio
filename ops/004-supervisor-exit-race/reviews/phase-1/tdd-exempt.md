---
kind: rust-inline
reason: race, Raced, ChildGuard and spawner::spawn_child are private or pub(crate), and the only way into race from tests/ is spawn_supervisor, whose raced futures (a TCP contract check, a timer) turn the I/O driver, so only an inline test can hold the driver still between the child's exit and the poll; a seam for tests/ would be new public surface, which an op may not add. The reproduction was committed alone at b686a9929b60da6244f373db9c89fc6ff047c586 (no change to race), red.sh reported red true (tests_only false, recorded false), and the repro loop failed 500 of 500 runs of an_exit_the_driver_has_not_delivered_still_beats_a_ready_future, all with "the ready future beat an exited child the driver had not seen".
---

# Phase 1: TDD exemption (rust-inline)

The red test for #62 lives in the inline `#[cfg(all(test, target_os = "linux"))] mod tests` of
`crates/kitty-core/src/supervisor/mod.rs`, so `red.sh` cannot record a tests-only red commit. The red evidence is
still produced: see `red-phase.log` in this directory and `ops/004-supervisor-exit-race/repro/results.md`.

- Reproduction commit: `b686a9929b60da6244f373db9c89fc6ff047c586` (helper and tests only; `race` unchanged).
- `red.sh 1 phase` on it: `red: true`, `tests_only: false`, `recorded: false`, `exit_code: 1`. The log shows
  `an_exit_the_driver_has_not_delivered_still_beats_a_ready_future` failing with "first race: the ready future beat
  an exited child the driver had not seen", and `a_live_child_loses_to_a_ready_future` passing.
- Repro loop, 500 runs, `--exact`: 500 failures, each with that message.

Why inline: see plan.md, "Test approach", "Where the test lives".
