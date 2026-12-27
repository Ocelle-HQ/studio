# Phase 2, review round 6: fixes

Review: [round-6.md](round-6.md). Operator decision (a), relayed by the orchestrator on 2026-12-22: fix R6-01 in the
code; record R6-02 and R6-03 as accepted in writing by the operator; no change for the notes R6-N1 and R6-N2.

There is no red commit this round. R6-01 is a static-analysis false positive on a correct bounded loop, and the change
keeps behaviour, so no red test is needed. The existing tests pass unchanged. Code commit `0a3ee2b` is the tested
candidate.

| ID | Resolution | Red test | Where |
|----|------------|----------|-------|
| R6-01 | fixed. The pool loop no longer has `expired` in its condition. The body starts with `if (expired) break;`, and the condition is `left > 0 && queue.length > 0 && running < limit`. `left` still bounds the passes, and `queue.length` now stands in the condition as well, so the loop no longer depends on the pool invariant described in R6-N2. Behaviour is the same: the deadline check runs before each shift, as it did in the condition. No red test: the change keeps behaviour, and the existing tests pass unchanged. Whether the SonarCloud gate is green can only be confirmed once the commit is pushed. | none (keeps behaviour) | scripts/supply-chain/osv.mjs (`createPool`, `next`) |
| R6-02 | deferred: accepted in writing by the operator, relayed by the orchestrator on 2026-12-22. The fix-5 red evidence is the reviewer's independent reproduction at `044706d` (round-6.md, R6-02), along with red-fix-5.log and red-fix-5-checkout.log. The `void import('./pnpm-lock-reader.test.mjs');` line in `scripts/supply-chain/index.js` is test wiring, not product code. `red-commits` has no `fix-5` line, and the history is not rewritten to add one. | none (red reproduced by the reviewer at `044706d`) | reviews/phase-2/red-commits |
| R6-03 | deferred: accepted in writing by the operator, relayed by the orchestrator on 2026-12-22. This extends the round 3 acceptance to the scaffold lane's exit 2. The scaffold `e41c9fc` cannot serve as red evidence, because `lockfileClosure` arrived in green, after the scaffold. The base and HEAD problems are still covered by the round 3 acceptance (operator-accepted.md). | none | reviews/phase-2/tdd-check.json |
| R6-N1 | no change (note). | none | none |
| R6-N2 | no change (note). The R6-01 reshape keeps `queue.length` in the condition, as the note suggests. | none | none |

## Checks on the tested candidate `0a3ee2b`

| Command | Result |
|---|---|
| `pnpm hygiene` | 0 findings |
| `pnpm test:scripts` | pass, 555/555 |
| `pnpm lint` | pass (exit 0) |
| `node --test scripts/supply-chain scripts/gate-proof scripts/hygiene` | pass, 458/458 |
| `node scripts/gate-proof.mjs leg --gate supply-chain` | pass: `supply-chain proven (clean 0, planted 1)`, 1.7 s |
