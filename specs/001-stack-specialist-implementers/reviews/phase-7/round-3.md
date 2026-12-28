---
phase: 7
round: 3
reviewer: human:MOES-Media
verdict: changes_requested
base: 4ee5cd979057909b6f903e0f6b74ee06bde7a121
head: d6925ee36d979fd18e0b200ca37630cf3aa0d0d8
tdd_check: exempt
lenses: [operator]
---

# Phase 7 review, round 3 (operator round at landing, SonarCloud)

Operator round at landing (/ocelle-land rule 9). Orchestrator session_01PdRUzLLMTUsYhrGHpfXHck wrote it at the
operator's instruction, given in the orchestrator session on 2026-12-27. It is a decision record, not an independent
review; the fix that follows is reviewed in the next round and by the fresh landing review.

SonarCloud Code Analysis fails its quality gate on PR #96 (Security Rating B and Reliability Rating D on new code). The
operator has required a green SonarCloud gate before merge, and approved the lane's plan:
- explicit code-unit compare functions;
- `.map((p) => dirname(p))`;
- non-backtracking regexes with the same matches;
- for S4036, operator choice "a: fixed paths (Recommended)": resolve git and gh from fixed system locations, as
  route-implementer already does, with one NOSONAR where the code already uses a fixed binary.

There must be no behaviour change, and each fix is test-first where a test can observe it.

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| OP-01 | blocking | landing-record.mjs:41 | S2871: `Object.keys().sort()` without a compare function. | Add the explicit code-unit compare. |
| OP-02 | blocking | landing-record.mjs:34, :37 | S4036: git is called through the inherited PATH. | Option (a): resolve git from a fixed system location, as route-implementer does. |
| OP-03 | blocking | profile-scorecard.mjs:215, :511 (gh), :583 | S4036: git and gh are called through the inherited PATH. | Option (a): resolve git and gh from fixed system locations. |
| OP-04 | blocking | profile-scorecard.mjs:92 | S8786: the regex backtracks. | Rewrite it so it doesn't backtrack, with the same matches. |
