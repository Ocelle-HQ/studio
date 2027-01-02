---
phase: 1
round: 3
reviewer: human:MOES-Media
verdict: changes_requested
base: 988b7edf6ff1b38598cd0e47c27e06bf8a5e5868
head: 17658ebffe87e096a018259bde917309a32963d7
tdd_check: exempt
lenses: [operator]
---

# Phase 1 review, round 3 (operator round at landing: SonarCloud and ESLint)

This is an operator round at landing (/ocelle-land rule 9). Orchestrator session_01PdRUzLLMTUsYhrGHpfXHck wrote it at the operator's instruction, given in the orchestrator session on 2027-01-01. It is a decision record, not an independent review. The fix that follows is reviewed in the next round and by a fresh landing receipt.

The operator approved the feature with "Approve, start landing (Recommended)". The question put to them said that landing fixes the main conflict, SonarCloud (6 bugs and 1 PATH warning in the new runner code) and 2 ESLint errors, test-first. SonarCloud's PR analysis of #208 fails its gate with reliability C and security B. git blame puts the findings below in phase 1 (1cd18f47, c848cf2d).

## Findings

| ID | Severity | Where | Finding | Required change |
|---|---|---|---|---|
| OP-01 | blocking | tooling/speckit/bin/story-bound.mjs, about lines 168-169 | SonarCloud javascript:S9383 (x2): a promise is neither awaited nor given a rejection handler. | Handle each promise (await it, or give it a rejection path); test-first where the behaviour is observable. |
| OP-02 | blocking | tooling/speckit/bin/story-bound.mjs:88 | SonarCloud javascript:S4036: spawnSync('ps') resolves through PATH. | Resolve ps from fixed locations, as route-implementer does (the 001 fixed-paths precedent); red test first. |
| OP-03 | blocking | tooling/speckit/test/fixtures/vitest-browser/stubs.mjs, lines 61-63 and 93 | SonarCloud javascript:S3403 (x4): the !== comparisons are always true because the operand types differ. | Compare like with like, so each check can be false; keep fixture behaviour. |
| OP-04 | blocking | tooling/speckit/bin/story-bound.mjs:114 | ESLint no-useless-assignment (let alive = snapshot). | Remove the useless assignment without changing behaviour. |

Done when SonarCloud's PR gate is OK and ESLint reports no errors in these files.
