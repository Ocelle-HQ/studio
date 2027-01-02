---
check: 4
verdict: clean
input_digest: sha256:ee4736ebd367e8b74a78b36f9038ef071cf615595ea9b7161255be9b526e2657
---

# Spec check 4

This check is one past the cap of 3 (`tooling/speckit/governance/bounds.json`, `spec_checks`). The operator approved
it at the gate "spec-check-beyond-cap approve" (`approvals.md`, row of 2026-12-30T21:42:16Z, human:MOES-Media,
recorded in commit d488e0d8). It checks the spec as the plan squad amended it in rounds 1 and 2 (commits d82ca3e7 and
391d1e5a) after check 3 (a12b08ec).

Earlier check: check 3 had no finding. Its resolutions of check 2 still hold in the amended text. US2 scenario 2
(line 152-155) still says "mapped" and points to FR-012. FR-013 (line 491-497) still measures the mission-shell suite
with `unit` selected. SC-006 (line 606-614) keeps the child-process-error fixture and the one-fixture-per-refused-case
rule. FR-008 (line 445-458) keeps the mission-shell helper mapping outside `test/logic/`.

New check of the amendments:

- Every amendment is recorded with the operator's id: D-1, D-2, PLAN-ARCHITECTURE-1-006, PLAN-DOCS-HYGIENE-1-002 and
  #203 in the Context (line 67-89), and PLAN-ARCHITECTURE-2-002 and 2-004 in the Context (line 91-105). Each is also
  recorded at FR-008, FR-012, FR-018 and US4 scenario 1. That meets constitution VIII.
- The transition flag (D-1) reads the same in the Context (line 70-75), FR-012 (line 482-490) and US5 scenarios 9-11.
  The flag-off case is covered by US5 scenarios 1 and 5. Shared input only never selects a browser project, flag on
  or off: FR-012 line 487-489, US5 scenarios 4 and 11. The flag-on selection does not collide with the shared-input
  rule. Spec 014's shared inputs are root files and `tooling/speckit/**` (spec 014 US5 scenario 3), so none lies under
  `packages/mission-ui/**`, `packages/mission-shell/**` or `vendor/ocelle/**`.
- The gate self-tests (D-2, PLAN-ARCHITECTURE-2-002) are bounded the same way in FR-008 (line 451-457) and FR-018
  condition 1 (line 538-542). Both use the files `gates/vitest.config.ts` includes, which is `gates/*.selftest.ts`
  today. That config sets the repository root as vite's root, as the spec says. FR-018 condition 4 (line 547-550)
  states how the browser-start part applies to them. US8 scenario 6 and SC-003 give them an accepted fixture.
  US8 scenario 4 and the shared refused list in SC-003 give them refused fixtures.
- The measured facts (PLAN-DOCS-HYGIENE-1-002) agree in the Context (line 48-51), US4 (line 191-194, scenario 1),
  FR-006 (line 440-442), SC-002 (line 577-579) and the Assumptions (line 624-625). Every file that fails to load is 2.
  A file that loads may pass. The suite stays 2.
- No `[NEEDS CLARIFICATION]` remains. No vague word is left without a measure. Every new FR and SC can be shown false
  by a fixture or a committed record.
- No constitution conflict: FR-007 still bars any stand-in. Source-only, shared-input-only and gate-self-tests-not-run
  cases are all logged, never silent (VIII). FR-016 leaves the CI gate untouched. 031 flipping the one flag line is an
  operator decision, recorded with the operator's id.
- The view-state, theme, width and keyboard edge cases do not apply to a flow-tooling spec.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-4-01 | note | spec.md SC-003 (line 591-594); Context (line 100-102) | The runner checks added by PLAN-ARCHITECTURE-2-004 appear only in a success criterion. No FR requires them and no story shows them. They also use terms the spec never defines: "the flow's browser variables", "a required browser package named in neither variable", "the node-files filter". plan.md D5 defines them (`STORY_TEST_BROWSER`, `STORY_TEST_BROWSER_SKIPPED`, `STORY_TEST_NODE_FILES`), so planning does not build the wrong thing. But the spec cannot be tested from its own text alone. | Name the checks in an FR (for example next to FR-010 or FR-011) and describe the variables by role. Or point SC-003 to the suites contract that names them. |
| SPEC-4-02 | note | spec.md Context (line 37-38) vs D-1 (line 74-75) | Line 38 still says "031 itself changes no tooling". D-1 says the operator accepts that 031 changes the transition-flag line. A reader of line 38 alone gets the old rule. | Add "except the transition-flag line (D-1)" at line 38. |
| SPEC-4-03 | note | spec.md FR-008 (line 453-454); US5 scenario 12; SC-003 (line 590-591) | FR-008 requires that a phase with no `gates/**` change does not run the gate self-tests, and that the log says so. No US5 scenario or SC-003 case covers this not-run log line. SC-003 covers only scenario 12, the case where `gates/**` changes. | Add the no-`gates/**` case, with its log line, to US5 scenario 12 or to SC-003. |
| SPEC-4-04 | note | spec.md US6 "Why this priority" (line 291-292) | "N + 3 worktrees (each red commit, base, scaffold and HEAD)" holds only for a phase with a scaffold. FR-018 condition 3 treats the scaffold as optional, and without one the count is N + 2. | Say "N + 3 with a scaffold, N + 2 without". |
| SPEC-4-05 | note | spec.md FR-013 (line 496); US6 scenario 2; SC-004 (line 602-603) | Until #203 lands, mission-shell's `unit` project does not start on the real tree (Context line 52-54). FR-013's lower-bound clause covers files that "fail to load", not a project that fails to start. So it is unclear how the mission-shell figure is recorded and reported against SC-004's 60 s budget. SC-004 can still pass, because it requires recording and reporting, not meeting the budget. | State that the mission-shell figure is recorded as a failed start (#203) and reported at the phase gate as not yet measurable against the budget. |
| SPEC-4-06 | note | spec.md Key Entities (line 561-568) | Key Entities do not mention the transition flag or the gate self-tests, although FR-008 and FR-012 now depend on them. | Add a "Transition flag" entity, and add the gate self-tests to "Selection". |
