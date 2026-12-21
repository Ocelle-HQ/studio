# Fixes for spec check 2

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-2-01 | fixed | spec.md FR-006, US5 scenario 7, Edge Cases (retry bullet) |
| SPEC-2-02 | fixed | spec.md US1 input paragraph and scenario 5, FR-001, Edge Cases (query-string, path-only and whole-target bullets) |
| SPEC-2-03 | fixed | spec.md FR-012, US6 Independent Test and scenarios 1 and 6 |
| SPEC-2-04 | fixed | spec.md US2 scenario 1, FR-005, Assumptions (additive list) |
| SPEC-2-05 | fixed | spec.md Assumptions (semver) |

SPEC-2-03: the port-claim location is in scope. It stays one shared location per user so that parallel runs keep
their cross-process port claims; it is created owner-only and an existing one is refused unless it is a directory,
not a symbolic link, owned by the current user and not writable by group or others. Per-test scratch directories keep
the fresh, unpredictable, fail-on-existing rule.

SPEC-2-04: the spec requires a degraded connection-state hint for the terminal panic state and lists the panic cause
with the additive API; which field or variant carries the cause and which degraded value the hint takes are left to
the plan.

SPEC-2-05: the spec records the mismatch with the triage record's `semver: minor`; the plan's semver line and the PR
carry the major item, or the operator amends the triage record. The triage record is not edited here.
