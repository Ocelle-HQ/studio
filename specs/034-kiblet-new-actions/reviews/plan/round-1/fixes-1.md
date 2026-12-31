# Squad round 1: fixes 1

"Addition" means the text for the record of 029 that `spec.md` quotes. The record itself is not edited yet.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CORRECTNESS-1-003 | fixed | plan.md P2, `lit` and `svelte` |
| PLAN-CORRECTNESS-1-004 | fixed | Addition, FR-025, second point; one example |
| PLAN-CORRECTNESS-1-005 | fixed | Addition, "Actions and hosts", rows 2, 3 and 5 and the sentence below the table; Background |
| PLAN-CORRECTNESS-1-006 | fixed | Addition, "Actions and hosts", row 4 |
| PLAN-SECURITY-1-001 | fixed, as accepted | Addition, "Accepted risk", fourth accepted effect; see below |
| PLAN-SECURITY-1-002 | fixed | Addition, FR-027; User Story 1, scenario 4; plan.md P2, all three strings |
| PLAN-FRESH-1-003 | fixed | plan.md P2, all three strings; MR-004 |
| PLAN-FRESH-1-004 | fixed | plan.md P2, `lit` and `svelte` |
| PLAN-FRESH-1-005 | fixed | Addition, second sentence below the table "Actions and hosts" |
| PLAN-FRESH-1-008 | fixed | Addition, second paragraph |
| PLAN-RUST-HOST-1-001 | fixed | Addition, FR-025, third point; one example changed and one added; User Story 2, scenario 4 |
| PLAN-RUST-HOST-1-002 | fixed | plan.md P2, `rust-host`; G8 pins the strings of P2 |
| PLAN-RUST-HOST-1-004 | fixed | plan.md P2, `rust-host`; MR-004 |
| PLAN-DOCS-HYGIENE-1-001 | fixed | Addition, first paragraph; "Accepted risk", last sentence |
| PLAN-DOCS-HYGIENE-1-005 | fixed | Addition, FR-024 |
| PLAN-ARCHITECTURE-1-001 | fixed | Addition, K20 and two refused examples; User Story 2, scenario 5; MR-004; SC-002 (18 examples); plan.md P5; quickstart.md |

Duplicates are resolved with the finding that they duplicate.

## The operator's answer to PLAN-SECURITY-1-001

`refute.md` says to list the larger reach of reading among the effects that the questions did not name, and not as
accepted. That was right when it was written. On 2026-12-31, after the refutation, the operator was asked about exactly this
effect: harmful code in the page could, while the person is signed in, also make the app fetch texts that the person has
not opened (corrections, groups, map data and search results from all their projects in Kiblet); it still could not approve
a rule that way. The answer was "Accept". So the addition lists it as accepted, and this replaces the wording in
`refute.md`. `approvals.md` has no row for this answer yet.

## Where the text differs from the refuter's words

- The first paragraph names the spec gate and the readings 1 to 6, and not "the gates": that is what the gate row holds.
- The addition says of the last two effects of joining that the operator was told them and confirmed them. It does not call
  them accepted as a risk.
- The lens strings name the private text as FR-027 does, with the reason of a proposal, and say more clearly that only a
  written rule is meant by "until it is sent".
- In MR-004 the full text and the lasting effect are asked of `lit` and `svelte` only. The refuter's `rust-host` string does
  not have them, because the page shows them.

## Not checked

Kiblet was not reachable from here (HTTP 403). `/owner/reports` at `5c1dee48` was not opened again; it rests on the reading
in triage 034 and the spec checks. Whether Kiblet issue 31 says what happens to a group inside an entry was not checked
either, so K20 says that it is not known.

## For the plan gate

Every sentence of the addition whose meaning differs from the version approved at the spec gate (`683fa589`):

1. First paragraph: a part of the accepted risk, not only D29, was decided when the operator was asked again.
2. First paragraph: the operator confirmed the readings 1 to 6 at the spec gate.
3. Second paragraph: FR-023 holds for the addition too, so it changes only in a governance-security pull request with the
   operator's approval.
4. Second paragraph: where the old text speaks of the closed list or its table, the new table counts too.
5. Table, the two answers to an entry and "needs no rule": the last column also names T2 (one act for exactly one item).
6. Table, writing a rule from joined corrections: the last column also names FR-026 (never part of joining).
7. Below the table: it is not known whether any of the new writes changes a waiting version of a rule; before, the text said
   this only of separating a proposal. One act for one item is enough in either case.
8. Below the table, new: reading corrections and groups includes the entries in which Kiblet shows them, and which
   corrections a proposal comes from.
9. FR-024: the refused list of reports is the one in Kiblet's owner interface at `5c1dee48`, not the one of "today".
10. FR-025, new: the parts of an entry that stay may be from the same project.
11. FR-025, new: a proposal and a group are named with exactly the corrections that were shown in them, or with a state that
    Kiblet refuses when it has changed.
12. FR-025, new: an identifier alone is not enough.
13. FR-027: also the text and reason of a proposal from corrections, a rule being written from joined corrections until it is
    sent, and the results of a search stay only in memory and out of logs, diagnostics, crash messages and files.
14. Example changed: with C left out, the write names the group of A with its three shown corrections, and the correction of
    B.
15. Example, new: the group of A grew unseen; the write covers only what was shown, or Kiblet refuses it, or the action is
    not connected.
16. Example, new: two corrections of A stay and B is left out; this is allowed.
17. Example, new: "needs no rule" after one press without a confirmation is refused.
18. Example, new: "They do not belong together" on a screen that did not say that this is lasting is refused.
19. Accepted risk, new: harmful code could, while the person is signed in, also make Studio fetch texts that the person has
    not opened, from all their projects in Kiblet. Reading needs no act for each item. It cannot approve a rule with that.
    The operator accepted this on 2026-12-31.
20. Accepted risk, new: the operator was told at the spec gate that joined corrections can be separated again only through a
    proposal, as far as Kiblet's text says, and that joining can reach the number at which a rule is due, and confirmed
    both.
21. K20, new: Kiblet's text, as read, does not say what "do not belong together" does to a group inside an entry.
22. K20, new: #214 checks this before it connects that answer for such an entry, and the screen then says what happens to the
    group.
