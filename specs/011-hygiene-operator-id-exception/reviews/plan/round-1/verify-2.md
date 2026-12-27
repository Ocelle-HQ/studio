---
verify: 2
input_digest: sha256:7e5e46aca1d8686e4e44bd1755bb7fc49e8c0adf385c382df0705985c23d40d3
---

# Squad round 1: verify 2

"The id" is the string `PRIVATE_OWNER` in `scripts/hygiene/rules.mjs` matches; it is not spelled out here.

Since verify 1, only fixes 2 changed the design artifacts (plan.md D3 T-RESTORE-DIRS and D4, research.md R4,
data-model.md § Plant-created directories; spec.md and quickstart.md unchanged). The rows verify 1 marked resolved
were re-checked against the edited sections. None of those sections carries their claims, so they stand.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-CI-PERF-1-001 | resolved | Option (b) stays carried into spec FR-009, plan Summary/Technical Context/D4, research R4, data-model § Plant-created directories and quickstart steps 4-5. Verify 1's contradiction is gone. D4 now says `applyPlant`'s push order carries no meaning, and `restorePlant` sorts a copy of the whole `created` list by path depth descending and removes each directory in that order, only if it exists and is empty. Traced T-RESTORE-DIRS against that algorithm: after apply, `created` is `[ops/999-p, ops/999-p/contracts]` (D3 now says so); after the files are restored, `ops/999-p/contracts` is removed first, then `ops/999-p`. `ops/` and `ops/001-a/` were never in `created`, so the assertions hold. In the second case the extra file keeps `ops/999-p/` non-empty, so it is kept. Research R4 and both data-model rows say the same thing as D4. For the real plants, (c) runs after (b) is restored, so its two missing ancestors are recorded again and removed by depth. The change is limited to the removal order. The spec and `op-new.sh` are untouched and the design is unchanged. Cosmetic: plan.md line 184 is a long unwrapped line; it creates no contradiction. |
| PLAN-CI-PERF-1-002 | resolved | Unchanged since verify 1: plan.md D3 T-PLANT-CONTROL loads `gates/plants/hygiene/plant.json`, runs (b)'s generator, scans its `target` (one finding, none once the reference form is removed) and asserts (b)'s target matches a `rules.RULE_EXCEPTIONS[0].filePatterns` entry and (a)'s and (c)'s do not. Fixes 2 did not touch it. |
| PLAN-CORRECTNESS-1-003 | resolved | Unchanged since verify 1: plan.md D6 gives the PR text without the id (scope, forms, VII vs VIII rationale, FR-011 sunset) as the source `/ocelle-land` copies, and quickstart step 6 runs `--record` on the body written outside the record paths. |
| PLAN-DOCS-HYGIENE-1-001 | resolved | Unchanged since verify 1: D5 rewrites the README bullet at `README.md:643-646` so it says what `--list-allowed` prints and links `docs/hygiene.md#allow-list-policy`. README.md is in Project Structure. |
| PLAN-DOCS-HYGIENE-1-002 | resolved | Unchanged since verify 1: D5 edits the Redacting table at `docs/hygiene.md:86`. The login row excepts the operator's id in the operator-decision fields and prose of markdown flow records, and a new row covers reference forms. |
| PLAN-DOCS-HYGIENE-1-003 | resolved | Unchanged since verify 1: D5 rewrites `docs/hygiene.md` lines 60-64 to describe both path entries and rule exceptions. |
| PLAN-DOCS-HYGIENE-1-004 | resolved | Unchanged since verify 1: D5 names the Notes column and qualifies the Rejects cell with "outside markdown flow records". |
| PLAN-FRESH-1-001 | resolved | Unchanged since verify 1: D3 requires a namespace import and assertions on `rules.RULE_EXCEPTIONS`. The red-state paragraph still holds after fixes 2: T-RESTORE-DIRS fails on an assertion (the directory remains) because `applyPlant`/`restorePlant` already exist and ignore the extra argument. |
| PLAN-SECURITY-1-001 | resolved | Unchanged since verify 1: decision (b) (closed bare-neighbour set, `://` token rule) is applied consistently in spec Edge Cases/FR-004, plan D2/D3, research R2 and data-model § Match classification. |
| PLAN-SECURITY-1-002 | resolved | Unchanged since verify 1: decision (a). `operatorRecords` is set only at the git-listed scan call site. Spec FR-002, US2 sc. 5, research R3, data-model and T-MODE agree. |
