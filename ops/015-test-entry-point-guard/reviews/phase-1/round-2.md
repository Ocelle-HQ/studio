---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: c62825cf1ae66a91304b1a2b2003bde6f223760b
head: 36ff4dab84dc0be5b97db1a82f0a43e1deea76c5
tdd_check: fail
lenses: [security, ci-perf]
---

# Phase 1 review, round 2

Candidate: `36ff4dab84dc0be5b97db1a82f0a43e1deea76c5`. Base: `c62825c`. Red commit: `eb94f5b`. Class `bounded-op`,
lenses security and ci-perf. Since round 1 (candidate `c515f07`), the only change outside `reviews/phase-1/` is
`ops/015-test-entry-point-guard/evidence/test-scripts.md` (`9a9e832`). The code under review
(`scripts/hygiene/entry-points.test.mjs`, `scripts/hygiene/index.js`) is unchanged since round 1.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | ops/015-test-entry-point-guard/reviews/phase-1/tdd-check.json | This is R1-01, still open. The committed `tdd-check.json` had head `0d6d5be`, not HEAD, so I ran `tdd-check.sh 1` again on the candidate. Result: `status: fail`, problem `tests fail at HEAD (exit 1)`. `check-head.log` shows the same three environmental failures as in round 1: `cargo-pins.test.mjs` test 9 (line 405), `operator-id.test.mjs` test 6 (line 717) and `rust-toolchain.test.mjs` test 5 (line 986). None of these files changed in this phase. They fail in the tdd-check worktree because it has no `node_modules`, so the spawned `check-hygiene.mjs` cannot load `yaml` (#63). All three pass in the main checkout, which has its dependencies installed. Round-1-fixes disputes R1-01 and escalates it to the orchestrator. I found no written operator acceptance of this gap. `approvals.md` holds only the op-gate approval (`e54c3ac`), and neither the triage record nor the op files contain an acceptance. A `fail` stays blocking, and `verdict.sh` does not allow approval with `tdd_check: fail`. | The same as R1-01. Either the operator accepts this environmental gap for phase 1 in writing (for example a recorded gate decision), and the next review cites it, or #63 is fixed so the tdd-check worktree can run these three files (or skips them as it skips `hygiene.test.mjs`), then `tdd-check.sh 1` is run again. This op's code needs no change. |

## Contract fidelity

No code changed since round 1. The mapping in round 1 still holds, and I checked it again on this candidate:
FR-001 to FR-004 in `scripts/hygiene/entry-points.test.mjs`, FR-005 in `scripts/hygiene/index.js` (the three
`void import` lines and the header sentence; `git diff eb94f5b..HEAD -- scripts/ package.json .github` shows only
`scripts/hygiene/index.js`, +4 lines). FR-006 still holds: `git diff --name-only c62825c..HEAD` touches no file in
`package.json`, `.github/`, `scripts/gate-proof/`, `scripts/vendor/`, `scripts/hygiene/rules.mjs` or
`scripts/check-hygiene.mjs`. `tasks.md` has T001 to T004 ticked, and their work is present. I ran no new boundary
cases, because the guard did not change. The round-1 cases (missing, dead, stray, commented-out and own-dir-removed)
remain valid, and so does note R1-03 on deliberate evasion. Both sides left R1-03 as a note, and it is not repeated as
a finding.

## Lenses

- **security**: no change since round 1. The guard reads only `package.json` and the listed directories, uses only
  Node built-ins, spawns nothing and writes nothing. The corrected evidence and the regenerated `check-*.log` files
  contain no home, user or temporary paths (grep for `/home`, `/tmp` and `/root`: 0 hits; worktree paths appear as
  `<tmp>`).
- **ci-perf**: `pnpm test:scripts` ran three times in a row on the candidate, all stable: 323 tests, 0 failed each
  time. The directory run and the file-by-file run both count 246 tests. The CI hygiene job installs `yaml`, so the
  three tests that fail in the tdd-check worktree have their dependency in CI. No gate was skipped or weakened.

## Test quality

- `git diff eb94f5b..HEAD -- scripts/hygiene/entry-points.test.mjs` is empty: no test was weakened after red.
- In the regenerated `check-red-phase.log` (line 519) and `check-final-tests-on-base.log` (line 519), the guard's
  repository test fails for the right reason: it names exactly the three `missing:` files. In `check-head.log` it
  passes, and no `not ok` line in that log belongs to `entry-points.test.mjs`.
- Round 1 found no fault in the assertions or in scenario coverage, and that still holds: no conditional, skipped or
  mock-only assertion.
- No `scaffold.sha` exists. No `fix-1` red entry is needed, because round 1 found no behaviour defect.

## Checks run

All checks below ran in the main checkout on candidate `36ff4dab84dc0be5b97db1a82f0a43e1deea76c5`, with Node v22.24.0.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` (clean worktrees) | `status: fail`, `head_exit: 1`. Red exit 1, base exit 1. See R2-01 |
| `node --test scripts/hygiene/entry-points.test.mjs` | 10 tests, 10 pass |
| `node --test scripts/hygiene scripts/gate-proof scripts/vendor` | 246 tests, 246 pass |
| `node --test scripts/hygiene/*.test.mjs scripts/gate-proof/*.test.mjs scripts/vendor/*.test.mjs` | 246 tests, 246 pass (equal counts) |
| `pnpm test:scripts` (3 runs) | exit 0 each time, 323 tests, 323 pass, 0 fail |
| `pnpm hygiene` | exit 0, sync-check in sync, `hygiene: 0 finding(s)` |
| `pnpm test:terminology` | 13 tests, 13 pass |

Not run: I skipped none of the project's checks for the changed files. No Rust or front-end code changed, so cargo
and the front-end gates do not apply. I ran no new boundary experiments because the guard code did not change (see
Contract fidelity).

## Earlier findings

- **R1-01 (blocking): not resolved.** Round-1-fixes disputes it as environmental and escalates it for an operator
  decision. I agree that the cause is environmental. It is not a defect in this op's code. Still, the re-run
  `tdd-check.json` on this candidate is `fail`, and the repository records no written operator acceptance. It is
  carried forward as R2-01.
- R1-02 (note): resolved. In `evidence/test-scripts.md:10-16` the sentence now names `cargo-pins.test.mjs` test 9
  (line 417), `operator-id.test.mjs` test 6 (line 760), `rust-toolchain.test.mjs` test 5 (line 1029) and
  `hygiene.test.mjs` skipped (line 27). Each of these matches `red-phase.log`. The guard's failure is cited at lines
  530-541. The `not ok` is at 531, and the block runs from 530.
- R1-03 (note): no change was required, and none was made.
