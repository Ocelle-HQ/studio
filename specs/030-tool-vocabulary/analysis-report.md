---
analyzed_at: 2026-12-30T13:33:36Z
input_digest: sha256:e992fa5e5b9a7d43bb082e6420865fa4220a230880b0e692f9f6844c2c024489
critical: 0
high: 0
medium: 0
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/030-tool-vocabulary`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/settings-vocabulary.md and quickstart.md, checked against constitution 1.1.0. `.specify/extensions.yml`
registers no `before_analyze` or `after_analyze` hooks. This run replaces the report of commit aefba01e (input
digest `sha256:e5ad56b8…`). Commit e9ca0553 changed the contract, data-model, plan and tasks to resolve the
architecture execution review 1 (ARCH-001 to ARCH-003). Each finding of the earlier report was re-checked against
the current artifacts:

- C1 (accepted outcomes and value rules unpinned): resolved. Contract Result group L133 now names
  `result-snapshot-ok`, `result-apply-ok`, `result-inventory-ok`, `result-rescan-ok`, `result-browse-ok`,
  `result-apply-with-value`, `result-snapshot-without-value` and `result-browse-relative-location`. The value rules
  are stated in data-model.md L177, L185 and L204-205, plan D7 L180-182 and contract § Entry points step 6. T005 writes
  the fixtures (tasks.md L124-128).
- U1 (`hostLabel` treatment): resolved. data-model.md L23-36 says that CapabilitySet holds names only and that the
  canonical form keeps the label. The contract has the canonical rule (L76-77) and the entry-point table (L144). The
  fixtures `capabilities-host-label` and `capabilities-host-label-not-string` are covered by T002 (L83-84), T013
  (L207-211), T021 (L312-314) and T026 (L369).
- C2 (testTool location rule): resolved by `result-test-location-without-edit-path` (contract L133; T005 L123).
- I1 (plan fixture count): resolved. The plan now says "around 120" (L74). The contract minimum list names 118.
- I2, C3, U2 and U3: still open. They are carried below under the same IDs.
- ARCH-003 (purity of `src/settings/` unenforced): addressed in T017 (L256-258).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I2 | Inconsistency | LOW | tasks.md:L73 (T001 "Needs: none"), L477 (Dependencies) | The Dependencies section says "T002 to T006 are independent files ([P]), then T001's README check and T007". T001 needs nothing and contains no "README check". The README parse is T019 in phase 3. A reader cannot tell whether T001 must wait for T002 to T006. | Change it to "T001 to T006 are independent (T002 to T006 [P]), then T007", or give T001 a real dependency. |
| C3 | Coverage | LOW | tasks.md:L452-456 (T036), L457-464 (T037); constitution VIII | T036 has the implementer use a throwaway probe, which is not committed, to show that a production shell file importing either new boundary pattern fails lint. Neither T036 nor T037 asks for the probe's output to be recorded in the phase evidence. Constitution VIII judges acceptance on evidence recorded in the repository. | Add to T036 or T037: record the redacted lint output of the probe in the phase 4 evidence. |
| U2 | Underspecification | LOW | data-model.md:L98 (PreferencesSnapshot.project), L153-154 (RequestEnvelope); spec.md:L401-402 (FR-025); contracts/settings-vocabulary.md:L129 (Snapshot group) | FR-025 makes a project identity a non-empty string, and RequestEnvelope.projectId says "empty or not a string → `invalid-value`". `PreferencesSnapshot.project.projectId` has no stated type rule (required, non-empty), and no snapshot fixture pins an empty or missing `projectId`. The two decoders could treat `{ "project": { "projectId": "" } }` differently with every parity test green. The result validator's equality check catches it only inside a result, not in a bare `snapshot` fixture. | In data-model § PreferencesSnapshot, state that `projectId` is a required non-empty string, else `invalid-value`. Add `snapshot-project-empty-id` and `snapshot-project-missing-id` to the contract Snapshot group. |
| U3 | Underspecification | LOW | spec.md:L530-531 (SC-003); plan.md:L392-393; quickstart.md:L64-68; tasks.md:L457-459 (T037) | SC-003 says "every pre-existing shell test passes unchanged". The mission-shell browser `unit` project is dormant (#69), so the evidence covers the logic tests only, plus a structural argument ("no mount path calls the new members"). The plan and T037 report this honestly, as constitution VIII requires, but the criterion as written cannot be fully evidenced. | No action needed before implementation. Optionally narrow SC-003 to the suites that can run. That needs the operator, because the spec is approved. Otherwise keep the "not run (#69)" note in the PR evidence. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 contract-home | Yes | T001-T007 | `contracts/studio/settings/`, a sibling of the vendored material |
| FR-002 both-runtime-types | Yes | T012-T016, T021-T024 | |
| FR-003 shared-fixtures | Yes | T002-T008, T018 | |
| FR-004 named-fixtures | Yes | T002-T008, T018 | amended wording; availability coverage asserted by both harnesses |
| FR-005 reject-unknown-fields | Yes | T012-T016, T022 | |
| FR-006 offline-parity-and-control | Yes | T009, T017, T018, T025 | manual runtime control in T025 |
| FR-007 fixtures-testing-only | Yes | T029, T035, T036 | |
| FR-008 capability-names | Yes | T002, T013, T022 | |
| FR-009 host-label-not-authority | Yes | T002, T013, T021, T023, T026, T030, T034 | CapabilitySet carries names only (by type); label fixtures added |
| FR-010 guarded-capabilities | Yes | T026, T032, T034 | |
| FR-011 capability-sets | Yes | T002, T027, T035 | |
| FR-012 no-command-line | Yes | T002, T004, T013 | |
| FR-013 tool-table | Yes | T001, T003, T014 | |
| FR-014 observation-fields | Yes | T003, T014, T022 | |
| FR-015 availability-reason | Yes | T003, T014, T022 | |
| FR-016 health-mapping | Yes | T010, T014 | |
| FR-017 offer-action | Yes | T003, T014, T023 | |
| FR-018 inventory-totals | Yes | T003, T014, T023 | |
| FR-019 viewing-impact | Yes | T003, T014, T023 | |
| FR-020 dashboard-fixtures | Yes | T003, T004, T009, T018 | |
| FR-021 snapshot-scopes | Yes | T004, T015, T022 | `project.projectId` rule unstated (U2) |
| FR-022 field-ownership | Yes | T001, T004, T015, T019 | |
| FR-023 device-only-override | Yes | T004, T015 | |
| FR-024 patch-validation | Yes | T004, T015, T022 | |
| FR-025 request-envelope | Yes | T005, T016, T033 | |
| FR-026 late-result-helper | Yes | T028, T033 | |
| FR-027 intents | Yes | T001, T005, T016, T022 | |
| FR-028 entry-points | Yes | T005, T027, T032, T034 | one accepted outcome per entry point now pinned |
| FR-029 result-document | Yes | T005, T016, T024 | value rules pinned |
| FR-030 capability-enforcement | Yes | T005, T016, T024, T027, T034 | inventory, snapshot and test-result location cases pinned |
| FR-031 consumer-fit | Yes | T030, T035, T037 | |
| SC-001 fixture-agreement | Yes | T008, T018, T025 | |
| SC-002 controls-fail | Yes | T009, T018, T025 | |
| SC-003 older-host-unchanged | Yes | T030, T037 | logic suites only (U3) |
| SC-004 dashboard-clean | Yes | T009, T018 | |
| SC-005 offline-pass | Yes | T017, T025, T037 | quickstart § 5 evidence; T017 also checks `src/settings/` |
| SC-006 consumer-rows-tested | Yes | T037 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| CapabilityDocument.schemaVersion | data-model.md:L21 | T012 | cited; numeric-value rule matches |
| CapabilityDocument.capabilities | data-model.md:L22 | T013 | cited; T002 dashboard set matches L38 |
| CapabilityDocument.hostLabel | data-model.md:L23, L25-36 | T013, T021 | cited; T013 and T021 match the data-model rule (label kept in the document, absent from CapabilitySet) |
| ToolObservation.tool / .purpose / .kind / .requirement | data-model.md:L45-48 | T014 | cited; mismatch fixtures in the contract list |
| ToolObservation.source / .version / .requiredVersion / .availability / .reason / .lastCheckedAt / .location / .actions | data-model.md:L49-56 | T014 | cited |
| ToolInventory.schemaVersion / .scan / .lastCompletedScanAt / .tools | data-model.md:L83-86 | T012, T014 | cited; duplicate-row rule matches |
| PreferencesSnapshot.schemaVersion / .application / .device / .project | data-model.md:L95-98 | T012, T015 | cited; `project.projectId` rule unstated (U2) |
| PreferencesPatch.schemaVersion / .scope / .projectId / .set / .reset | data-model.md:L132-136 | T012, T015 | cited; D10 rules restated without contradiction |
| RequestEnvelope.requestId / .projectId | data-model.md:L153-154 | T016 | cited |
| TestToolRequest.tool / .candidate | data-model.md:L167 | T016 | cited |
| BrowseRequest.tool | data-model.md:L168 | T016 | cited |
| SettingsResult.schemaVersion / .requestId / .projectId / .outcome | data-model.md:L174-177 | T012, T016 | cited; T005 cites `.outcome` and the browseExecutable `T` for the value-rule fixtures, consistent with L177 and L185 |

No field citation is unresolved. No task restates a field constraint that contradicts data-model.md. T013 and T021
restate the CapabilitySet rule of L25-30 consistently. T015 and T016 restate the D10 and D7 rules consistently.

**Constitution Alignment Issues:** None.

- I and II: no I/O in `packages/*/src`. Fixture JSON is reached only through `./testing`. Settings runtime code sits
  outside the layering-restricted folders, and no responsibility crosses a boundary. T017 now records the purity of
  `crates/studio-core/src/settings/` as evidence.
- III: both runtimes change in the same mission and share one fixture set. The architecture review's two wire-format
  gaps (ARCH-001, ARCH-002) are now pinned by fixtures. U2 is a smaller remaining gap in how completely the wire
  format is pinned. It does not conflict with the principle.
- VI: the intents use the `studio-` prefix. Existing package names are left for the rename PR.
- VII: fixture data is synthetic.
- VIII: each phase has a scaffold, then a tests-only red commit, then green. Rust red tests are in `tests/`. Phase 1
  is `tdd-exempt` kind `no-behaviour` and adds no behaviour. C3 is an evidence-recording gap, not a conflict.

**Unmapped Tasks:** None. Every task carries a story label. The commit and record tasks (T011, T020, T031) and the
check tasks (T007, T017, T025, T037) serve the constitution VIII procedure and the quality gates.

**Metrics:**

- Total Requirements: 37 (31 FR, 6 SC)
- Total Tasks: 37 (T001 to T037)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There are no CRITICAL, HIGH or MEDIUM issues, so `/speckit-implement` may proceed.
- LOW findings. Fold them into one hand edit before phase 1 if convenient. Fixtures cost least to add before the
  harnesses exist, and adding them later reopens phase 1.
  - U2: state the `PreferencesSnapshot.project.projectId` rule in data-model.md and add two snapshot fixtures to the
    contract Snapshot group.
  - I2: fix the tasks.md Dependencies wording for T001.
  - C3: have T036 or T037 record the probe's lint output.
  - U3: nothing is needed now. Keep the "not run (#69)" note in the evidence.
- After any edit to these artifacts, rerun `/speckit-squad-analyze`. The `input_digest` above makes this report
  stale.
