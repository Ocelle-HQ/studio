# Phase 8 review round 1: fixes

Red commit `5e7340c` (`red-fix-1.log`, `red-commits` label `fix-1`). Fix commit `778d12e`. Tested candidate
`778d12e`: `node --test tooling/speckit/test/guard-rails.test.mjs` 13/13, `node --test tooling/speckit/test/*.test.mjs`
232/232, `npm run test:scripts` 495/495, `npm run hygiene` in sync with 0 findings, `scope-check.sh implement 75f0c0f`
ok.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | fixed | `plant: a command substitution inside the scorecard element of scope-check.sh fails (R1-01)` (the reviewer's `"$(node ... profile-scorecard.mjs check)"` plant and a bare `$(true)`), `plant: a profile-scorecard.mjs mention inside the single-quoted scorecard element fails (R1-01)` (also a `profile-scorecard.md.bak` token), `plant: a double-quoted scorecard element fails (R1-01)`. The element must now match `^\s*\[scorecard\]='[^'$\`\\]*'\s*$`; only the exact scorecard and snapshot path tokens are removed and the rest of the element is scanned. Test 3 now asserts the literal shape and the exact tokens. | tooling/speckit/test/guard-rails.test.mjs (`LITERAL_ELEMENT`, `withoutScorecardRole`, `violations`, test 3, header), docs/development-workflow.md |
| R1-02 | disputed: environmental gap accepted by the operator (tdd-gap-phases-2-8), fails at base too; no code change | none | specs/001-stack-specialist-implementers/reviews/phase-8/tdd-check.json |
| R1-03 | deferred: note, needs an operator decision on the plan (R12: whether FR-024's "gate scripts" includes the engine workflows and `story-test.sh`); the guarded set is not widened in this round | none | tooling/speckit/test/guard-rails.test.mjs:47-58 |
| R1-04 | deferred: note, optional; not changed in this round | none | tooling/speckit/bin/profile-scorecard.mjs:197 |

The red log also shows the three yaml-dependent hygiene tests failing (`cargo-pins`, `operator-id`,
`rust-toolchain`); that is the R1-02 environment, not a defect of this phase. No `docs/governance/` file was created
and the scorecard was not run against this repository (plan decision I1).
