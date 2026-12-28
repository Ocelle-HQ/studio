---
check: 3
verdict: clean
input_digest: sha256:09f236983f44439719c82c8b150d8dbddaad391a57eb110a1e5d30bbba78020c
---

# Spec check 3

The id is never spelled out here. "The id" is the string that the `private-repo-ref` organisation pattern matches.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|

## Earlier checks

All blocking findings of check 2 are resolved as `check-2-fixes.md` says:

- SPEC-2-01 (blocking): resolved. SC-004 now counts only occurrences outside allowed record files (FR-002), names
  source, tests, plants, docs, config and the pull request description, and lets the lane's own records carry the
  bare id (FR-001, FR-013). It no longer fails by construction and matches FR-007.
- SPEC-2-02 (note): resolved. FR-008 covers every existing single-allowed-entry test and leaves naming them to the plan.
  SC-005 lists those assertions and the plant-descriptor list as the only edited tests. Both tests are in
  `scripts/hygiene/hygiene.test.mjs`: `ALLOW_LIST.length` at line 195 and the `--list-allowed` test at line 870.
- SPEC-2-03 (note): left to the plan, as the fix note says (plant directory creation, removal and descriptor
  assertions).

The check 1 resolutions still hold. User Story 4 scenarios 2 and 3, FR-009, FR-014, the symlink edge case, the
secrets assumption and the branch header are unchanged since check 2. `git branch --show-current` is still
`claude/op-hygiene-operator-id`.

Also checked, no finding:

- No `[NEEDS CLARIFICATION]` is left.
- Each story has a priority, an independent test and Given/When/Then scenarios. Each scenario can be observed as scan
  findings or command output.
- Each FR and SC maps to a story or a scenario.
- No existing `private-repo-ref` test uses a path under `specs/`, `ops/` or `triage/`
  (`scripts/hygiene/public-repo.test.mjs`, `hygiene.test.mjs`). SC-005 ("apart from FR-001, every existing hygiene
  test passes unchanged") can therefore be met.
- The exception records scope, rationale, sunset and operator approval, as the constitution's Governance section
  requires (FR-010, FR-011). It does not conflict with VII or VIII.

## Operator questions

None.
