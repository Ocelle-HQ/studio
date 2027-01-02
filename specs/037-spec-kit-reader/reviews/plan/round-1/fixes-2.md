# Squad round 1: fixes 2

The unresolved row of `verify-1.md`, with the operator's Decision from `refute.md` (relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck on 2027-01-02). Two verify notes on resolved rows are also addressed: spec FR-003 and
the root-disappears edge case now follow research.md R2's port mapping, and plan.md § Operator decisions records
that moving the PLAN-CI-PERF-1-001 (a) retarget to phase 2 is the operator's relayed instruction. These spec edits
join the FR-004 change for the operator's re-approval at the plan gate.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-TESTABILITY-1-001 | decided: (a) | spec.md FR-025 (names phase 1's `tdd-exempt.md` kind `no-behaviour` as its one exception, seeded cases still shown failing against an accept-all stub); plan.md Input, Source tree, Constitution Check VIII (cites FR-025) |
| PLAN-ARCHITECTURE-1-005 | fixed | spec.md FR-003 and Edge Cases "The project root disappears" (read `Unavailable` maps to `transport`, per research.md R2) |
| PLAN-CI-PERF-1-001 | decided: (a) | plan.md § Operator decisions (phase 2 placement recorded as the operator's relayed instruction; phase 3 re-runs the gate-proof evidence) |
