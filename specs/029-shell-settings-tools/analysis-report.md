---
analyzed_at: 2026-12-31T00:56:06Z
input_digest: sha256:9ac1ec90176f973e97b26a2c77ac9ff7e9b51041c99aa0b2e56c91e6bce7aab0
critical: 0
high: 0
medium: 0
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/029-shell-settings-tools`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/settings-routes.md, contracts/external-tools-screen.md, contracts/shell-options.md, quickstart.md and
research.md (the digest set). For context: approvals.md, `reviews/execution/architecture-3.json` and
`reviews/execution/architecture-3-fixes.md`. Checked against constitution 1.2.0.
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks. `node scripts/check-hygiene.mjs`
reports 0 findings.

This is the ninth analysis. The eighth (9b6b2245) had 0 critical, 0 high and 3 low findings (I3, I9, I10). After it,
architecture execution receipt 3 (41ab2801) raised the blocking ARCH-001: `src/controller/settings-port.ts` would
have taken 030's intent-name type through the deep contract path, so the text `contract/settings` would appear in
`src/controller/**`, which 030's landed `settings-surface.test.ts` ("SC-003 (mount half)") rejects. The receipt also
found that the planned conditional amendment of that guard did not match how the guard works. Commit d26cc513 fixes
ARCH-001, I9 and I10 in data-model.md, plan.md, quickstart.md, research.md and tasks.md. spec.md and the contracts
did not change. No task ID, order or prerequisite changed. T007 no longer modifies `settings-surface.test.ts`, and
the phase 1 Touches column no longer lists it. The coverage and constrained-field mappings therefore carry over.
Every detection pass was re-run, with attention to the edited passages and to the places that repeat them.

What the fix resolves:

- **ARCH-001 is consistent across the artifacts.** data-model.md "Where types live" and the `SettingsPort.intent`
  row, research R1 "Import paths", R2 "030 guard" and R13, plan Primary Dependencies, D1, D2 and the phase 1 row,
  quickstart "Expected", and the tasks header "030 surface" and "030 guard", T001, T007, T010, T033 and T052 now all
  say the same things:
  - Runtime vocabulary imports in Node code (`src/settings/**`, `src/testing.ts`,
    `src/client/settings-controllable.ts`, `test/logic/**`) use the deep path.
  - `src/controller/**` and `src/ui/**` take vocabulary types only with `import type` from the mission-ui root.
  - No file there, comments included, contains a scanned text.
  - The guard is not amended, and T001 records its form; a different form stops the phase.

  The view types keep the deep path `@moes-media/mission-ui/src/logic/external-tools-types`, which contains no
  scanned text. That agrees with the phase 3 row ("never the root" refers to the view types). `MissionShell.svelte`
  imports only `../settings/session`, which is not a scanned text. No new file under `src/ui/**` or
  `src/controller/**` has a scanned text in its name.
- **I9 resolved.** quickstart.md now names both CI-gated Node suites. D13 now says "CI-gated Node tests".
- **I10 resolved.** The Project Structure tree now lists `scripts/manifest-rules.mjs` (NEW, R12).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I3 | Inconsistency | LOW | spec.md Assumptions (L679-680) vs FR-003, contracts/settings-routes.md (Diagnostics row), data-model.md L41 | Carried forward (first analysis I5, analyses two to eight I3). The route-prefix Assumption mentions an optional tool segment only "under External tools". FR-003, the route contract, data-model `Destination.tool` ("allowed only for `tools` and `diagnostics`") and T002 also allow one under Diagnostics. | At the next spec amendment, add "and Diagnostics" to the Assumption. Nothing in the tasks depends on it. |
| I11 | Inconsistency | LOW | spec.md FR-004 kind (3) (L381-383), SC-003 (L648-651) vs research.md R2 "030 guard" (L85-93), R13 (L556-560, L571), plan.md D1 (L150-153) | New since the ARCH-001 fix. Kind (3) in the spec assumes a pre-existing guard that "forbids view sources from referencing a settings entry point" and could allow "one named import edge" from the view root to the session. The plan and research now record that 030's landed guard matches by text, not by module edge, and that this mission uses only kinds (1) and (2). Kind (3) is therefore permission the plan never uses, and it describes a guard form that does not exist. Using a subset of the allowed kinds meets FR-004 and SC-003 ("each of which is one of FR-004's three kinds"), so nothing has to change before execution. spec.md was left unchanged on purpose (architecture-3-fixes.md). | At the next spec amendment, either drop kind (3) from FR-004 and SC-003 or reword it to match the text-matching guard ("030's text guard over `Shell.svelte`, `src/ui/**` and `src/controller/**` stays unamended"). No task changes. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 | Yes | T002, T009 | |
| FR-002 | Yes | T002, T003, T011 | |
| FR-003 | Yes | T002, T011, T012 | |
| FR-004 | Yes | T007, T011, T014 | Amendments of kinds 1 and 2 only. 030's guard is not amended (T001 records its form). |
| FR-005 | Yes | T003, T011, T017, T020, T023 | Focus restore through the mounted shell "not run" (handoff item 15) |
| FR-006 | Yes | T003, T011 | |
| FR-007 | Yes | T003, T011 | |
| FR-008 | Yes | T004, T005, T011, T022 | |
| FR-009 | Yes | T016, T021, T022, T023 | Toggle and layout frame tests handed to #14 (handoff §§ A, B) |
| FR-010 | Yes | T016, T022, T023 | |
| FR-011 | Yes | T004, T010, T013 | |
| FR-012 | Yes | T009, T021, T043 | Frame changes with no test in this mission (Complexity Tracking, option b) |
| FR-013 | Yes | T032, T043 | |
| FR-014 | Yes | T027, T038, T043, T046 | |
| FR-015 | Yes | T038, T043, T045, T046 | |
| FR-016 | Yes | T027, T037, T038, T043 | |
| FR-017 | Yes | T037, T043 | |
| FR-018 | Yes | T028, T033, T037, T038, T043 | |
| FR-019 | Yes | T037, T040, T043, T046 | Manifest plants through `scripts/manifest-rules.mjs` (T053, T040, T044) |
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
| SC-003 | Yes | T007, T014 | `settings-surface.test.ts` passes unamended (T010, T033, T052) |
| SC-004 | Yes | T028, T046, T047 | Story measurement "not run" |
| SC-005 | Yes | T028, T029, T037 | |
| SC-006 | Yes | T027, T046 | |
| SC-007 | Yes | T016, T023, T025 | Layout part "not run" (handoff item 12) |
| SC-008 | Yes | T014, T025, T035, T047 | |
| SC-009 | Yes | T028, T038, T046 | |

User story acceptance scenarios: every scenario has at least one task (US2 AS6 through T005).

**Constrained-Field Coverage:** data-model.md has two explicit constraints: the tool-segment syntax
`^[a-z][a-z0-9-]{0,63}$` on `Destination.tool`, and the cap of 16 on `ExternalToolsView.announcements`. The
d26cc513 edit to data-model.md changed only "Where types live" and the `SettingsPort.intent` row. The tasks cite both
constraints consistently.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Destination.tool` | data-model.md L41 | T002, T009 | The syntax matches contracts/settings-routes.md. Membership goes through `isKnownTool` (T010, T012). |
| `ExternalToolsView.announcements` | data-model.md L157 | T027, T033 | At most 16, emptied on entry. T027 states both. |

**Constitution Alignment Issues:** no conflict found.

- III (contracts) and FR-030: 030's guard and surface are consumed unchanged. No task edits a 030 test or contract
  file. A guard that differs from the recorded form stops the phase for the planner (T001), so nothing silently
  weakens it.
- VIII and Governance (the C1 exception): `approvals.md` still holds only the tasks-gate row of 2026-12-30 with
  option c (HEAD 91b97505). The option b row is not recorded yet. tasks.md makes it a prerequisite of T008, and T009
  and T021 come after T008, so no frame change can land without it. That gating is correct, so this is not a finding.
- VIII (test-first): the scaffold rule allows only behaviour-preserving extraction, and behaviour changes land in
  green after a red test. Phase 4's `studio-` acceptance lands in T044, after T040 and T041.
- VI: `studio-` acceptance beside `sk-` (T044) follows the naming principle.
- IV: the frame toggle's event and the frame's keyboard and focus behaviour have no interaction test in this mission.
  This is inside the exception's scope (handoff items 6 to 11).
- V: the toggle is an `ocelle-button`. The mixed `sk-button` frame is recorded for #14 (T025).
- I, II, VII and X: as in the plan's Constitution Check. Hygiene is clean.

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

- There are no CRITICAL, HIGH or MEDIUM findings, so implementation may proceed. ARCH-001, I9 and I10 are resolved
  consistently.
- I3 and I11 (LOW) are spec wording only. Both wait for the next spec amendment (`/speckit-specify` refinement of the
  Assumptions and of FR-004 kind (3) / SC-003). Neither blocks a phase.
- The orchestrator still has two actions from the amendment: record the option b tasks-gate row with
  `record-gate.sh` (T008 waits for it) and post `handoff-14.md` on #14. The architecture receipt 3 finding may also
  need a recheck round, as the review procedure requires.
- State note: the merge of `main` with 030 and phase 1's `base.sha` already exist, while T000 and T001 are still
  unchecked. T001's `base.sh 1` step is already done and should not be rerun.
- After any edit to these artifacts, run `/speckit-squad-analyze` again, because this report's `input_digest` will
  then be stale.
