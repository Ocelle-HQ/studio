# Squad round 1: fixes 5

The unresolved row of `verify-4.md` and three wording fixes of the third `analysis-report.md`. The operator allowed
this pass (approvals.md, `squad-batch`, more-rounds). `spec.md` is not changed, and nothing that earlier passes
resolved is undone.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-SECURITY-1-003, I1 | fixed | contracts/intents.md host duty 1 (a changed public flag gives the preview a new number, in the same `view`), duties 3 and 4 (shorter); data-model.md § Order, "What is compared" (tests); plan.md D3; tasks.md T025, T041 |
| I3 | fixed | `Snapshot.reach` is now `Snapshot.publicNow`: data-model.md, plan.md D4, tasks.md T010, T026, T032, T033, T046 |
| E1 | fixed | tasks.md T054 |
| I2 | fixed | tasks.md T056; contracts/story-catalogue.md intro |
| G1 | no change | the orchestrator tells the operator |

The case of `verify-4.md`, by reading: preview 1 is supplied while X is public. X becomes private, so the preview gets
the number 2, and the person goes on. X becomes public again, so the host has number 3. The yes names 2, whose flag
differs from that of 3, so duty 4 does not send it. After "Go on with the new state" the next yes names 3 and is not
refused.

The screen still compares the flags itself, also if a host breaks duty 1. The records of earlier passes keep the old
name `reach` and the old text of duty 4.
