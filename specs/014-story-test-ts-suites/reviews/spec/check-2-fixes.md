# Spec check 2: fixes

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-2-01 | fixed (a diagnostic or error reporting an unresolved module or package, package or relative, is exit 2 wherever located, also in a mission-shell `*.test.ts` file; the same import is 2 in svelte-check and vitest; a red test needing a new module gets it from the phase's scaffold commit, as the story flow already provides) | spec.md FR-001, FR-003, FR-004, US1 scenarios 2 and 7, US2 intro and scenario 7, Edge Cases (overlay bullet and new unresolved-module bullet), SC-005, open question 2; checklist |
| SPEC-2-02 | fixed (non-`*.test.mjs` files under `tooling/speckit/test/**` are test files covered by the Node suite, which runs the tests that use them; `tooling/speckit/**` is a shared input that selects all suites anyway) | spec.md FR-008, Edge Cases; checklist |
| SPEC-2-03 | fixed (no spec conflict; SC-005 now requires the `unit`-project test to assert the log line that runtime assertions did not run, not only the exit code) | spec.md SC-005; checklist |
