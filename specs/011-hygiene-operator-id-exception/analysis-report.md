---
analyzed_at: 2026-12-21T17:46:16Z
input_digest: sha256:fe724f91a031e1795dcfd100a471ee3940200315157dca71ca5067e35b908c8b
critical: 0
high: 2
medium: 1
low: 4
coverage: 94.7
---

## Specification Analysis Report

Feature `specs/011-hygiene-operator-id-exception`. Inputs: spec.md, plan.md, tasks.md, data-model.md, research.md,
quickstart.md and `.specify/memory/constitution.md`. As in the spec, "the id" is the string the `private-repo-ref`
rule matches as the former private organisation; this report does not spell it out. No `before_analyze` or
`after_analyze` hook is registered in `.specify/extensions.yml`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Coverage | HIGH | data-model.md:53-58; tasks.md:48 (T009), tasks.md:40 (T004) | The constrained value `created` (type `string[]` per plant; only ancestor directories below `cwd` that did not exist before the overlay ran; removed depth-descending, only if it exists and is empty) has no explicit data-model.md `Entity.field` citation in any implementing task. T009 cites only plan.md D4. The data-model section also names no entity, so no canonical `Entity.field` identity exists to cite. | Give the section a canonical entity name in data-model.md (for example `PlantRun.created`) and cite it in T009, and in T004 if useful. |
| C2 | Coverage | HIGH | data-model.md:16-21; tasks.md:46-47 (T007, T008) | The constrained option `operatorRecords` (`true` only for the repository scan of `git ls-files -co` paths; not set for built output, `--scan-dir` or `--record`) has no explicit data-model.md `Entity.field` citation. T007 and T008 cite plan.md D2. T007's "data-model.md match classification and bare-neighbour table" is a generic section reference, not a field citation. The "Scan mode" section names no entity. | Name the entity in data-model.md (for example `ScanOptions.operatorRecords`) and cite it in T007 and T008. |
| E1 | Coverage | MEDIUM | spec.md:224-225 (FR-013); tasks.md:52 (T013) | FR-013 (no flow record is rewritten; `decide.sh`, `op-new.sh`, `record-gate.sh` and `accept.sh` do not change) maps to no task. No task names these files, and T013's checks (literal-id search, hygiene, tests) would not catch an edit to a flow script or an existing record. | Add a T013 check: `git diff --stat main...HEAD` lists none of the four flow scripts, and no record outside this feature's own directory and its triage file changes. |
| I1 | Inconsistency | LOW | plan.md:199-204 (D3 T-PLANT-CONTROL); tasks.md:39 (T003) | Plan D3 runs all three new plant generators and asserts that the targets of (a) and (c) match no exception pattern. T003 says to run only plant (b)'s generator and asserts this only for (c). | Align T003 with D3: run every generator and include plant (a) in the no-match assertion. |
| I2 | Inconsistency | LOW | spec.md:142, 206, 237; plan.md D1, D5 (lines 21, 92, 97, 287-290); data-model.md:5; tasks.md:51 (T012) | The same concept has three names: "record-path exception" (spec, T012), "rule exception" (plan) and `RuleException` (data-model). "Allowed record file" (spec) also appears as `isOperatorRecord` (plan). | Use one name in docs/hygiene.md and the README bullet (T011, T012), for example "record-path rule exception". |
| I3 | Inconsistency | LOW | plan.md:286; docs/hygiene.md:55-64 | Plan D5 says "lines 60-64 are rewritten", but the allow-list policy section it edits spans lines 57-64. The sentence D5 changes ("The allow-list has one entry") is on line 57. | Cite the section heading (`### Allow-list policy`) instead of a line range. T011 already does, so execution is not affected. |
| U1 | Underspecification | LOW | spec.md:217-219 (FR-010); plan.md D6; tasks.md:52, 62-63 | FR-010 and the constitution's Governance section require the PR description to repeat scope, rationale and sunset. No task in this phase writes it: it is left to `/ocelle-land` copying plan.md D6. T013 only runs `--record` on the text, which checks hygiene, not that the required content is complete. | Keep the delegation, but have the landing review check that the PR body contains the D6 block verbatim. Or add that check to T013. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 bare-id-not-reported-in-records | Yes | T001, T007, T008 | T-ALLOW |
| FR-002 closed-path-allowlist-repo-scan-only | Yes | T001, T002, T003, T007, T008 | T-PATH, T-MODE, T-LIST pin the four sources |
| FR-003 other-files-unchanged | Yes | T002, T007 | T-PATH incl. `docs/governance/` negatives |
| FR-004 reference-forms-fail-closed | Yes | T002, T007 | T-REF |
| FR-005 repo-name-matchers-not-relaxed | Yes | T002, T007 | T-OTHER |
| FR-006 other-rules-unchanged | Yes | T002, T007 | T-OTHER |
| FR-007 id-never-spelled-out | Yes | T001, T010, T013 | fragments; literal search in T013 |
| FR-008 list-allowed-prints-exception | Yes | T003, T005, T008 | T-LIST, edited `--list-allowed` test |
| FR-009 three-plants-and-dir-cleanup | Yes | T003, T004, T005, T009, T010, T013 | T-PLANT-CONTROL, T-RESTORE-DIRS |
| FR-010 docs-and-pr-description | Yes | T011, T012, T013 | PR body delegated to landing (U1) |
| FR-011 sunset | Yes | T007, T011 | `reason` field and docs |
| FR-012 test-first | Yes | T006 | `red.sh 1 phase` |
| FR-013 no-records-rewritten-no-flow-script-change | No | none | E1 |
| FR-014 committed-symlink-still-fails | Yes | T002 | T-LINK |
| SC-001 allowed-positions-zero-findings | Yes | T001, T013 | |
| SC-002 excluded-and-reference-forms-flagged | Yes | T002 | |
| SC-003 plants-fail-control-passes | Yes | T003, T010, T013 | |
| SC-004 no-literal-id-outside-records | Yes | T003, T013 | quickstart step 7 |
| SC-005 existing-tests-unchanged-but-two | Yes | T005, T013 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `RuleException.rule` | data-model.md:9 | T007 (T003 test) | cited; the value `'private-repo-ref'` is consistent |
| `RuleException.filePatterns` | data-model.md:10 | T007 (T003 test) | cited; four patterns, no flags, sources equal to the FR-002 text, consistent with T003 and plan D1 |
| `RuleException.scope` | data-model.md:11 | T007 (T003 test) | cited; consistent |
| `RuleException.reason` | data-model.md:12 | T007 (T003 test) | cited; rationale and sunset, never the id; consistent |
| (unnamed) `created` | data-model.md:57-58 | T009 | not cited, no canonical entity name (C1). The prose in T009 matches the constraint (depth-descending, only if empty) |
| (unnamed) `operatorRecords` | data-model.md:16-21 | T007, T008 | not cited, no canonical entity name (C2). The prose in T008 matches the constraint (repository scan only) |

**Constitution Alignment Issues:** none found.

- VII: outside the allowed markdown records, the gate is not relaxed. The tests and plants build the id from fragments,
  and SC-004 plus T013 check for a literal id. The branch's own records currently produce four `private-repo-ref`
  findings, all bare `human:<id>` occurrences (three Operator cells in `approvals.md`, one `decided_by` in the triage
  record). These are the case T013 expects to clear, not reference forms.
- VIII: T006 is a tests-only red commit before the implementation, and the plan's red-state analysis keeps every test
  file loadable.
- Governance (exceptions): plan D1 and D5 record scope, rationale and sunset in the docs and in the exception's
  `reason`. Plan D6 records them for the PR. Operator approval is recorded at triage, spec and plan, and in operator
  scope amendment 1. U1 notes that the PR-body step is delegated.
- IX and X: no conflict. Every commit is `-s` with a conventional subject (T006, T013).

**Unmapped Tasks:** none. T006 (red commit) and T013 (verification and commit) are process tasks that serve FR-012
and the success criteria.

**Facts checked against the code:**
- `scanText` splits on `/\r?\n/`, so CRLF needs no change.
- The organisation pattern's look-behind excludes `@`.
- `listFiles` uses `git ls-files -co --exclude-standard`.
- The repository scan and the `DEFAULT_STATIC` scan are separate `scanFiles` calls, so T008 can set the option on one
  call only.
- `--record` runs after the repository scan, as the end-to-end half of T-MODE assumes.
- `checkSymlinks(links, tracked)` has no record-path allow-glob.
- `hygiene.test.mjs` holds the `--list-allowed` and plant-descriptor tests the plan names, with the
  `plants[14]`/`[17]`/slice indices, and the plant list has 18 entries today.
- No `ops/999-*` directory exists.
- The README bullet is at lines 643-646.

**Metrics:**

- Total Requirements: 19 (14 FR, 5 SC)
- Total Tasks: 13
- Coverage % (requirements with >=1 task): 94.7 (18/19)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL issue. `/speckit-implement` is not blocked by this analysis.
- The two HIGH findings (C1, C2) are missing data-model citations, not behaviour gaps: the task prose agrees with the
  data model. Fix them in a few lines: name the two unnamed entities in data-model.md and cite `Entity.field` in T007,
  T008 and T009. This means editing data-model.md and tasks.md by hand (or re-running `/speckit-tasks`), followed by a
  new analysis, because the edit changes the input digest.
- MEDIUM E1: edit tasks.md by hand to add an FR-013 diff check to T013.
- LOW I1, I2, I3, U1: optional wording alignments, and a landing-review check of the PR body against plan.md D6.
