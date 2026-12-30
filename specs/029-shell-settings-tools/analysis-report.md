---
analyzed_at: 2026-12-30T14:51:51Z
input_digest: sha256:7de47164d95e022422bfa8a0a8fb620b28d64eff18ae6713b06716802c6fcc46
critical: 0
high: 0
medium: 2
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/029-shell-settings-tools`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/settings-routes.md, contracts/external-tools-screen.md, contracts/shell-options.md, quickstart.md,
research.md (R6, R7, R9) and approvals.md. They were checked against constitution 1.1.0. Also read: the execution
architecture review `reviews/execution/architecture-1.json` (2c2d7a19) and its fixes (b2aba138). Mission 030's
data-model was read at `cca77198` (`origin/claude/030-tool-vocabulary`) for `ToolInventory.scan`,
`lastCompletedScanAt` and `inventoryTotals` `{ available, attention, untested }`. The vendored `@ocelle/elements`
package was read for its exports (every tag the plan names is exported) and for how `ocelle-button` resolves moved ID
references. mission-ui's `sk-mission-shell` sources were read to see where the icon column, the flyout and the
flyout trigger live. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks.
`node scripts/check-hygiene.mjs` reports 0 findings.

This is the third analysis. The second one (67ea49f0) had 0 critical, 0 high, 3 medium and 4 low findings. The tasks
edit b2aba138 addressed them together with ARCH-001 to ARCH-004. This pass confirms the fixes:

- **U1 (C1 approval evidence) is resolved in the artifacts.** tasks.md (L19-23) makes the tasks-gate row of
  `approvals.md`, which names the C1 exception and carries the operator's id, a precondition of T000. plan.md
  Complexity Tracking points to that row. T047 writes a "Pull request: exceptions" paragraph for the pull request
  description. The row itself is recorded at the tasks gate, so until then the exception has no operator-id evidence.
  T000 does not start before it.
- **G1 is resolved.** contracts/external-tools-screen.md § Copy "Presentation" and data-model.md § Copy now fix the
  scan-state labels (four distinct), the last completed scan, the totals over 030's `inventoryTotals`, the scope
  statement, the saved-location texts (string, `null`, `'unknown'`), and the loading and empty texts. T038 asserts
  them, including that loading matches no scan-state label (FR-015). T046's states file names `never`, `running` and
  `partial`. The empty-state text ("A scan has not run.") matches FR-035's `empty` (scan state `never`).
- **G2 is resolved.** T005 now covers US2 AS6: connection states `reconnecting` and `degraded: service-missing`
  through the package-internal `setConnectionState` hook, which tests import by relative path.
- **I1, I2 and G3 are resolved**: phase Touches are complete for test and evidence files, the `permission-denied`
  cause starts in lower case, and T037 and T046 carry a draft with a space and a non-ASCII character.
- **ARCH-001 and ARCH-002 are reflected consistently** in research R6, plan D6, data-model (`closeRoute`, sidebar item
  links), quickstart, T016, T021, T022, T023, T043 and T046.
- **I3 is still open.** It needs a spec.md edit, so it is carried forward as I3 below.

The fix for ARCH-004 (the settings flyout toggle as an `ocelle-button`) adds a new issue (I1). New IDs are assigned
for this pass.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | MEDIUM | research.md R6 (L174-182); tasks.md T021 (L350-359), T049 (L319-330); `vendor/ocelle/elements/dist/ocelle-button.d.ts:10`, `ocelle-button.js:405, 454-466`; `packages/mission-ui/src/elements/sk-mission-shell/shell-overlays.ts:469-477`, `sk-mission-shell.ts:628-629` | The toggle's `aria-controls` will probably never point to the flyout. R6 and T021 make the toggle an `ocelle-button` with `aria-controls` set to "the flyout's id". `ocelle-button` moves `aria-controls` onto its inner control. It resolves the ids in its own tree only when the attribute is set and when the element connects ("resolved when it is set and when the element is connected"). Ids that do not resolve then stay empty. The frame renders the flyout only while it is open (`renderFlyout` returns `nothing` when closed), and the icon column renders before the flyout in the same template. So the id fails to resolve at connect, because the flyout is closed. When the flyout opens, either the attribute does not change, or it is set in the same commit before the flyout part exists. The inner control's `ariaControlsElements` stays null. A native button's IDREF would resolve lazily, so this gap is new with ARCH-004's switch. T049 is "not run" (C1 exception), so nothing here would catch it, and #14 would inherit a test that may be written against the host attribute, which the host no longer keeps. | In R6 and T021, choose one of three options. (a) Keep the flyout container rendered (with an id, hidden while closed) so the reference resolves at connect. (b) Re-set `aria-controls` after the flyout has rendered, for example in `updated()`. (c) Drop `aria-controls` and rely on `aria-expanded`. Have T049 assert the inner control's `ariaControlsElements` (or its absence under option c), not the host attribute. |
| I2 | Inconsistency | MEDIUM | tasks.md T009 (L185-196), T021 (L350-359), phase 1 Touches (L80-97), phase 2 Touches (L264-279); plan.md phase table Touches (L209-210, `src/elements/sk-mission-shell/*`); `packages/mission-ui/src/elements/sk-mission-shell/shell-parts.ts:190-203` (sidebar `renderSectionNav`, `renderIconColumn` with `<nav aria-label="Section navigation">`), `shell-overlays.ts:365-371` (`currentIcon()`), `:469-477` (`renderFlyout`, sidebar labels) | The plan lets phases 1 and 2 touch `src/elements/sk-mission-shell/*`, but the tasks name only `sk-mission-shell.ts`. The work T009 and T021 describe lives in the sibling files. T009 needs "no section navigation landmark" and the "Settings sidebar" label (T048), which are rendered in `shell-parts.ts` and `shell-overlays.ts`. T021 adds the toggle to the icon column (`shell-parts.ts`) and makes "the frame's flyout trigger (`currentIcon()`)" return it, and `currentIcon()` is in `shell-overlays.ts`. scope-check allows `*` for the implement role, so no step fails. But an implementer who follows Modifies literally would bolt the logic into `sk-mission-shell.ts`, and a reviewer who compares the diff with Touches would see the real edits as strays. | Add `packages/mission-ui/src/elements/sk-mission-shell/shell-parts.ts` and `packages/mission-ui/src/elements/sk-mission-shell/shell-overlays.ts` to T009's and T021's Modifies and to the phase 1 and phase 2 Touches. Name the `currentIcon()` change in T021. |
| G1 | Coverage | LOW | tasks.md T046 (L574-594); research.md R6 "Ocelle tokens" (L213-217), R7 Decision (L236-242) | T046 leaves out two inputs that research gives its files. (1) R6 says the new mission-ui browser test files import `@ocelle/tokens`' `tokens.css`, and mission-ui has no browser test setup that loads them. T046 asserts light and dark but says nothing about tokens. (2) The render file must assert `customElements.get` "for every `ocelle-*` tag the element renders". It is written in the red commit, before the element exists, and T046 does not point to R7's list of twelve tags. | In T046, state that the five files import `@ocelle/tokens`' stylesheet (R6). Have the render file take its tag list from R7's Decision: `ocelle-disclosure`, `ocelle-status-indicator`, `ocelle-pill-tag`, `ocelle-facts`, `ocelle-fact`, `ocelle-segmented-choice`, `ocelle-form-input`, `ocelle-button`, `ocelle-notice`, `ocelle-metric`, `ocelle-empty-state` and `ocelle-link`. |
| I3 | Inconsistency | LOW | spec.md Assumptions (L679-680) vs FR-003, contracts/settings-routes.md (Diagnostics row) | Carried forward (first analysis I5, second analysis I3). The route-prefix Assumption mentions an optional tool segment only "under External tools". FR-003, the route contract and T002 also allow one under Diagnostics. | At the next spec amendment, add "and Diagnostics" to the Assumption. Nothing in the tasks depends on it. |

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
| FR-009 | Yes | T016, T021, T022, T048, T049 | Frame tests written, "not run" (Complexity Tracking); toggle `aria-controls` (I1) |
| FR-010 | Yes | T016, T022, T023 | |
| FR-011 | Yes | T004, T010, T013 | |
| FR-012 | Yes | T009, T021, T048, T049 | Frame tests written, "not run"; frame files (I2) |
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

User story acceptance scenarios: US2 AS6 (mission service offline) is now covered by T005. No other scenario lacks a
task.

**Constrained-Field Coverage:** data-model.md describes transient shell and element state. It has two explicit
constraints: the tool-segment syntax `^[a-z][a-z0-9-]{0,63}$` on `Destination.tool`, and the cap of 16 on
`ExternalToolsView.announcements`. The tasks cite both consistently. The new presentation copy adds wording, not field
constraints.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Destination.tool` | data-model.md L34-35 | T002, T009 | The syntax matches contracts/settings-routes.md. Membership goes through `isKnownTool` (T010, T012). |
| `ExternalToolsView.announcements` | data-model.md L145 | T027, T033 | At most 16, emptied on entry. T027 states both. |

**Constitution Alignment Issues:** none open.

- V: the switch of the frame's toggle to `ocelle-button` follows "rendered with that library's element". The mixed
  `sk-button` and `ocelle-button` frame is recorded for #14 (T025). The vendored package exports every Ocelle tag the
  plan names, and mission-ui already depends on `@ocelle/elements`.
- VIII and Governance: the C1 exception's approval evidence is the tasks-gate row, which T000 waits for (tasks.md
  L19-23). Recording it is the tasks gate's step, not an artifact defect.
- I, II, III, IV, VI, VII and X: as in the plan's Constitution Check. Hygiene is clean. I1 is an accessibility
  correctness risk inside IV's scope, not a conflict with a MUST, because the spec does not require `aria-controls`
  on the toggle.

**Unmapped Tasks:** none. The tasks without a requirement are T000, T001, T008, T014, T015, T019, T025, T026, T031,
T035, T036, T041 and T047. They are the merge, the entry check, the base, red and verify steps, and they carry the gates,
the SC-008 diff and the evidence.

**Metrics:**

- Total Requirements: 50 (41 FR, 9 SC)
- Total Tasks: 50 (T000 to T049)
- Coverage %: 100 (50 of 50 requirements have at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- There are no CRITICAL or HIGH findings, so the tasks may go to the tasks gate. The operator's recorded answer must
  name the C1 exception (option c, scope T009 and T021, sunset #14's re-run list): tasks.md makes it T000's
  precondition. Implementation still waits for T000 (030 on `main`).
- Fix I1 before phase 2, by editing research R6, T021 and T049: choose how the toggle's `aria-controls` resolves
  against a flyout that is rendered only while open, or drop it, and assert the inner control's reference rather
  than the host attribute.
- Fix I2 in tasks.md: add `shell-parts.ts` and `shell-overlays.ts` to T009, T021 and the phase 1 and phase 2 Touches.
- G1 (LOW) can go in the same tasks.md edit. I3 waits for the next spec amendment. Neither blocks the work.
- After any edit to these artifacts, run `/speckit-squad-analyze` again: this report's `input_digest` will be stale.
