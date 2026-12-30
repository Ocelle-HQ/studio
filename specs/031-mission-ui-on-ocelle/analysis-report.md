---
analyzed_at: 2026-12-30T22:10:18Z
input_digest: sha256:dfec6814234b1c2733499de30ed3e3d7b8697247d734e6771ca4ba7167e35f54
critical: 0
high: 1
medium: 1
low: 1
coverage: 100
---

## Specification Analysis Report

Feature: `specs/031-mission-ui-on-ocelle` (spec.md, plan.md, tasks.md, data-model.md, contracts/, research.md,
quickstart.md), checked against `.specify/memory/constitution.md`, after the fourth round of analysis fixes in commit
`0317f2bc`. Extension hooks: `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook.

**Fixes from the previous report (commit `33199fa7`).** These are in place and agree across data-model, plan,
contracts and tasks:

- **I7 (a):** a test already failing in `load-baseline.md` now counts at a group's red when its first failing
  assertion at the red differs from the recorded one (source text and vitest's message, not line number alone). It is
  in data-model.md § Group red evidence, plan § Evidence, D2 and Complexity Tracking, `contracts/registration.md`, the
  tasks header, § Checks between G1 and G6, and T024 ("T029 ... T044 apply the same rule"). The record can now be
  written for re-pointed baseline tests. See I8 for a gap in the comparison point.
- **L10:** `sk-breadcrumbs` sits in G7 only because gap #201 keeps it unswapped, and G7 makes no breadcrumb swap
  (plan D2, `contracts/registration.md` § Retired names, T012).
- **L11:** the G1 retired-selector guard holds at G1's red and is declared a regression check in `red-G1.md` (plan
  D2, contracts, § Checks between G1 and G6, T019, T024).
- **L12:** helper expected sets cover the light tree and every shadow tree under the called element, nested Studio
  elements' included. A group's red updates every call whose subtree gains or loses an `ocelle-*` tag, ancestor calls
  included (plan D2, contracts § Runtime helper and § Mid-phase expected sets, § Checks between G1 and G6).

**Still open.** U3 stays open by operator decision (step 0). U4 is to be recorded by the orchestrator at the tasks
gate. That gate has not happened yet (approvals.md has only the spec and plan rows), so U4 stays LOW.

**New findings.** One, HIGH: the I7 rule compares a test's first failing assertion at a group's red with
`load-baseline.md` (phase 1's head), not with the state just before that red. From G2 on, earlier greens have already
moved many baseline tests' first failures. Such a test then "counts" at a later red even when that red's changed
assertion never fails first.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I8 | Inconsistency | HIGH | data-model.md:L93 (`Group red evidence.Failing tests`), L96-102 (Baseline tests at a group's red: "that is, when the red re-pointed, added or changed the assertion that now fails first"); plan.md:L544-551 (§ Evidence phase 2), L170-178 (D2 mid-phase expected sets), L746 (Complexity Tracking); tasks.md:L35-36, L211-213, L315-320 (T024; T029, T032, T035, T038, T041, T044 "as in T024"); contracts/registration.md:L61-64, L96-100 | The rule counts a baseline test when its first failing assertion at the red "differs from the one `load-baseline.md` records". data-model.md L97-98 says this means "the red re-pointed, added or changed the assertion that now fails first". That is true only at G1. `load-baseline.md` is taken at phase 1's head, and the intermediate heads after G1-G6 greens are still red (plan L745). So by the time of G<n>'s red (n >= 2), earlier greens have already changed the first failing assertion of many baseline tests. This happens in two ways. (1) An earlier assertion now passes, so a later, unchanged assertion fails first. (2) The same unchanged assertion fails with a different received value in vitest's message (for example, it now finds an `ocelle-*` tag where it found an `sk-*` one). Either way, the test differs from the baseline whether or not G<n>'s red touched it. Example: a screen test, baseline first failure on a G1 element. G<n>'s red re-points a G<n> assertion that comes after an unchanged assertion of a later group. At the red, that unchanged assertion fails first. It differs from the baseline, so the test counts, and the reviewer accepts it as one of the group's tests, yet the red never showed the changed assertion failing. Then "a red is never satisfied by baseline failures alone" does not hold for G2-G7 (six of seven groups). These are pre-existing failures the red did not cause. The red-G<n>.md lists also fill with untouched tests whose first failure moved because of earlier greens. | Compare against the state just before the red, not against phase 1's head. One way: for G<n> (n >= 2), a test already failing counts only when its first failing assertion at G<n>'s red differs from its first failing assertion at G<n-1>'s green commit. For G1 that is `load-baseline.md`. That needs the previous green's per-file results recorded (for example, in `red-G<n>.md` or a `green-G<n-1>.md`). Or, more simply: a test that already failed counts only when its first failing assertion at the red is one the red added or changed, named by its source text in the red's diff. State it in data-model.md § Group red evidence, plan § Evidence and T024, and correct the "that is" sentence at data-model.md L97-98. |
| U3 | Underspecification | MEDIUM | tasks.md T008 (`<path from 032's approved plan, unresolved until step 0>`), tasks.md step 0; plan.md § Open questions | Unchanged. T008's path is still a placeholder, by operator decision (U3 = a), and step 0 gates it. The three differences reported earlier (no transition flag, test-file-only selection, "031 must fix R-05") are still unchecked against 032's approved plan. | No artifact change now. At step 0, check 032's approved plan against those three points and amend T008 with the path. |
| U4 | Underspecification | LOW | approvals.md (spec and plan rows only); plan.md analysis-fix tables ("relayed by the orchestrator"); constitution § VIII, § Governance | Unchanged. The analysis decisions (C1 = a, I4 = a, I5 = a, I7 = a and the rest) are recorded only as "relayed by the orchestrator". VIII asks for operator decisions "with the operator's id", and Governance asks for an exception list (C1, #201, #202) in the pull request. The tasks gate has not run yet. | At the tasks gate, have the `record-gate.sh` note name C1 = a and the other analysis decisions, I7 = a included. Carry C1, #201 and #202 into the pull request's exception list. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T002, T003 | |
| FR-002 | Yes | T004 | |
| FR-003 | Yes | T005 | preview changes under the C1 = a exception, sunset #17 |
| FR-004 | Yes | T007, T039, T045, T056 | gaps #202, #201 |
| FR-005 | Yes | T006, T009, T046, T056 | |
| FR-006 | Yes | T025, T030, T033, T036, T039 | |
| FR-007 | Yes | T025, T027, T030 | E-29 in G2 |
| FR-008 | Yes | T040, T042 | |
| FR-009 | Yes | T043, T045 | breadcrumbs kept (#201) |
| FR-010 | Yes | T049, T051 | |
| FR-011 | Yes | T003, T030, T042, T045 | |
| FR-012 | Yes | T025, T030, T033, T036, T039 | |
| FR-013 | Yes | T015, T018, T048, T051 | |
| FR-014 | Yes | T013, T023, T027, T031, T034, T037, T040, T043, T046, T049 | helper per group; nested shadow trees (L12 fixed) |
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
| FR-026 | Yes | T024, T029, T032, T035, T038, T041, T044, T050, T052 | I7 fixed; baseline rule weakened by I8 |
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
| `Group red evidence.Failing tests` | data-model.md:L93, L96-102 | T024 | cited; I7 fixed, but the baseline comparison point lets an unchanged assertion count from G2 on (I8) |
| `Group red evidence.Group's tests` | data-model.md:L94 | T024 | cited; recordable now (I7 fixed); can be satisfied without the changed assertion failing (I8) |

**Constitution Alignment Issues:**

- No artifact conflicts with a MUST principle. C1 (VIII) is an operator-approved exception with a stated sunset (#17).
  #201 and #202 are V exceptions with issue sunsets. L10 and L12 widen no exception.
- I8 is not a constitution conflict, because the red/green order of VIII still holds. But the repository evidence
  that VIII relies on (`red-G<n>.md`) can, for G2-G7, accept a red that never showed a changed test failing on its
  changed assertion. Fix it before phase 2's G2 so that the recorded evidence really shows each red.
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

- There is no CRITICAL finding. Fix I8 before phase 2 (G1 is not affected; G2-G7 are). Make the baseline-test rule
  compare with the first failing assertion just before the group's red (G<n-1>'s green), or require the assertion that
  fails first to be one the red added or changed. Edit data-model.md § Group red evidence (including the "that is"
  sentence), plan § Evidence and T024, then rerun `/speckit-squad-analyze`.
- U3: no change now. At step 0, check 032's approved plan for the three points and amend T008.
- U4 (LOW): name C1 = a and the other analysis decisions, with the operator's id, in the tasks-gate note. Carry C1,
  #201 and #202 into the pull request's exception list.
