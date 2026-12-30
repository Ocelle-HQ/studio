---
analyzed_at: 2026-12-30T20:28:12Z
input_digest: sha256:575547cde0c1503021858c4920ebde264084fcd3c95e7bd1870183dc7249f2fb
critical: 0
high: 0
medium: 0
low: 4
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. This re-analysis runs at `c7e288d6`. That commit resolves the previous
report's I31 and C9. The previous analysis ran at `0a23d834` and was committed as `21419740`, digest
`sha256:8df7f341…`. `git diff 21419740 c7e288d6` touches four files:
- plan.md: the "always clears it" sentences now read "whenever the examples build succeeds", with a new sentence on
  inputs that are deleted but still referenced (L841-845, L851-856), and settled point 2 is reworded (L887-890);
- research.md R10 (L496-497) and data-model.md (L110-111): the same qualifier;
- tasks.md: the same qualifier at L1018, L1065, L1123, L1167, L1198-1199, L1232 and L1465-1474, plus the C9 rows
  (items 6, 11 and 12, and the SC row).

spec.md, quickstart.md and contracts/rust-api.md did not change. `.specify/extensions.yml` registers no
`before_analyze` or `after_analyze` hook; its only hook is `after_specify`.

**Summary.** I31 and C9 are both resolved. The fix changes no rule, test case, signature or figure. It introduced two
LOW findings:
- I32: plan.md L843 calls a deleted but still referenced input "the one case where the build does not succeed". A
  scratch probe shows that a directory at the dep-info path, which the plan names a few lines later, also makes the
  examples build fail. The rationale in T045-R2 case 3 leans on the same wording.
- I33: T053-R2's stop rule attributes the new qualifier to phase 4 OP-01. The operator's words are "always clears
  it", and the plan's settled point 2 says those words hold as stated.

One LOW finding predates the fix (C10, the known leftover: item 6 does not list T042-R2). U9 is carried forward. There
is no CRITICAL, HIGH or MEDIUM finding.

### Resolution of the previous findings

| ID (sev.) | Status | Evidence |
|-----------|--------|----------|
| I31 (LOW) | Resolved | No unqualified "always clears" remains in the feature's artifacts except where the operator is quoted (plan.md L889, which attributes it to phase 4 review round 2 and limits it to the unreadable dep-info file, matching `reviews/phase-4/round-2.md` L27). Where these files said "always clears it", they now say "clears it whenever the examples build succeeds": plan.md L188, L841, L901; research.md L496; data-model.md L110; tasks.md L1018, L1065, L1123, L1167, L1198, L1232, L1465. Settled point 2 (plan.md L887-890; tasks.md Notes L1472-1474) now states the condition. The README sentence that T051-R2 prescribes (tasks.md L1198-1199) carries it too. The new text matches the previous probe: cargo fails with "couldn't read" while the input is still referenced, and the rewritten `.d` file drops the input once nothing references it. T045-R2 case 2 (`gone.json`) still asserts only the refusal. quickstart.md never made the claim (L21, L56). |
| C9 (LOW) | Resolved | Item 6 (tasks.md L1287) lists T051-R2. Item 11 (L1292) lists T051. Item 12 (L1293) lists T051 and T051-R2. The SC-002/…/SC-008 row (L1272) lists T052-R2. A row-by-row comparison of the fifteen items against the coverage rows leaves one gap, T042-R2 in item 6, which C9 did not name (C10). |
| U9 (LOW) | Open | Carried forward; see below. |
| I28, U20, I29, C8, I30 and all earlier IDs | Resolved or decided earlier; unchanged | `c7e288d6` changes no phase 1-3 design text and none of the rows those findings fixed. |

### The "one case" claim (I32)

plan.md L842-845 now says: "The one case where the build does not succeed is a listed input deleted since the build
but still referenced". Two sentences later, L854-856 names a directory at the dep-info path as outside the claim.
tasks.md L1165-1167 (T045-R2 case 3) explains why no test builds that case: "the examples build would not clear it,
so testing it would contradict 'the build command clears it whenever the examples build succeeds'".

A scratch probe checked what cargo does in that case. It used a minimal crate with one example under the session
scratch directory, cargo 1.97.0, and was removed afterwards. After a successful `cargo build --examples`, the
example's `.d` file was replaced by a directory. The next `cargo build --examples` exited 101 with "failed to create
file `…/target/debug/examples/e.d`" / "Is a directory (os error 21)". It did the same after an input was touched, and
the directory stayed. So:
- a directory at the dep-info path is a second case where the examples build does not succeed, and "the one case" is
  inaccurate;
- under the qualified wording the directory case no longer contradicts anything, because the claim covers only
  builds that succeed. The reason T045-R2 case 3 gives for skipping it is therefore stale. The other reason it gives,
  that cargo never leaves a directory there, still holds and is enough.

**Judgement: LOW.** No rule, refusal or test changes. T045-R2 case 3's cases are right, and T053-R2's probe does not
build a directory. Only the explanatory wording is off.

### Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I32 | Inconsistency | LOW | plan.md:L842-845, L854-856; tasks.md:L1165-1167 | Introduced by `c7e288d6`. The plan calls a deleted but still referenced input "the one case where the build does not succeed", but a directory at the dep-info path, which L854-856 names, also makes `cargo build --examples` fail (scratch probe: exit 101, "failed to create file … Is a directory"). T045-R2 case 3's reason for not testing a directory ("would contradict 'clears it whenever the examples build succeeds'") no longer follows, because that claim does not cover a failing build. | Say "the one case among the states cargo leaves", or name the directory as a second failing case. In T045-R2 case 3, keep only "cargo never leaves one there (and the examples build fails on it)". No test change. |
| I33 | Inconsistency | LOW | tasks.md:L1232 (T053-R2); compare plan.md:L888-890, `reviews/phase-4/round-2.md` L27 | Introduced by `c7e288d6`. T053-R2's stop rule reads "(phase 4 OP-01 says that command clears each of these whenever the examples build succeeds)". The operator's decision says "always clears it", for the unreadable dep-info file. Settled point 2 says the operator's words "hold as stated" and presents the qualifier as the planner's. The parenthesis credits the operator with words the operator did not write. The stop rule itself is unaffected, because T053-R2's probe (c) deletes and empties the dep-info file and builds normally. | Reword as "(phase 4 OP-01 says that command always clears it; plan.md settled point 2)", or drop the attribution. |
| C10 | Coverage | LOW | tasks.md:L1287 (item 6); compare L1258 (FR-007) | The known leftover, older than this fix: the FR-007 row lists T042-R2 (phase 3 round 2 fix-round evidence) under "review round 2", but item 6 does not, although `c7e288d6` edited that row to add T051-R2. Item 12 lists its evidence tasks T053 and T053-R2, so the item table does list evidence tasks. Every other item row matches its coverage row. This affects traceability only (SC-001); FR-007 has its tasks. | Add T042-R2 to item 6. |
| U9 | Underspecification | LOW | tasks.md:L353-364 (T029); research.md R5 Test; quickstart.md:L51 | Carried forward unchanged: T029 asserts only the total after `stop()` (3), which merges US5 scenarios 4 and 7. | Optional: also assert `count == 2` after the drained `Stopped`. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | phase 1 approved |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | phase 1 approved |
| FR-006 retry-drain | Yes | T029, T036, T041 | U9 optional |
| FR-007 parse-bound | Yes | T030, T034, T035, T040, T041; T030-R2, T034-R2, T040-R2, T041-R2, T042-R2; T051-R2 | C9 resolved; C10 (item 6 lacks T042-R2) |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | D2 |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | D2 |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | D1 |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | C9 resolved |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053; T045-R2, T048-R2, T051-R2, T053-R2 | phase 4 OP-01 dep-info rule; I31 resolved; I32, I33 (wording) |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | D3 |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052, T052-R2 | |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T053, T030-R2, T042-R2, T045-R2, T053-R2 | |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001-T013 | |
| SC-001 items-traceable | Yes | item table, T053 | C10 |
| SC-002 panic-terminal-1s | Yes | T004, T012 | |
| SC-003 parse-4MiB-budget | Yes | T030, T041, T041-R2, T042-R2 | |
| SC-004 owner-scan-50ms | Yes | T031, T041 | |
| SC-005 no-test-binaries-release | Yes | T053 | |
| SC-006 double-retry-one-discovery | Yes | T029, T041 | U9 optional |
| SC-007 hosts-no-copied-table | Yes | T003 | |
| SC-008 readiness-race-100 | Yes | T050, T052, T052-R2 | C9 resolved (SC row) |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `RouteMatch.Read.operation_id` | data-model.md § RouteMatch | T002, T006 | consistent |
| `DegradedReason.SupervisorPanicked` | data-model.md § DegradedReason | T002, T004, T007, T008 | consistent |
| `Digest.is_unavailable` | data-model.md § Digest | T014, T019 | consistent |
| `Actual.PinUnreadable.detail` | data-model.md § Actual | T014, T019, T020 | consistent |
| `Actual.Unparseable.detail` (pre-pass details) | data-model.md § Actual | T030, T034, T030-R2, T034-R2 | consistent, unchanged |
| `ChangeStream.endpoint` / `ChangeStream.generation` | data-model.md § ChangeStream | T014, T021 | consistent |
| `ServiceEndpoint.loopback` | data-model.md § ServiceEndpoint::loopback | T014, T017, T022 | consistent |
| `SupervisorHooks.ownership_probe` | data-model.md § SupervisorHooks and spawn_supervisor_with_hooks | T028, T031, T037 | consistent |
| `SupervisorHooks.spawn_fault` | same | T028, T032, T038 | consistent |
| Fake-service locator `check_fake_service(fake)` (test support) | data-model.md § Test-support entities "Fake-service locator" | T048, T048-R2 (tests T045, T045-R2) | consistent: signature, dep-info path, refusal order and messages are unchanged; the qualified remedy wording now agrees across data-model L110-111, plan, R10 and tasks; I32 and I33 concern only explanatory wording |

**Constitution Alignment Issues:** none.

- VIII: unchanged. The fix round's red test is in `tests/` (`packaging.rs` only), committed alone and recorded with
  `red.sh 4 fix-2`. No `tdd-exempt.md` is needed.
- IX: the operator's relay is cited unchanged, and `reviews/` was not touched by `c7e288d6`. Settled point 2 now marks
  the qualifier as the planner's and keeps the operator's "always clears it" as stated. I33 asks T053-R2 to attribute
  it the same way.
- X: no history rewrite is planned.
- VII: this report names no absolute or temporary path. The scratch probe ran outside the repository and was removed.
- III: no file under `contracts/` changes.

**Unmapped Tasks:** none.

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 62 active (T001 to T053 with T033 removed, plus T030-R2, T034-R2, T040-R2, T041-R2, T042-R2, T045-R2,
  T048-R2, T051-R2, T052-R2, T053-R2)
- Coverage %: 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- There is no CRITICAL, HIGH or MEDIUM finding. The spec, plan and tasks re-approval gates may proceed, followed by
  the fix round (T045-R2 onward).
- The LOW findings are optional fixes for the planner, made by hand in plan.md and tasks.md:
  - I32: drop or limit "the one case" in plan.md L843, and remove the stale "would contradict" reason in T045-R2
    case 3;
  - I33: attribute T053-R2's parenthesis to the plan's settled point 2, not to phase 4 OP-01;
  - C10: add T042-R2 to item 6.
- U9 is LOW and can wait.
