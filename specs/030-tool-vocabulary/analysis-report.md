---
analyzed_at: 2026-12-30T13:12:13Z
input_digest: sha256:bd85294f19d82604a480d75b74ee0725e4fc39c5f2e83555354169e89de4adcb
critical: 0
high: 4
medium: 5
low: 8
coverage: 100
---

## Specification Analysis Report

Feature: `specs/030-tool-vocabulary`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/settings-vocabulary.md and quickstart.md, plus approvals.md, checked against constitution 1.1.0.
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks. Repository facts the artifacts
rely on were spot-checked: `SHELL_BOUNDARY_PATTERNS` in `eslint.config.mjs` (re-spread twice), the C-002 deep import
in `packages/mission-shell/src/client/port.ts:8`, the `@moes-media/*` package names, the data-driven allow-list in
`eslint.data-driven.config.mjs`, and the story scripts `scaffold.sh`, `red.sh`, `base.sh` and `route.sh` in
`.specify/extensions/story/scripts/`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | HIGH | spec.md:L262-265 (FR-004), L297-306 (FR-013), L311 (FR-015), L344-346 (FR-018); tasks.md:L80-82 (T003) | FR-004 asks for a `totals` inventory "with at least one row in each availability". There are five availabilities (`untested`, `pending`, `available`, `unavailable`, `incompatible`), but there are only four known tools and an inventory holds at most one row per tool, and a duplicate row is `invalid-value`. No valid fixture can meet FR-004, so T003 cannot be done as specified. | Amend FR-004, for example to "at least one row in each total (available, attention, untested)" or "the totals fixtures together cover every availability". The spec is approved, so this goes back to the operator. Then update T003 and the contract minimum list to match. |
| C1 | Coverage | HIGH | data-model.md:L35-48 (ToolObservation); tasks.md:L83-84 (T003), L189-190 (T014), L281-284 (T022) | The implementing tasks cite the constrained fields of ToolObservation only as "ToolObservation (every field)", which is a generic entity reference. `.source`, `.version`, `.requiredVersion`, `.availability`, `.reason`, `.lastCheckedAt`, `.location` and `.actions` have no explicit `data-model.md` `Entity.field` citation in any task. `.tool`, `.purpose`, `.kind` and `.requirement` are cited explicitly only in T001 (the README). | In T014, cite each field (`data-model.md` ToolObservation.source, .version, .requiredVersion, .availability, .reason, .lastCheckedAt, .location, .actions, plus .tool, .purpose, .kind, .requirement). |
| C2 | Coverage | HIGH | data-model.md:L157-160 (Host requests); tasks.md:L103-104 (T005), L208 (T016) | TestToolRequest.tool, TestToolRequest.candidate and BrowseRequest.tool have rules: unknown tool gives `unknown-tool`, and a tagged-union candidate with a relative location gives `invalid-value`. They are cited by exact name only in the fixture task T005, which is test data. The implementing task T016 cites only "`data-model.md` § Host requests", a generic section reference. | In T016, cite `data-model.md` TestToolRequest.tool, TestToolRequest.candidate and BrowseRequest.tool. |
| C3 | Coverage | HIGH | data-model.md:L75 (ToolInventory.schemaVersion), L87 (PreferencesSnapshot.schemaVersion); tasks.md:L176-178 (T012), L189-190 (T014), L199-200 (T015) | ToolInventory.schemaVersion and PreferencesSnapshot.schemaVersion (type `1`, numeric-value rule) are covered only by T012's "and the same field of every top-level entity". That is not an explicit `Entity.field` citation. The other top-level documents' `schemaVersion` fields are cited by name in T012, T015 and T016. | Add `data-model.md` ToolInventory.schemaVersion to T014 and PreferencesSnapshot.schemaVersion to T015, or list them by name in T012. |
| C4 | Coverage | MEDIUM | data-model.md:L4, L38-40, L46, L48, L128; spec.md:L215, L226-227; contracts/settings-vocabulary.md:L120-132; tasks.md:L80-100 (T003, T004) | Several stated decode rules have no fixture in the minimum list, so neither parity suite can detect the two runtimes drifting on them: a duplicate `reset` entry (`invalid-value`); an unknown or duplicate `actions` entry; a `purpose`, `kind` or `requirement` that does not match the tool table; a malformed `lastCheckedAt` time; `null` for an optional field; an `unavailable` row with no reason (a spec edge case); and a capability document with a wrong `schemaVersion` (a spec edge case). Constitution III asks for tests that pin the wire format. | Add invalid fixtures for these rules to the contract § Minimum fixture names, so that T003 and T004 must write them. |
| I2 | Inconsistency | MEDIUM | plan.md:L204-206 (D9), L313 (SC-006 row "Setup guidance and Diagnostics links"); contracts/settings-vocabulary.md:L132; tasks.md:L101-111 (T005) | Plan D9 says the fixtures pin one valid and at least one invalid payload per intent that has a payload, and the plan's SC-006 table names an intent fixture for `studio-open-setup-guidance`. The contract's Intents group, which T005 writes, has no `studio-open-setup-guidance` fixture at all, no valid patch or browse intent, and no invalid open-diagnostics payload. | Add the missing intent fixtures to the contract minimum list (at least a valid and an invalid fixture for each payload-bearing intent, plus `intent-open-setup-guidance`), or narrow D9 and the SC-006 row. |
| I3 | Inconsistency | MEDIUM | plan.md:L89 (Constitution VIII row), L162-165 (D6), L368-387 (Phases); tasks.md:L139-142, L246-250, L316-321 | The plan says phases 2 to 4 open with a tests-only red commit, and that the D6 module-graph check is red in phase 3 ("the module does not exist yet"). The tasks put a scaffold commit (`scaffold.sh N`) before each red commit, but the plan never mentions it and no task ID covers it. The tasks also declare the module-graph check a guard that passes against the scaffold. | Record the scaffold step and the guard status of the module-graph check in plan § Phases and D6, or give each scaffold its own task ID. |
| C5 | Coverage | MEDIUM | spec.md:L58-59 (US1 scenario 2), L269-271 (FR-006); plan.md:L281-282 (D13); quickstart.md:L78-92 | US1 scenario 2 needs a field renamed in one runtime's code to fail that runtime's parity test. The automated D13 controls (T009, T018) mutate fixtures in memory instead. The manual runtime-rename control in quickstart § 4 "the PR demonstrates" has no task, and no task records its output. | Add a step to T025 or T037, or a separate task, that runs quickstart § 4 on both runtimes and records the redacted output as evidence. |
| C6 | Coverage | MEDIUM | spec.md:L62-63 (US1 scenario 4), L528 (SC-005); tasks.md:L223-226 (T017), L293-295 (T025), L405-407 (T037) | SC-005 and US1 scenario 4 require the tests to pass with none of the four tools installed and no network, with no test spawning a process, opening a socket or reading outside the repository. The phase checks only run the suites in the implementer's environment. No task verifies the absence of tools or network, or checks the tests for process, socket or out-of-repository access. | Name how SC-005 is evidenced (for example a run with the tools left off `PATH` and no network, or a review check over the test files) and add it to T017, T025 and T037. |
| A1 | Ambiguity | LOW | tasks.md:L64-66 (T001), L263-265 (T019); data-model.md:L99 | T001 requires the README's field ownership table columns to be exactly Scope, Field path, Type and Default, because T019 parses them. The data-model table T001 folds in uses the headers "Field path (patch name)" and "Default (when absent)". It is unclear whether the published headers keep those suffixes. | State the exact header strings in T001, and say whether the T019 parser matches by prefix. |
| I4 | Inconsistency | LOW | tasks.md:L175-182 (T012), L183-222 (T013 to T016), L276-292 (T021 to T024), L385-399 (T033 to T035) | The scaffolds already create these files. T012 marks its paths M ("the scaffold added them") but its description says "Add". T013 to T016, T021 to T024 and T033 to T035 mark the scaffolded files A. | Mark the scaffolded files M throughout, so the scope check and the reviewers read the same intent. |
| I5 | Inconsistency | LOW | tasks.md:L36, L156-162 (T009), L263-269 (T019), L330-348 (T027), L422-423 | The format defines [P] as "different files, no dependency on an open task". T009, T019 and T027 are marked [P] but each extends the same file as its predecessor and Needs it. The Dependencies section then widens [P] to "separate blocks of one file". | Drop [P] from T009, T019 and T027, or align the format definition with the Dependencies section. |
| I6 | Inconsistency | LOW | spec.md:L105 (US3 Independent Test), L262-263 (FR-004); contracts/settings-vocabulary.md:L124-125 | The spec speaks of the "desktop, dashboard ... inventory fixtures". In the contract, `desktop` and `dashboard` are capability fixtures, and the inventory fixtures are `inventory-desktop` and `inventory-dashboard`. | Use the contract fixture names in US3's Independent Test. |
| U1 | Underspecification | LOW | tasks.md:L395-399 (T035), L390-393 (T034); eslint.data-driven.config.mjs (ALLOW_LIST, STATUS_WORDS, IDENT_WORDS) | `src/client/settings-fixture.ts` falls outside the data-driven allow-list (`*.fixtures.ts` does not match `settings-fixture.ts`). The gate's words include settings values (`pending`, `complete`, `specify`). T034 states the constants-only constraint, but T035 does not. | Add to T035 that settings literals come only from mission-ui's `constants.ts`, and that `pnpm lint:data-driven` stays clean. |
| C7 | Coverage | LOW | spec.md:L281-284 (FR-009); tasks.md:L183-186 (T013), L286-292 (T023, T024), L390-394 (T034) | FR-009 (no decision function takes the host kind label) is stated only for the Rust capability decoder (T013). No test on either runtime checks it, and the TypeScript and shell tasks do not restate it. | Add a signature assertion (for example in `settings-surface.test.ts`) or a review check, and mention FR-009 in T023 and T034. |
| C8 | Coverage | LOW | spec.md:L529-532 (SC-006); plan.md:L302-314; tasks.md:L405-411 (T037) | SC-006 requires the run to show each consumer-surface row's named test passing. T037 records the phase-4 checks, but no task puts together the row-to-test evidence across phases 2 to 4 (for example `settings_health.rs` for one row). | Have T037 record the plan's SC-006 table, with the passing run for each row. |
| U2 | Underspecification | LOW | spec.md:L191-193 (US5 scenario 8); tasks.md:L338-345 (T027), L349-356 (T028) | The answer half of US5 scenario 8 is in T028. The patch half (an application-scope patch while a project is open carries no `projectId` and is not `invalid-scope`) is only indirectly exercised by T027's "theme patch reaches the host" control, which does not say a project is open. | In T027, add an apply case with an application-scope detail under an open project, asserting that the host receives a patch without `projectId`. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 contract-home | Yes | T001, T002-T007 | `contracts/studio/settings/` sibling of vendored material |
| FR-002 both-runtime-types | Yes | T012-T016, T021-T024 | |
| FR-003 shared-fixtures | Yes | T002-T008, T018 | |
| FR-004 named-fixtures | Yes | T002-T006 | `totals` requirement unsatisfiable (I1) |
| FR-005 reject-unknown-fields | Yes | T012-T016, T022 | |
| FR-006 offline-parity-and-control | Yes | T009, T018 | manual runtime control untasked (C5); offline not evidenced (C6) |
| FR-007 fixtures-testing-only | Yes | T029, T035, T036 | |
| FR-008 capability-names | Yes | T002, T013, T022 | |
| FR-009 host-label-not-authority | Yes | T013 | no test (C7) |
| FR-010 guarded-capabilities | Yes | T026, T032, T034 | |
| FR-011 capability-sets | Yes | T002, T027, T035 | |
| FR-012 no-command-line | Yes | T002, T004, T013 | |
| FR-013 tool-table | Yes | T001, T003, T014 | |
| FR-014 observation-fields | Yes | T003, T014, T022 | generic citation (C1) |
| FR-015 availability-reason | Yes | T003, T014, T022 | |
| FR-016 health-mapping | Yes | T010, T014 | |
| FR-017 offer-action | Yes | T003, T014, T023 | |
| FR-018 inventory-totals | Yes | T003, T014, T023 | |
| FR-019 viewing-impact | Yes | T003, T014, T023 | |
| FR-020 dashboard-fixtures | Yes | T003, T004, T009, T018 | |
| FR-021 snapshot-scopes | Yes | T004, T015, T022 | |
| FR-022 field-ownership | Yes | T001, T004, T015, T019 | |
| FR-023 device-only-override | Yes | T004, T015 | |
| FR-024 patch-validation | Yes | T004, T015, T022 | |
| FR-025 request-envelope | Yes | T005, T016, T033 | |
| FR-026 late-result-helper | Yes | T028, T033 | |
| FR-027 intents | Yes | T001, T005, T016, T022 | intent fixtures short of D9 (I2) |
| FR-028 entry-points | Yes | T027, T032, T034 | |
| FR-029 result-document | Yes | T005, T016, T024 | |
| FR-030 capability-enforcement | Yes | T005, T016, T024, T027, T034 | |
| FR-031 consumer-fit | Yes | T030, T035, T037 | |
| SC-001 fixture-agreement | Yes | T008, T018, T025 | |
| SC-002 controls-fail | Yes | T009, T018 | |
| SC-003 older-host-unchanged | Yes | T030, T037 | |
| SC-004 dashboard-clean | Yes | T009, T018 | |
| SC-005 offline-pass | Yes | T017, T025, T037 | run only, no offline evidence (C6) |
| SC-006 consumer-rows-tested | Yes | T037 | row evidence not assembled (C8) |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| CapabilityDocument.schemaVersion | data-model.md:L21 | T012 | cited; numeric-value rule matches |
| CapabilityDocument.capabilities | data-model.md:L22 | T001, T013 | cited; T002 dashboard set matches L30 |
| CapabilityDocument.hostLabel | data-model.md:L23 | T013 | cited |
| ToolObservation.tool / .purpose / .kind / .requirement | data-model.md:L37-40 | T001 | cited in the documentation task only; decoder task generic (C1) |
| ToolObservation.source / .version / .requiredVersion / .availability / .reason / .lastCheckedAt / .location / .actions | data-model.md:L41-48 | none (generic "every field") | uncited (C1) |
| ToolInventory.schemaVersion | data-model.md:L75 | none (generic) | uncited (C3) |
| ToolInventory.scan / .lastCompletedScanAt / .tools | data-model.md:L76-78 | T014 | cited; duplicate-row rule matches |
| PreferencesSnapshot.schemaVersion | data-model.md:L87 | none (generic) | uncited (C3) |
| PreferencesSnapshot.application / .device / .project | data-model.md:L88-90 | T001, T015 | cited; field-ownership rows covered through T001; T004 `snapshot-dashboard` rule matches |
| PreferencesPatch.schemaVersion / .scope / .projectId / .set / .reset | data-model.md:L124-128 | T015 | cited; `reset` duplicate rule has no fixture (C4) |
| RequestEnvelope.requestId / .projectId | data-model.md:L145-146 | T016 | cited |
| TestToolRequest.tool / .candidate | data-model.md:L159 | none (T005 is fixture data) | uncited in an implementing task (C2) |
| BrowseRequest.tool | data-model.md:L160 | none (T005 is fixture data) | uncited in an implementing task (C2) |
| SettingsResult.schemaVersion / .requestId / .projectId / .outcome | data-model.md:L166-169 | T016 | cited |

No task restates a field constraint that contradicts data-model.md.

**Constitution Alignment Issues:** None. Plan § Constitution Check holds against the tasks: no I/O in
`packages/*/src` (fixture JSON reached only through `./testing`), Rust red tests under `tests/`, `studio-` intent
names, synthetic fixture data, and test-first phases with phase 1 `tdd-exempt` kind `no-behaviour`. Phase 2 to 4
scaffolds hold signatures only and change no test file (`scaffold.sh` enforces this), so the red-then-green order of
constitution VIII stays intact. The plan does not describe them (I3). C4 is a gap in how completely the wire format
is pinned (constitution III), not a conflict with it.

**Unmapped Tasks:** None. Every task carries a story label. The commit and record tasks (T011, T020, T031) and the
check tasks (T007, T017, T025, T037) serve the constitution VIII and quality-gate procedure.

**Metrics:**

- Total Requirements: 37 (31 FR, 6 SC)
- Total Tasks: 37 (T001 to T037)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL issues. Resolve the four HIGH findings before `/speckit-implement`:
  - I1 needs a spec amendment to FR-004 (the spec is approved, so the operator decides), then a matching T003 and
    contract minimum list.
  - C1 to C3: edit tasks.md to add the explicit `data-model.md` `Entity.field` citations to T012, T014, T015 and
    T016.
- MEDIUM, recommended before implementation:
  - C4 and I2: extend contracts/settings-vocabulary.md § Minimum fixture names (rerun `/speckit-plan` adjustments
    or edit it by hand).
  - I3: record the scaffold step in plan § Phases and D6.
  - C5 and C6: add the evidence steps to T025 and T037.
- LOW findings can be folded into the same tasks.md edit (A1, I4, I5, U1, C7, C8, U2) and spec wording (I6).
- After any edit, rerun `/speckit-squad-analyze`: the `input_digest` above makes this report stale.
