# Specification Quality Checklist: Watering Rota

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2027-01-01
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs) — the spec talks about days, slots and members only
- [x] Focused on user value and business needs — every story starts from what a member needs to do
- [x] Written for non-technical stakeholders — a garden committee can read it without help
- [x] All mandatory sections completed — scenarios, requirements, success criteria and assumptions are filled in

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain — none were needed; the defaults are in Assumptions
- [x] Requirements are testable and unambiguous — FR-001 to FR-006 each name one observable rule
- [x] Success criteria are measurable — SC-001 to SC-003 give a time, a share and a count
- [x] Success criteria are technology-agnostic (no implementation details) — they speak of minutes and days, not systems
- [x] All acceptance scenarios are defined — each story has Given/When/Then scenarios
- [x] Edge cases are identified — past weeks, double bookings and leaving members
- [x] Scope is clearly bounded — two weeks ahead, one slot per day
- [x] Dependencies and assumptions identified — the member list is assumed to exist

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria — each FR maps to a scenario of User Story 1, 2 or 3
- [x] User scenarios cover primary flows — booking, viewing and cancelling
- [x] Feature meets measurable outcomes defined in Success Criteria — SC-002 follows from booking and viewing
- [x] No implementation details leak into specification — checked again after the last edit

## Notes

- Items marked incomplete require spec updates before `/speckit.clarify` or `/speckit.plan`
