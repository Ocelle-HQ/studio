---
analyzed_at: 2026-12-21T17:16:05Z
input_digest: sha256:de3c873f8e152d38e86697c6839ad64aca188038338fd2fe66dae455a64a2419
critical: 0
high: 2
medium: 2
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups` (spec.md, plan.md, tasks.md, with research.md, data-model.md,
contracts/rust-api.md, quickstart.md and the round-1 squad records). Analysed at tasks commit `471dafb`. No
`before_analyze` or `after_analyze` hooks are registered in `.specify/extensions.yml`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Inconsistency | HIGH | tasks.md:L454-461 (Notes), T013, T026, T042, T052; spec.md:L303-305 (FR-017); `.specify/extensions/story/scripts/tdd-check.sh`:L66-73, L93-100; `.specify/extensions/story/scripts/common.sh`:L111-142; `tooling/speckit/bin/story-test.sh`:L51-57; `.specify/extensions/story/story-config.yml` (test_command); `.claude/skills/speckit-story-review/SKILL.md` step 3; `.claude/skills/ocelle-run/SKILL.md` fold step 4 | **Verified, not an assumption.** Check 2 of `tdd-check.sh` checks out the phase's final test files (every file matching `test_pathspec` changed base..HEAD, deletions excluded) on top of the phase base and runs the full `story-test.sh`, which runs `cargo test --workspace`. Every phase's final tests use API or files that the phase adds. Phase 1: `classify`, `RouteMatch`, `DegradedReason::SupervisorPanicked`. Phase 2: `Actual::PinUnreadable`, the `ChangeStream` accessors, `.expect` on the `loopback` `Result`. Phase 3: the `hooks: SupervisorHooks` field in the `tests/supervision.rs` literals. Phase 4: `#[path = "../examples/support/claims.rs"]`, which is under `examples/`, so it is not overlaid and is missing on the base. One target that fails to compile aborts the whole cargo build, so no test runs and no `test result: FAILED` line appears. `story-test.sh` L54 then exits 2 ("unusable (build error)"). `check_red_exit` records `final tests on base: unusable red evidence (exit 2, expected assertion exit 1)`, and the status becomes `fail` in all four phases. I reproduced this with a throwaway crate outside the repository: one integration test that fails an assertion and one that uses a missing function. `story-test.sh` exited 2, and the assertion test never ran. Consequences: (1) the story review procedure records each `fail` problem as a blocking finding, so no phase review can approve on the planned design; (2) the optional history fold requires `tdd-check.sh N` to report `pass`; (3) the only way through is the operator's `accept` at the escalation gate after review rounds are used up. FR-017 ("a compile failure counts as failing") conflicts directly with the tooling contract (exit 2 = unusable). tasks.md states the conflict and hands it to review and the operator, but does not resolve it. Not CRITICAL: no constitution MUST is broken. Red commits are still committed alone and fail on assertions (VIII), nothing is skipped or disabled (X), and the tasks do not relax a standard on their own (IX). | Resolve with an operator decision at the tasks gate, before `/speckit-story-implement` phase 1. Either (a) change `tdd-check.sh` first, as its own governance-security change landed before this mission: when `scaffold.sha` exists and the scaffold check gives exit 1, accept exit 2 on the base. Phase 4 still needs a separate answer (see C2). Or (b) record an operator-approved exception per the constitution's Governance section: scope is check 2 of phases 1–4 of this feature, with a rationale and a sunset. The review prompt and the fold step should then cite it, so the reviewer does not raise it as a blocking finding in every round. Until then, do not mark the plan's Constitution Check VIII row as a clean "pass" without this caveat. |
| I1 | Inconsistency | HIGH | tasks.md:L344-350 (T044), L364-370 (T047), L381-384 (T050); data-model.md:L75-76 (Fake-service locator); research.md:L211-219 (R10); plan.md:L141-143, L200-205 | The staleness rule disagrees across documents. data-model.md, research.md R10 and plan.md refuse the fake only when it is missing or older than a file under `src/` or `examples/`. T044 and T047 also refuse a fake older than the crate's `Cargo.toml` or the workspace `Cargo.lock` (from the verify-1 implementer note on PLAN-CI-PERF-1-003). The task constraint contradicts the canonical one in data-model.md. The stricter rule also fails its own confirmation step in T047. In a throwaway crate, a comment-only manifest edit plus a lockfile touch, followed by `cargo build --examples`, did **not** relink the example (its mtime stayed older than both files). A lockfile change that does not affect studio-core's dependency graph will not relink it either. So the locator would refuse a correct fake, and the remedy it names would not clear the refusal. T047 already says to escalate in that case. | Decide the rule before phase 4 and update data-model.md, research.md R10, plan.md § Risks, and T044, T047 and T050 to match. Options: drop `Cargo.toml` and `Cargo.lock` from the comparison and keep R10's sources-only rule, documenting the gap verify-1 named; or name a remedy that really relinks the fake (for example `touch` of the example source, or a `cargo clean -p studio-core` step). Do not keep a T044 red assertion for a rule that has no working remedy. |
| C2 | Coverage | MEDIUM | tasks.md:L329-331 (phase 4 has no scaffold), L459-461 (Notes) | The Notes say the "final tests on scaffold" check gives the assertion-level red. Phase 4 has no scaffold commit, because its helpers live in test files. So `scaffold.sha` is missing, and `tdd-check.sh` check 3 is skipped (`vs_scaffold=null`). Check 2 still fails with exit 2 (C1). For phase 4, nothing in the tooling checks that the *final* `test_dirs.rs` and `packaging.rs` still fail against pre-change code. Only the red commit, with its `unimplemented!` stubs, is checked. | Correct the Notes for phase 4. Have the phase 4 review diff the red commit against HEAD for `tests/test_dirs.rs`, `tests/packaging.rs` and `tests/common/` (no weakening), and cover phase 4 explicitly in the C1 decision. |
| U1 | Underspecification | MEDIUM | spec.md:L190-193 (US6 scenario 1), L289-290 (FR-012); tasks.md:L333-339 (T043), L364-365 (T047) | US6 scenario 1 and FR-012 require an "unpredictable name" for each scratch directory. T047 implements it with `RandomState`, but no test asserts it. T043 covers `create_fresh` (refuses an existing path, mode 0700) and the claim-directory checks only. This acceptance criterion has no test. | Add an assertion to T043, for example that two scratch directories created in a row get different names that are not derived from the pid or the test name alone. Otherwise record in tasks.md why the property is verified only by review. |
| U2 | Underspecification | LOW | tasks.md:L373-378 (T049 (b)); research.md:L232-234 | T049 (b) needs the fake to "withhold readiness until a signal file the test never writes". The current fake has no such mode. Its modes are `ready`, `crash-after`, `exit-at-start`, `never-ready`, `ignore-term`, `serve-modified`, `serve-503`, `alive-no-bind`, `fork-child`, `reset-first` and `host`, and no phase 4 task adds one. Case (c)'s pid file already exists: `launch-<n>.json` records `pid`. | State in T049 that (b) uses the existing `never-ready` mode, or add a task that adds the signal-file mode to `examples/studio-fake-service/main.rs` in phase 4. |
| I2 | Inconsistency | LOW | research.md:L250-259 (R11 table); quickstart.md:L166 (parse_bound row); tasks.md:L248-260 (T030) | The `parse_bound` case numbering drifts. R11 calls the late matching parse "parse_bound 3", but in T030 it is case 4. Case 3 in T030 is the compact same-line nesting, which has no R11 row and is missing from the quickstart row. | When R11 is filled in phase 3, renumber its rows to T030's cases, add the compact-nesting row, and add that case to the quickstart `parse_bound` row. |
| I3 | Inconsistency | LOW | spec.md:L271-274 (FR-006); research.md R5; plan.md:L217-218 | FR-006 still says retries queued before the stopped state "MUST be drained" with no exception. The operator-accepted drain-to-publish window (PLAN-CORRECTNESS-1-006 (a)) is recorded only in research.md and plan.md, as verify-1 noted. Under that option this is allowed, but a reader of spec.md alone misses it. | Optional: add one sentence to spec.md FR-006 pointing to the accepted window. Not needed for implementation. |
| U3 | Coverage | LOW | triage/006-studio-core-follow-ups.md:L23-24; spec.md SC-001; tasks.md:L404-427 (Traceability) | SC-001 asks that each of the fifteen Studio #31 items trace to a requirement "traceable in tasks". The traceability table maps FRs, not #31 items, so the item-to-FR mapping is implicit. The triage's "possibly `Core::timings()`" is not dropped or deferred anywhere in spec, plan or tasks. | Add a short item → FR column or note to tasks.md § Traceability, and one line in spec.md Assumptions or plan.md saying that `Core::timings()` is out of scope. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | SPEC-3-01 order covered (T005, T006, T003 `http::Uri` branch) |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | CHANGELOG untouched (T025, T026 diff check) |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | |
| FR-006 retry-drain | Yes | T029, T036, T041 | see I3 |
| FR-007 parse-bound | Yes | T030, T034, T035, T040, T041 | see I2 |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | 11 calls match the base tree (9 in tests, 2 in `endpoint.rs`) |
| FR-012 scratch-and-claim-dirs | Yes | T043, T046, T047, T050 | see U1 |
| FR-013 fake-out-of-release | Yes | T009, T044, T045, T047, T050, T052 | see I1 |
| FR-014 no-dependency-on-tests | Yes | T046, T052 | |
| FR-015 no-unread-logs | Yes | T044, T048 | |
| FR-016 readiness-race-integration | Yes | T049, T051 | see U2 |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T052 | see C1, C2 |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001–T013 | |
| SC-001 traceability-and-evidence | Yes | T052, Traceability table | see U3 |
| SC-002 panic-terminal-within-1s | Yes | T004, T012 | |
| SC-003 pathological-doc-within-budget | Yes | T030, T041 | |
| SC-004 timer-lateness-50ms | Yes | T031, T041 | |
| SC-005 no-test-binary-in-release | Yes | T045, T052 | |
| SC-006 double-retry-one-discovery | Yes | T029, T041 | |
| SC-007 hosts-copy-no-table | Yes | T003, T006 | |
| SC-008 readiness-race-100-runs | Yes | T049, T051 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `RouteMatch.Read.operation_id` | data-model.md:L5-15 | T002, T006 | cited; rule order matches T006 |
| `DegradedReason.SupervisorPanicked` | data-model.md:L17-29 | T002, T007, T008 | cited; generation 1 and hint value match |
| `Actual.PinUnreadable.detail` | data-model.md:L31-38 | T014, T019, T020 | cited; `expected: Digest::unavailable()` matches |
| `Digest.is_unavailable` | data-model.md:L40-42 | T014, T019 | cited; "all-zero placeholder" matches |
| `ChangeStream.endpoint`, `ChangeStream.generation` | data-model.md:L44-47 | T014, T021 | cited; live and ended streams match |
| `ServiceEndpoint.loopback` | data-model.md:L49-51 | T014, T022 | cited; `Err(EndpointError::ZeroPort)` matches |
| `SupervisorConfig.hooks` | data-model.md:L53-66 | T028, T033 | cited; three literals match |
| `SupervisorHooks.ownership_probe`, `SupervisorHooks.spawn_fault` | data-model.md:L58-61 | T028, T037, T038 | cited; defaults match |
| Scratch directory, Port-claim directory | data-model.md:L70-74 | T046, T047 | cited by section; mode 0700, symlink, owner and mode checks match |
| Fake-service locator | data-model.md:L75-76 | T047 | **mismatch**: tasks add `Cargo.toml` and `Cargo.lock` (I1) |

**Constitution Alignment Issues:** none at CRITICAL. The plan's Constitution Check rows (II, III, VI, VII, VIII, IX,
X pass; I n/a; IV and V not applicable to a Rust library) hold against the artifacts. One caveat: the VIII "pass"
does not mention that the story tooling's red/green check will report `fail` in every phase (C1). That is an open
operator decision, not a violation.

**Unmapped Tasks:** none. T001 (preconditions) serves FR-018 and the spec's "Depends on".

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 52 (T001 to T052)
- Coverage %: 100 (26 of 26 requirements have at least one task)
- Ambiguity Count: 0 (no placeholders, no unmeasured vague attributes in requirements)
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL findings. **C1 blocks in practice.** As planned, every phase's `tdd-check.json` will be `fail`, and the
  story review records that as blocking. Before phase 1 starts, the operator decides at the tasks gate between a
  separate change to `tdd-check.sh` and a recorded exception with scope and sunset. Agents do not choose.
- I1: align data-model.md, research.md R10, plan.md and T044, T047 and T050 on one staleness rule with a remedy that
  works. Use a manual tasks/design edit or `/speckit-plan` refinement before phase 4. It does not block phases 1–3.
- C2 and U1: edit tasks.md (phase 4 Notes, and a name-unpredictability assertion in T043).
- U2, I2, I3, U3: optional wording fixes. They can land with the phase that touches each file.
