---
analyzed_at: 2026-12-31T16:33:12Z
input_digest: sha256:312e0ca46ffbf7849f1e2db16be07cb169ffb9e28fedde3392e110e8c6bcd4b9
critical: 0
high: 1
medium: 2
low: 3
coverage: 100
---

## Specification Analysis Report

Feature `specs/016-desktop-host`, analysed at c71735f (branch `claude/w2-design-hosts-016`; `origin/main` 36397b6 is
in the branch). Inputs: spec.md, plan.md, research.md (R1 to R22), data-model.md, contracts/ipc.md,
contracts/rust-api.md, contracts/ci.md, quickstart.md, tasks.md (T001 to T112), approvals.md and
`.specify/memory/constitution.md`. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook.

This is the fifth analysis and the last before implementation. It checks that c71735f resolved the twelve findings of
the fourth analysis (cf2e7e5: 0 critical, 0 high, 5 medium, 7 low), and it checks the phases against the code on `main`
with a focus on what would make phase 1 or 2 fail.

Resolution of the fourth analysis, each checked against `main`:

- I7 (gate step and plants in one commit): resolved. T010 with T011, T047 with T048, T090, T111 and T112 each change a
  gate step and its plants' `ciCommand` in one commit, as `scripts/gate-proof/gate-proof.test.mjs` requires: line 427
  asserts that `coverageCheck` over the real `ci.yml` and plant directories is empty, and lines 355-359 and 418-421
  require each gate step to equal its plants' single `ciCommand`.
- U4 (stop during start-up): resolved. `Core::start` (`crates/studio-core/src/facade.rs:216-264`) is synchronous and
  only calls `spawn_supervisor`. T055 now issues stop-all after the open has answered and while the core is still
  `Starting`, using the serve delay of the pid-and-child scenario (T021, T028, R8). data-model.md "SessionManager" and
  T064 state the same thing.
- C4 (two node tests in no active gate): resolved. T111 and T112 append
  `node --test apps/desktop/e2e/run.test.mjs apps/desktop/scripts/check-release-binary.test.mjs` to the `desktop`
  `ciCommand`, and contracts/ci.md "How it grows" records the change. The hygiene gate's `test:scripts`
  (`package.json:35`) is still an explicit list without them, so the `desktop` gate is their only CI run, as intended.
- C5 (rust gate not re-measured): resolved. T109 re-measures the rust job and its leg after T033, and a later phase
  that changes `Cargo.lock` repeats the measurement.
- U5 (listings on `{ ok: false }`): resolved. data-model.md "Web host", contracts/ipc.md, T083 and T088 say the
  listings reject. `packages/mission-shell/src/core/host.ts:130-152` maps a rejection to `{ ok: false }`.
- I5 (`typecheck:full` wording): resolved in plan.md:60, contracts/ci.md (block, "How it grows", the
  `plant_types_desktop` row) and T100.
- I9 (T106's first line): resolved. `route-implementer.mjs 7` (run without `--record`) no longer lists
  `desktop-installers.yml`. Phase 7 now lists `.github/workflows/ci.yml` because of T112, which really edits it.
- I10: resolved by the spec edge-case reword (an unavailable entry that cannot be opened; the native message covers
  a folder that disappears after listing).
- I11: resolved. R4, T024 and T033 name the active `supply-chain` gate as the enforcement, and T012 cites "The proof
  leg (specs/027)".
- U6: resolved. T110 adds `apps/desktop/dist/**` to the top-level `ignores` of `eslint.config.mjs` (lines 95-110 hold
  only narrow ignores today) and `apps/desktop/dist/` to `.gitignore`, beside `apps/desktop/src-tauri/gen/`, which
  exists. T050, T076, T091, T100 and T108 run `pnpm lint`.
- U7: resolved. plan.md Constitution Check II, R13 and contracts/ipc.md cite D3 (ii) for `.kittify/` and treat the
  `kitty-specs/` check as the same existence-only check.
- U8: resolved. plan.md:136 and the tasks header record G3 a as concerning mission 017 only.

Other facts checked on `main`:

- `crates/studio-core/tests/workspace.rs` still lists four members. T003's scaffold adds a fifth, so that test fails at
  the scaffold commit until T004 moves it. This lies inside the branch, `scaffold.sh` runs no tests, and the cargo
  suite's scaffold run is meant to be exit 1. It is not a finding.
- `apps/dashboard/server/src/main.rs` is the only `bin` among the planned default members (`studio-core` has no
  `src/bin`), so T005's expectation is reachable.
- `rustup toolchain install` in the rust job and in the proof leg reads `rust-toolchain.toml`, so T008's `targets`
  reach both. `scripts/hygiene/rust-toolchain.test.mjs` checks only the channel pin.
- The gate-proof runner executes a `ciCommand` through `/bin/bash -c` or `sh -c` (`scripts/gate-proof/lib.mjs:221,
  266`), so the inline `RUSTFLAGS='-D warnings'` of the new rust command works there.
- `studio-core`'s normal dependencies have no C build step. Its dev-dependency `studio-stub` (lib only) is compiled by
  the cross-target `--all-targets` checks (U9).
- Routing (`route-implementer.mjs N`, without `--record`, wrote nothing): phase 2 goes to `rust-randy`. Phases 1, 3
  and 4 are `mixed` and phases 5, 6 and 7 are `unmatched`, all on the default profile. No phase is refused.

The A1, T1, I3 a, D1–D6, F2, O1 and G1–G4 decisions are applied consistently. Op 034 (#225) is not on `main`. That
is accepted (G1), T031 stops phase 3 until it lands, and it is not a finding. No finding conflicts with a constitution
MUST.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I12 | Inconsistency | HIGH | contracts/ci.md:78-96 (final `ciCommand`, line 88, and "How it grows"); tasks.md:374-376 (T047), 386-393 (T048), 394-398 (T049), 413-416 (T050), 523-527 (T060), 598-603 (T074); quickstart.md §3, §4 | Phase 3 sets the `desktop` `ciCommand` to "its final form with `typecheck` … and without the last `node --test` line". That form still contains `xvfb-run -a cargo test -p studio-desktop --features e2e-faults --frozen --test exit_paths`. `tests/exit_paths.rs` arrives only in phase 4 (T060), and cargo exits with an error when `--test` names a missing target ("no test target named `exit_paths`"). So in phase 3 the gate step fails: the `desktop` job, the clean run of the gate's proof (T048), the measurement (T049) and the evidence's "exact gate command passing" (T050). T074 in phase 4 adds plants but does not touch the `ciCommand`. | In contracts/ci.md "How it grows" and T047, set phase 3's command without the `exit_paths` line. Let T074 (phase 4) append `&& xvfb-run -a cargo test -p studio-desktop --features e2e-faults --frozen --test exit_paths` to the gate step and every plant in one commit (as T111 does), and run the gate-proof test and coverage there. T075 already re-measures afterwards. |
| U9 | Underspecification | MEDIUM | tasks.md:208-216 (T021), 242-245 (T028); contracts/ci.md:16-17 (`Gate: rust` cross-target checks); `crates/studio-core/Cargo.toml` (`[dev-dependencies] studio-stub`); `crates/studio-core/tests/common/mod.rs:19` (`use studio_stub::…`); `crates/studio-stub/src/lib.rs` | Phase 2 risk. `cargo check -p studio-core --all-targets --target x86_64-pc-windows-msvc` (and `aarch64-apple-darwin`) with `RUSTFLAGS='-D warnings'` compiles the library of the dev-dependency `studio-stub` for each target. A path crate gets no `--cap-lints`, so its warnings fail the check. T028 adds the scenarios to the stub: per-project scenario files, per-request sequencing, and pid-and-child, which writes pid files, starts a child and adds a serve delay. If any of that lands in `src/lib.rs` with Unix-only code (`std::os::unix`, `libc`, signals) or code left unused under a `cfg`, `Gate: rust` fails on Windows or macOS. T009 allows only `cfg` attributes in `studio-core`'s tests and examples, and T002's probe lists only `studio-core` files, so neither covers the stub library. Today `src/lib.rs` has no `cfg(unix)` code, and the two `#[cfg(unix)]` items are in `src/main.rs`, which these checks do not build. | In T028, require the scenario code in `crates/studio-stub/src/lib.rs` to stay portable and warning-free on both cross targets, with Unix-only process code kept in `src/main.rs` or gated so no target warns. Let T030 confirm it with the two cross-target checks, which are already in the gate command. |
| U10 | Underspecification | MEDIUM | tasks.md:304-308 (T034), 317-329 (T036), 595-597 (T073); plan.md D4; contracts/ci.md:82-83, 116-118 | Phase 3 risk. Two parts. (a) T034's cross-target probe runs "with T033 in place", before T036 adds `build.rs` (`tauri_build`), `tauri.conf.json` and `generate_handler!`/the context. It therefore checks the empty placeholder crate with the Tauri dependencies, not the parts that need the target: Tauri's build step for a Windows target creates a Windows resource from the app icon, and the context macro reads the app icons. A passing probe at T034 does not answer D4's question, and the failure would first show in T048's gate run. (b) No task or plan path adds the app icons (`apps/desktop/src-tauri/icons/`), and T036 does not name them, although T073's bundle targets and the context macro need them. | Move T034 after T036 (the scaffold commit), or let the probe use a minimal `build.rs` and `tauri.conf.json`, so that it covers the build step and the context for both targets. Add the icon files (placeholder icons under `apps/desktop/src-tauri/icons/`, with a licence note) to T036's file list and to plan.md "Project structure". |
| I13 | Inconsistency | LOW | tasks.md:154-155 (T013), 824-831 (T105); spec.md:326-327 (US7-7), 530 (FR-022); `gates/dormant.json` (`unit-tests` dormant); `README.md:511, 528` | Phase 1. T013 asks the README to say which packages run in `Gate: unit-tests` and that any `apps/*` package with a `test` script joins it. `unit-tests` is dormant (`gates/dormant.json`), so `apps/desktop`'s tests run in CI only through the `desktop` gate. A sentence written without that context reads as an active CI run, which principle VIII's "not run is reported as not run" warns against. | In T013 (and T105's confirmation), state that `unit-tests` is dormant until #9–#14, that `apps/desktop` joins it on re-activation, and that the `desktop` gate runs its tests meanwhile. |
| U11 | Underspecification | LOW | tasks.md:212-216 (T021), 485-492 (T055); research.md R8 | Phase 4. The start-up stop test depends on the serve delay outlasting the window between the open's answer and stop-all, while the core stays `Starting` and does not move to `Degraded` while it waits for the stub to accept connections. Neither T021 nor T055 states the delay value, or how it relates to the core's start-up wait in the `Timings` the session uses. A delay that is too short makes the test racy, and one that is too long can let the core give up first. | In T055, state the serve delay and the core timings the test uses: the delay well above the test's own wait for both pid files and below the core's start-up wait. |
| U12 | Underspecification | LOW | tasks.md:666-672 (T083); data-model.md "Web host"; `packages/mission-shell/package.json` `exports` (`.`, `./testing`, `./shell`); `packages/mission-shell/src/shell.ts`, `src/index.ts` | Phase 5. T083 asserts that "the shell's `safeListRecentProjects` and `safeListFolders` turn that rejection into `{ ok: false }`". None of the three package entries exports those helpers; they live in `src/core/host.ts`. The package `exports` map blocks a deep specifier, and `./shell` is the run-time entry that only `src/main.ts` may import (R2). The test can reach them only through a relative file path into another package, which T083 does not specify. | Let T083 assert only the rejection (the shell's own tests pin the mapping), or name the relative import of `packages/mission-shell/src/core/host.ts` as a type-safe, Svelte-free test-only import. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 tauri-app-registers-elements-mounts-desktop | Yes | T033, T036, T064, T081, T089, T090 | web entry typechecked by the active gate from phase 5; running observation Deferred (F1) |
| FR-002 full-port-over-commands-and-channels | Yes | T042, T043, T062, T066, T079, T085, T090 | |
| FR-003 read-result-shapes | Yes | T055, T066, T079, T085 | |
| FR-004 channel-carries-raw-changes | Yes | T054, T065, T079 | |
| FR-005 connection-state-follows-hint | Yes | T055, T079, T085 | |
| FR-006 ipc-payloads-pinned-both-sides | Yes | T032, T037, T038, T039, T042, T043, T048 | phase-3 gate command (I12) |
| FR-007 csp-and-exact-capabilities | Yes | T061, T062, T071, T074 | |
| FR-008 real-webview-e2e-on-linux-ci | Yes | T093 to T100, T111 | Deferred (F1); launcher test in the active `desktop` gate (T111) |
| FR-009 one-client-and-core-per-project | Yes | T055, T064, T081, T087 | start-up stop after `opened` (U4 resolved); delay value (U11) |
| FR-010 history-push-replace | Yes | T082, T087 | |
| FR-011 reason-specific-degraded-copy | Yes | T080, T081, T086 | |
| FR-012 retry-native-menu-only | Yes | T055, T058, T069 | |
| FR-013 desktop-shellhost-members | Yes | T055, T056, T057, T058, T066, T067, T068, T082, T083, T088 | listings reject on `ok: false` (U5 resolved); helper import (U12) |
| FR-014 about-licence-zoom-menu | Yes | T056, T058, T068, T069, T073 | built-bundle part Deferred (F1) |
| FR-015 exit-paths-await-stop | Yes | T059, T060, T064, T070, T072 | |
| FR-016 job-object-pathext-exit-hook-proof | Yes | T017 to T019, T023 to T026, T029, T030, T034, T047, T059 | runtime on macOS/Windows recorded not run |
| FR-017 studio-core-cross-target-warning-free | Yes | T002, T008, T009, T010 | stub library portability (U9) |
| FR-018 workspace-check-out-of-studio-core | Yes | T003, T004, T011, T012 | |
| FR-019 default-members-no-test-binaries | Yes | T005, T007, T015, T028 | |
| FR-020 tauri-gate-decision | Yes | T010, T011, T014, T046, T047, T048, T049, T109 | phase-3 command (I12); probe timing (U10) |
| FR-021 unsigned-installers-workflow | Yes | T073, T103, T104, T106, T112 | Deferred (O1); release-binary test in the active gate (T112) |
| FR-022 readme-gates-and-limits | Yes | T013, T105 | dormant `unit-tests` wording (I13) |
| FR-023 shell-packages-unchanged | Yes | T107 | |
| FR-024 subscription-lifecycle | Yes | T020, T027, T054, T065, T079, T085 | |
| SC-001 nine-reads-five-changes-e2e | Yes | T096 | Deferred (F1) |
| SC-002 zero-outside-requests-and-csp | Yes | T061, T096 | CSP half active; webview half Deferred (F1) |
| SC-003 six-degraded-texts | Yes | T080, T097 | running-app part Deferred (F1) |
| SC-004 no-process-after-each-exit-path | Yes | T060 | |
| SC-005 three-unsigned-installers | Yes | T104, T106 | Deferred (O1) |
| SC-006 rust-gate-budget-and-cross-target | Yes | T010, T012, T014, T109 | re-measured after the lockfile grows (C5 resolved) |
| SC-007 workspace-member-change-no-core-edit | Yes | T004, T005, T015 | |
| SC-008 ten-switches-one-process | Yes | T055, T098 | data part Deferred (F1) |
| SC-009 about-text-and-menu-tests | Yes | T056, T058 | |
| SC-010 stream-outcome-tests | Yes | T054, T055 | |
| SC-011 link-confirmation-seam | Yes | T056 | |

**Constrained-Field Coverage:**

c71735f changed data-model.md only in the prose of "SessionManager" Open (start-up window) and "Web host"
(`desktop-host.ts` listings). Neither adds or changes a constrained field, and the citations are unchanged.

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

- Principle II: `valid` checks only that `.kittify/` and `kitty-specs/` exist (U7 resolved).
- Principle VIII: I13 concerns the README describing a dormant gate. The deferred criteria stay in the T100, T105 and
  T108 not-run records.
- Quality gates: after I12 is fixed, every active gate stays green at each commit that changes a gate step. The
  `desktop-e2e` and `desktop-bundle` gates stay dormant and never count as coverage.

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

**Checks not run:** the pnpm hygiene gate (`npm run hygiene`, which includes `test:scripts` and the gate-proof
tests) did not run, because this checkout has no `node_modules`. No cargo command ran: the locked crates are not in
the local cache, so neither the T002 probe nor any cross-target check ran here. I12 and U10 rest on cargo's and
Tauri's documented behaviour, not on a run. Op 034's legs (T031) and the T089 typecheck probe are implementation
steps. `route-implementer.mjs` ran for phases 1 to 7 without `--record` and wrote nothing.

### Next Actions

- Phases 1 and 2 can start. No finding blocks phase 1. Fix U9 (the stub library on the cross targets) in T028's
  wording before or during phase 2: it decides whether `Gate: rust` stays green once the stub scenarios land.
  Optionally fix I13 in T013.
- Fix I12 (HIGH) in tasks.md (T047, T074) and contracts/ci.md ("How it grows", quickstart §3) before phase 3 starts.
  As written, the phase-3 `desktop` gate cannot pass. Fix U10 at the same time (T034 after T036; icons in T036).
- Before their phases: U11 (phase 4, T055) and U12 (phase 5, T083). Each is a wording change in tasks.md, and none
  needs an operator decision.
- Phase 3 stays blocked by T031 until op 034 (#225) is on `origin/main` and in this branch (G1).
- Suggested commands: edit tasks.md (I12, U9, U10, I13, U11, U12), contracts/ci.md and quickstart.md (I12) and
  plan.md "Project structure" (U10). Then re-run `/speckit-squad-analyze`.
