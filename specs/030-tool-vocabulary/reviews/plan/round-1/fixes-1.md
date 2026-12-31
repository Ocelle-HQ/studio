# Squad round 1: fixes 1

Confirmed `fix` rows applied and the operator's fork decisions from `refute.md` (commit 08e7b8ef) carried out.
Duplicates and the refuted row are covered by their primary rows. Open question OQ-1 (plan § Open questions for
the operator) arises from PLAN-SECURITY-1-001 = a and is left to the operator.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-ARCHITECTURE-1-001 | fixed | plan Technical Context, D6, Consumer surface, Phase 3; research R4; contract intro |
| PLAN-ARCHITECTURE-1-002 | decided: (a) | plan Constitution Check II, Constraints, D12 (`src/settings/host-settings.ts`, host.ts header), Project Structure, Phase 4; spec FR-028, Assumptions; contract § Entry points |
| PLAN-ARCHITECTURE-1-003 | fixed | plan Constraints, D6, D12, Phases 3 and 4; quickstart § 2 |
| PLAN-ARCHITECTURE-1-004 | decided: (a) | plan D12 (`src/shell.ts` re-exports, `settings-surface.test.ts`), Consumer surface, Project Structure, Phase 4; contract intro |
| PLAN-ARCHITECTURE-1-005 | fixed | plan D12 fixture boundary, Project Structure, Phase 4 (`eslint.config.mjs`) |
| PLAN-ARCHITECTURE-1-006 | decided: (a) | plan D5, D6, D7, Phases 2 and 3; data-model § SettingsResult (result validator, host code list); contract § Fixture format (`result:*` input and `expect.outcome`) |
| PLAN-ARCHITECTURE-1-007 | fixed | plan Technical Context, Phase 3; quickstart § 2 (mission-shell typecheck plus scoped tsc; mission-ui typecheck not run) |
| PLAN-ARCHITECTURE-1-008 | fixed | plan D5, D14; quickstart § 1 |
| PLAN-CONTRACT-1-002 | fixed | data-model § RequestEnvelope, § Host requests; plan D9, D12; contract § Documents, § Fixture format, minimum fixtures (envelope and requests, `result-test-tool-mismatch`) |
| PLAN-CONTRACT-1-004 | fixed | contract § Decode order steps 2 and 5, minimum fixtures; data-model intro; plan D3 |
| PLAN-CONTRACT-1-005 | fixed | data-model § PreferencesSnapshot (unknown-field, `application` optional, empty objects omitted); contract § Canonical form, minimum fixtures |
| PLAN-CONTRACT-1-006 | fixed | plan D11 (`offerWith` dropped, strict harness); contract § Fixture format |
| PLAN-CONTRACT-1-007 | fixed | data-model intro and CapabilityDocument; contract § Documents, § Canonical form, fixture `capabilities-schema-version-float`; plan D3, D4 |
| PLAN-CONTRACT-1-008 | fixed | plan D7; data-model § PreferencesSnapshot result rules; contract § Entry points step 5, fixture `result-snapshot-project-missing` |
| PLAN-CONTRACT-1-009 | fixed | research R6; contract § Decode order step 3, fixtures `first-error-unknown-astral`, `patch-unknown-keys-astral`; plan D3 |
| PLAN-CORRECTNESS-1-003 | fixed | contract § Decode order step 1; data-model § PreferencesPatch; spec FR-024 (non-string scope); plan D10; fixtures `patch-set-wrong-type`, `patch-scope-not-string`, `patch-project-id-missing` |
| PLAN-CORRECTNESS-1-004 | fixed | plan D7; data-model § SettingsResult; contract § Entry points step 5, fixture `result-read-cancelled` |
| PLAN-CORRECTNESS-1-006 | fixed | plan Phases 2 and 3 (FR-020, SC-004, `dashboard-fixtures-carry-no-paths-or-mutations`); quickstart § 1 |
| PLAN-CORRECTNESS-1-007 | decided: (b) | plan D8, D9, D12 signatures; data-model § PatchDetail; contract § Entry points step 3, § Intents; spec FR-027, Edge Cases, US5 scenario 12 |
| PLAN-CORRECTNESS-1-008 | fixed | data-model § Late-result helper state; plan D12, Consumer surface (failure outcome in the duplicate-answer test) |
| PLAN-SECURITY-1-001 | decided: (a) | spec FR-029, FR-030, US5 scenario 10; contract § Host enforcement, § Entry points, fixtures `result-test-not-permitted`, `result-apply-not-permitted`; data-model § SettingsResult; plan D7, D8, Constitution Check II, OQ-1 |
| PLAN-SECURITY-1-002 | fixed | contract § Absolute location ("Use of a location") |
| PLAN-SECURITY-1-003 | decided: (a) | spec FR-030, US5 scenario 11; data-model § ToolObservation, § PreferencesSnapshot, § SettingsResult; contract § Host enforcement, fixtures `result-inventory-location-without-edit-path`, `result-snapshot-device-without-edit-path`; plan D7 |
| PLAN-SVELTE-1-004 | fixed | plan D12 signatures; contract § Entry points table |
| PLAN-TESTABILITY-1-003 | fixed | contract minimum fixtures "First error (multi-defect)"; plan D3 |
| PLAN-TESTABILITY-1-004 | fixed | plan D12 fixture boundary (positive control, guard), Phase 4 red set, Constitution Check VIII; quickstart § 2 |
| PLAN-TESTABILITY-1-005 | fixed | plan D12 (mount half structural, `settings-surface.test.ts`), Phase 4; quickstart § 2 (SC-003 evidence) |
| PLAN-TESTABILITY-1-007 | fixed | plan Consumer surface row 1; quickstart § 2 |
| PLAN-TESTABILITY-1-008 | fixed | plan D1, Phase 3; contract intro |
