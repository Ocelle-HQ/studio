---
phase: 4
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: 905bb16593a8aa599c4db33fe1a115c1397dc6e0
head: e8789c57647d32fc4df8afc33902b4b6df7a8a4d
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 4 review, round 2

This round reviews the round-1 fixes of phase 4 of `specs/012-port-architect-andy`. The class is
`governance-security`, and the lenses are `security` and `docs-hygiene`. The base is `905bb16` (`base.sha`). The fix
red is `7bf177f` (`fix-1` in `red-commits`), the fix candidate is `1b2114f`, and the fix note is `79009f4`. HEAD is
`e8789c5` (`chore(phase-4): red/green check after round 1 fixes`), which adds only evidence under `reviews/phase-4/`
(`git diff --stat 79009f4 e8789c5`). The committed `tdd-check.json` recorded `head` `79009f4`, not HEAD, so I reran
`tdd-check.sh 4` as the skill requires (step 3). It now records `head` `e8789c5`. That rerun's `tdd-check.json` and
`check-*.log` files are committed with this round.

`tooling/speckit/bin/architecture-check.sh required` prints `{"applicable":false}` (D1: 012 is in
`architecture_legacy`). This round binds no receipt.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | specs/012-port-architect-andy/reviews/phase-4/tdd-check.json | R1-01 is still open. `tdd-check.sh 4` at HEAD `e8789c5` gives `status: fail`, `head_exit 1`, `final_tests_on_base_exit 1`, and both red commits at exit 1. The only failures at HEAD are `scripts/hygiene/cargo-pins.test.mjs` test 9 (check-head.log:405) and `scripts/hygiene/rust-toolchain.test.mjs` test 5 (check-head.log:801). Both fail with `+ []` (check-head.log:415), which is the issue #63 worktree gap (no `node_modules`, so the hygiene script cannot import `yaml`). The same two tests fail at the same lines on base and on both reds. In the main checkout they pass (`npm run test:scripts`, 431/431). `reviews/phase-4/` has no `operator-accepted.md`, and `approvals.md` has no phase-4 acceptance. A code fix cannot clear this. It needs an operator decision or the #63 fix. | Either the operator accepts the environmental TDD gap for phase 4 in writing at the phase gate, as for phases 1 to 3, or the check is rerun once the #63 fix is on this branch and records `pass`. |
| R2-02 | note | specs/012-port-architect-andy/reviews/phase-4/round-1-fixes.md:8 | The form of the R1-01 resolution. `speckit-story-fix` (SKILL.md:51-52) allows only `fixed`, `disputed: <reason>` or `deferred: <reason>`, and `deferred` is for notes only. So `disputed:` with the reason spelled out is the only allowed form for a blocking finding that the implementer agrees with but cannot resolve. It is correct, and it improves on phases 1 to 3, which recorded the same gap as `deferred` against the rule. The word does not fit well: `summary.sh:26` counts the row as a disputed finding, so the summary will show one dispute that is really an agreed environmental gap. | None for the implementer. If the vocabulary is revisited, the operator may want an explicit value for "agreed, needs the operator". |
| R2-03 | note | tooling/speckit/workflows/studio-plan-squad/workflow.yml:32 | The comment says `round.sh` leaves the tree clean. `round.sh` commits only its own `input.json` (round.sh:37-38) and does not refuse a tree that was already dirty. The step still fails closed: a stray file from before the round lands in `lens-scope`'s `outside` list and fails the run. It cannot widen what a lens may write. In `studio-sdd` and `studio-story` the matching claim is true, because the input modes refuse a dirty tree (`architecture-evidence.mjs:311`). | Optional: when the file is next edited, reword the comment ("HEAD after round.sh's commit is the base; a dirty tree fails the check"). |
| R2-04 | note | the main checkout's object store (no file) | The implementer reported running `git stash -u` on the main checkout by mistake and popping it right away. Traces exist. `git stash list` is empty and no reflog mentions a stash, but three unreachable stash commits remain (`17296ae` WIP, `4fa1a61` index, `fd4ed75` untracked), all made on `7bf177f`. They held the six workflow edits, the `fix-1` line of `red-commits` and the untracked `red-fix-1.log`. Each of those is identical in committed history at `79009f4` (`git diff --stat 17296ae 79009f4 -- <those paths>` is empty, and `red-fix-1.log` is identical to its copy in `fd4ed75`). Nothing was lost, and the tree is clean. | None. Routine `git gc` will prune them. |
| R2-05 | note | specs/012-port-architect-andy/approvals.md:7 | `npm run hygiene` still exits 1 with the same 9 `private-repo-ref` findings as R1-08: approvals.md:7, approvals.md:8, approvals.md:9, approvals.md:10, reviews/phase-1/operator-accepted.md:5, reviews/phase-2/operator-accepted.md:5, reviews/phase-3/operator-accepted.md:5, reviews/phase-3/round-1.md:90, triage/012-port-architect-andy.md:13. None is in a file the fixes changed. | None for the implementer (plan.md:61, VII; they block landing until triage 011 is on main). |

## Contract fidelity

- **FR-017 in the workflows (R1-03 fix, `1b2114f`).** `studio-sdd` (workflow.yml:103, :116) and `studio-story`
  (workflow.yml:72, :85) now put an `architect-base` shell step before the `architect` delegation and an
  `architect-scope` step running `scope-check.sh architecture "$BASE"` after it. Both are inside the same
  `architecture` `if`, so a reused or legacy receipt skips all three steps together. `studio-plan-squad`
  (workflow.yml:33, :54) records HEAD after `round.sh` and runs `scope-check.sh lens "$BASE"` after the fan-out and
  before `refute`. That matches `/ocelle-run` 2.4: one `lens` check covers every lens file, and Andy's
  `lens-architecture.json` is one of them. None of the new steps has `continue_on_error`.
- **Base captured before Andy writes.** In `studio-sdd` and `studio-story` the base step runs right after the input
  mode, which refuses an unclean tree (`architecture-evidence.mjs:311`), and right before the delegation. So HEAD is
  the clean pre-Andy commit. In the squad it runs after `round.sh`'s own commit (round.sh:37-38), before any lens.
  See R2-03 for the comment.
- **Non-zero exit fails the run.** In the pinned Spec Kit 1.4.8 `ShellStep.execute`, a non-zero return code gives
  `StepStatus.FAILED`, and only `continue_on_error: true` lets the engine continue (`_execution.py:823`). `env` is a
  supported key. Its value is evaluated and passed as an environment variable, not as shell source. `scope-check.sh`
  also rejects a `BASE` that is not a hex commit sha that is an ancestor of HEAD (exit 2). So if Andy rewrites
  history past the base, the run fails too.
- **My own boundary cases** (pinned engine `ShellStep.execute` on the installed base and scope steps, each case in a
  fresh disposable worktree of `e8789c5`, removed afterwards, nothing committed). The base step yields
  `data.sha` = `e8789c5…` in every case.
  - architecture role, in both `studio-story` and `studio-sdd`: a committed receipt only gives COMPLETED, exit 0. A
    receipt commit followed by a separate commit to `README.md` (the case R1-03 named) gives FAILED, exit 1, with
    `outside: ["README.md"]`. An uncommitted edit gives FAILED, exit 1. A written `architecture-1-decision.md`
    gives FAILED, exit 1.
  - lens role: two lens files give COMPLETED, exit 0. A lens file plus a phase receipt gives FAILED, with only the
    receipt outside. A lens file plus an edit to `spec.md` gives FAILED.
- **Installed copies.** The three `.specify/workflows/studio-*/workflow.yml` files are byte-identical to their
  `tooling/speckit/workflows/` sources (`diff`), and `sync-check.mjs` exits 0. `max_iterations` are unchanged.
- **Scope of the fix.** `git diff --stat 1efd04e e8789c5` touches only the three workflow sources and their
  installed copies, the test file, `tasks.md` (the T041 tick) and phase-4 evidence. FR-021 holds (empty diff).

**Security lens.** The fix adds controls and loosens nothing. The recorded sha reaches the shell through `env`
(`BASE`), not through interpolation into `run`, and `scope-check.sh` validates it again. The squad check also
covers the `lens-lotte` lenses, which ran unchecked in the workflow before. That is stricter and matches
`/ocelle-run`. No permission, trigger, secret, pin or settings entry changes.

**Docs-hygiene lens.** The fix's comments and the fix note add no sandbox, home or temporary path, no personal data
and no operator id. The tdd-check logs show `<tmp>` only. `npm run hygiene` reports nothing in a file the fixes
changed (R2-05). One comment overstates (R2-03).

## Test quality

- **Red reason.** `7bf177f` adds three tests to `tooling/speckit/test/sync-check.test.mjs`. At the red commit all
  three failed on `one scope-check.sh <role> step beside <step>` (`0 !== 1`) because the steps were missing
  (red-fix-1.log:2279, :2306, :2333). This was not a setup error. The rerun's `check-red-fix-1.log` shows the same
  three failures plus the two #63 tests.
- **Weakening.** `git diff 7bf177f e8789c5 -- tooling/speckit/test/` is empty. Nothing was changed after red.
- **Assertions.** The tests parse each installed workflow's step list and assert all of the following: exactly one
  scope step at Andy's indent; `type: shell`; no `continue_on_error`; `BASE` bound through `env` to a step that runs
  `git rev-parse HEAD` with `output_format: json`, in the same list; and the order input < base < Andy < scope <
  next. They can fail and they do not branch on conditions. Running the workflows on the engine is not tested, and
  my boundary cases above cover that.

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 4` (rerun by me) | e8789c57647d32fc4df8afc33902b4b6df7a8a4d | fail. `head_exit 1`, `final_tests_on_base_exit 1`, `phase` and `fix-1` red exit 1. The only failures at HEAD are check-head.log:405 and :801 (#63, R2-01). |
| `npm run test:scripts` (main checkout) | e8789c5 | pass, 431/431, 0 skipped |
| `node tooling/speckit/bin/sync-check.mjs` | e8789c5 | pass, exit 0 |
| `npx eslint --max-warnings 0 tooling/speckit/test/sync-check.test.mjs` | e8789c5 | pass, exit 0 |
| `npm run hygiene` | e8789c5 | exit 1: 9 `private-repo-ref` findings, unchanged (R2-05) |
| `git diff --stat origin/main...HEAD -- vendor packages apps crates contracts` | e8789c5 | empty (FR-021) |
| `tooling/speckit/bin/architecture-check.sh required` | e8789c5 | `{"applicable":false}` |
| `.specify/extensions/story/scripts/units.sh` | e8789c5 | phase 4 `open: 0` of 8 |
| `diff` of the three workflow sources against their installed copies | e8789c5 | identical |
| Pinned Spec Kit 1.4.8 `ShellStep.execute` on the new base and scope steps, eleven cases (scratch script outside the repository, disposable worktrees) | e8789c5 | as described under Contract fidelity |
| End-to-end engine run of `studio-sdd`, `studio-story`, `studio-plan-squad` | — | not run: it needs agent sessions and a feature with Andy, and 012 is legacy |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | — | not run: the phase changes no Rust |

## Earlier findings

- **R1-01 (tdd gap): not resolved.** The finding is agreed and cannot be fixed in code. The rerun at HEAD still
  fails only on the #63 tests, and there is no phase-4 operator acceptance. It is carried as R2-01. The fix note's
  `disputed:` form is the correct one (R2-02).
- **R1-02 (T041 unticked): resolved.** tasks.md:254 is ticked in `1b2114f`, and `units.sh` reports phase 4
  `open: 0` of 8. The work was already present (round 1). Bookkeeping needs no red test.
- **R1-03 (FR-017 scope check missing): resolved.** The base and scope steps described under Contract fidelity are
  present in all three workflows and their installed copies. They fail the run on a non-zero exit, and they reject
  the separate-commit and uncommitted cases that round 1 named. The red test is `7bf177f` (`fix-1` in
  `red-commits`).
