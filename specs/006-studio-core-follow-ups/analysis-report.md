---
analyzed_at: 2026-12-21T21:33:37Z
input_digest: sha256:15c98e46674309582a90a81765496894ccadd571c295512ed6fb852bcea72bd7
critical: 0
high: 0
medium: 1
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups` (spec.md, plan.md, tasks.md, with research.md, data-model.md,
contracts/rust-api.md, quickstart.md and the squad records). Re-analysis at commit `59027fc`. Since the previous
report (`9b31d87`), commit `2d3545c` changed research.md R6 and plan.md § Risks: the YAML nesting pre-pass now sums
flow nesting, block indentation depth and compact same-line block indicators (`- `, `? `, `: `) and refuses above
128. The `parse_bound` cases are renumbered to match R11, the quickstart row and T030 (3 = compact, 4 = deadline), and
the BOM case is an unnumbered regression case (T035). spec.md and tasks.md are unchanged since the previous report.
The operator decisions recorded earlier still apply: C1 is folded into mission 014, I1 option (a) holds, and
PLAN-CORRECTNESS-1-003 (a), PLAN-CORRECTNESS-1-006 (a) and PLAN-RUST-HOST-1-001 (a) stand. No `before_analyze` or
`after_analyze` hooks are registered in `.specify/extensions.yml`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U5 | Underspecification | MEDIUM | research.md:L123-128 (R6 pre-pass), L136-141 (R6 Leftover work), L304 (R11 leftover-parse row); tasks.md:L312-315 (T041); plan.md:L249-253 (§ Risks) | **The task that measures the leftover parse does not name the shape that reaches the deepest real nesting.** The pre-pass count is a lower bound on true YAML depth, not the depth itself. Compact levels opened on one line still hold on the following lines indented beneath them, but each of those lines adds only one count (one indentation-stack push). verify-3 (PLAN-RUST-HOST-1-001 note) describes a "staircase": about 128 lines, each indented past the previous line's indicators and carrying about 128 − i indicators. The count stays at or below 128, so the pre-pass admits it, while its real nesting is roughly 8 Ki, and it fits within `DOCUMENT_CAP`. That bound is the depth `yaml_serde` is super-linear in, and it sits in the probe's sub-second range (4 Ki ≈ 35 ms, 16 Ki ≈ 432 ms), so the hours-long parse cannot happen. The gap is in the measurement task. T041, R6 and the R11 row only say "the slowest 4 MiB document the pre-pass admits" and name no candidate shapes, so T041 could measure flat or near-128 shapes and record a worst case that understates the README known limit (T040). R6 L125 adds to the risk: "Together the three counts bound the nesting of every document shape" can be read as a true depth of at most 128. No asserted case or SC is affected: an admitted document that parses past the deadline still ends as `Transport(Timeout)` → `BudgetSpent` within budget + 100 ms (case 4, SC-003). | In T041 and in the R11 "leftover parse" row, name the admitted shapes to measure, at least: the staircase of verify-3 (compact indicators carried onto deeper-indented lines, about 128 lines, real nesting about 8 Ki); flow nesting held at 128 and repeated to 4 MiB; and 128 compact levels per line repeated to 4 MiB. Record the shape that gave the worst case beside the value. In R6, say that the count is a conservative counter (it bounds real nesting to about 8 Ki within 4 MiB, not to 128), and keep "bounded" rather than "at most 128" in plan.md § Risks. |
| A1 | Ambiguity | LOW | research.md:L120-121 (R6 count 3); tasks.md:L264-267 (T030 case 3) | "128 `- ` indicators on one line are admitted and 129 are refused, whatever the line's indentation adds" puts the qualifier on both halves. Under count 2 an indented line adds its stack depth, so 128 indicators on an indented line (or after a `key: ` on the same line, which count 3 also counts) are refused. Only "129 are refused" holds whatever the indentation. T030's "128 compact levels are not refused" does not say the line starts at column 0 with no other indicator, so a test written as `x: - - …` would get a refusal and fail for the wrong reason. | Reword R6 as "on a line at column 0, 128 `- ` indicators are admitted; 129 are refused wherever the line starts". In T030 case 3, state that the 128-level line starts at column 0 and has no other block indicator. |
| I5 | Inconsistency | LOW | plan.md:L121-122 (Project Structure tree, `support/claims.rs` comment); research.md:L265-266 (R10 "Layout (FR-014)") | Carried over, unchanged. The tree says the claim code of `tests/common/claims.rs` "moves in", and R10 "Layout" says it "moves to `examples/support/claims.rs` (added by the phase 4 scaffold)". T043 (tasks.md:L340-353), R10 "Phase 4 scaffold" (L221-230), plan.md § Phases and the tasks.md Notes (L572-584) all say the scaffold holds a verbatim copy and T047 deletes the old file. The end state is the same, so execution is unaffected. | Tree comment: "phase 4 scaffold: a copy of the claim code of tests/common/claims.rs plus the check_claim_dir and create_fresh signatures; T047 deletes the old file". R10 "Layout": "is copied to … by the phase 4 scaffold; the green step deletes the old file". |

### Previous findings and the 2d3545c change

| ID | Status | Evidence |
|----|--------|----------|
| I5 (LOW) | Open | Text unchanged at plan.md L121-122 and research.md L265 (shifted from L243 by the R6 additions). |
| I2 (case numbering) | Still resolved | **Case numbers.** They now agree everywhere: research.md R6 L142-158 (1 JSON-led `[`, 2 `x: ` + `[`, 3 compact, 4 deadline), R11 L299-302, quickstart.md L52, tasks.md T030 L257-270, and T041 L314 ("one row per `parse_bound` case 1 to 4"). **BOM case.** It is unnumbered in R6 L160-162 and in T035, and has no R11 row; the quickstart row lists it after case 4 without a number, which is consistent. **Plan.** plan.md § Risks L252 cites cases 2 and 3 as the pre-pass cases, which is correct. |
| PLAN-RUST-HOST-1-001 (compact nesting) | Covered | **Same pre-pass in every document.** T034 (L283-288) implements the counts R6 L114-121 defines (flow, block indentation, compact same-line). data-model.md § Actual L35 ("deeper than 128") is still accurate. **Case 3 red on the base.** T030 case 3 asserts the detail `"nesting deeper than 128"`, which the base cannot produce, so it fails on an assertion (exit 1). Its 4 MiB `- ` variant runs on a `shutdown_background` runtime, so a long base parse cannot hang the test. **Staircase.** This shape is admitted by design and is not covered by a named measurement (U5). |
| C1, C2, I1, I2, I3, I4, U1, U2, U3, U4 | Unchanged (resolved or resolved by operator decision) | 2d3545c changes no text they rely on outside R6 and plan.md § Risks. |

Task numbering check: there are 53 tasks (T001 to T053), unchanged. The cross-references T030↔T034↔T035↔T041,
T043↔T047, T044→T048 and T045↔T048↔T051 are consistent.

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | |
| FR-006 retry-drain | Yes | T029, T036, T041 | accepted window recorded, not tested |
| FR-007 parse-bound | Yes | T030, T034, T035, T040, T041 | pre-pass now counts compact same-line indicators (case 3); see U5 for the leftover-parse measurement |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053 | |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | see I5 (wording only) |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T053 | |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001–T013 | |
| SC-001 traceability-and-evidence | Yes | item table, T053 | |
| SC-002 panic-terminal-within-1s | Yes | T004, T012 | |
| SC-003 pathological-doc-within-budget | Yes | T030, T041 | cases 1–3 asserted; any admitted document is held to the budget by the deadline (case 4) |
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
| Scratch directory, Port-claim directory | data-model.md:L70-78 | T043, T044, T047, T048 | cited by section; mode 0700, `DirBuilder::create`, symlink, owner, mode and 64-bit name checks match; the claim-dir creator (`check_claim_dir`) is named in data-model.md and in T043/T044/T047 alike (U4 resolved) |
| Fake-service locator | data-model.md:L79-81 | T045, T048 | cited; `src/` + `examples/` only, `Cargo.toml`/`Cargo.lock` not compared |

**Constitution Alignment Issues:** none. VIII holds: every phase 3 red case (T030 cases 1–4) fails on the base on an
assertion or on the test's own timeout, the BOM regression case lands with the green change (T035), and the timing
evidence is taken under load with its worst case recorded in R11. The leftover-parse measurement is evidence for a
README known limit, not an acceptance assertion, so U5 is a coverage gap in that evidence and not a VIII conflict.

**Unmapped Tasks:** none (T001 serves FR-018 and the spec's "Depends on").

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 53 (T001 to T053)
- Coverage %: 100 (26 of 26 requirements have at least one task)
- Ambiguity Count: 1 (A1)
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL or HIGH findings: nothing blocks `/speckit-implement`. Phases 1–4 can proceed once T001's
  preconditions hold (the rename, op 004 and mission 014 on `main`, then merged into this branch).
- U5 (MEDIUM): edit tasks.md T041 and the research.md R11 "leftover parse" row by hand so that they name the admitted
  shapes to measure, the verify-3 staircase among them, and reword R6 L125 as a conservative counter. Make these edits
  before phase 3 starts, so that the README known limit (T040) records a true worst case.
- A1 and I5 (LOW, optional): wording edits in R6 L120-121 and T030 case 3 (A1), and in the plan.md tree and R10
  "Layout" (I5). They can land with any later design touch-up.
- Mission 014 is still not on any local branch, so the tooling behaviour the phase-base red relies on cannot be
  checked here. T001 stops if it is missing.
