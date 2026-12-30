---
analyzed_at: 2026-12-30T14:57:54Z
input_digest: sha256:83b8f7b0d8ce47e1b483ed796a8f4b9557677c539191ac66709a4e8ce8e6e23b
critical: 0
high: 0
medium: 0
low: 1
coverage: 100
---

## Specification Analysis Report

Feature: `specs/029-shell-settings-tools`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/settings-routes.md, contracts/external-tools-screen.md, contracts/shell-options.md, quickstart.md,
research.md and approvals.md, checked against constitution 1.1.0. `.specify/extensions.yml` registers no
`before_analyze` or `after_analyze` hooks. `node scripts/check-hygiene.mjs` reports 0 findings.

This is the fourth analysis. The third one (96c88030) had 0 critical, 0 high, 2 medium and 2 low findings. Commit
2322fd38 edited plan.md (D6), research.md (R6) and tasks.md (T009, T021, T046, T049, phase 1 and phase 2 Touches);
spec.md, data-model.md, the contracts and quickstart.md did not change. This pass checks the fixes against the
sources they rely on: `vendor/ocelle/elements/dist/ocelle-button.js` and `control.js` (the attribute move and
`resolveIds`), and mission-ui's `sk-mission-shell.ts`, `shell-parts.ts` and `shell-overlays.ts`.

- **I1 (toggle `aria-controls`) is resolved.** research R6 (L185-203), plan D6 (L159-161), T021 (L363-383) and T049
  (L329-344) agree: the flyout container gets the id `shell-flyout`, `aria-controls` is not bound in the template,
  and the shell's `updated()` sets it to `shell-flyout` while open and to the empty value while closed. The vendored
  code supports this. `ocelle-button` observes `aria-controls` (`observedAttributes`, L141-142). `MovedAttributes.handle`
  stores a set value and `#store` drops an empty one (`control.js` L84-90, `#store`). The change callback calls
  `#resolve()` (`ocelle-button.js` L400-404), and `resolveIds` looks the id up in `host.getRootNode()`
  (`control.js` L174-183), which is the shell's shadow root, where `renderFlyout` draws `[data-flyout]`
  (`shell-overlays.ts` L469-477). `updated()` runs after the commit that renders the flyout, so the id resolves.
  The inner control gets `null` for an empty resolution (`ocelle-button.js` L575-578), which is what T049 asserts
  while closed. The host drops the attribute after the move, so writing the same value on every render goes through
  `attributeChangedCallback` again rather than being a no-op. `sk-mission-shell.ts` has no `updated()` today (only
  `willUpdate`, L457), so T021 adds one, as it says.
- **I2 (frame files) is resolved.** `shell-parts.ts` and `shell-overlays.ts` are in T009's and T021's Modifies
  (L200-203, L379-383) and in the phase 1 and phase 2 Touches (L89-91, L272-274). T009 names `renderSidebar`,
  `renderIconColumn`, `renderFlyout` and `renderDrawer`. T021 names the toggle in `renderIconColumn`, the
  `currentIcon()` change (today `currentIcon()` returns only a current `sk-shell-nav-item`, `shell-overlays.ts`
  L365-371) and the flyout id. The toggle's activation works through the existing capture-phase click handler, which
  matches against `currentIcon()` (`shell-overlays.ts` L403-411), so there is no new event, as R6 says. T021 and T020
  stay `[P]`-safe: no file is shared.
- **G1 (T046 inputs) is resolved.** T046 (L610-616) imports `@ocelle/tokens/tokens.css` in each of the five files,
  as research R6 "Ocelle tokens" (L234-238) now says. The render file checks the twelve tags of R7's Decision, listed
  by name.
- **I3 is still open.** It needs a spec.md edit and is carried forward below with the same ID.

No new issue was found in the edited text.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I3 | Inconsistency | LOW | spec.md Assumptions (L679-680) vs FR-003, contracts/settings-routes.md (Diagnostics row), data-model.md L34 | Carried forward (first analysis I5, second and third analysis I3). The route-prefix Assumption mentions an optional tool segment only "under External tools". FR-003, the route contract, data-model `Destination.tool` ("allowed only for `tools` and `diagnostics`") and T002 also allow one under Diagnostics. | At the next spec amendment, add "and Diagnostics" to the Assumption. Nothing in the tasks depends on it. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T002, T009 | |
| FR-002 | Yes | T002, T003, T011 | |
| FR-003 | Yes | T002, T011, T012 | |
| FR-004 | Yes | T007, T011, T014 | |
| FR-005 | Yes | T003, T011, T017, T020, T023 | Focus restore through the mounted shell is "not run" |
| FR-006 | Yes | T003, T011 | |
| FR-007 | Yes | T003, T011 | |
| FR-008 | Yes | T004, T005, T011, T022 | |
| FR-009 | Yes | T016, T021, T022, T048, T049 | Frame tests written, "not run" (Complexity Tracking); toggle `aria-controls` now set in `updated()` and asserted on the inner control |
| FR-010 | Yes | T016, T022, T023 | |
| FR-011 | Yes | T004, T010, T013 | |
| FR-012 | Yes | T009, T021, T048, T049 | Frame tests written, "not run"; `shell-parts.ts` and `shell-overlays.ts` now in Modifies and Touches |
| FR-013 | Yes | T032, T043 | |
| FR-014 | Yes | T027, T038, T043, T046 | Totals and last-scan copy now fixed |
| FR-015 | Yes | T038, T043, T045, T046 | Scan-state, loading and empty labels now fixed and asserted |
| FR-016 | Yes | T027, T037, T038, T043 | |
| FR-017 | Yes | T037, T043 | |
| FR-018 | Yes | T028, T033, T037, T038, T043 | Scope statement now fixed and asserted |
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
| FR-031 | Yes | T003, T011, T016, T022, T023 | `routeHref` hrefs asserted (T016, T023) |
| FR-032 | Yes | T003, T017, T020 | |
| FR-033 | Yes | T003, T005, T011, T013 | |
| FR-034 | Yes | T022 | |
| FR-035 | Yes | T027, T033, T034, T038, T046 | Saved-location texts now fixed and asserted |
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
| SC-007 | Yes | T016, T023, T025 | Layout part "not run" |
| SC-008 | Yes | T014, T025, T035, T047 | |
| SC-009 | Yes | T028, T038, T046 | |

User story acceptance scenarios: every scenario has at least one task (US2 AS6 through T005).

**Constrained-Field Coverage:** data-model.md describes transient shell and element state. It has two explicit
constraints: the tool-segment syntax `^[a-z][a-z0-9-]{0,63}$` on `Destination.tool`, and the cap of 16 on
`ExternalToolsView.announcements`. The tasks cite both consistently. The new flyout id `shell-flyout` is a frame
detail, not a data-model field.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Destination.tool` | data-model.md L34-35 | T002, T009 | The syntax matches contracts/settings-routes.md. Membership goes through `isKnownTool` (T010, T012). |
| `ExternalToolsView.announcements` | data-model.md L150 | T027, T033 | At most 16, emptied on entry. T027 states both. |

**Constitution Alignment Issues:** none open.

- V: the frame's settings flyout toggle is an `ocelle-button`. The mixed `sk-button` and `ocelle-button` frame is
  recorded for #14 (T025). The vendored package exports every Ocelle tag the plan names.
- IV: with I1 resolved, the toggle's `aria-controls` names the flyout while it is open and nothing while it is
  closed, and T049 asserts this on the inner control.
- VIII and Governance: the C1 exception's approval evidence is the tasks-gate row, which T000 waits for (tasks.md
  L19-23). `approvals.md` has the spec and plan rows so far. Recording the tasks row is the tasks gate's step, not an
  artifact defect.
- I, II, III, VI, VII and X: as in the plan's Constitution Check. Hygiene is clean.

**Unmapped Tasks:** none. The tasks without a requirement are T000, T001, T008, T014, T015, T019, T025, T026, T031,
T035, T036, T041 and T047. They are the merge, the entry check, the base, red and verify steps, and they carry the
gates, the SC-008 diff and the evidence.

**Metrics:**

- Total Requirements: 50 (41 FR, 9 SC)
- Total Tasks: 50 (T000 to T049)
- Coverage %: 100 (50 of 50 requirements have at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- There are no CRITICAL, HIGH or MEDIUM findings, so the tasks may go to the tasks gate. The operator's recorded
  answer must name the C1 exception (option c, scope T009 and T021, sunset #14's re-run list), because tasks.md makes
  it T000's precondition. Implementation still waits for T000 (030 on `main`).
- I3 (LOW) waits for the next spec amendment (`/speckit-specify` refinement of the Assumptions). It does not block
  the work.
- After any edit to these artifacts, run `/speckit-squad-analyze` again, because this report's `input_digest` will
  then be stale.
