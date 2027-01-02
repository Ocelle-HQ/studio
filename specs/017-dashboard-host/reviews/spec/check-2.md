---
check: 2
verdict: clean
input_digest: sha256:99eb79ebcb54ab1f5ffeee5f82b3a12365e86a6debfd68d606e69b3a7bf01231
---

# Spec check 2

Earlier checks: all six blocking findings of check 1 (SPEC-1-01 to SPEC-1-06) and its six notes are resolved as
`check-1-fixes.md` states. The Host rule is case-insensitive in US2-2, FR-003 and the edge cases. The FR-009 table maps
each core cause to the read answer, `connection.state` and copy, and SC-006 tests all six rows. FR-021 adds the host
status stream, FR-014 names the events that set each state, and US4-7 tests it. FR-013 sets scope identity and the
join rule, also covered by US3-1, US3-8 and SC-004. FR-011, FR-012 and US3-9 give the malformed-data outcomes. FR-015
and US4-6 give the macOS copy its trigger. US3-6 and FR-008 state a bound, SC-003 and US1-4 now measure first events,
FR-002 and US2-1 cover bind refusal, FR-001 covers port in use and project root, FR-005 adds the bundle-path 405s, and
US4-2 matches FR-015.

The FR-009 copy plan fits the shell's existing `setCopy` overrides (`serviceMissing`, `contractMismatch`), so
FR-020 (shell unchanged) holds. The shell opens one unscoped subscription, so the browser's per-origin budget is
two streams (one scope plus the host status stream, FR-021). No `[NEEDS CLARIFICATION]` markers remain. No
constitution conflict was found.

Counts: 0 blocking, 0 operator, 2 note.

| ID | Severity | Where | Finding | Fix |
|----|----------|-------|---------|-----|
| SPEC-2-01 | note | spec.md FR-014, FR-021, US4 scenario 4 (second part) | No requirement says that the adapter reconnects the host status stream after it is lost, or under which policy. FR-014 implies it ("has been lost after first contact … when both have recovered"), and US4-4 depends on it: after the dashboard restarts on the same port, the page recovers without a reload only if the status stream reconnects. FR-013's backoff names shared streams only. | State in FR-021 or FR-014 that the adapter reconnects the host status stream under its bounded backoff, and that the first status after it reconnects sets the state as FR-014 says. |
| SPEC-2-02 | note | spec.md FR-015, FR-014, SC-006 | The web entry sets the copy through `setCopy` from the host status stream, and the adapter forwards the state from the same message. The spec does not say which comes first. If the state reaches the shell first, the default degraded banner can show briefly before the cause-specific copy, and a SC-006 banner-text assertion could become timing-dependent. | Require the copy for a cause to be set no later than the state change that the same status message causes, or have SC-006 assert the settled banner. |
