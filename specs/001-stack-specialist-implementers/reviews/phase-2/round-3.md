---
phase: 2
round: 3
reviewer: human:MOES-Media
verdict: changes_requested
base: acc72f090be32c13260db51564d9a69f3ebc16ca
head: d6925ee36d979fd18e0b200ca37630cf3aa0d0d8
tdd_check: exempt
lenses: [operator]
---

# Phase 2 review, round 3 (operator round at landing, SonarCloud)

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
| OP-01 | blocking | route-implementer.mjs:115 | S7727 (bug): `.map(dirname)` passes index and array to dirname. | Use `.map((p) => dirname(p))`. |
| OP-02 | blocking | route-implementer.mjs:128 | S8786: `/\/+$/` backtracks. | Use a linear trailing-slash strip with the same result. |
| OP-03 | blocking | lib/profile-section.mjs:11 | S8786: the regex backtracks. | Rewrite it so it doesn't backtrack, with the same matches. |
| OP-04 | blocking | lib/phase-paths.mjs:110 | S4036: Sonar flags PATH, but git is already resolved from a fixed location. | Option (a): add `// NOSONAR S4036` with the reason that the binary is already fixed. |
