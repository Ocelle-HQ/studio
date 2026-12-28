# Squad round 1: fixes 1

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CORRECTNESS-1-001 | fixed | plan.md Summary item 4, Technical Context (Testing), Constitution Check VIII, Project Structure, Phasing step 1 and 2; data-model.md `test:scripts` row; research.md R2 |
| PLAN-CORRECTNESS-1-002 | decided: (b) | plan.md Phasing (orchestrator runs phase 1 by hand; constitution commit between the implementer's report and `tdd-check.sh 1`; step 8 exception to be recorded in tasks.md as an approved deviation), Constitution Check VIII |
| PLAN-CORRECTNESS-1-003 | fixed | spec.md Assumptions (guard is the red commit, no `tdd-exempt.md`, G8 pins the lens, sync check does not read `classes.json`), FR-008, US4 scenario 3; research.md R2 |
| PLAN-CORRECTNESS-1-004 | fixed | plan.md P1 (whitespace collapsed before G1 to G4 and G6; G1, G4, G5, G9 pass at base and HEAD), P3 (wrapped like the file, same characters); quickstart.md step 2; data-model.md sentence list |
| PLAN-CORRECTNESS-1-005 | fixed | spec.md SC-002 (exempts the D7 scoping sentence, carries FR-005's clause) |
| PLAN-CORRECTNESS-1-007 | fixed | spec.md Terms ("Feature folders"), US2 scenario 2; research.md R5; plan.md P4 |
| PLAN-DOCS-HYGIENE-1-001 | fixed | spec.md US4 Independent Test (one exact case-sensitive command, `vendor/` and `LICENSE` excluded, base hits incl. `README.md:258` named), Assumptions; quickstart.md step 4; research.md R4; plan.md Summary item 3, P4 |
| PLAN-FRESH-1-004 | fixed | spec.md Background (past tense) |
| PLAN-FRESH-1-005 | fixed | plan.md G7 (version not pinned, date kept); quickstart.md step 3; data-model.md version row |
| PLAN-RUST-HOST-1-001 | decided: (b) | spec.md D7 row, surrounding edits (operator's verbatim sentence "The read rules above bind the product hosts and their adapters, not Studio's own development flow tooling." replaces the earlier one), US3 Independent Test and scenario 3, FR-006, Edge Cases (flow tooling row; new dev/test server row), SC-001; plan.md Summary item 1, Constitution Check II, G3; data-model.md sentence (6) |
| PLAN-RUST-HOST-1-002 | fixed | plan.md P2 (exact lens string with the spawn-site checks), G8 |
| PLAN-SECURITY-1-001 | fixed | spec.md FR-001 (state-reporting `--json` verbs only), Edge Cases (`workflow status` reason; new `workflow run` / `workflow resume` row), SC-001 count |
| PLAN-SECURITY-1-003 | fixed | plan.md P2 (exact lens string), G8 (asserts it exactly); spec.md US4 scenario 3; data-model.md lens row |

Duplicates (PLAN-CORRECTNESS-1-006, PLAN-DOCS-HYGIENE-1-002, PLAN-DOCS-HYGIENE-1-003, PLAN-FRESH-1-001 to
PLAN-FRESH-1-003, PLAN-SECURITY-1-002) are resolved with the finding they duplicate.

The operator's D7 sentence keeps the earlier sentence's place as principle II's last sentence; "above" then refers to
the Spec Kitty sentence and the D8 allowance. The D8 sentence is unchanged.
