# Squad round 1: fixes 3

The 14 findings of `analysis-report.md` (tasks commit a86aad14), with the operator's decision on C1. `spec.md` is
not changed (orchestrator instruction), so I5 is the one finding left open. Nothing that `fixes-1.md` and `fixes-2.md`
resolved is undone.

| ID | Resolution | Where |
|----|------------|-------|
| C1 | decided: (c) | tasks.md header, phase 1 and 2 Test-first and Touches, new T048 (layout `settings` frame tests in `packages/mission-ui/test/sk-mission-shell.test.ts`, phase 1 red commit) and T049 (flyout toggle and `focusContent()` in `sk-mission-shell-overlays.test.ts` and `sk-mission-shell.test.ts`, phase 2 red commit), T008, T009, T014, T019, T021, T025; plan.md Constitution Check (status line, IV, VIII), phase 1 and 2 rows, Complexity Tracking (operator exception: scope T009 and T021 frame changes, rationale, approval, sunset #14's re-run list); research.md R9; quickstart.md "not run" |
| I1 | fixed | contracts/external-tools-screen.md § Copy (status-key table keyed by availability, requirement and the `permission-denied` reason; announcement labels from `observation`); data-model.md `Announcement.observation` (was `status?: string`), § Copy status keys; research.md R7; tasks.md T027, T038, T042, T043 |
| G1 | fixed | contracts/external-tools-screen.md § Copy (impact sentences and leads from 030's `viewingImpact`, causes per status key, Spec Kit CLI files-only sentence); data-model.md § Copy; research.md R7; tasks.md T038, T042, T043, T046 |
| U1 | fixed | tasks.md T013 (`**/settings-controllable` in `SHELL_BOUNDARY_PATTERNS`, `src/testing.ts` the only importer, no R2 rule); research.md R10; plan.md phase 1 row |
| G2 | fixed | tasks.md T001 (record 030's FR-038 codes and fewer-than-four-row inventory), T005 (controllable host cases), T012 (every member held, released, rejected, reordered; each code; three-row inventory), phase 3 Touches (host complete from phase 1, not touched); research.md R10 |
| G3 | fixed | contracts/external-tools-screen.md § Events (`intentDetail(action, tool, mode, draft)` in `external-tools-row.ts`); data-model.md row-model rules; research.md R7; plan.md phase 4 row; tasks.md T037, T042, T043 |
| I2 | fixed | tasks.md T044 (`HostingTag` in `src/intents/table.ts`); plan.md phase 4 row |
| I3 | fixed | research.md R12 ("T001 (phase 1 entry check)") |
| I4 | fixed | tasks.md T020, T021 `[P]`; phase 2 evidence added by T019 (it records T023's and T049's red-commit state, like T041), phase 3 evidence added by T035; Parallel examples |
| U2 | fixed | tasks.md T032 (all nine types), T043 (exports them from `packages/mission-ui/src/index.ts`) |
| G4 | fixed | tasks.md T046 (dashboard tab-through in the a11y file), T047 ("not run": SC-004 in the dashboard stories); quickstart.md; plan.md phase 4 row |
| I5 | disputed: needs a `spec.md` edit, which this pass may not make; FR-003 and contracts/settings-routes.md already allow the Diagnostics tool segment and T002 tests it, so only the Assumption's wording lags. Left for the next spec amendment | — |
| U3 | fixed | tasks.md T013 (loading presentation while `snapshot.settings.pendingRoute` is set) |
| I6 | fixed | tasks.md T023 moved before T019 (prerequisite T015), T046 moved before T041 (prerequisite T036), both run focused on the red commit as additional red not recorded by `red.sh`; T022, T025, T047 prerequisites; quickstart.md; plan.md phase 2 and 4 rows |

## Notes

- **T048 and T049 have the next free numbers**, so no other ID changed. T048 stands in phase 1's tests, T049 in
  phase 2's. They cannot run or show red (they import the mission-ui root and so `@spec-kitty/elements`); each red
  commit's evidence and each phase's "not run" list say so.
- **Copy wording is the planner's proposal.** The seven status labels, the impact leads and causes, and the
  files-only sentence are new text in the contract. The operator can change any wording at the tasks gate; the keys
  and T038's distinctness assertions stay.
- **Announcement status.** The session now passes the test answer's `observation` instead of a status string, so the
  status-key rule lives once, in `external-tools-copy.ts`, and the session needs no runtime import of mission-ui logic.
- **T023 before T022.** On the red commit T023's files also fail because mission-shell does not yet depend on
  `@ocelle/*` (T022 adds it). That is recorded with the failing output; the red evidence remains the `test:logic` set.
