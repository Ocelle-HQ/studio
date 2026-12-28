# Spec check 1: fixes

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | answered (operator, answer A: fold a narrow fix; the contract checker's username rule applies the shared-account exclusion of `scripts/hygiene/rules.mjs`; hygiene gate and `HYGIENE_FORBIDDEN_NAMES` unchanged; security lens reviews it) | spec.md FR-012, US2 scenarios 5-6, SC-002, Edge Cases; checklist |
| SPEC-1-02 | answered (operator, answer A: suite mirrors CI's "Gate: mission-shell", `unit` stays dormant, `unit` test files covered by svelte-check only with a log line; follow-up drafted) | spec.md Context table, US1 intro and scenarios 1, 4, 6, FR-002, FR-003, Edge Cases, SC-001, SC-005, Assumptions, Appendix |
| SPEC-1-03 | fixed (selection source per tool per the operator's answer; why a differing selection is safe; scenario where red commit and HEAD select different suites) | spec.md FR-008, US3 scenarios 1, 5 |
| SPEC-1-04 | fixed (empty selection is exit 2) | spec.md FR-008, US3 scenario 6, Edge Cases, SC-005 |
| SPEC-1-05 | fixed ("test file" bound to `test_pathspec`; covered and uncovered entries listed) | spec.md FR-008 |
| SPEC-1-06 | fixed (plan defines owned path sets; mission-shell also owns the workspace packages it depends on) | spec.md FR-008 |
| SPEC-1-07 | fixed (scenario split) | spec.md US3 scenarios 1-2 |
| SPEC-1-08 | fixed (fixture is the criterion; mission 009 Phase 1 is a follow-up observation) | spec.md SC-001, Assumptions |
| SPEC-1-09 | fixed (cargo fetch to be measured in the plan; SC-003/SC-004 are recorded measurements with the environment named) | spec.md Context, SC-003, SC-004 |
| SPEC-1-10 | fixed (plan must show the mechanism; fixture in SC-005) | spec.md FR-007, SC-005 |
| SPEC-1-11 | fixed (op 004 defined; no-retry rule is permanent) | spec.md US4, FR-010, open question 3 |
| SPEC-1-12 | fixed (plan must decide the lockfile overlay and add a scenario for a phase that adds a package) | spec.md Edge Cases |
