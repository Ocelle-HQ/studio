---
analyzed_at: 2026-12-30T20:24:03Z
input_digest: sha256:8df7f341891b959e6ffef876e09aa420d3f4eb522e674b60ec87a76499096407
critical: 0
high: 0
medium: 0
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. This re-analysis runs at `0a23d834`. That commit resolves the previous
report's I28, U20, I29, C8 and I30 (previous analysis at `61e495b4` on `b77c5ef3`, digest `sha256:6eaef7e5…`).
`git diff 61e495b4 0a23d834` touches five files:
- plan.md: phase qualifiers on OP-01/OP-02, the section renamed "Phase 4 operator decisions OP-01 and OP-02", the
  directory note, and the new "Points the planner settled" list;
- research.md, data-model.md and quickstart.md: phase qualifiers only;
- tasks.md: phase qualifiers, the reworded T045-R2 case 3, the C8 rows, and the Notes for I29, U20 and I30.

spec.md and contracts/rust-api.md did not change. `.specify/extensions.yml` registers no `before_analyze` or
`after_analyze` hook.

**Summary.** All five findings are resolved. The fix changes no rule, test case, signature or figure, only wording,
traceability rows and Notes, so the previous report's probe of the dep-info rule against cargo still holds. The fix
introduced one LOW finding (I31). Its new settled point 2 says, for the re-approval gate, that the build command
clears the refusal for a deleted listed file, but two lines earlier the plan says the build may "fail on it". One LOW
finding was found that predates the fix (C9, the same kind of row gap as C8, in other item rows). U9 is carried
forward. No CRITICAL, HIGH or MEDIUM finding.

### Resolution of the previous findings

| ID (sev.) | Status | Evidence |
|-----------|--------|----------|
| I28 (MEDIUM) | Resolved | Every OP-01/OP-02 reference in plan, research, data-model, quickstart and tasks now carries its phase ("phase 2 OP-01", "phase 4 OP-02", "phase 2 round 2 OP-01 / OP-02"). The one exception is the section title "§ Phase 4 operator decisions OP-01 and OP-02", which is qualified itself. A search for OP-0[12] with no phase qualifier, line breaks included, finds no ambiguous reference. plan.md L819-821 states the naming convention and that the operator's IDs stay as recorded. No reference to the old title "§ Operator decisions OP-01 and OP-02" remains in the feature's artifacts or `crates/`. Mixed bullets are now explicit, for example plan.md L907 "(phase 2 OP-01, D1)" and L911 "the dep-info rule of phase 4 OP-01", and research.md L439 "(tasks.md T018, phase 2 OP-01)". |
| U20 (LOW) | Resolved | T045-R2 case 3 (tasks.md L1162-1167) drops the directory case: it tests a removed, an empty, a comment-only and a non-UTF-8 dep-info file, and says why no directory is built. plan.md L849-851 says a directory "is not a state cargo leaves" and is outside "always clears it". tasks.md Notes L1473-1474 agree. T053-R2's stop rule (L1230-1231) no longer meets a case that the examples build cannot clear. |
| I29 (LOW) | Resolved | plan.md L878-886 lists three settled points, the third being that the README edits go to the implementer (T051-R2) because of the planner's scope. tasks.md Notes L1468-1473 match. The scope claim checks out: `tooling/speckit/bin/scope-check.sh` allows role `planner` only `$F $O`. The quoted decision text matches `reviews/phase-4/round-2.md` L27. |
| C8 (LOW) | Resolved | Item 15 (tasks.md L1295) lists T050, T052 and T052-R2. The FR-017 row (L1268) lists "phase 3 T030-R2, T042-R2; phase 4 T045-R2, T053-R2". See C9 for similar gaps in other item rows, which the previous report did not raise. |
| I30 (LOW) | Resolved (accepted) | tasks.md Notes L1475-1480 record that `a_fake_older_than_a_file_under_src_or_examples_is_refused` keeps its name on purpose: its cases touch only listed files and still hold, T045-R2 keeps the existing functions, and T048-R2 forbids other `packaging.rs` changes. No task is widened. |
| U9 (LOW) | Open | Carried forward; see below. |
| U19, I19, I27 and all earlier IDs | Resolved or decided earlier; unchanged | `0a23d834` changes no phase 1-3 design text; its phase 2 edits are qualifiers only. |

### The "or fails on it" point (I31)

plan.md L840-842 says the build command "always clears" every refusal. L847-849 says a listed file whose time cannot be
read "counts as newer than the fake: refused, naming it (the examples build then drops it from the list, or fails on
it)". So the plan itself names a case where the command does not clear the refusal. Before this commit that was a quiet
caveat. The fix makes it a contradiction in two ways:
- L850 now carves out the directory case explicitly ("the 'always clears it' above does not cover it"), which reads as
  if that were the only exception;
- the new settled point 2 (L881-882, and tasks.md Notes L1471-1472), written for the re-approval gate, says of that
  same deleted-file refusal "which the same command clears", with no condition.

A scratch probe confirmed the caveat. It used a minimal crate under the session scratch directory, cargo 1.98.1,
removed afterwards. An example that `include_str!`s a file was built, and its `.d` file listed that file. With the
file deleted and still referenced, `cargo build --examples` failed with "couldn't read `examples/../data.txt`" (exit
101), so nothing was cleared. Once the reference was removed as well, the build passed and the rewritten `.d` file no
longer listed it.

**Judgement: a real but LOW inconsistency.**
- It does not change the rule, the refusal or any test. T045-R2 case 2's `gone.json` asserts only the refusal.
- T053-R2's probe does not delete a listed input, so its "stop if not cleared" rule cannot fire on this case by mistake.
- The case it covers is a tree that does not build: the input is gone but still referenced, and cargo's own error then
  names the missing file.
- What is wrong is the remedy claim, which will reach two places: the re-approval gate, through point 2, and T051-R2's
  README sentence "the named command always clears a refusal".

### Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I31 | Inconsistency | LOW | plan.md:L840-842, L847-851, L881-882; research.md:L496; data-model.md:L109-110; tasks.md:L1018, L1065, L1123, L1167, L1198, L1231, L1464, L1471-1472 | The plan, R10, data-model and tasks say `cargo build -p studio-core --examples` always clears a refusal. The new settled point 2 says the same command clears the refusal for a listed file whose time cannot be read. But plan.md L849 says the build then "drops it from the list, or fails on it", and L850 names only the directory as outside "always". A scratch probe confirms that the build fails (exit 101) when a deleted input is still referenced. The operator's own "always clears it" (`reviews/phase-4/round-2.md` L27) is about the unreadable `.d` refusal. Point 2 extends it to deleted inputs without the condition. | Qualify point 2 and the "always clears it" sentences, for example: "clears it whenever the examples build succeeds; for a listed input deleted but still referenced, the build itself fails and names it". Have T051-R2's README sentence match. No test change. |
| C9 | Coverage | LOW | tasks.md:L1286 (item 6), L1291 (item 11), L1292 (item 12), L1271 (SC row); compare L1258 (FR-007), L1263 (FR-012), L1264 (FR-013) | Same kind of gap as C8, in other rows, and older than this fix (identical at `61e495b4`). The Studio #31 item table leaves out the docs tasks that the coverage rows list for the same requirement: item 6 lacks T051-R2 (phase 4 OP-02's README figures for FR-007); item 11 lacks T051; item 12 lacks T051 and T051-R2. The SC-002/…/SC-008 row lists T052 but not T052-R2, which re-runs SC-008. This affects traceability only (SC-001): every requirement has its tasks. | Add the missing docs and re-run tasks to items 6, 11 and 12 and to the SC row, or state that the item table lists behaviour and evidence tasks only. |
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
| FR-007 parse-bound | Yes | T030, T034, T035, T040, T041; T030-R2, T034-R2, T040-R2, T041-R2, T042-R2; T051-R2 | phase 4 OP-02: README figures only; C9 (item 6) |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | D2 |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | D2 |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | D1 |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | D3; C9 (item 11) |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053; T045-R2, T048-R2, T051-R2, T053-R2 | phase 4 OP-01 dep-info rule; I31 (remedy wording); C9 (item 12) |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | D3 |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052, T052-R2 | C8 resolved |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T053, T030-R2, T042-R2, T045-R2, T053-R2 | C8 resolved |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001-T013 | |
| SC-001 items-traceable | Yes | item table, T053, T053-R2 | C9 |
| SC-002 panic-terminal-1s | Yes | T004, T012 | |
| SC-003 parse-4MiB-budget | Yes | T030, T041, T041-R2, T042-R2 | |
| SC-004 owner-scan-50ms | Yes | T031, T041 | |
| SC-005 no-test-binaries-release | Yes | T053 | |
| SC-006 double-retry-one-discovery | Yes | T029, T041 | U9 optional |
| SC-007 hosts-no-copied-table | Yes | T003 | |
| SC-008 readiness-race-100 | Yes | T050, T052, T052-R2 | C9 (SC row) |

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
| Fake-service locator `check_fake_service(fake)` (test support) | data-model.md § Test-support entities "Fake-service locator" | T048, T048-R2 (tests T045, T045-R2) | consistent: signature, dep-info path, refusal order and messages agree in data-model, plan, R10, quickstart and T048-R2; T045-R2 case 3's cases match plan.md L851; I31 concerns only the remedy wording |

**Constitution Alignment Issues:** none.

- VIII: unchanged. The fix round's red test is in `tests/` (`packaging.rs` only), committed alone and recorded with
  `red.sh 4 fix-2`. No `tdd-exempt.md` is needed.
- IX: the operator's relay is cited unchanged. The planner's settled points are now listed for the re-approval gate
  (plan.md L878-886). I31 asks that point 2 state its condition.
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

- No CRITICAL, HIGH or MEDIUM finding: the spec, plan and tasks re-approval gates may proceed, and then the fix round
  (T045-R2 onward).
- LOW, optional, for the planner, by manual edits to plan.md, research.md, data-model.md and tasks.md:
  - I31: qualify settled point 2 and the "always clears it" sentences for an input that is deleted but still
    referenced, so the gate and T051-R2's README sentence do not overstate the remedy;
  - C9: complete item rows 6, 11 and 12 and the SC row, or state what the item table lists.
- LOW U9 can wait.
