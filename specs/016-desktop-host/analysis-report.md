---
analyzed_at: 2026-12-31T16:42:28Z
input_digest: sha256:209abb52347da69e18cbc6c2b17d938d1ff5476a4886fb70d8606cb8a1deae58
critical: 0
high: 1
medium: 0
low: 2
coverage: 100
---

## Specification Analysis Report

Feature `specs/016-desktop-host`, analysed at 538bbb8 (branch `claude/w2-design-hosts-016`; `origin/main` 36397b6 is
in the branch; `.specify/feature.json` names `specs/016-desktop-host`). Inputs: spec.md, plan.md, research.md (R1 to
R22), data-model.md, contracts/ipc.md, contracts/rust-api.md, contracts/ci.md, quickstart.md, tasks.md (T001 to
T112), approvals.md and `.specify/memory/constitution.md`. `.specify/extensions.yml` registers no `before_analyze` or
`after_analyze` hook.

This is the sixth analysis and the record for implementation. It checks that 538bbb8 resolved the six findings of the
fifth analysis (265a92f: 0 critical, 1 high, 2 medium, 3 low) and that the edits are consistent across
contracts/ci.md, tasks.md, plan.md and quickstart.md, against the code on `main`.

Resolution of the fifth analysis:

- I12 (phase-3 `ciCommand` named the missing `exit_paths` target): resolved. contracts/ci.md:93-107 now has a
  phase-by-phase "How it grows" table: phase 3 (T047, T048) without the `exit_paths` line, phase 4 (T074) inserts it
  after `xvfb-run -a cargo test -p studio-desktop --frozen`, phase 5 (T090), 6 (T111) and 7 (T112) as before. The
  final block (lines 78-91) is unchanged and matches the sum of the steps. T047, T048, T049 and T050 name the phase-3
  command without the line; T074 changes the gate step and every plant in one commit and runs
  `gate-proof.test.mjs`, the proof and coverage; T075 re-measures with the line; the ordering note (tasks.md:908-912)
  lists T074 among the one-commit changes; the "`exit_paths` red evidence" note (tasks.md:961-964), plan.md phase 4
  (lines 300-302), quickstart §3 (line 39) and §4 (line 53) agree. T074's prerequisites (T060, T070-T072) put
  `tests/exit_paths.rs` in place first.
- U9 (stub library on the cross targets): resolved. T028 (tasks.md:249-257) keeps `crates/studio-stub/src/lib.rs`
  portable and warning-free on both targets, with Unix-only code in `src/main.rs` or gated with every item it uses;
  T002 includes the stub library in the probe; T009 may gate it with attributes; T030 records both checks clean. On
  `main`, `crates/studio-core/Cargo.toml:23-24` has `studio-stub` as a dev-dependency, the stub library has no
  `cfg(unix)` code (the four `cfg` items are in `src/main.rs`), and the workspace `tokio` has the `time` feature
  T028's serve delay needs.
- U10 (probe timing; icons): resolved as asked. T034 (tasks.md:354-362) now follows T036's scaffold commit, runs
  `build:minimal` first (the context reads `frontendDist`) and stops before the red commit; `scaffold.sh` and
  `red.sh` allow a step between the scaffold and the red commit that makes no commit. T036 lists the three icons and
  `icons/README.md` in its paths, plan.md "Project structure" (lines 221-222) and phase 3 (lines 281-286) name them.
  Moving the probe onto the scaffold exposes I14 below.
- I13 (README on a dormant gate): resolved. T013 says `unit-tests` is dormant (`gates/dormant.json:6` confirms) and
  T105 confirms that note. I15 concerns the phase in which T013's new sentence is true.
- U11 (serve delay): resolved. T055 states a 5 s serve delay, a 2 s bound on the test's own wait and the default
  `Timings` with `start_timeout` 10 s. `crates/studio-core/src/client.rs:93` has 10 s, and
  `crates/studio-core/src/supervisor/mod.rs:599` computes one deadline for all launch attempts of a start, as T055
  says. research.md:203 and T021 keep the delay optional with no conflicting value.
- U12 (helper import): resolved. T083 asserts the rejection only and takes no import from `mission-shell`'s `src/`.
  `packages/mission-shell/test/logic/host.test.ts:91-101` already pins that a rejecting `listRecentProjects` or
  `listFolders` gives `{ ok: false }`, and the package `exports` (`.`, `./testing`, `./shell`) are as T083 says.

Other facts checked:

- Routing (`route-implementer.mjs N`, without `--record`, wrote nothing): phase 2 goes to `rust-randy`; phases 1, 3
  and 4 are `mixed` and phases 5, 6 and 7 `unmatched`, all on the default profile; no phase is refused. Unchanged.
- `apps/desktop/src-tauri/` on `main` holds the 005 placeholder (`Cargo.toml` with no dependencies, an empty
  `fn main() {}`), so T036's "modifies `src/main.rs`" is correct.
- The hygiene gate's PNG rule (`scripts/check-hygiene.mjs:183-191`) covers only the visual snapshots, so T036's
  committed `icons/icon.png` is not checked by it.

The A1, T1, I3 a, D1–D6, F2, O1 and G1–G4 decisions are applied consistently. Op 034 (#225) is not on `main`; that is
accepted (G1), T031 stops phase 3 until it lands, and it is not a finding. No finding conflicts with a constitution
MUST.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I14 | Inconsistency | HIGH | tasks.md:327-352 (T036, `src/commands.rs` "the 13 command signatures of contracts/ipc.md and `unimplemented!("Studio #20: phase 4")` bodies", `build_app(builder, deps)`), 354-362 (T034), 407-453 (T047, T048, T050), 468-481 (T052, phase 4 replaces the bodies); contracts/ipc.md:23-35 (11 of the 13 commands take named arguments); contracts/ci.md:78-91 (`RUSTFLAGS='-D warnings' cargo check … --target …`, `cargo clippy … -- -D warnings`) | Phase 3. A function whose body is only `unimplemented!(…)` leaves its parameters unused, and rustc reports `unused_variables` for each; under `-D warnings` that is an error. Checked here with rustc 1.97.0 on a plain file: `pub fn f(x: String) -> u32 { unimplemented!("phase 4") }` fails with "unused variable: `x`" (`-D unused-variables` implied by `-D warnings`), and so does an `async fn`. `#[tauri::command]` keeps the original function, so the scaffold's command stubs (`channel`, `target`, `location`, `text`, `href`, `session`, `op`, `params`, `scope`, `id`, `epoch`, `cursor`), and `deps` if `build_app` does not use it yet, fail the T034 probe's two `cargo check` runs and every phase-3 run of the `desktop` gate's cross-target checks and clippy: the clean run of T048's proof, T049's measurement and T050's "gate command passing". Phase 3's green tasks (T042-T046) do not touch the command bodies, which stay stubs until phase 4. Since 538bbb8 moved T034 onto the scaffold, the probe would fail on this lint and look like a D4 feasibility failure, stopping for an operator decision for the wrong reason. Renaming the parameters is not a safe fix, because Tauri derives each argument key from the parameter name (contracts/ipc.md fixes the keys). | In T036, require the phase-3 command stubs to keep the parameter names of contracts/ipc.md and use them before `unimplemented!` (for example `let _ = (target,);`), or put one `#[allow(unused_variables)]` on `src/commands.rs` that T052 or the phase-4 green removes, and say what phase 3's `deps` is and that it is used. Let T034 state that a failure caused by a lint in project code is fixed in the scaffold, not reported as D4 infeasibility. |
| I15 | Inconsistency | LOW | tasks.md:158-162 (T013, phase 1), 407 (T047, phase 3), 879 (T105); tasks.md "Implementation strategy" (phase 1 "which other missions can consume on its own") | T013 writes in phase 1 that "until then the `desktop` gate runs `apps/desktop`'s tests in CI". The `desktop` gate is added in phase 3 (T047), and `apps/desktop` has no package or test before phase 3. If phase 1 is consumed on its own, as the implementation strategy allows, the README names a CI run that does not yet exist (principle VIII). T105 (phase 7) confirms the note, so the final state is correct. | In T013, write the `desktop` clause as arriving with phase 3 (or add it in T047 or T050), and keep T105's confirmation. |
| U13 | Underspecification | LOW | tasks.md:354-362 (T034), 400-406 (T046, the `desktop-env` apt list); contracts/ci.md:42-50 (`desktop-env` apt list), 122-124 (cross-target checks) | Phase 3. For a `*-pc-windows-msvc` target, `tauri_build` compiles a Windows resource from `icons/icon.ico`. On a Linux host that step needs a resource compiler that is not part of the Rust toolchain: Tauri's documentation for building Windows apps on Linux installs `llvm` for `llvm-rc`. T034 runs on the implementer's machine, while the gate runs on the CI image with T046's apt list (`libwebkit2gtk-4.1-dev`, `libayatana-appindicator3-dev`, `librsvg2-dev`, `xvfb`), which does not name a resource compiler. The probe can pass locally and the first CI run (T048) still fail. This rests on documented behaviour, not on a run. | In T034, record which resource compiler the Windows check used and where it came from. If it is not on the CI image, add it to T046's apt list (and to contracts/ci.md) before T047. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 tauri-app-registers-elements-mounts-desktop | Yes | T033, T036, T064, T081, T089, T090 | web entry typechecked by the active gate from phase 5; running observation Deferred (F1) |
| FR-002 full-port-over-commands-and-channels | Yes | T042, T043, T062, T066, T079, T085, T090 | phase-3 command stubs (I14) |
| FR-003 read-result-shapes | Yes | T055, T066, T079, T085 | |
| FR-004 channel-carries-raw-changes | Yes | T054, T065, T079 | |
| FR-005 connection-state-follows-hint | Yes | T055, T079, T085 | |
| FR-006 ipc-payloads-pinned-both-sides | Yes | T032, T037, T038, T039, T042, T043, T048 | phase-3 command without `exit_paths` (I12 resolved) |
| FR-007 csp-and-exact-capabilities | Yes | T061, T062, T071, T074 | |
| FR-008 real-webview-e2e-on-linux-ci | Yes | T093 to T100, T111 | Deferred (F1); launcher test in the active `desktop` gate (T111) |
| FR-009 one-client-and-core-per-project | Yes | T055, T064, T081, T087 | serve delay 5 s, wait 2 s, `start_timeout` 10 s (U11 resolved) |
| FR-010 history-push-replace | Yes | T082, T087 | |
| FR-011 reason-specific-degraded-copy | Yes | T080, T081, T086 | |
| FR-012 retry-native-menu-only | Yes | T055, T058, T069 | |
| FR-013 desktop-shellhost-members | Yes | T055, T056, T057, T058, T066, T067, T068, T082, T083, T088 | T083 asserts the rejection only (U12 resolved) |
| FR-014 about-licence-zoom-menu | Yes | T056, T058, T068, T069, T073 | built-bundle part Deferred (F1) |
| FR-015 exit-paths-await-stop | Yes | T059, T060, T064, T070, T072, T074 | `exit_paths` in the gate from phase 4 (T074) |
| FR-016 job-object-pathext-exit-hook-proof | Yes | T017 to T019, T023 to T026, T029, T030, T034, T047, T059 | runtime on macOS/Windows recorded not run |
| FR-017 studio-core-cross-target-warning-free | Yes | T002, T008, T009, T010, T028, T030 | stub library covered (U9 resolved) |
| FR-018 workspace-check-out-of-studio-core | Yes | T003, T004, T011, T012 | |
| FR-019 default-members-no-test-binaries | Yes | T005, T007, T015, T028 | |
| FR-020 tauri-gate-decision | Yes | T010, T011, T014, T034, T046, T047, T048, T049, T074, T109 | probe after the scaffold (U10 resolved); lint in the stubs (I14); resource compiler (U13) |
| FR-021 unsigned-installers-workflow | Yes | T036, T073, T103, T104, T106, T112 | icons in T036; Deferred (O1); release-binary test in the active gate (T112) |
| FR-022 readme-gates-and-limits | Yes | T013, T105 | dormant note (I13 resolved); phase of the `desktop` clause (I15) |
| FR-023 shell-packages-unchanged | Yes | T107 | |
| FR-024 subscription-lifecycle | Yes | T020, T027, T054, T065, T079, T085 | |
| SC-001 nine-reads-five-changes-e2e | Yes | T096 | Deferred (F1) |
| SC-002 zero-outside-requests-and-csp | Yes | T061, T096 | CSP half active; webview half Deferred (F1) |
| SC-003 six-degraded-texts | Yes | T080, T097 | running-app part Deferred (F1) |
| SC-004 no-process-after-each-exit-path | Yes | T060, T074 | |
| SC-005 three-unsigned-installers | Yes | T104, T106 | Deferred (O1) |
| SC-006 rust-gate-budget-and-cross-target | Yes | T010, T012, T014, T109 | |
| SC-007 workspace-member-change-no-core-edit | Yes | T004, T005, T015 | |
| SC-008 ten-switches-one-process | Yes | T055, T098 | data part Deferred (F1) |
| SC-009 about-text-and-menu-tests | Yes | T056, T058 | |
| SC-010 stream-outcome-tests | Yes | T054, T055 | |
| SC-011 link-confirmation-seam | Yes | T056 | |

**Constrained-Field Coverage:**

538bbb8 did not change data-model.md; the field inventory and the task citations are unchanged from the fifth
analysis. T055's added timings name `Timings` of `studio-core`, which is not a data-model.md entity.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `SessionManager.id` | data-model.md:13 | T064 (test T055) | covered; consistent |
| `SessionManager.root` | data-model.md:14 | T064 (test T055) | covered; canonical and never logged in both |
| `SessionManager.core` | data-model.md:15 | T064 (test T055) | covered; consistent |
| `SessionManager.seq` | data-model.md:16 | T064 (test T055) | covered; consistent |
| `SessionManager.current_state` | data-model.md:17 | T064 (test T055) | covered; consistent |
| `SessionManager.subscriptions` | data-model.md:18 | T064 | covered |
| `SessionManager.connections` | data-model.md:19 | T064 | covered |
| `SubscriptionTask.epoch` | data-model.md "SubscriptionTask" | T065 (test T054) | covered; consistent |
| `SubscriptionTask.last_cursor` | data-model.md "SubscriptionTask" | T065 (test T054) | covered; consistent |
| `SubscriptionTask.backoff_step` | data-model.md "SubscriptionTask" | T065 (test T054) | covered; 250 ms to 5 s and the 30 s reset match |
| `SubscriptionTask.outage` | data-model.md "SubscriptionTask" | T065 | covered |
| `DesktopClient.replaced` | data-model.md "DesktopClient" | T085 (test T079) | covered; consistent |
| `DesktopClient.lastSeq` | data-model.md "DesktopClient" | T085 (test T079) | covered; consistent |
| `DesktopClient.pendingUnsubscribe` | data-model.md "DesktopClient" | T085 (test T079) | covered; consistent |
| `DesktopClient.expectedEpoch` | data-model.md "DesktopClient" | T085 (test T079) | covered; consistent |
| `DesktopClient.lastDeliveredCursor` | data-model.md "DesktopClient" | T085 (test T079) | covered; consistent |
| `RecentProjects.version` | data-model.md "RecentProjects" | T067 (test T057) | covered; "version 1" matches |
| `RecentProjects.entries` | data-model.md "RecentProjects" | T067 (tests T055, T057) | covered; "at most 10, newest first" matches |
| `LinkPrompt.host_ascii`, `LinkPrompt.url` | data-model.md "NativeUi seam" | T068 (test T056) | covered; consistent |
| `AboutText.name`, `.version`, `.licence`, `.notices_pointer`, `.third_party_fallback` | data-model.md "NativeUi seam" | T068 (test T056) | covered; `Apache-2.0` matches |
| `ExitCoordinator.exiting` | data-model.md "ExitCoordinator" | T070 (test T059) | covered; consistent |
| `ExitCoordinator.stopped` | data-model.md "ExitCoordinator" | T070 | covered |
| `NativeMenu` (zoom bound 0.5 to 3.0, Retry enabled rule) | data-model.md "NativeMenu" | T069 (test T058) | section citation; data-model.md names no fields; values match R18 |

**Constitution Alignment Issues:** none. Notes for the operator:

- Quality gates ("Rust code passes … `cargo clippy -- -D warnings`"): I14 is where the phase-3 scaffold, as written,
  would not meet this. The fix is a wording change in T036, and the rule itself is not in question.
- Principle VIII: I15 concerns a README sentence that is true only from phase 3. The deferred criteria stay in the
  T100, T105 and T108 not-run records.
- The `desktop-e2e` and `desktop-bundle` gates stay dormant and never count as coverage.

**Unmapped Tasks:** none. T109 serves SC-006, T110 the active `eslint` gate (US7), and T111 and T112 FR-008 and
FR-021/R10. Preconditions (T001, T016, T031, T051, T077, T092, T101) and evidence tasks (T015, T030, T050, T076, T091,
T100, T108) serve the stories of their phases.

**Metrics:**

- Total requirements: 35 (24 FR, 11 SC; every SC needs buildable work)
- Total tasks: 112 (T001 to T112)
- Coverage: 100% (35 of 35 requirements with at least one task; the deferred criteria are covered through the
  operator-approved F1/O1 record, A1 a)
- Ambiguity count: 0
- Duplication count: 0
- Critical issues count: 0

**Checks not run:** pnpm did not run (no `node_modules` in this checkout), so neither the hygiene gate
(`npm run hygiene`, with `test:scripts` and the gate-proof tests) nor any `apps/desktop` script ran. cargo did not run
on the workspace (the locked crates are not in the local cache), so neither T002's nor T034's probe nor any
cross-target check ran here. I14 rests on one rustc 1.97.0 compile of a plain file outside the repository (no crates
needed), not on a build of `studio-desktop`. U13 rests on Tauri's documented behaviour. Op 034's legs (T031) and the
T089 typecheck probe are implementation steps. `route-implementer.mjs` ran for phases 1 to 7 without `--record` and
wrote nothing.

### Next Actions

- Phases 1 and 2 can start; no finding blocks them. I15 is a one-line wording change in T013 and can be made
  before or during phase 1.
- Before phase 3's scaffold (T036): fix I14 (HIGH) in tasks.md T036 (and the T034 note). As written, the T034 probe
  and the phase-3 `desktop` gate fail on `unused_variables` under `-D warnings`. Fix U13 at the same time (T034
  records the resource compiler; T046 installs it if CI lacks it).
- Phase 3 stays blocked by T031 until op 034 (#225) is on `origin/main` and in this branch (G1).
- Suggested commands: edit tasks.md (I14 in T036 and T034, I15 in T013, U13 in T034 and T046) and, for U13,
  contracts/ci.md's `desktop-env` description. None needs an operator decision. Then re-run `/speckit-squad-analyze`.
