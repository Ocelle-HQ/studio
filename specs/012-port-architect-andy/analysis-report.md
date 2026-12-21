---
analyzed_at: 2026-12-21T17:24:11Z
input_digest: sha256:49e07a04a5e2d277c1baf27cea4030ddb42726e45a8ab230b38ba5cb02ed93c6
critical: 0
high: 1
medium: 3
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/012-port-architect-andy`. Artifacts analysed: spec.md, plan.md, tasks.md (after f114f08, which
resolved the earlier findings C1 to C10), data-model.md, contracts/cli.md, contracts/architecture-receipt.schema.json,
research.md, quickstart.md, against `.specify/memory/constitution.md` 1.0.0. No `before_analyze` or `after_analyze`
hooks are registered in `.specify/extensions.yml`.

The earlier findings are resolved in tasks.md: the re-render steps in T018 and T033 (old C1), the legacy handling in
T011 and T006 (C2), the data-model field citations in T012, T013, T016, T026 and T029 (C3 to C5), the missing key
for features without Andy in T012 (C6), the 2 s timing assertion in T033 (C7), the later-round cost in T006 (C8), the
probe record in `classes.json` (C9), and the "post-task" = `execution` note (C10). Some of those edits cause the
findings below.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| F1 | Inconsistency | HIGH | tasks.md:100 (T007), tasks.md:112 (T012); data-model.md:81-82 (`Squad round input.architecture_review`) | T007's accept case says a listed legacy feature "gets key `false` and no lens" from `round.sh` in round 2. T012 now says a feature without Andy gets "no key and no `architecture` lens, so its rounds are byte-identical to today's". A test written to T007 fails against an implementation written to T012, so T018 ("make T006 to T008 green") cannot pass unless one of them is ignored. The data model accepts both (absent or `false`), so the conflict lies only between the two tasks. | Change T007's last sentence to "A listed one gets no `architecture_review` key and no lens (input.json byte-identical to today's shape)". Keep the refusal case "a listed legacy feature whose latest round lists `architecture`", and add one accepting `"architecture_review": false` on a listed feature (the data model allows it). |
| F2 | Inconsistency | MEDIUM | plan.md:108-110 (D1 "Squad rounds"); tasks.md:93 (T006), tasks.md:111 (T011), tasks.md:112 (T012) | The approved plan says "`review-plan.mjs lenses R` stays class-only (round.sh:15)" and that `round.sh` writes `"architecture_review": <architectureApplies>` (so `false` for a legacy feature). The tasks now make `lenses R` and `current` resolve the feature against `architecture_legacy` (T011, tested in T006), and T012 writes no key for a feature without Andy. The tasks meet the spec (SC-003, US2 scenario 3) better than the plan text, but a phase reviewer reading plan D1 will find the code departing from it. | Amend plan D1's "Squad rounds" bullet (and the `review-plan.mjs` bullet) to match T011 and T012, or add a note in tasks.md that T011 and T012 supersede those two sentences of D1 by resolving analysis finding C2/C6. |
| F3 | Underspecification | MEDIUM | tasks.md:110 (T010); data-model.md:101 (`Class configuration.architecture_legacy`); plan.md:92-93 (fail-closed entries); tasks.md:43 (T001 applicability) | T010 records the probe in "the list's `$comment`", but `architecture_legacy` is a JSON array of `specs/NNN-x` entries (data-model.md), and arrays have no keys. Read literally, the comment becomes a list element. `architectureApplies` then fails closed on a malformed entry (exit 2, tested by T001), which stops every gate. Whether the comment belongs in a sibling key, the top-level `$comment`, or a changed shape is not stated. | State where the probe record goes, for example a sibling key `architecture_legacy_probe` or a sentence appended to the top-level `$comment`, and leave `architecture_legacy` a plain array, as the data model and T001 assume. |
| F4 | Underspecification | MEDIUM | tasks.md:111 (T011); tasks.md:68 (T003 `architectureApplies`); plan.md:88-93 | T011 makes `review-plan.mjs current` and `lenses R` resolve the legacy list but does not say they apply the fail-closed rules of `architectureApplies` (malformed or duplicate entry, unknown class: error, never "no Andy"). If `review-plan.mjs` checks the list its own way, `current` can report a plan without Andy while the gates (through `architectureApplies`) require him, or the reverse. T006 tests only a well-formed list. | Have T011 decide applicability through the same function as the gates (`architectureApplies`, or one shared helper both import) and add a T006 case: a malformed `architecture_legacy` makes `current` and `lenses R` exit non-zero. |
| F5 | Constitution Alignment | LOW | tasks.md:189 (T033); plan.md:45; constitution VIII | The 2 s timing assertion is written in the green task T033, not in the Phase 3 red commit, and it times `architecture-check.sh` status modes that Phase 1 already built. That is not a new behaviour, so VIII is not broken, but the assertion never has a red state. It also times the fixture repository, while plan.md:45 says "on this repository", and a wall-clock bound in `test:scripts` can be flaky on a slow runner. | Move the assertion to T001/T005 (Phase 1, where the modes are built) or into T020's red set. Alternatively, record a measurement on this repository instead of asserting a bound in the suite. |
| F6 | Underspecification | LOW | tasks.md:130 (T018), tasks.md:189 (T033); spec.md:369 (SC-004); tooling/speckit/bin/fold-history.sh:9-12 | T018 and T033 re-render the installed copies after the source edits of T012/T013/T016 and T026 to T029 and say to "commit source and copies together". The tasks do not say that those source edits stay uncommitted until then, so an implementer who commits each task separately leaves commits on which `sync-check.mjs` fails (SC-004 "every commit"). The phase fold, which folds the green commits forward into one, would usually hide them. | Add to T012, T013, T016, T026, T027, T028 and T029 (or to the phase intro): "commit together with the re-rendered copy in T018/T033", or re-render in each of those tasks. |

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
| FR-010 activation-by-class | Yes | T001, T003, T010, T011, T012, T013 | legacy-list record (F3), shared fail-closed rule (F4) |
| FR-011 review-plan-steps-and-costs | Yes | T006, T011 | |
| FR-012 studio-architecture | Yes | T015, T014 | |
| FR-013 plan-lens | Yes | T007, T012, T013, T016 | T007 vs T012 (F1) |
| FR-014 tasks-gate | Yes | T019, T025 | |
| FR-015 phase-gate | Yes | T020, T026, T027, T028, T029 | |
| FR-016 landing-gate | Yes | T001, T021, T036 | |
| FR-017 orchestration | Yes | T034, T035, T036, T037 | |
| FR-018 op-re-triage | Yes | T034, T038 | |
| FR-019 installed-copies-in-sync | Yes | T017, T018, T033, T040, T041 | intermediate commits (F6) |
| FR-020 tests-in-suite | Yes | T005, T018, T033 | |
| FR-021 no-out-of-scope-changes | Yes | T041 | diff check |
| SC-001 refusal-tests | Yes | T001 | |
| SC-002 gates-refuse | Yes | T007, T019, T020, T021 | |
| SC-003 unchanged-for-ops-and-legacy | Yes | T006, T011, T012 | |
| SC-004 sync-and-hygiene | Yes | T018, T033, T040, T041 | F6 |
| SC-005 procedure-readable | Yes | T015 | |
| SC-006 provenance-headers | Yes | T001, T003, T004, T014, T015 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Architecture receipt.schema`, `.reviewer`, `.complete`, `.stage`, `.round`, `.phase`, `.base`, `.head`, `.input_digest`, `.topics`, `.findings` | data-model.md:12-24 | T003 (entity wildcard) | covered; task prose consistent |
| `Topic assessment.id`, `.assessment`, `.evidence`, `.finding` | data-model.md:29-36 | T003 (entity wildcard) | covered; T001 test cites `.assessment`; consistent |
| `Finding.id`, `.severity`, `.route`, `.claim`, `.evidence`, `.remedy` | data-model.md:38-45 | T003 (entity wildcard) | covered; T001 test cites `.id`, `.route`, `.severity`; consistent |
| `Operator architecture decision.*` (header, receipt, rows, Finding, Choice, Operator) | data-model.md:50-66 | T025 (entity wildcard) | covered; T019 refusals consistent |
| `Architecture lens.reviewer` | data-model.md:68-72 | T013, T016 | covered explicitly; consistent |
| `Squad round input.architecture_review` | data-model.md:74-84 | T012, T013 | covered explicitly. T012 (key absent for features without Andy) fits the data model; T007 test (`false`) contradicts T012 (F1) |
| `Phase review round.architecture_receipt` | data-model.md:86-92 | T026, T029 | covered explicitly; consistent |
| `Phase review round.architecture_digest` | data-model.md:86-92 | T026, T029 | covered explicitly; consistent |
| `Class configuration.architecture_review`, `lenses.architecture`, `agent_cost.architecture_review` | data-model.md:94-101 | T010 (entity wildcard) | covered; consistent |
| `Class configuration.architecture_legacy` | data-model.md:101 | T003, T010, T011 | covered explicitly; T010's "the list's `$comment`" conflicts with the array shape (F3) |

No implementing task states a field constraint that contradicts data-model.md. F1 is a conflict between a test task
and an implementing task, both within what the data model allows.

**Constitution Alignment Issues:** none at CRITICAL. Principles I to X were checked, and the plan's Constitution
Check still holds. F5 is a LOW note under VIII (a test assertion with no red state). It is not a violation, because
the timed behaviour is not changed in Phase 3.

**Unmapped Tasks:** none. The run-only tasks (T002, T009, T024 red commits; T005, T018, T033, T041 green runs) serve
the requirements of their phase.

**Metrics:**

- Total Requirements: 27 (21 functional, 6 buildable success criteria)
- Total Tasks: 41
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL issues. Resolve the one HIGH finding before `/speckit-implement`, because it makes T018 impossible to
  complete as written:
  - F1: edit tasks.md by hand so that T007 expects no `architecture_review` key (not `false`) for a listed legacy
    feature, matching T012.
- MEDIUM (fix in the same edit if possible):
  - F2: amend plan D1's "Squad rounds" and `review-plan.mjs` sentences to match T011 and T012 (a plan update), or
    note the supersession in tasks.md.
  - F3: name the key that holds the probe record in T010, and keep `architecture_legacy` a plain array.
  - F4: have T011 use `architectureApplies` (or a shared helper), and add a malformed-list case to T006.
- LOW (optional): F5, move or replace the timing assertion. F6, say that the source edits of Phases 2 and 3 are
  committed together with their re-rendered copies.
- After editing, re-run `/speckit-squad-analyze` so the report binds the new task-list digest.
