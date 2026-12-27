---
phase: 1
round: 2
review: ops/001-dependabot-ignores/reviews/phase-1/round-2.md
candidate: 84ce217065b457a24ef098bd992b22e91a25e59e
---

# Phase 1, fixes for review round 2

No finding is a behaviour defect of the phase, so this round has no red commit. R2-03 is a documentation change, so
red was skipped for it. R2-01 and R2-02 remain operator decisions; no code or record changes for them on this branch.
The operator formalises the acceptance at the phase gate; this record does not.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R2-01 | deferred: operator decision "Accept, manual evidence", unchanged. `tdd-check.sh 1` still fails for the reasons tracked in #63 (worktree without npm dependencies, so `dependabot-ignores.test.mjs` is skipped; `cargo-pins` and `rust-toolchain` failing only in the worktree) and #62 (kitty-core flake). The red/green evidence is the reviewer's manual run in round-2.md, "Test quality" (10 fail / 4 pass at red `5ee266c`, 14/14 at `a58cd5d`); at this candidate the file passes 14/14 and is unchanged since the red commit. The operator records the acceptance at the phase gate (`accept.sh`); the implementer writes no approval or verdict. | none (operator decision) | `reviews/phase-1/round-2.md` (Test quality); #63, #62 |
| R2-02 | deferred: operator decision "Separate PR first", unchanged. The fix is the separate lane `claude/op-hygiene-operator-id`, to be merged into this branch once it lands; the four records are not rewritten here. At the candidate `pnpm hygiene` reports exactly the 4 `private-repo-ref` findings and nothing else. | none (operator decision; records written before the phase) | `ops/001-dependabot-ignores/op.md:7`, `approvals.md:7`, `triage/001-dependabot-ignores.md:13`, `triage/002-dependabot-ignores-op.md:13` (unchanged) |
| R2-03 | fixed: the paragraph "Security advisory on an ignored package" is rewritten. Verified against `dependabot/dependabot-core` at `f34ccb4` (`main`, read on 2026-12-21): `common/lib/dependabot/config/ignore_condition.rb` `ignored_versions` starts with `return versions if security_updates_only`; `updater/lib/dependabot/job.rb` `ignore_conditions_for` passes `security_updates_only: security_updates_only?`, and `completely_ignored?` / `allowed_update?` only see those conditions. So in a security-update job only `versions` ignores apply. The text now says: alerts are unaffected; only the `postcss-lit` 1.4.2 entry holds for security updates; a security pull request can still open for `@playwright/test` (it moves the package without the `scripts/visual.sh` image tag, so `playwright-tag` fails; close it and do the manual Playwright bump), for an `@types/node` major (runtime rule of #59) and for `lit` (unrestricted ignore too; moves only with the vendored copy). The source is named in the text. | skipped: documentation | `docs/ci.md` "Supply chain" (commit `84ce217`) |
| R2-04 | fixed: this record writes the issues as plain #63 / #62. `round-1-fixes.md` is left as it was. | n/a | this file |

## Checks at the candidate `84ce217`

| Command | Result |
|---|---|
| `pnpm test:scripts` | pass, 306/306 |
| `pnpm test:terminology` | pass, 0 findings, 13/13 |
| `pnpm test:no-io` (includes the markdown-lint self-test) | pass, 220/220 |
| `node --test scripts/hygiene/dependabot-ignores.test.mjs` | pass, 14/14 |
| `pnpm hygiene` | fail, exactly the 4 `private-repo-ref` findings of R2-02 (operator decision: separate PR) |
| `tdd-check.sh 1` | not rerun: R2-01 rests on the operator decision; its known failures are in #63 and #62 |
