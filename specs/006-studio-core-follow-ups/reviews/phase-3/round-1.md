---
phase: 3
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 6907b9e6364dff8d8900dc339d9daa25932b4283
head: ba418c3dc37dfa551e27fd07a027db7e75515044
tdd_check: pass
lenses: [rust-host, docs-hygiene]
---

# Phase 3 review, round 1

Tested candidate: 8bfd2be9. HEAD ba418c3d differs from it only under `specs/006-studio-core-follow-ups/reviews/`
(`git diff 8bfd2be9 ba418c3d` outside that directory is empty), so every check below that ran at HEAD ran on the
candidate's code. Lenses come from `node tooling/speckit/bin/review-plan.mjs phase 3` (class `feature`, stack lens
`rust-host`, area lens `docs-hygiene`; `ci-perf` dropped). Architect Andy does not apply
(`architecture-check.sh required` prints `{"applicable":false}`).

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | contract-fidelity | rust-host | crates/studio-core/src/contract.rs:325, :337, :368-372 | The nesting pre-pass is weaker than the rule in research.md R6 ("outside quoted scalars and comments, the depth ... is the sum of ... the open `[`/`{` collections"). A flow collection or compact indicator counts only when `node_start` is true, and the catch-all arm sets `node_start = false` on any other byte. A YAML document-start marker on the same line (`--- [`, `--- !!seq [`, `%YAML 1.2\n--- [`, `--- {`) leaves `node_start` false, so the flow nesting after it is never counted. Such a document reaches `yaml_serde`. Measured in a scratch crate outside the repository that calls the public `digest_of` at this HEAD: `--- ` followed by `[` up to `DOCUMENT_CAP` was admitted by the pre-pass and took 12.8 s and 20.7 s in two release runs, and 117 s in the unoptimised profile. It fails only afterwards, with `yaml_serde`'s "recursion limit exceeded". The same control without the marker (`x: ` + `[`) is refused in 2.8 ms. A UTF-8 byte-order mark at the start of the stream also hides the compact count: BOM + `- ` × 129 is not refused by the pre-pass ("not YAML (recursion limit exceeded ...)" instead of "nesting deeper than 128"). The start check stays inside the budget because of the deadline. But FR-007's pre-pass is meant to keep `yaml_serde` from running long on any admitted shape (R6 "Leftover work"), and these documents leave a blocking-pool parse 7 to 13 times longer than the bound the phase records. Every start attempt that times out leaves one more such parse. | Make the pre-pass count nesting that follows a document marker (`---` followed by content on the same line, with or without tags or anchors) and after a leading BOM, as it does at the start of a line. Land it with a red test first (a `fix-1` entry in `red-commits`): for example, `--- ` followed by `[` up to `DOCUMENT_CAP` refused as `Unparseable` "nesting deeper than 128" within budget + 100 ms, and BOM + 129 compact levels refused by the pre-pass. Re-check other prefixes that make the scan treat a node start as a plain scalar. |
| R1-02 | blocking | docs-hygiene | docs-hygiene | crates/studio-core/README.md:77-83; specs/006-studio-core-follow-ups/research.md:344 | The README "Known limits" entry and the R11 leftover-parse row give 1.75 s (release) and 8.86 s (unoptimised) as the slowest admitted 4 MiB document. R1-01 shows admitted documents that take 12.8 to 20.7 s and 117 s. Also, only the 5.97 s under-load run has a committed log (`evidence-leftover-parse.log`). The 8.86 s unloaded and the 1.75 s release figures cite a measuring test that was never committed and have no log. So the published bound is both wrong and unbacked by evidence. "At most one leftover parse per contract check" holds per check, but the text does not say that each restart under the policy can add another. | After R1-01, measure again and include the document-marker and BOM shapes. Commit the redacted measurement output for every figure the README and R11 quote (release and test profile). Correct both texts. State that restarts under the policy can each leave one leftover parse, or bound that. |
| R1-03 | blocking | test-quality | rust-host | crates/studio-core/tests/parse_bound.rs:313-331 | `case_4_a_matching_parse_that_outlives_the_budget_spends_the_budget` is flaky under load. It sets the budget to half of one in-process `digest_of` timing taken while the other `parse_bound` cases run in parallel threads. When that single measurement is inflated, the supervisor's own parse beats the budget and the start becomes `Ready`. Reproduced at HEAD with a concurrent `cargo test --workspace` loop: 1 failure in 25 runs, `case 4: expected the attempt to end as budget spent (parse 646.595378ms, budget 323.297689ms), got CoreStatus { state: Ready { .. }, .. }`, with the outcome after 310.2 ms. CI runs one gate with no retry (docs/ci.md, Known flake; R11). The recorded "100 of 100 under load" does not show that the margin is safe. | Give case 4 a margin that does not rest on one contended timing. The served document's parse must exceed the budget by construction, by a wide factor. For example: a fixed small budget and a document whose minimum parse time over several runs is several times that budget, with the positive control asserting the factor. Then repeat 100 runs under load and update R11. |
| R1-04 | note | contract-fidelity | rust-host | crates/studio-core/src/supervisor/mod.rs:696-712, :735-744 | `foreign_listener`, on the final-answer branch of `await_ready`, now goes through `probe_owner`, which races the probe against the child's exit (with `try_wait` first). A leader that exits right after a final mismatch now ends as `Attempt::Exited` (a crash, restarted under the policy) instead of `Attempt::Mismatch`, also when the group owns the listener, and off Linux, where the default probe returns `None`. The T027 note in the green commit says this branch "keeps its behaviour". On Linux the old code gave `Exited` in the same case in practice (a dead group holds no socket, so the scan said "not owned"), so the change shows up mainly off Linux. No test covers it. | Accept as the design of R7 ("the same way"), or keep the mismatch when the probe says owned or cannot tell. Correct the T027 note either way. |
| R1-05 | note | contract-fidelity | rust-host | crates/studio-core/src/supervisor/mod.rs:678-693 | `spawn_fault` numbers attempts per launch (1, then 2), while research.md R8 says "within the start". The effect is the same: a spawn error ends the start (`StartOutcome::Missing`), so a second launch only follows a successful spawn. FR-009 ("retried exactly once") is met per spawn, and the doc comment states the per-launch numbering. | None required. The data-model wording could name "within one launch". |
| R1-06 | note | test-quality | rust-host | crates/studio-core/tests/parse_bound.rs:325-329 | Under `cargo test --release`, case 4 always fails ("the parse took only 37.592047ms; too fast to set a budget below it"). The gate runs the test profile, so this is not a gate failure, but the case is tied to unoptimised builds. | Covered by the fix for R1-03 if the document is sized by construction. |
| R1-07 | note | test-quality | rust-host | crates/studio-core/tests/parse_bound.rs:364-368 | The T035 input lost its tab in 8bfd2be9 so that it still passes on the base (implementer note 1). This is acceptable: T035 is a green-step regression, not a red test, and the base's YAML retry refuses a tab there. As a result, no test covers HEAD skipping a tab between the BOM and the JSON. | None required. |
| R1-08 | note | boundary-io | rust-host | crates/studio-core/tests/parse_bound.rs:65-78, :127-183 | Implementer note 3, the fd-inheritance server, is valid. The listener is bound on 127.0.0.1. The `never-ready` fake inherits it, so the real `SupervisorHooks::default()` scan finds the socket in the launched group and the path under test is the production one. Concurrent cases in the binary also inherit each other's listeners. That is harmless, because `group_owns_listener` checks group membership, not exclusivity. Portability: Unix only (libc `fcntl`, no `#![cfg(unix)]`), but `tests/common` is already Unix only (`std::os::unix`, `flock`). Off Linux the default probe returns `None` and the match stands, so the cases still hold. | None required. |

## Contract fidelity

- **FR-006 / T036** (`supervisor/mod.rs:462-473`, `:513-532`): `publish_stopped` drains `rx` with `try_recv`, drops
  `Retry` and keeps `Stop`/`Quit` in order in `pending`. Only `stopped()` reads `pending`, first. Every
  `publish_stopped` call is followed by `stopped()` or by `Flow::Exit` (`commanded(Quit)`), so no kept command is
  stranded. The panic terminal state does not go through `publish_stopped`. The accepted drain-to-publish window
  stays as documented.
- **FR-007 / T034**: the shape rule (`contract.rs:174-191`) matches R6. The BOM is stripped only on the JSON path, and
  a JSON-led document gets no YAML retry. One deadline at `check_contract` entry covers the fetch and the parse, and
  a late parse is `Transport(Timeout)`, which `await_ready` keeps polling until `BudgetSpent`, as R6 says. The
  pre-pass is linear (each byte visited a bounded number of times; the indentation stack is amortised). I probed
  quoted scalars, comments, block scalars with and without indentation indicators, tags and anchors, `? `, tab
  separators and `key:\n  [`: each was counted or over-counted conservatively. It under-counts after a document
  marker and after a leading BOM (R1-01).
- **FR-008 / T037**: the delegation is inverted. `spawn_supervisor` calls `spawn_supervisor_with_hooks` with
  `SupervisorHooks::default()`. `match_verdict` keeps its exit guard and signature, and its unit tests are unchanged.
  The probe runs in `spawn_blocking`, raced against exit and stop/quit, and the exit is checked again
  (`exit_beats_match`) before a match is accepted. A panicked probe counts as "cannot tell". `Attempt::NotOwned`
  losing its Linux gate changes nothing off Linux, because the default probe returns `None` there. The
  `foreign_listener` branch change is in R1-04.
- **FR-009 / T038**: the injector is consulted before each real spawn, which still goes through the spawner thread.
  Exactly one immediate retry with a fresh `Command` on `ETXTBSY`/`EAGAIN`, and other errors are unchanged (R1-05).
- **D2**: `SupervisorConfig`, `src/facade.rs`, `contracts/` and every existing test file are unchanged
  (`git diff 6907b9e6 HEAD --stat` lists only the four new test files under `crates/studio-core/tests/`, with
  nothing under `contracts/` and nothing in `facade.rs`). T033 is removed as decided. Hidden items carry
  `#[doc(hidden)]`.
- **Tasks**: T027 to T032 and T034 to T042 are ticked and present. T027's re-read is in the green commit body (its
  claim about the mismatch branch is in R1-04). T040 is present but its figure is wrong (R1-02). The T041 leftover
  row is incomplete (R1-02).

## Test quality

- Red: `red-phase.log` / `check-red-phase.log` show all 10 red tests failing on assertions for missing behaviour
  (counts, probe not called, injector not asked, no outcome within the budget, the 129-level line refused only by
  `yaml_serde`). The scaffold log shows the same 10 failing and the two regressions (T035, T039) passing.
- Implementer note 2 checked independently. I took a `git archive` of 6907b9e6, laid the four new files over it and
  built each with `cargo test -p studio-core --frozen --no-run --test <name>` in a separate target. Each has exactly
  one error, E0432 at the `use` of `spawn_supervisor_with_hooks`/`SupervisorHooks`. My re-run of `tdd-check.sh 3`
  happened to show it for `owner_scan_blocking` and `spawn_transient`, because cargo stops at the first failure.
- Implementer note 6 checked: `git diff a91a3ee5 HEAD -- crates/studio-core/tests/` is 71 added lines and no removed
  line. The additions are the T035 and T039 regressions and two `eprintln!` timing lines. No assertion was loosened.
- Every acceptance item of US5 for this phase has a test: scenarios 1 (`parse_bound` 1 to 4 and the BOM regression),
  2 (`owner_scan_blocking`), 3 (`spawn_transient`, four hook cases and the real `ETXTBSY`), 4 and 7 (`retry_drain`).
  There are no `#[ignore]`, conditional assertions or assertion-free tests.
- **Bounded waits, T029 to T032**: `retry_drain` waits through `within` (statuses, stop), and `locate()` waits
  through `wait_timeout_while(HARNESS_DEADLINE)`. In `parse_bound`, `first_start` polls until budget + 100 ms, stops
  under `timeout(HARNESS_DEADLINE)`, and each case runs on its own runtime ended by `shutdown_background`, also on
  panic. `owner_scan_blocking` and `spawn_transient` use `within` for the outcome and the stop, and
  `wait_no_fakes(.., 2 s)`. All waits are bounded.
- **Flakiness**: 25 runs each at HEAD under a concurrent workspace test loop gave `owner_scan_blocking` 25/25,
  `retry_drain` 25/25, `spawn_transient` 25/25 and `parse_bound` 24/25 (case 4, R1-03). `retry_drain` does not depend
  on timing: the second retry is queued before `locate()` returns, and the count is read after `stop()`.

## Checks run

| Command | Candidate | Result |
|---|---|---|
| `cargo fmt --all --check` | ba418c3d (code of 8bfd2be9) | exit 0 |
| `cargo clippy --workspace --all-targets --frozen -- -D warnings` | ba418c3d | exit 0 |
| `cargo test --workspace --frozen` (fresh target dir) | ba418c3d | exit 0, no failure |
| `npm run hygiene` | ba418c3d | exit 0, 0 findings, sync-check in sync |
| `.specify/extensions/story/scripts/tdd-check.sh 3` (separate `STORY_CARGO_TARGET_DIR`) | ba418c3d | `pass`, `problems: []`; outputs left uncommitted in this directory for the orchestrator to commit |
| each new binary built against the phase base (`git archive 6907b9e6` plus the four files) | 6907b9e6 + tests of ba418c3d | E0432 only, in each of the four |
| `parse_bound`, `owner_scan_blocking`, `retry_drain`, `spawn_transient`, 25 runs each under load | ba418c3d | 24/25, 25/25, 25/25, 25/25 (R1-03) |
| `cargo test -p studio-core --release --test parse_bound` | ba418c3d | case 4 fails (R1-06); the other four pass |
| pre-pass boundary probe (scratch crate outside the repo calling `digest_of`, never committed) | ba418c3d | R1-01 |
| `cargo build -p studio-core --examples --frozen` | not run | the crate has no example; covered by the clippy `--all-targets` build |
| 100-run repeats | not run | my repeats are 25 runs each; the 100-run evidence is the implementer's at d48f3859 |

## Earlier findings

None: this is round 1.
