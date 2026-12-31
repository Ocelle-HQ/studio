# Specification Quality Checklist: Story test suites for apps/* and the desktop cargo legs

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-31
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs) — see note 1
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders — see note 1
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain — see note 3
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details) — see note 1
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification — see note 1

## Notes

1. The feature is the flow's own test tooling; its users are the flow's roles. Tool names (vitest, cargo, the
   typecheck, `xvfb-run`, webkit2gtk) are the subject of the requirements, as in spec 014, not implementation
   choices. The mechanism of the phase opt-in record (FR-010) and the exact leg names are left to the plan.
2. The opt-in mechanism, ownership of the shared fixtures directories and the absent-package rule (FR-012) are the
   design points the spec check and plan squad should test hardest.
3. Spec fix 1 (check 1) left one `[NEEDS CLARIFICATION]` in FR-008. Spec fix 2 replaced it with the operator's
   answer to SPEC-2-01 (2026-12-31): the cargo suite's scope is every member except those only an opt-in leg runs
   (`studio-desktop`), whatever `default-members` says. No marker remains. The operator's answer to SPEC-2-01b
   (2026-12-31, option c) refines it: `studio-desktop` is outside the scope (leg-only) only once it depends on `tauri`
   or `apps/desktop/package.json` exists; until then the cargo suite tests it with no opt-in. SC-003 now holds with
   no intended change on `main`. The operator's answer to SPEC-2-01c (2026-12-31, option b) names the tree that
   decides: the phase HEAD's for every run of a flow phase, the worktree's own in a hand run (note 7).
4. Spec fix 1 also defined the problem entry as svelte-check's existing string shape (FR-013, closed list of causes),
   the shared-input rule for absent packages (FR-019, narrowing 014 US3-10), the absent-package rule's quantifier
   (FR-012) and the cargo outcome for desktop-crate changes outside the scope (FR-008, US4 scenarios 3-5).
5. Spec fix 2 (check 2) also made `apps/desktop/ipc-fixtures/**` an input of `studio-desktop` (FR-007, FR-008, US4
   scenario 4), added FR-020 for files only the `e2e-faults` leg compiles (US4 scenario 9; recognition left to the
   plan), counted FR-007 selection as an owned path for FR-019, aligned FR-002's causes of 2 with FR-013, and fixed
   US1 scenario 3 (a test-located type error is 1, new US1 scenario 9). 016's crate is named `studio-workspace-check`.
6. The SPEC-2-01b pass renumbered User Story 4: new scenario 2 (the two leg-only conditions); old scenarios 2-10 are
   now 3-11, and scenarios 4-6 are conditioned on a leg-only `studio-desktop`. Key Entities gained "Leg-only member".
7. The SPEC-2-01c pass (FR-008, FR-009) judges leg-only on the phase HEAD's tree for every run of a flow phase, so
   every worktree of the phase runs the same suites and legs; the `studio-desktop` leg skips `build:minimal` and the
   webkit2gtk check where the worktree's own tree is not yet leg-only; the plan confirms that 014 FR-016 covers
   compile errors from the `tauri` dependency missing on base, or states that it does not. User Story 4 gained
   scenarios 12-14 (appended, so earlier numbers are unchanged); the per-worktree edge case and the "Leg-only member"
   entity were rewritten.
8. The SPEC-2-01d and SPEC-2-01e pass (operator, 2026-12-31, option a each): the reverse case (phase HEAD not
   leg-only, some worktree leg-only) fails closed and is documented, such a phase needing its own decision or
   `tdd-exempt.md` (FR-008, User Story 4 scenario 15, Edge Cases); the `e2e-faults` leg mirrors the `studio-desktop`
   leg's skip of `build:minimal` and the webkit2gtk check and still requires `xvfb-run` (FR-009, User Story 4
   scenario 16). Scenarios are appended, so earlier numbers are unchanged.
9. The same pass re-pinned 016 at `ddae5e08` and 017 at `9ce6ee97` and states 017 T001's four named requirements
   explicitly: no 2 for zero integration tests when no integration test file exists, in every run T001 (c2) lists,
   the package absent included (FR-004, User Story 3 scenarios 3 and 6; a file that collects zero tests stays 2,
   scenario 7); an owner of `apps/dashboard/fixtures/*.json` selecting `cargo` and `dashboard-web` (FR-007);
   `test_pathspec` matching `apps/dashboard/web/test/integration/launcher.ts` (FR-006). FR-011 covers files a
   scaffold adds, not only modules (T001 (a)). Context records that 016 and 017 call this work "op 034", that 017 no
   longer depends on 016, and that 016's "default-members scope" wording is superseded by FR-008.
