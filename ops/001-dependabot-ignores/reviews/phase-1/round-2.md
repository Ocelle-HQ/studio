---
phase: 1
round: 2
reviewer: reviewer-renata
verdict: changes_requested
base: 39d5619dd4346a7b6b451f89b0726c8f33125216
head: a58cd5d6a1a17e8fba7c7a4949bf75cfe4867755
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 1 review, round 2

Candidate: `a58cd5d6a1a17e8fba7c7a4949bf75cfe4867755`. Since round 1 (`ca044e9`), the only change outside the review
records is `docs/ci.md` (commit `820f8ae`: the R1-05 paragraph and the R1-06 rewrap). The fix record is
`round-1-fixes.md` (commit `9a765fb`). The code, the tests and `.github/dependabot.yml` are byte-identical to round 1.

Three things block approval. Two required checks still fail on the candidate (R2-01, R2-02); the fix record
attributes both to operator decisions, and neither decision removes the failure. The new R1-05 paragraph also makes a
security claim that the Dependabot implementation contradicts (R2-03).

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R2-01 | blocking | `ops/001-dependabot-ignores/reviews/phase-1/tdd-check.json` | I reran `tdd-check.sh 1` at the candidate because the recorded `head` (`9a765fb`) was not HEAD. It returns `status: fail` again, with `tests fail at HEAD (exit 1)`. The causes are the same as in R1-01. All three lanes skip `scripts/hygiene/dependabot-ignores.test.mjs` (`needs npm install: yaml`; `check-head.log:15`). `check-head.log:406` (`cargo-pins`) and `check-head.log:802` (`rust-toolchain`) fail in the worktree only. Rust passes in this run (`check-head.log:1545`). The fix record (R1-01) cites an operator decision, "Accept, manual evidence", given in the orchestrating session. That decision is not in `approvals.md`, which has only the `op` gate row, and `tdd_check: fail` cannot be approved under the review procedure (`verdict.sh` rejects it). I repeated the manual evidence for this candidate (see "Test quality"), and it still holds. | The operator decides. Either (a) fix the check's worktree setup (#63) so that `tdd-check.sh 1` passes, or (b) change how the procedure handles an accepted gap. A reviewer cannot record `pass` for a check that fails. If the operator's acceptance is meant to stand, record it through `record-gate.sh` so that it is in writing in this feature. |
| R2-02 | blocking | `ops/001-dependabot-ignores/op.md:7`, `ops/001-dependabot-ignores/approvals.md:7`, `triage/001-dependabot-ignores.md:13`, `triage/002-dependabot-ignores-op.md:13` | `pnpm hygiene` still fails at the candidate (exit 1) with the same 4 `private-repo-ref` findings as R1-02. Constitution VII requires the hygiene gate to pass on what lands. The fix record defers the fix to a separate lane (`claude/op-hygiene-operator-id`) that has not landed on this branch. | Land that lane and bring it into this branch, then rerun `pnpm hygiene` for the next round. Do not rewrite the records here without the operator. |
| R2-03 | blocking | `docs/ci.md:254-259` | Security lens, documented versus actual semantics. The new paragraph says GitHub applies `ignore` to security-update pull requests, "so no automatic fix pull request comes for `@playwright/test`, for an `@types/node` fix that needs a new major, or for a `postcss-lit` fix that is 1.4.2". Dependabot's implementation says otherwise. In `dependabot/dependabot-core` (`main`, read on 2026-12-21), `common/lib/dependabot/config/ignore_condition.rb` `ignored_versions` starts with `return versions if security_updates_only`. `updater/lib/dependabot/job.rb` `ignore_conditions_for` passes `security_updates_only: security_updates_only?`. So a security-update job honours only explicit `versions`. An unrestricted ignore and an `update-types` ignore are dropped there, and `completely_ignored?` / `allowed_update?` do not block the update. The GitHub docs the fix record cites say only that `ignore` "also change[s]" security updates. They do not say that every form of ignore applies. If security updates are enabled, a security pull request for `@playwright/test` (red under `playwright-tag`) or for an `@types/node` major can still open. Only the `postcss-lit` `versions: ['1.4.2']` entry is honoured. The paragraph therefore tells the maintainer that a pull request will not come when it can, and it does not say what to do with one. | Correct the paragraph. Alerts are unaffected. Security updates honour only the `versions` entry (`postcss-lit` 1.4.2). A security pull request can still open for `@playwright/test` (close it and do the manual bump) or for an `@types/node` major (it is subject to the runtime rule of #59). If the text cites a source, name it. If the claim cannot be settled, state the uncertainty and do not assert an outcome. |
| R2-04 | note | `ops/001-dependabot-ignores/reviews/phase-1/round-1-fixes.md:13` | The fix record refers to the follow-up issues as `Ocelle-HQ/studio#63` and `#62`. They are in this repository, so plain `#63`/`#62` would match the other records. This is cosmetic. | None required. |

## Contract fidelity

- `git diff ca044e9..a58cd5d -- . ':!ops'` touches only `docs/ci.md` (10 lines added, 3 removed). FR-001 to FR-004 and
  FR-006 have the same evidence as in round 1. `.github/dependabot.yml`, `scripts/hygiene/rules.mjs` and
  `scripts/check-hygiene.mjs` are unchanged, and `.github/dependabot.yml` sets no `target-branch`.
- FR-005: the R1-06 rewrap of the `lit` bullet (`docs/ci.md:140-143`) is correct, and the new paragraph wraps at 120
  columns. The wording of the R1-05 paragraph is the subject of R2-03. Its statement that `dependabot.yml` does not
  affect alerts is correct (github/docs `dependabot-security-updates.md`: "There is no interaction between the
  settings specified in the `dependabot.yml` file and Dependabot security alerts"). Its statement that the 14-day
  `minimumReleaseAge` applies without exclusion is also correct (`pnpm-workspace.yaml:15` has no exclude list).
- FR-007: all 8 commits since base are signed off. I did not touch GitHub state.
- Tasks: T001 to T007 remain ticked and present.
- Lenses:
  - security: see R2-03. Pins, cooldowns and `minimumReleaseAge` are unchanged.
  - docs-hygiene: the new text and the fix record contain no private references, sandbox paths or personal data. The
    hygiene failures (R2-02) are in records written before the phase.

## Test quality

- `scripts/hygiene/dependabot-ignores.test.mjs` is unchanged since the red commit (`git diff 5ee266c..HEAD` on the file
  is empty). Nothing was weakened.
- I repeated the manual red/green run for this candidate:
  - at red `5ee266c` in a disposable worktree, with the main checkout's `node_modules` linked: 10 fail, 4 pass, exit 1.
    The failures are for the right reason, as described in round 1;
  - at HEAD `a58cd5d`: 14 of 14 pass.
- Round 2 has no behavioural fix, so no `fix-1` red commit is expected. The R1-05 and R1-06 changes are documentation
  only.
- The automatic check still does not run this file (R2-01).

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | `a58cd5d` | **fail** (`tests fail at HEAD (exit 1)`), see R2-01. Outputs refreshed in this directory |
| `node --test scripts/hygiene/dependabot-ignores.test.mjs` (worktree) | `5ee266c` (red) | exit 1, 10 fail / 4 pass |
| `node --test scripts/hygiene/dependabot-ignores.test.mjs` | `a58cd5d` | pass, 14/14 |
| `node --test scripts/hygiene` | `a58cd5d` | pass, 160/160 |
| `pnpm test:scripts` | `a58cd5d` | pass, 306/306 |
| `pnpm hygiene` (sync-check, then `check-hygiene.mjs`) | `a58cd5d` | **fail**, 4 `private-repo-ref` findings, see R2-02 |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | n/a | not run: the phase changes no Rust. The `cargo test` lane inside `tdd-check.sh` passed this time |
| Whether Dependabot security updates are enabled for the repository | n/a | not run: the proxy denies the GitHub API path. R2-03 holds either way, because the text makes a general claim |

## Earlier findings

| ID | Status | Evidence |
|----|--------|----------|
| R1-01 | not resolved | `tdd-check.sh 1` still fails at `a58cd5d` for the same reasons. The cited operator acceptance is not recorded in `approvals.md`, and a failing `tdd_check` cannot be approved. Carried forward as R2-01 |
| R1-02 | not resolved | `pnpm hygiene` still reports the same 4 findings. The separate lane has not landed on this branch. Carried forward as R2-02 |
| R1-03 | note, deferred | Unchanged, as the fix record says |
| R1-04 | note, deferred | Unchanged, as the fix record says |
| R1-05 | addressed, but inaccurate | A paragraph was added at `docs/ci.md:254-259`. Its claim about security updates is wrong for the unrestricted and `update-types` ignores, see R2-03 |
| R1-06 | resolved | `docs/ci.md:140-143` is rewrapped to 120 columns |
| R1-07 | note | The manual red evidence was repeated in this round |
