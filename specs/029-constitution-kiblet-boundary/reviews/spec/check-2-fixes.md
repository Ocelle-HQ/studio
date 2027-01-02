# Fixes for spec check 2

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-2-01 | fixed | Terms, "Checked certificate": accepted by the certificate rule, valid now, made for the entered address; edge case for `localhost` has its result |
| SPEC-2-02 | fixed | FR-019 and a new edge case name the false address; FR-013: the page cannot change or remove a chosen file, and what the person then sees |
| SPEC-2-03 | fixed | FR-010: the secret goes only to the old address under the old rule, to end the sign-in; FR-011: a failed check counts as no answer |
| SPEC-2-04 | fixed | FR-023, new |
| SPEC-2-05 | fixed | "Settled text", below the table of T1 to T4 |
| SPEC-2-06 | fixed | FR-010: the path is part of the binding |
| SPEC-2-07 | fixed | FR-010, "When Studio ends"; edge case |
| SPEC-2-08 | fixed | FR-006, first item |
| SPEC-2-09 | fixed | User Story 3, scenario 5; FR-018 on the file window. FR-019 and FR-022 keep their edge cases as their check |

## Readings to confirm at the gate

The operator has not decided these points separately. The spec had to put them into exact words. This is the full list;
it replaces the one in `check-1-fixes.md`.

From check 1:

1. The rules for a press on Approve (D4) and for typing the password once (D20) also hold for a question answered with
   "treat as accepted".
2. "Read" (D17) means rules, their versions, questions, previews and projects. Studio does not read keys, other
   sign-ins, sources or reports.
3. If the person chooses another certificate file for the same address, they sign in again.
4. If the person enters another address while connected, Studio disconnects from the old one.

New with check 2:

5. The certificate must be made for exactly the address that the person entered. With the certificate from Kiblet's own
   steps, `127.0.0.1` works and `localhost` is refused.
6. A chosen certificate file can be changed or removed only outside the page. After that the person signs in again.
7. After this record has landed, it changes only in a governance-security pull request with the operator's approval.
8. "Hosts" in the settled text means the desktop app and the dashboard, not the servers.
9. A sign-in belongs to the whole address, also its path. Another path counts as another Kiblet.
10. If the check of the certificate fails while the person disconnects, Studio treats it as no answer: it forgets the
    sign-in and says that it may still work at Kiblet.
11. When Studio is closed without a disconnect, it does not end the sign-in at Kiblet. The sign-in may work there until
    its end.
12. Principle V does not reach the file window of the operating system either.

Already in the spec at check 1 or 2, and also more exact than the answers:

13. The password window shows the whole text of the rule or question and marks invisible characters (FR-009).
14. If Kiblet asks for a wait, the press no longer counts. The person presses again after the wait (FR-006).
15. Before a yes, the screen must show the versions in force that the yes ends. Before a separate yes for public
    projects, it must show the preview (FR-005).
16. Studio follows no redirect and refuses an address that contains a secret (FR-013, FR-014).
17. An ended sign-in stays in memory for at most 90 days, only to help with the next sign-in (FR-010).
