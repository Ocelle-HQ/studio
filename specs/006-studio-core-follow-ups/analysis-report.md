---
analyzed_at: 2026-12-30T20:17:04Z
input_digest: sha256:6eaef7e5fe6b9dbc7bf3694aa50a93d8452c021ed17b6522fb3561ef06dd2e09
critical: 0
high: 0
medium: 1
low: 5
coverage: 100
---

## Specification Analysis Report

Feature: `specs/006-studio-core-follow-ups`. This re-analysis runs at `b77c5ef3`, which applies phase 4's operator
decisions OP-01 (option A, the dep-info staleness rule) and OP-02 (the phase 3 docs ride-along). The decisions are
recorded in `reviews/phase-4/round-2.md`, on round 1's R1-01 and N-02 (`reviews/phase-4/round-1.md`). Since the
previous analysis (`610e79fb`, digest `sha256:920e7577…`), `git diff 2771b082 b77c5ef3` touches five files:
- plan.md: +83 lines, the new § "Operator decisions OP-01 and OP-02", plus the Testing bullet, the phase 4 paths and
  Risks;
- research.md: R10 (dep-info rule, second known limit) and R11 (OP-02 figures);
- data-model.md: § "Fake-service locator";
- quickstart.md: the per-requirement note and the `packaging` row;
- tasks.md: amended T045, T048 and T051, the new phase 4 § "Review round 2 fixes" (T045-R2, T048-R2, T051-R2,
  T052-R2, T053-R2), coverage rows and Notes.

spec.md and contracts/rust-api.md did not change. `.specify/extensions.yml` registers no `before_analyze` or
`after_analyze` hook.

**Summary.** OP-01 and OP-02 are carried consistently into plan, research, data-model, quickstart and tasks. The
refusal order, the reading rules, the new signature and the known limits agree everywhere. The design claims were
probed with cargo on an exported copy of `b77c5ef3` and a fresh target directory outside the repository (both
removed afterwards):
- the dep-info file exists where the plan says;
- it lists exactly the inputs the plan names;
- cargo relinks the fake when any of them changes, and not for `examples/leftover_parse.rs`;
- cargo rewrites a deleted or emptied dep-info file even when the fake is fresh.

T045-R2's red cases fail on assertions against HEAD's `check_fake_service`, and the three existing staleness functions
still pass under the new rule. OP-02's figures match phase 3 round 3. One MEDIUM finding: OP-01 and OP-02 reuse the
IDs of phase 2 round 2's operator decisions, which the same artifacts still cite. Five LOW findings, U9 among them.

### Probe of OP-01's claims (cargo 1.98.1, `cargo build -p studio-core --examples --frozen`)

| Claim (plan.md § Operator decisions OP-01 and OP-02; research.md R10) | Result |
|---|---|
| cargo writes `<target>/<profile>/examples/studio-fake-service.d` beside the fake | Yes. One line, `<fake>: <inputs>`, with absolute paths |
| it lists `src/**` the crate compiles, `examples/studio-fake-service/main.rs`, `examples/support/claims.rs`, the two contract fixtures and `crates/studio-stub/src/lib.rs` | Yes, exactly those (16 `src/` files). The fixtures are written `crates/studio-core/../../contracts/fixtures/…`. That is still absolute and resolves; a refusal message would show the `..` form |
| paths are absolute because no `build.dep-info-basedir` is set | Yes. The repository has no `.cargo/config.toml` |
| touching a listed input makes the examples build relink the fake | Yes for `mission-status.routes.json`, `mission-status.openapi.json`, `crates/studio-stub/src/lib.rs` and `src/routes.rs`. Each time the fake's mtime moved past the input's. The same holds for `cargo test -p studio-core --no-run` |
| a change to an unlisted file does not relink it (R1-01) | Yes. A comment line appended to `examples/leftover_parse.rs` recompiled only `studio-core`'s example target `leftover_parse`, the fake's mtime did not change, and the file is not in the dep-info list |
| the examples build clears a missing or empty dep-info file (T053-R2 (c)) | Yes. Deleted, emptied, or replaced by `0xff 0xfe`, it was rewritten (1,924 bytes) by an examples build that compiled nothing. `cargo test --no-run` rewrites it too |
| `cargo check`/`clippy` of the examples does not disturb it | Yes. mtime and content were unchanged after `cargo check -p studio-core --examples` |
| the command "always clears" every refusal | Not for one case T045-R2 tests: a directory in place of the dep-info file. The examples build then fails with "failed to create file …studio-fake-service.d … Is a directory (os error 21)", exit 101 (U20) |

### T045-R2 red safety and T048-R2 scope, against HEAD's code

- HEAD's `check_fake_service(fake, crate_dir)` (`tests/common/mod.rs` L81-102) walks only `crate_dir/src` and
  `crate_dir/examples`. T045-R2 adds files beside the crate under the layout's scratch root (fixtures,
  `studio-stub/src/lib.rs`) and leaves `src/notes/README.txt` at `OLD`. As a result:
  - case 1 is refused on `examples/leftover_parse.rs` (`SOURCES`, `tests/packaging.rs` L148-157), so `assert_eq!(…, Ok(()))`
    fails;
  - cases 2 and 3 are accepted, so `expect_err` fails.
  The positive controls pass. Red fails on assertions only, as the task requires.
- The existing functions under the new rule:
  - `a_missing_fake_…`: the fake is checked first;
  - `a_fake_older_than_a_file_under_src_or_examples_…` (L211-222): it touches `src/supervisor/mod.rs` and
    `examples/support/claims.rs`, and T045-R2's `build_fake` lists both;
  - `…even_when_a_test_file_is_newer`: `tests/` is unlisted.
  All three keep passing after the fix, as T045-R2 says.
- `check_fake_service` has exactly two callers, `fake_service()` (`tests/common/mod.rs` L71) and `Layout::check`
  (`tests/packaging.rs` L194), so T048-R2's one-line change in `packaging.rs` is complete. `newest_file` has no other
  user.
- `Layout.fake` is `<scratch>/target/debug/examples/studio-fake-service`, so `fake.with_extension("d")` gives the
  dep-info path the tests write.
- The README lines named by T051-R2 (125 and 134; Testing L121-134; known limit L112-119) match HEAD.

### OP-02 figures

R11's leftover-parse row and plan.md's OP-02 bullet match phase 3 round 3 (`reviews/phase-3/round-3.md` L25-26):
- 833 MB (`a: b,`) and 965 MB (`? a,`) at flow depth 126, release, through `digest_of`, both `parsed`;
- single release runs of 5.81, 6.60 and 6.76 s.

The ranges "about 0.9 GB" and "about 5.8 to 6.8 s" are those in `round-2.md` OP-02. No new measurement is asked for,
which matches the decision ("Correct the README and R11 … state the worst-case time range").

### Findings

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I28 | Inconsistency | MEDIUM | plan.md:L189, L278-279, L289-294, L893-897; research.md:L439, L507; tasks.md:L42, L204, L218-219, L270, L299-301, L1138, L1189, L1201, L1211, L1229, L1335, L1368-1387; reviews/phase-2/round-2.md:L27-28 | OP-01 and OP-02 already name phase 2 round 2's operator decisions: the caller fix commit (T018, D1) and the `SupervisorConfig` question (D2). The artifacts still cite them under those bare IDs. The phase 4 decisions reuse the IDs, and many new references are unqualified, for example plan.md L278-279 "(OP-01)", "(OP-02)", research.md L507 "Known limit (OP-01)" and tasks.md L1138, L1189, L1201 and L1229. plan.md L893-897 uses both meanings in one bullet: "use API the base already has (OP-01, D1)" means phase 2, and "the dep-info rule of OP-01" means phase 4. research.md L439 "(tasks.md T018, OP-01)" sits 53 lines above R10's "operator decision OP-01". A reader or reviewer cannot tell which decision a bare ID cites. | Qualify every phase 4 reference (for example "phase 4 OP-01") or every phase 2 one ("phase 2 round 2 OP-01"). The IDs themselves are the operator's, from the review files, so keep them and add the phase. |
| U20 | Underspecification | LOW | plan.md:L833-840; research.md:L494-495; tasks.md:L1018, L1065, L1122, L1163, L1196, L1229 | The plan, R10 and T051-R2's README text say `cargo build -p studio-core --examples` "always clears" every refusal. "Cannot be read" includes "cannot be opened", and T045-R2 case 3 tests a directory in place of the dep-info file. For that case the probe shows the command fails ("Is a directory (os error 21)", exit 101) and clears nothing. The plan already concedes one exception: a deleted listed file that the build "fails on" (L846). T053-R2's probe covers only deletion and emptying, so its "stop if not cleared" rule would not catch this. Practical impact is nil, because cargo never leaves a directory there. | Either drop the directory case from T045-R2 case 3 or keep it and soften "always" to "clears every refusal cargo's own output can cause". The README sentence of T051-R2 should match. |
| I29 | Inconsistency | LOW | reviews/phase-4/round-2.md OP-01 ("planner-pim amends tasks, data-model, R10 and the README"); plan.md:L864-874 (OP-02), L278-281; tasks.md:L1188-1206 (T051-R2), L1466-1469 | The decision record has the planner amend the README before re-analysis. The plan moves the README change into the fix round (T051-R2, implementer). This is forced, because the planner's scope (`scope-check.sh` L40, `$F $O`) cannot write `crates/`, and the outcome is the same and is reviewed next round. But the "two points the planner settled within OP-01" do not list it. | Name it as a third settled point (README by T051-R2 because of the planner's scope), so the re-approval gate sees it. |
| I30 | Inconsistency | LOW | crates/studio-core/tests/packaging.rs:L211 (`a_fake_older_than_a_file_under_src_or_examples_is_refused`); tasks.md:L1147-1149 (T045-R2), L1180-1184 (T048-R2) | T045-R2 keeps the three existing staleness functions "as they are", and T048-R2 forbids any other change to `packaging.rs`. So a test name that states the old rule survives, although after the fix a fake older than `examples/leftover_parse.rs` is accepted. T048-R2 removes the old rule from the doc comments, and T051-R2 removes it from the README, but not from this name. | Optional: let T045-R2's red commit rename the function, which weakens nothing (for example `…older_than_a_listed_src_or_examples_file…`), or accept it. |
| C8 | Coverage | LOW | tasks.md:L1293 (item 15), L1266 (FR-017 row) | The item table's row 15 (FR-016) lacks T052-R2, which the coverage row L1265 lists. The FR-017 row (red first) lists neither T045-R2 nor the earlier T030-R2 and T042-R2. Traceability only (SC-001); no requirement is uncovered. | Add T052-R2 to row 15, and the fix-round red and evidence tasks to the FR-017 row. |
| U9 | Underspecification | LOW | tasks.md:L353-364 (T029); research.md R5 Test; quickstart.md:L51 | Carried forward unchanged: T029 asserts only the total after `stop()` (3), which merges US5 scenarios 4 and 7. | Optional: also assert `count == 2` after the drained `Stopped`. |

### Previous findings

| ID (sev.) | Status | Evidence |
|-----------|--------|----------|
| U9 (LOW) | Open | above |
| U19, I19, I27 and all earlier IDs (U18, A2, I6, U17, C7, A4, I26, U16, L17, A3, I25, I23, U15, L16, I24, U11-U14, I20-I22, C6, I16, C3, I17, U10, C4, I18, C5, U8, I14, I15, I7, I8-I13, U5-U7, A1, I5, C1, C2, I1-I4, U1-U4) | Resolved or decided earlier; unchanged | `b77c5ef3` changes no phase 1-3 design text. The only phase 3 change is OP-02's added R11 sentences, which alter no figure, bound or test |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 route-classification | Yes | T002, T003, T005, T006, T010, T011 | phase 1 approved |
| FR-002 digest-is-unavailable | Yes | T014, T015, T019 | |
| FR-003 pin-unreadable-kind-and-docs | Yes | T014, T015, T019, T023, T024, T025 | |
| FR-004 stream-generation | Yes | T014, T016, T021, T023, T024, T025 | |
| FR-005 terminal-state-after-panic | Yes | T002, T004, T007, T008, T010, T011, T012 | phase 1 approved |
| FR-006 retry-drain | Yes | T029, T036, T041 | U9 optional |
| FR-007 parse-bound | Yes | T030, T034, T035, T040, T041; T030-R2, T034-R2, T040-R2, T041-R2, T042-R2; T051-R2 | OP-02: README figures only |
| FR-008 owner-scan-off-worker | Yes | T027, T028, T031, T037, T041 | D2 |
| FR-009 transient-spawn-retry | Yes | T028, T032, T038, T039 | D2 |
| FR-010 supervisor-pin-mapping | Yes | T015, T020 | |
| FR-011 loopback-refuses-port-0 | Yes | T014, T017, T018, T022 | D1 |
| FR-012 scratch-and-claim-dirs | Yes | T043, T044, T047, T048, T051 | D3; unchanged by the fix round (`claims.rs` untouched) |
| FR-013 fake-out-of-release | Yes | T009, T045, T046, T048, T051, T053; T045-R2, T048-R2, T051-R2, T053-R2 | OP-01 dep-info rule; probed above |
| FR-014 no-dependency-on-tests | Yes | T043, T047, T053 | D3 |
| FR-015 no-unread-logs | Yes | T045, T049 | |
| FR-016 readiness-race-integration | Yes | T050, T052, T052-R2 | C8 (item table) |
| FR-017 red-first-evidence | Yes | T013, T026, T042, T030-R2, T042-R2, T053, T045-R2, T053-R2 | T045-R2 red safety checked against HEAD's code; C8 |
| FR-018 phase-1-holds-FR-001-FR-005 | Yes | T001-T013 | |
| SC-001 items-traceable | Yes | item table, T053, T053-R2 | C8 |
| SC-002 panic-terminal-1s | Yes | T004, T012 | |
| SC-003 parse-4MiB-budget | Yes | T030, T041, T041-R2, T042-R2 | |
| SC-004 owner-scan-50ms | Yes | T031, T041 | |
| SC-005 no-test-binaries-release | Yes | T053 | |
| SC-006 double-retry-one-discovery | Yes | T029, T041 | U9 optional |
| SC-007 hosts-no-copied-table | Yes | T003 | |
| SC-008 readiness-race-100 | Yes | T050, T052, T052-R2 | re-run through the changed locator |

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
| Fake-service locator `check_fake_service(fake)` (test support) | data-model.md § Test-support entities "Fake-service locator" | T048, T048-R2 (tests T045, T045-R2) | consistent: signature, dep-info path, refusal order (fake, missing dep-info, unreadable dep-info, older than a listed file or unreadable time) and messages agree in data-model, plan, R10, quickstart and T048-R2 |

**Constitution Alignment Issues:** none.

- VIII: the fix round's red test is in `tests/` (`packaging.rs` only), committed alone and recorded with
  `red.sh 4 fix-2`, so no `tdd-exempt.md` is needed. OP-02 is docs only, with no behaviour change, and records no red
  test, which the tasks say.
- IX: both decisions carry the operator's relay (`round-2.md`, session_01PdRUzLLMTUsYhrGHpfXHck). The planner's
  settled points (the crate-scoped command, unreadable times counting as newer) are recorded for the re-approval gate.
  I29 asks that a third be named.
- X: T045-R2 to T053-R2 rewrite no history ("no history rewrite" in OP-01).
- VII: this report names no absolute or temporary path. The probe ran on an exported copy outside the repository,
  which was removed.
- III: no file under the repository's `contracts/` changes. Touching the fixtures in the probe changed only mtimes in
  the exported copy.

**Unmapped Tasks:** none.

**Metrics:**

- Total Requirements: 26 (FR-001 to FR-018, SC-001 to SC-008)
- Total Tasks: 62 active (T001 to T053 with T033 removed, plus T030-R2, T034-R2, T040-R2, T041-R2, T042-R2, T045-R2,
  T048-R2, T051-R2, T052-R2, T053-R2)
- Coverage %: 100
- Ambiguity Count: 1 (I28)
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL or HIGH finding: the spec, plan and tasks re-approval gates may proceed, and then the fix round
  (T045-R2 onward).
- MEDIUM I28: before the fix round starts, qualify the phase 4 OP-01/OP-02 references (or the phase 2 ones) by phase
  in plan.md, research.md and tasks.md, by a manual edit to those files (planner). It changes no rule.
- LOW, optional, for the planner:
  - U20: drop the directory case or soften "always";
  - I29: name the README move as a settled point;
  - I30: allow the test rename;
  - C8: complete the traceability rows.
- LOW U9 can wait.
- Holding without change: the dep-info rule matches what cargo does, so T053-R2's probe steps (a) to (c) should pass
  as written. T045-R2 is red-safe, and T048-R2's edit to `packaging.rs` is one line.
