---
check: 2
verdict: issues
input_digest: sha256:d731a6dc8abdfa8df140be839cdaa9940fd32160bfb915574c69308ab4ebf831
---

# Spec check 2

Earlier check: SPEC-1-02 to SPEC-1-06 are resolved as `check-1-fixes.md` says. SPEC-1-02: FR-018 extends spec 014
FR-018 to the three browser projects, FR-017 condition 1 names node/contract, every vitest project and svelte-check
TS2307, and US7 scenario 5, US8, SC-003 and SC-006 carry the scenarios and fixtures. SPEC-1-01 is resolved in
substance: FR-012, US5 scenarios 5-6, SC-003 and FR-014 state option b concretely and no `[NEEDS CLARIFICATION]`
remains. One part of its fix is missing (SPEC-2-01). The constitution check found no conflict. FR-012's source-only
rule logs "browser projects not selected" with the reason, so a check that did not run is reported as not run (VIII).
The view-state, theme, width and keyboard edge cases do not apply to a flow-tooling spec.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | operator | spec.md Context (line 54-56), US8 (line 259), FR-012 (line 365-366), FR-017 condition 1 (line 391), FR-018 (line 421-422) | The fix for SPEC-1-01 was "Record the answer and the operator's id in FR-012". FR-012, FR-017, FR-018 and US8 record the answers R1 = b and SPEC-1-02 = a only as "relayed by the orchestrator", with no operator id. Constitution VIII requires operator decisions with the operator's id, and the id exists (triage 032 `decided_by`). Spec 010 records a relayed answer with the id. The check cannot confirm that a relayed answer came from the operator. | The operator confirms that R1 = option b and SPEC-1-02 = option a are their decisions. The spec then records each one with the operator id, in the same form as triage 032's `decided_by`. |
| SPEC-2-02 | note | spec.md FR-008 (line 343-348) vs FR-012 (line 361-362), US5 | FR-012 selects mission-shell `unit` for "mission-shell test files and test helpers outside `test/logic/`". FR-008 maps only "mission-shell test files outside `test/logic/`" to the `unit` project. US5 has a helper scenario for mission-ui (scenario 2) but none for mission-shell. So a mission-shell `unit` helper change can be read either way. | Name mission-shell test helpers outside `test/logic/` in FR-008 as well, and add a US5 or SC-003 case for a mission-shell helper change. |
| SPEC-2-03 | note | spec.md US2 scenario 2 (line 103-104) | "every mission-shell `*.test.ts` is run by `logic` or `unit`" contradicts FR-012 when read literally. A source-only mission-shell phase does not select `unit`, so its `unit` files are not run. | Say "is mapped to `logic` or `unit`", or cross-reference FR-012's not-selected case. |
| SPEC-2-04 | note | spec.md SC-004 (line 456-457) vs FR-013 (line 367-369), US6 | SC-004 gives a budget for the mission-shell suite (under 60 s). FR-013 and US6 measure only mission-ui (browser start, `unit`, `perf`) and a mission-ui `tdd-check`. SC-004 passes on what FR-013 records, so the mission-shell budget is never measured or reported. | Add the mission-shell suite (with `unit`) to FR-013's measurements, or drop its budget from SC-004. |
| SPEC-2-05 | note | spec.md SC-006 (line 460-464) vs FR-017 (line 399-400), US7 scenario 5 | FR-017 lists "a child-process error" as a refusal, but SC-006 gives it no fixture. US7 scenario 5 says the refusals hold "for each of these tools", while SC-006 lists each refused case once with no tool named. | Add a child-process-error fixture to SC-006, and say whether each refused case needs one fixture overall or one per error source. |
