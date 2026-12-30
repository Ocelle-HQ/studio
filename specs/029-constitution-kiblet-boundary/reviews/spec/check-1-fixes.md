# Fixes for spec check 1

Answers of the operator are of 2026-12-30.

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed | FR-009: the address as the adapter uses it; a stored item as read from Kiblet; a written version as the exact content that is sent; the whole text of the item, never an identifier alone; invisible characters marked |
| SPEC-1-02 | fixed | FR-005, K11, two edge cases: only versions in force that the yes ends must be shown before; waiting versions that become outdated need not |
| SPEC-1-03 | fixed | K3 and the reason in D5 corrected; new edge case "The answer to a question is lost" |
| SPEC-1-04 | fixed | FR-019 lists the limits; K14 and K15 new; edge cases for Studio's memory and for the webview. D6 (memory only) removes the case of secure storage. That another program can read the memory is stated as depending on the system and not tested |
| SPEC-1-05 | fixed | FR-010: bound to scheme, host, port and the certificate rule used at the sign-in; what another address, another chosen file and a replaced certificate do; the ended sign-in goes at the next sign-in, on disconnect, when Studio ends, at the latest 90 days after its begin |
| SPEC-1-06 | answered | D1 (a); option (b) names its place; FR-001 |
| SPEC-1-07 | answered | D2 (a); option (c), desktop host only, added; FR-002, FR-015 |
| SPEC-1-08 | answered | D3 (a); FR-005 |
| SPEC-1-09 | answered | D4 (a); option (c), password for each yes, added; (a) and (b) say which press counts; FR-004 |
| SPEC-1-10 | answered | D5 (a), with the rule for questions; FR-006 |
| SPEC-1-11 | answered | D6 (c), memory only on every computer, added as an option; FR-010; Background and Assumptions say that this differs from #188 and that #191 must follow it |
| SPEC-1-12 | answered | D7 (a), with the corrected cost; FR-011 |
| SPEC-1-13 | answered | D8 (a), with the three descriptions corrected; K8; FR-013 |
| SPEC-1-14 | answered | D9 (c), added as an option; FR-013; two edge cases |
| SPEC-1-15 | answered | D10 (a); K7 and both descriptions corrected; FR-013 |
| SPEC-1-16 | answered | D11 (a); it says what stays in this record and that the constitution points to it (T4) |
| SPEC-1-17 | answered | D12 (a), with the parts of principle IV that apply and what replaces the rest; FR-018 |
| SPEC-1-18 | answered | D13 (a) |
| SPEC-1-19 | answered | D14 (b), with both missing facts; scope amendment in `approvals.md`; User Story 5, FR-021, SC-006, Out of scope |
| SPEC-1-20 | answered | D15; "Settled text" holds draft A and the surrounding edits verbatim. See open question 1 |
| SPEC-1-21 | answered | D16 (a), new; FR-004; User Story 2, scenario 4 |
| SPEC-1-22 | answered | D17 (a), new; FR-003; User Story 1, scenario 4 |
| SPEC-1-23 | answered | D18 (a), new; FR-005; two edge cases |
| SPEC-1-24 | answered | D19 (a), new; FR-013 |
| SPEC-1-25 | answered | D20 (a), new; FR-007 |
| SPEC-1-26 | fixed | FR-004 (what a remembered answer is), FR-006 (how long an act lasts) |
| SPEC-1-27 | fixed | User Story 2, scenario 3; FR-006; K12 |
| SPEC-1-28 | fixed | SC-001, User Story 1, last column of "Actions and hosts" with the names T1 to T4 |
| SPEC-1-29 | fixed | "Actions and hosts": projects and versions of a rule added to the row for reading |
| SPEC-1-30 | fixed | five edge cases added |
| SPEC-1-31 | fixed | no change needed, as the check says |

## Open questions for the operator

The spec does not answer these.

1. Does the Kiblet rule also bind Studio's own development tooling? The last sentence of principle II limits only "the
   read rules above" to the product hosts (SPEC-1-20). The settled text does not say it for writing.
2. Where does the person choose the certificate file (D9), and does the password window show which certificate rule is
   used? If the choice is made in the page, harmful code in the webview could suggest another address together with
   another file. The password window shows the address (FR-009), but nothing yet about the certificate.
3. May the chosen file (D9) hold the person's own certificate authority, so that a certificate issued by it passes? The
   answer says "only that certificate counts", and the spec repeats it without deciding this case.

## Readings to confirm at the gate

Here the spec had to put an answer into exact words.

- D4 and D20 speak of a rule. The spec applies both also to a question answered with "treat as accepted".
- D17 allows "read". The spec lists what the screens need: rules, their versions, questions, previews and projects.
  Reading keys, other sign-ins, sources or reports is therefore refused.
- FR-010: choosing another certificate file for the same address needs a new sign-in.
- FR-010 and the edge case: entering another address while connected counts as disconnecting from the old one.
