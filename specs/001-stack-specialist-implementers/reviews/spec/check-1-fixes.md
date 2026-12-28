# Spec check 1: fixes

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed | FR-004 now defines three rules that do not overlap (`stack:<p>`, `unmatched` when no path matches any configured specialist including no path, `mixed` otherwise); US1 scenarios 1-5, FR-007, SC-001 aligned |
| SPEC-1-02 | fixed | FR-030 (new): generation and check mode read only committed inputs (repository, git history, committed remote-signal snapshot), no network, no clock or host values; remote signals only via a separate refresh mode; check mode is not a gate and is never run by hygiene, sync-check, CI or status/gate scripts. FR-019, FR-024, US7 scenarios 4, 5, 12, SC-004, SC-006, Edge Cases, Assumptions, Key Entities |
| SPEC-1-03 | fixed | FR-027 (new): routing script writes `reviews/phase-N/route.json` at first routing, refuses a disagreeing re-route, fix rounds use the record; FR-028 (new): trailer `Follow-up-of: <feature-dir>/phase-<N>`, triage records the followed-up phase, implement and fix procedures add the trailer, fold keeps it. US1 scenario 8, US7 scenarios 3, 10, 11, FR-016, Key Entities |
| SPEC-1-04 | fixed | FR-029 (new): count including 0 when read in full, "unknown" when not read, "unattributed" row for events that fit no phase; "phase commit range" defined in Words and used by FR-018 for reverts and PR head commits. US7 scenarios 6-9 (scenario 7 is "read, no events, so 0") |
| SPEC-1-05 | answered | Operator answer (a): Words "Configured specialist", US1 intro and scenarios 2, 7, US5 intro and scenarios 5-7, US6 scenario 1, FR-002, FR-015, Edge Cases; US3 scenarios 1, 3 and SC-002 say "all existing implementer profiles" |
| SPEC-1-06 | answered | Operator answer (a): Words "General notes section", FR-008, FR-022, FR-023, FR-026, US8 intro and scenario 6 |
| SPEC-1-10 | fixed | When clauses added to US4 scenarios 2-3, US5 scenarios 1-4, US6 scenarios 1-2, US8 scenarios 2, 4, 5 |
| SPEC-1-11 | fixed | FR-024 reworded ("No script ... MAY read"); the FR-008 and prose-FR parts of this note are left for a later check |
| SPEC-1-17 | fixed | SC-007 marked as a post-merge observation |
| OPERATOR-RULING-2026-12-21 | answered | FR-031 (new): amend constitution principle VI to allow screen-by-screen renames of the #6 elements and events during #9 to #14, "not piecemeal" otherwise; only constitution change in scope. Triage paragraph and Assumptions updated |
