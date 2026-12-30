---
verify: 1
input_digest: sha256:3156a3296d351efeb13b669ab3deb5d0c3779f1a825a44fa5658089b483a34b7
---

# Squad round 1: verify 1

| ID | Status | Reason |
|----|--------|--------|
| PLAN-CORRECTNESS-1-002 | resolved | Option (a) as decided. spec.md D25 records the choice with its accepted cost; Terms ("Checked certificate"), FR-013 and the `*.example.com` edge case refuse a wildcard name with and without a chosen file. The added point, that a certificate which also names the address exactly passes, follows from the same words and is the same in all three places. |
| PLAN-CORRECTNESS-1-003 | resolved | Option (a) as decided. spec.md D26, FR-013 and the edge case refuse a user name, a password, a query and a fragment. A path is allowed, with the cost named, and stays part of the address in FR-010. The untestable "contains a secret" is gone. |
| PLAN-SECURITY-1-001 | resolved | The `rust-host` string in plan.md P2 now says that the password is forgotten directly after the request that needs it, with the D20 case, and that only the sign-in secret is kept in memory. The list of places matches FR-008, "diagnostic report" and "file" included. G8 pins the string. |
| PLAN-SECURITY-1-005 | resolved | spec.md FR-019 names the drawn imitation of the password window and says that the page itself never asks for the password. The existing edge case "Harmful code gets into the webview" says the same. |
| PLAN-SECURITY-1-006 | resolved | plan.md P2 gives `lit` and `svelte` one common string with the press for one item, the confirmation, the refused triggers, no password field and no choice of a certificate file. G8, P5, Summary, Project Structure, FR-016, research.md R5, data-model.md and quickstart.md step 5 all name the three lenses. The added clause about every field follows D24 and is no new rule. |
| PLAN-FRESH-1-001 | resolved | Option (a) as decided. spec.md D24, FR-005 and FR-009 require the whole item, literal and with hidden characters marked, before every yes with or without the password window. User Story 2 scenario 5, the edge case for a second rule and the four yes rows of "Actions and hosts" agree. K17 records `earlierText`, and FR-009 lists it for a question with the decisions. |
| PLAN-RUST-HOST-1-001 | resolved | spec.md FR-006 counts every answer that is neither the described success nor a refusal of Kiblet with a `code` as lost, every 5xx and a cut-off or unreadable answer included. FR-011 uses the same definition for a disconnect, and two edge cases cover it. The closed pair 500 and 503 is gone from plan.md P4. |
| PLAN-RUST-HOST-1-002 | resolved | spec.md FR-013 fails closed when the stored choice cannot be read and says that a read error never counts as "no file". User Story 3 scenario 3 and an edge case agree. The case of a store that is gone without a trace is named. |
| PLAN-RUST-HOST-1-003 | resolved | spec.md K8 records the `CA:TRUE` mark with its source. FR-013 and a new edge case accept exactly this chosen certificate when all points of "Checked certificate" hold, beside the unchanged refusal of what an authority issued (D23). research.md R7 has the probe and its consequence for #191. |
| PLAN-RUST-HOST-1-005 | resolved | spec.md FR-019 names crash dump, swap and hibernation. The edge case now says "Studio stores nothing that it could read later (D6)" and excludes files that the operating system writes. |
| PLAN-RUST-HOST-1-006 | resolved | spec.md FR-008 limits the ban to the real values of a person, allows made-up values in tests of the adapter, and keeps both secrets out of the fixtures of the screens and the shell. |
| PLAN-RUST-HOST-1-007 | resolved | The `rust-host` string in plan.md P2 names the one allowed second sending, after a refusal for a missing sign-in or fresh proof and directly after the password. This agrees with FR-006. G8 pins it. |
| PLAN-DOCS-HYGIENE-1-002 | resolved | spec.md Terms links RUL-01 and RUL-05 at the full commit, where the file exists, and says that O1 and T3 replace the password field drawn inside the page. D4 is unchanged. |
| PLAN-DOCS-HYGIENE-1-003 | resolved | plan.md P3 gives the red commit the task: a header for both missions that names the read of G13, "021 D7", "021 D8" and "029 plan P2" in names and messages, and the new date and version in the name of G7. The assertions of G1 to G5 and G9 stay. |
| PLAN-DOCS-HYGIENE-1-004 | resolved | spec.md line 7 says "Approved (2026-12-30, `approvals.md`)". plan.md P3 and P4 place this before G13 pins the record. |
| PLAN-DOCS-HYGIENE-1-005 | resolved | research.md R5 names six terms, the options and the excluded folders. The search was run again at the mission base, and it returns exactly the listed files and lines, the three PNG files included. |
| PLAN-ARCHITECTURE-1-001 | resolved | In plan.md P2 the profile bullet and the `crates/` sentence both limit the rule to "in the Studio app", as the lenses do. G12 pins both, which fits D21 and FR-022. |
| PLAN-ARCHITECTURE-1-002 | resolved | plan.md P2 adds the password window and the limit of the dashboard to the hosts row, with the decision record as a source. G12 checks each sentence in its own row. Summary, Project Structure, data-model.md and quickstart.md step 5 say two rows. |
| PLAN-ARCHITECTURE-1-003 | resolved | research.md R5 names `README.md:344` as not found by the terms. plan.md P5 gives the change of that sentence to the change that adds the adapter (#189 or #191). |

No new contradiction was found between spec.md, plan.md, research.md, data-model.md and quickstart.md. The counts were
checked: 45 edge cases (SC-002), 26 decision points (SC-003), 20 cells (SC-001), six derived texts in three files, and
the guards that are red at the base (G6, G7, G8, G10 and G12) in plan.md and quickstart.md.
