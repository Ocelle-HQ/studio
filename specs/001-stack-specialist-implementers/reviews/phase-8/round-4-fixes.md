# Phase 8 review round 4: fixes

No red commit this round: the only code change does not change behaviour. Fix commit `054d542`. Tested candidate
`054d542`: `npm run test:scripts` 913/913, `eslint --max-warnings 0` on both changed files clean, `npm run hygiene`
ok (in sync, 0 findings), `scope-check.sh implement 477aef7` ok.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R4-01 | disputed: environmental gaps accepted by the operator; no code change. Both problems of the red/green check come from the environment and are covered by the approvals rows `tdd-gap-phases-2-8` and `tdd-gap-merge-artifact-landing`. | none | specs/001-stack-specialist-implementers/reviews/phase-8/tdd-check.json |
| R4-02 | fixed: `GIT_LOCATIONS.map((p) => dirname(p))` in the git refusal message (SonarCloud S7727). `landing-record.mjs:40` is included as the same S7727 pattern from the landing fixed-location fixes. `route-implementer.mjs:115` is left for phase 2's OP-01. | skipped: no behaviour change | tooling/speckit/bin/profile-scorecard.mjs:608, tooling/speckit/bin/landing-record.mjs:40 |
| R4-03 | deferred: note for the orchestrator; `guard-rails.test.mjs:215` is left unchanged as instructed. | none | tooling/speckit/test/guard-rails.test.mjs:215 |
| R4-04 | deferred: note; the SonarCloud gate on PR #96 is confirmed at landing. | none | tooling/speckit/bin/profile-scorecard.mjs:213, :217 |
| R4-05 | deferred: note; the workflow doc sentence and the contract wording are left for the planner. | none | docs/development-workflow.md:236-238; specs/001-stack-specialist-implementers/contracts/scorecard-cli.md:41 |
