---
phase: 1
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 50de88c042c42325f834907666cc653e43dc6d2c
head: 3540f10144e72c073bb88aedb742987f089a43d6
tdd_check: exempt
lenses: [rust-host, docs-hygiene]
---

# Phase 1 review, round 1

Tested candidate: `3540f10144e72c073bb88aedb742987f089a43d6`. The phase diff is `50de88c..3540f10`. Its Rust and docs
content is identical to the fix commit `d63b663`; the commits after it touch only `ops/`.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R1-01 | blocking | `ops/004-supervisor-exit-race/op.md:7`, `ops/004-supervisor-exit-race/approvals.md:7`, `triage/004-supervisor-exit-race.md:13` | The hygiene gate (`npm run hygiene`) fails on the candidate with 3 `private-repo-ref` findings ("reference to a former private repository"). All three lines hold the operator id that `tooling/speckit/bin/record-gate.sh` and the op record wrote (`accountable:` and the approvals `Operator` column). These lines predate the phase: none of the three files changed in `50de88c..HEAD`, and `origin/main` (`caac276`) has no match. Still, the gate is red on the tested candidate, and the docs-hygiene lens covers private references. | Make `npm run hygiene` pass on the branch. The operator id that `record-gate.sh` writes conflicts with the hygiene rule, so the orchestrator or the operator must choose the fix: an operator id the rule accepts, or an accepted exception in the rule. Do not silently rewrite `approvals.md` history. This is outside the phase-1 tasks, so the orchestrator must escalate it. |
| R1-02 | note | `crates/kitty-core/src/supervisor/mod.rs:215` | No test pins the `try_wait` check inside the loop, so the check could move before the `loop` and every test would still pass. The path where it matters (a `Retry` that wins in the same driver turn in which the child exits, before `guard.wait()` sees it) cannot be made deterministic. The `Err(e)` branch is also untested, because `try_wait` cannot be made to fail without a seam. The code matches the spec's edge cases and plan.md "Approach" by reading. | None required. |
| R1-03 | note | `ops/004-supervisor-exit-race/reviews/phase-1/red-phase.log:405`, `:801` | The red log has two node subtest failures (`cargo-pins.test.mjs` #9, `rust-toolchain.test.mjs` #5). They came from the environment: the `yaml` package was not installed, so `check-hygiene.mjs` failed closed. They were not caused by the change. After a `pnpm install --frozen-lockfile`, both files pass on the candidate (27 of 27). The red verdict does not depend on them, because the cargo failure is the intended one. | None required. Install the node packages before `red.sh` in later phases so the red log is clean. |
| R1-04 | note | `ops/004-supervisor-exit-race/tasks.md:29` | T002 still says `test(op-001): ...`, which is stale after the renumbering to 004. The actual commit `b686a99` uses `test(op-004)`. | Optional wording fix. |

## Contract fidelity

- **FR-001** (`mod.rs:208-231`): `race` calls `guard.try_wait()` at the top of every loop iteration. `Ok(Some)` maps
  to `Raced::Exited(Ok)`, `Err` maps to `Raced::Exited(Err)`, and `Ok(None)` falls through to the unchanged `biased`
  `select!`. A `Retry` takes `continue` and so passes through the check again. This matches plan.md "Approach" and
  T003.
- **FR-002**: `ChildGuard::try_wait` (`process.rs:246-252`) sets `reaped` on `Some`, just as `wait()` does
  (`process.rs:239-243`). tokio caches the status, so the second `race` in the new test gets the same code 3.
  `ChildGuard`, `finish()` and `spawner` are unchanged (`git diff 50de88c..HEAD` touches only `supervisor/mod.rs` in
  `crates/`). The call sites (`supervise` at `:402`, the poll at `:561`, the pause at `:606`) handle
  `Raced::Exited` exactly as before.
- **FR-003**: no `pub` item is added and no signature changes. All of the added code is in `race`'s body and the
  `#[cfg(all(test, target_os = "linux"))]` module.
- **FR-004**: the new tests (`:747`, `:764`) are `current_thread`. The helper (`:721-741`) drops stdin, then reads
  `/proc/<pid>/stat` through `procfs::parse_stat` until it sees `Z`, with no `.await`, under a 5 s deadline that
  fails the test, and `yield_now` between reads. There is no fixed delay.
- **FR-005**: the existing tests are byte-for-byte unchanged (the diff only adds lines in the test module).
- **FR-006**: `docs/ci.md` has 0 matches for `a_child_that_has_exited_beats_a_ready_future` (the base had 1). The
  paragraph is removed.
- The doc comment of `race` (`mod.rs:202-207`) describes the real behaviour accurately. The fix is platform-neutral.
- **rust-host lens:** the supervision semantics are kept. A live child still loses to a ready future (scenario 3,
  tested). The fix adds no new panic path. On error, `race` returns `Raced::Exited(Err)`, just as a failed `wait()`
  does.

## Test quality

- **TDD check:** `exempt` with kind `rust-inline`. I reran `tdd-check.sh 1` because the committed `tdd-check.json`
  named head `4fbeb94`. Its output for head `3540f10` is committed with this review. The exemption is justified:
  `race`, `Raced`, `ChildGuard` and `spawn_child` are private or `pub(crate)` (`supervisor/mod.rs:15-16`).
  `SupervisorConfig`'s injectable `Sleeper` is used only for the backoff (`:435`), not inside `race`. From `tests/`,
  `race` is only ever handed a TCP contract check or a `tokio::time::sleep`. At most, a `tests/` test could hit the
  window by chance, never on every run as FR-004 demands. The red evidence was still produced, with the test
  committed alone before the fix.
- **Red for the right reason:** at `b686a99`, `red-phase.log:1538-1551` shows only the new test failing, with
  "first race: the ready future beat an exited child the driver had not seen". The live-child test and the existing
  tests pass. I reproduced this myself on an extracted copy of `b686a99`: 500 of 500 loop runs failed, and in 100
  further runs all 100 printed that exact message.
- **No weakening:** `git diff b686a99..HEAD -- crates` changes only `race` and its doc comment. The tests are as
  committed red.
- **Assertions:** every `Raced` variant is matched explicitly, and the unexpected ones panic with a message that
  names them. The exit code is asserted. There are no conditional assertions, `#[ignore]`, or swallowed errors.
- **Scenario coverage:** scenarios 1 and 2 are covered by `an_exit_the_driver_has_not_delivered_still_beats_a_ready_future`,
  scenario 3 by `a_live_child_loses_to_a_ready_future`, and scenario 4 by the existing
  `a_child_that_has_exited_beats_a_ready_future`. For the edge cases (the `Err` branch and the re-check after `Retry`),
  see R1-02.
- There is no `scaffold.sha`.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | 3540f10 | `exempt`, `rust-inline`, no problems |
| `cargo fmt --all --check` | 3540f10 | pass |
| `cargo clippy --workspace --all-targets --locked --offline -- -D warnings` | 3540f10 | pass |
| `cargo test --workspace --locked --offline` | 3540f10 | pass: kitty-core lib 61 passed; `tests/supervision.rs` 28 passed; no failures. `tests/latency.rs` has 1 ignored test, an existing one that this phase did not change |
| `repro/loop.sh -n 500 supervisor::tests::an_exit_the_driver_has_not_delivered_still_beats_a_ready_future` | 3540f10 | `failures=0` of 500 |
| `repro/loop.sh -n 500 supervisor::tests::a_live_child_loses_to_a_ready_future` | 3540f10 | `failures=0` of 500 |
| `repro/loop.sh -n 1000 supervisor::tests::a_child_that_has_exited_beats_a_ready_future` | 3540f10 | `failures=0` of 1000 |
| `repro/loop.sh -n 1000 -l 4 supervisor::tests::a_child_that_has_exited_beats_a_ready_future` | 3540f10 | `failures=0` of 1000 (4 CPU hogs) |
| `repro/loop.sh -n 500 supervisor::tests::an_exit_the_driver_has_not_delivered_still_beats_a_ready_future` on an extracted copy of the red commit | b686a99 | `failures=500` of 500 (red confirmed) |
| `npm run hygiene` (after `pnpm install --frozen-lockfile --ignore-scripts`) | 3540f10 | **fail**: sync-check ok, then 3 `private-repo-ref` findings (R1-01) |
| `node --test scripts/hygiene/cargo-pins.test.mjs scripts/hygiene/rust-toolchain.test.mjs` | 3540f10 | pass, 27 of 27 (after the install; without it, 2 fail closed, see R1-03) |
| `npm run hygiene` on the base `50de88c` | 50de88c | not run: the extracted snapshot has no git metadata, so the gate fails closed. File history shows that the three flagged lines predate base |
| `node --test` over the whole script suites | 3540f10 | not run: this phase changes no script |

## Earlier findings

None. This is round 1.
