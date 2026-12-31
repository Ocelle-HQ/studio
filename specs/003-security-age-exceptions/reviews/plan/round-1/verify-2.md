---
verify: 2
input_digest: sha256:5b7564d959ef1fddae624c069b8635f371034250cf7cf976bc9fdf6a68cb76d4
---

# Squad round 1: verify 2

Judged against the artifacts after fixes 2 (76a538d). Fixes 2 changed only the text of the five rows that verify 1
left unresolved. The diff 389c14c..76a538d removes nothing that the fifteen rows verify 1 resolved depend on, so
those rows still hold.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-CI-PERF-1-001 | resolved | Unchanged since verify 1. research R-06 "Plants" names each plant, and a `generator` overlay writes the entry at run time. The `fix available` plant (`published` = run time − 1 day, `added` = run date) also satisfies the new `added date` bound, so it still reaches the online path on the real clock. |
| PLAN-CI-PERF-1-002 | resolved | Unchanged since verify 1. Option (a) is applied consistently across spec US1 scenario 4, FR-009, FR-011, SC-005, R-05, quickstart § 1 and plan § Risks. |
| PLAN-CI-PERF-1-003 | resolved | Unchanged since verify 1. R-05 "Bounds" and cli.md give a pool of 8, 30 s per request, a 90 s overall deadline that fails closed, `timeout-minutes: 3`, a proof-leg `timeout: 8` and a stalled-fetch test. |
| PLAN-CI-PERF-1-004 | resolved | Unchanged since verify 1. R-10 "Test cost" injects every client, timeout and clock, allows no real waits, and adds the test cost to the budget. |
| PLAN-CORRECTNESS-1-001 | resolved | Unchanged since verify 1. `validateEntries` is built-ins only, the YAML workspace checks run only in the hygiene rule, and `editExclusions` is a tested line editor. The new `added date` code is in `validateEntries` (V), so the split still holds. |
| PLAN-CORRECTNESS-1-003 | resolved | Unchanged since verify 1. SC-002 and FR-007 now also include US2 scenario 15, which matches the added `added date` code in data-model § Defects. |
| PLAN-CORRECTNESS-1-005 | resolved | Unchanged since verify 1. Exit 1 is a refusal and exit 2 is "could not verify", the same split as locked-fetch.mjs. The file path is `<--root>/.github/security-age-exceptions.json`. |
| PLAN-CORRECTNESS-1-006 | resolved | Unchanged since verify 1. The spec Edge Cases say the first `@` after the scope's leading `@`. |
| PLAN-DOCS-HYGIENE-1-001 | resolved | The operator chose (b), carried out by the separate approved triage 011 (fork record 2044cc3). The plan no longer claims VII passes: Constitution Check VII and the post-design re-check say "blocked on triage 011", and § Risks and quickstart § 1 record that the hygiene gate stays red until triage 011 is on `main` and merged in. A rerun of the scanText probe over the feature and `triage/` flags exactly the three places the plan names (approvals.md:7, reviews/spec/check-1-fixes.md:3, triage/003-security-age-exceptions.md:13). The artifacts no longer contradict Principle VII. However, the gate is still red, so this branch cannot land until triage 011 is merged in. |
| PLAN-DOCS-HYGIENE-1-002 | resolved | Unchanged since verify 1. plan § Source code, FR-012 and SC-006 list every docs, README and header place. |
| PLAN-DOCS-HYGIENE-1-003 | resolved | Unchanged since verify 1. data-model `advisory` describes the alphabet `23456789cfghjmpqrvwx`, as the schema pattern does. |
| PLAN-DOCS-HYGIENE-1-005 | resolved | Unchanged since verify 1. Decisions cite SPEC-1-02 → A and the spec gate's "Q6 Pass, show the change". Fixes 2 cites the new operator answer as Q7 (a). |
| PLAN-DOCS-HYGIENE-1-006 | resolved | spec Context now says the existing age comment is `Cargo.toml` line 11, directly below the `[workspace.dependencies]` header. That matches Cargo.toml, where the header is line 10 and the pin comment line 11. US3 scenario 3, FR-011 and plan § Source code put the new comment above the header (line 10) and keep line 11, so the two positions no longer overlap. |
| PLAN-FRESH-1-001 | resolved | Unchanged since verify 1. Option (b), the effective expiry as the latest `expires` of the parent and its linked entries, is applied in FR-008, R-14, data-model and cli.md `prune`. |
| PLAN-FRESH-1-003 | resolved | Unchanged since verify 1. R-02 evaluates sorted events, `limit` fails closed as `unsupported range`, and `fixes` is built from the sorted events. Each has a red test. |
| PLAN-SECURITY-1-001 | resolved | Option (a) is applied, and Q7 (a) "At the added date" is now recorded as the operator's answer (spec Context "Necessity", FR-015, R-11, plan § Decisions). The backdating gap is closed. The new offline code `added date` (data-model § Defects, kind V; spec FR-002, US2 scenario 15; R-11 "Bound on `added`") refuses an `added` after today or before the UTC date of `published`. `published` is re-read online (`publish time mismatch`), and `expires` = `published` + 14 days. So `added` cannot be earlier than the version's publish day. The verify-1 example (`semver@7.8.5`, `added` = 2020-01-01) is now refused offline. With `added` = yesterday it is refused as `fix available`, because 7.5.2 is years old. Red tests are named (R-11, quickstart § 2), and `expiry` no longer covers `added`. The bound only narrows what an entry may claim, so the design is not changed beyond the finding. |
| PLAN-SECURITY-1-002 | resolved | The same bound covers linked entries. `added` is not before the linked version's own publish date and not before the parent's `added` (`added date`; spec FR-002, FR-016; R-12; data-model). `not required` is judged at that bounded date (Q7 (a)), so a linked entry cannot be backdated to before an older satisfying version existed. R-11 names a red test for a linked entry whose `added` is the day before its parent's. |
| PLAN-SECURITY-1-003 | resolved | plan § Decisions carried from the spec gate, row SPEC-2-06, now says "18 codes in data-model § Defects, including `age override` and `added date`". data-model § Defects lists exactly 18 codes (16 V, 2 W), and no other count remains in the design. The `age override` design (FR-017, US2 scenario 14, R-13) is unchanged since verify 1. |
| PLAN-SECURITY-1-004 | resolved | Unchanged since verify 1. Option (a) is applied in FR-018, R-15 and cli.md `--online` step (1). Every entry is written to `$GITHUB_STEP_SUMMARY` and as one `::warning` each, failing runs included. When the file is empty the summary says `0 entries`. |
| PLAN-SECURITY-1-005 | resolved | Unchanged since verify 1. The schema gives `evidence.osv_id` a pattern (`malformed`), cli.md encodes the path with `encodeURIComponent`, and a live `id` mismatch fails (`osv id mismatch`). |
