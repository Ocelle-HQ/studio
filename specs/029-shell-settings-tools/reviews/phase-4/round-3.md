---
phase: 4
round: 3
reviewer: human:MOES-Media
verdict: changes_requested
base: 0171f7d0e0441a85afa2cf9df7dbe789ca3a7c6f
head: 24e39d7e1c20450c9779b7977a674c0afc20a05f
tdd_check: exempt
lenses: [operator]
---

# Phase 4 review, round 3 (operator round at landing, SonarCloud)

Operator round at landing (/ocelle-land rule 9). Orchestrator session_01PdRUzLLMTUsYhrGHpfXHck wrote it at the
operator's instruction, given in the orchestrator session on 2026-12-31. It is a decision record, not an independent
review; the fix that follows is reviewed in the next round and by a fresh landing receipt.

SonarCloud Code Analysis fails its quality gate on PR #230: 4.7% duplicated lines on new code, against a 3% limit. All of
the duplication is in 029's test files. The operator has required a green SonarCloud gate before merge, and chose
"Refactor tests (Recommended)" over a duplication exclusion.

There must be no behaviour change: no assertion added, removed or loosened, and no src/ change. Proof is equivalence
(identical per-file test inventories and counts before and after, assertion counts per file, and one mutation probe per
new helper), not a red commit.

## Findings

| ID | Severity | Where | Finding | Required change |
|---|---|---|---|---|
| OP-01 | blocking | packages/mission-shell/test/logic/settings-module-graph.test.ts, settings-offer.test.ts, settings-navigation.test.ts, settings-tools-intents.test.ts, settings-tools-session.test.ts, settings-tools-stale.test.ts | Repeated fixtures, fake ports, setup and case tables (SonarCloud new-code duplication 62, 53, 53, 36, 21, 15 lines). | Move shared setup into test/logic/support/ and parametrise the repeated case tables; assertions unchanged. |
| OP-02 | blocking | packages/mission-shell/test/shell/studio-external-tools-screen.{render,states,events,a11y,editing}.test.ts, settings-focus-return.test.ts | Repeated mount and fixture setup (50, 49, 43, 43, 36, 22 lines). | Move shared setup into test/shell/helpers.ts and one shared studio-external-tools-screen fixture module; assertions unchanged. |
| OP-03 | blocking | CI run 53048957861 on 24e39d7e, Gate: hygiene and Gate: proof (hygiene) | scripts/manifest-rules.mjs imports `typescript`, which the hygiene job does not install (ERR_MODULE_NOT_FOUND from the test:scripts run). | Make the script tests run in the hygiene job's install, or move the test to a job that has typescript. Test-first where a test can show it. |

The SonarCloud gate on #230 must report OK, with new duplicated-lines density at or below 3%.

Note: OP-01 and OP-02 are the operator's choice. OP-03 is a CI failure the orchestrator found on the same run; it is listed here so one fix round covers it, and is not an operator decision.
