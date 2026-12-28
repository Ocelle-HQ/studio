# Squad round 1: fixes 1

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-ARCHITECTURE-1-001 | decided: (a) | spec.md (fork table, US2 scenario 9, FR-011, Assumptions, Key Entities); plan.md (Summary, Constitution Check IX, D6, D7 Scope check, D10, source list); research.md R-6; data-model.md Approvals file; quickstart.md |
| PLAN-ARCHITECTURE-1-004 | fixed | plan.md Constraints, D9 (knowledge-run parity limit) |
| PLAN-ARCHITECTURE-1-005 | fixed | spec.md Terms, US2 scenario 4; plan.md D3 (gate not `architecture`), D7 T8; data-model.md Gate row |
| PLAN-ARCHITECTURE-1-006 | fixed | plan.md Technical Context (Node.js 22) |
| PLAN-CI-PERF-1-001 | fixed | plan.md D7 Test list (sync-check.test.mjs), Quality gates row, source list; quickstart.md |
| PLAN-CI-PERF-1-002 | fixed | plan.md D7 (red tests import only existing symbols) |
| PLAN-CORRECTNESS-1-001 | fixed | plan.md D5 (no RETURN trap; subshell with EXIT trap or explicit cleanup), D7 T15 |
| PLAN-CORRECTNESS-1-002 | fixed | plan.md D4 (required `gitBytes`, fail closed, line 316 passes `gitBytes(root)`), D7 injected readers, T14, receipt e2e through the CLI; research.md R-4 |
| PLAN-CORRECTNESS-1-003 | fixed | spec.md Terms; plan.md D3 (1200-byte cap), D7 S6, T8; research.md R-3; data-model.md Gate row |
| PLAN-CORRECTNESS-1-004 | decided: (c) | spec.md (fork table, Terms, US2 scenario 4, Edge Cases); plan.md D2 step 7, D3 HEAD note, D7 S7, T8; research.md R-2; data-model.md |
| PLAN-CORRECTNESS-1-005 | fixed | spec.md Terms (Gate-only change), US2 scenario 8; plan.md D2 step 5, D4, D7 T8; data-model.md Gate-only change |
| PLAN-CORRECTNESS-1-007 | fixed | plan.md D2 step 3 (node form) |
| PLAN-CORRECTNESS-1-008 | fixed | plan.md D7 (`test:scripts` entry in the green commit), Testing, Constitution Check VIII, source list |
| PLAN-CORRECTNESS-1-010 | disputed: `git branch --show-current` is `claude/op-026-approvals-staleness`, the branch both headers name; the `BRANCH` that check-prerequisites.sh prints is the feature directory name, and the other specs also record their git branch. Headers left unchanged | - |
| PLAN-FRESH-1-001 | decided: (a) | spec.md (fork table, Terms, US1 scenario 5, US2 scenario 7, Edge Cases, FR-012); plan.md Summary, D1 call-site table, D7 E2, E3, T13, source list (both units.sh copies); research.md R-5; data-model.md |
| PLAN-FRESH-1-002 | fixed | spec.md Terms; plan.md D3 (at most 200 bytes outside 0x80-0xBF), D7 T8; research.md R-3; data-model.md |
| PLAN-SECURITY-1-002 | decided: (a) | spec.md (fork table, Terms, FR-004, US2 scenario 4); plan.md D3 (C0 and DEL refused), D7 S5 without CR, T8 CR and ESC sub-cases; research.md R-3; data-model.md |
| PLAN-SECURITY-1-004 | fixed | spec.md Terms; plan.md D3 time bounds, D7 T8 (month 13, hour 24); data-model.md |
