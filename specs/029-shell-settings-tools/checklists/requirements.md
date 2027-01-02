# Specification Quality Checklist: Settings navigation and the External tools screen

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-30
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

- This is a contributor-facing UI mission in an existing codebase. The spec names the existing frame, package, the
  030 contract surface (spec, plan and contract as approved at `ec3df333`) and the repository checks
  it must keep green, because those are the boundary the triage set (fixture host only, no contract additions). It
  names no new technology choice; those are plan decisions.
- Defaults chosen instead of clarification markers (in Assumptions, for the spec check to challenge): the `/settings`
  route prefix, the in-development switch as a shell option, the section-to-capability mapping, and the Diagnostics
  link following the in-development switch and the Diagnostics section offer.
- Operator answer recorded: SPEC-1-08 = C, no setup guidance link in this mission (FR-016, FR-039).
- Check 1 fixes: data flow after apply and reset (FR-023, FR-035), the test candidate check (FR-021, FR-037), rescan
  and inventory ordering (FR-036), view states and failure presentation (FR-013, FR-015, FR-038), the close controls
  and return point (FR-031, FR-032), route resolution before capabilities (FR-033), and one device-scope patch at a
  time (FR-040, from 030's shared late-result subject).
- Operator answer recorded: SPEC-2-03 = A, Apply only after a successful Test connection of that exact draft; any
  edit disables it again, and it is unavailable while a test is pending (FR-018, FR-023, US4 AS12, Edge Cases). This
  closes the Edge Case check 1 left to the plan.
- Check 2 fixes: one row per inventory row, no placeholder for a tool the inventory leaves out (FR-014, US3 AS9,
  SC-006); the route's tool only sets the row expanded on arrival, and a route change within External tools is not an
  entry (FR-041, FR-035, US2 AS3, AS8); the Settings action follows the section offer (FR-008); a stable "Settings"
  toggle and "Back to missions" / "Back to projects" (FR-031); the initial row mode (FR-018, US4 AS13); empty and
  relative drafts (Edge Cases); dormant story and visual gates (Assumptions).
- 030 reference moved to `ec3df333` (030 FR-024, FR-027 to FR-030, US5 scenarios 10 to 12), with the operator's
  relayed answer to 030 OQ-1: the apply entry point answers `capability-missing` for a custom-location patch without
  `tools.edit-path` (FR-024, SC-009). 029 still adds nothing to the 030 contract (FR-030, SC-008).
