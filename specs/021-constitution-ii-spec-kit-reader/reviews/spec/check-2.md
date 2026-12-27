---
check: 2
verdict: clean
input_digest: sha256:9002ee74d948ed2abf5f9a614e016478d3ab97387a9390cdf1c9c8121de19eba
---

# Spec check 2

Second check. All eight decision points now carry a recorded answer with date and relay. D8 holds the operator's
principle II wording verbatim, and the D7 surrounding edits are recorded verbatim. No `[NEEDS CLARIFICATION]`
remains. No requirement conflicts with the constitution: the change is an amendment through a governance-security
pull request with operator approval (Governance; FR-010), the orchestrator commits the constitution edit (FR-009),
and principle I stays unchanged (FR-004). No UI and no host runtime change is in scope, so the view-state, theme,
width and host failure-path edge cases do not apply.

Earlier checks, against `check-1-fixes.md`:

- SPEC-1-01 is resolved. D1 (b) was dropped by the operator's answer, and FR-001, FR-007, the US1 Independent Test
  and SC-001 no longer mention an exception.
- SPEC-1-02 to SPEC-1-08 (operator) are answered in D1 to D8. The D6 recommendation cell now cites triage fork 6
  (a) and says why the draft differed. D7 and D8 settle who words what.
- SPEC-1-09 to SPEC-1-11 are fixed as the fix note says.
- SPEC-1-12 was disputed, and the dispute holds: the checked-out branch is `claude/gov-021-principle-ii`, which
  matches the header.

The marker-check case (D3 (ii)) is answered from the spec's decision record, not the constitution. The operator
chose that knowingly (Background after D8; FR-001a; US1 scenario 5; SC-001), so it is not a finding.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | note | spec.md SC-002; D7 scoping sentence; FR-006 | SC-002 exempts only "the Spec Kitty sentence and the new allowance" from "unchanged in meaning". The operator-approved D7 scoping sentence ("This principle binds the product hosts and their adapters, not Studio's own development tooling.") is a third new sentence in principle II. It also narrows the reach of "I/O lives only in adapters under `apps/*` and `crates/*`", which as written today also catches `tooling/speckit`. Read literally, SC-002 could fail on the operator's own approved text. FR-005 has the saving clause ("only as far as the operator's chosen text requires") and SC-002 does not. | Add the D7 scoping sentence to SC-002's exemptions, or give SC-002 the FR-005 clause. |
| SPEC-2-02 | note | spec.md US4 Independent Test; SC-004 | The search pattern "(II)" is case-insensitive, so it matches every "(ii)" enumeration, including this spec's own D3 (ii) references. This mission's `specs/` record is not excluded. The pattern also misses the amended "What this replaces" text "(II, VII; ...)". The search still works, but its hits are mostly noise. | Optionally use "(II," or a word-bounded, case-sensitive "II" for that pattern, or exclude this mission's own spec records. |
| SPEC-2-03 | note | spec.md D8 verbatim text; US2 scenario 2; SC-001 | The constitution does not define "feature folders" in the operator's wording ("a project's `.specify/` directory and feature folders"). Spec Kitty also keeps per-feature folders (`kitty-specs/<feature>`). In context the sentence is scoped to Spec Kit, and the Spec Kitty sentence before it is unchanged, so US2 scenario 2 should hold. The wording is the operator's and fixed (FR-009), so agents cannot reword it. | No spec change. The plan's verification of SC-001 and US2 scenario 2 should check this reading explicitly. |
