# Phase 1 evidence: host-facing API

Scaffold commit: d217a911 (`scaffold.sh 1` reported `recorded: true`, `tests_touched: false`): `RouteMatch`,
`classify` (`unimplemented!`), the hidden `routes::all_operations` (empty iterator) and the unused
`DegradedReason::SupervisorPanicked`.

Red commit: 6a25c983 (tests only; `red.sh 1 phase` reported `tests_only: true`, `red: true`, `recorded: true`, exit 1).
In `red-phase.log` all 11 new tests fail because the behaviour is missing, none for a build or setup reason:

- `routes_classify` (8 of 8): `not implemented: classify` (four tests), and the table assertions on the empty
  `all_operations` (entry count 0, not 10, in three tests; zero built targets checked, not 108).
- `panic_status` (3 of 3): both panic tests time out waiting for a terminal status (the status freezes at the last
  `Starting`: generation 1 in the `Discovery` case, generation 2 in the `PortPicker` case), and the hint of
  `Stopped` + `SupervisorPanicked` is `None`, not `degraded: service-missing`.

Every other test passed in the red run (245 passed, 1 ignored: the pre-existing `host_process_for_the_parent_death_test`
helper, which its test runs as a child process).

Tested candidate: ece4f6e2 (`feat(006-studio-core-follow-ups): phase 1 — host-facing API`). Each log below names it on
its first line.

| Check | Log | Result |
|---|---|---|
| `cargo fmt --all --check` | `evidence-fmt.log` | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | `evidence-clippy.log` | exit 0, no warning |
| `cargo test --workspace --frozen` | `evidence-test.log` | exit 0: 256 passed, 0 failed, 1 ignored (the base 245 + 11 new) |
| `npm run hygiene` | `evidence-hygiene.log` | exit 0, 0 findings |
| `cargo build -p studio-core --examples --frozen` | `evidence-examples.log` | exit 0 (the crate has no example yet; the fake service moves to one in phase 4) |
| `routes_classify`, 1 run (quickstart loop) | `evidence-routes_classify.log` | 8 passed |
| `panic_status`, 100 runs under load (quickstart loop, `--nocapture` added to keep the timing lines) | `evidence-panic_status.log` | 100 of 100 runs passed, no `FAIL` |

Load for the `panic_status` loop: `cargo test --workspace --frozen -q` looped in a second process for the whole run
(two full gates, both green), as quickstart.md asks.

**SC-002 timing (T012, research.md R11)**: 200 samples (two per run). Worst case 92.4 ms, median 37.3 ms, against the
1 s bound. The `Discovery` case is timed from `Core::start` (the panic is the first thing the task does), the
`PortPicker` case from the moment of the panic. Two timing lines in the log are split by the other test's output
(the two tests of the binary run in parallel); the values are still all there.

`tdd-check.sh 1` runs last, on the final head, after this commit.
