# Specification Quality Checklist: Stack-specialist implementer profiles with path-based routing

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-21
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs). Note: this is a governance-tooling feature; the
      existing scripts and files it changes, the routing record and landing record paths are named because they
      are the subject of the requirements.
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders (the operator and orchestrator)
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain (open choices are recorded as assumptions for the spec gate)
- [x] Requirements are testable and unambiguous (routing rules do not overlap, FR-004; post-merge signal values are
      defined, FR-029; CI rerun and flaky test are defined, FR-018; profile structure is checked by sync-check,
      FR-008; prose obligations are verified by review, FR-015)
- [x] Success criteria are measurable (SC-007 is marked as a post-merge observation)
- [x] Success criteria are technology-agnostic (within the governance-tooling scope)
- [x] All acceptance scenarios are defined (Given/When/Then in every scenario)
- [x] Edge cases are identified (including slash-containing prose, a malformed or overlapping routing
      configuration, unknown categories and squash-merged history)
- [x] Scope is clearly bounded (the one constitution change, FR-031 and US9, is in scope by operator ruling, recorded
      by the operator's approval at the spec gate; every other constitution change stays out)
- [x] Dependencies and assumptions identified
- [x] Every input the scorecard reads has a producer and is committed: routing record (FR-027), landing record with
      phase commits, squash-merge SHA and followed-up phases (FR-028, FR-032), remote-signal snapshot (FR-030); no
      input depends on branches that a squash merge leaves out of `main`

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification beyond the governed files themselves

## Notes

- Decisions taken as defaults (to confirm at the spec gate): `lit` and `svelte` stack lenses replace `frontend` for
  `packages/mission-ui/**` and `packages/mission-shell/**` (FR-012); specialists recognised by a named implementer
  set rather than a role prefix; minimum sample size 5; scorecard check mode is not a gate and reads only committed
  inputs (FR-030); amendment candidates per amendment window (FR-022); unknown categories counted as
  "uncategorized" (FR-017); constitution version 1.1.0 for the FR-031 amendment.
- Operator answers applied (spec check 1): specialist entries join the routing configuration only when their profile
  lands, Ivan meanwhile (FR-002); the amendment rule applies to Ivan through a general notes section, never the
  shared contract (FR-008, FR-022, FR-023, FR-026). Operator ruling of 2026-12-21: constitution principle VI
  amendment for screen-by-screen renames during #9 to #14 (FR-031).
- Operator answers applied (spec check 2): SPEC-2-02 (a), the spec gate is the record of the FR-031 ruling, triage
  001 not amended (intro, FR-031, Assumptions, US9); SPEC-2-01 (a), `/ocelle-land` records per-phase facts and the
  squash-merge SHA in a landing record, the scorecard reads only those, a revert of a squash commit counts
  feature-level against every phase (FR-018, FR-030, FR-032, US7); SPEC-2-05 (a), stack lenses follow the phase
  paths, not the routed profile (FR-013, US4 scenario 5).
