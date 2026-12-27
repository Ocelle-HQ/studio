---
phase: 1
round: 3
reviewer: human:MOES-Media
verdict: changes_requested
base: fb5a5b9648ce531264e1e442f647d7c50fd91b25
head: d6925ee36d979fd18e0b200ca37630cf3aa0d0d8
tdd_check: exempt
lenses: [operator]
---

# Phase 1 review, round 3 (operator round at landing, SonarCloud)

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
| OP-01 | blocking | tooling/speckit/bin/lib/phase-paths.mjs:98 | S2871 (critical bug): `.sort()` without a compare function. | Add an explicit code-unit compare `(a, b) => (a < b ? -1 : a > b ? 1 : 0)`; not localeCompare. |
| OP-02 | blocking | tooling/speckit/bin/lib/phase-paths.mjs:19 | S8786: the PHASE_HEADING regex backtracks. | Rewrite it so it doesn't backtrack, with the same matches. |
