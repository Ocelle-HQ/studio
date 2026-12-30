---
analyzed_at: 2026-12-30T14:36:32Z
input_digest: sha256:2ca7aa5dbaa4b07cd99be1dd6c4cadfa7d6aa17c4b70bb36270028d8c5c95cb7
critical: 0
high: 0
medium: 3
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/029-shell-settings-tools`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/settings-routes.md, contracts/external-tools-screen.md, contracts/shell-options.md, quickstart.md,
research.md (R7 to R10, R12 to R14) and approvals.md. They were checked against constitution 1.1.0. Mission 030's spec
was read at `ec3df333` with `git show` (FR-013 to FR-019: tool requirements, availability and reason values, scan
states, totals and the derived viewing impact). The vendored `ocelle-button` typings were read to check what `busy`
exposes. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks.

This is the second analysis. The first one (commit 9483ffff, tasks commit a86aad14) had 1 critical, 1 high, 4 medium
and 8 low findings. `fixes-3.md` (ef8f71c8) and `verify-3.md` (03699503) addressed them. This pass confirms the fixes:

- **C1 is resolved by the operator's option c.** T048 and T049 write the frame tests in the phase 1 and phase 2 red
  commits. The plan's Complexity Tracking records the exception with its scope, rationale and sunset. One record
  is still missing: see U1.
- **I1 and G1 are resolved.** The status-key table (seven distinct labels, keyed by availability, requirement and the
  `permission-denied` reason) covers every 030 availability and reason. The impact causes cover every status key
  that 030 FR-019 can derive as `reduced` or `blocked`. The files-only sentence is in place. T038 asserts all of them.
- **U1, G2, G3, I2, I3, I4, I6, U2, U3 and G4 are resolved** in tasks.md, plan.md, research.md, data-model.md and the
  screen contract.
- **I5 is still open.** It needs a spec.md edit, so it is carried forward below as I3.

New IDs are assigned for this pass.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| G1 | Coverage | MEDIUM | spec.md FR-015 (L459-464), US3 AS3 (L185-186), AS4 (L187-189), AS9 (L201-204), FR-018 scope (L475), FR-035 unknown saved value (L543); contracts/external-tools-screen.md § Copy (L66-136), § Stories (L145-161); data-model.md § Copy (L222-237); tasks.md T038 (L504-513), T046 (L530-546) | The non-failure presentations that the spec requires to be labelled have no copy and no CI-gated assertion. FR-015 needs labelled presentations of their own for loading, never scanned, scanning (scan state `running`) and partial scan. US3 AS3 and AS9 need the partial scan state labelled and the last completed scan shown. FR-018 needs the "this device" scope statement before Apply. FR-035 needs the saved value shown as "unknown" without a snapshot. § Copy fixes failure, announcement, status, impact and files-only text, but none of these. T038 asserts only § Copy's keys. T046's states file names no scan-state case, and no story covers `running` (the US3 Independent Test lists a scanning story, which FR-027 does not require). The implementer would invent this wording, and only a dormant browser test would check it. | Add these to § Copy in contracts/external-tools-screen.md and data-model.md, owned by `external-tools-copy.ts`: a label per scan state (`never`, `running`, `partial`, `complete`), the last-completed-scan text, the totals labels, the scope statement, the unknown-saved text, and the loading and empty-state text. Extend T038 to assert each one and that the scan-state labels are distinct. Name the `running` and `partial` cases in T046's states file. |
| G2 | Coverage | MEDIUM | spec.md US2 AS6 (L145-146); tasks.md T003 (L112-121), T005 (L127-133), T016 (L269-272) | US2 AS6 has no task: with the mission service offline (connection banner shown), opening Settings still renders the application sections. No task names offline, the connection state or the banner. The offer depends only on capabilities, project state and the in-development switch (data-model section table), so the behaviour probably holds. But nothing would catch a view or controller path that hides the settings layout while the connection is down. | Add an offline case to T003 or T005: a client whose connection state is offline, then entering Settings gives the settings layout with the offered application sections and no fallback. If the case depends on the frame, add it to T025's "not run" list. |
| U1 | Underspecification | MEDIUM | plan.md Complexity Tracking (L244-248, Approval column); approvals.md (2 rows: spec, plan); constitution VIII ("operator decisions with the operator's id"), Governance ("Exceptions are recorded in the pull request ... and need operator approval"); tasks.md L14-17 | The C1 exception is recorded only as "Operator decision on analysis finding C1, option c (relayed by the orchestrator, 2026-12-30)". It carries no operator id, and approvals.md has no row for it. No task carries the exception into the pull request description, which Governance requires. This is not a constitution conflict yet, because the tasks gate (record-gate.sh, with the operator's id) has not been recorded. But if that gate row does not cover the exception, the exception has no evidence of operator approval and C1 reopens as CRITICAL. | At the tasks gate, have the operator's recorded answer name the C1 exception (option c, scope T009 and T021) in its note. Add a line to T047 (or the landing step) so the pull request description repeats the Complexity Tracking row: scope, rationale and sunset. |
| I1 | Inconsistency | LOW | tasks.md phase 1 Touches (L74-85), phase 2 Touches (L250-262), phase 4 Touches (L469-483); plan.md phase table Touches (L206-209) | The phase Touches lists leave out the phase's own new logic test files: phase 1 the five `test/logic/settings-*.test.ts` files of T002 to T006, phase 2 the three of T016 to T018, phase 4 the four of T037 to T040 and the extended `settings-module-graph.test.ts`. Phases 1 and 4 also leave out their `reviews/phase-<N>/evidence.md`, which phases 2 and 3 list. The plan's Touches name them ("the five new test files", and so on). scope-check allows `*` for the implement role, so no step fails, but reviewers comparing the diff with Touches would see them as strays. | List the new test files and the evidence file in each phase's Touches, as phase 3 does ("and the test files below"). |
| I2 | Inconsistency | LOW | contracts/external-tools-screen.md § Copy cause table (L128-133, row `permission-denied` L130) | Each cause follows an impact lead that ends in a colon. Three causes start in lower case ("this version is not compatible."). The `permission-denied` cause starts with a capital: "Studio is not permitted to run this tool." The rendered sentence reads "Viewing is blocked: Studio is not permitted ...". "Studio" is a proper name, so this may be intended, but it differs from the other rows. | Confirm the casing is intended, or reword the cause to start in lower case like the others, for example "the tool cannot be run (permission denied)." |
| I3 | Inconsistency | LOW | spec.md Assumptions (L679-680) vs FR-003 (L371), contracts/settings-routes.md (Diagnostics row) | Carried forward from the first analysis (I5, disputed in fixes-3 because it needs a spec.md edit). The route-prefix Assumption mentions an optional tool segment only "under External tools". FR-003 and the route contract also allow one under Diagnostics, and T002 tests it. | At the next spec amendment, add "and Diagnostics" to the Assumption. Nothing in the tasks depends on it. |
| G3 | Coverage | LOW | spec.md Edge Cases (L349); tasks.md T037 (L490-503), T046 (L530-546) | The edge case "A location with spaces or non-ASCII characters: shown and sent as one value, unchanged" has no named test value. T037 asserts `intentDetail` with "the draft as typed", and T046 asserts payloads, but neither names a draft with spaces or non-ASCII characters. | Add a draft with a space and a non-ASCII character to T037's `intentDetail` cases (test and apply payloads unchanged) and to T046's editing file (shown unchanged). |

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
| FR-009 | Yes | T016, T021, T022, T048, T049 | Frame tests written, "not run" (Complexity Tracking) |
| FR-010 | Yes | T016, T022, T023 | |
| FR-011 | Yes | T004, T010, T013 | |
| FR-012 | Yes | T009, T021, T048, T049 | Frame tests written, "not run" (Complexity Tracking) |
| FR-013 | Yes | T032, T043 | |
| FR-014 | Yes | T027, T038, T043, T046 | |
| FR-015 | Yes | T038, T043, T045, T046 | Scan-state and loading/empty labels have no copy (G1) |
| FR-016 | Yes | T027, T037, T038, T043 | |
| FR-017 | Yes | T037, T043 | |
| FR-018 | Yes | T028, T033, T037, T043 | Scope statement wording (G1) |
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
| FR-035 | Yes | T027, T033, T034 | Unknown saved value wording (G1) |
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

**Constrained-Field Coverage:** data-model.md describes transient shell and element state. It has two explicit
constraints: the tool-segment syntax `^[a-z][a-z0-9-]{0,63}$` on `Destination.tool`, and the cap of 16 on
`ExternalToolsView.announcements`. The tasks cite both consistently.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Destination.tool` | data-model.md L34-35 | T002, T009 | The syntax matches contracts/settings-routes.md. Membership goes through `isKnownTool` (T010, T012). |
| `ExternalToolsView.announcements` | data-model.md L145 | T027, T033 | At most 16, emptied on entry. T027 states both. |

**Constitution Alignment Issues:** none open. The VIII and IV gap of the first analysis (C1) is covered by T048 and
T049 and by the operator exception in plan.md Complexity Tracking. Its approval evidence still has to land with the
operator's id at the tasks gate (U1). Every other principle matches the plan's Constitution Check:

- I: the element performs no I/O, and the session uses only 030's guarded entry points.
- II: no app or crate change.
- III: the SC-008 diff runs at every phase.
- IV: `busy` on `ocelle-button` sets `aria-disabled`, so a pending control is exposed as unavailable, as FR-018
  requires.
- VI: the element uses the `studio-` prefix and 030's intents.
- VII: evidence is redacted.
- X: commits are signed off.

**Unmapped Tasks:** none. The tasks without a requirement are T000, T001, T008, T014, T015, T019, T025, T026, T031,
T035, T036, T041 and T047. They are the merge, the entry check, base, red and verify steps, and they carry the gates,
the SC-008 diff and the evidence.

**Metrics:**

- Total Requirements: 50 (41 FR, 9 SC)
- Total Tasks: 50 (T000 to T049)
- Coverage %: 100 (50 of 50 requirements have at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL or HIGH findings. The tasks may go to the tasks gate. Implementation still waits for T000 (030 on
  `main`).
- U1, at the tasks gate: the operator's recorded answer should name the C1 exception, so its approval carries the
  operator's id. Add a T047 or landing line that repeats the exception in the pull request description.
- G1, before phase 4, by editing contracts/external-tools-screen.md § Copy, data-model.md § Copy and tasks T038 and
  T046: fix the wording for the scan states, last completed scan, totals, scope statement, unknown saved value and
  loading or empty text, and assert it in the Node copy test.
- G2, in tasks.md: add the offline-service case of US2 AS6 to T003 or T005.
- LOW items (I1, I2, G3) can go in the same tasks.md and contract edit. I3 waits for the next spec amendment. None
  blocks the work.
- After any edit to these artifacts, run `/speckit-squad-analyze` again: this report's `input_digest` will be stale.
