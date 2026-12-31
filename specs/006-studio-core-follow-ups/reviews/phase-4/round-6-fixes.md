# Phase 4, review round 6: fixes

Review: `round-6.md` (operator round, landing fold, changes_requested). After the merge of `origin/main` (d84583ed),
`mission_status_health` had no arm for `DegradedReason::SupervisorPanicked` and the crate did not compile (E0004).
The operator chose option A; planner-pim added FR-019 to `spec.md` and T054 to `tasks.md` in a6ea8f23. T054 is
ticked. `spec.md`, `plan.md`, `specs/030-tool-vocabulary/` and the Rust and TypeScript vocabularies and fixtures are
unchanged.

Commits: 8f91d389 (scaffold), d8138d9c (red, recorded as `fix-6`), a2abdc73 (fix). Tested candidate: a2abdc73.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| OP-05 | fixed: option A, a named `DegradedReason::SupervisorPanicked` arm returning (`Unavailable`, `Some(Crashing)`) in every `SupervisionState`, no wildcard arm; doc comments cite FR-019 beside FR-016 and Studio #217 as the follow-up | `supervisor_panicked_is_unavailable_crashing_in_any_state`, plus the variant in `reasons()` and `expected()` of the combination tests (d8138d9c, `red-fix-6.log`) | `crates/studio-core/src/settings/health.rs` (a2abdc73), `crates/studio-core/tests/settings_health.rs` (d8138d9c) |

## Why a scaffold commit first

At d84583ed the library does not compile, so a red test on its own fails the build, not an assertion. The runner does
not count that as red: `story-test.sh` maps a cargo build error to exit 2 (its header, cargo suite), and `red.sh`
records a commit only when the test command exits 1 (`red=false` otherwise). So the red commit could not be recorded
straight on the merge.

8f91d389 (`chore(006): phase 4 review round 6 scaffold`, the subject form of the phase's scaffold 9fda09c2) adds only
the named arm with an `unimplemented!("OP-05: the FR-019 row for a supervisor panic")` body. I chose
`unimplemented!` over a deliberately wrong value. Both give a test failure (exit 1), so the runner treats them the
same. `unimplemented!` is the convention this phase's scaffold already uses (9fda09c2), it cannot be mistaken for a
real mapping, and the red log shows the panic at the scaffold line, which names OP-05. A wrong value would have looked
like a plausible answer. The scaffold changes no test file. It is not recorded with `scaffold.sh`: that script allows
one scaffold per phase, before the first red commit, and `scaffold.sha` already holds 9fda09c2, so that file is
unchanged.

## The red commit

d8138d9c changes only `crates/studio-core/tests/settings_health.rs`:

- a new test, `supervisor_panicked_is_unavailable_crashing_in_any_state`, that expects (`Unavailable`,
  `Some(Crashing)`) for all five states;
- `SupervisorPanicked` added to `reasons()` and to the expected table, so the combination tests cover 30
  combinations, not 25;
- the two `ServiceEndpoint::loopback(..)` calls now end with `.expect("a non-zero port")`. After the merge,
  `loopback` returns a `Result` (this mission's phase 2 change, 40d783c1), so without this the test file does not
  compile even after the scaffold. This is part of the same merge gap, and it changes no assertion.

`red.sh 4 fix-6` reported `"tests_only":true,"red":true,"recorded":true,"exit_code":1`. In `red-fix-6.log` the cargo
suite exits 1 with one failing binary, `crates/studio-core/tests/settings_health.rs`. Its three failing tests (the new
row and the two combination tests) panic at the scaffold's `unimplemented!`, and the other 7 tests pass. Every other
suite exits 0.

## Evidence

All run at a2abdc73 with fresh target directories under the scratchpad (`CARGO_TARGET_DIR` and
`STORY_CARGO_TARGET_DIR` both set):

- `evidence-round-6-fmt.log`: `cargo fmt --all --check`, exit 0.
- `evidence-round-6-clippy.log`: `cargo clippy --workspace --all-targets --frozen -- -D warnings`, exit 0.
- `evidence-round-6-test.log`: `cargo build -p studio-core --examples --frozen`, then `cargo test --workspace
  --frozen`. 43 test result lines, 0 failed, exit 0.
- `evidence-round-6-lint.log`: `pnpm lint`, exit 0.
- `evidence-round-6-hygiene.log`: `npm run hygiene`, sync-check in sync, 0 findings, exit 0.
