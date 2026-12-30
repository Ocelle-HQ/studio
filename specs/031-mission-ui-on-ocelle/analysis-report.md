---
analyzed_at: 2026-12-30T20:45:50Z
input_digest: sha256:2a07d7632197a8eb29008d7798ccea063ef674d28ae0c160d1bd4bf99ef9709f
critical: 1
high: 4
medium: 6
low: 5
coverage: 97.1
---

## Specification Analysis Report

Feature: `specs/031-mission-ui-on-ocelle` (spec.md, plan.md, tasks.md, data-model.md, contracts/, research.md,
quickstart.md), checked against `.specify/memory/constitution.md` 1.1.0. Extension hooks: `.specify/extensions.yml`
registers no `before_analyze` or `after_analyze` hook.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Constitution | CRITICAL | tasks.md:L73-79 (T001), L103-110 (T005); plan.md § Evidence phase 1, D2, D3; constitution VIII | Phase 1 is a `runner-setup` TDD exemption justified by "no assertion and no rendering logic changes" (T001). T005 puts a new behaviour into that exempt phase: a `theme` toolbar global with a decorator that sets `data-theme`, a new dark default in `preview-head.html`, and the canvas painted from Ocelle tokens (forks PLAN-VISUAL-1-001/-002). None of these is needed to make the suites load. No task in any phase adds a test that fails first and pins them (Storybook has only the dormant `visual` harness). Constitution VIII: "Behaviour changes start with a failing test committed on its own". The exemption reason T001 writes would also misstate the phase's content. | Operator decision required (not resolved here). Either move the theme global and canvas paint out of phase 1 into a phase with a red test that can fail (for example a test of the exported decorator and the `preview-head.html` paint rule), or record an explicit operator-approved exception with scope and rationale. In either case T001's reason must name these changes accurately. |
| I1 | Inconsistency | HIGH | tasks.md:L394-405 (T045), L279-282 (T030 Paths), L478-483 (T052); plan.md D11 | D11 says each `scripts/stylelint-exceptions.test.mjs` case that pins a retired entry is flipped "in the red commit of the pair that retires it". But T045 (G7 green) removes E-14's grant ("drop its row rounding (E-14) … and their grants"), and T030 may remove part-rule grants, while the flip of E-14 (and E-21, E-31 …) is planned only in T052 (phase 4). Phase-2 reds may change only `**/*.test.ts` (tasks.md:L18-20), so the flip cannot happen in G7. The E-14 case (`stylelint-exceptions.test.mjs:146`, its `allowed` declarations) then fails from G7 to phase 4. This is a failure not listed under D4 at the phase-2 head, and T052's E-14 refusal case would already pass at its red. | Keep every stylelint grant until T053 (remove "and their grants" from T045 for stylelint, and the stylelint path from T030), or allow `scripts/stylelint-exceptions.test.mjs` in the G7 red and flip E-14 there. Make plan D11 and the tasks say the same. |
| U1 | Underspecification | HIGH | spec.md:L173-175 (US3 sc.1), L386-387 (FR-016), L469-471 (SC-004); tasks.md:L200-203 (T020); plan.md D6 | The spec requires that no public tag, attribute, property, slot, part, event name or recorded payload type is "removed, renamed or changed". T020 and D6 define the surface test as failing only "on any removal or rename". A changed attribute or property type, or a changed event payload type (a constitution III contract), would pass. | Make T020 fail on any difference from `public-surface.base.json` except the one allowed `value` description of `sk-filter-toggle-group`, and say so in D6. |
| E1 | Coverage | HIGH | data-model.md:L54-60 (Token gap record); tasks.md:L132-138 (T010), L409-416 (T046) | The constrained fields `Token gap record.Id` (format `TG-NN`) and `Token gap record.--sk-* name` (one of the 55 names) are named by no implementing task as `Entity.field`. T010 cites `Token gap record.Uses` and `.Effect` and only mentions "`TG-NN` entry" and "the 55 `--sk-*` names" in prose, which is co-occurrence, not a citation. | Cite `data-model.md` `Token gap record.Id` and `Token gap record.--sk-* name` explicitly in T010. |
| E2 | Coverage | HIGH | data-model.md:L19-25 (Event decision); tasks.md:L239-240 (T025), L496-499 (T055) | `Event decision.Studio use` (domain: re-dispatched as a named `sk-*` event, or not used) is cited by no task. T055 cites only `Event decision.Decision`, and T025 refers to "§ Events" generically. | Cite `data-model.md` `Event decision.Studio use` (and `.Event`) in T025 or T055. |
| I2 | Inconsistency | MEDIUM | tasks.md:L167-170 (T014); plan.md D6 ("a fixture extracted from the base manifest"); spec.md FR-016, SC-004 ("compared with the base commit") | T014 extracts `public-surface.base.json` from the manifest at the phase-1 head, not at the base commit. T006 regenerates and commits the manifest in phase 1, so a surface change made in phase 1 becomes the baseline and is never detected. | Extract the fixture from the manifest at the mission's base commit (the merge-base with `main`), or have T014 assert that the phase-1 manifest surface equals the base commit's. |
| U2 | Ambiguity | MEDIUM | spec.md:L139-146 (US2 sc.1); tasks.md:L159-160 (T012); contracts/registration.md § Guards | US2 scenario 1 lists 10 class families including `sk-pill-tag*`. The pill-tag family is counted under its element for the mapping record. T012 and registration.md export "the 12 retired tags and 9 class-family prefixes", and the static guard matches tags as `<sk-…`. So with nine prefixes, a class use such as `button.sk-pill-tag` / `class="sk-pill-tag"` (the E-29 pattern) is caught by neither a tag pattern nor a prefix. | State in T012 and registration.md that the class prefixes include `sk-pill-tag` (10 class prefixes, 12 tags), or that tag names are also matched as class prefixes. |
| E3 | Coverage | MEDIUM | spec.md FR-014, SC-005; tasks.md:L306-312 (T034), L326-339 (T037) | FR-014 and SC-005 require the runtime helper per Studio element per view state. G1, G2, G3 and G6 reds say so (T023, T031, T040). The G4 red (sidebar, rail, shell frame) and the G5 red (action row in shell tree, nav item, projects, missions, board, WP screen) do not mention the helper. No task checks that every Studio element × view state calls it. | Add "runtime helper per view state in both themes" to T034 and T037, and add a completeness check (for example to T046) that every Studio element's state tests call the helper. |
| I3 | Inconsistency | MEDIUM | spec.md:L256-258 (US6 sc.2); data-model.md:L12; contracts/ocelle-mapping.md:L5-7 | The spec's decision set is "mapped, re-dispatched, dropped with reason, or recorded as a gap". The data model and the mapping record add `stopped` and `kept`, which the record uses (§ Events, the form-input label rule). Read literally, US6's acceptance check would reject those entries. | Align US6 scenario 2 with data-model.md's enum, or note that `stopped` and `kept` are refinements the spec accepts (Edge Cases already describe both). |
| E4 | Coverage | MEDIUM | spec.md FR-024, SC-007; tasks.md:L31-34 ("Never") | FR-024 (no change to `ci.yml`, `gates/dormant.json`, `contracts/`, `crates/`, `vendor/ocelle/`, hygiene and locked-fetch rules) has no task, only the "Never" note. SC-007's "0 `--sk-*` re-defined or renamed" and "0 new stand-ins" have no verification step: quickstart and T056 check only the `@spec-kitty` searches. | Add to T056 (and quickstart § 6) a diff check against the base for the FR-024 paths and a search for new `--sk-*` definitions (`--sk-[a-z0-9-]+\s*:`) in changed files. |
| U3 | Underspecification | MEDIUM | tasks.md:L121-125 (T008), L45-59; plan.md Project Structure (`<032 transition-flag file>`) | T008's path is an unresolved placeholder ("the one flag file named by 032's approved plan"). 032 is at the spec stage, and the scope-check admission of that path is a tooling change outside 031. | Resolve the path at step 0 and amend T008 with it before phase 1 starts. Keep the operator escalation if 032's plan differs. |
| L1 | Inconsistency | LOW | spec.md:L418-425 (FR-022) | FR-022 says E-01 is retired "to the extent Ocelle's segmented choice covers it" and, later in the same paragraph, "E-01 … retired in full". | Drop the earlier qualifier (amended by PLAN-A11Y-1-001 a). |
| L2 | Inconsistency | LOW | spec.md:L489-490 (Assumptions) | "no constitution V exception is expected for a missing primitive" is stale: two operator-approved exceptions (#201, #202) exist since plan round 1. | Re-word the assumption to name the two gaps. |
| L3 | Underspecification | LOW | tasks.md:L101 (T004); spec.md FR-002 | T004 says to switch the harness's token import "if it has one". FR-002 and the code (`test/support/missions-screen-harness.ts:4`) confirm it has one: 120 token imports in 120 files, 122 files in total. | State the harness import as certain. |
| L4 | Inconsistency | LOW | tasks.md:L111-120 (T006, T007) | T006 says "commit the regenerated manifest…", while T007 commits T002-T006 and T008 together as one load commit. | Re-word T006 as "stage". |
| L5 | Inconsistency | LOW | plan.md § Evidence phase 3 vs tasks.md:L430-438 (T047); contracts/registration.md § Guards vs tasks.md:L439-442 (T048) | The plan's phase-3 scaffold list omits `test/shell/ocelle-registered.ts`, which T047 scaffolds. registration.md scopes the shell static guard to `src/**/*.svelte`, while T048 also reads `*.ts`. | Align the plan's scaffold list and registration.md with T047 and T048. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T002, T003 | 17 + 10 imports (27 confirmed in `src`) |
| FR-002 | Yes | T004 | 120 token imports, 2 manifest imports (confirmed) |
| FR-003 | Yes | T005 | |
| FR-004 | Yes | T007, T039, T045 | gaps #202, #201 |
| FR-005 | Yes | T006, T009, T046, T056 | |
| FR-006 | Yes | T025, T030, T033, T036, T039 | |
| FR-007 | Yes | T025, T027, T030 | E-29 in G2 |
| FR-008 | Yes | T040, T042 | |
| FR-009 | Yes | T043, T045 | breadcrumbs kept (#201) |
| FR-010 | Yes | T049, T051 | |
| FR-011 | Yes | T003, T030, T042, T045 | |
| FR-012 | Yes | T025, T030, T033, T036, T039 | |
| FR-013 | Yes | T015, T018, T048, T051 | |
| FR-014 | Yes | T013, T023, T027, T031, T040, T049 | G4/G5 do not name the helper (E3) |
| FR-015 | Yes | T021, T027, T037, T043, T045 | |
| FR-016 | Yes | T006, T014, T020 | "changed" not tested (U1); baseline commit (I2) |
| FR-017 | Yes | T022, T026, T031, T034, T037, T040 | |
| FR-018 | Yes | T021, T023, T049 | |
| FR-019 | Yes | T034, T036, T043, T045 | |
| FR-020 | Yes | T010, T046, T051 | |
| FR-021 | Yes | T025, T030, T033, T036, T039, T042, T045, T055 | |
| FR-022 | Yes | T030, T042, T045, T052, T053 | ordering issue (I1) |
| FR-023 | Yes | T003, T053, T054 | |
| FR-024 | No | - | "Never" note only (E4) |
| FR-025 | Yes | T053 | keeps E-26, E-32, E-33, E-36, G-12; otherwise a prohibition |
| FR-026 | Yes | T024, T029, T032, T035, T038, T041, T044, T050, T052 | |
| SC-001 | Yes | T002, T003, T004, T005, T007 | |
| SC-002 | Yes | T009, T046, T056 | |
| SC-003 | Yes | T055 | |
| SC-004 | Yes | T014, T020 | see U1, I2 |
| SC-005 | Yes | T013, T018, T023, T049 | see E3 |
| SC-006 | Yes | T026, T034, T043 | |
| SC-007 | Yes | T007 | only the `@spec-kitty` half is checked (E4) |
| SC-008 | Yes | T019, T023, T027, T031, T040 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Mapping record entry.Decision` | data-model.md:L12 | T055 | covered; enum differs from spec US6 (I3) |
| `Event decision.Studio use` | data-model.md:L24 | - | uncovered (E2) |
| `Event decision.Decision` | data-model.md:L25 | T055 | covered; consistent |
| `Listed change.Fork` | data-model.md:L36 | T036, T045 | covered; consistent |
| `Rewrite row.New observable` | data-model.md:L46 | T055 | covered; consistent |
| `Token gap record.Id` | data-model.md:L56 | - | uncovered (E1) |
| `Token gap record.--sk-* name` | data-model.md:L57 | - | uncovered (E1) |
| `Listed test.Handed to` | data-model.md:L74 | T046 | covered; consistent (#9) |
| `Group red evidence.Group` | data-model.md:L91 | T024 (T029-T044 "as in T024") | covered; consistent (G1-G7) |
| `Group red evidence.Failing tests` | data-model.md:L93 | T024 | covered; consistent |

**Constitution Alignment Issues:**

- C1 (VIII, test-first): a new Storybook behaviour (theme global and decorator, canvas paint, dark default) is carried
  by the phase-1 runner-setup exemption, and no failing-first test is planned for it. Escalated to the operator; not
  resolved by this analysis.
- No other conflict found. The two kept Studio-markup roles (#201, #202) are covered by operator-approved exceptions
  with issue sunsets (V). The phase-1 exemption for the import removal itself is justified (the suites cannot load
  before it). The `visual` gate is dormant and the Inter assertion is handed to #17 (IV).

**Unmapped Tasks:** none. T017 (scaffold commit) and T008 (transition flag) serve FR-026 and FR-005 evidence.

**Metrics:**

- Total Requirements: 34 (26 FR, 8 SC)
- Total Tasks: 56 (T001-T056)
- Coverage: 97.1% (33 of 34 requirements with at least one task)
- Ambiguity Count: 2 (U2, U3)
- Duplication Count: 0
- Critical Issues Count: 1

## Next Actions

- Resolve C1 before `/speckit-implement`. The operator decides: either move the theme global and canvas paint into a
  phase with a red test, or record an explicit exception, and correct T001's exemption reason to match.
- Before phase 2, fix I1: keep the stylelint grants until T053, or allow the `.test.mjs` flip in the G7 red. Also fix
  U1 and I2: make the surface test fail on any change, against the base commit's manifest.
- Edit tasks.md to cite `Token gap record.Id`, `Token gap record.--sk-* name` and `Event decision.Studio use` (E1, E2).
  Add the runtime helper to T034 and T037 (E3). Add the FR-024 and `--sk-*` definition checks to T056 (E4). Give
  `sk-pill-tag` as a class prefix (U2). Resolve T008's path at step 0 (U3).
- LOW items (L1-L5) can be fixed with the next spec or plan touch: run `/speckit-specify` refinement for L1 and L2, and
  edit tasks.md and plan.md directly for L3-L5.
