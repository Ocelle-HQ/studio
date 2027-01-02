# Spec check 1 — fixes

| ID | Resolution | Where |
|----|------------|-------|
| SPEC-1-01 | fixed | FR-027 renames the six new intents to `studio-settings-patch`, `studio-tool-test`, `studio-tool-browse`, `studio-tools-rescan`, `studio-open-setup-guidance`, `studio-open-diagnostics` (constitution VI: new names use `studio-`; existing `sk-` events wait for the rename PR); no collision with any existing name in the repository; Consumer surface rows updated |
| SPEC-1-02 | fixed | FR-016 now has a total table over `(DegradedReason, SupervisionState)`: `ServiceMissing(r)` maps by `r`, `ContractMismatch` → `incompatible`, `None` + `Ready` → `available`, `None` + `Starting`/`Crashed`/`Backoff` → `pending` (the core treats these as still connecting), `None` + `Stopped` → `untested` (host stop); last-check time left absent by the mapping; US3 scenario 4 now covers every combination |
| SPEC-1-03 | fixed | FR-018 states the rule (by availability only: `available` → available; `unavailable`/`incompatible` → attention; `untested`/`pending` → untested; totals add up to the row count); `totals` fixture added to FR-004, US3 scenario 6, SC-001 and the Consumer surface |
| SPEC-1-04 | fixed | US4 scenario 4 restated as contract-level checks (a reset patch validates; a snapshot with the field absent decodes with it absent; the documented default is the FR-022 one); storing and resolving stay with #75 |
| SPEC-1-05 | fixed | FR-026: accepting an answer settles its request, later answers with that request identity are dropped as `stale`; new US5 scenario 5; edge case points to FR-026 |
| SPEC-1-06 | fixed | FR-029 adds the code `not-available` (capability granted, member absent) next to `capability-missing` (not granted); FR-028 names each entry point's capability and the check order; FR-030 covers entry points as well as intents; new US5 scenario 6 |
| SPEC-1-07 | fixed | Edge case: missing project identity → `invalid-scope` (validation); identity of a project that is not open → dropped as `stale` by the FR-026 helper |
| SPEC-1-08 | fixed | FR-005: unknown fields are rejected everywhere, including the capability document; only unknown capability names inside the list are tolerated; new edge case with a pinned fixture (extra field → empty set) |
| SPEC-1-09 | fixed | FR-022 defines "absolute location" syntactically (POSIX `/`, Windows drive `X:\` or `X:/`, UNC `\\server\share`), never a platform path check; fixtures for each form plus relative and drive-relative |
| SPEC-1-10 | fixed | FR-013 is now a table with a purpose key per tool; FR-014 refers to it |
| SPEC-1-11 | fixed | FR-027 names the late-result target per intent (scope; tool id; tool id; none; navigation intents have no request and no subject); FR-026 refers to it |
| SPEC-1-12 | fixed | FR-024: unknown top-level key → `malformed-patch`; `unknown-field` covers field names inside `set`/`reset` with no ownership row; ownership by pattern; four pinned fixtures; US4 scenario 3 aligned |
| SPEC-1-13 | fixed | Assumptions name #81 as the consumer of `diagnostics.read` and say why `studio-open-diagnostics` needs no capability |
| SPEC-1-14 | fixed | SC-006 restated: each Consumer surface row is exercised by a named test of this mission; 029's confirmation is a later check, not one of this mission |
