# Op 004 loop results

Machine: a 4-CPU Linux container. Every command runs from the repository root. The loop is
`ops/004-supervisor-exit-race/repro/loop.sh`; it builds the `kitty-core` lib tests once and runs one test alone
(`--exact`) N times.

## Red: the reproduction without the fix

Commit `b686a9929b60da6244f373db9c89fc6ff047c586` (`test(op-004): phase 1 red ...`): the new helper and tests only,
`race` unchanged.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/red.sh 1 phase` | `red: true`, `tests_only: false`, `recorded: false`, `exit_code: 1` (log: `reviews/phase-1/red-phase.log`) |
| `bash ops/004-supervisor-exit-race/repro/loop.sh -n 500 supervisor::tests::an_exit_the_driver_has_not_delivered_still_beats_a_ready_future` | `runs=500 hogs=0 failures=500` |
| The same test binary, 500 runs `--exact`, counting output that holds "first race: the ready future beat an exited child the driver had not seen" | 500 of 500 |

In `red-phase.log`, `a_live_child_loses_to_a_ready_future` passes (scenario 3 holds before the fix too) and the
module's existing tests pass.

## Green: after the fix

Tested candidate: commit `d63b66318f68ae12e1955ec9d8e488c8b781a5c5` (`fix(op-004): phase 1 ...`): `race` checks
`guard.try_wait()` before every `select!`, and the `docs/ci.md` note is removed.

| Command | Result |
|---|---|
| `bash ops/004-supervisor-exit-race/repro/loop.sh -n 500 supervisor::tests::an_exit_the_driver_has_not_delivered_still_beats_a_ready_future` | `runs=500 hogs=0 failures=0` |
| `bash ops/004-supervisor-exit-race/repro/loop.sh -n 1000 supervisor::tests::a_child_that_has_exited_beats_a_ready_future` | `runs=1000 hogs=0 failures=0` (before: 5/1000) |
| `bash ops/004-supervisor-exit-race/repro/loop.sh -n 1000 -l 4 supervisor::tests::a_child_that_has_exited_beats_a_ready_future` | `runs=1000 hogs=4 failures=0` (before: 3/1000) |
| `cargo fmt --check` | pass |
| `cargo clippy --workspace --all-targets --locked --offline -- -D warnings` | pass |
| `cargo test --workspace --locked --offline` | pass (`kitty-core` lib: 61 passed; `tests/supervision.rs`: 28 passed; no failures) |
