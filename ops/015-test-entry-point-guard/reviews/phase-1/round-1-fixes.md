# Phase 1, review round 1: fixes

Tested candidate: `9a9e8323af9f1ef3794bd05900589ea1874d9357`. On it, in the main checkout: `pnpm test:scripts`
(exit 0, 323 tests, 323 pass, 0 fail), `pnpm hygiene` (exit 0, `hygiene: 0 finding(s)`), `pnpm test:terminology`
(13/13 pass) and `node --test scripts/hygiene/entry-points.test.mjs` (10/10 pass).

No finding is a behaviour defect of this op's code, so no red commit was made for this round.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R1-01 | disputed: not fixable inside this op. The `tdd-check` failure comes from the worktree lacking `node_modules` (`check-hygiene.mjs` cannot load `yaml`), in `cargo-pins.test.mjs`, `operator-id.test.mjs` and `rust-toolchain.test.mjs`, none of which this phase changed; the review says nothing in this op's code needs to change. Both remedies it names are outside the implementer's role: changing `story-test.sh` or `setup_command` is tooling work (#63, outside this op's plan and FR-006), and a written acceptance can come only from the operator. Escalated to the orchestrator for an operator decision at the gate or a #63 fix; `tdd-check.sh 1` is not re-run here because the result would not change. | none (environmental, no code defect) | `ops/015-test-entry-point-guard/reviews/phase-1/tdd-check.json` (unchanged) |
| R1-02 | fixed: the sentence now names the three failing files and tests with their log lines, states that `hygiene.test.mjs` is skipped (line 27), and points to the guard's own failure (lines 530-541). | none (documentation) | `ops/015-test-entry-point-guard/evidence/test-scripts.md:10-16`, commit `9a9e832` |
| R1-03 | disputed: the review requires no change for this op; the guard matches FR-003 and its stated threat (accidental omission). A count-equality test against deliberate evasion is left to a follow-up if the operator wants one. | none (note) | `scripts/hygiene/entry-points.test.mjs` (unchanged) |
