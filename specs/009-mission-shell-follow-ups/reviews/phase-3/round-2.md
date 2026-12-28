---
phase: 3
round: 2
reviewer: human:MOES-Media
verdict: changes_requested
base: 7dc5335344dcc2b33ff43b346ece9ac9e2c1133b
head: eb88d103de5f4601f10124f48fac18e4b922a4cf
tdd_check: exempt
lenses: [operator]
---

# Phase 3 review, round 2 (operator round at landing, stale routeChanged docs)

Operator round at landing (/ocelle-land rule 9). The 009 lane session wrote it from the operator's decision relayed by
orchestrator session_01PdRUzLLMTUsYhrGHpfXHck on 2026-12-28. It is a decision record, not an independent review; the
fix that follows is reviewed in the next round and by the landing review.

Phase 3 round 1 note R1-01 (docs-hygiene, non-blocking) found three passages outside the tasks' scope that still
describe the old one-argument `routeChanged`. Asked how to handle them (a: add a phase 4 task; b: fix at landing as a
docs and comment-only fold; c: follow-up issue), the operator chose:

> (b). Fix the three stale passages (kitty-specs/mission-shell-01M50D2J/quickstart.md:19, data-model.md:206,
> packages/mission-shell/src/core/routes.ts:171 JSDoc) during /ocelle-land as a docs/comment-only fold, with no
> behaviour change, and have the landing review cover it. Approved tasks stay as they are.

There must be no behaviour change: documentation and a doc comment only, so no red test applies.

## Findings

| ID | Severity | Where | Finding | Required change |
| --- | --- | --- | --- | --- |
| OP-01 | blocking | kitty-specs/mission-shell-01M50D2J/quickstart.md:19 | The mount example shows `routeChanged: (route) => { /* push to the host's history */ }`, the old one-argument form that always pushes. | Show `(route, change)` and push or replace on `change?.replace`, matching the README mount example. |
| OP-02 | blocking | kitty-specs/mission-shell-01M50D2J/data-model.md:206 | The host table row gives `routeChanged` as `(route) => void`, called after the shell's own navigations and after normalising. | Give the two-argument signature `(route, change?: { readonly replace: boolean }) => void` and say when `replace` is true or false, consistent with contracts/shell-api.md. |
| OP-03 | blocking | packages/mission-shell/src/core/routes.ts:171 | The JSDoc of `normaliseRoute` says the controller fires `routeChanged(route)`. | Name the second argument (`routeChanged(route, { replace: true })`); comment only. |
