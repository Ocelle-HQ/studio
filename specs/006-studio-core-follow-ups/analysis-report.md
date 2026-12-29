---
analyzed_at: 2026-12-29T18:41:23Z
input_digest: sha256:6374244bf5df8769ca0467e4df35f9547105f5db79a14d5b6a75494942142664
critical: 0
high: 0
medium: 0
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. Inputs: spec.md, plan.md, tasks.md, research.md, data-model.md,
contracts/rust-api.md, quickstart.md, the constitution, and the supervisor source the phase 3 scaffold delegates to
(`crates/studio-core/src/supervisor/mod.rs`). This re-analysis is at `a515b169`, which fixes U8, I14 and I15 from the
previous report (`53448296` + report: 0 high, 1 medium, 5 low). That commit changes only tasks.md (T028, the phase 3
red-test intro, T029), research.md (R5 Test) and quickstart.md (`retry_drain` and `packaging` rows). Phase 1 is
approved. Phase 2 is implemented and waits for the OP-01 fix commit. Phases 3 and 4 are open.
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook.

The base-buildability results of the previous report (phases 2 to 4) still hold: `a515b169` changes no test shape,
import, signature or file list. It changes only the order of T029's assertions and the rule that waits are bounded.

**U8 verification (scratch prototype).** I made a scratch copy of `a515b169` with `git archive` and touched every file
before building, with a target directory of its own (not shared with any other tree). In it I wrote a prototype of
T029 as now specified, against `spawn_supervisor`. That is exactly what T028's neutral `spawn_supervisor_with_hooks`
delegates to, so it stands in for the phase 3 scaffold. The prototype has:

- a counting `Discovery`: the first call fails at once, and later calls wait on a `Mutex<bool>` + `Condvar` gate with
  `wait_timeout_while(HARNESS_DEADLINE)`;
- a gate that is released for good;
- every status wait inside `within`;
- the sequence first `Stopped` → `retry(); retry();` → release → next `Stopped` → `retry()` → next `Stopped` →
  `within("stop", handle.stop())`, after which it reads the count.

Over 100 iterations the count was **4 every time**, both on a `multi_thread` (2 workers) runtime and on a
`current_thread` runtime. Each run took about 3.3 s and nothing hung. So T029's `assert_eq!(count, 3)` fails reliably
on the scaffold, and `compileRed` condition 3 holds for `retry_drain`. The source agrees:

- `start()` calls `discovery.locate()` synchronously, and a failed `locate()` returns `Missing` before any `race`.
  So no `Retry` is swallowed by `race`/`race_commands` on this path.
- `stopped()` takes the queued commands in order, so `Stop` is acked only after the third retry's discovery.

On the drained machine the same sequence is 2, then 3.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U9 | Underspecification | LOW | tasks.md:L353-368 (T029); research.md:L98-112 (R5 Test); quickstart.md:L51 | T029 now asserts only the total after `stop()` (3). That is right for the scaffold. But it merges US5 scenario 4 (one discovery per double retry) and scenario 7 (a retry after the drained `Stopped` is honoured) into one number. A machine that runs both queued retries (2 discoveries) and also loses the retry sent after `Stopped` (0) would also total 3. The intermediate count is deterministic on the drained machine: it is 2 once the test has seen the `Stopped` that follows the double retry, because the third retry has not been sent yet and nothing else calls `locate()`. On the scaffold it is 2 or 3, and the final count is 4 either way, so an intermediate check cannot make the scaffold pass. It only changes which assertion fails there. "No count is read before `stop()` returns" (T029) is therefore stricter than U8 needed. | Optional: also assert `count == 2` after observing the drained `Stopped`, and keep the final `== 3` after `stop()`. If so, reword T029/R5 to say that the intermediate read is exact on the drained machine and fails, or is followed by a failing final read, on the scaffold. |
| A2 | Ambiguity | LOW | research.md:L133-135 (R6) | Carried forward unchanged. "over-counts" (L133) and "a lower bound on true YAML depth" (L135) read as contradictory. The intended meaning is "not an upper bound". | Reword L135 at the next design touch-up. |
| I6 | Inconsistency | LOW | research.md:L169-172 (R6 Tests case 3); quickstart.md:L52; tasks.md:L377-381 (T030 case 3) | Carried forward unchanged. Only T030 (and R6's rule text at L129-130) carries the "starts at column 0 and has no other block indicator" qualifier for the admitted 128-level line. R6 Tests case 3 and the quickstart row say only "128 compact levels are not refused". | Add the qualifier to R6 case 3 and to the quickstart row. |
| I7 | Inconsistency | LOW | research.md:L344 (R11 leftover-parse row); tasks.md:L440-443 (T041) | Carried forward unchanged. The R11 row lists the staircase without "repeated or padded to 4 MiB". T041 has it right. | Write it that way when T041 fills the row. |

### Previous findings, one by one

| ID (sev.) | Status | Evidence |
|----|--------|----------|
| U8 (MEDIUM) | **Resolved** | tasks.md L347-351 (phase 3 intro): every wait in T029–T032 is bounded. Status and stop waits use `within` / `timeout(HARNESS_DEADLINE, ..)`, and `std::sync` waits use `recv_timeout`/`wait_timeout` with `HARNESS_DEADLINE`. T030 keeps its own per-case timeout and `shutdown_background`. T029 (L353-368): the gate is a permanent release (a flag behind a `Condvar`, or the sender dropped), and its wait is bounded. The count is read only after `within("stop", handle.stop())` and must be exactly 3. On the scaffold it is 3 after the double retry and 4 at the end. R5 (L98-112) says the same, and so does the quickstart `retry_drain` row (L51: "3 in total; 4 without the drain"). The scratch prototype confirms 4 in 100 of 100 runs on both runtime flavours, with no hang. The source confirms that commands are processed in order. |
| I14 (LOW) | **Resolved** | The quickstart `packaging` row (L56) now lists "the two `claims.rs` copies … are byte-identical (D3)", which matches T045 (tasks.md L558) and T047 (L574). |
| I15 (LOW) | **Resolved** | T028 (tasks.md L336) cites "data-model.md § SupervisorHooks and spawn_supervisor_with_hooks". That resolves to data-model.md L53. No artifact still cites "§ SupervisorConfig". |
| A2, I6, I7 (LOW) | Unchanged | Carried forward above. Line numbers are refreshed: research.md moved by +8 lines after R5. |
| I8, I9, I10, I11, I12, I13, U6, U7, U5, A1, I5, C1, C2, I1–I4, U1–U4 | Resolved or decided earlier; unchanged | `a515b169` touches none of their evidence. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | phase 1 approved |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | phase 1 approved |
| FR-006 retry-drain | Yes | T029, T036, T041 | U8 resolved; U9 optional |
| FR-007 parse-bound | Yes | T030, T034, T035, T040, T041 | |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | D2 |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | D2 |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | D1 |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | D3 |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053 | |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | D3: duplicate copy, byte-identity asserted (T045, quickstart row) and `cmp`'d (T053) |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T053 | `pass` reachable in phases 2–4; phase 3's `retry_drain` now fails reliably on the scaffold |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001–T013 | |
| SC-001 items-traceable | Yes | item table, T053 | |
| SC-002 panic-terminal-1s | Yes | T004, T012 | |
| SC-003 parse-4MiB-budget | Yes | T030, T041 | |
| SC-004 owner-scan-50ms | Yes | T031, T041 | |
| SC-005 no-test-binaries-release | Yes | T053 | |
| SC-006 double-retry-one-discovery | Yes | T029, T041 | U9 optional |
| SC-007 hosts-no-copied-table | Yes | T003 | |
| SC-008 readiness-race-100 | Yes | T050, T052 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `RouteMatch.Read.operation_id` | data-model.md § RouteMatch | T002, T006 | consistent |
| `DegradedReason.SupervisorPanicked` | data-model.md § DegradedReason | T002, T004, T007, T008 | consistent |
| `Digest.is_unavailable` | data-model.md § Digest | T014, T019 | consistent |
| `Actual.PinUnreadable.detail` | data-model.md § Actual | T014, T019, T020 | consistent |
| `ChangeStream.endpoint` / `ChangeStream.generation` | data-model.md § ChangeStream | T014, T021 | consistent |
| `ServiceEndpoint.loopback` | data-model.md § ServiceEndpoint::loopback | T014, T017, T022 | consistent |
| `SupervisorHooks.ownership_probe` | data-model.md § SupervisorHooks and spawn_supervisor_with_hooks | T028, T031, T037 | consistent; section citation fixed (I15) |
| `SupervisorHooks.spawn_fault` | same | T028, T032, T038 | consistent |
| `SupervisorConfig.hooks` | removed by D2 | — | no task or artifact still names it |

**Constitution Alignment Issues:** none. VIII: every phase keeps a red commit of test files only, and phase 3's four
new tests are now designed to fail reliably and promptly on the neutral scaffold. IX: the D3 placement deviation stays
documented for the operator's tasks approval. VII: this report contains no absolute or temporary path. The scratch
prototype lived outside the repository and is not referenced by path.

**Unmapped Tasks:** none. (T033 is removed by D2; its ID is kept as a placeholder.)

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 52 active (T001 to T053, T033 removed)
- Coverage %: 100
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL, HIGH or MEDIUM finding. U8 is resolved, and a scratch prototype on the old machine confirms that the
  redesigned `retry_drain` fails on the phase 3 scaffold 100 times out of 100 without hanging. I14 and I15 are
  resolved.
- The tasks gate may proceed. The phase 2 OP-01 fix commit (T018 with D1), the T026 redo and phase 3 (T027 onward)
  can go ahead as written.
- Optional (U9): edit tasks.md T029 and research.md R5 by hand to add the exact intermediate `count == 2` check after
  the drained `Stopped`, so scenarios 4 and 7 are asserted separately.
- LOW findings A2, I6 and I7 can wait for the next design touch-up.
