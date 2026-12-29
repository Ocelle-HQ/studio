---
type: Run Summary
title: 008-contract-remote-hardening
generated: { by: process:story-summary, at: 2026-12-29T00:14:58Z }
---

# Totals

| Phases | Review rounds | Blocking findings | Phases past the first batch | Accepted by operator | TDD check failing now | Disputed findings |
|---|---|---|---|---|---|---|
| 5 | 6 | 1 | 0 | 1 | 0 | 0 |

# Phases

| Phase | Title | Tasks done | Rounds | Blocking per round | Verdict | TDD check | Red commits | Disputed | Accepted |
|---|---|---|---|---|---|---|---|---|---|
| 1 | fetchRef leaves nothing behind | 5/5 | 1 | 0 | approved | pass | 1 | 0 | no |
| 2 | C8 checks the tag name offline | 9/9 | 1 | 0 | approved | pass | 1 | 0 | no |
| 3 | Core commit recorded and compared at update | 16/16 | 2 | 1, 0 | approved | pass | 1 | 0 | yes |
| 4 | verify-remote reads weights at the recorded commit | 7/7 | 1 | 0 | approved | pass | 1 | 0 | no |
| 5 | Stable release over an rc pin: exit 5 | 8/8 | 1 | 0 | approved | pass | 1 | 0 | no |

Review files: `specs/008-contract-remote-hardening/reviews/`.
