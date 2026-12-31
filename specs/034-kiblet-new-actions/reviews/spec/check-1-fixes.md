# Fixes for spec check 1

The operator's answer is of 2026-12-31. "Addition" means the text for the record of 029 that `spec.md` quotes.

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed | Addition, first paragraph and Terms: each new meaning of "item" holds only for its own action; for every yes the item stays one version or one question |
| SPEC-1-02 | fixed | Addition, Terms ("Group", "Entry", "part"); FR-025, second and third point; two examples with a group |
| SPEC-1-03 | fixed | Addition, FR-025: a known change sends nothing, as #211 says; with an unknown change the write names only what was shown; two examples; User Story 2, scenario 3 |
| SPEC-1-04 | answered | Operator: "Accept all three". Addition, "Accepted risk": the words of #213, then the three effects. Effects that the questions did not name are listed apart and said to be so |
| SPEC-1-05 | fixed | Background; Addition, row 1 names T2, with the reason below the table |
| SPEC-1-06 | fixed | Addition, FR-025, first paragraph |
| SPEC-1-07 | fixed | Addition, FR-025, point on the lost answer; one example |
| SPEC-1-08 | disputed: left out for now, because the words of the confirmation come from #211 and adding to them is the operator's choice; see the open question below | Assumptions |
| SPEC-1-09 | fixed | Addition, FR-024 |
| SPEC-1-10 | fixed | Addition, sentence above the facts table |
| SPEC-1-11 | fixed | SC-001 |
| SPEC-1-12 | fixed | MR-003 |
| SPEC-1-13 | fixed | User Story 1, scenario 4 |

SC-002 now counts 14 examples. The table of #213, the constitution and the record of 029 are not changed.

## Readings to confirm at the gate

The operator did not decide these.

1. A group inside an entry is left out only as a whole, and at least two parts stay. #211 says "at least two stay" and
   puts taking one correction out of a group out of scope; it does not name parts.
2. The parts that stay do not have to be from different projects. The text sets no such condition, because #211 has none.
3. If Studio knows of a change, also in a part that was left out, it sends nothing. If it does not know, it may send the
   answer for exactly what was shown. #211 decides only the first case, and does not name parts that were left out.
4. If the result of a lost answer cannot be read, Studio says that it is unknown. This follows D5, which has it for a
   question.
5. For a yes to a rule from corrections, this record does not demand that the corrections are shown. #211 asks its screens
   to show them.
6. `/owner/reports`, drift reports and requests for an exception stay refused.

## Not told to the operator so far

The questions about the accepted risk did not name these. The addition says so.

- A separated pair is not shown again.
- Joined corrections can be separated again only through a proposal that comes from them, as far as Kiblet's text says.
- Joining can bring a group to the number at which a rule is due. That rule still needs its own yes.

## Open question for the operator

SPEC-1-08: The corrections of a proposal that are separated never come into one group again (K19), and a refused pair of
an entry is not shown again (K20). Should the screen say this before the person answers? #211 does not ask for it now.
