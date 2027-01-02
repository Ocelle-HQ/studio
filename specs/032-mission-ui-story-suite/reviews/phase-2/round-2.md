---
phase: 2
round: 2
reviewer: reviewer-renata
verdict: approved
base: 4a57083264b3411db3cc6e3f059b45f8566c6387
head: 268ef673903eb64cc344887ffeebe717a94caa02
tdd_check: pass
lenses: [security]
architecture_receipt: architecture-2.json
architecture_digest: sha256:08393c2c02c5f289d90399a4fdf71784ea6769146f4bf20f1cae0387ba8cab4d
---

# Phase 2 review, round 2

Scope: the whole phase, `git diff 4a570832..268ef673`. Round 1 covered everything up to `190fcd87`. This round
reads the delta `fffe68b3..268ef673` closely: red commit `9e4e34dc` (tests only), fix `ddb50a8a`
(`story-suites.mjs`, `story-test.sh`), fix note and red evidence `b73318a7`, red/green record `4019b8c4` and
architecture receipt `268ef673`. Lenses from `review-plan.mjs phase 2`: `security`. ci-perf and docs-hygiene are
dropped because no changed path matches them, and no stack lens applies. Architect Andy receipt
`architecture-2.json`: `phase-status 2` exit 0, ready, 0 blocking, 0 operator-required, nothing overruled. Its only
finding is the note ARCH-001, copied below as a note.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| ARCH-001 | note | other | architecture | specs/032-mission-ui-story-suite/data-model.md ("Run result file additions"); tooling/speckit/bin/story-test.sh:135 | (Andy) The new `files_exit` key of the node result entry is not in the documented result shape. The data-model countBase bullet still says the files are judged "when any of them gave 2", while the implementation also refuses a files part of 2 that has no file entry at 2. | (Andy) When phase 3 updates the runner docs (T037), name `files_exit` in the STORY_TEST_RESULT header line for node and in the data-model run result section, with the rule that a files part of 2 with no file at 2 is refused. |
| R2-01 | note | contract-fidelity | security | tooling/speckit/bin/story-suites.mjs:326-327 | `countBase` trusts a recorded `files_exit` of 0 or 1 even when the node entry has no file entries. Probe: `{node:{exit:2,files_exit:0,tools:{gates:{exit:2}}}}` with only `node.gates` accepted counts 1. The runner cannot produce this shape. NODE_MAP writes exit 2 for "no files ran", and GATES_MAP writes `files_exit` 2 when the node entry is missing or unreadable (story-test.sh:881-886). So the gap is only reachable with a hand-made result file. The trusted value comes from the runner itself. | None required. Optionally, refuse a `files_exit` of 0 or 1 when there are no file entries, so the judge does not depend on how the producer behaves. |

## Contract fidelity

- **R1-01 fix (plan D11, "every part that gave 2 is accepted").** The fix is in two places.
  - GATES_MAP (story-test.sh:881-886) now writes `files_exit`, the node mapper's own exit (2 when the node entry is
    missing or unreadable), beside `tools.gates`. The suite exit is still the worst of the two parts.
  - `countBase` (story-suites.mjs:298-338) treats every suite that has tools and is not in `TOOLS_ONLY`
    (`mission-shell`, `mission-ui`) as having a files part. The exit of that part is `files_exit`, else the worst
    file entry, else 2. A files part of 2 with no file entry at 2 is refused with a reason, and a tool verdict does
    not cover it. An unusable `files_exit` is refused.
- **Boundary probes.** I ran these in a scratch script outside the repository (not committed) on this candidate:
  - These cases each give 2 with the named reason: `files: {}`, no `files`, no `files` with both `node` and
    `node.gates` accepted, a non-numeric `files_exit`, a file entry with an unusable exit, a `gates` tool of `null`,
    and an unknown suite with tools only (`cargo`, which fails closed).
  - `files_exit` 1 with a file entry at 2 is judged under `node`: 2 without that verdict, 1 with it.
  - mission-shell with tools only (even with `files: {}`) is still judged per tool.
  - The one case that counts as accepted without a file entry is R2-01. The runner cannot produce it.
- **Producers and consumers agree.** `files_exit` is written only by GATES_MAP and read only by `countBase` (grep of
  `tooling/speckit/bin`). The `TOOLS_ONLY` list fails closed: a tools-only suite missing from the list is refused, so
  it is never accepted. The documented shape lags the code (ARCH-001).
- **No other change.** The delta changes no file outside the phase's `route.json` paths apart from this feature's
  review evidence. tasks.md is unchanged since round 1, and T018-T031 are ticked and present. Nothing changed in
  `.specify/` (sync-check in sync).
- **Constitution.** VII: there is no absolute, home or temporary path in the committed evidence (grep of
  `reviews/phase-2/` for `/home/`, `/root/`, `/tmp/` finds none), and hygiene reports 0 findings. VIII: the
  behavioural fix came with its own red commit (`fix-1`), and tdd-check passes. X: the five commits in the delta are
  signed off and conventional. No manifest, lockfile, workflow or pin changed.

## Test quality

- Red commit `9e4e34dc` adds tests only: 23 lines in story-test-exit.test.mjs and 43 in tdd-check.test.mjs.
  `red-fix-1.log` shows that they fail on their assertions, so the failures come from missing behaviour and not
  from setup:
  - story-test-exit 199-203: `files_exit` absent, and the "no files ran" case expected `files_exit` 2.
  - tdd-check 41-44 and 46: `countBase` gave 1 where 2 was expected.
  - tdd-check 12 (the runner's own tests under a parent flow environment) fails only because the five nested
    story-test-exit failures make it fail.
- The guard cases (a files part recorded as 0 or 1 counts 1, mission-shell per tool) pass on red and on green, as
  guards should.
- `git diff 9e4e34dc..HEAD -- tooling/speckit/test` is empty, so no test changed after its red commit. No test
  written before this round was changed (`git diff fffe68b3..9e4e34dc` only adds lines).
- The new tests assert exit codes, reasons and recorded result entries from `countBase` directly or from real
  runner invocations (GATES_MAP through `gatesRun`). There is no conditional assertion, `skip`, `only` or mock.
- They cover both shapes named in R1-01 (`files: {}` and no `files`), each also with `files_exit: 2`. A runner-side
  test shows that "no node file ran" records `files_exit` 2 with the suite at 2.
- There is no `scaffold.sha` in this phase.

## Checks run

All checks ran on candidate `268ef673903eb64cc344887ffeebe717a94caa02` (HEAD). The working tree differed only by the
evidence logs and `tdd-check.json` that the tdd-check rerun rewrote. They are committed with this review.

| Command | Candidate | Result |
|---------|-----------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 2` (rerun because the recorded `tdd-check.json` had head `b73318a7`, not HEAD) | 268ef673 | `pass`: red `phase` exit 1, red `fix-1` exit 1, final tests on base exit 1 (counted 1), head exit 0, no problems |
| `pnpm test:scripts` | 268ef673 | exit 0, 1769 pass, 0 fail |
| `pnpm test:story-flow` (worktree, fixtures, real browser) | 268ef673 | exit 0, 78 pass, 0 fail |
| `pnpm hygiene` (sync-check, then check-hygiene) | 268ef673 plus the regenerated evidence | exit 0, in sync, 0 findings |
| `tooling/speckit/bin/architecture-check.sh phase-status 2` | 268ef673 | exit 0, ready, 0 blocking, digest as bound above |
| Disposable `countBase` boundary probes (scratch script outside the repository, not committed) | 268ef673 | as described under Contract fidelity; only R2-01 accepts without a file entry |

An earlier attempt of the tdd-check rerun was stopped by my session's time limit before it finished. I removed its
two leftover worktrees, and the full rerun above replaced its partial logs. Rust checks (`cargo fmt`, `clippy`,
`cargo test`): not run, because the phase changes no Rust. The tdd-check runs included the cargo suite as part of the
shared-input selection.

## Earlier findings

- **R1-01 (blocking): resolved.**
  - Shape `files: {}`, node 2, gates 2, only `node.gates` accepted: now 2 with the reason "node: the files part gave
    2 with no file that gave 2". In round 1 it was 1.
  - Shape with no `files`: the same result.
  - Both shapes are checked by my probes and by the tdd-check.test.mjs cases at 41-44.
  - GATES_MAP keeps the files part's own exit as `files_exit` (story-test.sh:886), as the required change asked.
  - The red test exists (`red-commits` entry `fix-1 9e4e34dc`, exit 1).
- **R1-02 (note):** deferred to the operator at the phase gate (#203), as the fix note says. No change expected.
- **R1-03 (note):** deferred until #203 is fixed. No change expected.
