---
analyzed_at: 2026-12-21T21:47:25Z
input_digest: sha256:c809f650f017efbe1432407bb1d23717785873738dd83a2cdfcfc0c7bd4083f3
critical: 0
high: 0
medium: 0
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. Inputs: spec.md, plan.md and tasks.md, plus research.md, data-model.md,
contracts/rust-api.md, quickstart.md, approvals.md and the constitution. This re-analysis is at commit `c7a27ba`. Since
the previous report (`bbd4eac`, at `1e6d257`): `9318058` records the operator's plan re-approval (approvals.md only),
and `c7a27ba` changes tasks.md T041 only, so that the verify-3 staircase is measured "repeated or padded to 4 MiB".
spec.md, plan.md, research.md, data-model.md, contracts/rust-api.md, quickstart.md and the constitution are unchanged.
spec.md, plan.md and tasks.md were read again in full against the other artifacts; no new finding came up. The earlier
operator decisions still apply: C1 is folded into mission 014, I1 option (a) holds, and PLAN-CORRECTNESS-1-003 (a),
PLAN-CORRECTNESS-1-006 (a) and PLAN-RUST-HOST-1-001 (a) stand. `.specify/extensions.yml` registers no
`before_analyze` or `after_analyze` hooks.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| A2 | Ambiguity | LOW | research.md:L124-126 (R6, after the count list) | Unchanged, left on purpose (editing research.md would stale verify-4). L124 says counting every same-line indicator "over-counts some plain documents (`a: b` is one level, not zero)". L126 calls the sum "a lower bound on true YAML depth". As written these contradict each other; the intended point is that the count is **not an upper bound** on true depth. The refusal, the ≈8 Ki bound, the tests and the measurement are unaffected. | At the next design touch-up, reword L126 as "a conservative counter, not an upper bound on true YAML depth". |
| I6 | Inconsistency | LOW | research.md:L162-163 (R6 Tests, case 3); quickstart.md:L52 (`parse_bound` row, case 3); tasks.md:L267-268 (T030 case 3) | Unchanged, left on purpose. T030 case 3 qualifies the admitted 128-level line ("starts at column 0 and has no other block indicator"), as R6 count 3 (L120-122) does. R6 Tests case 3 and the quickstart row say only "128 … not refused". None is wrong, and T030 is what the implementer follows, but the three descriptions of one case differ in precision. | At the next design touch-up, add the column-0 qualifier to R6 Tests case 3 and optionally the quickstart row. |
| I7 | Inconsistency | LOW | research.md:L314 (R11 leftover-parse row); tasks.md:L313-321 (T041) | Partly resolved. `c7a27ba` fixed T041: the staircase is now measured "repeated or padded to 4 MiB (one staircase is only about 1.4 MB …)", matching R6 Leftover work (L147-150). The R11 leftover-parse row still lists the staircase without "repeated or padded to 4 MiB", although it lists the other two shapes as "repeated to 4 MiB". T041 is the instruction the implementer follows, and T041 itself has the implementer fill that row in phase 3, so the residue does not affect what is measured. | When phase 3 fills the R11 row (T041), write "staircase … repeated or padded to 4 MiB" there; no design edit needed now. |

### Previous findings

| ID | Status | Evidence |
|----|--------|----------|
| I7 (LOW) | Resolved in tasks.md; R11 residue kept as LOW | **T041 (L313-321).** It now reads "real nesting about 8 Ki), repeated or padded to 4 MiB (one staircase is only about 1.4 MB, so measuring it alone understates the worst case)". This agrees with R6 Leftover work (L147-150) and with the T041 frame "the slowest 4 MiB document". The README known limit (T040) is therefore fed by a full-size staircase. The R11 row (L314) is unchanged; see I7 above. |
| A2, I6 (LOW) | Unchanged by operator choice | research.md and quickstart.md are untouched, so that verify-4 stays fresh. |
| U5, A1, I5, C1, C2, I1, I2, I3, I4, U1, U2, U3, U4 | Unchanged (resolved, or resolved by operator decision) | `c7a27ba` changes no text these findings rely on. The case numbering (I2) still agrees across R6, R11, the quickstart, T030 and T041. |

**Task numbering.** There are still 53 tasks (T001 to T053). The cross-references T030↔T034↔T035↔T041, T040↔T041,
T043↔T047, T044→T048 and T045↔T048↔T051 are consistent. The prerequisite table is unchanged and still consistent
with the phases.

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | |
| FR-006 retry-drain | Yes | T029, T036, T041 | accepted window recorded, not tested |
| FR-007 parse-bound | Yes | T030, T034, T035, T040, T041 | T041 names the admitted shapes, the staircase repeated or padded to 4 MiB (I7 resolved in tasks.md) |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053 | |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | I5 resolved |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T053 | |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001–T013 | |
| SC-001 traceability-and-evidence | Yes | item table, T053 | |
| SC-002 panic-terminal-within-1s | Yes | T004, T012 | |
| SC-003 pathological-doc-within-budget | Yes | T030, T041 | cases 1–3 asserted; the deadline (case 4) holds any admitted document to the budget |
| SC-004 timer-lateness-50ms | Yes | T031, T041 | |
| SC-005 no-test-binary-in-release | Yes | T045, T053 | |
| SC-006 double-retry-one-discovery | Yes | T029, T041 | |
| SC-007 hosts-copy-no-table | Yes | T003, T006 | |
| SC-008 readiness-race-100-runs | Yes | T050, T052 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `RouteMatch.Read.operation_id` | data-model.md:L5-15 | T002, T006 | cited; rule order matches |
| `DegradedReason.SupervisorPanicked` | data-model.md:L17-29 | T002, T007, T008 | cited; generation 1 and hint value match |
| `Actual.PinUnreadable.detail` | data-model.md:L31-38 | T014, T019, T020 | cited; matches |
| `Digest.is_unavailable` | data-model.md:L40-42 | T014, T019 | cited; matches |
| `ChangeStream.endpoint`, `ChangeStream.generation` | data-model.md:L44-47 | T014, T021 | cited; matches |
| `ServiceEndpoint.loopback` | data-model.md:L49-51 | T014, T022 | cited; `Err(EndpointError::ZeroPort)` matches |
| `SupervisorConfig.hooks` | data-model.md:L53-66 | T028, T033 | cited; three literals match |
| `SupervisorHooks.ownership_probe`, `SupervisorHooks.spawn_fault` | data-model.md:L58-61 | T028, T037, T038 | cited; defaults match |
| Scratch directory, Port-claim directory | data-model.md:L70-78 | T043, T044, T047, T048 | cited by section. Mode 0700, `DirBuilder::create`, and the symlink, owner, mode and 64-bit name checks all match. `check_claim_dir` is the claim-dir creator in data-model.md and in T043/T044/T047 alike. |
| Fake-service locator | data-model.md:L79-81 | T045, T048 | cited; `src/` + `examples/` only, `Cargo.toml`/`Cargo.lock` not compared |

**Constitution Alignment Issues:** none. VIII still holds:

- Every phase 3 red case (T030 cases 1–4) fails on the base, either on an assertion or on the test's own timeout.
- The BOM regression case lands with the green change (T035).
- The timing evidence is taken under load, and its worst case is recorded in R11.
- The leftover-parse measurement is evidence for a README known limit, not an acceptance assertion; T041 now measures
  it at full size.

**Unmapped Tasks:** none. T001 serves FR-018 and the spec's "Depends on".

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 53 (T001 to T053)
- Coverage %: 100 (26 of 26 requirements have at least one task)
- Ambiguity Count: 1 (A2)
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL, HIGH or MEDIUM findings: nothing blocks `/speckit-implement`. Phases 1–4 can proceed once T001's
  preconditions hold: the rename, op 004 and mission 014 must be on `main` and then merged into this branch.
- A2, I6 and the I7 residue (LOW, optional) are wording edits in research.md and quickstart.md. They can land with
  any later design touch-up. The I7 residue is also closed naturally when phase 3 fills the R11 row (T041).
- Gate records: the last tasks gate approval (approvals.md, HEAD `89db00f`) predates the tasks.md edits in `64a6bce`
  and `c7a27ba`. The plan re-approval (`9318058`) was recorded at `1e6d257`, before `c7a27ba`. Whether either gate
  needs to be recorded again is the operator's decision; this analysis does not judge it.
- Mission 014 is still not on any local branch, so the tooling behaviour the phase-base red relies on cannot be
  checked here. T001 stops if it is missing.
