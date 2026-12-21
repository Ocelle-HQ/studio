---
check: 3
verdict: clean
input_digest: sha256:d8ee29a533320f62416f0c4dbe07a58b93ec643c70a0a300a64269f94970ca21
---

# Spec check 3

All three findings of check 2 are resolved as `check-2-fixes.md` says. SPEC-2-01: FR-001, FR-003 and FR-004 now map
an unresolved module or package (package or relative) to 2 wherever it is located, also in a mission-shell
`*.test.ts` file; US1 scenario 7, US2 intro and scenario 7, the overlay and unresolved-module Edge Cases, SC-005 and
open question 2 say the same. SPEC-2-02: FR-008 and Edge Cases cover the other files under `tooling/speckit/test/**`
by the Node suite. SPEC-2-03: SC-005 requires the `unit`-project test to assert the log line. No
`[NEEDS CLARIFICATION]` marker is left. FR-004's treatment of warnings matches the package's `typecheck` script
(`svelte-check --fail-on-warnings`) that CI's "Gate: mission-shell" runs. No conflict with the constitution was found.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-3-01 | note | spec.md FR-004, US1 scenarios 2 and 7, open question 2 | The boundary of "unresolved module or package" is not spelled out for a module that resolves but lacks a named export (TypeScript "Module has no exported member", or "Cannot find name" for a type the phase has not written). Read literally these are not unresolved modules, so a type test on base that imports a not-yet-written export from an existing module is exit 1 (red), which is the intended type-test case; only a missing module or package is exit 2. The reading is consistent, but the plan's mapping and its SC-005 tests should pin which diagnostics count as unresolved. | None for the spec; the plan lists the diagnostics mapped to 2 and adds a tooling test for a missing export from an existing module (exit 1). |
| SPEC-3-02 | note | spec.md Context table line 40 | The row names a container path (`/opt/pw-browsers`). It is not a home, user or temporary path, so constitution VII is not breached and the hygiene rules do not flag it, but it describes one cloud environment's layout in a public document. | Optional: say "the shared browser cache" without the path. |
