# Squad round 1: fixes 1

"The id" is the string `PRIVATE_OWNER` in `scripts/hygiene/rules.mjs` matches; it is not spelled out here.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CI-PERF-1-001 | decided: (b) | plan.md Summary, Technical Context, D3 T-RESTORE-DIRS, D4 "Plants and harness", Project Structure; research.md R4; data-model.md § Plant-created directories; quickstart.md step 4 (leftover note removed) and new step 5 (`leg` in the working checkout leaves no `ops/999-plant-hygiene/`). Minimal spec edit: FR-009 now states that restoring a plant removes the directories it created (only new ones, once empty) and that this is the only gate-proof harness change. FR-013 is unchanged: the harness is not a flow script. |
| PLAN-CI-PERF-1-002 | fixed | plan.md D3 T-PLANT-CONTROL: loads `gates/plants/hygiene/plant.json`, runs (b)'s generator, scans its output under its `target` (one finding, none once the reference form is removed), asserts (b)'s target matches a `RULE_EXCEPTIONS` pattern and (a)'s and (c)'s do not. |
| PLAN-CORRECTNESS-1-003 | fixed | plan.md new D6 (PR description text, no id: scope, rationale, sunset; the source `/ocelle-land` copies), Constitution Check Governance row; quickstart.md step 6 (`--record` on the PR body written outside the record paths). |
| PLAN-DOCS-HYGIENE-1-001 | fixed | plan.md D5 (README.md bullet: what `--list-allowed` prints, link to `docs/hygiene.md#allow-list-policy`), Project Structure, Scale/Scope. |
| PLAN-DOCS-HYGIENE-1-002 | fixed | plan.md D5, Redacting section: the login row excepts the operator's id in operator-decision fields and prose of markdown flow records; a new row for a reference form in a record. |
| PLAN-DOCS-HYGIENE-1-003 | fixed | plan.md D5, allow-list policy: lines 60-64 rewritten to describe path entries and rule exceptions. |
| PLAN-DOCS-HYGIENE-1-004 | fixed | plan.md D5, rule table: names the Notes column; the Rejects cell is qualified ("outside markdown flow records"). |
| PLAN-FRESH-1-001 | fixed | plan.md D3: namespace import `import * as rules from './rules.mjs'`, assertions on `rules.RULE_EXCEPTIONS`; the red-state paragraph says every test file loads and only the listed tests fail on assertions. |
| PLAN-SECURITY-1-001 | decided: (b) | plan.md D2 `onlyBareOwner` (closed set of bare neighbours, `scheme://` token rule), Constraints, Constitution Check VII row, D3 T-ALLOW (one case per bare neighbour) and T-REF (`org:`, `user:`, search URL, `owner=`, `&#47;`, `%2F`, escaped slash, `@noreply`, a `scheme://` token, tab, `**`, `[`); research.md R2; data-model.md § Match classification. Minimal spec edit: the Edge Cases bare-context list is now exhaustive (the operator's neighbours), FR-004 says a match is bare only between them, and Key Entities "Bare occurrence" follows. |
| PLAN-SECURITY-1-002 | decided: (a) | plan.md D2 (option `operatorRecords`, set only at the repository-scan call site of `check-hygiene.mjs`), D3 T-MODE (`--record` on a record path holding the bare id exits 1; the repository scan of the same file exits 0); research.md R3; data-model.md § Scan mode and Line outcome. Minimal spec edit: FR-002 says the allowance applies only in the repository scan, and new US2 scenario 5 pins `--record`/`--scan-dir`. |

Also applied (operator request): T-ALLOW gains `ops/002-y/reviews/phase-1/operator-accepted.md` with
`accepted_by: "human:<id>"` and a multi-row `approvals.md` (several gate rows, the id in every Operator cell and in a
Note).

Duplicates (PLAN-CORRECTNESS-1-001, -1-002, PLAN-FRESH-1-002, -1-003, -1-004) are resolved by the rows they duplicate.
