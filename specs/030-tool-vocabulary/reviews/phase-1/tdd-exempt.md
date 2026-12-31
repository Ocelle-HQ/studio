---
kind: no-behaviour
reason: Phase 1 (T001 to T007) publishes data and documentation only, the contract document contracts/studio/settings/README.md and the JSON fixture set contracts/studio/settings/fixtures/*.json; no code reads them yet, so no test can observe a behaviour change in this phase. The fixtures are pinned by the strict parity harnesses of phase 2 (Rust, crates/studio-core/tests/settings_parity.rs) and phase 3 (TypeScript, packages/mission-shell/test/logic/settings-parity.test.ts), which enumerate this directory and are written red first in their own phases.
---

# Phase 1: TDD exemption (no-behaviour)

Phase 1 adds the published contract and the fixture set under `contracts/studio/settings/` (plan D1). Nothing
imports, decodes or loads them in this phase: the Rust decoders come in phase 2, the TypeScript decoders in phase 3,
and the fixture host in phase 4. Every changed path outside the feature records is either `README.md` or a JSON data
file under `contracts/studio/settings/fixtures/`.

What this phase checks instead (T007, recorded in `evidence.md` of this phase):

- every fixture file is strict JSON with only the § Fixture format keys and a `name` equal to its stem;
- the stems cover the README's minimum list, and the valid inventory fixtures together hold a row of each of the
  five availabilities (FR-004);
- `pnpm contract:check` and `npm run hygiene` pass.

The operator-stated rule U2 (`PreferencesSnapshot.project.projectId` non-empty, else `invalid-value`) is stated in
the README and pinned by `snapshot-project-empty-id`; its decoders, and the tests that run that fixture, come in
phases 2 and 3.
