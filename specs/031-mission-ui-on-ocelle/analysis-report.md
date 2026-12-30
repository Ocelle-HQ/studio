---
analyzed_at: 2026-12-30T21:50:29Z
input_digest: sha256:58f248608eb1f6af405fa0c07a90449fcc260a6e60f31766d17a879b7bd322c2
critical: 0
high: 1
medium: 2
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/031-mission-ui-on-ocelle` (spec.md, plan.md, tasks.md, data-model.md, contracts/, research.md,
quickstart.md), checked against `.specify/memory/constitution.md` 1.1.0, after the second round of analysis fixes in
commit `d9005c51`. Extension hooks: `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook.

**Fixes from the previous report (commit `6f28f891`).** These are in place and agree across spec, plan, research,
tasks, contracts and quickstart:

- **I4:** every eslint `classOnly` override now stays until T053. T052 flips the E-17, E-27, Drift and projects
  `sk-progress` cases and the E-29 raw pill button case. I checked this against
  `scripts/stylelint-exceptions.test.mjs`. The overrides retired only in T053 (E-01's `sk-segmented-choice` row, E-02,
  E-03, shell-parts progress) are not pinned by any case there, by any `gates/**` self-test or by any plant, so their
  retirement breaks no test. The remaining E-17, E-27 and Drift checks (leak plants, the unlisted-files cases) still
  hold once those overrides are retired.
- **I3:** spec US6 scenario 2 now lists the data model's decision set.
- **U4, sunset:** the end condition is now stated in plan Constitution Check VIII, § Evidence, Complexity Tracking,
  T001 and T005.
- **L6, L7, L8:** done (T045 and T053; D7, T039, T056 and quickstart § 6; the `New red test` column in the mapping
  record).

**Still open.** U3 stays open by operator decision. The operator-id half of U4 is still open (now LOW).

**New findings.** This pass found two. One is HIGH: the runtime registration helper refuses the `sk-breadcrumbs*`
classes that gap #201 keeps on purpose. One is MEDIUM: from G1 to G6, that same helper is called on screens that
still render tags later groups have not swapped yet.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I5 | Inconsistency | HIGH | contracts/registration.md:L56-61 (Runtime helper); plan.md:L140-144 (D2 runtime helper); tasks.md:L201-205 (T013); plan.md:L123-127 (D2 retired names); plan.md:L251-256 (D7 Breadcrumbs, #201); contracts/ocelle-mapping.md § Gaps #201; tasks.md:L389-391 (T037: helper on the WP screen states), L414-418 (T040: helper on WP and pipeline states); `packages/mission-ui/src/elements/sk-work-package-screen/header-parts.ts:72-77`, `sk-pipeline-screen/pipeline-parts.ts` (`sk-breadcrumbs*` markup) | The runtime helper fails when "a retired library tag or class is present". The retired names come from `retired-names.ts`, whose 10 class prefixes include `sk-breadcrumbs`. Gap #201 keeps the `sk-breadcrumbs*` classes in both trails (the WP screen header, the pipeline screen) until landing and beyond. The static guard and the retired-selector guard each have an explicit #201 list, but the helper has none, in the contract, in D2 and in T013 alike. T037 (G5) and T040 (G6) call the helper per view state on the WP and pipeline screens, and those screens render the trail. So those view-state tests can never pass. FR-005 forbids failing tests other than D4-listed token tests, and this one is not listable, so landing is blocked. | Give the runtime helper the same #201 allowance as the guards: `sk-breadcrumbs*` only, only inside the two kept trails, for example by excluding descendants of the trail's `nav` in the WP and pipeline screens. State it in `contracts/registration.md` § Runtime helper, plan D2 and T013. Alternatively, have the helper ignore the `sk-breadcrumbs` prefix, and say so in all three places. |
| U5 | Underspecification | MEDIUM | tasks.md:L201-205 (T013), L263-270 (T023, G1 helper calls), L304-311 (T027, G2), L440-452 (T043, G7), L481-486 (T046); plan.md:L270-274 (D9: "each assertion in the red commit of the group whose swap it covers"); contracts/registration.md:L56-61 | The helper asserts two things: that the expected `ocelle-*` set equals the rendered set, and that no retired tag or class appears. G1 calls it per view state on screens that still render tags of later groups. At the base, `sk-missions-screen` renders `<sk-button>`, `<sk-page-header>`, `<sk-action-row>`, `<sk-pill-tag>` and the `sk-empty-state`/`sk-progress` classes. `sk-pipeline-screen` and `sk-mission-sample` do the same. So G1's helper tests are still failing after G1's green and keep failing until G7. Each later green that adds an `ocelle-*` tag to an already-checked view also breaks the earlier exact-set expectations, and no task says which red updates them. T027 (G2) and T043 (G7) also say nothing about helper calls for the views they swap. Gaps surface only at T046's completeness record, after G7, so they come back as fix reds. This matches neither the per-group red/green model nor D9. | Say how the helper behaves mid-phase. Options: (a) the helper takes the retired names of the groups swapped so far, or the retired check moves to a final-state test; and (b) each group's red updates the expected sets of earlier helper calls in the views its swap touches. Add the per-view-state helper call to T027 (G2: every view with a button or pill) and T043 (G7: filter group, board and lane states), as T034, T037 and T040 already have it. |
| U3 | Underspecification | MEDIUM | tasks.md:L70-75 (step 0), L152-159 (T008); plan.md:L585-588, L552-554; 032's draft plan (`origin/claude/032-mission-ui-story-suite` at `f6e5f05c`, unchanged since the last report) | T008's path is still an unresolved placeholder (`<path from 032's approved plan, unresolved until step 0>`). This is by operator decision (U3 = a, confirmed "no change" in `d9005c51`) and step 0 gates it. 032's plan is still not approved. Its draft still differs from the step-0 interface in three ways reported last time: it has no transition flag, it selects on test files only, and it says "031 must fix R-05". | No artifact change. At step 0, check 032's approved plan against those three points and amend T008 with the path. |
| U4 | Underspecification | LOW | approvals.md (spec and plan rows only); plan.md:L396-420 (analysis fix tables, "relayed by the orchestrator"); constitution § VIII, § Governance | The sunset half is fixed. Still open: the analysis decisions, including the C1 = a exception and I4 = a, are recorded only as "relayed by the orchestrator". VIII asks for operator decisions "with the operator's id", and Governance asks that exceptions (C1, #201, #202) be listed in the pull request with scope, rationale and sunset. No task or record does either yet. | At the tasks gate, have the `record-gate.sh` note name C1 = a and the other analysis decisions. Carry C1, #201 and #202 into the pull request's exception list. |
| I6 | Inconsistency | LOW | tasks.md:L630 (Implementation strategy); plan.md:L451-453 (F3 a), L500-501 (§ Evidence); tasks.md:L579-582 (T054); `tooling/speckit/bin/story-suites.mjs:42` (`MISSION_SHELL_DIRS`) | T054 edits `packages/mission-ui/README.md` and `packages/mission-shell/README.md`. Those paths select the `mission-shell` suite, and the `mission-ui` suite once the flag is on. So phase 4's `tdd-check.sh` run includes the D4-listed tests and reports `fail`, exactly like phases 2 and 3. Plan § Evidence covers "any phase head", but tasks' Implementation strategy and plan F3 (a) name only phases 2 and 3. | Say "Phases 2, 3 and 4" in tasks' Implementation strategy and plan F3 (a), or note under phase 4 that it also ends at the operator's phase gate when only listed tests fail. |
| L9 | Underspecification | LOW | spec.md:L76-78 (Background, "Wording aligned … L1, L2 … no requirement changed"); spec.md:L260-262 (US6 scenario 2) | Commit `d9005c51` changed acceptance scenario 2 of US6 (I3) after the spec gate, but the spec's Background records only the L1 and L2 wording fixes. A reader of the approved spec cannot see that this scenario changed, or why. | Add I3 to the Background note, saying that the decision set now matches data-model.md and the Edge Cases and that no requirement changed. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T002, T003 | 17 + 10 imports |
| FR-002 | Yes | T004 | 120 token imports (harness included), 2 manifest imports |
| FR-003 | Yes | T005 | preview changes under the C1 = a exception, sunset #17 |
| FR-004 | Yes | T007, T039, T045, T056 | gaps #202, #201 |
| FR-005 | Yes | T006, T009, T046, T056 | blocked by I5 until the helper allows #201 |
| FR-006 | Yes | T025, T030, T033, T036, T039 | |
| FR-007 | Yes | T025, T027, T030 | E-29 in G2 |
| FR-008 | Yes | T040, T042 | |
| FR-009 | Yes | T043, T045 | breadcrumbs kept (#201) |
| FR-010 | Yes | T049, T051 | |
| FR-011 | Yes | T003, T030, T042, T045 | |
| FR-012 | Yes | T025, T030, T033, T036, T039 | |
| FR-013 | Yes | T015, T018, T048, T051 | |
| FR-014 | Yes | T013, T023, T031, T034, T037, T040, T046, T049 | helper contract issues I5, U5 |
| FR-015 | Yes | T020, T021, T027, T037, T043, T045 | |
| FR-016 | Yes | T006, T014, T020 | base-commit fixture, any difference fails |
| FR-017 | Yes | T022, T026, T031, T034, T037, T040 | |
| FR-018 | Yes | T021, T023, T049 | |
| FR-019 | Yes | T034, T036, T043, T045 | |
| FR-020 | Yes | T010, T046, T051, T056 | |
| FR-021 | Yes | T025, T030, T033, T036, T039, T042, T045, T055 | |
| FR-022 | Yes | T030, T042, T045, T052, T053 | every `classOnly` override and stylelint grant retired in T053 |
| FR-023 | Yes | T003, T053, T054 | |
| FR-024 | Yes | T056 | diff check against `base.sha` |
| FR-025 | Yes | T053 | keeps E-26, E-32, E-33, E-36, G-12; otherwise a prohibition |
| FR-026 | Yes | T024, T029, T032, T035, T038, T041, T044, T050, T052 | phase-1 preview exception (C1 = a) |
| SC-001 | Yes | T002, T003, T004, T005, T007 | |
| SC-002 | Yes | T009, T046, T056 | |
| SC-003 | Yes | T055 | |
| SC-004 | Yes | T014, T020 | |
| SC-005 | Yes | T013, T018, T046, T049 | |
| SC-006 | Yes | T026, T034, T043 | |
| SC-007 | Yes | T007, T056 | |
| SC-008 | Yes | T019, T023, T027, T031, T040 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Mapping record entry.Decision` | data-model.md:L12 | T055 | covered; matches spec US6 scenario 2 now (I3 fixed) |
| `Event decision.Event` | data-model.md:L23 | T025, T055 | covered; consistent |
| `Event decision.Studio use` | data-model.md:L24 | T025, T055 | covered; consistent |
| `Event decision.Decision` | data-model.md:L25 | T025, T055 | covered; consistent (`stopped` or `allowed` with reason) |
| `Listed change.Fork` | data-model.md:L36 | T036, T045 | covered; consistent |
| `Listed change.New red test` | data-model.md:L35 | T036, T045 | covered; the seeded table has the column (L8 fixed) |
| `Rewrite row.New observable` | data-model.md:L46 | T055 | covered; consistent |
| `Token gap record.Id` | data-model.md:L56 | T010 | covered; consistent (`TG-NN`, from `TG-01`, unique) |
| `Token gap record.--sk-* name` | data-model.md:L57 | T010 | covered; consistent (one of the 55, each once) |
| `Token gap record.Uses`, `.Effect`, `.Tests` | data-model.md:L58-60 | T010, T046 | covered; consistent |
| `Listed test.Handed to` | data-model.md:L74 | T046 | covered; consistent (#9) |
| `Group red evidence.Group` | data-model.md:L91 | T024 (T029-T044 "as in T024") | covered; consistent (G1-G7) |
| `Group red evidence.Failing tests` | data-model.md:L93 | T024 | covered; consistent |

**Constitution Alignment Issues:**

- None of the artifacts conflicts with a MUST principle. C1 (VIII) is an operator-approved exception, which
  Governance permits, and its sunset is now stated (#17's visual harness). Recording it with the operator's id and
  putting it in the pull request's exception list is still to do (U4, LOW).
- The two kept Studio-markup roles (#201, #202) are covered by operator-approved exceptions with issue sunsets (V).
  I5 is not a constitution conflict. It is a test contract that does not honour the #201 exception, and it would
  leave tests failing that D4 does not allow to be listed.
- VI: Studio keeps `sk-*` element and event names during the migration, which VI allows. No Studio element takes the
  `ocelle-` prefix.

**Unmapped Tasks:** none. T017 (scaffold commit) and T008 (transition flag) produce the evidence for FR-026 and
FR-005.

**Metrics:**

- Total Requirements: 34 (26 FR, 8 SC)
- Total Tasks: 56 (T001-T056)
- Coverage: 100% (34 of 34 requirements with at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There is no CRITICAL finding. Fix I5 before phase 2, because G5 and G6 are where the helper is called on the WP and
  pipeline screens. Give the runtime helper the #201 allowance for `sk-breadcrumbs*` inside the two kept trails, in
  `contracts/registration.md`, plan D2 and tasks T013.
- Fix U5 in the same edit. State how the helper behaves between G1 and G6, either with retired names scoped to the
  groups swapped so far or with the retired check in a final-state test. Make each group's red update the expected
  sets of earlier helper calls in the views it touches. Add per-view-state helper calls to T027 (G2) and T043 (G7).
  Edit tasks.md, plan.md and contracts/registration.md directly.
- U3: no change now. At step 0, check 032's approved plan for the three points listed in U3 and amend T008 with the
  path.
- LOW items:
  - U4: name C1 = a and the other analysis decisions in the tasks-gate note, and carry C1, #201 and #202 into the
    pull request's exception list.
  - I6: say that phase 4 also ends at the operator's phase gate when only listed tests fail.
  - L9: add I3 to the spec's Background note.
