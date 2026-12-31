---
phase: 5
round: 4
reviewer: human:MOES-Media
verdict: changes_requested
base: 9ea1bf18f11d98a36ea6a6a481248762b3fc66d0
head: 1eb1b49317aa370d8feb72a485fd18092ad01f39
tdd_check: exempt
lenses: [operator]
---

# Phase 5 review, round 4 (operator round at landing, main merge clash)

Operator round at landing (/ocelle-land rule 9). Orchestrator session_01PdRUzLLMTUsYhrGHpfXHck wrote it at the
operator's instruction, given in the orchestrator session on 2026-12-28. It is a decision record, not an independent
review; the fix that follows is reviewed in the next round and by the fresh landing review.

Merging main (85b82e7, #156) brought in `sync-check.test.mjs:176`, which requires every tracked
`tooling/speckit/test/*.test.mjs` to be named in `package.json` `test:scripts`. This mission deliberately keeps
`story-test-worktree.test.mjs` and `story-test-fixtures.test.mjs` in `test:story-flow` (real tools, about 8 minutes,
not run by CI; documented in docs/ci.md), and its own `story-test-lists` rule requires each file in exactly one list.
The two rules contradict; `test:scripts` fails one test on the merged head.

Operator choice (a): narrow main's rule. No CI job is added and CI time is unchanged.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| OP-01 | blocking | tooling/speckit/test/sync-check.test.mjs:176 | The test:scripts listing rule contradicts this mission's story-flow list and fails on the merged head. | Narrow the rule: every tracked `tooling/speckit/test/*.test.mjs` must be named in `test:scripts` or `test:story-flow`. Test-first, with evidence that a file in neither list still fails. Keep the test name and message accurate; keep `story-test-lists`'s exactly-one rule. |
