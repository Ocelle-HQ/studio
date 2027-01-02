# Fixes for spec check 1

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed | FR-003 (host name case-insensitive, `LOCALHOST:<port>` allowed, test named), FR-004, US2 scenario 2, Edge Cases (upper-case dropped from the refused list) |
| SPEC-1-02 | fixed | FR-009 degraded-cause table (not found, not found on macOS, cannot execute, crashing, contract mismatch, supervisor panicked, transient states: read answer, `connection.state`, copy); a panic maps to `degraded: service-missing` as mission 006 sets; US4 scenarios 2 and 5; SC-006 (six rows, six tests) |
| SPEC-1-03 | fixed | FR-021 (host status stream, sent at open and on each core transition), FR-014 (events that set each state; first ready status sets `connected`), FR-016 (status stream in the contract and fixtures), US4 scenarios 4 and 7 (recovery without reload, transition with nothing in flight), SC-006, Assumptions (no retry control) |
| SPEC-1-04 | fixed | FR-013 (scope identity is `missionId` alone; the opener's cursor starts the stream; a late joiner with another cursor gets one `resync` first), US3 scenarios 1 and 8, SC-004, SC-005 |
| SPEC-1-05 | fixed | FR-011 (malformed read body or refusal body resolves `unavailable: 'transport'`), FR-012 (unknown event ignored; unparsable data or missing `id` ends the stream and reconnects with `resync`; malformed stream refusal is a transport failure), FR-016 fixtures, US3 scenario 9, Edge Cases |
| SPEC-1-06 | fixed | FR-015 (macOS copy when the cause is not found and the host is macOS, any architecture), FR-021 (status carries the platform), FR-009 table, US4 scenario 6, SC-006 |
| SPEC-1-07 | fixed | US3 scenario 6 and FR-008: closed within a bound the plan states |
| SPEC-1-08 | fixed | SC-003 (each sample is the first event of a newly opened stream, at least 20 streams), US1 scenario 4 |
| SPEC-1-09 | fixed | FR-002 and US2 scenario 1: no address option (passing one exits as unknown), the bind step refuses non-loopback and the test drives it directly |
| SPEC-1-10 | fixed | FR-001 (port in use and missing project root exit non-zero naming them; a non-Spec-Kitty root shows the service's refusal), Edge Cases |
| SPEC-1-11 | fixed | FR-005 (405 for non-`GET` on bundle and status paths), FR-004 (check order), Edge Cases |
| SPEC-1-12 | fixed | US4 scenario 2 (quarantine explanation in the cannot-execute text only) |
