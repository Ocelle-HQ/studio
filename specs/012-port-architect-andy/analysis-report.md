---
analyzed_at: 2026-12-21T17:20:54Z
input_digest: sha256:141b1b346b9555d8f9fa8bff14cefcdae6c467707fbb07fa2e9dd57cb519b785
critical: 0
high: 5
medium: 2
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/012-port-architect-andy`. Artifacts analysed: spec.md, plan.md, tasks.md, data-model.md,
contracts/cli.md, contracts/architecture-receipt.schema.json, research.md, quickstart.md, against
`.specify/memory/constitution.md` 1.0.0. No `before_analyze` or `after_analyze` hooks are registered in
`.specify/extensions.yml`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Inconsistency | HIGH | tasks.md:109-110,125 (T012, T013, T016), tasks.md:170-178 (T026-T029), tasks.md:127 (T018), tasks.md:186 (T033), tasks.md:231 (T040); spec.md:369 (SC-004); docs/development-workflow.md:121-124; tooling/speckit/test/sync-check.test.mjs:37 | Phases 2 and 3 edit canonical extension sources (`tooling/speckit/extensions/squad/scripts/round.sh`, `evidence.mjs`, `commands/speckit.squad.lens.md`, story `verdict.sh`, `summary.sh`, `units.sh`, `speckit.story.review.md`, `speckit.story.fix.md`), but the installed copies are re-rendered only in Phase 4 (T040). `sync-check.mjs` compares them byte for byte, so it fails on every Phase 2 and 3 commit, contradicting SC-004 ("passes on every commit of the feature") and the documented rule "edit the canonical source, run install.sh, and commit both". `sync-check.test.mjs` runs the live sync check on the committed repository and is part of `test:scripts`, so T018 and T033 ("run `npm run test:scripts`" green) cannot pass as ordered. | Add a re-render step (install.sh or the renderer's exact transformation, then `sync-check.mjs` exit 0) to Phase 2 before T018 and to Phase 3 before T033, covering the extensions each phase edits; keep T040 for the workflows and skills of Phase 4. |
| C2 | Coverage | HIGH | spec.md:367-368 (SC-003), spec.md:95-97 (US2 AC3); plan.md:97-107 (D1 review-plan); tasks.md:88-90 (T006), tasks.md:108 (T011); tooling/speckit/bin/review-plan.mjs:211 | SC-003 requires the review plan, step list and minimum agent calls to stay identical for op classes **and earlier work without Andy**. T011 changes `review-plan.mjs` by class only, and `review-plan.mjs current` (which `/ocelle-run` rule 2 reads) emits `agents_min_one_phase` from the class alone, so a feature in `architecture_legacy` (012 itself, from Phase 2) reports 14 instead of today's 10. No task makes `current` honour `architecture_legacy`, and T006 tests only op classes. | Either make `review-plan.mjs current` (and `lenses R`) apply `architectureApplies` and add a legacy-feature snapshot case to T006, or narrow SC-003 to op classes and state that legacy features see Andy's steps in the plan but `architecture-check.sh required` reports them not applicable. |
| C3 | Coverage | HIGH | data-model.md:74-84 (`Squad round input.architecture_review`); tasks.md:109 (T012), tasks.md:110 (T013); tasks.md:91 (T007, test) | The constrained field `Squad round input.architecture_review` (boolean; present and `true` with `architecture` listed for an Andy feature; absent or `false` otherwise; missing refused) is cited from data-model.md only by the test task T007. The implementing tasks T012 (`round.sh` writes it) and T013 (`squadStatus` judges it) cite plan D1/D4 only. | Add the explicit citation `data-model.md Squad round input.architecture_review` to T012 and T013. |
| C4 | Coverage | HIGH | data-model.md:68-72 (`Architecture lens`, field `reviewer`); tasks.md:110 (T013), tasks.md:125 (T016); tasks.md:91 (T007, test) | The constrained field `Architecture lens.reviewer` (must be `architect-andy`; finding ids `PLAN-ARCHITECTURE-R-NNN`) has no explicit data-model.md citation in an implementing task. T013 and T016 state the value but cite no data-model field; T007 (a test) cites the entity `Architecture lens` generically, which does not count. | Cite `data-model.md Architecture lens.reviewer` in T013 and T016. |
| C5 | Coverage | HIGH | data-model.md:86-92 (`Phase review round.architecture_receipt`, `Phase review round.architecture_digest`); tasks.md:170-173 (T026), tasks.md:176-178 (T029); tasks.md:147 (T020, test) | Both constrained fields are cited only by the test task T020. The implementing tasks T026 (`verdict.sh` checks them) and T029 (`speckit.story.review.md` writes them) cite plan D6/D9 only. | Cite `data-model.md Phase review round.architecture_receipt` and `Phase review round.architecture_digest` in T026 and T029. |
| C6 | Inconsistency | MEDIUM | spec.md:95-97 (US2 AC3); plan.md:108-112 (D1 squad rounds); data-model.md:81-83; tasks.md:109 (T012) | US2 AC3 says nothing about a legacy mission's rounds changes compared with today, yet T012 writes `"architecture_review": false` into every new `input.json` of a feature without Andy, a new key in those rounds. The data model already accepts an absent key for a feature without Andy. | Have `round.sh` write the key only when the feature has Andy, or reword US2 AC3 to allow the `false` key; add the chosen behaviour to T007. |
| C7 | Coverage | MEDIUM | plan.md:45 (Performance Goals) | "Each status check finishes in under 2 s on this repository" has no task or test, so it cannot be verified. | Add a timing assertion or a recorded measurement to T005/T033, or drop the goal from the plan. |
| C8 | Coverage | LOW | plan.md:444-445; tasks.md:90 (T006) | The plan says `review-plan.test.mjs` pins every number of "Andy's calls per class", including each later squad round costing 3 instead of 2, but T006 lists only the one-phase, extra-phase and fix-round counts. | Add `agents_per_later_squad_round: 3` for mission classes (and 2 for op classes, unchanged) to T006. |
| C9 | Underspecification | LOW | tasks.md:107 (T010); tooling/speckit/bin/fold-history.sh:12-13 | T010 records the legacy-list probe's command and result only in a commit message. The phase fold keeps one message per group (the first feat/fix message, other commits by subject only), so the probe result can be lost at the `/ocelle-run` step 4 fold. | Record the probe in a committed file the fold keeps (for example the phase review input or a note under `reviews/phase-2/`), or state that the probe commit's body must survive the fold. |
| C10 | Inconsistency | LOW | spec.md:146-165, spec.md:262-264 ("post-task"); data-model.md:17, contracts/cli.md:11-12, tasks.md:64 (`execution`) | Terminology drift: the spec calls the stage "post-task"; data model, CLI and tasks call it `execution` (kept from 161). The mapping is only implicit in plan D5. | Add one sentence to data-model.md or the procedure (T015): "stage `execution` is the spec's post-task review". |
| C11 | Coverage | LOW | tasks.md:58 (T003), tasks.md:169 (T025), tasks.md:103 (T010) | Implementing tasks cite whole entities with wildcards (`Architecture receipt.*`, `Topic assessment.*`, `Finding.*`, `Operator architecture decision.*`, `Class configuration.*`). Counted here as citing every field of that entity, since each names the entity's field table explicitly, but they do not tie individual constraints to code. | Optional: name the constrained fields (for example `Finding.route`, `Finding.severity`) in T003 as T001 already does. |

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
| FR-010 activation-by-class | Yes | T001, T003, T010, T012, T013 | legacy part of SC-003 not covered (C2) |
| FR-011 review-plan-steps-and-costs | Yes | T006, T011 | later squad round cost not pinned (C8) |
| FR-012 studio-architecture | Yes | T015, T014 | |
| FR-013 plan-lens | Yes | T007, T013, T016 | |
| FR-014 tasks-gate | Yes | T019, T025 | |
| FR-015 phase-gate | Yes | T020, T026, T027, T028, T029 | |
| FR-016 landing-gate | Yes | T001, T021, T036 | |
| FR-017 orchestration | Yes | T034, T035, T036, T037 | |
| FR-018 op-re-triage | Yes | T034, T038 | |
| FR-019 installed-copies-in-sync | Yes | T017, T040, T041 | ordering defect (C1) |
| FR-020 tests-in-suite | Yes | T005, T018, T033 | |
| FR-021 no-out-of-scope-changes | Yes | T041 | diff check |
| SC-001 refusal-tests | Yes | T001 | |
| SC-002 gates-refuse | Yes | T007, T019, T020, T021 | |
| SC-003 unchanged-for-ops-and-legacy | Yes | T006, T011 | op classes only (C2) |
| SC-004 sync-and-hygiene | Yes | T040, T041 | fails on Phase 2-3 commits (C1) |
| SC-005 procedure-readable | Yes | T015 | |
| SC-006 provenance-headers | Yes | T001, T003, T004, T014, T015 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Architecture receipt.schema`, `.reviewer`, `.complete`, `.stage`, `.round`, `.phase`, `.base`, `.head`, `.input_digest`, `.topics`, `.findings` | data-model.md:12-24 | T003 (wildcard) | covered by wildcard (C11); task prose consistent |
| `Topic assessment.id`, `.assessment`, `.evidence`, `.finding` | data-model.md:29-36 | T003 (wildcard) | covered by wildcard; T001 test cites `.assessment`; consistent |
| `Finding.id`, `.severity`, `.route`, `.claim`, `.evidence`, `.remedy` | data-model.md:38-45 | T003 (wildcard) | covered by wildcard; T001 test cites `.id`, `.route`, `.severity`; consistent |
| `Operator architecture decision.*` (header, receipt, rows, Finding, Choice, Operator) | data-model.md:50-66 | T025 (wildcard) | covered by wildcard; T019 refusals consistent |
| `Architecture lens.reviewer` | data-model.md:68-72 | none (T013, T016 uncited) | uncovered (C4) |
| `Squad round input.architecture_review` | data-model.md:74-84 | none (T012, T013 uncited) | uncovered (C3); T007 test consistent |
| `Phase review round.architecture_receipt` | data-model.md:86-92 | none (T026, T029 uncited) | uncovered (C5); T020 test consistent |
| `Phase review round.architecture_digest` | data-model.md:86-92 | none (T026, T029 uncited) | uncovered (C5); T020 test consistent |
| `Class configuration.architecture_review`, `lenses.architecture`, `agent_cost.architecture_review` | data-model.md:94-101 | T010 (wildcard) | covered by wildcard; consistent |
| `Class configuration.architecture_legacy` | data-model.md:101 | T003, T010 | covered explicitly; consistent |

No task-stated constraint contradicts data-model.md.

**Constitution Alignment Issues:** none. Principles I-X were checked; the plan's Constitution Check holds. C1 concerns
SC-004 and the documented flow rule, not constitution VII: PRs land squashed, so `npm run hygiene` must pass on the
landed commit, which T041 runs.

**Unmapped Tasks:** none. Run-only tasks (T002, T009, T024 red commits; T005, T018, T033, T041 green runs) serve the
requirements of their phase.

**Metrics:**

- Total Requirements: 27 (21 functional, 6 buildable success criteria)
- Total Tasks: 41
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL issues. Resolve the five HIGH findings before `/speckit-implement`, because C1 makes T018 and T033
  impossible to complete as ordered:
  - C1: edit tasks.md and add a re-render and `sync-check.mjs` step to Phases 2 and 3 (re-run `/speckit-tasks` or
    edit by hand).
  - C2: decide whether legacy features keep today's `review-plan.mjs current` output. Then either add the legacy
    handling and its test to T011/T006, or narrow SC-003 (`/speckit-specify` refinement, then a plan update).
  - C3, C4, C5: edit tasks.md by hand and add the explicit data-model.md field citations to T012, T013, T016, T026
    and T029.
- MEDIUM and LOW (C6 to C11) may follow in the same tasks edit: the `input.json` key for features without Andy, the
  2 s goal, the later-round cost in T006, where the legacy probe result is kept, the "post-task" = `execution` note,
  and field-level citations in T003.
- After editing, re-run `/speckit-squad-analyze` so the report binds the new task-list digest.
