---
analyzed_at: 2026-12-21T17:52:22Z
input_digest: sha256:882dda0ebadc609a9723a8d3e1e9a7c500898ab30f8f34aefce2bde28d03d999
critical: 0
high: 0
medium: 1
low: 3
coverage: 100
---

## Specification Analysis Report

Feature `specs/011-hygiene-operator-id-exception`. Inputs: spec.md, plan.md, tasks.md, data-model.md, research.md,
quickstart.md and `.specify/memory/constitution.md`. This is a re-run after commit f183cad, which changed only tasks.md
(T003, T007, T008, T009, T013). As in the spec, "the id" is the string the `private-repo-ref` rule matches as the
former private organisation; this report does not spell it out. No `before_analyze` or `after_analyze` hook is
registered in `.specify/extensions.yml`.

Previous findings: C1 and C2 (HIGH, missing data-model citations) are resolved by explicit section-and-field citations
in T007, T008 and T009 (a LOW wording note remains, now C1). E1 (FR-013 uncovered) is resolved by the new FR-013 check
in T013, which raises the new U2 below. I1 (plant control) is resolved: T003 now runs all three generators and asserts
that (a) and (c) match no pattern, as plan.md D3 does. U1 (PR body) is resolved: T013 now checks that plan.md D6 names
scope, rationale and sunset, and the delegation to `/ocelle-land` stays explicit. I2 and I3 are unchanged, since spec.md
and plan.md did not change.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U2 | Underspecification | MEDIUM | tasks.md:52 (T013); quickstart.md:24-25 (step 7) | The FR-013 check and the literal-id search diff against the ref `main`. In this checkout the local `main` is behind `origin/main` (merge bases 7464069 and 753b212). `git diff --name-only main...HEAD` lists 600 files, including every flow script FR-013 names (`decide.sh`, `op-new.sh`, `record-gate.sh` and both `accept.sh` copies, under `.specify/` and `tooling/speckit/`) and `ops/README.md`. Against `origin/main` it lists 34 files, all in this feature's directory and its triage record. With a stale `main`, the check fails falsely. Or the implementer learns to ignore it, and then it would not catch a real edit either. | Name the base explicitly in T013 and quickstart step 7: `git diff --stat "$(git merge-base origin/main HEAD)"..HEAD`, or `origin/main...HEAD` after `git fetch`. |
| C1 | Coverage | LOW | data-model.md:16-21, 53-58; tasks.md:46-48 (T007, T008, T009) | `operatorRecords` and `created` are now cited as `data-model.md § Scan mode, operatorRecords` and `§ Plant-created directories, created`. Each citation resolves to exactly one canonical definition, and the task prose matches it: repository scan only, and depth-descending removal only if the directory exists and is empty. So they count as coverage. They are still not in `Entity.field` form, because data-model.md gives those two sections no entity name. | Optional: name the entities in data-model.md (for example `ScanOptions.operatorRecords`, `PlantRun.created`) and use that form in the tasks. |
| I2 | Inconsistency | LOW | spec.md:142, 206, 237; plan.md:21, 92, 97, 287-290; data-model.md:5; tasks.md:51 (T012) | The same concept has three names: "record-path exception" (spec, T012), "rule exception" (plan) and `RuleException` (data-model). "Allowed record file" (spec) also appears as `isOperatorRecord` (plan). | Use one name in docs/hygiene.md and the README bullet (T011, T012), for example "record-path rule exception". |
| I3 | Inconsistency | LOW | plan.md:286; docs/hygiene.md:55-64 | Plan D5 says "lines 60-64 are rewritten", but the allow-list policy section spans lines 55-64, and the sentence D5 changes ("The allow-list has one entry") is on line 57. | Cite the section heading (`### Allow-list policy`). T011 already does, so execution is not affected. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 bare-id-not-reported-in-records | Yes | T001, T007, T008 | T-ALLOW |
| FR-002 closed-path-allowlist-repo-scan-only | Yes | T001, T002, T003, T007, T008 | T-PATH, T-MODE, T-LIST pin the four sources |
| FR-003 other-files-unchanged | Yes | T002, T007 | T-PATH incl. `docs/governance/` negatives |
| FR-004 reference-forms-fail-closed | Yes | T002, T007 | T-REF |
| FR-005 repo-name-matchers-not-relaxed | Yes | T002, T007 | T-OTHER |
| FR-006 other-rules-unchanged | Yes | T002, T007 | T-OTHER |
| FR-007 id-never-spelled-out | Yes | T001, T010, T013 | fragments; literal search in T013 (base ref: U2) |
| FR-008 list-allowed-prints-exception | Yes | T003, T005, T008 | T-LIST, edited `--list-allowed` test |
| FR-009 three-plants-and-dir-cleanup | Yes | T003, T004, T005, T009, T010, T013 | T-PLANT-CONTROL (all three generators), T-RESTORE-DIRS |
| FR-010 docs-and-pr-description | Yes | T011, T012, T013 | T013 checks D6 content; `/ocelle-land` copies it |
| FR-011 sunset | Yes | T007, T011, T013 | `reason` field, docs, D6 check |
| FR-012 test-first | Yes | T006 | `red.sh 1 phase` |
| FR-013 no-records-rewritten-no-flow-script-change | Yes | T013 | diff check; base ref underspecified (U2) |
| FR-014 committed-symlink-still-fails | Yes | T002 | T-LINK |
| SC-001 allowed-positions-zero-findings | Yes | T001, T013 | |
| SC-002 excluded-and-reference-forms-flagged | Yes | T002 | |
| SC-003 plants-fail-control-passes | Yes | T003, T010, T013 | |
| SC-004 no-literal-id-outside-records | Yes | T003, T013 | quickstart steps 6-7 |
| SC-005 existing-tests-unchanged-but-two | Yes | T005, T013 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `RuleException.rule` | data-model.md:9 | T007 (T003 test) | cited; `'private-repo-ref'` consistent |
| `RuleException.filePatterns` | data-model.md:10 | T007 (T003 test) | cited; four patterns, no flags, sources equal to the FR-002 text; consistent with T003 and plan D1 |
| `RuleException.scope` | data-model.md:11 | T007 (T003 test) | cited; consistent |
| `RuleException.reason` | data-model.md:12 | T007 (T003 test) | cited; rationale and sunset, never the id; consistent |
| § Scan mode `operatorRecords` | data-model.md:16-21 | T007, T008 | cited by section and field (C1 form note); T008 "only at the repository-scan call site, never for `--record` or `--scan-dir`" matches the table |
| § Plant-created directories `created` | data-model.md:53-58 | T009 (T004 test) | cited by section and field (C1 form note); T009 "did not exist before; sort a copy by path depth, deepest first; remove only if it exists and is empty" matches |

**Constitution Alignment Issues:** none found.

- VII: the gate is relaxed only in the allowed markdown records in the repository scan. Tests and plants assemble the
  id from fragments, and SC-004 plus T013 check for a literal id. U2 affects how reliable that check is, not whether
  it is mandated.
- VIII: T006 is a tests-only red commit before the implementation, and the plan's red-state analysis keeps every test
  file loadable.
- IX: operator approval is recorded at triage, spec and plan, and in operator scope amendment 1.
- Governance (exceptions): plan D1, D5 and D6 record scope, rationale and sunset for code, docs and the PR body, and
  T013 now checks D6.
- X: every commit is signed off with a conventional subject (T006, T013).

**Unmapped Tasks:** none. T006 (red commit) and T013 (verification and commit) are process tasks that serve FR-012,
FR-013 and the success criteria.

**Facts checked in this run:**
- f183cad touches only tasks.md.
- Plan D3 T-PLANT-CONTROL (plan.md:199-204) runs all three generators and asserts on (a), (b) and (c), as T003 now
  does.
- The flow scripts exist under `.specify/extensions/{squad,story,triage}/scripts/` and `tooling/speckit/` (`bin/record-gate.sh` and `extensions/…`), so
  T013's "in `.specify/` or `tooling/speckit/`" names their real locations.
- `git diff --name-only origin/main...HEAD` touches none of them today.
- Local `main` and `origin/main` differ (U2).
- The `### Allow-list policy` heading is at docs/hygiene.md:55, and "The allow-list has one entry" at line 57.

**Metrics:**

- Total Requirements: 19 (14 FR, 5 SC)
- Total Tasks: 13
- Coverage % (requirements with >=1 task): 100 (19/19)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL or HIGH finding. `/speckit-implement` is not blocked by this analysis.
- MEDIUM U2: edit T013 and quickstart step 7 by hand to diff against an explicit, current base (the merge base with
  `origin/main`). If you do not, whoever runs T013 must use that base anyway. A stale local `main` makes the FR-013
  check list every flow script.
- LOW C1, I2, I3: optional wording alignments (entity names in data-model.md, one name for the exception, a
  heading reference instead of a line range).
