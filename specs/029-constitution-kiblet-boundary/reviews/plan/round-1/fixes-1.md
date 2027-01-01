# Squad round 1: fixes 1

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CORRECTNESS-1-002 | decided: (a) | spec.md D25, Terms ("Checked certificate"), FR-013, edge case for a wildcard certificate; research.md R7 |
| PLAN-CORRECTNESS-1-003 | decided: (a) | spec.md D26, FR-013, edge cases for the refused parts and for a path |
| PLAN-SECURITY-1-001 | fixed | plan.md P2 (`rust-host` string, last clauses), pinned by G8 |
| PLAN-SECURITY-1-005 | fixed | spec.md FR-019, edge case "Harmful code gets into the webview" |
| PLAN-SECURITY-1-006 | fixed | plan.md P2 (string for `lit` and `svelte`), G8, P5, Summary, Project Structure; spec.md FR-016; research.md R5; data-model.md; quickstart.md step 5 |
| PLAN-FRESH-1-001 | decided: (a) | spec.md D24, K17, FR-005, FR-009, User Story 2 scenario 5, "Actions and hosts" (four yes rows), edge case for a second rule |
| PLAN-RUST-HOST-1-001 | fixed | spec.md FR-006, FR-011, edge cases for 502, 504 and a cut-off answer and for a disconnect |
| PLAN-RUST-HOST-1-002 | fixed | spec.md FR-013, User Story 3 scenario 3, edge case for a stored choice that cannot be read |
| PLAN-RUST-HOST-1-003 | fixed | spec.md K8, FR-013, edge case for the certificate from Kiblet's own steps; research.md R7 |
| PLAN-RUST-HOST-1-005 | fixed | spec.md FR-019, edge case about Studio's memory |
| PLAN-RUST-HOST-1-006 | fixed | spec.md FR-008 |
| PLAN-RUST-HOST-1-007 | fixed | plan.md P2 (`rust-host` string), pinned by G8 |
| PLAN-DOCS-HYGIENE-1-002 | fixed | spec.md Terms, "RUL-01 and RUL-05" |
| PLAN-DOCS-HYGIENE-1-003 | fixed | plan.md P3 (header, "021 D7", "021 D8", "029 plan P2", name of G7) |
| PLAN-DOCS-HYGIENE-1-004 | fixed | spec.md status line; plan.md P4 |
| PLAN-DOCS-HYGIENE-1-005 | fixed | research.md R5 (terms, excluded folders, every hit) |
| PLAN-ARCHITECTURE-1-001 | fixed | plan.md P2 (profile bullet, row `crates/`), pinned by G12 |
| PLAN-ARCHITECTURE-1-002 | fixed | plan.md P2 (hosts row), G12, Summary, Project Structure; data-model.md; quickstart.md step 5 |
| PLAN-ARCHITECTURE-1-003 | fixed | plan.md P5; research.md R5 |

The rows of plan.md P4 are applied to spec.md. SC-002 now counts 45 edge cases and SC-003 counts 26 decision points.
Duplicates are resolved with the finding that they duplicate.

## Beyond the refuter's text

The `lit` and `svelte` string in plan.md P2 also says: "before every yes the page shows every field of the item in full
with hidden characters marked". The refuter wrote the string before the operator decided D24. That duty is built in the
page, and a phase that touches only the page gets no other lens that names Kiblet. G8 pins the string with this clause.

## Readings to confirm at the plan gate

The operator has not decided these points separately. The spec had to put them into exact words.

1. A certificate that names the entered address exactly is accepted, also if it holds a wildcard name too. The wildcard
   name itself never counts. (D25, Terms, FR-013)
2. If a server error comes back, also from a server in front of Kiblet, or an answer is cut off or cannot be read,
   Studio treats it as a lost answer. This holds for every write and for a disconnect. (FR-006, FR-011)
3. If Kiblet clearly refuses, with a code, that is a refusal and not a lost answer, also if Studio does not know the
   code. (FR-006)
4. If Studio cannot read which certificate you chose for an address, it sends nothing secret. You choose the file again
   or remove the choice, outside the page. (FR-013)
5. If that stored choice is gone without a trace, Studio cannot notice it. The password window then says that it uses
   what the computer trusts. (FR-013)
6. The certificate from Kiblet's own steps is accepted as a chosen file, although it is marked as an authority. The
   server must show exactly this certificate, and all other checks stay. (K8, FR-013)
7. Studio does not promise protection against harmful code that draws a false password window in the page. Whoever types
   the password there loses it. (FR-019)
8. Studio does not promise protection when the operating system writes memory into a file, such as a crash dump, swap or
   hibernation. Studio itself writes neither secret there. (FR-019)
9. "Every field" of a rule means the text, the reason, the priority, the source, the links and where it applies. For a
   question it means the title, the text, the earlier text if there is one, and the decisions. A long item may scroll.
   (D24, FR-009)
10. The rule about showing everything holds for every kind of yes: an approval, a written version, a release for public
    projects and "treat as accepted". It does not hold for a rejection, a stop or "leave out". (D24, FR-005)
11. The ban on secrets in tests and logs is about your real password and sign-in. Tests may use made-up values that are
    visibly examples. (FR-008)
