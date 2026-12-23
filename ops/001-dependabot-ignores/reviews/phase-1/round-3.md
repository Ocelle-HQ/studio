---
phase: 1
round: 3
reviewer: reviewer-renata
verdict: changes_requested
base: 39d5619dd4346a7b6b451f89b0726c8f33125216
head: 4179b70afc16ed6af29f457dd0ac3530ad2c98d5
tdd_check: fail
lenses: [security, docs-hygiene]
---

# Phase 1 review, round 3

Candidate: `4179b70afc16ed6af29f457dd0ac3530ad2c98d5`. Since round 2 (`a58cd5d`), the only change outside the review
records is `docs/ci.md` (commit `84ce217`), which rewrites the "Security advisory on an ignored package" paragraph
(R2-03). The fix record is `round-2-fixes.md` (commit `6819b06`). The code, the tests and `.github/dependabot.yml` are
byte-identical to rounds 1 and 2.

R2-03 is resolved. The phase's own diff has no defect. Two required checks still fail on the candidate (R3-01, R3-02).
Both carry forward unchanged from rounds 1 and 2. The fix record calls both operator decisions. Neither decision is
recorded in writing in this feature: `approvals.md` holds only the `op` gate row. So both remain blocking, and the
verdict cannot be `approved` while `tdd_check` is `fail`.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| R3-01 | blocking | `ops/001-dependabot-ignores/reviews/phase-1/tdd-check.json` | The recorded `head` was `6819b06`, not HEAD, so I reran `tdd-check.sh 1` at the candidate. It returns `status: fail` with `tests fail at HEAD (exit 1)`. The causes are the same as in R1-01 and R2-01. All three lanes skip `scripts/hygiene/dependabot-ignores.test.mjs` (`needs npm install: yaml`, `check-head.log:15`). `cargo-pins` (`check-head.log:406`) and `rust-toolchain` (`check-head.log:802`) fail only in the worktree. All Rust lanes pass in this run. The automatic check therefore still never runs this phase's tests. My manual red/green run below still holds, but the procedure does not accept it in place of the check. The operator acceptance that `round-2-fixes.md` cites ("Accept, manual evidence") is not recorded in `approvals.md`. | The operator decides. Either fix the check's worktree setup (#63) so that `tdd-check.sh 1` passes, or record the acceptance of this gap in writing in this feature (for example through `record-gate.sh`), and decide at the phase gate. A reviewer cannot record `pass` for a check that fails. |
| R3-02 | blocking | `ops/001-dependabot-ignores/op.md:7`, `ops/001-dependabot-ignores/approvals.md:7`, `triage/001-dependabot-ignores.md:13`, `triage/002-dependabot-ignores-op.md:13` | `pnpm hygiene` still fails at the candidate (exit 1) with the same 4 `private-repo-ref` findings and no others. Constitution VII requires the hygiene gate to pass on what lands. The fix lane `claude/op-hygiene-operator-id` has not landed: `origin/main` is still `5af9972`, and it is an ancestor of HEAD. | Land that lane, merge it into this branch, and rerun `pnpm hygiene` for the next round. Do not rewrite the records here without the operator. |
| R3-03 | note | `docs/ci.md:256-258` | The text says `ignored_versions` is "called from `ignore_conditions_for`". At `f34ccb4`, `ignore_conditions_for` (`updater/lib/dependabot/job.rb:478`) calls `update_config.ignored_versions_for(..., security_updates_only: security_updates_only?)`, which reaches `IgnoreCondition#ignored_versions` (`ignore_condition.rb:41-42`). So the call is indirect. The conclusion is correct. | None required. Optionally write "reached from". |

## Contract fidelity

- `git diff a58cd5d..4179b70 -- . ':!ops'` touches only `docs/ci.md`: the paragraph at lines 254-269.
- FR-001 to FR-004 and FR-006 have the same evidence as in round 1, because the files are unchanged. FR-007: all
  commits since base are signed off. I did not touch GitHub state.
- FR-005 and the security lens: the rewritten paragraph now matches Dependabot's implementation.
  - I fetched the cited sources at the pinned commit `f34ccb4`. `ignore_condition.rb:41-42` is
    `def ignored_versions(dependency, security_updates_only)` followed by `return versions if security_updates_only`.
    `job.rb:478-482` passes `security_updates_only: security_updates_only?`.
  - So the text's claim holds: in a security-update job, only the `versions` form holds, which here is the
    `postcss-lit` 1.4.2 entry. Unrestricted and `update-types` ignores are dropped.
  - The three cases where a security pull request can still open are named, each with a correct action:
    - `@playwright/test`: `playwright-tag` fails, so close it and do the manual bump;
    - `@types/node` majors: the runtime rule of #59 applies;
    - `lit`: it moves only with the vendored copy.
  - The paragraph also keeps these correct statements: alerts are unaffected, and `minimumReleaseAge` applies with no
    exclusion.
  - The text hedges with "where security updates are enabled for the repository" and does not assert the repository
    setting, which I could not check.
- docs-hygiene lens:
  - The new text, `round-2-fixes.md` and the refreshed logs contain no private references, sandbox paths or personal
    data. I ran `redact-sandbox-paths.sh --in-place` over the refreshed logs and `tdd-check.json`.
  - The external references (`dependabot/dependabot-core` at a short SHA, `43081j/postcss-lit#49`) are public. Issue
    numbers refer to this repository.
  - Every line is at most 120 columns wide. The nested list continues the Dependabot bullet correctly.
  - R2-04 is fixed in `round-2-fixes.md`.
- Tasks: T001 to T007 remain ticked and present.

## Test quality

- `git diff 5ee266c..HEAD -- scripts/hygiene/dependabot-ignores.test.mjs` is empty. No test was weakened after red.
- I repeated the manual red/green run for this candidate:
  - at red `5ee266c`, in a disposable worktree with the main checkout's `node_modules` linked: 10 fail, 4 pass, exit 1.
    Tests 1 to 10 fail for the right reason (the missing export, the unwired rule, the missing ignore entries). The 4
    group-4 regression guards pass, as planned;
  - at HEAD `4179b70`: 14 of 14 pass.
- Round 3 has no behavioural fix, so no `fix-2` red commit is expected. The change for R2-03 is documentation only.
- The automatic check still does not run this file (R3-01).

## Checks run

| Command | Candidate SHA | Result |
|---|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 1` | `4179b70` | **fail** (`tests fail at HEAD (exit 1)`), see R3-01. Outputs refreshed and redacted in this directory |
| `node --test scripts/hygiene/dependabot-ignores.test.mjs` (worktree) | `5ee266c` (red) | exit 1, 10 fail / 4 pass |
| `node --test scripts/hygiene/dependabot-ignores.test.mjs` | `4179b70` | pass, 14/14 |
| `pnpm test:scripts` | `4179b70` | pass, 306/306 |
| `pnpm test:no-io` (includes the markdown-lint self-test) | `4179b70` | pass, 220/220 |
| `pnpm hygiene` (sync-check, then `check-hygiene.mjs`) | `4179b70` | **fail**, 4 `private-repo-ref` findings, see R3-02 |
| dependabot-core source at `f34ccb4` (`ignore_condition.rb`, `job.rb`) | n/a | read: it confirms the R2-03 rewrite |
| `cargo fmt --check`, `cargo clippy`, `cargo test` | n/a | not run separately: the phase changes no Rust. The `cargo test` lanes inside `tdd-check.sh` passed |
| Whether Dependabot security updates are enabled for the repository | n/a | not run: no GitHub API access. The text hedges, so this does not block |

## Earlier findings

| ID | Status | Evidence |
|----|--------|----------|
| R2-01 | not resolved | `tdd-check.sh 1` still fails at `4179b70` for the same reasons. The cited operator acceptance is still not recorded in writing in this feature. Carried forward as R3-01 |
| R2-02 | not resolved | `pnpm hygiene` still reports the same 4 findings. The separate lane has not landed. Carried forward as R3-02 |
| R2-03 | resolved | `docs/ci.md:254-269` now states that only `versions` ignores hold for security updates, and names the source. I verified the source at `f34ccb4`. See R3-03 for a wording note |
| R2-04 | resolved | `round-2-fixes.md` writes the issues as plain #63 / #62 |
