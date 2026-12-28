---
type: Run Summary
title: 009-mission-shell-follow-ups
generated: { by: process:story-summary, at: 2026-12-28T17:51:08Z }
---

# Totals

| Phases | Review rounds | Blocking findings | Phases past the first batch | Accepted by operator | TDD check failing now | Disputed findings |
|---|---|---|---|---|---|---|
| 4 | 5 | 1 | 0 | 0 | 0 | 0 |

# Phases

| Phase | Title | Tasks done | Rounds | Blocking per round | Verdict | TDD check | Red commits | Disputed | Accepted |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Typed surface | 10/10 | 2 | 1, 0 | approved | pass | 2 | 0 | no |
| 2 | Snapshot owns the degraded rules | 10/10 | 1 | 0 | approved | pass | 1 | 0 | no |
| 3 | routeChanged replace | 8/8 | 1 | 0 | approved | pass | 1 | 0 | no |
| 4 | Tests, plant and docs | 8/8 | 1 | 0 | approved | exempt | 0 | 0 | no |

Review files: `specs/009-mission-shell-follow-ups/reviews/`.

# Landing-fold base

The landing fold (`/ocelle-land` step 7) starts at phase 1's `base.sha`,
`36d1f6e488cc9c6972f0bf6623385892fee55690` (the signed-off merge of main 58a9e14, tasks T000), never at the PR base:
`fold-history.sh` refuses a range holding that merge commit. No phase was folded, so there is no later remap commit.
