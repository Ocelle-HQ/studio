# Spec check 1: fixes

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed | spec.md FR-013 (new: the two allowed forms of a historical-mission reference, record path `kitty-specs/kitty-core-01M50D10...` or the phrase "the kitty-core mission" from the hygiene legacy-reference table; other forms reworded; `contracts/kitty-core-api.md` citations rewritten to the record path), FR-010 (legacy-reference table excluded), FR-012, SC-001, US1 scenario 4, Edge Cases |
| SPEC-1-02 | fixed | spec.md FR-010 (the hygiene allow-list entry and its test quoting the vendored listbox example stay unchanged and are excluded from the FR-012 check) |
| SPEC-1-03 | fixed | spec.md FR-010 (mission-shell brand copy, its tests and the README lines documenting it stay unchanged and are excluded), FR-009 and US4 scenario 3 (exemption for that README text); per the operator answer to SPEC-1-04 |
| SPEC-1-04 | answered | spec.md Input, FR-010, FR-009, US4 scenario 3: (a) left to the Ocelle migration |
| SPEC-1-05 | fixed | spec.md US1 scenario 2, SC-002, FR-007: base tests all present (by renamed name) and passing, none newly skipped or ignored, plus the new tests for the changed names |
| SPEC-1-06 | fixed | spec.md US3 scenario 3, SC-006 (new), Assumptions: the hygiene gate exits 0 on the mission branch head before merge; the orchestrator-declared exception is removed; the ordering on triage 011 is recorded |
| SPEC-1-07 | answered | spec.md Input, Assumptions (ordering dependency): (a) land after triage 011, no exception to constitution VII |
| SPEC-1-08 | fixed | spec.md FR-006a (new: thread-name and temp-directory prefixes), FR-009, FR-012, Key Entities "Crate-owned name" |
| SPEC-1-09 | fixed | spec.md US3 scenario 4 (new), FR-012 (the gate's plant gains a leg for the check) |
| SPEC-1-10 | fixed | spec.md FR-009 ("Kitty core" / "Kitty stub" become "Studio core" / "Studio stub"), Key Entities, FR-012 |
| SPEC-1-11 | fixed | spec.md SC-005, US4 scenario 1: each README stub and service command, run verbatim on a clean checkout, exits 0 and the stub answers a read |
| SPEC-1-12 | fixed | spec.md Assumptions: op 004 (`ops/004-supervisor-exit-race`, #62, renumbered from op 001) merged with the "Known flake" paragraph removed is a precondition checked before implementation starts; Edge Cases updated to op 004 |
| SPEC-1-13 | fixed | spec.md FR-003 (source file name dropped), Edge Cases (Git history now states the outcome only; the commit layout is left to the plan) |

Other: the spec directory renumber (001 to 005) needed no self-reference change in `spec.md`; op 001 references
now name op 004.
