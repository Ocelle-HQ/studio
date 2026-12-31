# Phase 3 evidence: robustness

Phase base: 6907b9e6. Operator decision D2 applies throughout: `SupervisorConfig` gains no field, the hooks reach the
machine through the hidden `spawn_supervisor_with_hooks`, and no existing test file or `SupervisorConfig` literal
changes (`src/facade.rs` included).

Scaffold commit: ba1759ae (`scaffold.sh 3` reported `recorded: true`, `tests_touched: false`). It changes only
`crates/studio-core/src/supervisor/mod.rs`: `#[doc(hidden)] pub struct SupervisorHooks` (`Clone`; `ownership_probe`,
`spawn_fault`) with `impl Default` (the procfs scan on Linux, `None` elsewhere; no injected spawn fault), and
`#[doc(hidden)] pub fn spawn_supervisor_with_hooks(config, hooks, sink, runtime)`. Its body drops `hooks` and returns
`spawn_supervisor(config, sink, runtime)`.

Red commit: a91a3ee5 (tests only; `red.sh 3 phase` reported `tests_only: true`, `red: true`, `recorded: true`, exit 1).
It adds four new binaries and edits no existing test file. Each imports `spawn_supervisor_with_hooks` and
`SupervisorHooks` with `use`. Before the commit, a throwaway worktree of the phase base with the four files laid over it
was built one binary at a time (`cargo test -p studio-core --frozen --no-run --test <name>`). Each binary had exactly one
build error, E0432 at that `use`, and no other error. In `red-phase.log` all 10 new tests fail because the behaviour is
missing, none for a build or setup reason:

- `retry_drain` (1 of 1): the discovery count after `handle.stop()` is 4, not 3. The second retry of the double retry
  ran its own discovery.
- `parse_bound` (4 of 4): case 1 and case 2 get no outcome within the 2 s budget + 100 ms (the YAML retry, or
  `yaml_serde` on the flow nesting, runs on). Case 3 fails on the 129-level line, refused only by `yaml_serde`'s own
  "recursion limit exceeded" and not by the pre-pass's "nesting deeper than 128". Case 4 gets no outcome within the
  budget + 100 ms: the late parse matches and the start is ready late.
- `owner_scan_blocking` (1 of 1): the injected ownership probe never ran (the start became ready through the built-in
  scan).
- `spawn_transient` (4 of 4): the injector was never asked (`[]` against `[1, 2]` or `[1]`).

**How `parse_bound` serves its documents.** The supervisor polls the port of the process it launched, and the fake
service serves only the pinned bundle. So the test binds its own listener on `127.0.0.1:0` and clears `FD_CLOEXEC` on
it. The launched `never-ready` fake inherits the descriptor and never binds anything itself. A `PortPicker` hands out
that port. The production ownership check (`SupervisorHooks::default()`) therefore finds the listening socket in the
launched process group and treats the answers as the service's own. Every case runs on a runtime the test builds and
ends with `shutdown_background`, so a parse still running on the blocking pool (on the base, for hours) cannot hang
the test.

Green commit: d48f3859 (T027, T034 to T039; the commit body records T027's re-read of `match_verdict`, `owner_check`
and `foreign_listener` against research.md R7). Docs commit: b6dcf443 (T040, T041).

Fix commit: 8bfd2be9. The first `tdd-check.sh 3` run, at 4a94c68c, reported `pass`, but its scaffold log showed
the second input of the T035 regression failing on the scaffold. That input was a BOM, `" \r\n\t"` and then the
bundle, and the base's YAML retry refuses a tab in that position. T035 asks for a case that passes on the base, so
the fix commit drops the tab. The case still covers whitespace between the mark and the JSON. It now passes on the
phase base with the scaffold's supervisor (checked in a throwaway worktree) and at HEAD. That run's outputs were
superseded and are not committed.

After the red commit the tests changed only by addition: 71 lines added, none removed (`evidence-diffs.log`). These
are the T035 regression (`a_byte_order_mark_before_the_pinned_bundle_still_matches`), the T039 regression
(`a_busy_executable_is_still_cannot_execute`), and one `eprintln!` of the measured time in `parse_bound` and in
`owner_scan_blocking`. No red assertion changed.

Tested candidate: 8bfd2be9. Its `crates/` differs from d48f3859 only in `crates/studio-core/README.md` and in the
input of the T035 case quoted in `evidence-diffs.log`. That case has no timing assertion. The repeat runs taken at
d48f3859 therefore hold for the candidate's timing assertions, and `evidence-parse_bound-at-candidate.log` is one
`parse_bound` run at the candidate. Each log names its commit on its first line.

| Check | Log | Result |
|---|---|---|
| `cargo fmt --all --check` | `evidence-fmt.log` | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | `evidence-clippy.log` | exit 0, no warning |
| `cargo test --workspace --frozen` | `evidence-test.log` | exit 0: 277 passed, 0 failed, 1 ignored (the `host_process_for_the_parent_death_test` helper, ignored on the base too). That is phase 2's 265 plus the 12 new tests |
| `npm run hygiene` | `evidence-hygiene.log` | exit 0, 0 findings, sync-check in sync |
| `cargo build -p studio-core --examples --frozen` | `evidence-examples.log` | exit 0 (the crate has no example yet) |
| `parse_bound`, 100 runs under load (quickstart loop) | `evidence-parse_bound.log` | 100 of 100 passed (5 tests each). Worst times are in research.md R11 |
| `owner_scan_blocking`, 100 runs under load | `evidence-owner_scan_blocking.log` | 100 of 100 passed. Worst timer lateness 5.3 ms (limit 50 ms) |
| `retry_drain`, 100 runs under load | `evidence-retry_drain.log` | 100 of 100 passed |
| `spawn_transient`, 1 run | `evidence-spawn_transient.log` | 5 passed |
| `parse_bound`, 1 run at the candidate | `evidence-parse_bound-at-candidate.log` | 5 passed |
| leftover parse, admitted 4 MiB shapes, under load (not asserted) | `evidence-leftover-parse.log` | worst: flow nesting held at 128 and repeated, 5.97 s in the test profile under load (R11 records 8.86 s, the worst unloaded run, and 1.75 s in release) |
| `git diff --stat 6907b9e6 HEAD -- crates/studio-core/tests/ crates/studio-core/src/facade.rs` | `evidence-diffs.log` | only the four new files. No existing test file, no `SupervisorConfig` literal and not `src/facade.rs` changed (D2) |
| `git diff --stat 6907b9e6 HEAD -- contracts/` | `evidence-diffs.log` | empty: no contract change |

"Under load" means the full gate (`cargo test --workspace --frozen -q`) ran in a loop alongside the runs. It completed
11 iterations with no failure. The leftover-parse figures come from a measuring test that was never committed. It times
`digest_of` (worst of 5) on each admitted shape: the staircase repeated to 4 MiB, flow nesting held at 128 repeated to
4 MiB, and 128 compact levels per line repeated to 4 MiB. It ran in the test profile, unloaded and under load, and in
the release profile.

`tdd-check.sh 3` runs last, after the evidence and tick commits. Its outputs are not part of these commits.
