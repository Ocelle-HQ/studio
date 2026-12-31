---
analyzed_at: 2026-12-31T00:36:44Z
input_digest: sha256:0cb354a262dea16d300f2ac34bbf4a7fb50936e4526b25a10f451b113b24941f
critical: 0
high: 1
medium: 0
low: 1
coverage: 100
---

## Specification Analysis Report

Feature: `specs/029-shell-settings-tools`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/settings-routes.md, contracts/external-tools-screen.md, contracts/shell-options.md, quickstart.md and
research.md (the digest set), plus handoff-14.md and approvals.md for context, checked against constitution 1.2.0.
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks. `node scripts/check-hygiene.mjs`
reports 0 findings.

This is the sixth analysis. The fifth (29754e90) had 0 critical, 1 high (I4), 1 medium (U1) and 4 low (U2, I3, I5,
I6) findings. Commit 99888ccb changed plan.md, research.md and tasks.md to resolve I4, U1, U2, I5 and I6. spec.md,
data-model.md, the contracts and quickstart.md did not change. This pass checks those fixes against the story tooling
(`tooling/speckit/bin/story-suites.mjs`, `story-test.sh`, `.specify/extensions/story/story-config.yml`, `red.sh`) and
the frame sources (`shell-parts.ts`, `shell-overlays.ts`), and re-runs every detection pass.

What the fixes resolve:

- **I4 resolved.** T040 no longer modifies `package.json`; T044 adds `scripts/check-manifest.test.mjs` to
  `test:scripts` and lists `package.json` in Modifies; the phase 4 Touches and plan.md's phase 4 row agree. The file
  is in `test_pathspec` (`**/*.test.mjs`), `owners()` and `runnerOf()` give it to the `node` suite, and the `node`
  suite runs every tracked `*.test.mjs` outside `scripts/contract/` (`story-test.sh` L10), so T041's commit is
  tests-only. Phase 2 already puts its `package.json` change in green (T024), so no other red commit is affected.
- **U1 resolved.** T009 now names, for the flyout and drawer in layout `settings`, no head, no section navigation, no
  footer item and no rail strip, with the drawer keeping its close button. `renderHead`, `renderFooter` and
  `renderSectionNav` are exported from `shell-parts.ts` (L150, L158, L180) and imported by `shell-overlays.ts` (L12),
  so making them return `nothing` in layout `settings` covers the sidebar, flyout and drawer, as T009 says. The phase
  review checks the diff against all four items of handoff-14.md § A, and research R6 says the same for every tier.
- **U2 resolved.** T046 types the created element with the imported class `StudioExternalToolsScreen`, and T053
  scaffolds that class, exported. On the phase base the unresolved import makes the type `any` (only the missing
  module is reported). On the scaffold the undeclared properties give a test-located TS2339.
- **I5 and I6 resolved.** R9 Alternatives names squad forks F5 and F6 without the letters. R7, R9 and plan.md's phase 4
  row say the pure modules are imported by a relative file path (R1). The deep path that is left in research R1 and R7,
  data-model.md, plan.md's phase 3 row, T030 and T032 is the type-only import from shell production sources, which
  the tasks header allows. Tests use the relative form (T052, T037, T038, T046).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U3 | Underspecification | HIGH | tasks.md T040 (L670-680), T041 (L720-727), T053 (L609-625), T044 (L761-770); research.md R12 (L509-513); `scripts/check-manifest.mjs` (no exports; module-level `root` from `import.meta.url` at L23, `failures` at L26, the whole gate at top level, `process.exit(1)` at L152); `story-test.sh` L18-19, L282-284 | Since the I4 fix, T041 relies on `scripts/check-manifest.test.mjs` to give the `node` suite a red result (exit 1, `studio-x` plant failing). Neither T040 nor T053 says how the test reaches the gate's rules, and `check-manifest.mjs` has no seam for it. It exports nothing. Importing it runs the whole gate at import time: it regenerates the manifest, scans every source file and exits the process. Its rules use a fixed repository root and module-level state, so a plant can only be made by writing into the real `packages/` tree. A test that imports a named export the script lacks fails to link with a `SyntaxError`, which `story-test.sh` classifies as 2 (`syntax`). Then `red.sh` gets an unusable run (`"red":false`), and T041 cannot pass. `tdd-check`'s final-tests-on-base run has the same problem: FR-018 (`moduleRed`) accepts only a missing relative module ("module-not-found alone"), not a missing export of a file that exists at base. Adding the seam to `check-manifest.mjs` in T044 is too late (green), and adding it in T053 still leaves the base run at `syntax`. | Put the seam in a new module. In T053, create a module such as `scripts/manifest-rules.mjs`. It exports the event-prefix and literal-dispatch rules as pure functions with today's behaviour (`sk-` only) and has no top-level side effects. `check-manifest.mjs` uses it, so the scaffold passes `manifest:check`. In T040, import it by a relative specifier and plant `studio-x` (passes after T044), `other-x` (fails) and a non-literal dispatch name (fails) as source text or manifest objects. On the scaffold, `studio-x` fails on an assertion (exit 1). On base the missing relative module is module-not-found alone, which FR-018 accepts. In T044, change the module to accept `studio-`. Update T053 Adds, T040, T044 Modifies, the phase 4 Touches, plan.md's phase 4 row and research R12. |
| I3 | Inconsistency | LOW | spec.md Assumptions (L679-680) vs FR-003, contracts/settings-routes.md (Diagnostics row), data-model.md L34 | Carried forward (first analysis I5, analyses two to five I3). The route-prefix Assumption mentions an optional tool segment only "under External tools". FR-003, the route contract, data-model `Destination.tool` ("allowed only for `tools` and `diagnostics`") and T002 also allow one under Diagnostics. | At the next spec amendment, add "and Diagnostics" to the Assumption. Nothing in the tasks depends on it. |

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
| FR-009 | Yes | T016, T021, T022, T023 | Toggle and layout frame tests are handed to #14 (handoff §§ A, B) |
| FR-010 | Yes | T016, T022, T023 | |
| FR-011 | Yes | T004, T010, T013 | |
| FR-012 | Yes | T009, T021, T043 | Frame changes with no test in this mission (Complexity Tracking, option b) |
| FR-013 | Yes | T032, T043 | |
| FR-014 | Yes | T027, T038, T043, T046 | |
| FR-015 | Yes | T038, T043, T045, T046 | |
| FR-016 | Yes | T027, T037, T038, T043 | |
| FR-017 | Yes | T037, T043 | |
| FR-018 | Yes | T028, T033, T037, T038, T043 | |
| FR-019 | Yes | T037, T040, T043, T046 | The manifest plants of T040 depend on U3 |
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

- VIII and Governance (the C1 exception): `approvals.md` still holds only the tasks-gate row of 2026-12-30 with
  option c (HEAD 91b97505). The option b row, which plan.md Complexity Tracking and the tasks header name as the
  amendment's approval evidence, is not recorded yet. tasks.md makes it a prerequisite of T008, and T009 and T021 come
  after T008, so no frame change can land without it. That gating is correct, so this is not a finding.
- VIII (test-first): U3 is about whether phase 4's red and base runs give usable evidence, not about the principle.
  The tasks keep test-first. Only the way the manifest test reaches the gate is missing.
- IV: the frame toggle's event and the frame's keyboard and focus behaviour have no interaction test in this mission.
  This is inside the exception's scope (handoff items 6 to 11). T009 now lists every § A removal, so the phase 1
  review has the full list to check.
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

- Resolve U3 (HIGH) before phase 4's scaffold (T053). Edit tasks.md by hand: T053 creates a side-effect-free rules
  module that `check-manifest.mjs` uses; T040 imports it relatively; T044 changes it; update the Touches. Make the
  matching edits to plan.md's phase 4 row and research R12. Phases 1 to 3 are not blocked.
- I3 (LOW) waits for the next spec amendment (`/speckit-specify` refinement of the Assumptions).
- The orchestrator still has two actions from the amendment: record the option b tasks-gate row with
  `record-gate.sh` (T008 waits for it) and post `handoff-14.md` on #14.
- State note: the merge of `main` with 030 and phase 1's `base.sha` (16b7e0dc) already exist, while T000 and T001 are
  still unchecked. T001's `base.sh 1` step is already done and should not be rerun.
- After any edit to these artifacts, run `/speckit-squad-analyze` again, because this report's `input_digest` will
  then be stale.
