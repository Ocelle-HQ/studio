---
analyzed_at: 2026-12-31T00:41:05Z
input_digest: sha256:3b1575ace0cef32cd82f5683ad81f6ed8913717e841fb9164907742b54243612
critical: 0
high: 0
medium: 0
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/029-shell-settings-tools`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/settings-routes.md, contracts/external-tools-screen.md, contracts/shell-options.md, quickstart.md and
research.md (the digest set), plus handoff-14.md and approvals.md for context, checked against constitution 1.2.0.
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks. `node scripts/check-hygiene.mjs`
reports 0 findings.

This is the seventh analysis. The sixth (60703647) had 0 critical, 1 high (U3) and 1 low (I3) finding. Commit
a7d62116 changed plan.md (phase 4 row), research.md (R12, new "Test seam for the gate") and tasks.md (phase 4
Test-first and Touches, T053, T040, T044) to resolve U3. spec.md, data-model.md, the contracts and quickstart.md did
not change. This pass checks the fix against `scripts/check-manifest.mjs`, the story tooling
(`tooling/speckit/bin/story-test.sh`, `story-suites.mjs` `moduleRed`, `.specify/extensions/story/scripts/scaffold.sh`,
`story-config.yml`) and re-runs every detection pass.

What the fix resolves:

- **U3 resolved.** T053 creates `scripts/manifest-rules.mjs` with `eventPrefixProblem(elementName, eventName)` and
  `scanDispatches(file, sourceText)`, pure and with no top-level side effects. They are extracted from today's inline
  `sk-` check (`check-manifest.mjs` L131-133) and `scanSource` (L67-110). `scanSource` reads the file through the
  module-level `root` and pushes into the module-level `failures`, so the extraction takes the source text and returns
  `{ names, problems }` as T053 says. `check-manifest.mjs` calls the two functions, so `manifest:check` still passes on
  the scaffold. `typescript` is a root devDependency (package.json L68), so importing it from the rules module needs
  no new package. T040 imports `./manifest-rules.mjs`, never the gate, and plants its cases in memory. On the scaffold,
  `other-x` (refused by the `sk-`-only rule), the non-literal dispatch (both the unallowed `dispatchEvent` reference
  and the unallowed `new CustomEvent` are flagged) and the literal positive control pass. `studio-x` fails on its
  assertion, so the file exits 1, which is usable red for the `node` suite. On the phase base the overlaid test's
  own-process ERR_MODULE_NOT_FOUND for `./manifest-rules.mjs` is a relative module error. The resolved file is absent
  at base and present at HEAD, and the file exits 1 on the scaffold. These are exactly the conditions of
  `moduleRed`'s node branch (`story-suites.mjs` L337-357). T044 changes only `eventPrefixProblem`, and the phase 4
  Touches, T053 Adds and Modifies, T044 Modifies, plan.md's phase 4 row and R12 all agree. `scaffold.sh` only refuses a
  scaffold that touches a test file. The scaffold changes none.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I3 | Inconsistency | LOW | spec.md Assumptions (L679-680) vs FR-003, contracts/settings-routes.md (Diagnostics row), data-model.md L34 | Carried forward (first analysis I5, analyses two to six I3). The route-prefix Assumption mentions an optional tool segment only "under External tools". FR-003, the route contract, data-model `Destination.tool` ("allowed only for `tools` and `diagnostics`") and T002 also allow one under Diagnostics. | At the next spec amendment, add "and Diagnostics" to the Assumption. Nothing in the tasks depends on it. |
| I7 | Inconsistency | LOW | tasks.md T053 heading (L610) and header "Story tooling rules" (L26-29); plan.md L210-211; research.md R9 (L416) vs T053 body (L617-626), research.md R12 "Test seam for the gate" (L514-527) | T053 is still labelled "signatures only, ... no behaviour", and the header, plan and R9 describe scaffolds as new modules "with their exports and no behaviour". Since the U3 fix, T053 also creates `scripts/manifest-rules.mjs` with today's full rule behaviour and rewires `scripts/check-manifest.mjs` to it. This is a behaviour-preserving extraction, not a behaviour change, so constitution VIII is not affected, and `scaffold.sh` enforces only "no test file". The label understates the commit, though, and a phase 4 reviewer reading the header could flag the extraction as a rule breach. | Reword T053's heading (for example "signatures only for new feature modules, plus the behaviour-preserving extraction of the manifest rules, R12") and add one sentence to the header rule allowing a behaviour-preserving extraction that a red test needs as its seam. No task order changes. |
| I8 | Inconsistency | LOW | tasks.md header L9-11 ("Red evidence is only `pnpm --filter @moes-media/mission-shell test:logic`"); plan.md Testing (L38-39) and phase table column "Red evidence (Node, `test/logic/`)" (L221); research.md R9 (L343-344) vs tasks.md phase 4 Test-first (L576-581), T040 (L681-697), plan.md phase 4 row | The header, plan Testing and R9 say red evidence is only mission-shell's `logic` project. Phase 4 also counts `scripts/check-manifest.test.mjs` as red evidence from the story tooling's `node` suite, and `red.sh` and `tdd-check` will record it (`story-test.sh` L10-18). The phase 4 text is correct for the tooling. The general statements are narrower than what the phases do. | When the artifacts are next edited, widen the header, plan Testing and R9 sentence to "CI-gated Node tests: mission-shell's `logic` project, and the story tooling's `node` suite for root `scripts/*.test.mjs`". No task changes. |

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
- VIII (test-first): T053's extraction of the manifest rules keeps behaviour, and the `studio-` acceptance, the only
  behaviour change, lands in green (T044) after the red `studio-x` case (T040, T041). I7 is about the label only.
- VI: `studio-` acceptance beside `sk-` (T044) follows the naming principle. During the migration, existing `sk-` names
  are kept.
- IV: the frame toggle's event and the frame's keyboard and focus behaviour have no interaction test in this mission.
  This is inside the exception's scope (handoff items 6 to 11). T009 lists every § A removal.
- V: the toggle is an `ocelle-button`. The mixed `sk-button` frame is recorded for #14 (T025, handoff notes).
- I, II, III, VII and X: as in the plan's Constitution Check. Hygiene is clean.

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

- There are no CRITICAL, HIGH or MEDIUM findings, so implementation may proceed. U3 is resolved.
- I7 and I8 (LOW) are wording fixes. Make them by hand in tasks.md (T053 heading, header rules, header red-evidence
  sentence), plan.md (Testing, scaffold paragraph) and research.md (R9) at the next edit. Neither one blocks a phase.
  If they are fixed before phase 4, the phase 4 reviewer has an accurate rule to check T053 against.
- I3 (LOW) waits for the next spec amendment (`/speckit-specify` refinement of the Assumptions).
- The orchestrator still has two actions from the amendment: record the option b tasks-gate row with
  `record-gate.sh` (T008 waits for it) and post `handoff-14.md` on #14.
- State note: the merge of `main` with 030 and phase 1's `base.sha` already exist, while T000 and T001 are still
  unchecked. T001's `base.sh 1` step is already done and should not be rerun.
- After any edit to these artifacts, run `/speckit-squad-analyze` again, because this report's `input_digest` will
  then be stale.
