---
analyzed_at: 2026-12-31T16:21:13Z
input_digest: sha256:da29b522516938531c01b1e83739fda64f2eda9afaca85142c7c8a798a9ce71a
critical: 0
high: 0
medium: 5
low: 7
coverage: 100
---

## Specification Analysis Report

Feature `specs/016-desktop-host`, analysed at d9835f2 (branch `claude/w2-design-hosts-016`, with `main` 36397b6 merged
in). Inputs: spec.md, plan.md, research.md (R1 to R22), data-model.md, contracts/ipc.md, contracts/rust-api.md,
contracts/ci.md, quickstart.md, tasks.md (T001 to T108), approvals.md and `.specify/memory/constitution.md`.
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hook.

This is the fourth analysis, the first after the drift-main gate (approvals.md row of 2026-12-31: G1 a, G2 a, G3 a,
G4 a) and the drift fixes of d9835f2. The artifacts were checked against the code on `main` where they name it, not
only against each other:

- `crates/studio-core`: `ChangeStream::ended` is private and `ContractClient::open_stream` is public (`src/sse.rs`
  379, 545); its ended-at-open stream carries `UnavailableReason::ConnectRefused` for a refused connection.
  `supervisor::process` is `pub(crate)` and `supervisor` is `pub` (`src/supervisor/mod.rs:15`, `src/lib.rs:30`), so
  the planned `#[doc(hidden)] pub use process::{reap_actions, OsKind, ReapActions}` works. The `ReadOutcome`,
  `StreamOpenError`, `StreamScope`, `UnavailableReason`, `DegradedReason`, `MissingReason` and
  `connection_state_hint` definitions match contracts/ipc.md's tables and FR-024's list. `claims.rs` exists twice
  byte for byte, `tests/packaging.rs` compares the copies, the example includes its copy through `#[path]`, and
  `tests/supervision.rs` (`#![cfg(unix)]`) and `tests/host_exit.rs` (`#![cfg(target_os = "linux")]`) are already
  gated, as T002, T009 and R15 state. `tests/workspace.rs` lists four members today, and T004 extends it to five.
- `crates/studio-stub`: the fixtures directory is `<project-root>/.studio-stub/fixtures` (`src/main.rs:9-10, 114`);
  the core launches the stub with exactly `--mission-status.project-root=` and `--mission-status.port=`
  (`process.rs` `launch_args`). This matches R8 and T021.
- `packages/mission-shell`: every `ShellHost` member is optional, including 030's settings members (G4 needs no stub
  member). `routeChanged(route, change?: { readonly replace: boolean })` matches R11 and T082. `ShellMode` is
  `'desktop' | 'dashboard'`.
- `.github/workflows/ci.yml` and `scripts/gate-proof/gate-proof.test.mjs:1769-1786`: every proof-leg entry sets
  `jobs` and `deadline_ms`, and every gate except `hygiene` must have `jobs: 1` and `deadline_ms: ''`, as T047 and
  contracts/ci.md state. The toolchain and fetch step names, the rust job (84 s, leg timeout 6 min) and `all` match.
- `tooling/speckit`: `story-suites.mjs` has the suites `node`, `contract`, `cargo` and `mission-shell`, and nothing for
  `apps/*` yet. Op 034 (#225) is not on `main`, and T031 is designed to stop phase 3 until it is. That is accepted (G1)
  and is not a finding. `test_pathspec` covers every red commit's paths. The node suite runs every tracked
  `*.test.mjs`.
- Routing: `route-implementer.mjs N` (run without `--record`) refuses no phase. Phase 2 routes to `rust-randy`. Phases
  1, 3 and 4 are `mixed` and phases 5, 6 and 7 are `unmatched`, so those six go to the default profile. Phase 7's paths
  include `.github/workflows/desktop-installers.yml`, taken from T106's first line (I9 below).

Resolution of the third analysis (7f69068: 0 critical, 0 high, 0 medium, 5 low):

- I3 (mnemonic wording): decided at the tasks gate (I3 a). It stands and is not raised again.
- G1 (operator record of the F1/O1 amendment and the 014 follow-up op): resolved. The tasks-gate row names A1 a and
  T1.
- U2 (op id missing): resolved. Op 034 (#225) is named in the spec Assumptions, R1, the plan's G1 and T031.
- I6 (the label "A1" in plan.md only): resolved. The operator's tasks-gate row uses "A1 a (F1/O1 deferrals)", so
  plan.md's label matches the decision record.
- I5 (`typecheck` and `typecheck:full` wording): still open, carried below.

The A1, T1, I3 a, D1–D6, F2, O1 and G1/G2/G4 decisions are applied consistently. No finding conflicts with a
constitution MUST.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I7 | Inconsistency | MEDIUM | tasks.md:364-372 (T047), 373-377 (T048); `scripts/gate-proof/gate-proof.test.mjs:1258-1262`; `.github/workflows/ci.yml:16-18, 78` | T047 adds the `desktop` job, its proof-leg matrix entry and the `all` need, and says `node --test scripts/gate-proof/gate-proof.test.mjs` passes. That test asserts that coverage over the real `ci.yml` and the active plant directories is empty (gate job ids == matrix gates == plant dirs, each gate step equal to its plant's `ciCommand`). `gates/plants/desktop/plant.json` only arrives in T048, so the test fails between T047 and T048. So does the hygiene gate, whose `pnpm test:scripts` runs `scripts/gate-proof`. | Move the `gate-proof.test.mjs` check from T047 to T048, or make T047 and T048 one commit. |
| U4 | Underspecification | MEDIUM | tasks.md:453-456 (T055, last clause), 518-519 (T064); data-model.md:21-23; spec.md:356-357 (Edge Cases); `crates/studio-core/src/facade.rs:216-264` | T055 issues stop-all "while an open is inside `Core::start` (… as soon as the pid-and-child scenario's pid file appears, before the open answers)". On `main`, `Core::start` is synchronous and only spawns the supervisor. Discovery, launch and the contract check run in the background after it returns. T064's open answers `opened` right after `Core::start`, so the stub's pid file appears only after the open has answered, and the test's precondition cannot be arranged. The spec edge case itself ("quit during the core's start-up … `stop()` still ends any process already started") is the state after `opened`, while the core is still `Starting`. | Reword T055 (and T064's "an open inside `Core::start`") to issue stop-all once the pid file appears, with the open already answered and the core still `Starting`, and to assert zero stub and child processes. Keep the session-lock case as an open that waits for the previous session's `stop()`. |
| C4 | Coverage | MEDIUM | tasks.md:692-698 (T093), 753-758 (T102); `package.json:35` (`test:scripts`); contracts/ci.md:72-86; tasks.md:316 (T036 `vitest.config.ts` over `test/`) | `apps/desktop/e2e/run.test.mjs` (the launcher's missing-tool and expected-test failures) and `apps/desktop/scripts/check-release-binary.test.mjs` (the release-binary check, R10) are run by no active CI gate. The `desktop` gate runs `pnpm --filter @ocelle/studio-desktop test`, the vitest project over `test/`. The hygiene gate's `test:scripts` is an explicit file list. Only the story runner's `node` suite runs these two files, so after the mission lands nothing guards the check that keeps `e2e-faults` out of release binaries until `desktop-bundle` returns. | Add `node --test apps/desktop/e2e/run.test.mjs apps/desktop/scripts/check-release-binary.test.mjs` to the `desktop` `ciCommand` (gate step and every plant alike, contracts/ci.md), or name them in `test:scripts`. |
| C5 | Coverage | MEDIUM | spec.md:572-573 (SC-006); tasks.md:152-155 (T014), 287-293 (T033), 782-784 (T108); `.github/workflows/ci.yml:94, 372-373` | SC-006 requires `Gate: rust` to stay within its documented budget. Only T014 measures the rust job and its leg, in phase 1. Phase 3 (T033) adds the whole Tauri tree to `Cargo.lock`, and both the rust job and its proof leg run `cargo fetch --locked` over the full lockfile. No later task re-measures them; T108 only runs the gate commands. | In T049 (or T108), re-measure the rust job and its leg after the Tauri crates land, and update `docs/ci.md` and the timeouts if they moved. |
| U5 | Underspecification | MEDIUM | tasks.md:629-632 (T083), 650-651 (T088); data-model.md "Web host"; contracts/ipc.md:92-112; spec.md:364-367 (Edge Cases); `packages/mission-shell/src/core/host.ts:38-40, 130-152` | `ShellHost.listRecentProjects()` returns `Promise<ProjectEntry[]>` and `listFolders()` returns `Promise<{ location, folders }>`. The shell turns only a throw, a rejection or a malformed answer into `{ ok: false }` (its listing error). The artifacts say the desktop host "decodes the listings (including `ok: false`)", but nowhere that the member must reject on a wire `{ ok: false }` or a decode failure. A host that answers `[]` shows the empty view, not the listing error that the corrupt-store and unreadable-location edge cases require. | State in data-model.md "Web host" and in T083/T088 that `listRecentProjects` and `listFolders` reject (or throw) on wire `{ ok: false }` and on a decode failure, and let T083 assert the rejection. |
| I5 | Inconsistency | LOW | plan.md:59-61 (Testing); contracts/ci.md:72-77 (`ciCommand` block "set in full in phase 3"), 112 (`plant_types_desktop` "Fails at" `typecheck`); tasks.md:730 (T100) | Carried over. Three places still name only `typecheck` for the `desktop` gate. From phase 5 the gate runs `typecheck:full` (contracts/ci.md:92-94, T090). This changes nothing that is built or tested. | Name `typecheck:full` from phase 5 in the plan's Testing line, the `ciCommand` block, the `plant_types_desktop` row and T100. |
| I9 | Inconsistency | LOW | tasks.md:777 (T106 first line); `tooling/speckit/bin/lib/phase-paths.mjs` (first-line paths); `tooling/speckit/governance/classes.json` (`security`: `.github/**`) | The phase paths come from task first lines, and T106's first line names `.github/workflows/desktop-installers.yml`, the file it confirms is not added. The profile is unaffected: phase 7 is `unmatched` (default profile) with or without that path. Two side effects remain. The route record lists a path the phase must not create. `review-plan.mjs` adds the `security` lens to phase 7 although no `.github/**` file changes; that is extra review, not missing review. | Reword T106's first line without the path (for example "Confirm the O1 boundary: the installer workflow, its vitest check and its cost text are absent") and name the files on the following line. |
| I10 | Inconsistency | LOW | spec.md:362-363 (Edge Cases, folder moved or deleted); research.md:366-374 (R13); contracts/ipc.md:94-97; `packages/mission-ui/src/elements/sk-projects-screen/sk-projects-screen.ts:245-248`, `src/logic/project-row.ts:61-62` | The spec says a moved or deleted recent project "is still listed; opening it starts no core, the host shows a native message". The listing sends it with `state: "unavailable"`, and mission-ui renders loading, error and unavailable entries as plain rows that cannot be opened. The native message is therefore reachable from the list only when the folder disappears between listing and opening, which R13's last sentence covers. | Add to the spec edge case (or R13) that the entry is listed as unavailable and not openable, and that the folder-missing message covers a folder that disappears after listing (and `openProject` by key). |
| U6 | Underspecification | LOW | tasks.md:782-784 (T108), phases 3, 5, 6 and 7; `package.json:12` (`lint`: `eslint . --max-warnings 0`); `eslint.config.mjs:92-131` | The active `eslint` gate lints every new `apps/desktop` `.ts` and `.mjs` file, and `.mjs` files get only a fixed list of Node globals. No task names that gate, and T108 runs only `rust` and `desktop`. `apps/desktop/dist/` (the output of `build:minimal`) is not in the ignore list, so a local lint run after a build also sees the built files. CI is unaffected, because its eslint job builds nothing. | Let each phase's evidence task (T050, T076, T091, T100, T108) also run `pnpm lint`, and note the `dist/` case, or add `apps/desktop/dist/**` to the ignores in a separate change. |
| U7 | Underspecification | LOW | plan.md:146 (Constitution Check II); research.md:375-379 (R13); contracts/ipc.md:110-112; `specs/021-constitution-ii-spec-kit-reader/spec.md:55, 239-242` (D3 (ii), FR-001a) | `valid` is an existence-only test of `.kittify/` and `kitty-specs/`, and the plan cites spec 021 D3 (ii) as the authority. That ruling covers only a `.specify/` or `.kittify/` marker. An existence check of `kitty-specs/` is not parsing, so principle II is not breached, but the cited ruling does not literally cover it. | Cite D3 (ii) for `.kittify/` and state that the `kitty-specs/` existence check rests on principle II's "parsing" wording, or ask the operator to confirm that D3 (ii) extends to it. |
| U8 | Underspecification | LOW | approvals.md:10 (drift-main row: "G3 a"); plan.md:125-137; tasks.md:10-12 | The drift-main approval records G1 a, G2 a, G3 a and G4 a. The plan's "Decisions at the drift-main gate" and the tasks header name only G1, G2 and G4, so the artifacts do not say what G3 decided or whether it needed a change. | Add G3 to plan.md "Decisions at the drift-main gate", even if only to say that it required no artifact change. |
| I11 | Inconsistency | LOW | research.md:111-115 (R4 "Transitive packages"); tasks.md:147-148 (T012); `docs/ci.md:28` (`supply-chain` gate), 83 (heading); root `Cargo.toml` comment | Two references are stale against `main`. R4 says "Cargo has no release-age setting … No automated check is added". On `main` the active `supply-chain` gate (`node scripts/supply-chain/check.mjs --online`) already checks every `Cargo.lock` crate against the 14-day rule, with exceptions in `.github/security-age-exceptions.json`. The manual age lists of T024 and T033 duplicate that gate without naming it. Second, T012 cites `docs/ci.md` "Gate proof", but the section is "The proof leg (specs/027)". | In R4, T024 and T033, name the `supply-chain` gate as the enforcement and keep the age list as evidence. In T012, cite "The proof leg (specs/027)". |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 tauri-app-registers-elements-mounts-desktop | Yes | T033, T036, T064, T081, T089, T090 | web entry typechecked by the active gate from phase 5 (`plant_entry_desktop`); running observation Deferred (F1) |
| FR-002 full-port-over-commands-and-channels | Yes | T042, T043, T062, T066, T079, T085, T090 | |
| FR-003 read-result-shapes | Yes | T055, T066, T079, T085 | `ReadOutcome` table checked against `client.rs` and `Core::gate` |
| FR-004 channel-carries-raw-changes | Yes | T054, T065, T079 | |
| FR-005 connection-state-follows-hint | Yes | T055, T079, T085 | |
| FR-006 ipc-payloads-pinned-both-sides | Yes | T032, T037, T038, T039, T042, T043, T048 | |
| FR-007 csp-and-exact-capabilities | Yes | T061, T062, T071, T074 | |
| FR-008 real-webview-e2e-on-linux-ci | Yes | T093 to T100 | Deferred (F1); dormant gate written now; launcher test in no active gate (C4) |
| FR-009 one-client-and-core-per-project | Yes | T055, T064, T081, T087 | start-up stop test wording (U4) |
| FR-010 history-push-replace | Yes | T082, T087 | follows 009's `change.replace`, fallback for no `change` |
| FR-011 reason-specific-degraded-copy | Yes | T080, T081, T086 | |
| FR-012 retry-native-menu-only | Yes | T055, T058, T069 | |
| FR-013 desktop-shellhost-members | Yes | T055, T056, T057, T058, T066, T067, T068, T082, T083, T088 | listing failure mapping (U5) |
| FR-014 about-licence-zoom-menu | Yes | T056, T058, T068, T069, T073 | built-bundle part Deferred (F1); mnemonic wording decided (I3 a) |
| FR-015 exit-paths-await-stop | Yes | T059, T060, T064, T070, T072 | |
| FR-016 job-object-pathext-exit-hook-proof | Yes | T017 to T019, T023 to T026, T029, T030, T034, T047, T059 | runtime on macOS/Windows recorded not run |
| FR-017 studio-core-cross-target-warning-free | Yes | T002, T008, T009, T010 | probe covers tests and examples; `claims.rs` parity kept |
| FR-018 workspace-check-out-of-studio-core | Yes | T003, T004, T011, T012 | crate `studio-workspace-check` (G2) |
| FR-019 default-members-no-test-binaries | Yes | T005, T007, T015, T028 | |
| FR-020 tauri-gate-decision | Yes | T010, T014, T046, T047, T048, T049 | T047/T048 order (I7) |
| FR-021 unsigned-installers-workflow | Yes | T073, T103, T104, T106 | Deferred (O1) |
| FR-022 readme-gates-and-limits | Yes | T013, T105 | |
| FR-023 shell-packages-unchanged | Yes | T107 | |
| FR-024 subscription-lifecycle | Yes | T020, T027, T054, T065, T079, T085 | `is_live` reached through `ContractClient::open_stream` |
| SC-001 nine-reads-five-changes-e2e | Yes | T096 | Deferred (F1) |
| SC-002 zero-outside-requests-and-csp | Yes | T061, T096 | CSP half active; webview half Deferred (F1) |
| SC-003 six-degraded-texts | Yes | T080, T097 | selection active; running-app part Deferred (F1) |
| SC-004 no-process-after-each-exit-path | Yes | T060 | |
| SC-005 three-unsigned-installers | Yes | T104, T106 | Deferred (O1) |
| SC-006 rust-gate-budget-and-cross-target | Yes | T010, T012, T014 | not re-measured after Tauri lands (C5) |
| SC-007 workspace-member-change-no-core-edit | Yes | T004, T005, T015 | |
| SC-008 ten-switches-one-process | Yes | T055, T098 | process half active; data part Deferred (F1) |
| SC-009 about-text-and-menu-tests | Yes | T056, T058 | |
| SC-010 stream-outcome-tests | Yes | T054, T055 | |
| SC-011 link-confirmation-seam | Yes | T056 | |

**Constrained-Field Coverage:**

d9835f2 changed data-model.md only in the "Web host" history bullet, which has no constrained field. The citations
are unchanged.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `SessionManager.id` | data-model.md:13 | T064 (test T055) | covered; consistent |
| `SessionManager.root` | data-model.md:14 | T064 (test T055) | covered; canonical and never logged in both |
| `SessionManager.core` | data-model.md:15 | T064 (test T055) | covered; consistent |
| `SessionManager.seq` | data-model.md:16 | T064 (test T055) | covered; consistent |
| `SessionManager.current_state` | data-model.md:17 | T064 (test T055) | covered; consistent |
| `SessionManager.subscriptions` | data-model.md:18 | T064 | covered |
| `SessionManager.connections` | data-model.md:19 | T064 | covered |
| `SubscriptionTask.epoch` | data-model.md:29, 48-49 | T065 (test T054) | covered; consistent |
| `SubscriptionTask.last_cursor` | data-model.md:29, 51 | T065 (test T054) | covered; consistent |
| `SubscriptionTask.backoff_step` | data-model.md:29, 47 | T065 (test T054) | covered; 250 ms to 5 s and the 30 s reset match |
| `SubscriptionTask.outage` | data-model.md:29 | T065 | covered |
| `DesktopClient.replaced` | data-model.md:61-62 | T085 (test T079) | covered; consistent |
| `DesktopClient.lastSeq` | data-model.md:58-59 | T085 (test T079) | covered; consistent |
| `DesktopClient.pendingUnsubscribe` | data-model.md:66-67 | T085 (test T079) | covered; consistent |
| `DesktopClient.expectedEpoch` | data-model.md:68-70 | T085 (test T079) | covered; consistent |
| `DesktopClient.lastDeliveredCursor` | data-model.md:66-69 | T085 (test T079) | covered; consistent |
| `RecentProjects.version` | data-model.md:88 | T067 (test T057) | covered; "version 1" matches |
| `RecentProjects.entries` | data-model.md:88-91 | T067 (tests T055, T057) | covered; "at most 10, newest first" matches |
| `LinkPrompt.host_ascii`, `LinkPrompt.url` | data-model.md:101 | T068 (test T056) | covered; consistent |
| `AboutText.name`, `.version`, `.licence`, `.notices_pointer`, `.third_party_fallback` | data-model.md:102-103 | T068 (test T056) | covered; `Apache-2.0` matches |
| `ExitCoordinator.exiting` | data-model.md:116 | T070 (test T059) | covered; consistent |
| `ExitCoordinator.stopped` | data-model.md:116 | T070 | covered |
| `NativeMenu` (zoom bound 0.5 to 3.0, Retry enabled rule) | data-model.md:105-112 | T069 (test T058) | section citation; data-model.md names no fields; values match R18 |

**Constitution Alignment Issues:** none. Notes for the operator:

- Principle II: `valid` checks only that `.kittify/` and `kitty-specs/` exist and parses nothing (contracts/ipc.md
  110-112), so it is not a conflict. Only the citation's scope is imprecise (U7).
- Principle VI: the new crate is `studio-workspace-check` (G2) and the package is `@ocelle/studio-desktop`, so both are
  consistent.
- Principle VIII: G1 is recorded with the operator's id in approvals.md; G3's content is not stated in the artifacts
  (U8). The deferred criteria stay in the T100, T105 and T108 not-run records.
- Quality gates: `desktop-e2e` and `desktop-bundle` stay dormant and never count as coverage. Two node tests have no
  active gate (C4), and the active `eslint` gate is not named (U6).

**Unmapped Tasks:** none. Preconditions (T001, T016, T031, T051, T077, T092, T101) and evidence tasks (T015, T030,
T050, T076, T091, T100, T108) serve the stories of their phases.

**Metrics:**

- Total requirements: 35 (24 FR, 11 SC; every SC needs buildable work)
- Total tasks: 108 (T001 to T108)
- Coverage: 100% (35 of 35 requirements with at least one task; the deferred criteria are covered through the
  operator-approved F1/O1 record, A1 a)
- Ambiguity count: 0
- Duplication count: 0
- Critical issues count: 0

**Checks not run:** the pnpm hygiene gate (`npm run hygiene`) was not run, because `node_modules` is absent in this
checkout. I also tried a `studio-core` library cross-target check (`cargo check --frozen --target …`) to see whether
the cfg gates of T009 cover `src/`. It did not run: the locked crates are not in the local cache and `--frozen` cannot
download them, so the T002 probe remains the only evidence. Op 034's legs (T031) and the T089 typecheck probe are
implementation steps and were not run. `route-implementer.mjs` was run for phases 1 to 7 without `--record`, so it
wrote nothing.

### Next Actions

- There are no CRITICAL or HIGH issues. `/speckit-implement` can start phases 1 and 2 now. Phase 3 stays blocked by
  T031 until op 034 (#225) is on `origin/main` and in this branch (G1).
- Before the phase each one touches, fix the five MEDIUM findings in tasks.md (data-model.md for U5): I7 and C5
  (phase 3), U4 and U5 (phases 4 and 5), C4 (phases 6 and 7). Each is a wording or ordering change, and none needs an
  operator decision.
- Optional clean-up: I5, I9, I10, I11, U6 and U7. U8 needs the G3 decision text, which only the operator's record can
  supply.
- Suggested commands: edit tasks.md (I7, U4, C4, C5, U5, I9, U6, I11), data-model.md (U5), plan.md (I5, U8),
  contracts/ci.md (I5, C4), research.md (I11, U7) and spec.md Edge Cases (I10, an amendment only if the operator
  allows it). Then re-run `/speckit-squad-analyze`.
