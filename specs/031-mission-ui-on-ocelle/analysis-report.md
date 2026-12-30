---
analyzed_at: 2026-12-30T21:13:01Z
input_digest: sha256:ff8447ea8e51275f425c92c3572be8adc7ca344b18a26a2a1c27036e86fa3b25
critical: 0
high: 1
medium: 3
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/031-mission-ui-on-ocelle` (spec.md, plan.md, tasks.md, data-model.md, contracts/, research.md,
quickstart.md), checked against `.specify/memory/constitution.md` 1.1.0, after the analysis fixes of commit
`a3ee3e9e`. Extension hooks: `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook.

The fixes of the previous report (C1, I1, U1, I2, E1-E4, U2, L1-L5) are in place and consistent across spec, plan,
tasks, contracts and quickstart. C1 is now an operator-approved exception (Constitution Governance allows one), so it
is no longer a constitution conflict; its recording is U4. One new HIGH finding (I4) has the same shape as the old I1,
but for the eslint `classOnly` overrides. I3 is still open (not in the operator's list). U3 is still open by decision,
and 032's current draft plan now differs from the step-0 interface.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I4 | Inconsistency | HIGH | plan.md:L300-312 (D11); tasks.md:L415-417 (T042), L450 (T045), L321 (T030), L464-466 (T046), L536-541 (T052); research.md:L167-171, L193; `scripts/stylelint-exceptions.test.mjs:600-656` (E-17), `:1717-1780` (E-27), `:2249-2330` (Drift class rows) | D11 deletes each eslint `classOnly` override in the phase-2 green that removes the last use of its classes (T042: "Drift families, E-17 and E-27 parts, E-02 …"; T045: "E-02"). `scripts/stylelint-exceptions.test.mjs` pins those overrides with ESLint: "a granted prefix passes, in its own file only" (`assert.deepEqual(await lintClass(file, \`${prefix}__part ${prefix}\`), [])` for `work-parts.ts`, `history-parts.ts`, `facts-parts.ts`, `state-parts.ts`; E-27 rows for `inspector-parts.ts`, `state-parts.ts`, `refusal-parts.ts` with `ran === 5`; the Drift `table`/`detail`/`state` rows). Once an override is deleted, the base `class=` ban refuses those cases. So the suite fails from G6's green (T042) to phase 4. Phase-2 reds may change only `**/*.test.ts` (tasks.md:L23-24), so the cases cannot be flipped in phase 2. T046 states the suite "passes unchanged: no stylelint grant changed in phase 2". T052's flip list (research § R7 stylelint entries) leaves out the E-17, E-27 and Drift class cases, so nothing flips them later either. | Treat `classOnly` overrides like the stylelint grants (as I1 = a did): keep every override until T053 and add the E-17, E-27 and Drift class cases to T052's flip list. Alternatively, allow `scripts/stylelint-exceptions.test.mjs` in the G6/G7 reds and flip the cases there. Make D11, research § R7, T030, T042, T045, T046 and T052 say the same. |
| I3 | Inconsistency | MEDIUM | spec.md:L256-262 (US6 sc.2); data-model.md:L12; contracts/ocelle-mapping.md:L5-7 | Still open (not in the operator's fix list). The spec's decision set is "mapped, re-dispatched, dropped with reason, or recorded as a gap". The data model and the mapping record add `stopped` and `kept`, and the record uses both (§ Events, the form-input label rule). Read literally, US6's acceptance check would reject those entries. | Align US6 scenario 2 with data-model.md's enum, or state that `stopped` and `kept` are refinements the spec accepts (Edge Cases already describe both). |
| U3 | Underspecification | MEDIUM | tasks.md:L66-71 (step 0), L146-153 (T008); plan.md:L556-564, L576-583, L529-531; 032's draft plan (`origin/claude/032-mission-ui-story-suite` at `f6e5f05c`, § Interface for 031) | T008's path is still an unresolved placeholder (`<path from 032's approved plan, unresolved until step 0>`). This is by operator decision (U3 = a) and is gated by step 0. New fact: 032's current draft plan differs from the step-0 interface in three ways. It names no transition flag. It pins selection as "any change under `packages/mission-ui/test/**`" only. It says "031 must also fix the mission-shell svelte version mismatch (R-05)", which contradicts O-2 (a) (#203 as lane 033 before phase 1) and the assumption that the `mission-shell` suite owns `packages/mission-ui/**` and `vendor/ocelle/**`. 032's plan is not approved (its `approvals.md` has only the spec gate). | Keep the step-0 escalation. Send these three differences to the operator and lane 032 now, rather than at step 0. Then amend T008 with the path once 032's plan is approved. |
| U4 | Underspecification | MEDIUM | plan.md:L89, L447-453, L655; tasks.md:L15-28, L79-82, L88-101; approvals.md; constitution § Governance, VIII | The C1 = a exception (phase-1 Storybook theme global, dark default and canvas paint with no red test) has a stated scope and rationale. Its sunset is only implied ("pinned later by #17's visual harness"), and Governance asks for explicit "sunset criteria". The approval is recorded only as "relayed by the orchestrator". VIII asks for operator decisions "with the operator's id", and `approvals.md` has no row for it (unlike #201 and #202, which the plan gate covers). | State the sunset criterion explicitly (for example: removed from the exemption when #17's visual harness pins the theme global and canvas paint). Have the tasks gate (`record-gate.sh`) note C1 = a, so the exception carries the operator's id, and carry it into the pull request's exception list. |
| L6 | Ambiguity | LOW | tasks.md:L442-450 (T045); `eslint.config.mjs:289-303` | The E-01 override block contains both the raw-button exception and `classOnly(['sk-segmented-choice'])`. T045 keeps "the eslint E-01 entry" for T053 but also deletes "the remaining `classOnly` overrides whose last use goes". It does not say whether the `sk-segmented-choice` row in the E-01 block goes at G7 or at T053. | Say that the whole E-01 block, its `classOnly` row included, stays until T053 (this also follows from fixing I4). |
| L7 | Underspecification | LOW | tasks.md:L574-576 (T056); quickstart.md:L185-190; tasks.md:L389-392 (T039) | The `--diff-filter=AR` stand-in check passes only `src/logic/ocelle-tone.ts` and the shell's mapping module. A new parts file for the #202 static-row markup or for the moved retry cell, which the plan allows, would block phase 4 even though it is not a stand-in. | Allow new files the mapping record names under gap #202, or require T039 to keep static-row markup in existing files. |
| L8 | Underspecification | LOW | contracts/ocelle-mapping.md:L89-97 (§ Listed changes); data-model.md:L35 (`Listed change.New red test`); tasks.md:L364-365 (T036), L451 (T045) | The seeded § Listed changes table has no `New red test` column, which the data model requires. T036 and T045 cite the field, so it will be filled in, but the seed does not show where. | Add the `New red test` column to the seeded table. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T002, T003 | 17 + 10 imports |
| FR-002 | Yes | T004 | 120 token imports (harness included), 2 manifest imports |
| FR-003 | Yes | T005 | preview changes under the C1 = a exception (U4) |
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
| FR-014 | Yes | T013, T023, T031, T034, T037, T040, T046, T049 | completeness record in T046 |
| FR-015 | Yes | T020, T021, T027, T037, T043, T045 | |
| FR-016 | Yes | T006, T014, T020 | base-commit fixture, any difference fails |
| FR-017 | Yes | T022, T026, T031, T034, T037, T040 | |
| FR-018 | Yes | T021, T023, T049 | |
| FR-019 | Yes | T034, T036, T043, T045 | |
| FR-020 | Yes | T010, T046, T051, T056 | |
| FR-021 | Yes | T025, T030, T033, T036, T039, T042, T045, T055 | |
| FR-022 | Yes | T030, T042, T045, T052, T053 | `classOnly` ordering issue (I4) |
| FR-023 | Yes | T003, T053, T054 | |
| FR-024 | Yes | T056 | diff check against `base.sha` |
| FR-025 | Yes | T053 | keeps E-26, E-32, E-33, E-36, G-12; otherwise a prohibition |
| FR-026 | Yes | T024, T029, T032, T035, T038, T041, T044, T050, T052 | phase-1 preview exception (U4) |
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
| `Mapping record entry.Decision` | data-model.md:L12 | T055 | covered; enum differs from spec US6 (I3) |
| `Event decision.Event` | data-model.md:L23 | T025, T055 | covered; consistent |
| `Event decision.Studio use` | data-model.md:L24 | T025, T055 | covered; consistent (re-dispatched as a named `sk-*` event, or not used) |
| `Event decision.Decision` | data-model.md:L25 | T025, T055 | covered; consistent (`stopped` or `allowed` with reason) |
| `Listed change.Fork` | data-model.md:L36 | T036, T045 | covered; consistent |
| `Listed change.New red test` | data-model.md:L35 | T036, T045 | covered; seed table lacks the column (L8) |
| `Rewrite row.New observable` | data-model.md:L46 | T055 | covered; consistent |
| `Token gap record.Id` | data-model.md:L56 | T010 | covered; consistent (`TG-NN`, T010 adds numbering from `TG-01`, unique) |
| `Token gap record.--sk-* name` | data-model.md:L57 | T010 | covered; consistent (one of the 55, each once) |
| `Token gap record.Uses`, `.Effect`, `.Tests` | data-model.md:L58-60 | T010, T046 | covered; consistent |
| `Listed test.Handed to` | data-model.md:L74 | T046 | covered; consistent (#9) |
| `Group red evidence.Group` | data-model.md:L91 | T024 (T029-T044 "as in T024") | covered; consistent (G1-G7) |
| `Group red evidence.Failing tests` | data-model.md:L93 | T024 | covered; consistent |

**Constitution Alignment Issues:**

- No conflict with a MUST principle remains. C1 (VIII) is resolved as an operator-approved exception, which
  Governance permits. U4 asks that its sunset be explicit and that the approval carry the operator's id at the tasks
  gate.
- The two kept Studio-markup roles (#201, #202) are covered by operator-approved exceptions with issue sunsets (V).
  The phase-1 runner-setup exemption for the import removal is justified, because the suites cannot load before it.
  The `visual` gate is dormant and the Inter assertion is handed to #17 (IV).
- I4 is not a constitution conflict. It would leave a failing test at phase-2 heads that is not listable under D4.

**Unmapped Tasks:** none. T017 (scaffold commit) and T008 (transition flag) serve FR-026 and FR-005 evidence.

**Metrics:**

- Total Requirements: 34 (26 FR, 8 SC)
- Total Tasks: 56 (T001-T056)
- Coverage: 100% (34 of 34 requirements with at least one task)
- Ambiguity Count: 1 (L6)
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL finding. `/speckit-implement` may proceed once step 0 holds, but fix I4 before phase 2: either keep
  every eslint `classOnly` override until T053 and add the E-17, E-27 and Drift class cases to T052's flip list, or
  allow the `.test.mjs` flips in the G6/G7 reds. Then align D11, research § R7, T030, T042, T045, T046 and T052 (edit
  plan.md, research.md and tasks.md directly).
- Send U3's three differences from 032's draft plan (no transition flag, test-only selection, "031 must fix R-05") to
  the operator and lane 032 now, and amend T008 once 032's plan is approved.
- Record C1 = a with the operator's id at the tasks gate and state its sunset criterion explicitly (U4).
- Resolve I3 with a `/speckit-specify` refinement of US6 scenario 2, or record that the spec accepts `stopped` and
  `kept`.
- LOW items (L6-L8) can be fixed with the I4 edit: tasks.md T045, T056 and quickstart § 6, and the
  `contracts/ocelle-mapping.md` § Listed changes seed.
