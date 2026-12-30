---
analyzed_at: 2026-12-30T13:23:14Z
input_digest: sha256:e5ad56b8fda193905b39104f9c664b48e5ce7d802ac9c28a583dc13e9817f338
critical: 0
high: 0
medium: 2
low: 6
coverage: 100
---

## Specification Analysis Report

Feature: `specs/030-tool-vocabulary`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/settings-vocabulary.md and quickstart.md, checked against constitution 1.1.0. `.specify/extensions.yml`
registers no `before_analyze` or `after_analyze` hooks (only `after_specify`). This run replaces the report of
commit 2ea015c2. Commit 6c6fe136 addressed its findings, and each was re-checked against the current artifacts:

- I1: FR-004 amended (operator decision, option (a)); T003, T007, T008, T018, plan D11 and the contract follow.
- C1 to C3: explicit `Entity.field` citations now in T003 and T012 to T016.
- C4, I2: contract minimum list extended.
- I3: scaffold step recorded in plan § Phases, D6 and the VIII row.
- C5: manual control in T025.
- C6: quickstart § 5 and T017, T025, T037.
- A1: exact header cells in T001 and T019.
- I4: scaffolded files marked M.
- I5: [P] dropped from T009, T019, T027.
- I6: US3 Independent Test uses the contract fixture names.
- U1: constants-only rule in T035.
- C7: FR-009 guard in T030, and mentioned in T023 and T034.
- C8: SC-006 table in T037.
- U2: patch half in T027.

All are resolved. Repository facts spot-checked again: `SHELL_BOUNDARY_PATTERNS` (`eslint.config.mjs:70`,
re-spread at L469 and L491); the deep import at `packages/mission-shell/src/client/port.ts:8`;
`contracts/studio/` does not exist yet; the story scripts `scaffold.sh`, `red.sh`, `base.sh` and `route.sh` are
present; `SupervisionState`, `DegradedReason` (`crates/studio-core/src/status.rs`) and `MissingReason`
(`crates/studio-core/src/discovery.rs`) are `#[non_exhaustive]`, and their variants match the FR-016 table.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Coverage | MEDIUM | contracts/settings-vocabulary.md:L132 (Result group); data-model.md:L169-177, L194-200; plan.md:L167-171 (D7); tasks.md:L117-121 (T005) | The only accepted (`ok: true`) result fixture is `result-test-ok`. readPreferences, applyPreferencesPatch, readToolInventory, rescanTools and browseExecutable have no accepted-outcome fixture. Two validator rules have no fixture at all: "`value` absent exactly for apply" (an apply answer with a `value`, or a read answer without one) and the browse value `{ location }` being absolute (a relative location). The two D7 validators can therefore drift, on the canonical outcome they return or on these rules, without any parity test failing. T027 covers "the host outcome otherwise" on the TypeScript side only. Constitution III asks for tests that pin the wire format. | Add to the contract Result group at least: one accepted fixture per entry point (`result-snapshot-ok`, `result-apply-ok`, `result-inventory-ok`, `result-rescan-ok`, `result-browse-ok`), `result-apply-with-value` and `result-snapshot-without-value` (`malformed-answer`), and `result-browse-relative-location` (`malformed-answer`). T005 then writes them. |
| U1 | Underspecification | MEDIUM | data-model.md:L23, L25-28; contracts/settings-vocabulary.md:L76, L125; spec.md:L287-290 (FR-009); tasks.md:L84 (T002), L200-202 (T013), L405-407 (T030) | `CapabilityDocument.hostLabel` is decoded, but nothing says whether the decoded `CapabilitySet` keeps it. The canonical form of a capability document is defined only as the sorted names, which suggests the label is dropped, but this is never stated. No fixture of the Capabilities group carries a `hostLabel`, so neither of these is pinned: its type rule (a non-string label is `invalid-value`) and whether the canonical form keeps it. If the set keeps the label, every entry point that takes `capabilities` receives it, against FR-009. T030's text guard would still pass, because it only searches for the identifier. | State in data-model § CapabilityDocument whether the canonical form and the decoded set keep `hostLabel`, preferably dropping it from `CapabilitySet` so FR-009 holds by type. Then add `capabilities-host-label` (valid, with its canonical form) and `capabilities-host-label-not-string` (`invalid-value` at `/hostLabel`) to the minimum list. |
| C2 | Coverage | LOW | data-model.md:L47, L197-198; contracts/settings-vocabulary.md:L132, L166; spec.md:L478-480 (FR-030) | The FR-030 location rule covers an observation `location` "in an inventory or test result". The fixtures pin only the inventory case (`result-inventory-location-without-edit-path`) and the snapshot `device` case. A testTool result that carries a `location` under capabilities without `tools.edit-path` has no fixture. | Add `result-test-location-without-edit-path` (capabilities `dashboard`, or a set with `tools.test` and without `tools.edit-path`; `malformed-answer`). |
| I1 | Inconsistency | LOW | plan.md:L74 (Scale/Scope); contracts/settings-vocabulary.md:L123-133 | The plan says "around 95 fixtures". The contract minimum list now names 107 (7 + 11 + 15 + 8 + 24 + 10 + 6 + 14 + 12), after the C4 and I2 additions. | Update the plan's count, or drop the number. |
| I2 | Inconsistency | LOW | tasks.md:L73 (T001 "Needs: none"), L463 (Dependencies) | The Dependencies section says "T002 to T006 are independent files ([P]), then T001's README check and T007". T001 needs nothing, and it contains no "README check". The README parse is T019 in phase 3. A reader cannot tell whether T001 must wait for T002 to T006. | Change it to "T001 to T006 are independent (T002 to T006 [P]), then T007", or give T001 a real dependency. |
| C3 | Coverage | LOW | tasks.md:L438-442 (T036); constitution VIII | T036 has the implementer show, with a throwaway probe that is not committed, that a production shell file importing either new boundary pattern fails lint. It does not ask for the probe's output to be recorded in the phase evidence. Constitution VIII judges acceptance on evidence recorded in the repository. | Add to T036 or T037: record the redacted lint output of the probe in the phase 4 evidence. |
| U2 | Underspecification | LOW | data-model.md:L90 (PreferencesSnapshot.project); spec.md:L401-402 (FR-025) | FR-025 makes a project identity a non-empty string, and RequestEnvelope.projectId says "empty or not a string → `invalid-value`". `PreferencesSnapshot.project.projectId` has no stated rule (required, non-empty), and no snapshot fixture pins an empty or missing `projectId`. | State the rule in data-model § PreferencesSnapshot (`projectId` required, non-empty string, else `invalid-value`) and add a `snapshot-project-empty-id` fixture. |
| U3 | Underspecification | LOW | spec.md:L530-531 (SC-003); plan.md:L389-390; quickstart.md:L64-68; tasks.md:L443-445 (T037) | SC-003 says "every pre-existing shell test passes unchanged". The mission-shell browser `unit` project is dormant (#69), so the evidence covers the logic tests only, plus a structural argument ("no mount path calls the new members"). The plan and T037 report this honestly, as constitution VIII requires, but the criterion as written cannot be fully evidenced. | No action needed before implementation. Optionally narrow SC-003 to the runnable suites, which needs the operator because the spec is approved, or keep the "not run (#69)" note in the PR evidence. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 contract-home | Yes | T001-T007 | `contracts/studio/settings/`, sibling of vendored material |
| FR-002 both-runtime-types | Yes | T012-T016, T021-T024 | |
| FR-003 shared-fixtures | Yes | T002-T008, T018 | |
| FR-004 named-fixtures | Yes | T002-T008, T018 | amended wording now satisfiable; availability coverage asserted by both harnesses |
| FR-005 reject-unknown-fields | Yes | T012-T016, T022 | |
| FR-006 offline-parity-and-control | Yes | T009, T017, T018, T025 | manual runtime control in T025 |
| FR-007 fixtures-testing-only | Yes | T029, T035, T036 | |
| FR-008 capability-names | Yes | T002, T013, T022 | |
| FR-009 host-label-not-authority | Yes | T013, T023, T030, T034 | CapabilitySet content unclear (U1) |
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
| FR-021 snapshot-scopes | Yes | T004, T015, T022 | |
| FR-022 field-ownership | Yes | T001, T004, T015, T019 | |
| FR-023 device-only-override | Yes | T004, T015 | |
| FR-024 patch-validation | Yes | T004, T015, T022 | |
| FR-025 request-envelope | Yes | T005, T016, T033 | |
| FR-026 late-result-helper | Yes | T028, T033 | |
| FR-027 intents | Yes | T001, T005, T016, T022 | |
| FR-028 entry-points | Yes | T027, T032, T034 | |
| FR-029 result-document | Yes | T005, T016, T024 | accepted outcomes thinly pinned (C1) |
| FR-030 capability-enforcement | Yes | T005, T016, T024, T027, T034 | test-result location case unpinned (C2) |
| FR-031 consumer-fit | Yes | T030, T035, T037 | |
| SC-001 fixture-agreement | Yes | T008, T018, T025 | |
| SC-002 controls-fail | Yes | T009, T018, T025 | |
| SC-003 older-host-unchanged | Yes | T030, T037 | logic suites only (U3) |
| SC-004 dashboard-clean | Yes | T009, T018 | |
| SC-005 offline-pass | Yes | T017, T025, T037 | quickstart § 5 evidence |
| SC-006 consumer-rows-tested | Yes | T037 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| CapabilityDocument.schemaVersion | data-model.md:L21 | T012 | cited; numeric-value rule matches |
| CapabilityDocument.capabilities | data-model.md:L22 | T013 | cited; T002 dashboard set matches L30 |
| CapabilityDocument.hostLabel | data-model.md:L23 | T013 | cited; canonical and decoded treatment unspecified, no fixture (U1) |
| ToolObservation.tool / .purpose / .kind / .requirement | data-model.md:L37-40 | T014 | cited; mismatch fixtures in the contract list |
| ToolObservation.source / .version / .requiredVersion / .availability / .reason / .lastCheckedAt / .location / .actions | data-model.md:L41-48 | T014 | cited |
| ToolInventory.schemaVersion / .scan / .lastCompletedScanAt / .tools | data-model.md:L75-78 | T012, T014 | cited; duplicate-row rule matches |
| PreferencesSnapshot.schemaVersion / .application / .device / .project | data-model.md:L87-90 | T012, T015 | cited; `project.projectId` rule unstated (U2) |
| PreferencesPatch.schemaVersion / .scope / .projectId / .set / .reset | data-model.md:L124-128 | T012, T015 | cited; D10 rules restated without contradiction |
| RequestEnvelope.requestId / .projectId | data-model.md:L145-146 | T016 | cited |
| TestToolRequest.tool / .candidate | data-model.md:L159 | T016 | cited |
| BrowseRequest.tool | data-model.md:L160 | T016 | cited |
| SettingsResult.schemaVersion / .requestId / .projectId / .outcome | data-model.md:L166-169 | T012, T016 | cited; `.outcome` value rules thinly pinned (C1) |

No unresolved field citation. No task restates a field constraint that contradicts data-model.md (T015 and T016
restate D10 and D7 rules consistently).

**Constitution Alignment Issues:** None.

- I and II: no I/O in `packages/*/src`; fixture JSON is reached only through `./testing`; settings runtime code is
  outside the layering-restricted folders; no responsibility crosses a boundary.
- III: both runtimes change in the same mission and share one fixture set. C1, C2 and U1 are gaps in how
  completely the wire format is pinned, not conflicts with the principle.
- VI: `studio-` intents; existing package names left for the rename PR.
- VII: synthetic fixture data.
- VIII: scaffold, then a tests-only red commit, then green. Rust red tests are in `tests/`. Phase 1 is
  `tdd-exempt` kind `no-behaviour` and adds no behaviour.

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

- No CRITICAL or HIGH issues. `/speckit-implement` may proceed.
- MEDIUM, recommended before phase 1 (fixtures are cheapest to add before the harnesses exist):
  - C1: extend the contract § Minimum fixture names Result group with accepted outcomes per entry point and the
    apply-value and browse-location rules. Edit `contracts/settings-vocabulary.md` by hand; T005 already writes
    the whole group.
  - U1: settle `hostLabel` in data-model § CapabilityDocument (kept or dropped by the canonical form and the
    decoded set) and add two capability fixtures.
- LOW, fold into the same edit if convenient:
  - C2 and U2: one result fixture and one snapshot fixture, plus the `project.projectId` rule.
  - I1: the plan's fixture count.
  - I2: tasks.md Dependencies wording.
  - C3: record the T036 probe output.
  - U3: needs nothing now; keep the "not run (#69)" note in the evidence.
- After any edit to these artifacts, rerun `/speckit-squad-analyze`: the `input_digest` above makes this report
  stale.
