---
analyzed_at: 2026-12-21T17:27:57Z
input_digest: sha256:b26c63f0fc60a416189deea318eab6f590fa1b497127b6ea54dc2d3c9a4f3d68
critical: 0
high: 0
medium: 0
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/012-port-architect-andy`. Artifacts analysed: spec.md, plan.md, tasks.md (after c0771d3, which
answered the earlier findings F1 to F6), data-model.md, contracts/cli.md, contracts/architecture-receipt.schema.json,
research.md, quickstart.md, against `.specify/memory/constitution.md` 1.0.0. No `before_analyze` or `after_analyze`
hooks are registered in `.specify/extensions.yml`.

The earlier findings are resolved:

- F1 (HIGH): T007 now expects no key and no lens for a listed legacy feature, matching T012 (tasks.md:105, :117).
  The data model accepts an absent key (data-model.md:81-82).
- F2: the "Refinements of plan D1" note (tasks.md:21) states where T006, T007, T011 and T012 depart from plan D1.
  The residue is L4.
- F3: the probe record goes into a sibling top-level key, so `architecture_legacy` stays a plain array
  (tasks.md:115). The residue is L3.
- F4: T011 uses the same rule as `architectureApplies`, and T006 tests a malformed or duplicate entry
  (tasks.md:98, :116). The residue is L2.
- F5: the timing assertion is now in the Phase 1 red test T001 (tasks.md:57), and T041 measures on this
  repository. The residue is L1.
- F6: the "Commits" note (tasks.md:23) binds source edits to their re-rendered copies.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| L1 | Underspecification | LOW | tasks.md:240 (T041); plan.md:45; contracts/cli.md:31; tasks.md:252-253; tooling/speckit/bin/scope-check.sh:36 | T041 times each status mode "on this repository" and records the times "in the phase's review evidence". (1) 012 is in `architecture_legacy` from Phase 2, and the only feature on the branch, so every status mode takes the not-applicable path (`{"applicable":false}`, exit 0), and the measurement never exercises receipt validation for plan.md:45's goal. (2) No file is named. The implementer's scope refuses the review verdict files (`$verdicts`, scope-check.sh:36), so "review evidence" can only mean some other file under `reviews/phase-4/`, which is not specified. | Name the file the times go into, for example `reviews/phase-4/timing.md` or the PR body. State that on this repository the measurement covers only the not-applicable path, or time the modes against an unlisted fixture feature with a real receipt series. |
| L2 | Inconsistency | LOW | tasks.md:98 (T006), tasks.md:116 (T011); tasks.md:47 (T001); contracts/cli.md:10 | For a malformed or duplicate `architecture_legacy` entry, T006 and T011 require `review-plan.mjs current` and `lenses R` to exit 1 "as the gates do". The gates (`architectureApplies`, `required`) exit 2 for the same input (T001, cli.md:10). Exit 1 matches how `review-plan.mjs` fails on an unknown class today (a thrown error), but "as the gates do" can be read as asking for the same exit code. | Change it to "exit non-zero (1, review-plan's error code; fail closed, as the gates do with 2)", or pick one code and test it. |
| L3 | Underspecification | LOW | tasks.md:115 (T010); data-model.md:94-101 (`Class configuration`); plan.md:76-82; tooling/speckit/governance/classes.json (`$comment` convention) | T010 adds a new top-level key, `architecture_legacy_comment` (a string), to `classes.json`. Neither the data model's "Class configuration" table nor plan D1 lists it. The file's existing convention for prose is a `$comment` key, which tools skip. An unprefixed key looks like configuration that a tool reads. | Add a row to data-model.md's Class configuration table, or name the key with the file's `$` prose convention, for example `$architecture_legacy_probe`. |
| L4 | Inconsistency | LOW | plan.md:108-110 (D1 "Squad rounds"); tasks.md:21 | Plan D1 still says that `review-plan.mjs lenses R` "stays class-only" and that `round.sh` writes `"architecture_review": <architectureApplies>`, so `false` for a legacy feature. tasks.md:21 records the refinement, and T006, T007, T011 and T012 follow the spec (SC-003, US2 scenario 3). A phase reviewer who judges the code against plan D1 alone will see a departure. The operator approves this refinement through the tasks gate, not through a plan amendment (constitution IX: the plan is an operator decision). | When approving tasks, the operator should explicitly accept the tasks.md:21 refinement. Alternatively, amend plan D1's "Squad rounds" bullet so that plan and tasks agree. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 reviewer-profile | Yes | T014, T008, T017 | |
| FR-002 review-procedure | Yes | T015 | provenance and seams in header |
| FR-003 six-topics | Yes | T001, T003, T015 | |
| FR-004 factual-inputs-only | Yes | T035, T014 | procedural (plan D10) |
| FR-005 receipt-shape | Yes | T001, T003 | |
| FR-006 schema-id | Yes | T003 | |
| FR-007 receipt-refusals | Yes | T001, T003 | |
| FR-008 clean-receipt-and-decisions | Yes | T001, T003, T019, T025 | |
| FR-009 numbering-and-folds | Yes | T001, T003, T023, T031 | |
| FR-010 activation-by-class | Yes | T001, T003, T010, T011, T012, T013 | probe-record key (L3), exit code (L2) |
| FR-011 review-plan-steps-and-costs | Yes | T006, T011 | |
| FR-012 studio-architecture | Yes | T015, T014 | |
| FR-013 plan-lens | Yes | T007, T012, T013, T016 | refinement of plan D1 (L4) |
| FR-014 tasks-gate | Yes | T019, T025 | |
| FR-015 phase-gate | Yes | T020, T026, T027, T028, T029 | |
| FR-016 landing-gate | Yes | T001, T021, T036 | |
| FR-017 orchestration | Yes | T034, T035, T036, T037 | |
| FR-018 op-re-triage | Yes | T034, T038 | |
| FR-019 installed-copies-in-sync | Yes | T017, T018, T033, T040, T041 | commits note, tasks.md:23 |
| FR-020 tests-in-suite | Yes | T005, T018, T033 | |
| FR-021 no-out-of-scope-changes | Yes | T041 | diff check |
| SC-001 refusal-tests | Yes | T001 | |
| SC-002 gates-refuse | Yes | T007, T019, T020, T021 | |
| SC-003 unchanged-for-ops-and-legacy | Yes | T006, T007, T011, T012 | |
| SC-004 sync-and-hygiene | Yes | T018, T033, T040, T041 | commits note, tasks.md:23 |
| SC-005 procedure-readable | Yes | T015 | |
| SC-006 provenance-headers | Yes | T001, T003, T004, T014, T015 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Architecture receipt.schema`, `.reviewer`, `.complete`, `.stage`, `.round`, `.phase`, `.base`, `.head`, `.input_digest`, `.topics`, `.findings` | data-model.md:12-24 | T003 (entity wildcard) | covered; task prose consistent |
| `Topic assessment.id`, `.assessment`, `.evidence`, `.finding` | data-model.md:29-36 | T003 (entity wildcard) | covered; the T001 test cites `.assessment`; consistent |
| `Finding.id`, `.severity`, `.route`, `.claim`, `.evidence`, `.remedy` | data-model.md:38-45 | T003 (entity wildcard) | covered; the T001 test cites `.id`, `.route` and `.severity`; consistent |
| `Operator architecture decision.*` (header, receipt, rows, Finding, Choice, Operator) | data-model.md:50-66 | T025 (entity wildcard) | covered; the T019 refusals are consistent |
| `Architecture lens.reviewer` | data-model.md:68-72 | T013, T016 | covered explicitly; consistent |
| `Squad round input.architecture_review` | data-model.md:74-84 | T012, T013 | covered explicitly; T012 (key absent for features without Andy) and the T007 test now agree, within data-model.md:81-82 |
| `Phase review round.architecture_receipt` | data-model.md:86-92 | T026, T029 | covered explicitly; consistent |
| `Phase review round.architecture_digest` | data-model.md:86-92 | T026, T029 | covered explicitly; consistent |
| `Class configuration.architecture_review`, `lenses.architecture`, `agent_cost.architecture_review` | data-model.md:94-101 | T010 (entity wildcard) | covered; consistent |
| `Class configuration.architecture_legacy` | data-model.md:101 | T003, T010, T011 | covered explicitly; it stays a plain array of unique `specs/NNN-x` entries; consistent. The sibling key T010 adds is not in the data model (L3) |

No implementing task states a field constraint that contradicts data-model.md.

**Constitution Alignment Issues:** none at CRITICAL. I checked principles I to X, and the plan's Constitution Check
still holds:

- VIII: the timing assertion now has a red state (T001).
- VII: redaction is covered by T001, T003, T014 and T019.
- IX: the refinement of plan D1 reaches the operator through the tasks gate (L4, a note and not a violation).
- X: every commit task goes through `red.sh`, `record-gate.sh` or a signed-off commit.

**Unmapped Tasks:** none. The run-only tasks each serve the requirements of their phase. These are the red commits
T002, T009 and T024, and the green runs T005, T018, T033 and T041.

**Metrics:**

- Total Requirements: 27 (21 functional, 6 buildable success criteria)
- Total Tasks: 41
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There are no CRITICAL, HIGH or MEDIUM findings, so the task list may proceed to the tasks gate and
  `/speckit-implement`.
- The LOW findings are optional improvements and can be made in a single hand edit of tasks.md:
  - L1: name the file for T041's timings, and say which path the measurement covers.
  - L2: state the exit code of `review-plan.mjs` for a malformed list.
  - L3: add `architecture_legacy_comment` to data-model.md, or use a `$`-prefixed key.
  - L4: when approving tasks, the operator should accept the tasks.md:21 refinement of plan D1 explicitly, or
    amend the plan (run `/speckit-plan` to adjust D1).
- If tasks.md, plan.md or data-model.md change, re-run `/speckit-squad-analyze` so that the report binds the new
  digest.
