---
verify: 1
input_digest: sha256:09e2b60515f348eb9c97e150e27e83049d0876bc23220ef2b9fad0bf06811339
---

# Squad round 1: verify 1

"Addition" means the text for the record of 029 that `spec.md` quotes. Checked also: on a copy in memory, the record with
both edits put in and taken out again has the digest that the guard pins today; the table "Examples" has 18 rows; the guard
passes today (13 of 13). Not checked: Kiblet's issues and its owner interface.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-CORRECTNESS-1-003 | resolved | The `lit` and `svelte` string of plan.md P2 says that only whole parts are left out, that at least two stay, and that leaving one out needs no confirmation and is not the "leave out" of a question. |
| PLAN-CORRECTNESS-1-004 | resolved | FR-025, second point, says that the parts that stay may be from the same project; an allowed example shows it. |
| PLAN-CORRECTNESS-1-005 | resolved | Rows 2, 3 and 5 name T2. The sentence below the table and the Background speak of all four writes and say that Kiblet's text leaves the effect on a waiting version open. |
| PLAN-CORRECTNESS-1-006 | resolved | The last column of row 4 names FR-026. |
| PLAN-SECURITY-1-001 | resolved | "Accepted risk" names the larger reach of reading as the fourth accepted effect. This follows the operator's later answer (`approvals.md`, gate `accepted-risk`), which replaces "not as accepted" in `refute.md`. The text claims no more than that answer: only while signed in, and no approval that way. The third effect and the read rows are unchanged. |
| PLAN-SECURITY-1-002 | resolved | FR-027 also lists the text and reason of a proposal from corrections, an unsent rule from joined corrections, and the results of a search. All three lens strings have the same list. |
| PLAN-FRESH-1-003 | resolved | All three strings stop the write on a known change of the proposal, the entry (also a part that was left out) or the group, as FR-025 does. |
| PLAN-FRESH-1-004 | resolved | The `lit` and `svelte` string names the data, "in memory" and all five places of FR-027. From "the text of corrections and groups" to the end it equals the `rust-host` string. |
| PLAN-FRESH-1-005 | resolved | A sentence below the table says that reading corrections and groups includes the entries, and which corrections a proposal comes from. The row keeps its words. |
| PLAN-FRESH-1-008 | resolved | The second paragraph of the addition says "FR-002 to FR-023", and that the new table counts where D17 and FR-003 speak of the closed list or the table. |
| PLAN-RUST-HOST-1-001 | resolved | FR-025, third point, demands the shown corrections or a state that Kiblet refuses when it has changed; an identifier alone is not enough. The example with C left out names the three shown corrections, and a new one has the unseen fourth correction. |
| PLAN-RUST-HOST-1-002 | resolved | The `rust-host` string names the new writes, the confirmation for the first and the last, one press for an entry, the corrections inside a group or a proposal, and made-up fixtures. G8 pins the strings of P2. |
| PLAN-RUST-HOST-1-004 | resolved | The `rust-host` string says when an action is not connected and goes back to the operator; MR-004 asks for it. |
| PLAN-DOCS-HYGIENE-1-001 | resolved | The first paragraph names the spec gate, the readings 1 to 6 and `approvals.md`. "Accepted risk" says that the operator confirmed the last two effects, does not call them accepted, and keeps the first one apart. |
| PLAN-DOCS-HYGIENE-1-005 | resolved | FR-024 names Kiblet's owner interface at `5c1dee48`. `fixes-1.md` says that the path was not opened again, as `refute.md` allows. |
| PLAN-ARCHITECTURE-1-001 | resolved | K20 says that the effect on a group inside an entry is not known and that #214 checks it before it connects that answer. Both refused examples are there, MR-004 names the two limits, SC-002 counts 18, and plan.md P5 gives the result of each note. |
