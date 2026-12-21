---
analyzed_at: 2026-12-21T21:42:35Z
input_digest: sha256:6a56d077d0a2008cb355a45e2b101a375e4bc730721a66c3bafafabfc1528b51
critical: 0
high: 0
medium: 0
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. Inputs: spec.md, plan.md and tasks.md, plus research.md, data-model.md,
contracts/rust-api.md, quickstart.md and the squad records. This re-analysis is at commit `1e6d257`. The previous
report (`8863c73`) was followed by `64a6bce`, which changed research.md (R6 count 3, the conservative-counter
paragraph, R6 Leftover work, R10 "Layout", the R11 leftover-parse row), the plan.md Project Structure tree comment
for `examples/support/claims.rs`, and tasks.md T030 case 3 and T041. Commit `1e6d257` adds verify-4 only. spec.md,
data-model.md, contracts/rust-api.md, quickstart.md and the constitution are unchanged. The earlier operator
decisions still apply: C1 is folded into mission 014, I1 option (a) holds, and PLAN-CORRECTNESS-1-003 (a),
PLAN-CORRECTNESS-1-006 (a) and PLAN-RUST-HOST-1-001 (a) stand. `.specify/extensions.yml` registers no
`before_analyze` or `after_analyze` hooks.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| A2 | Ambiguity | LOW | research.md:L124-126 (R6, after the count list) | This is the wording nit verify-4 already noted (PLAN-RUST-HOST-1-001). L124 says counting every same-line indicator "over-counts some plain documents (`a: b` is one level, not zero)". L126 then calls the sum "a lower bound on true YAML depth". The two statements contradict each other as written: a counter that over-counts some documents is not a lower bound on all of them. The point L126 means to make is that the count is **not an upper bound** on true depth. The refusal, the ≈8 Ki bound, the tests and the measurement are unaffected. | Reword L126 as "a conservative counter, not an upper bound on true YAML depth: …", or as "it can under-count depth carried across lines and over-count same-line indicators". |
| I6 | Inconsistency | LOW | research.md:L162-163 (R6 Tests, case 3); quickstart.md:L52 (`parse_bound` row, case 3); tasks.md:L267-268 (T030 case 3) | The A1 fix qualified the admitted 128-level line in R6 count 3 (L120-122) and in T030 case 3 ("on one line that starts at column 0 and has no other block indicator"). The R6 Tests list for case 3 still says only "128 compact levels are not refused by the pre-pass", and the quickstart row says "128 not refused". Neither text is wrong: T030 is what the implementer follows, and verify-4 accepts the quickstart reading. But the three descriptions of the same case now differ in precision. | Add "on a line at column 0 with no other block indicator" to R6 Tests case 3 (L162-163), and optionally to the quickstart row, so that all three descriptions match. |
| I7 | Inconsistency | LOW | research.md:L147-150 (R6 Leftover work); tasks.md:L313-316 (T041); research.md:L314 (R11 leftover-parse row) | R6 Leftover work describes the staircase as "real nesting about 8 Ki, **repeated or padded to 4 MiB**". One staircase is about 1.4 MB (verify-4). T041 and the R11 row list the staircase without "repeated or padded to 4 MiB", although they list both of the other shapes as "repeated to 4 MiB". T041's frame ("the slowest 4 MiB document") implies the padding, but an implementer could measure a single 1.4 MB staircase. That run would understate the README known limit (T040) by roughly the repeat factor (about 3×). No asserted case or SC is affected. | In T041 and the R11 row, write "the staircase … repeated or padded to 4 MiB", as R6 does. |

### Previous findings

| ID | Status | Evidence |
|----|--------|----------|
| U5 (MEDIUM) | Resolved | **T041 (L313-320).** It now names the admitted shapes to measure: the verify-3 staircase (about 128 lines, line i carrying about 128 − i indicators, real nesting about 8 Ki), flow nesting held at 128 and repeated to 4 MiB, and 128 compact levels per line repeated to 4 MiB. It also asks that the leftover-parse row name the shape that gave the worst case. **R6 Leftover work (L147-151) and the R11 row (L314).** Both name the same three shapes and ask for the worst shape beside the value; see I7 for a small padding difference. **R6 (L126-131).** It now says the sum is a conservative counter, that an admitted document can nest deeper than 128, and that the counter bounds real nesting to about 8 Ki within 4 MiB, not to 128. That is within the probe's sub-second range. The arithmetic checks: 128·129/2 ≈ 8.3 Ki levels at about 1.4 MB. **Old L125 claim.** The ambiguous "Together the three counts bound the nesting of every document shape" is gone. **plan.md § Risks (L249-253).** It keeps "bounds that work" and makes no "at most 128" claim. **data-model.md § Actual.** "deeper than 128" names the refusal detail and stays accurate. The new L126 wording has its own nit (A2, LOW). |
| A1 (LOW) | Resolved | **R6 count 3 (L120-122).** It now reads "on a line at column 0 with no other block indicator, 128 `- ` indicators are admitted; 129 are refused wherever the line starts", and explains why an indented line or a `key: ` prefix reaches the refusal with fewer indicators. This is correct under count 2. **T030 case 3 (L267-268).** It now says the 128-level line "starts at column 0 and has no other block indicator (`- - … - x`, 128 `- `)". **Residue.** R6 Tests case 3 and the quickstart row were not updated (I6, LOW). |
| I5 (LOW) | Resolved | **plan.md tree (L121-123).** It now says "phase 4 scaffold: a copy of the claim code of tests/common/claims.rs plus the check_claim_dir and create_fresh signatures; T047 deletes the old file". **R10 "Layout (FR-014)" (L275-278).** It now says the claim code "is copied to `examples/support/claims.rs` by the phase 4 scaffold (T043); the green step deletes the old file (T047)". Both now agree with T043, T047, R10 "Phase 4 scaffold", plan.md § Phases and the tasks.md Notes. |
| C1, C2, I1, I2, I3, I4, U1, U2, U3, U4 | Unchanged (resolved, or resolved by operator decision) | 64a6bce changes no text these findings rely on. The case numbering (I2) still agrees across R6, R11, the quickstart, T030 and T041. |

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
| FR-007 parse-bound | Yes | T030, T034, T035, T040, T041 | T041 now names the admitted shapes to measure (U5 resolved); see I7 for the staircase padding |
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
- The leftover-parse measurement is evidence for a README known limit, not an acceptance assertion, so I7 is a
  precision gap in that evidence and not a VIII conflict.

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
- A2, I6 and I7 (LOW, optional) are wording edits. A2 is research.md L126 ("not an upper bound"). I6 is R6 Tests
  case 3, plus optionally the quickstart row (the column-0 qualifier). I7 is T041 and the R11 row ("repeated or
  padded to 4 MiB" for the staircase). I7 is worth fixing before phase 3 starts, so that T041 measures a full-size
  staircase. The other two can land with any later design touch-up.
- Mission 014 is still not on any local branch, so the tooling behaviour the phase-base red relies on cannot be
  checked here. T001 stops if it is missing.
