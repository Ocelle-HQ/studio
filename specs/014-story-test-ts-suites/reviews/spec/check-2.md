---
check: 2
verdict: issues
input_digest: sha256:b9a3474dd65fae33191139ad7b473a32f726250983c45facd09549e42f45d68f
---

# Spec check 2

All twelve findings of check 1 are resolved as `check-1-fixes.md` says: FR-012 and US2 scenarios 5-6 (SPEC-1-01),
FR-002, US1 scenario 6, SC-001 and the Appendix (SPEC-1-02), FR-008 and US3 scenario 5 (SPEC-1-03), US3 scenario 6
(SPEC-1-04), the `test_pathspec` binding (SPEC-1-05), owned path sets (SPEC-1-06), the US3 1/2 split (SPEC-1-07),
the follow-up in Assumptions (SPEC-1-08), the measurements note (SPEC-1-09), FR-007 (SPEC-1-10), US4 and FR-010
(SPEC-1-11), and the lockfile overlay edge case (SPEC-1-12). No `[NEEDS CLARIFICATION]` marker is left.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | blocking | spec.md FR-004 (lines 200-202) vs FR-001 (lines 187-190), US2 title and intro (lines 84-88), Edge Cases line 170-173 | FR-001 says a missing package makes a suite unusable (2), and US2 says a missing package "never reads as red". FR-004 maps a svelte-check result to 1 whenever every diagnostic is located in a mission-shell `*.test.ts` file. An unresolved import (TS2307 "Cannot find module") is reported at the importing line, so a test file that imports a package the worktree lacks gives exit 1 under FR-004 and 2 under FR-001. For a `unit`-project test file svelte-check is the only judge (FR-002), so the false red is reachable: for example, the base overlay of a phase that adds a dependency (Edge Cases) would read as red. The spec also does not say whether an unresolved *relative* module in a red type test (a module the phase has not written yet) is red or unusable; FR-003 makes the same import error 2 in vitest. | State in FR-004 that a diagnostic reporting an unresolved module or package maps to 2 even when it is located in a test file (or state the rule that separates the two cases), add an acceptance scenario for it, and add it to the SC-005 list. |
| SPEC-2-02 | note | spec.md FR-008 (lines 224-228); `.specify/extensions/story/story-config.yml` `test_pathspec` | `test_pathspec` also lists `tooling/speckit/test/**`. FR-008's covered and not-covered lists leave it out. Today every tracked file there is a `*.test.mjs` (Node suite), but a fixture or helper added there would be a "test file" that no suite runs, so the run would exit 2. | Name `tooling/speckit/test/**` in FR-008 and say whether its non-`*.test.mjs` files are covered (for example by the Node suite that runs the tests using them) or exit 2. |
| SPEC-2-03 | note | spec.md US1 scenario 6 (lines 77-80), FR-002; constitution VIII ("A check that did not run is reported as not run, never as a pass") | A changed `unit`-project test file whose runtime assertions did not run can end in exit 0 at HEAD. This does not conflict with VIII as written: the log must state that the runtime assertions did not run, the operator decided it (SPEC-1-02, answer A), and a phase whose only red tests are `unit` runtime tests cannot pass `tdd-check` because base with the tests overlaid also gives 0. Recorded so the plan keeps the log line a tested output (SC-005), not optional text. | None for the spec; the plan's test for the `unit` case asserts the log line. |
