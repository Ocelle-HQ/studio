# Fixes for spec check 1

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed | spec.md FR-001 (existing tests keep name, suite path and assertions; new tests may be added), SC-006 (lists the protected items) |
| SPEC-1-02 | fixed | spec.md FR-013 (every new test file run by `test:scripts` exactly once: `package.json` list under `tooling/speckit/test/`, directory `index.js` elsewhere), US2 AS-6, Assumptions |
| SPEC-1-03 | answered | Operator option (a), 2026-12-29: SC-001 and SC-003 confirmed as written; spec.md SC-001, SC-003, Assumptions, checklist Notes |
| SPEC-1-04 | answered | Operator option (a), 2026-12-29: phase 2 head no worse than phase 1 head, within 5 %, same machine, for `pnpm test:scripts` wall time and the local pooled leg's time and total CPU; spec.md US2 AS-5, FR-015, SC-007, Key Entities, Edge Cases, Assumptions, checklist Notes. SC-002 stays deferred to the phase 2 re-measurement |
| SPEC-1-05 | fixed | spec.md FR-004 (fixtures must not trip the repository scan nor need an allow list entry; trigger content built by test code at run time) |
| SPEC-1-07 | fixed | spec.md US2 AS-2, FR-012, SC-005 (phase 1 head against phase 2 head, duplicates kept, counts equal, assertions confirmed by diff review) |

SPEC-1-06 (note) is left to the plan, as the check asks: the plan picks how the fixture tests compare with the baseline
scanner and has the security lens review it.
