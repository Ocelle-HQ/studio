---
phase: 1
round: 1
review: ops/001-dependabot-ignores/reviews/phase-1/round-1.md
candidate: 820f8ae5e0d37c0b4cb1b35fc0eb6043d2d851a2
---

# Phase 1, fixes for review round 1

No finding is a behaviour defect of the phase, so this round has no red commit. R1-01 and R1-02 are resolved by
operator decisions (given in the orchestrating session on 2026-12-21), not by code. R1-05 and R1-06 are documentation
changes the operator asked for; they are non-behavioural, so red was skipped for them.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed: operator decision "Accept, manual evidence". The phase is accepted on the reviewer's manual red/green run in round-1.md, "Test quality": 10 fail / 4 pass at red commit `5ee266c`, 10 fail / 4 pass for the final tests on base `39d5619`, 14/14 pass at `ca044e9`. The check's worktree setup (no npm dependencies, so `yaml` is missing and `dependabot-ignores.test.mjs` is skipped), `cargo-pins` and `rust-toolchain` failing only in the temporary worktree, and the unchanged base exiting 1 are tracked in Ocelle-HQ/studio#63. The kitty-core flake `supervisor::tests::a_child_that_has_exited_beats_a_ready_future` is tracked in Ocelle-HQ/studio#62. No tooling is changed on this branch. | none (operator decision; the manual run is the red/green evidence) | `reviews/phase-1/round-1.md` (Test quality); Ocelle-HQ/studio#63, Ocelle-HQ/studio#62 |
| R1-02 | fixed: operator decision "Separate PR first". A separate governance-security lane (triage 011, branch `claude/op-hygiene-operator-id`) allows the operator id only in `decided_by` / `accountable` frontmatter and the `approvals.md` Operator column. This branch does not edit the four records; `pnpm hygiene` turns green once that lane lands on main and is merged in at landing. At the candidate, `pnpm hygiene` still reports exactly the 4 `private-repo-ref` findings in those records and nothing else. | none (operator decision; records written before the phase) | `ops/001-dependabot-ignores/op.md:7`, `approvals.md:7`, `triage/001-dependabot-ignores.md:13`, `triage/002-dependabot-ignores-op.md:13` (unchanged) |
| R1-03 | deferred: note, no change required; red commits will carry their registration in future. | n/a | `scripts/hygiene/index.js:9` (unchanged) |
| R1-04 | deferred: note, optional hardening (check every npm entry) for a later op; `plan.md` specifies the first npm entry. | n/a | `scripts/hygiene/rules.mjs:495` (unchanged) |
| R1-05 | fixed: new paragraph "Security advisory on an ignored package". Checked against GitHub's docs (github/docs, `content/code-security/reference/supply-chain-security/dependabot-options-reference.md`: `ignore` carries the security-updates mark, and marked options "also change how Dependabot creates pull requests for security updates, except where `target-branch` is used"; `content/code-security/concepts/supply-chain-security/dependabot-security-updates.md`: "There is no interaction between the settings specified in the `dependabot.yml` file and Dependabot security alerts"). So the alert still opens, but no automatic security-update PR comes for an ignored version; the text says the alert is resolved by the manual bump or by lifting the ignore, with `minimumReleaseAge` still applying. This repository sets no `target-branch`. | skipped: documentation | `docs/ci.md` "Supply chain" (commit `820f8ae`) |
| R1-06 | fixed: the `lit` bullet rewrapped to 120 columns. | skipped: documentation | `docs/ci.md:140-143` (commit `820f8ae`) |
| R1-07 | deferred: note, no change required; the reviewer's run is the red evidence (see R1-01). | n/a | `reviews/phase-1/red-phase.log` (unchanged) |

## Checks at the candidate `820f8ae`

| Command | Result |
|---|---|
| `pnpm test:scripts` | pass, 306/306 |
| `pnpm test:terminology` | pass, 0 findings, 13/13 |
| `pnpm test:no-io` (includes the markdown-lint self-test) | pass, 220/220 |
| `pnpm hygiene` | fail, exactly the 4 `private-repo-ref` findings of R1-02 (operator decision: separate PR) |
| `tdd-check.sh 1` | not rerun: R1-01 accepted on the manual evidence; its known failures are in #63 and #62 |
