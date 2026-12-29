---
analyzed_at: 2026-12-29T18:10:07Z
input_digest: sha256:560350878a3d3c2056c9d102ce1a5521696fb8a078cb9ed0ed3b3b92e45f796f
critical: 0
high: 5
medium: 1
low: 5
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. Inputs: spec.md, plan.md, tasks.md, research.md, data-model.md,
contracts/rust-api.md, quickstart.md, approvals.md, the phase 2 reviews (round 1, round 2) and the constitution. This
re-analysis is at `3d02a090`, which amends tasks/plan/data-model/research/contracts for the operator round
(`reviews/phase-2/round-2.md`, OP-01 and OP-02). Phase 1 is approved. Phase 2 is implemented and waits for the OP-01
fix commit. Phases 3 and 4 are open. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook.

**Focused check (requested).** For every task that edits a test file on its phase base, and for each phase's new
test binaries, this report asks one question: would the edit build when `tdd-check.sh` check 2 overlays it on the
phase base? The rule comes from `tooling/speckit/bin/story-suites.mjs` `compileRed`, L164-232, read in full. (The
script is not under `.specify/extensions/story/scripts/`. `tdd-check.sh` L191 loads it from `tooling/speckit/bin/`.)
`compileRed` accepts a base build error only when all of these hold:

- the base cargo suite exited 2;
- `unattributed` is 0. `story-test.sh` L448 counts every error-level message with no code (other than
  `CARGO_BIN_EXE_<name>`), or with no primary span, as unattributed;
- every error sits in an overlaid cargo test file;
- every code is one of E0425, E0412, E0433, E0599 or E0432;
- the scaffold suite exited 1;
- every target of every error is in the scaffold's `failed_binaries`.

`story-test.sh` L452-457 keys an error by code, message and span. An error in `tests/common/mod.rs` therefore carries
as its targets every binary that includes `common` and that cargo compiled before it stopped. The base build has no
`--keep-going`, so which errors are recorded depends on build order. Evidence for each verdict below: a cargo build
or a direct `rustc` run in a scratch directory, never in the worktree.

| Phase | Task | Edit to a test file on the phase base (or new binary) | Builds on the phase base? | Error | Finding |
|---|---|---|---|---|---|
| 2 | T018 (OP-01 fix) | `tests/common/mod.rs` (2), `reads.rs` (2), `stream.rs` (2), `latency.rs`, `status_mapping.rs`, `contract_check.rs`, `routes_classify.rs` to `ServiceEndpoint::try_from(SocketAddr::from(([127, 0, 0, 1], port))).expect(..)` | **Yes.** Built: base `a8ab7d7d` with HEAD's `tests/` and the T018 form applied. No error in any existing binary | none | — |
| 2 | T017 (new binary) | `endpoint_port_zero.rs:8` `assert_eq!(ServiceEndpoint::loopback(0), Err(EndpointError::ZeroPort))` | **No** | E0308 (and E0599 at L13) | I9 |
| 2 | T015, T016 (new) | `pin_unreadable.rs`, `stream_generation.rs` | no, as intended | E0599 only | — |
| 3 | T033 | `SupervisorConfig` literals gain `hooks:`: `supervision.rs` (2), `panic_status.rs`, `pin_unreadable.rs` | **No** | E0560 | I13 (OP-02) |
| 3 | T029 (new) | `retry_drain.rs` builds a `SupervisorConfig` literal for `spawn_supervisor` | **No form works** under the field design: E0560 on base with `hooks:`, E0063 on the scaffold and at HEAD without it | E0560 / E0063 | I10 |
| 3 | T031, T032 (new) | `owner_scan_blocking.rs`, `spawn_transient.rs` inject hooks through `SupervisorConfig { hooks: .. }` | **No** | E0560 (beside E0432) | I10 |
| 3 | T030, T035, T039 (new) | `parse_bound.rs`, `spawn_transient.rs` regression; `TempDir` and `FixedDiscovery` exist on base | yes, if they reach the supervisor through `CoreConfig`. Through `spawn_supervisor` they are the same as T029 | — | I10 |
| 4 | T047 (+ T043) | `tests/common/mod.rs`: `#[path = ".../examples/support/claims.rs"] pub mod claims;` (file absent on base) | **No** | rustc error **without a code**: "couldn't read `…/examples/support/claims.rs`: No such file or directory". Not E0583: a plain `mod x;` gives E0583, a `#[path]` include gives no code (checked with rustc 1.97). Counted as `unattributed` | I8 |
| 4 | T048 | `tests/common/mod.rs`: scratch names with `RandomState`, locator staleness check (std only) | yes on their own | — | — |
| 4 | T048 | `tests/common/mod.rs`: `TempDir::new` creates through `claims::create_fresh` (absent on base) | **No** | E0425 or E0433 (hidden behind I8). Targets include binaries that pass on the scaffold | U6 |
| 4 | T044, T045 (new) | `test_dirs.rs`, `packaging.rs`: `#[path = "../examples/support/claims.rs"]` | **No** | the same code-less "couldn't read" error | I8 |
| 4 | T050 (new) | `readiness_race.rs` (through `mod common;`) | **No** (inherits `common`) | as above | I8 |
| 4 | T047 | deletes `tests/common/claims.rs` | n/a. `story_test_changes` uses `--diff-filter=d`, so base keeps its copy | — | — |

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I8 | Inconsistency | HIGH | tasks.md:L439-460 (T043, red-test intro), L494-512 (T047, T048), L462-487 (T044, T045), L515 (T050), L536-546 (T053), L677-689 (Notes "Phase 4 and the scaffold check"); plan.md:L207-213, L236-246; research.md:L235-241, L279-281 | **Phase 4 cannot reach `tdd-check.sh 4` = `pass` as designed.** The final `tests/common/mod.rs` (T047) and the new `test_dirs.rs` and `packaging.rs` (T044, T045) include `examples/support/claims.rs` with `#[path]`. The phase adds that file in its scaffold (T043), so it does not exist on the phase 4 base. On the base, rustc stops with `error: couldn't read <path>: No such file or directory (os error 2)`. That error has a primary span but `code: null` (checked: rustc JSON gives code `None`; E0583 applies only to a `mod x;` without `#[path]`). `story-test.sh` L448 counts it as `unattributed`, and `compileRed` L174-176 refuses any run with `unattributed` > 0. The error is fatal at parse time and hits every binary with `mod common;` plus the two new ones, so check 2 reports `fail`. T053 then records a fail, and `verdict.sh` refuses the approval. The design (T043 Notes, plan § Risks, research.md R10) checked only the scaffold overlay, never the base. | Operator decision, at the same gate as OP-02. Options: (a) **keep the test-side claim file.** `tests/common/claims.rs` stays a test file and gains `check_claim_dir` and `create_fresh`, as `unimplemented!` stubs in the red commit. The example gets its own copy at `examples/support/claims.rs`, so FR-014 holds, but the claim code is duplicated, so the review checks that the two copies match. HEAD's tests then build on the base and fail on assertions or panics (exit 1). (b) **land `examples/support/claims.rs`, with the copied code and the two stubs, before `base.sh 4`.** The base then has every item the tests use. This changes the scaffold rule, since every phase has "exactly one scaffold commit". (c) **tooling mission:** accept the code-less "couldn't read" error for a `#[path]` target that is absent on base and present on the scaffold and at HEAD (a Rust analogue of FR-018 `moduleRed`). U6 must be solved as well. Whatever the choice, update T043, T044, T045, T047, T048, T053, the Notes, plan § Phases 4 and § Risks, and research.md R10. |
| U6 | Inconsistency | HIGH | tasks.md:L505-507 (T048), L38-45 (rule "Existing tests"); tooling/speckit/bin/story-test.sh:L452-457; story-suites.mjs:L201-207 | **Any fix for I8 must leave `tests/common/mod.rs` fully buildable on the phase 4 base.** T048 makes `TempDir::new` call `create_fresh`, which is absent on base: E0425 or E0433 in `tests/common/mod.rs`. The error's targets are every binary with `mod common;` that cargo compiled. On the phase 4 scaffold, `panic_isolation`, `panic_probe`, `panic_status`, `latency` (its test is ignored) and probably phase 3's `retry_drain`, `parse_bound` and `owner_scan_blocking` use neither `TempDir` nor the fake, so they pass. Condition 3 then fails even with an unresolved-item code. Option (c) of I8 alone is therefore not enough. | Choose an I8 option in which every name `tests/common/mod.rs` uses exists on the phase 4 base (I8 (a) or (b)). Otherwise the tooling change must also relax condition 3 for errors in shared test modules. State this in the "Existing tests" rule, which today names only phases 2 and 3. |
| I9 | Inconsistency | HIGH | tasks.md:L189-191 (T017), L205-213 (T018 fix round), L259-261 (T026 redo); crates/studio-core/tests/endpoint_port_zero.rs:8 | **Phase 2: the OP-01 fix alone does not make `tdd-check.sh 2` pass.** A build of base `a8ab7d7d` with HEAD's `tests/` and the T018 form applied confirms that every existing binary builds. The new binary `endpoint_port_zero.rs` fails with **E0308** at L8 (`expected ServiceEndpoint, found Result<_, EndpointError>`), beside E0599 at L13. E0308 is not an unresolved-item code, so `compileRed` refuses it (L194). Round 1 did not show it because cargo stopped at `routes_classify` (no `--keep-going`). Whether the next run records it depends on build order. T026's redo expects "build errors only in the new binaries … with unresolved-item codes", and T018 restricts the fix commit to seven files, which excludes `endpoint_port_zero.rs`. | In the same OP-01 fix commit, change L8 to `assert_eq!(ServiceEndpoint::loopback(0).err(), Some(EndpointError::ZeroPort));`. A build confirms it gives only E0599 on base; it asserts the same value, and the scaffold run still fails on it (`Ok` for port 0). Add `endpoint_port_zero.rs` to T018's fix-commit file list. Have T026 record this file's red-to-HEAD diff for the review. |
| I10 | Underspecification | HIGH | tasks.md:L297-298 (OP-02 second bullet), L313-317 (options (b), (c)), L337-344 (T029), L360-366 (T031, T032) | **OP-02 does not cover the phase 3 new binaries fully.** Under the `hooks` field design (options (b), (c)), a new binary that builds a `SupervisorConfig` literal has no buildable form. T029 `retry_drain` goes through `spawn_supervisor`, and T031 and T032 inject hooks. With `hooks:` the literal gives E0560 on the base; without it, E0063 on the scaffold and at HEAD (HEAD fails). The OP-02 text only says new binaries "must not write `hooks:`". Option (b) as worded accepts E0560/E0063 only "in files that exist on the base", so it would not cover T029, T031 or T032. | Add T029, T031 and T032 (and T030 if it uses `spawn_supervisor`) to OP-02. If the operator picks (b), extend it to new binaries. Under (a), new binaries call `spawn_supervisor_with_hooks` and keep `hooks`-free literals, which build on both trees (E0432 on base only for the hook imports). |
| I13 | Inconsistency | HIGH | tasks.md:L278-319 (open question OP-02), L326-333 (T028), L367-373 (T033); data-model.md § SupervisorConfig; contracts/rust-api.md hidden table; plan.md § Phases 3 | **OP-02 is still open:** T028 and T033 as written give E0560 on the phase 3 base in `supervision.rs` (two literals), `panic_status.rs` and `pin_unreadable.rs`. All four binaries pass on the scaffold, so `tdd-check.sh 3` = `fail`. The tasks record this correctly and phase 3 does not start, but the design documents still describe the field as the plan. | Operator decision among (a), (b), (c) (planner suggestion: (a)), at the same gate as I8, I9 and I10. Then update tasks, data-model, contracts, plan and research R7/R8 to match. |
| I11 | Inconsistency | MEDIUM | plan.md:L71 (Constitution Check VIII "pass"); tasks.md:L674-676 (Notes: "each phase's `tdd-check.sh N` is expected to report `pass`"), L36 | Plan VIII is marked `pass` and the Notes expect `pass` in every phase. As the artifacts stand, phase 2 (I9), phase 3 (I13, I10) and phase 4 (I8, U6) cannot reach `pass`. The constitution is not violated (red-first is kept; only the tooling's acceptance fails), but the pass claim is unsupported. | After the operator decides, update the VIII row (and § Risks "Red-evidence tooling") to name the conditions it rests on, or mark it conditional until they are resolved. |
| I12 | Inconsistency | LOW | tasks.md:L208 (T018 fix round: "the eight files listed above"); research.md:L215 (R9: "11 calls … 9 in the core's integration tests"); plan.md:L186 ("all 11 calls") | T018 lists seven files (10 calls), not eight; `grep -rn "::loopback(" crates/studio-core/tests` at HEAD agrees. R9's count predates phase 1's `routes_classify` caller (accepted in round 1 R1-04). | Say "the seven files" (eight with I9's `endpoint_port_zero.rs`). Refresh the R9 count at the next design touch-up. |
| U7 | Underspecification | LOW | tasks.md:L456-457, L497-499 (T047); research.md:L281 | The red-test intro gives `#[path = "../examples/support/claims.rs"]`, which is right for crate roots under `tests/`. In `tests/common/mod.rs`, a `#[path]` resolves against `tests/common/`, so it must be `../../examples/support/claims.rs`. T047 says only "a `#[path]` to `examples/support/claims.rs`". Moot if I8 (a) is chosen. | Give the `tests/common/mod.rs` spelling next to the crate-root one. |
| A2 | Ambiguity | LOW | research.md:L124-126 (R6) | Carried forward unchanged: "over-counts" (L124) and "a lower bound on true YAML depth" (L126) read as contradictory. The intended meaning is "not an upper bound". | At the next design touch-up, reword L126. |
| I6 | Inconsistency | LOW | research.md:L163 (R6 Tests case 3); quickstart.md:L52; tasks.md:L355-356 (T030 case 3) | Carried forward unchanged: only T030 carries the "starts at column 0 and has no other block indicator" qualifier for the admitted 128-level line. | Add the qualifier to R6 Tests case 3 and the quickstart row. |
| I7 | Inconsistency | LOW | research.md:L318 (R11 leftover-parse row); tasks.md:L406-414 (T041) | Carried forward: the R11 row lists the staircase without "repeated or padded to 4 MiB". T041 has it right. | Write it that way when T041 fills the row. |

### Previous findings

| ID | Status | Evidence |
|----|--------|----------|
| A2, I6, I7 (LOW) | Unchanged | 3d02a090 touches research.md only in R9; line numbers shifted. |
| U5, A1, I5, C1, C2, I1, I2, I3, I4, U1, U2, U3, U4 | Resolved or decided by the operator; unchanged | C1 (mission 014) holds. Phase 2 round 1 R1-01 showed that its per-binary condition 3 also limits edits to existing binaries; OP-01, OP-02, I8 and U6 are consequences. C2/I4: the scaffold overlay of phase 4 still compiles (the scaffold has the support file); only the base side fails (I8). |

**OP-01 wording (phase 2), verified.** `TryFrom<SocketAddr> for ServiceEndpoint` is public with
`type Error = EndpointError` at base `a8ab7d7d` (endpoint.rs L71-84), scaffold `40d783c1` (from L78) and `f3cb4ff5`
(L81-94), as T018 cites. On base it returns `Self::loopback(port)`, which is generation 0, the same value the old
callers got, so behaviour is unchanged. `EndpointError` derives `Debug`, so `.expect` builds. `TryFrom` is in the
edition-2021 prelude. `reads.rs` already imports `SocketAddr` (T018 handles that case). The arguments are `port`,
`4173` and `4001`, as T018 says. A cargo build of the base with HEAD's tests and the T018 form gives no error in any
existing binary. The only remaining base error outside the unresolved-item codes is I9.

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | phase 1 approved |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | phase 1 approved |
| FR-006 retry-drain | Yes | T029, T036, T041 | T029 blocked with OP-02 (I10) |
| FR-007 parse-bound | Yes | T030, T034, T035, T040, T041 | |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | OP-02 (I13, I10) |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | OP-02 (I13, I10) |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | I9 |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | I8, U6 |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053 | |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | I8 option (a) keeps FR-014 by duplicating the claim code |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T053 | `tdd-check` pass not reachable in phases 2–4 as written (I8, I9, I10, I13) |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001–T013 | |
| SC-001 items-traceable | Yes | item table, T053 | |
| SC-002 panic-terminal-1s | Yes | T004, T012 | |
| SC-003 parse-4MiB-budget | Yes | T030, T041 | |
| SC-004 owner-scan-50ms | Yes | T031, T041 | |
| SC-005 no-test-binaries-release | Yes | T053 | |
| SC-006 double-retry-one-discovery | Yes | T029, T041 | |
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
| `ServiceEndpoint.loopback` | data-model.md § ServiceEndpoint | T014, T022 | consistent (T018 callers move to `TryFrom<SocketAddr>`) |
| `SupervisorConfig.hooks` | data-model.md § SupervisorConfig | T028, T033 | cited. The field itself is the subject of OP-02 (I13); option (a) removes it |
| `SupervisorHooks.ownership_probe` / `.spawn_fault` | data-model.md § SupervisorConfig | T028, T031, T032, T037, T038 | consistent |

**Constitution Alignment Issues:** none. No artifact conflicts with a MUST principle. VIII (red-first) is kept by
every design. The failures above are failures of the story tooling's acceptance of red evidence (I8, I9, I10, I13);
the plan's VIII "pass" claim depends on them (I11).

**Unmapped Tasks:** none.

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 53 (T001 to T053)
- Coverage %: 100
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL issue. The five HIGH findings each stop a phase's `tdd-check.sh` from reaching `pass`, so the
  operator should settle all of them at one gate before the phase 2 fix commit and before phase 3 starts:
  - I9: add the `endpoint_port_zero.rs:8` change to the OP-01 fix commit;
  - I13 and I10: choose option (a), (b) or (c) for OP-02, covering the new phase 3 binaries;
  - I8 and U6: choose a phase 4 layout in which `tests/common/mod.rs` and the new phase 4 binaries build on the
    phase 4 base.
- Then the planner amends tasks.md (T017/T018/T026; T028–T033; T043–T048, T053, Notes), plan.md (VIII row,
  § Phases 3 and 4, § Risks), data-model.md, contracts/rust-api.md and research.md R7, R8, R9 and R10. Re-run
  `/speckit-squad-analyze` and the tasks gate after that.
- The LOW findings (I12, U7, A2, I6, I7) can wait for the next design touch-up.
