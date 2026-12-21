# Specification Quality Checklist: Hygiene exception for the operator id in flow records

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-21
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- The users are maintainers and agents of the flow, and the feature is a hygiene-gate rule, so the spec names files,
  path rules and the gate's commands: they are the behaviour being specified, not implementation choices. The rule's
  internal structure is left to the plan.
- The id is never spelled out; it is referred to as "the id".
- Check 1 fixes: plants (b) and (c) sit under a triage-style numbered `ops/` directory that matches the FR-002 record
  rule, with a control test (User Story 4 scenario 3); committed symlinks at record paths fail through the existing
  `symlink` rule (FR-014) and untracked links are a stated local-only gap; the secrets assumption records the operator
  answer.
- Check 2 fixes: SC-004 is scoped like FR-007, so the bare id in the lane's own allowed record files does not fail it;
  FR-008 and SC-005 cover every existing single-allowed-entry test, which the plan names. Plant directory creation and
  removal (check 2 note) is left to the plan.
