---
analyzed_at: 2026-12-29T18:34:28Z
input_digest: sha256:deaff10d73944cda013fb783c0caa39451ad8f3c28b2548fc563b1406144f0ba
critical: 0
high: 0
medium: 1
low: 5
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. Inputs: spec.md, plan.md, tasks.md, research.md, data-model.md,
contracts/rust-api.md, quickstart.md, the constitution and the story tooling (`tooling/speckit/bin/story-suites.mjs`
`compileRed`, `tooling/speckit/bin/story-test.sh`, `.specify/extensions/story/scripts/{tdd-check,scaffold,common}.sh`,
`.specify/extensions/story/story-config.yml`). This re-analysis is at `53448296`, which applies operator decisions D1
to D3 and fixes I11 and I12 after the previous report (`cac884ae`: 5 high, 1 medium, 5 low). Phase 1 is approved.
Phase 2 is implemented and waits for the OP-01 fix commit. Phases 3 and 4 are open. `.specify/extensions.yml`
registers no `before_analyze` or `after_analyze` hook.

**Base-buildability check (requested), repeated for phases 2 to 4.** For each phase this check asks: do the final
test files build when `tdd-check.sh` check 2 overlays them on the phase base? If not, does `compileRed` accept every
error? It accepts only when all of these hold: the base cargo suite exited 2; `unattributed` is 0; every error is in
an overlaid cargo test file; every code is E0425, E0412, E0433, E0599 or E0432; the scaffold suite exited 1; and every
target of every error is in the scaffold's `failed_binaries`.

Each build was done in a scratch copy made with `git archive`, never in the worktree. I used
`cargo build -p studio-core --tests --keep-going --message-format=json`, so that every error shows. `story-test.sh`
builds without `--keep-going` and so records a subset. Note on method: `git archive` keeps commit-time mtimes, and
cargo's fingerprint does not depend on the checkout path. A shared target directory can therefore reuse another
tree's library. The first scaffold build did exactly that, so every tree was rebuilt after `touch`. `tdd-check.sh`
worktrees get checkout-time mtimes, so the tooling is not affected.

| Phase | Tree built | Planned test edits applied | Result | Verdict |
|---|---|---|---|---|
| 2 | base `a8ab7d7d` + HEAD's `crates/studio-core/tests/` | T018 `try_from(SocketAddr::from(([127, 0, 0, 1], <arg>))).expect(..)` in the seven files (10 calls); D1 `.err()` rewrite of `endpoint_port_zero.rs:8` | 28 errors, **all E0599**: `pin_unreadable` 6, `stream_generation` 20, `endpoint_port_zero` 2 (L8 `err`, L13 `unwrap_or_else`). No error in an existing binary or in `tests/common/`. No E0308, no error without a code | accepted (all three fail on the scaffold: `unimplemented!` or `loopback(0)` is `Ok`) |
| 2 | scaffold `40d783c1` + the same tests | as above | 0 errors | — |
| 3 | HEAD's `src/` (phase 2 green; the fix commit touches only tests) + the fixed tests + four prototype binaries shaped like T029–T032: `use studio_core::supervisor::{spawn_supervisor_with_hooks, SupervisorHooks};`, `hooks`-free `SupervisorConfig` literals, `SupervisorHooks::default()`, `SupervisorHooks { ownership_probe: Arc::new(move \|pid: i32, port: u16\| -> Option<bool> {..}), ..SupervisorHooks::default() }` and the `spawn_fault` form, `handle.retry()`, `within("stop", handle.stop())` | none to existing files (D2) | **exactly one E0432 per new binary**, at the `use` line. No follow-on error. An untyped closure (`\|pid, port\|`) gave no E0282 either, so the planner's annotation rule is a harmless precaution | accepted, provided each new binary fails on the scaffold (see U8) |
| 3 | same + T028 prototype scaffold (`SupervisorHooks` with `Default`; `spawn_supervisor_with_hooks` that drops `hooks` and calls `spawn_supervisor`) | — | 0 errors. `cargo clippy -p studio-core --lib -- -D warnings` is clean | — |
| 4 | phase 3 tree (its stand-in base) + HEAD-like `tests/common/claims.rs` (new doc comment, `check_claim_dir`, `create_fresh`, `<tmp>/studio-core-test-ports-<euid>`), HEAD-like `tests/common/mod.rs` (`TempDir::new` through `claims::create_fresh` with `RandomState` names; a locator from `current_exe()` + `CARGO_MANIFEST_DIR`, no `CARGO_BIN_EXE`), prototype `test_dirs.rs` and `packaging.rs` through `mod common;` | D3 in-place edits; nothing deleted | `cargo test --no-run`: **0 errors**. That includes the base's `src/bin/studio-fake-service.rs`, which `#[path]`-includes the overlaid HEAD `claims.rs` and needs only `std`, `libc` (a normal unix dependency) and `studio_core::supervisor::PortPicker`. `packaging` then fails at run time on the `[[bin]]` assertion (exit 1) | check 2 = raw exit 1, no `compileRed` needed |
| 4 | same + `examples/support/claims.rs` (the scaffold copy) | — | `cargo metadata` lists no new target (no `main.rs` under `examples/support/`) | check 3 = raw exit 1 |

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U8 | Underspecification | MEDIUM | tasks.md:L348-356 (T029), L327-334 (T028 neutral body), L342-346 (red-test intro); research.md:L98-104 (R5 Test); tooling/speckit/bin/story-test.sh (no run timeout) | **On the neutral phase 3 scaffold, `retry_drain` can pass, or hang.** Because T028's body delegates (deviation 2), the scaffold and the red-commit runs execute T029 against the old, non-draining machine. There, the queued second retry runs a third discovery right after the second `Stopped` is published. R5's "expect exactly one more discovery" after observing that `Stopped`, and the companion "one further retry gives exactly one more discovery", are then timing-dependent. If the test reads the count before the third `locate()`, both checks pass. `retry_drain` would then pass on the scaffold, condition 3 of `compileRed` would refuse its E0432, and `tdd-check.sh 3` would report a flaky `fail`. Second risk: if the gate is a one-shot `recv`, the third `locate()` blocks while the test holds the sender. `story-test.sh` has no timeout, so the check can stall. `parse_bound` (R6 reasons about every case on base behaviour, with its own timeout and `shutdown_background`), `owner_scan_blocking` (asserts the probe ran) and `spawn_transient` (counts through the injector) are designed to fail on the scaffold. | In T029 and R5: read the discovery count only after `handle.stop()` has returned. Commands are processed in order, so every earlier retry has run by then: 2 then 3 with the drain, 3 then 4 without it on the scaffold. Release the gate for good (drop the sender or set a flag) so that later `locate()` calls never block. For T029 to T032, state that every wait is bounded (the `HARNESS_DEADLINE` helpers), so that on the scaffold a test fails instead of hanging. |
| I14 | Inconsistency | LOW | quickstart.md:L56 (`packaging` row); tasks.md:L543-546 (T045) | T045 adds the D3 regression assertion that `tests/common/claims.rs` and `examples/support/claims.rs` are byte-identical. The quickstart `packaging` row does not list it (53448296 did not touch quickstart.md). | Add "the two `claims.rs` copies are byte-identical (D3)" to the row. |
| I15 | Inconsistency | LOW | tasks.md:L336 (T028) | T028 cites "data-model.md § SupervisorConfig". That section is now titled "SupervisorHooks and spawn_supervisor_with_hooks (hidden, new); SupervisorConfig unchanged". The field citations `SupervisorHooks.ownership_probe` and `.spawn_fault` still resolve. | Cite "data-model.md § SupervisorHooks and spawn_supervisor_with_hooks". |
| A2 | Ambiguity | LOW | research.md:L125-127 (R6) | Carried forward unchanged. "over-counts" (L125) and "a lower bound on true YAML depth" (L127) read as contradictory. The intended meaning is "not an upper bound". | Reword L127 at the next design touch-up. |
| I6 | Inconsistency | LOW | research.md:L163 (R6 Tests case 3); quickstart.md:L52; tasks.md:L368-369 (T030 case 3) | Carried forward unchanged. Only T030 carries the "starts at column 0 and has no other block indicator" qualifier for the admitted 128-level line. | Add the qualifier to R6 case 3 and to the quickstart row. |
| I7 | Inconsistency | LOW | research.md:L336 (R11 leftover-parse row); tasks.md:L428-431 (T041) | Carried forward unchanged. The R11 row lists the staircase without "repeated or padded to 4 MiB". T041 has it right. | Write it that way when T041 fills the row. |

### Previous findings, one by one

| ID (sev.) | Status | Evidence |
|----|--------|----------|
| I9 (HIGH) | **Resolved** | D1 is in T017 (L200-204), T018 (L216, L226-230: eight files), T026 redo (L278-285: coded unresolved-item errors only, new binaries only, the hunk quoted), R9 and plan § Phases 2. The scratch build of base `a8ab7d7d` with the T018 and D1 edits gives only E0599, only in the three new binaries. The scaffold build is clean. |
| I13 (HIGH) | **Resolved** | D2 option (a) is in tasks (Decision D2 L299-320, T028, T037, T039, T042), data-model § SupervisorHooks…, contracts hidden table (row "`spawn_supervisor_with_hooks`"; the `SupervisorConfig::hooks` row is gone), plan (Semver, VIII, Phases 3, Risks) and research R5, R7, R8. A search finds no remaining `hooks:` literal or `SupervisorConfig::hooks` in any artifact. Phase 3 edits no existing test file (T042 checks it with `git diff --stat`). |
| I10 (HIGH) | **Resolved** | T029–T032 import `spawn_supervisor_with_hooks` / `SupervisorHooks` with `use` and keep `hooks`-free literals. Prototypes of all four shapes give exactly one E0432 each on the phase 3 base and build on the prototype scaffold. What is left is whether `retry_drain` fails on the scaffold at run time (U8). |
| I8 (HIGH) | **Resolved** | D3 option (a): no test file `#[path]`-includes a file the base lacks (tasks L470-471, L489-491, T047 L570-572; research R10). The scratch build of the phase 4 stand-in base with HEAD-like `tests/common/{claims,mod}.rs`, `test_dirs.rs` and `packaging.rs` has no build error at all. |
| U6 (HIGH) | **Resolved** | `tests/common/claims.rs` is changed in place, never deleted (T047 L572-574), so check 2 overlays HEAD's copy, which has `create_fresh`. The rule "Existing tests" (L47-51) now names the shared-module and code-less-error constraints. The build above shows `tests/common/mod.rs` calling `claims::create_fresh` without error. |
| I11 (MEDIUM) | **Resolved** | plan.md Constitution Check VIII lists the four conditions of the expected `pass` per phase. The tasks Notes "Expected `tdd-check.sh` results" (L762-772) give each phase's expected base log. The scratch builds agree for phases 2, 3 and 4 (subject to U8 for phase 3). |
| I12 (LOW) | **Resolved** | T018 says "seven files, 10 calls … eight files in all". R9 and plan Scale/Scope say 12 calls on the phase 2 base. `git grep "loopback(" a8ab7d7d` agrees: 10 in seven test files, plus the unit test and `TryFrom`. |
| U7 (LOW) | **Resolved (moot)** | No test file includes `examples/support/claims.rs`, so the `tests/common/` spelling of the path no longer arises. |
| A2, I6, I7 (LOW) | Unchanged | Carried forward above, with refreshed line numbers. |
| U5, A1, I5, C1, C2, I1, I2, I3, I4, U1, U2, U3, U4 | Resolved or decided earlier; unchanged | C2 is restated for D3 in the tasks Notes "Phase 4 and the scaffold check": the base and scaffold overlays carry HEAD's helpers, so the claim, scratch-name and staleness cases pass there. The red commit shows them red, and T053 records the red-to-HEAD diff. |

### Planner deviations (judged on request)

1. **D3's test-side stubs move from the scaffold to the red commit: acceptable, and forced by the tooling.**
   `scaffold.sh` refuses a scaffold commit for which `story_test_changes` (`test_pathspec`, which includes
   `:(glob)crates/*/tests/**`) lists any file. So the stubs as relayed could not be recorded. The red commit may change
   test files, and `tests/common/claims.rs` is one. The substance of D3 (a) is unchanged: the claim code stays
   test-side, the example gets a duplicate, nothing `#[path]`-includes a file missing on base, and `tests/common/mod.rs`
   builds on base. The red commit still runs on the scaffold code, where the new claim cases panic in the stubs, so
   check 1's exit 1 holds. Check 2 and check 3 cannot see the claim cases red (the overlays carry HEAD's
   implementation). The tasks say so (Notes, "Phase 4 and the scaffold check") and compensate with the red-to-HEAD
   diff and the `cmp` at the red commit and at HEAD (T053). The deviation is recorded openly in Decision D3, the Notes
   and plan § Operator decisions. It changes where the operator's decision lands, not what it decides. The operator's
   tasks approval is where it is accepted (constitution IX). Not a finding.
2. **Neutral `spawn_supervisor_with_hooks` instead of `unimplemented!`: acceptable, and a better red.** The rule
   "Red before green" allows "`unimplemented!` or a neutral value". `scaffold.sh` asks for "signatures and no
   behaviour", and delegating to `spawn_supervisor` adds none. The prototype builds and passes clippy with
   `-D warnings`. It makes the scaffold check meaningful: each new test must fail against today's behaviour (no drain,
   no pre-pass, hooks never consulted), not on a stub panic. T031's "probe ran" assertion and T032's injector counts
   were added for that reason, and R6 already reasons about each `parse_bound` case on base behaviour. The cost: every
   new phase 3 test must fail *reliably and promptly* against the old machine. `retry_drain` as designed does not
   guarantee that (U8).

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | phase 1 approved |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | phase 1 approved |
| FR-006 retry-drain | Yes | T029, T036, T041 | U8 |
| FR-007 parse-bound | Yes | T030, T034, T035, T040, T041 | |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | D2 |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | D2 |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | D1 |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | D3 |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053 | |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | D3: duplicate copy, byte-identity asserted (T045) and `cmp`'d (T053) |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T053 | `pass` reachable in phases 2–4 per the scratch builds (phase 3 subject to U8) |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001–T013 | |
| SC-001 items-traceable | Yes | item table, T053 | |
| SC-002 panic-terminal-1s | Yes | T004, T012 | |
| SC-003 parse-4MiB-budget | Yes | T030, T041 | |
| SC-004 owner-scan-50ms | Yes | T031, T041 | |
| SC-005 no-test-binaries-release | Yes | T053 | |
| SC-006 double-retry-one-discovery | Yes | T029, T041 | U8 |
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
| `ServiceEndpoint.loopback` | data-model.md § ServiceEndpoint::loopback | T014, T017, T022 | consistent (T018 callers use `TryFrom<SocketAddr>`; T017 asserts through `.err()`) |
| `SupervisorHooks.ownership_probe` | data-model.md § SupervisorHooks and spawn_supervisor_with_hooks | T028, T031, T037 | consistent: `Fn(i32, u16) -> Option<bool>` matches T031's typed closure. T028's section name is stale (I15) |
| `SupervisorHooks.spawn_fault` | same | T028, T032, T038 | consistent: `Fn(u32) -> Option<std::io::Error>` matches T032 |
| `SupervisorConfig.hooks` | removed by D2 | — | no task or artifact still names it |

**Constitution Alignment Issues:** none. VIII: every phase keeps a red commit of test files only. The phase 4 red
commit also carries test-side stubs, under `crates/studio-core/tests/`, which `test_pathspec` counts as test files.
The plan's VIII "pass" now states its conditions (I11 resolved). IX: the D3 placement deviation is documented for the
operator's tasks approval. VII: this report contains no absolute or temporary path.

**Unmapped Tasks:** none. (T033 is removed by D2; its ID is kept as a placeholder.)

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 52 active (T001 to T053, T033 removed)
- Coverage %: 100
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL or HIGH finding: the five HIGH findings of `cac884ae` (I8, I9, I10, I13, U6) are resolved. Scratch
  builds confirm that phase 2's final tests (after the OP-01 fix with D1), phase 3's (D2) and phase 4's (D3) build on
  their bases with only accepted errors (phases 2 and 3) or none (phase 4).
- The tasks gate may proceed. Before phase 3's red commit, settle U8 by manually editing tasks.md T029 (and research.md
  R5): read the discovery count after `handle.stop()`, release the gate for good, and bound every wait in T029 to
  T032. Otherwise `tdd-check.sh 3` can fail intermittently or stall.
- The phase 2 OP-01 fix commit (T018 with D1) and the T026 redo can go ahead as written.
- LOW findings (I14, I15, A2, I6, I7) can wait for the next design touch-up.
