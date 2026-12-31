---
analyzed_at: 2026-12-31T00:30:10Z
input_digest: sha256:e9c8e5cfa89266d070d7c7b306be1865277cf2e87020857be1120963b3a56ab7
critical: 0
high: 1
medium: 1
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/029-shell-settings-tools`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/settings-routes.md, contracts/external-tools-screen.md, contracts/shell-options.md, quickstart.md and
research.md (the digest set), plus handoff-14.md, approvals.md and `reviews/execution/story-runner-1-fixes.md` for
context, checked against constitution 1.2.0. `.specify/extensions.yml` registers no `before_analyze` or
`after_analyze` hooks. `node scripts/check-hygiene.mjs` reports 0 findings.

This is the fifth analysis. The fourth one (ba4977cb) had 0 critical, 0 high, 0 medium and 1 low finding. Since then
the story-runner amendment 1 (a2622b75, operator option b) changed plan.md, research.md, quickstart.md and tasks.md
and added handoff-14.md. spec.md, data-model.md and the contracts did not change. This pass checks the amendment
against the story tooling it relies on: `tooling/speckit/bin/story-suites.mjs` (`runnerOf()`, `select()`,
`moduleRed()`), `.specify/extensions/story/story-config.yml` (`test_pathspec`), `red.sh`, `scaffold.sh`,
`tdd-check.sh` and `common.sh`, and against the frame sources `sk-mission-shell.ts`, `shell-parts.ts` and
`shell-overlays.ts`, `scripts/check-manifest.mjs` and mission-shell's `vitest.config.ts` and `tsconfig.json`.

What holds:

- **No `packages/mission-ui/test/` file is changed by any task.** `runnerOf()` (`story-suites.mjs` L100-107) returns
  `mission-shell` for every path under `packages/mission-shell/test/`, including `test/setup/browser.ts`, and `null`
  for mission-ui test files, as R9 says. T008, T019, T041, T046 and the Touches lists agree.
- **The moved T046 files resolve and type-check.** mission-shell's `unit` project includes `test/**/*.test.ts` minus
  `test/logic/**`; its `tsconfig.json` includes `test/**/*.ts` on `tsconfig.base.json`; mission-shell tests already
  import decorated mission-ui elements (`test/binding.test.ts` imports the mission-ui root), so no compiler setting is
  new. mission-ui already depends on `@ocelle/elements`, `@ocelle/tokens` and `lit`. `../../../mission-ui/src/...`
  from `packages/mission-shell/test/{logic,shell}/` resolves to `packages/mission-ui/src/`.
- **Scaffolds fit the tooling.** `scaffold.sh` needs `base.sha`, no red commit yet and no test file in the scaffold
  commit; T050 to T053 state all three. `moduleRed()` counts only relative specifiers (`isRelSpec`) and, for a
  `test/shell/` file, red on the scaffold through a test-located svelte-check diagnostic, which is the rule T051 and
  T053 follow. T053 adds a `studio-` element with no events, so `check-manifest.mjs`'s `sk-` event rule (L131-133)
  does not fire before T044; its byte-equality check will need the regenerated manifest, which T053 allows.
- **The red commits of phases 1 to 3 are tests-only.** Every file in T002-T007, T016-T018 with T023 (including
  `test/setup/browser.ts`) and T027-T030 matches `test_pathspec`. Phase 4 does not (I4 below).
- **handoff-14.md matches T009 and T021** for the toggle (`ocelle-button`, "Settings sections", `aria-expanded`,
  `aria-controls` on the inner control, `sk-toggle-flyout`, focus return) and `focusContent()`, and repeats the
  "not run" list of T014, T025 and T047.
- **The C1 exception is recorded consistently** in plan.md Complexity Tracking, Constitution Check IV and VIII, D13,
  Risks, research R9, quickstart and tasks.md (header, T008, T014, T019, T025, T047): scope T009 and T021, option c
  amended to option b, sunset #14 running `handoff-14.md`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I4 | Inconsistency | HIGH | tasks.md T040 (L665-672), T041 (L707-714); `.specify/extensions/story/story-config.yml` L21-22, L30; `red.sh` L39-45; `common.sh` L84-92 | T040 adds `scripts/check-manifest.test.mjs` to `test:scripts` in `package.json`, and T041 commits T037-T040 and T046 as phase 4's red commit. `package.json` is not in `test_pathspec` ("A red commit may change only these"), so `story_non_test_changes` lists it, `red.sh` reports `"tests_only":false` and records nothing, and T041's `"recorded":true` check cannot pass. `tdd-check` check 1 fails for the same reason. Phases 1 to 3 are not affected. | Move the `package.json` change out of the red commit: create `scripts/check-manifest.test.mjs` in T040 (the story tooling's `node` suite runs every `*.test.mjs`, so it is still red evidence), and add it to `test:scripts` in T044 (or in a later green commit). Update T040's Modifies, T044's Modifies and the phase 4 Touches. |
| U1 | Underspecification | MEDIUM | tasks.md T009 (L216-228); handoff-14.md § A items 1-2; research R6 (L172-176); `shell-overlays.ts` L321-345, L469-477; `shell-parts.ts` L150-195; `sk-mission-shell.ts` L602 | T009 lists the removals in layout `settings` only for `renderSidebar` and `renderIconColumn` (no nav items, no section navigation landmark, no project or mission head). For `renderFlyout` and `renderDrawer` it says only "the same label" and the `sidebar-section` slot. Today the flyout also draws `renderHead`, and the drawer draws `renderHead`, `renderSectionNav` (`<nav aria-label="Section navigation">`), `renderFooter` and, in mission layout, the rail strip. Handoff § A items 1-2 and R6 require none of these at any tier. `render()` maps every layout other than `mission` to `project` (L602), which T009's "accept layout `settings`" covers. T009 points to § A, but no test in this mission checks the frame (option b), so the task text and the phase 1 review are the only checks. | Add to T009: in layout `settings` the flyout and the drawer also draw no head, no section navigation, no footer item and no rail strip (for example by making `renderHead`, `renderSectionNav` and `renderFooter` return nothing for `settings`). The phase 1 review then checks the diff against all four § A items. |
| U2 | Underspecification | LOW | tasks.md T046 (L687-694); `story-suites.mjs` `judgeModuleFiles` L286-293 | On the phase base the element module is missing. If a T046 file types the element through `document.createElement('studio-external-tools-screen')` (an `HTMLElement` while the tag map has no entry), setting `view` or another property gives a second diagnostic (TS2339) beside TS2307. Then the file's signals are not "module-not-found alone" and FR-018 rejects the base run. If the file types it with the imported class (`as StudioExternalToolsScreen`), the missing import makes it `any` on base (TS2307 only) and leaves a test-located TS2339 on the scaffold, as T053 intends. | State in T046 that each file types the created element with the class it imports from the element module, not through `HTMLElementTagNameMap`. |
| I3 | Inconsistency | LOW | spec.md Assumptions (L679-680) vs FR-003, contracts/settings-routes.md (Diagnostics row), data-model.md L34 | Carried forward (first analysis I5, analyses two to four I3). The route-prefix Assumption mentions an optional tool segment only "under External tools". FR-003, the route contract, data-model `Destination.tool` ("allowed only for `tools` and `diagnostics`") and T002 also allow one under Diagnostics. | At the next spec amendment, add "and Diagnostics" to the Assumption. Nothing in the tasks depends on it. |
| I5 | Inconsistency | LOW | research.md R9 Alternatives (L446-450) vs tasks.md header (L18-19, L40), plan.md Complexity Tracking, story-runner-1-fixes.md | "Option b" now names two different things. In R9 Alternatives, "fork option b, not chosen" is the tooling change (a mission-ui suite or a new exemption kind). Everywhere else, "operator option b" is the chosen hand-off of the frame tests to #14. The same paragraph cites both. | In R9 Alternatives, write "squad fork F5/F6 option b" or describe it without the letter, so "option b" means only the C1 amendment. |
| I6 | Inconsistency | LOW | research.md R7 "Pure modules" (L272-273) vs R1 (L26-31), R9 "Scaffolds and import specifiers", tasks.md header (L30-33), T037, T038 | R7 still says a CI-gated Node test "can import by deep path" the pure modules in `packages/mission-ui/src/logic/`. After the amendment, R1, R9 and the tasks require a relative specifier (`../../../mission-ui/src/logic/...`) for every module this mission adds, because FR-018 does not count the bare deep form. | Change R7's wording to "by a relative file path (R1)". |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T002, T009 | |
| FR-002 | Yes | T002, T003, T011 | |
| FR-003 | Yes | T002, T011, T012 | |
| FR-004 | Yes | T007, T011, T014 | |
| FR-005 | Yes | T003, T011, T017, T020, T023 | Focus restore through the mounted shell "not run" (handoff item 15) |
| FR-006 | Yes | T003, T011 | |
| FR-007 | Yes | T003, T011 | |
| FR-008 | Yes | T004, T005, T011, T022 | |
| FR-009 | Yes | T016, T021, T022, T023 | Toggle and layout frame tests are handed to #14 (handoff §§ A, B); see U1 |
| FR-010 | Yes | T016, T022, T023 | |
| FR-011 | Yes | T004, T010, T013 | |
| FR-012 | Yes | T009, T021, T043 | Frame changes with no test in this mission (Complexity Tracking, option b) |
| FR-013 | Yes | T032, T043 | |
| FR-014 | Yes | T027, T038, T043, T046 | |
| FR-015 | Yes | T038, T043, T045, T046 | |
| FR-016 | Yes | T027, T037, T038, T043 | |
| FR-017 | Yes | T037, T043 | |
| FR-018 | Yes | T028, T033, T037, T038, T043 | |
| FR-019 | Yes | T037, T040, T043, T046 | |
| FR-020 | Yes | T028, T033 | |
| FR-021 | Yes | T028, T033 | |
| FR-022 | Yes | T027, T043, T046 | |
| FR-023 | Yes | T029, T037 | |
| FR-024 | Yes | T028, T033 | |
| FR-025 | Yes | T043, T014 (`lint:no-io`) | |
| FR-026 | Yes | T001, T005, T012 | |
| FR-027 | Yes | T024, T045 | Story review "not run" |
| FR-028 | Yes | T002, T003, T037, T023, T046 | |
| FR-029 | Yes | T014, T025, T035, T047 | |
| FR-030 | Yes | T001, T014, T025, T035, T047 | |
| FR-031 | Yes | T003, T011, T016, T022, T023 | |
| FR-032 | Yes | T003, T017, T020 | |
| FR-033 | Yes | T003, T005, T011, T013 | |
| FR-034 | Yes | T022 | |
| FR-035 | Yes | T027, T033, T034, T038, T046 | |
| FR-036 | Yes | T027, T033 | |
| FR-037 | Yes | T037, T042 | |
| FR-038 | Yes | T028, T038, T046 | |
| FR-039 | Yes | T039, T044 | |
| FR-040 | Yes | T028, T033 | |
| FR-041 | Yes | T027, T037 | |
| SC-001 | Yes | T002, T003 | |
| SC-002 | Yes | T003, T017, T023 | Focus part through the mounted shell "not run" |
| SC-003 | Yes | T007, T014 | |
| SC-004 | Yes | T028, T046, T047 | Story measurement "not run" |
| SC-005 | Yes | T028, T029, T037 | |
| SC-006 | Yes | T027, T046 | |
| SC-007 | Yes | T016, T023, T025 | Layout part "not run" (handoff item 12) |
| SC-008 | Yes | T014, T025, T035, T047 | |
| SC-009 | Yes | T028, T038, T046 | |

User story acceptance scenarios: every scenario has at least one task (US2 AS6 through T005).

**Constrained-Field Coverage:** data-model.md (unchanged) has two explicit constraints: the tool-segment syntax
`^[a-z][a-z0-9-]{0,63}$` on `Destination.tool`, and the cap of 16 on `ExternalToolsView.announcements`. The tasks
cite both consistently.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Destination.tool` | data-model.md L34-35 | T002, T009 | The syntax matches contracts/settings-routes.md. Membership goes through `isKnownTool` (T010, T012). |
| `ExternalToolsView.announcements` | data-model.md L150 | T027, T033 | At most 16, emptied on entry. T027 states both. |

**Constitution Alignment Issues:** no conflict found.

- VIII and Governance (the C1 exception): `approvals.md` holds the tasks-gate row of 2026-12-30 with option c (HEAD
  91b97505, before this amendment). The option b row, which plan.md Complexity Tracking and the tasks header name as
  the amendment's approval evidence, is not recorded yet. tasks.md makes it a prerequisite of T008 (L41, L210), and
  T009 and T021 come after T008, so no frame change can land without it. That gating is correct, so this is not a
  finding. Until the row exists, the plan's "operator-approved, amended to option b" rests on the orchestrator's
  relay alone.
- IV: the frame toggle's event (`sk-toggle-flyout`) and the frame's keyboard and focus behaviour have no interaction
  test in this mission. This is inside the exception's scope and is handoff items 6 to 11. U1 matters here because the
  task text is the only check before #14.
- V: the toggle is an `ocelle-button`. The mixed `sk-button` frame is recorded for #14 (T025, handoff notes).
- I, II, III, VI, VII and X: as in the plan's Constitution Check. Hygiene is clean.

**Unmapped Tasks:** none. The tasks without a requirement are T000, T001, T008, T014, T015, T019, T025, T026, T031,
T035, T036, T041, T047 and T050 to T053. They are the merge, the entry check, the base, scaffold, red and verify steps,
and they carry the gates, the SC-008 diff and the evidence. T048 and T049 are removed, and their IDs are not reused.

**Metrics:**

- Total Requirements: 50 (41 FR, 9 SC)
- Total Tasks: 52 active (T000 to T047 and T050 to T053; T048 and T049 removed)
- Coverage %: 100 (50 of 50 requirements have at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- Resolve I4 (HIGH) before phase 4's red commit: edit tasks.md manually (T040, T044, phase 4 Touches) so the
  `test:scripts` change in `package.json` is not in T041's commit. Phases 1 to 3 are not blocked by it.
- Resolve U1 (MEDIUM) before T009: edit tasks.md manually so T009 names the flyout and drawer removals (head,
  section navigation, footer item, rail strip) in layout `settings`.
- U2, I5 and I6 (LOW) can go in the same tasks.md and research.md edit. I3 (LOW) waits for the next spec amendment
  (`/speckit-specify` refinement of the Assumptions).
- The orchestrator still has two actions from the amendment: record the option b tasks-gate row with
  `record-gate.sh` (T008 waits for it) and post `handoff-14.md` on #14.
- State note: the merge of `main` with 030 (7576bd92, containing 650f6fc8) and phase 1's `base.sha` (16b7e0dc) already
  exist, while T000 and T001 are still unchecked. T001's `base.sh 1` step is already done and should not be rerun.
- After any edit to these artifacts, run `/speckit-squad-analyze` again, because this report's `input_digest` will
  then be stale.
