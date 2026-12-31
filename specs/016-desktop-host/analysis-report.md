---
analyzed_at: 2026-12-31T17:48:19Z
input_digest: sha256:c113834babd1fd350a10caeedae5e7a0591c42708e799245f55fe9cae2a8d7ef
critical: 0
high: 2
medium: 0
low: 3
coverage: 100
---

## Specification Analysis Report

Feature `specs/016-desktop-host`, analysed at e917585f (branch `claude/w2-design-hosts-016`; `.specify/feature.json`
names `specs/016-desktop-host`). Inputs: spec.md, plan.md, research.md (R1 to R22), data-model.md, contracts/ipc.md,
contracts/rust-api.md, contracts/ci.md, quickstart.md, tasks.md (T001 to T113), approvals.md,
`reviews/phase-1/cross-target-probe.md`, the phase-1 records (`base.sha`, `scaffold.sha`, `red-commits`,
`red-phase.log`, `route.json`) and `.specify/memory/constitution.md`. `.specify/extensions.yml` registers no
`before_analyze` or `after_analyze` hook.

This is the seventh analysis. Since the sixth (2f753ab5) the branch took the drift-fixes gate (ddae5e08), phase 1's
routing record, scaffold (2a9ccb8f), red commit (e397e0d4) and partial green (892e740f: T007, T008, T013, with T001
and T002 recorded), the operator's phase-1-scope = (a) gate (8fc43891) and T113 (e917585f), which adds a second
red/green pair to phase 1 for `ChildGuard::pgid()` and makes T009 depend on it. This analysis checks T113 against the
story tooling and the code at HEAD, T009's dependency against R15, plan.md, contracts/ci.md and the probe record, and
phase 1's open tasks (T009 to T012, T014, T015, T113) against what is committed. The settled decisions (A1, T1, I3 a,
D1 to D6, F1, F2, O1, G1 to G4, drift-fixes, phase-1-scope a) are not re-opened. `origin/main` is at 9013b30b, one
commit past the branch; it changes only 006's landing records (`specs/006-studio-core-follow-ups/approvals.md`,
`reviews/landing.json`), nothing this feature reads.

T113 checked against the code and the tooling:

- Cause: `crates/studio-core/src/supervisor/process.rs:233` is `#[cfg(target_os = "linux")]` above
  `pub fn pgid(&self) -> i32` (234-236); `crates/studio-core/src/supervisor/mod.rs:704` calls `guard.pgid()` with no
  `cfg`, and `default_ownership_probe` (mod.rs:100-108) ignores the value off Linux. Reproduced here at HEAD:
  `RUSTFLAGS='-D warnings' cargo check -p studio-core --lib --frozen --target aarch64-apple-darwin` fails `E0599` at
  mod.rs:704:26 (cargo 1.98.1, both targets installed).
- Executable as written: in a scratch copy of HEAD outside the repository, a `cross_target.rs` as T113 step 1
  describes (cargo from `CARGO`, `RUSTFLAGS=-D warnings`, `--lib --frozen --target <t>`, from the workspace root)
  gives `cargo test -p studio-workspace-check --test cross_target --frozen` exit 101 with both tests failing on
  `E0599` (the red-t113.log T113 asks for), and after deleting line 233 alone, exit 0 with both passing. The nested
  cargo did not block on the outer run's build-directory lock (the two nested checks waited briefly on each other's
  package-cache lock and finished), so T113's `--target-dir` fallback was not needed there.
- `red.sh`: T113's reason for not using it is right. `red.sh:20` allows only `phase` or `fix-<round>`; with `phase`,
  `red.sh:46-47` deletes the existing `phase` line of `red-commits` (today the T006 line for e397e0d4) and writes
  `red-phase.log` over the first pair's log.
- `test_pathspec` (`story-config.yml:30`, `:(glob)crates/*/tests/**`): `cross_target.rs` is a test file, so T113's
  red commit is tests-only; `red-t113.log` is under the feature directory, which every check excludes.
- Scaffold rules: `scaffold.sh` allows one scaffold per phase, before the first red; T113 adds none and needs none.
  At the scaffold (2a9ccb8f) the `E0599` stands, so `cross_target.rs` overlaid there fails on its assertion.
- `tdd-check.sh`: `red-commits` holds only the T006 line, so check 1 re-runs e397e0d4 alone; T113's red commit is
  not re-run. Its test reaches `tdd-check.sh` only as a final test (`story_test_changes` base..HEAD). See I16: the
  final-tests-on-base run of phase 1 is refused for another file, so T113's sentence that `tdd-check.sh 1` checks
  the test mechanically on base does not hold.
- Routing: `route-implementer.mjs 1` (without `--record`, nothing written) now lists
  `crates/studio-core/src/supervisor/process.rs` among the phase paths and still gives `implementer-ivan` (`mixed`),
  the profile of the committed `route.json`. No change.
- `Gate: rust` order (contracts/ci.md:14-20): the cross-target checks run before `cargo test`, so
  `plant_windows_rust` and `plant_unix_test_rust` still fail at the cross-target step as declared; `cross_target.rs`
  runs in the `cargo test` step and is linted by the clippy step (`--all-targets`).

T009's dependency on T113 is consistent across tasks.md (T009 "Prerequisites: T002, T113", 158-172; ordering note
945-946; parallel note 958-959), research R15 "Since 006, phase-1 probe" (research.md:438-454: T113 "before T009
gates the test files"), plan.md "Decisions during the implementation" (143-149) and phase 1 (266-274), contracts/ci.md
(31-34: the checks need the library, which compiles only after T113) and the probe record ("Candidate lists for T009
(valid only once the library compiles for both targets)"). The probe's counts (19 test files on Windows, 6 on macOS)
match R15. T014 and T015 name T113's test and evidence. T010 to T012 need T009 and T113 before the gate command can
pass, which the ordering note gives. Nothing else in the open phase-1 tasks conflicts with the committed state:
`rust-toolchain.toml` has both targets (T008), the root `Cargo.toml` has `default-members` (T007), and
`crates/studio-workspace-check/tests/` holds `members.rs` and `release_outputs.rs`.

Carried unchanged (drift-fixes gate, ddae5e08: "I14 U13 I15 fixed before phase 3"): I14, U13, I15. Their locations
are updated to the current line numbers. For I15, the README sentence committed with T013 (892e740f) says the
`desktop` gate is one "which the desktop host adds", so the README itself no longer names a CI run that does not
exist; the T013 task text still does. The 034 lane: op 034 (#225) is not on `origin/main`; under G1 a, phases 1 and 2
proceed and T031 stops phase 3 until it lands. Not a finding.

No finding conflicts with a constitution MUST.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I16 | Inconsistency | HIGH | tasks.md:144-151 (T113 step 2: "`tdd-check.sh 1` then checks the test mechanically … on base (the crate is new, so the compile-red rule for a crate the phase adds applies)"), 203-209 (T015); research.md:451-454; reviews/phase-1/red-phase.log:16619-16623 (`tests/members.rs`: 2 passed at e397e0d4); tooling/speckit/bin/story-suites.mjs:214-218 (`compileRed`, orphan tests); tooling/speckit/test/story-suites.test.mjs:504-511 ("its binary passes on the scaffold" is refused); .specify/extensions/story/scripts/tdd-check.sh:151-160, 240-245; tooling/speckit/extensions/story/commands/speckit.story.review.md:39 | Phase 1's final tests are `members.rs`, `release_outputs.rs` and (after T113) `cross_target.rs`, all in `studio-workspace-check`, which base (ddae5e08) does not have, so on base every one is an orphan test and the cargo suite gives 2. `compileRed` counts that as red only if each orphan's own test binary fails on the scaffold. `members.rs` (T004, a moved test) passes on the scaffold: the scaffold already lists the crate in `members`, and `red-phase.log` shows both its tests passing at e397e0d4, whose code is the scaffold's. So `compileRed` refuses with "crates/studio-workspace-check/tests/members.rs: its test binary does not fail on the scaffold", `tdd-check.sh 1` reports `fail` ("final tests on base: unusable red evidence (exit 2 …)"), and the phase-1 review treats each problem as blocking. This comes from the first pair (T003, T004) and is independent of T113, but T113 and R15 rely on that same base run as part of T113's red evidence. Also, the scaffold check needs only cargo exit 1 overall, and `release_outputs.rs` already fails there, so it does not by itself show that `cross_target.rs` is red. Inferred from the committed red log, `compileRed`'s code and its unit test; `tdd-check.sh` was not run (it writes `tdd-check.json`, outside this step's scope). | Before the phase-1 review, take an operator decision: either accept this one refusal (moved test `members.rs` green on the scaffold by construction; the phase's red is `release_outputs.rs` at e397e0d4 plus `red-t113.log`) at the phase gate, or change the tooling in its own op (a renamed test whose source exists on base). Do not weaken or rewrite `members.rs`. In T113 step 2 and research.md:451-454, describe T113's mechanical evidence as `red-t113.log` plus `cross_target.rs` listed as a failed binary in `check-final-tests-on-scaffold.log`, without the claim about the base run. Have T015 record the `tdd-check.json` result and the decision. Not blocking T113 or T009 to T015. |
| I14 | Inconsistency | HIGH | tasks.md:364-390 (T036, `src/commands.rs` "the 13 command signatures of contracts/ipc.md and `unimplemented!("Studio #20: phase 4")` bodies", `build_app(builder, deps)`), 391-399 (T034), 444-466 (T047, T048), 487 (T050), 509 (T052, phase 4 replaces the bodies); contracts/ipc.md:23-35; contracts/ci.md (`desktop` gate cross-target checks and clippy under `-D warnings`) | Phase 3, carried unchanged (drift-fixes: fixed before phase 3). A body that is only `unimplemented!(…)` leaves its parameters unused, and `unused_variables` under `-D warnings` is an error. The scaffold's command stubs (and `deps`, if unused) fail T034's probe and every phase-3 run of the `desktop` gate's cross-target checks and clippy. The probe would then look like a D4 infeasibility. Renaming the parameters is not safe, because Tauri derives the argument keys from the parameter names. | In T036, keep the contracts/ipc.md parameter names and use them before `unimplemented!` (for example `let _ = (target,);`), or put one `#[allow(unused_variables)]` on `src/commands.rs` that phase 4 removes. Say what phase 3's `deps` is and that it is used. In T034, say that a lint in project code is fixed in the scaffold, not reported as D4. |
| U13 | Underspecification | LOW | tasks.md:391-399 (T034), 437-443 (T046, `desktop-env` apt list); contracts/ci.md `desktop-env` apt list and cross-target checks | Phase 3, carried unchanged. For `*-pc-windows-msvc`, `tauri_build` compiles a Windows resource from `icons/icon.ico`, which on Linux needs a resource compiler (`llvm-rc`) that T046's apt list does not name. The probe can pass locally and T048's first CI run still fail. Rests on documented behaviour, not on a run. | In T034, record which resource compiler the Windows check used. If CI lacks it, add it to T046 and contracts/ci.md before T047. |
| I15 | Inconsistency | LOW | tasks.md:193-197 (T013, done), 444 (T047), 914 (T105); README.md "Running the tests" (892e740f) | Carried (drift-fixes: fixed before phase 3). T013's task text says that until re-activation "the `desktop` gate runs `apps/desktop`'s tests in CI", a gate added only in phase 3. The committed README sentence describes the gate as one "which the desktop host adds", so only the task text remains. T105 confirms in phase 7. | Reword T013's clause to match the committed README (the gate arrives with phase 3), and keep T105's confirmation. |
| I17 | Inconsistency | LOW | quickstart.md:7-16 (§1: `cargo test -p studio-workspace-check --frozen  # members, default-members, release outputs (R14)`); tasks.md:76-78 (phase 1 independent test names T113) | Since e917585f, `cargo test -p studio-workspace-check` also runs `cross_target.rs`, which runs nested cargo checks for both extra targets and fails when a target is missing. Quickstart §1 still describes the command as members, default-members and release outputs, and does not say that it needs the two targets from `rust-toolchain.toml`. The "Expected" line ("both cross-target checks warning-free") covers the outcome. | In quickstart §1, add "the `studio-core` library for both extra targets (T113)" to the comment and note that the targets of `rust-toolchain.toml` must be installed. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 tauri-app-registers-elements-mounts-desktop | Yes | T033, T036, T064, T081, T089, T090 | running observation Deferred (F1) |
| FR-002 full-port-over-commands-and-channels | Yes | T042, T043, T062, T066, T079, T085, T090 | phase-3 command stubs (I14) |
| FR-003 read-result-shapes | Yes | T055, T066, T079, T085 | |
| FR-004 channel-carries-raw-changes | Yes | T054, T065, T079 | |
| FR-005 connection-state-follows-hint | Yes | T055, T079, T085 | |
| FR-006 ipc-payloads-pinned-both-sides | Yes | T032, T037, T038, T039, T042, T043, T048 | |
| FR-007 csp-and-exact-capabilities | Yes | T061, T062, T071, T074 | |
| FR-008 real-webview-e2e-on-linux-ci | Yes | T093 to T100, T111 | Deferred (F1); launcher test active (T111) |
| FR-009 one-client-and-core-per-project | Yes | T055, T064, T081, T087 | |
| FR-010 history-push-replace | Yes | T082, T087 | |
| FR-011 reason-specific-degraded-copy | Yes | T080, T081, T086 | |
| FR-012 retry-native-menu-only | Yes | T055, T058, T069 | |
| FR-013 desktop-shellhost-members | Yes | T055 to T058, T066 to T068, T082, T083, T088 | |
| FR-014 about-licence-zoom-menu | Yes | T056, T058, T068, T069, T073 | built-bundle part Deferred (F1) |
| FR-015 exit-paths-await-stop | Yes | T059, T060, T064, T070, T072, T074 | |
| FR-016 job-object-pathext-exit-hook-proof | Yes | T017 to T019, T023 to T026, T029, T030, T034, T047, T059 | runtime on macOS/Windows recorded not run |
| FR-017 studio-core-cross-target-warning-free | Yes | T002, T008, T113, T009, T010, T028, T030 | library fix and its test in T113; tdd-check base run (I16) |
| FR-018 workspace-check-out-of-studio-core | Yes | T003, T004, T011, T012 | moved test green on the scaffold (I16) |
| FR-019 default-members-no-test-binaries | Yes | T005, T007, T015, T028 | |
| FR-020 tauri-gate-decision | Yes | T010, T011, T014, T034, T046, T047, T048, T049, T074, T109 | lint in the stubs (I14); resource compiler (U13) |
| FR-021 unsigned-installers-workflow | Yes | T036, T073, T103, T104, T106, T112 | Deferred (O1); release-binary test active (T112) |
| FR-022 readme-gates-and-limits | Yes | T013, T105 | task wording of the `desktop` clause (I15) |
| FR-023 shell-packages-unchanged | Yes | T107 | |
| FR-024 subscription-lifecycle | Yes | T020, T027, T054, T065, T079, T085 | |
| SC-001 nine-reads-five-changes-e2e | Yes | T096 | Deferred (F1) |
| SC-002 zero-outside-requests-and-csp | Yes | T061, T096 | CSP half active; webview half Deferred (F1) |
| SC-003 six-degraded-texts | Yes | T080, T097 | running-app part Deferred (F1) |
| SC-004 no-process-after-each-exit-path | Yes | T060, T074 | |
| SC-005 three-unsigned-installers | Yes | T104, T106 | Deferred (O1) |
| SC-006 rust-gate-budget-and-cross-target | Yes | T010, T012, T014, T109, T113 | T014 notes `cross_target`'s own time |
| SC-007 workspace-member-change-no-core-edit | Yes | T004, T005, T015 | |
| SC-008 ten-switches-one-process | Yes | T055, T098 | data part Deferred (F1) |
| SC-009 about-text-and-menu-tests | Yes | T056, T058 | |
| SC-010 stream-outcome-tests | Yes | T054, T055 | |
| SC-011 link-confirmation-seam | Yes | T056 | |

**Constrained-Field Coverage:**

e917585f and the phase-1 commits did not change data-model.md. The field inventory and task citations are unchanged
from the sixth analysis. `ChildGuard::pgid` (T113) is a `studio-core` method, not a data-model.md entity field.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `SessionManager.id`, `.root`, `.core`, `.seq`, `.current_state` | data-model.md:13-17 | T064 (test T055) | covered; consistent |
| `SessionManager.subscriptions`, `.connections` | data-model.md:18-19 | T064 | covered |
| `SubscriptionTask.epoch`, `.last_cursor`, `.backoff_step` | data-model.md "SubscriptionTask" | T065 (test T054) | covered; 250 ms to 5 s and the 30 s reset match |
| `SubscriptionTask.outage` | data-model.md "SubscriptionTask" | T065 | covered |
| `DesktopClient.replaced`, `.lastSeq`, `.pendingUnsubscribe`, `.expectedEpoch`, `.lastDeliveredCursor` | data-model.md "DesktopClient" | T085 (test T079) | covered; consistent |
| `RecentProjects.version`, `.entries` | data-model.md "RecentProjects" | T067 (tests T055, T057) | covered; "version 1", "at most 10, newest first" match |
| `LinkPrompt.host_ascii`, `LinkPrompt.url` | data-model.md "NativeUi seam" | T068 (test T056) | covered; consistent |
| `AboutText.name`, `.version`, `.licence`, `.notices_pointer`, `.third_party_fallback` | data-model.md "NativeUi seam" | T068 (test T056) | covered; `Apache-2.0` matches |
| `ExitCoordinator.exiting`, `.stopped` | data-model.md "ExitCoordinator" | T070 (test T059) | covered; consistent |
| `NativeMenu` (zoom 0.5 to 3.0, Retry enabled rule) | data-model.md "NativeMenu" | T069 (test T058) | section citation; no named fields; values match R18 |

**Constitution Alignment Issues:** none. Notes for the operator:

- Principle VIII (test-first, evidence-based acceptance): T113 keeps the rule. Its red is a test-only commit under
  `tests/`, a missing target fails and is never skipped, and its evidence is a committed, redacted log. I16 concerns how
  `tdd-check.sh` counts phase 1's base run. It is not a breach of the principle (the red commits exist and are red),
  but the review reads a `fail` as blocking, and accepting it is the operator's decision (principle IX).
- Quality gates (`cargo clippy -- -D warnings`): I14 is where the phase-3 scaffold, as written, would fail them. It
  is a wording fix in T036.

**Unmapped Tasks:** none. T113 serves FR-017 and SC-006 (US7). Preconditions and evidence tasks serve the stories of
their phases, as in the sixth analysis.

**Metrics:**

- Total requirements: 35 (24 FR, 11 SC; every SC needs buildable work)
- Total tasks: 113 (T001 to T113)
- Coverage: 100% (35 of 35 requirements with at least one task; the deferred criteria are covered through the
  operator-approved F1/O1 record, A1 a)
- Ambiguity count: 0
- Duplication count: 0
- Critical issues count: 0

**Checks run and not run:** cargo 1.98.1 ran here with both extra targets installed. At HEAD, the `studio-core`
library check for `aarch64-apple-darwin` fails `E0599` as recorded. In a scratch copy outside the repository, a
`cross_target.rs` as T113 describes was red (exit 101, `E0599` on both targets) and then green (exit 0) after
removing `process.rs:233` alone. That copy and its target directory are outside the repository, and nothing in the
repository was changed. Not run: `tdd-check.sh 1`, `red.sh` and `scaffold.sh`, because they write phase records
outside this step's scope (I16 is inferred from `red-phase.log`, `compileRed` and its unit test).
`cargo clippy -p studio-core --all-targets` on Linux was not run (T113 leaves the Linux build unchanged). Also not
run: the `--all-targets` probe after T113 (T009 re-runs it), pnpm and the hygiene gate. `route-implementer.mjs 1` ran
without `--record` and wrote nothing.

### Next Actions

- Resume phase 1: nothing blocks T113 or T009 to T015. Implement T113 (red commit, `red-t113.log`, green), then
  T009 (re-run the probe, gate), T010 with T011 in one commit, T012, T014, T015.
- Before the phase-1 review: settle I16 (HIGH). Run `tdd-check.sh 1` as the workflow does. If it refuses `members.rs`
  as shown here, ask the operator to accept that refusal or to start a tooling op. Reword T113 step 2 and
  research.md:451-454 to the evidence the tooling gives (`red-t113.log`, `cross_target.rs` among the failed binaries
  of `check-final-tests-on-scaffold.log`). Have T015 record the result.
- I17 (LOW): one comment line in quickstart §1. It can be fixed with the I16 rewording.
- Before phase 3's scaffold (T036), as the drift-fixes gate requires: fix I14 (T036, T034), U13 (T034, T046,
  contracts/ci.md) and I15 (T013 wording). Phase 3 also waits for op 034 (#225) on `origin/main` (T031, G1).
- Suggested commands: edit tasks.md (T113 step 2, T015 for I16; T036, T034, T046, T013 for I14, U13, I15),
  research.md (R15 red-evidence bullet) and quickstart.md §1. Then re-run `/speckit-squad-analyze`. I16 needs an
  operator decision; the others do not.
