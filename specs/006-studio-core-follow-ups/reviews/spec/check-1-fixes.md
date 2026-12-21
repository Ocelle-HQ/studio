# Fixes for spec check 1

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed | spec.md US1 (Independent Test, input paragraph, scenarios 1–5), Edge Cases (route classification shapes), FR-001 |
| SPEC-1-02 | fixed | spec.md US2 scenario 2 |
| SPEC-1-03 | fixed | spec.md FR-006, US5 scenario 7, Edge Cases (retry while starting) |
| SPEC-1-04 | answered | spec.md FR-011, US5 scenario 5, API heading of Functional Requirements, Assumptions (semver) |
| SPEC-1-05 | fixed | spec.md FR-017, SC-001, SC-008 |
| SPEC-1-06 | fixed | spec.md FR-003, US3 scenario 4 |
| SPEC-1-09 | fixed | spec.md FR-010, US5 scenario 6 |
| SPEC-1-10 | fixed | spec.md FR-007, US5 scenario 1 (whitespace and byte-order-mark rule) |
| SPEC-1-11 | fixed | spec.md FR-004, US4 scenario 1 |
| SPEC-1-12 | fixed | spec.md US6 scenario 5, SC-008 |
| SPEC-1-13 | fixed | spec.md Edge Cases (untestable panic-during-publication bullet dropped) |
| SPEC-1-14 | fixed | spec.md header "Depends on", FR-013 |

SPEC-1-04 applies the operator's answer (a), 2026-12-21: `loopback` returns a result and refuses port 0; this item
is semver-major.

SPEC-1-07, SPEC-1-08 and the blocking-work half of SPEC-1-10 ask the plan to name test seams (an injectable
ownership scanner or `tdd-exempt.md`, a spawn-error injection point) and what bounds the leftover blocking parse
work; they are left to the plan.

The header and Assumptions also follow the renumbering: the rename spec is `specs/005-rust-crate-rename`, and the
exit-race op is op 004 (`ops/004-supervisor-exit-race`, #62).
