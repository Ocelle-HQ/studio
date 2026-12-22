# Phase 7 review round 1: fixes

Red commit `b021993` (`red-fix-1.log`, `red-commits` label `fix-1`). Fix commit `ea6162e`. Tested candidate
`ea6162e`: `node --test tooling/speckit/test/*.test.mjs` 213/213, `npm run test:scripts` 476/476, `npm run hygiene`
in sync with 0 findings.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | none: test-quality finding, strengthened in the fix commit. The case now runs `refresh`, `generate`, `check` and `measure` in the fixture and asserts this repository's scorecard and snapshot are unchanged (content or absence) before and after the case and since the file loaded; it no longer asserts that they are absent. Probed in a scratch copy of `tooling/speckit` with both files present: 16/16 pass, files unchanged. | tooling/speckit/test/profile-scorecard.test.mjs |
| R1-02 | fixed | `a comparison below the minimum sample says insufficient data; at or above it shows the values, for every aggregate` (all ten aggregates at min 5 and 1, and a min-2 case where the rule applies per aggregate) | tooling/speckit/bin/profile-scorecard.mjs (`COMPARED`, `signal`), tooling/speckit/test/profile-scorecard.test.mjs |
| R1-03 | fixed | `a revert of a squash-merge SHA is shown as feature-level on the scorecard, a revert of a phase commit is not`; per-profile row assertions updated | tooling/speckit/bin/profile-scorecard.mjs (`featureReverts`, Reverts cell `feature-level=k` and its explanatory line), docs/development-workflow.md |
| R1-04 | fixed | `write reads followed_up as triage status.sh does: surrounding quotes stripped, an empty value is no list` and `triage status.sh and landing-record write agree on every followed_up value` (landing-record.test.mjs); quoted and empty cases added to triage-status.test.mjs (already accepted there, pinned) | tooling/speckit/bin/landing-record.mjs (`followedUp`), tooling/speckit/test/landing-record.test.mjs, tooling/speckit/test/triage-status.test.mjs |
| R1-05 | disputed: environmental gap accepted by the operator (tdd-gap-phases-2-8), fails at base too; no code change | none | specs/001-stack-specialist-implementers/reviews/phase-7/tdd-check.json |
| R1-06 | deferred: note, optional; not changed in this round | none | tooling/speckit/bin/profile-scorecard.mjs, docs/development-workflow.md |
| R1-07 | deferred: note, optional; not changed in this round | none | tooling/speckit/bin/profile-scorecard.mjs:171 |
| R1-08 | deferred: note, optional; not changed in this round | none | tooling/speckit/bin/profile-scorecard.mjs:263 |

The red log also shows the three yaml-dependent hygiene tests failing (`cargo-pins`, `operator-id`,
`rust-toolchain`); that is the R1-05 environment, not a defect of this phase. No `docs/governance/` file was created
and the scorecard was not run against this repository (plan decision I1).
