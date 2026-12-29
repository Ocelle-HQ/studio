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

# Landing-fold base

Phase 1's `base.sha` is `11a748c293c03cfd55301ea40f299b7e1fd10be0`, the signed-off merge of main 58a9e14 (task T000).
A landing fold (`/ocelle-land` step 7) never starts at the PR base. The branch also holds a second merge of main,
`2a9dbff` (fd58bb4, at the phase 3/4 boundary, as the orchestrator asked), and `fold-history.sh` refuses a range
holding a merge commit. So a fold from phase 1's `base.sha` is refused too. The latest fold base that holds no merge
is phase 4's `base.sha`, `71e9fdb415895d2111040958e8d5c2685dde7ce2` (the operator's phase 3 accept), which can fold
only phases 4 and 5. No phase was folded during the run and there is no remap commit. At landing the operator chose
to skip the landing fold (gate `fold-landing` `skip`, commit 1f3de32), so the branch keeps its unfolded history.
The landing review (`reviews/landing/round-1.md`) approved with no blocking finding; the landing record is
`reviews/landing.json`. Follow-up: #181 (the rc.9999 release-order edge, phase 5 note R1-01, analysis I2).
