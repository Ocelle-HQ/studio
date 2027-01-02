# Squad round 1: fixes 3

Fix pass 3 of squad round 1 (plan). Verify 2 left no unresolved rows; this pass only applies the operator's answer to
the open question that fixes-1 and fixes-2 left in research D-19 (whether the dashboard shows an external link's
destination before opening it, the shell README's SHOULD). Operator decision L1, option a, relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck on 2026-12-22: `openExternalLink` opens `http`, `https` and `mailto` links in a new
tab (`noopener,noreferrer`) after the case-insensitive scheme re-check and never navigates the dashboard's own window.
The README's SHOULD is knowingly not followed: a new browser tab shows the full URL in its address bar before any page
content, and a confirm step would add a new UI surface to a mission with no accessibility or visual area. Nothing
else changed.

| ID | Resolution | Where |
|----|------------|-------|
| L1 (D-19 open question, follows PLAN-FRONTEND-1-001) | decided: (a) | research D-19 (open question removed; "Destination before opening" record with the reason; `host.test.ts` cases for own window never navigated and no confirm step; Alternatives); plan Constitution Check IV row and phase 6 `host.test.ts` description; data-model Host |
