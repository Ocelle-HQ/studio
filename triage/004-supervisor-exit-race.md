---
triage: 004
issues: []
decision: op
class: bug-fix
areas: [rust-host, docs-hygiene]
target: "-"
in_scope: []
out_of_scope: [31, 27, 6]
semver: patch
spec_prompt: "Fix the supervisor's race so a child that has already exited always wins over a ready future on Linux (the pidfd reaper reports Pending until the I/O driver turns), proven by a deterministic red test, and retire the known-flake note in docs/ci.md; triage 004, no issue yet."
status: approved
decided_by: "human:MOES-Media"
decided_at: 2026-12-21T15:42:49Z
---
# Triage 004: the supervisor's "exit wins" race does not hold on Linux

Unit 1 of 4 in the wave 1 Rust lane. Landing order: **004 (this) → 005 → 006 → 007**.

## Issues read

- No issue exists for this defect yet. Source: the orchestrator's note for wave 1 (Rust lane), with CI runs and a
  local reproduction, checked against the code on this branch.
- Studio #31 (kitty-core follow-ups) was read to decide whether this folds into its "test hygiene" or "readiness
  race" items; it does not (see Decision).
- Studio #6 and #27 were read for collisions on `crates/kitty-core`.

Facts, verified where the repository allows:

- The test `supervisor::tests::a_child_that_has_exited_beats_a_ready_future` (inline, `crates/kitty-core/src/supervisor/mod.rs`)
  failed on `main` in CI runs 50801486381 (job 156776458343) and 50805008429 (job 156788416571), both with
  "round 0: the ready future beat the exit"; the reruns passed.
- Local reproduction reported by the orchestrator: 5 of 1000 isolated runs fail idle, 3 of 1000 under four CPU hogs.
- `docs/ci.md` already records it as a "Known flake (pre-existing)" that "needs a fix in `crates/kitty-core/src/supervisor`"
  and must not be skipped or retried in CI; a failure in the rust gate's third planted run turns the proof leg red.
- Cause: tokio is pinned at `=1.54.1`. On Linux `tokio::process` waits through a pidfd reaper whose poll returns
  `Pending` until the I/O driver has delivered the pidfd's readiness. `race` (`supervisor/mod.rs`) relies on
  `tokio::select! { biased; exit = guard.wait() => ..., ..., done = &mut fut => ... }`; `biased` orders the polls, but
  an exited child whose readiness the driver has not yet delivered polls `Pending`, so a ready `fut` wins.
- A scratch test (not committed) in which the child exits and the runtime never turns its driver makes `race` return
  the ready future 500 of 500 times; with a synchronous `guard.try_wait()` checked before the `select!` it passes
  500/500 and the original test 1000/1000. `exit_beats_match` and `match_verdict` in the same module already use
  `try_wait()` and are not affected.

## Related work found

| Ref | Kind | Relation | Reason |
|---|---|---|---|
| `supervisor/mod.rs` `race` | production code | defect site | Called at three sites in the supervisor (start wait, readiness polling, restart pause); the "exit wins" guarantee is a production property, not only a test property. |
| `docs/ci.md` "Known flake" | docs | to update | The paragraph describes this flake and asks for exactly this fix. |
| Studio #31 | issue (open) | related, not folded | Its "Readiness race" item asks for an *integration* test of the readiness race; its "test hygiene" items are about scratch dirs, the fake service and logs. Neither is this production defect. |
| Studio #6 (crate rename) | issue (open) | ordering | The rename (triage 005) moves `crates/kitty-core`; this fix lands first so the two never touch the same files at once. |
| Studio #27 | issue (open) | none | Workspace-level checks; no overlap with the supervisor. |
| `kitty-specs/kitty-core-01M50D10` | history | origin | The kitty-core mission introduced `race` with `biased;` for its review finding N2. |

## Decision and class

**op, class `bug-fix`.** One local defect with a clear expected behaviour (an exited child wins over every other
ready branch, on every platform), no new public surface and no design question; small enough for one phase. It is
its own unit rather than a fold into #31: #31 is a multi-item mission (triage 006) that lands after the rename, while
this defect turns `main` red today and would turn the rename's own CI red too.

Areas: `rust-host` (supervision in `crates/kitty-core`), `docs-hygiene` (the `docs/ci.md` note).

TDD note for op setup: the existing test is an inline `#[cfg(test)]` module and `race` is private. Either the red
test goes in `tests/` through a test seam, or the phase records `tdd-exempt.md` with kind `rust-inline` (constitution
VIII); in both cases the red test must fail deterministically (for example a runtime whose driver is not turned after
the child exits), not one run in two hundred.

## Scope

In scope:

- `race` in `crates/kitty-core/src/supervisor/mod.rs` honours "exit wins" when the child has already exited, for
  example by a synchronous `try_wait()` before each `select!`; review whether `race_commands` or any other `biased`
  select relies on the same assumption.
- A deterministic test that fails without the fix; the existing twenty-round test stays.
- `docs/ci.md`: remove or rewrite the "Known flake" paragraph once the fix is green.

Out of scope: every #31 item (triage 006), the crate rename (triage 005), #27 (triage 007).

Cross-record order: **004 lands first.** Triage 005 (crate rename) starts from `main` after 004 is merged, because
both touch `crates/kitty-core` and a green rust gate (with its proof legs) is needed for the rename's own CI.

## Risks and open questions

- There is no GitHub issue for this defect. The operator may want one opened for traceability (triage does not touch
  GitHub state).
- macOS and Windows do not use the pidfd reaper; the fix should not assume Linux-only behaviour, and CI runs only
  Linux.
- A fix that adds `try_wait()` must keep the reaping semantics of `ChildGuard` (the exit status is read once, the
  zombie is reaped exactly once).
