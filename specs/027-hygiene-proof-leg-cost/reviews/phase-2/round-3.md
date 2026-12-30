---
phase: 2
round: 3
reviewer: human:MOES-Media
verdict: changes_requested
base: 11d67945b32344644460827b69a030e5dbc1da55
head: dc10f5d1b244da01e03710b1d2cfb560cae79084
tdd_check: exempt
lenses: [operator]
---

# Phase 2 review, round 3 (operator round at landing, test race)

Operator round at landing (/ocelle-land rule 9). Orchestrator session_01PdRUzLLMTUsYhrGHpfXHck wrote it at the
operator's instruction, given in the orchestrator session on 2026-12-29 ("Fix now"). It is a decision record, not an
independent review; the fix that follows is reviewed in the next round.

After merging main (bf0c817e) at dc10f5d1, `pnpm test:scripts` failed 1 of 4 full local runs (1553/1554), in phase 2's
own pool test; the same test alone passed 5 of 5. The leg's behaviour (runs sorted by id) is proven; the race is in the
test fixture.

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| OP-03 | blocking | scripts/gate-proof/gate-proof.test.mjs:1360, 1462 | The pool test asserts that plant 1's run line prints before plant 0's. The fixture only makes plant 0 wait until plant 1 touches `$RUN.done-1`, which is before plant 1's process exits, so plant 0 can finish first. It failed in 1 of 4 local `pnpm test:scripts` runs at dc10f5d1. A flake here can fail the hygiene gate and proof leg, which run test:scripts. | Make the out-of-order completion deterministic without a wall-clock race (plan D9), for example plant 0 waits until plant 1's process has exited. Keep the assertion. Test-first where a red can be shown. |
