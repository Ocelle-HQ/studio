---
analyzed_at: 2026-12-30T22:04:37Z
input_digest: sha256:7c78310fa37e28c5aa71f4858f3f1c251945749ff8a05ada79415cedec9d1134
critical: 0
high: 1
medium: 1
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/031-mission-ui-on-ocelle` (spec.md, plan.md, tasks.md, data-model.md, contracts/, research.md,
quickstart.md), checked against `.specify/memory/constitution.md`, after the third round of analysis fixes in commit
`57170af3`. Extension hooks: `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook.

**Fixes from the previous report (commit `6bc4e781`).** These are in place and agree across spec, plan, tasks,
contracts and quickstart:

- **I5:** the runtime helper now has the guards' #201 allowance: `sk-breadcrumbs*` only, only on the trail `nav` and
  its descendants in the shadow roots of `sk-work-package-screen` and `sk-pipeline-screen`. It is in
  `contracts/registration.md` § Runtime helper, plan D2, T013, T043 and quickstart § 3.
- **U5:** `retired-names.ts` groups the names by phase-2 group (12 tags and 10 prefixes, which match spec US2 scenario
  1 plus `sk-pill-tag`) and exports `retiredThrough(group)`. Both guards and every helper call check the groups swapped
  so far, and each group's red advances them. Expected sets are updated at each red. Helper calls are added to T027
  (G2) and T043 (G7). T046 checks that every check is at `G7` at the phase-2 head. Taking the new names group by group,
  no check of a later group's name can fail before that group's green.
- **I6:** plan F3 (a), the phase-4 independent test and the Implementation strategy now name phase 4.
- **L9:** the spec's Background records the I3 change.

**Still open.** U3 stays open by operator decision (step 0). U4 is to be recorded by the orchestrator at the tasks
gate. That gate has not happened yet, so U4 stays LOW.

**New findings.** This pass found three. One is HIGH: the red-evidence rule leaves out every test that already fails
at phase 1's head. U5 now leans on that rule for every updated helper call, so the conflict surfaces on every group.
Two are LOW wording points in the U5 fix.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I7 | Inconsistency | HIGH | data-model.md:L87-94 (`Group red evidence.Failing tests`, `.Group's tests`); plan.md:L513-514 (load baseline "phase 2 must turn green"), L520-524 (§ Evidence, per-group red), L719 (Complexity Tracking); tasks.md:L26-29, L298-303 (T024; T029, T032, T035, T038, T041, T044 "as in T024"), L193-203 (§ Checks between G1 and G6: updated calls "fail at that red and are listed in `red-G<n>.md` among the group's tests"); contracts/registration.md:L84-89 (Mid-phase expected sets); plan.md:L164-167 | `Failing tests` holds only test ids that fail at the red commit **and are not in `load-baseline.md`**. Each `Group's tests` entry must appear there or be declared a regression check (which means it passes before the green). Phase 1 removes the library, so the tests that depend on a retired element's behaviour fail at phase 1's head. That is the baseline phase 2 "must turn green" (plan L513-514), and these are exactly the tests each group's red re-points. The same goes for a state test that gets a helper call or an updated expected set (U5) when it was already failing at phase 1's head. Such a test fails at the red, but its id is in the baseline, so it is filtered out of `Failing tests`. It also cannot be a regression check, because it does not pass. So the record that T024 asks for cannot be written for those tests, and the reviewer check in plan § Evidence rejects every such group. A test id cannot tell "fails for the new, re-pointed assertion" apart from "still fails on its baseline assertion", although `load-baseline.md` already records the first failing assertion. | Define `Failing tests` so that a changed baseline test counts, without letting baseline failures alone satisfy a red. One way: keep tests not in the baseline, and add baseline tests whose first failing assertion at the red differs from the one recorded in `load-baseline.md` (the re-pointed or added assertion). Or require that each changed test's first failing assertion at the red be one the red added or changed. State it in data-model.md § Group red evidence, plan § Evidence and T024. |
| U3 | Underspecification | MEDIUM | tasks.md:L152-161 (T008: `<path from 032's approved plan, unresolved until step 0>`), tasks.md step 0; plan.md § Open questions | Unchanged since the last report. T008's path is still a placeholder, by operator decision (U3 = a), and step 0 gates it. 032's plan is not approved yet. The three differences reported earlier (no transition flag, test-file-only selection, "031 must fix R-05") are still unchecked. | No artifact change now. At step 0, check 032's approved plan against those three points and amend T008 with the path. |
| U4 | Underspecification | LOW | approvals.md (spec and plan rows only); plan.md analysis-fix tables ("relayed by the orchestrator"); constitution § VIII, § Governance | Unchanged. The analysis decisions (C1 = a, I4 = a, I5 = a and the rest) are recorded only as "relayed by the orchestrator". VIII asks for operator decisions "with the operator's id", and Governance asks for an exception list (C1, #201, #202) in the pull request. The third-pass commit says the tasks gate will record them, and that gate has not run yet. | At the tasks gate, have the `record-gate.sh` note name C1 = a and the other analysis decisions. Carry C1, #201 and #202 into the pull request's exception list. |
| L10 | Inconsistency | LOW | contracts/registration.md:L46-52 ("groups them by the phase-2 group that swaps them … G7 … `sk-breadcrumbs`"); plan.md:L125-129, L165 ("the group that adds the `sk-breadcrumbs` prefix"); tasks.md T012 | The module is said to group the names "by the phase-2 group that swaps them", but `sk-breadcrumbs` is never swapped (gap #201 keeps both trails). It sits in G7 only so that every check covers it at the phase-2 head, and the #201 allowance handles it. The wording could make an implementer expect a G7 breadcrumb swap. | Say that `sk-breadcrumbs` is placed in G7 because #201 keeps it unswapped, so it enters the checks last and only the #201 allowances apply to it. |
| L11 | Inconsistency | LOW | tasks.md:L262-267 (T019 "Red: add … retired-selectors.test.ts" at `retiredThrough('G1')`), L311-317 (T023 re-points G1 selectors in the same commit), L298-302 (T024); contracts/registration.md:L55-58 (only the *advanced* guard is called a regression check) | Scoped to G1, the new retired-selector guard passes at G1's red commit, because T023 re-points every G1 selector in that same commit (T024 commits T018-T023 together). T019 is still labelled "Red", and the contract and the phase note name only the guard *advanced* by G2-G7 as a regression check. T024's general rule covers it, but nothing says it for G1. | In T019, or in § Checks between G1 and G6, say that the G1 retired-selector guard holds at G1's red and is declared a regression check in `red-G1.md`. |
| L12 | Underspecification | LOW | contracts/registration.md:L72-89 ("the set found in the light and shadow trees"; "the view states its swap touches"); tasks.md:L193-203 | The helper collects tags from "the light and shadow trees", and the #201 allowance applies "whatever element the helper was called on (the shell renders both screens)". So a call on an ancestor element (the shell, a screen hosting nested Studio elements) sees descendant elements' shadow trees. Whether "the view states its swap touches" includes states where the swapped tag renders only inside a nested Studio element is not said. Missing such an update shows up as a failure at the green, not as a planned red. | Say that the expected set covers nested Studio elements' shadow trees, and that a group's red updates every call whose rendered subtree, nested elements included, gains or loses an `ocelle-*` tag. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T002, T003 | |
| FR-002 | Yes | T004 | |
| FR-003 | Yes | T005 | preview changes under the C1 = a exception, sunset #17 |
| FR-004 | Yes | T007, T039, T045, T056 | gaps #202, #201 |
| FR-005 | Yes | T006, T009, T046, T056 | I5 fixed; red evidence issue I7 |
| FR-006 | Yes | T025, T030, T033, T036, T039 | |
| FR-007 | Yes | T025, T027, T030 | E-29 in G2 |
| FR-008 | Yes | T040, T042 | |
| FR-009 | Yes | T043, T045 | breadcrumbs kept (#201) |
| FR-010 | Yes | T049, T051 | |
| FR-011 | Yes | T003, T030, T042, T045 | |
| FR-012 | Yes | T025, T030, T033, T036, T039 | |
| FR-013 | Yes | T015, T018, T048, T051 | |
| FR-014 | Yes | T013, T023, T027, T031, T034, T037, T040, T043, T046, T049 | helper per group (U5 fixed); L12 |
| FR-015 | Yes | T020, T021, T027, T037, T043, T045 | |
| FR-016 | Yes | T006, T014, T020 | |
| FR-017 | Yes | T022, T026, T031, T034, T037, T040 | |
| FR-018 | Yes | T021, T023, T049 | |
| FR-019 | Yes | T034, T036, T043, T045 | |
| FR-020 | Yes | T010, T046, T051, T056 | |
| FR-021 | Yes | T025, T030, T033, T036, T039, T042, T045, T055 | |
| FR-022 | Yes | T030, T042, T045, T052, T053 | |
| FR-023 | Yes | T003, T053, T054 | |
| FR-024 | Yes | T056 | |
| FR-025 | Yes | T053 | |
| FR-026 | Yes | T024, T029, T032, T035, T038, T041, T044, T050, T052 | per-group red evidence affected by I7 |
| SC-001 | Yes | T002, T003, T004, T005, T007 | |
| SC-002 | Yes | T009, T046, T056 | |
| SC-003 | Yes | T055 | |
| SC-004 | Yes | T014, T020 | |
| SC-005 | Yes | T013, T018, T043, T046, T049 | T046 also checks every call at `G7` |
| SC-006 | Yes | T026, T034, T043 | |
| SC-007 | Yes | T007, T056 | |
| SC-008 | Yes | T019, T023, T027, T031, T040, T043 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Mapping record entry.Decision` | data-model.md:L12 | T055 | covered; consistent with spec US6 scenario 2 |
| `Event decision.Event` | data-model.md:L23 | T025, T055 | covered; consistent |
| `Event decision.Studio use` | data-model.md:L24 | T025, T055 | covered; consistent |
| `Event decision.Decision` | data-model.md:L25 | T025, T055 | covered; consistent |
| `Listed change.Fork` | data-model.md:L36 | T036, T045 | covered; consistent |
| `Listed change.New red test` | data-model.md:L35 | T036, T045 | covered; consistent |
| `Rewrite row.New observable` | data-model.md:L46 | T055 | covered; consistent |
| `Token gap record.Id` | data-model.md:L56 | T010 | covered; consistent |
| `Token gap record.--sk-* name` | data-model.md:L57 | T010 | covered; consistent |
| `Token gap record.Uses`, `.Effect`, `.Tests` | data-model.md:L58-60 | T010, T046 | covered; consistent |
| `Listed test.Handed to` | data-model.md:L74 | T046 | covered; consistent (#9) |
| `Group red evidence.Group` | data-model.md:L91 | T024 (T029-T044 "as in T024") | covered; consistent |
| `Group red evidence.Failing tests` | data-model.md:L93 | T024 | cited; the definition excludes baseline test ids, which conflicts with `.Group's tests` for re-pointed baseline tests (I7) |
| `Group red evidence.Group's tests` | data-model.md:L94 | T024 | cited; cannot be satisfied for changed tests already failing at phase 1's head (I7) |

**Constitution Alignment Issues:**

- No artifact conflicts with a MUST principle. C1 (VIII) is an operator-approved exception with a stated sunset (#17).
  #201 and #202 are V exceptions with issue sunsets. I5's fix applies the existing #201 exception to the runtime
  helper and widens nothing.
- I7 is not a constitution conflict. VIII's red/green order still holds. The repository evidence that VIII relies on
  (`red-G<n>.md`) is defined so that it cannot record the red of most changed tests. Fix it before phase 2 so the
  evidence is "recorded in the repository" as VIII requires.
- U4 (operator id on the analysis decisions, the pull request's exception list) is still to be done at the tasks gate.

**Unmapped Tasks:** none.

**Metrics:**

- Total Requirements: 34 (26 FR, 8 SC)
- Total Tasks: 56 (T001-T056)
- Coverage: 100% (34 of 34 requirements with at least one task)
- Ambiguity Count: 0 (the only placeholder, T008's path, is U3)
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There is no CRITICAL finding. Fix I7 before phase 2: every group's `red-G<n>.md` depends on it, starting with G1
  (T024). Define `Group red evidence.Failing tests` so that a changed test already failing at phase 1's head counts
  when its first failing assertion at the red is new or changed (`load-baseline.md` records the first assertion).
  Edit data-model.md § Group red evidence, plan § Evidence and T024.
- U3: no change now. At step 0, check 032's approved plan for the three points and amend T008.
- LOW items (can be fixed together with I7):
  - U4: name C1 = a and the other analysis decisions, with the operator's id, in the tasks-gate note. Carry C1, #201
    and #202 into the pull request's exception list.
  - L10: say why `sk-breadcrumbs` sits in G7 (kept by #201, never swapped).
  - L11: declare the G1 retired-selector guard a regression check in `red-G1.md` (T019 or the phase note).
  - L12: say that helper expected sets include nested Studio elements' shadow trees, and that a red updates every
    ancestor call whose subtree changes.
