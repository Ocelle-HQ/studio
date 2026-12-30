---
analyzed_at: 2026-12-30T14:11:01Z
input_digest: sha256:ef9d0d298bd2f3042aaa2c0a41da64358dc404f68a917d225652e6b738ce8c72
critical: 1
high: 1
medium: 4
low: 8
coverage: 100
---

## Specification Analysis Report

Feature: `specs/029-shell-settings-tools`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/settings-routes.md, contracts/external-tools-screen.md, contracts/shell-options.md, quickstart.md,
research.md (R1, R2, R6 to R14) and approvals.md. They were checked against constitution 1.1.0. Mission 030's spec was
read at `ec3df333` with `git show` (FR-015 and FR-019: the availability values and the derived viewing impact).
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks. This is the first analysis of this
feature (tasks commit a86aad14).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Constitution | CRITICAL | tasks.md T009 (L146-156), T021 (L255-263), T023 (L275-283); plan.md L206-207, L244-246; research.md R9 (L333-338) | The `sk-mission-shell` behaviour changes have no test at all, red or supplementary. Two tasks make them: T009 adds the `settings` layout (no landmark of its own, the `sidebar-section` slot at each tier, the label "Settings sidebar"), and T021 adds the settings flyout toggle (name, `aria-expanded`, `aria-controls`, Enter and Space, focus return) and the public `focusContent()`. Constitution VIII says "Behaviour changes start with a failing test committed on its own (red)", and its only exemption is `tdd-exempt.md` of kind `rust-inline`. Constitution IV asks for interaction tests. R9 calls these checks "not run", but no task writes them: T023's files load no `sk-mission-shell`. The plan records no exception ("No constitution violations to justify"). | The operator decides. Either (a) write the frame tests in mission-ui's existing `sk-mission-shell` test files inside the phase 1 and phase 2 red commits, list them as "not run" with the quickstart reason, and record that they cannot show red, or (b) record an operator-approved exception (constitution Governance) with scope (the frame changes of T009 and T021), rationale (`@spec-kitty/elements` is absent and the `unit-tests` gate is dormant) and sunset (#14's re-run list). Either way, Complexity Tracking in plan.md should name it. |
| I1 | Inconsistency | HIGH | spec.md US3 AS2 (L180-184), FR-015 (L459-464); contracts/external-tools-screen.md L97-98; data-model.md § Copy (L219-226) | The spec asks for distinct states that the contract cannot label apart. US3 AS2 needs a distinct status label for a missing required service, an incompatible CLI and a missing optional CLI. FR-015 also needs presentations of their own for "permission denied", "unavailable required tool" and "unavailable optional tool". The contract keys status labels by 030's availability values only. 030 FR-015 has five values: `untested`, `pending`, `available`, `unavailable`, `incompatible`. A required and an optional `unavailable` tool would therefore get the same label, and `permission-denied` (a reason, not an availability) would get none. | Extend the § Copy status labels in contracts/external-tools-screen.md and data-model.md. Key them by availability and requirement, and add the `permission-denied` reason (for example `unavailable-required`, `unavailable-optional`, `permission-denied`). Then name these keys in T038 and T042. |
| G1 | Coverage | MEDIUM | spec.md FR-014 (L454-455), FR-016 (L465), US3 AS1-AS2 (L178-184); contracts/external-tools-screen.md § Copy (L61-98); tasks.md T038 (L428-431) | The viewing-impact text has no owner. FR-014 and US3 ask for "the derived viewing impact in text", for example "viewing not affected" and a distinct sentence per state. FR-016 asks for the sentence that a missing Spec Kit CLI means missions are read from files only. The copy table has failure leads, code sentences, announcement keys and status labels, but no sentence for 030's impact values (`none`, `reduced`, `blocked`, `unknown`) and no files-only sentence. T038 tests only the keys of § Copy. | Add the impact sentences and the Spec Kit CLI files-only sentence to § Copy, owned by `external-tools-copy.ts`. Extend T038 to assert each one. |
| U1 | Underspecification | MEDIUM | tasks.md T013 (L184); research.md R2 (L51-78), R10 (L350-351); plan.md L130 | T013 says "Add the R2 layering rule for `src/settings/**` to `eslint.config.mjs`", but R2 defines no such rule: it says `src/settings/` stays outside the layering block. R10 and the plan's source tree add the boundary pattern `**/settings-controllable` to the lint boundary list, and no task does that. Without it, production shell sources could import the controllable test host. | Reword T013: add `**/settings-controllable` to the shell's boundary pattern list (R10), with `src/testing.ts` as the only importer. Drop the reference to an R2 rule, or name the rule if one is intended. |
| G2 | Coverage | MEDIUM | spec.md FR-026 (L592-595); tasks.md T012 (L172-178), T001 (L81-92), phase 3 Touches (L315-318); research.md R10 (L346-354) | T012 does not clearly cover all of FR-026. FR-026 asks the fixture host to hold, resolve, reject and reorder the answers to snapshot, inventory, test, browse, apply, reset and rescan, with every FR-038 code and an inventory of fewer than four rows. T012 lists only "held, granted, empty, throwing, malformed answers", which reads as the capability answer, while R10 says every settings member. Phase 3's Touches list leaves out `src/client/settings-controllable.ts`, so phase 3 could not add member-level holding without straying from scope. No task checks that 030's fixtures provide the fewer-than-four-rows inventory and each failure code. | State in T012 that every settings member's answer can be held, released, rejected and reordered (R10). Add a T001 item that confirms 030's fixtures cover each FR-038 code and a three-row inventory, or assign a task that supplies them. |
| G3 | Coverage | MEDIUM | spec.md FR-019 (L496-499), FR-028 (L605-606); contracts/external-tools-screen.md § Events (L25-38); tasks.md T037 (L418-427), T046 (L492-501); research.md R7 (L231-238) | Nothing CI-gated tests the exact intent payloads. FR-028 says tests MUST assert each intent with its exact payload. The payload details (scope `device`, the `set` and `reset` field paths, the candidate shapes) are built at the element's dispatch sites, and only T046 asserts them. T046's files are supplementary and run in a dormant browser project. The row model in T037 decides gates but not details. | Move detail construction into a pure function in `external-tools-row.ts` (for example `intentDetail(action, tool, mode, draft)`) built from 030's constants, and assert every payload in T037. The element then only dispatches. |
| I2 | Inconsistency | LOW | tasks.md T044 (L475-476); plan.md L209 vs L99; `packages/mission-shell/src/intents/table.ts` | T044 and the plan's phase 4 row put `HostingTag` in `src/controller/shell-controller.ts`. It is declared in `src/intents/table.ts`, as plan.md L99 says. | Say in T044 that `HostingTag` gains the tag in `src/intents/table.ts`. |
| I3 | Inconsistency | LOW | research.md R12 (L400); tasks.md T001 (L81-90), T044 (L477-479) | R12 says "T001 of phase 4" checks 030's data-driven config, but T001 is phase 1's entry check. T044 correctly relies on it. | Change R12 to "T001 (phase 1 entry check)". |
| I4 | Inconsistency | LOW | tasks.md L523 vs T020 (L247), T021 (L255); T025 (L299), T035 (L383) vs T015 (L222-224), T026 (L322-324) | The Parallel examples run T020 and T021 together, but neither carries `[P]`. The evidence file for phases 2 and 3 is only ever "Modifies" (T025, T035): no task of those phases adds it, unlike phase 1 (T001) and phase 4 (T041). | Mark T020 and T021 `[P]` (they touch different files). List `reviews/phase-<N>/evidence.md` as "Adds" in T025 and T035. |
| U2 | Underspecification | LOW | tasks.md T032 (L360-363), T043 (L467-468); data-model.md L8-14; research.md R7 (L229-233) | T032 names five of the nine view types that data-model and R7 declare in `external-tools-types.ts`; it leaves out `TestCandidate`, `TestOutcome`, `AnnouncementKey` and `SavedLocations`. T043 exports the element from `src/index.ts`, but not the property types, which data-model needs exported in phase 4 for `scripts/typings.mjs`. | Have T032 list all nine types, and have T043 export them from `packages/mission-ui/src/index.ts`. |
| G4 | Coverage | LOW | spec.md US5 AS1 (L285-286), SC-004 (L653-654); tasks.md T046 (L492-501), T047 (L502-505) | SC-004 is measured "in the dashboard stories". T046 does not name the dashboard tab-through (0 focusable mutating or probing controls), and T047's "not run" list does not name SC-004's story measurement. | Add the dashboard tab-through to T046's a11y file and SC-004's story part to T047's "not run" list. |
| I5 | Inconsistency | LOW | spec.md Assumptions (L679-680) vs FR-003 (L371), contracts/settings-routes.md | The route-prefix Assumption mentions an optional tool segment "under External tools" only. FR-003 and the route contract also allow one under Diagnostics. | Add "and Diagnostics" to the Assumption. |
| U3 | Underspecification | LOW | spec.md FR-033 (L410-414), US2 AS7 (L147-151); tasks.md T013 (L179-188) | The controller's `pendingRoute` and `loading` layout are tested (T003, T005), but no task says what the Svelte view renders while a settings route waits. T013 renders placeholders for every section. | Have T013 render a loading presentation while `snapshot.settings.pendingRoute` is set. |
| I6 | Inconsistency | LOW | tasks.md T023 (L275-283, after T022), T046 (L492-501, after T043) | The supplementary browser tests are written after the implementation they cover. Each phase's red commit still covers its decisions through Node tests, so this is not a constitution conflict, but test-first order would be stronger. | Optionally write T023's and T046's files in the phase red commits as additional red that `red.sh` does not record, as T041 already does for `check-manifest.test.mjs`. |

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
| FR-009 | Yes | T016, T021, T022 | Tiers are "not run" (C1) |
| FR-010 | Yes | T016, T022, T023 | |
| FR-011 | Yes | T004, T010, T013 | |
| FR-012 | Yes | T009, T021 | Frame untested (C1) |
| FR-013 | Yes | T043 | |
| FR-014 | Yes | T027, T043, T046 | Impact text (G1) |
| FR-015 | Yes | T043, T045, T046 | Labels (I1) |
| FR-016 | Yes | T027, T043 | Files-only sentence (G1) |
| FR-017 | Yes | T037, T043 | |
| FR-018 | Yes | T028, T033, T037, T043 | |
| FR-019 | Yes | T043, T040, T046 | Payloads only supplementary (G3) |
| FR-020 | Yes | T028, T033 | |
| FR-021 | Yes | T028, T033 | |
| FR-022 | Yes | T027, T043, T046 | |
| FR-023 | Yes | T029, T037 | |
| FR-024 | Yes | T028, T033 | |
| FR-025 | Yes | T043, T014 (`lint:no-io`) | |
| FR-026 | Yes | T012 | Scope unclear (G2) |
| FR-027 | Yes | T024, T045 | Story review "not run" |
| FR-028 | Yes | T002, T003, T023, T046 | |
| FR-029 | Yes | T014, T025, T035, T047 | |
| FR-030 | Yes | T001, T014, T025, T035, T047 | |
| FR-031 | Yes | T003, T011, T016, T022, T023 | |
| FR-032 | Yes | T003, T017, T020 | |
| FR-033 | Yes | T003, T005, T011 | View loading (U3) |
| FR-034 | Yes | T022 | |
| FR-035 | Yes | T027, T033, T034 | |
| FR-036 | Yes | T027, T033 | |
| FR-037 | Yes | T037, T042 | |
| FR-038 | Yes | T028, T038, T046 | |
| FR-039 | Yes | T039, T044 | |
| FR-040 | Yes | T028, T033 | |
| FR-041 | Yes | T027, T037 | |
| SC-001 | Yes | T002, T003 | |
| SC-002 | Yes | T003, T017, T023 | Focus part through the mounted shell "not run" |
| SC-003 | Yes | T007, T014 | |
| SC-004 | Yes | T028, T046 | Story measurement (G4) |
| SC-005 | Yes | T028, T029, T037 | |
| SC-006 | Yes | T027, T046 | |
| SC-007 | Yes | T016, T023, T025 | Layout part "not run" |
| SC-008 | Yes | T014, T025, T035, T047 | |
| SC-009 | Yes | T028, T038, T046 | |

**Constrained-Field Coverage:** data-model.md describes transient shell and element state. Its only explicit
constraints are the tool-segment syntax `^[a-z][a-z0-9-]{0,63}$` on `Destination.tool` (T002, T009, consistent with
contracts/settings-routes.md) and the cap of 16 on `ExternalToolsView.announcements` (T027). The tasks cite both
consistently.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Destination.tool` | data-model.md L34-35 | T002, T009 | The syntax matches the route contract. Membership goes through `isKnownTool` (T010, T012). |
| `ExternalToolsView.announcements` | data-model.md L145 | T027, T033 | At most 16, emptied on entry. T027 states both. |

**Constitution Alignment Issues:** C1 (VIII and IV: the frame behaviour changes have no test, red or otherwise, and
no recorded exception). Every other principle matches the plan's Constitution Check. Principle I: the element performs
no I/O and the session uses only guarded entry points. Principle II: no app or crate change. Principle III: the
SC-008 diff runs at each phase. Principle VI: the `studio-` element and 030's intents are used. Principle VII:
evidence is redacted. Principle X: commits are signed off.

**Unmapped Tasks:** none. The tasks without a requirement are T000, T001, T008, T014, T015, T019, T025, T026, T031,
T035, T036, T041 and T047. They are the merge, the entry check, base, red and verify steps, and they carry the gates,
the SC-008 diff and the evidence.

**Metrics:**

- Total Requirements: 50 (41 FR, 9 SC)
- Total Tasks: 48 (T000 to T047)
- Coverage %: 100 (50 of 50 requirements have at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 1

### Next Actions

- Resolve C1 before `/speckit-implement`. It is a constitution conflict and the operator decides: frame tests in the
  red commits, reported as "not run", or a recorded exception with scope and sunset. Then update plan.md Complexity
  Tracking and tasks T009 and T021 to match.
- Resolve I1 before phase 4. Edit contracts/external-tools-screen.md § Copy and data-model.md § Copy to key status
  labels by availability, requirement and the `permission-denied` reason, then extend T038 and T042.
- MEDIUM, to be fixed by editing tasks.md and the contract: add the viewing-impact and files-only sentences to the
  copy (G1); fix T013's lint item to add the `**/settings-controllable` boundary (U1); widen T012 to every settings
  member and add a T001 fixture check (G2); move intent detail construction into the row model and test it in T037
  (G3).
- LOW items (I2 to I6, U2, U3, G4) can be fixed in the same tasks.md edit; none blocks the work.
- After these edits, run `/speckit-squad-analyze` again: this report's `input_digest` will be stale.
