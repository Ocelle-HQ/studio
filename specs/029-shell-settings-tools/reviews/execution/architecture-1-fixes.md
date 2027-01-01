# Fixes for architecture execution review 1

Receipt: `reviews/execution/architecture-1.json` (head 67ea49f0). The medium and low findings of `analysis-report.md`
(same input digest) that this edit resolves are listed after the receipt's findings. `spec.md` is not changed
(orchestrator instruction), so analysis I3 stays open.

| ID | Resolution | Where |
|----|------------|-------|
| ARCH-001 | fixed | tasks.md T022 (`SettingsAction.svelte` imports `@ocelle/elements/ocelle-button.js`, `SettingsSidebar.svelte` imports `@ocelle/elements/ocelle-nav-item.js` for registration), T021 (the frame imports `@ocelle/elements/ocelle-button.js` for its toggle, see ARCH-004), T043 (the element imports the exact export of each `ocelle-*` element it renders, never the package root), T023 and T046 (the tests import no `@ocelle/elements` and assert `customElements.get(<tag>)` after importing only the component or element under test); research.md R6 (new "Registration" item, "Consequence"), R9; plan.md D6, Constitution Check V, phase 2 row; quickstart.md supplementary checks |
| ARCH-002 | fixed | research.md R6 (section items' and back item's `href` is `routeHref`, `#/settings/...`; activation navigates to the canonical destination; `routeChanged` keeps the canonical route); data-model.md `closeRoute` row and new "Sidebar item links" paragraph; tasks.md T016 (asserts the `#`-prefixed `href` of every section item and the back item), T022 (the sidebar uses the model's `href`), T023 (hrefs start with `#/`); plan.md D6, phase 2 row |
| ARCH-003 | fixed | tasks.md header ("Tasks gate and the C1 exception": the operator's tasks-gate answer recorded by `record-gate.sh` names the C1 exception, option c, scope T009 and T021, in its note; without it T000 does not start), T047 ("Pull request: exceptions" paragraph repeating the Complexity Tracking row, sent to the orchestrator for the pull request description); plan.md Complexity Tracking (Approval column) and Constitution Check VIII |
| ARCH-004 | fixed | The settings flyout toggle is an `ocelle-button` (constitution V; it moves `aria-expanded` and `aria-controls` onto its inner control): research.md R6 "Collapsed-tier flyout toggle"; plan.md D6, Constitution Check V, phase 2 row; tasks.md T021, T049 (asserts it is an `ocelle-button`), T025 (phase 2 evidence records the mixed `ocelle-button` / `sk-button` frame for #14's migration) |
| U1 | fixed | Same change as ARCH-003 |
| G1 | fixed | contracts/external-tools-screen.md § Copy "Presentation" (scan-state labels for `never`, `running`, `partial`, `complete`; last completed scan with and without `lastCompletedScanAt`; totals labels over `inventoryTotals`; scope statement; saved-location texts for a string, `null` and `'unknown'`; loading and empty-state texts); data-model.md § Copy "Presentation copy"; research.md R7; tasks.md T038 (asserts each, four distinct scan-state labels, loading text equal to no scan-state label), T042, T043, T046 (states file: `never`, `running`, `partial`, last completed scan, loading, saved `unknown`); plan.md phase 4 row |
| G2 | fixed | tasks.md T005 (fixture client driven by `setConnectionState` to `reconnecting` and `degraded: service-missing`: entering Settings gives layout `settings` with the offered application sections, no fallback; Node, so not on T025's "not run" list); plan.md phase 1 row |
| I1 | fixed | tasks.md phase 1 Touches (five new logic test files, `reviews/phase-1/evidence.md`), phase 2 Touches (three new logic test files), phase 4 Touches (four new logic test files, `settings-module-graph.test.ts`, `reviews/phase-4/evidence.md`) |
| I2 | fixed | contracts/external-tools-screen.md cause of `permission-denied` reworded to start in lower case ("running this tool is not permitted."); tasks.md T038 asserts every cause starts in lower case |
| I3 | disputed: needs a `spec.md` edit, which this pass may not make (orchestrator instruction); FR-003, contracts/settings-routes.md and T002 already allow and test the Diagnostics tool segment, only the Assumption's wording lags. Left open for the next spec amendment | — |
| G3 | fixed | tasks.md T037 (a draft with a space and a non-ASCII character, for example `/opt/Tool Kit/bïn/git`, unchanged in the test and apply payloads), T046 (editing file: shown unchanged) |

## Notes

- **Presentation wording is the planner's proposal.** The scan-state labels, the totals labels, the scope statement,
  the saved-location, loading and empty texts and the last-completed-scan text are new contract text; the
  last-completed-scan value is shown as the inventory gives it (no date formatting is specified). The operator can
  change any wording at the tasks gate; the keys and the tests stay.
- **No scanning story was added.** G1 asked only for copy and assertions; FR-027 does not require a `running` story,
  so the story matrix and the catalogue counts of research R14 are unchanged. The US3 Independent Test's mention of a
  scanning story is spec text and is not changed here.
- **ARCH-004 choice.** Constitution V decides it: a new frame control is the design library's element. If the
  operator prefers the frame's existing `sk-button` for consistency until #14, that would need a constitution V
  exception with scope and sunset in plan.md Complexity Tracking.
- **The tasks-gate note is an operator action.** The planner cannot record it; tasks.md and plan.md now state that
  the gate row must name the exception and that T000 waits for it.
- After this edit the analysis report's `input_digest` is stale; `/speckit-squad-analyze` should run again.
