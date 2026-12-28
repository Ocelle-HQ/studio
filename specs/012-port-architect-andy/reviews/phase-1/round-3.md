---
phase: 1
round: 3
reviewer: reviewer-renata
verdict: changes_requested
base: 31f397d268e63b4d833804a8dbe194a9de9eaf94
head: a5315fca725b873891f836cfdbd2bc82f9328bed
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 1 review, round 3

Phase 1 (User Story 1, receipt validator) of `specs/012-port-architect-andy`. The class is `governance-security`, and
the lenses are `security` and `docs-hygiene` (from `review-plan.mjs current`). Change under review: `31f397d..a5315fc`.
Since round 2, these commits were added: red `af64442` (`fix-2`), fix `2e6ba0c`, fix note `e55bbbc` and the
orchestrator's red/green check `a5315fc`. Outside `reviews/phase-1/`, the round changed only
`tooling/speckit/bin/architecture-evidence.mjs` (12 lines added, 9 removed) and
`tooling/speckit/test/architecture-evidence.test.mjs` (78 lines added).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R3-01 | blocking | specs/012-port-architect-andy/reviews/phase-1/tdd-check.json | I reran `tdd-check.sh 1` at the candidate, because the committed file was for `e55bbbc`, not HEAD. It still reports `status: fail`, "tests fail at HEAD (exit 1)". In `check-head.log` the only failures are `scripts/hygiene/cargo-pins.test.mjs` #9 and `scripts/hygiene/rust-toolchain.test.mjs` #5. They need the npm package `yaml`, which the tdd-check worktree cannot see (issue #63). They also fail on the phase base and pass in the main checkout (`npm run test:scripts`, 363/363). The phase did not cause them, but no written operator acceptance of the gap is recorded. This carries R1-02 and R2-02 forward. | The operator accepts the gap in writing for this phase, or the tdd-check worktree is made able to run these suites so that the check passes. |
| R3-02 | note | tooling/speckit/bin/architecture-evidence.mjs:380-386, 398 | The R2-03 strictness is kept and now stated in the `history()` comment. A receipt that a side branch brings in through a `--no-ff` merge is refused, because it is added against the first parent. contracts/cli.md does not mention this. The flow merges `origin/main` into the feature branch (plan.md:258), so the case does not come up in the flow. | None required. |
| R3-03 | note | specs/012-port-architect-andy/tasks.md:78 | Unchanged from R2-04. The approved tasks.md text of T005 was reworded in round 1, and its digest is the execution stage's `input_digest`. | None for this phase. The operator should know this at the phase gate. |
| R3-04 | note | npm run hygiene | Unchanged from R2-05: exit 1, with the same 4 `private-repo-ref` findings in approvals.md:7-9 and triage line 13. All four are from before the phase and are accepted by the gate-approved plan.md:61 and D11. None is new. | None for this phase. The operator should confirm the accepted gap before approval. |

## Contract fidelity

- **R2-01 fix (FR-007, plan D3, D11).** `history()` now lists deletions and changes with `--diff-merges=separate`
  (lines 396-397). A merge is therefore compared with every parent, and a merge that keeps one parent's receipt or
  decision record and drops another parent's version shows as `M` or `D` against the dropped parent. `noMerge`
  refuses it and names the merge commit. Additions still use `--diff-merges=first-parent` (line 398). Against its
  first parent, a merge of `origin/main` into the feature branch adds none of the feature's receipts, so the flow
  still passes. A file added inside a merge or brought in from a side branch is still refused. The comment at lines
  366-371 and 380-386 states this rule correctly, and the code does what it says.
- **Boundary challenge (security lens).** I wrote my own probes in a scratch test file outside the repository, against
  the candidate CLI in disposable fixture repositories. None of them was committed.
  - (P1) An octopus merge `-s ours` that keeps one receipt and drops two other parents' blocking receipts: refused,
    exit 2, "merge commit".
  - (P2) A merge `-s ours` from a branch without the receipt, which drops main's blocking receipt, followed by a
    fast-forward: refused, exit 2, "was deleted by merge commit".
  - (P3) The mirror of probe A: main merges a side branch with `-s ours`, dropping the side branch's blocking
    receipt. Refused, exit 2.
  - (P4) A conflicted merge resolved to a third receipt version that neither parent has: refused, exit 2.
  - (P5) A feature with a receipt and a review-only commit, then a `--no-ff` merge of an upstream branch without
    receipts: exit 0, `ready:true`, as the flow requires.

  I found no remaining way to replace or drop a committed receipt or decision record through a merge. Rewriting the
  branch's history is outside this validator's reach ("reads the branch as it is"), as it was in earlier rounds.
- **Docs-hygiene.** The new comments cite the round and describe both parent rules. The fix note `round-2-fixes.md`
  states the tested candidate, the red commit and each resolution. I found no absolute home, user or temporary paths
  in the changed files or the phase-1 evidence, and the regenerated tdd-check logs use `<tmp>`.
- No other mechanism changed since round 2. The earlier rounds' assessment of the modes, exit codes, applicability,
  freshness and decision records still holds.

## Test quality

- The four tests 58-61 were added in red commit `af64442`, which `red-commits` records as `fix-2`. In `red-fix-2.log`,
  tests 58, 59 and 60 fail on their assertions: "expected exit 2, got 0" with `ready:true`. That is the missing
  behaviour, not a load or setup error. The guard test 61 passes, as it should. The only other failures in that log
  are the two environmental #63 tests. `check-red-fix-2.log` from my rerun shows the same result.
- `git diff af64442..HEAD -- tooling/speckit/test/` is empty, so no test was weakened, skipped or loosened after red.
  `af64442` adds tests only.
- Each test asserts a specific exit code and message (`/merge commit/`), and checks the fixture precondition before
  the merge: the blocking receipt is refused, or the operator route exits 4. Test 59 asserts that the fixture merge
  really conflicts. Test 60 also asserts that the operator id does not leak. There is no `skip`, `only`, conditional
  assertion or swallowed error.
- The probes R2-01 asked for are all present: probe A (test 58), probe B (test 59) and the decision-record probe
  (test 60).

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `STORY_TEST_SUITES=node .specify/extensions/story/scripts/tdd-check.sh 1` (rerun, because the committed `tdd-check.json` was for `e55bbbc`) | a5315fca725b873891f836cfdbd2bc82f9328bed | `fail`: tests fail at HEAD (exit 1). Only `cargo-pins.test.mjs` #9 and `rust-toolchain.test.mjs` #5 fail (R3-01). The red commits `phase`, `fix-1` and `fix-2` all exit 1. Base and scaffold exit 1. |
| `node --test tooling/speckit/test/architecture-evidence.test.mjs` | a5315fca725b873891f836cfdbd2bc82f9328bed | pass, 68/68 |
| `npm run test:scripts` | a5315fca725b873891f836cfdbd2bc82f9328bed | pass, 363/363 |
| `npx eslint --max-warnings 0` on the validator and its test file | a5315fca725b873891f836cfdbd2bc82f9328bed | pass |
| `npm run hygiene` | a5315fca725b873891f836cfdbd2bc82f9328bed | fail, exit 1, 4 accepted `private-repo-ref` findings, none new (R3-04) |
| Merge-boundary probes P1-P5 (scratch test file outside the repository, disposable fixture repositories) | a5315fca725b873891f836cfdbd2bc82f9328bed | 5/5 as expected: 4 refusals, and 1 valid flow merge |
| Sandbox path grep over the changed files and the phase-1 evidence | a5315fca725b873891f836cfdbd2bc82f9328bed | none found |
| Rust checks (`cargo fmt`, `clippy`, `test`) | n/a | not run: this phase changes no Rust |

## Earlier findings

- **R2-01: resolved.** Deletions and changes are judged against every parent (lines 396-397). The red tests 58-60
  (`fix-2`) were red at `af64442` and are green at HEAD, and my probes P1-P4 found no remaining bypass.
- **R2-02: not resolved.** It is deferred to the operator, and no written acceptance is recorded yet. It carries
  forward as R3-01.
- R2-03, R2-04 and R2-05 were notes. They carry forward as R3-02, R3-03 and R3-04.
