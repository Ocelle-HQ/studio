---
phase: 5
round: 6
reviewer: human:MOES-Media
verdict: changes_requested
base: 9ea1bf18f11d98a36ea6a6a481248762b3fc66d0
head: 7bd7a7dde5af9139f9c05271b44371234706f60e
tdd_check: exempt
lenses: [operator]
---

# Phase 5 review, round 6 (operator round at landing, landing review L1-01 and L1-04)

Operator round at landing (/ocelle-land rule 9). Orchestrator session_01PdRUzLLMTUsYhrGHpfXHck wrote it at the
operator's instruction, given in the orchestrator session on 2026-12-28. It is a decision record, not an independent
review; the fix that follows is reviewed in the next round and re-checked by the landing review.

The landing review round 1 (reviews/landing/round-1.md, 3c788aa) found an integration defect with main's #52. This
mission's phase 1 (d0a2169) writes red-commits lines as `<label> <sha> tooling=<tree>`, while main's
`tooling/speckit/bin/fold-history.sh` reads them with two fields (`:77 while read -r _ s`, `:184 while read -r l s`).
The red commit is then silently squashed and the fold still reports ok. The reviewer reproduced it in a scratch repo.

Operator choice: fix now.

## Findings

| ID | Severity | Where | Finding | Required change |
|----|----------|-------|---------|-----------------|
| OP-01 | blocking | tooling/speckit/bin/fold-history.sh:77, :184 | Three-field red-commits lines are read as two fields; the red commit and its parent are not kept, the SHA isn't remapped, and the fold reports ok:true. | Read the SHA as the second field and keep the rest: `read -r _ s _` at the keep step, `read -r l s rest` at the update step, writing `rest` back unchanged. Test-first: a fold-history.test.mjs case with a `tooling=` line that fails on 96075f9 (red commit lost) and passes after. Keep the two-field form working. Keep the `.specify` copy in sync if there is one. |
| OP-02 | blocking | tooling/speckit/bin/story-setup.sh (header comment) | The header comment omits `--ignore-pnpmfile`, which the code and contract pass (landing L1-04). | Add it to the comment; no code change. |
