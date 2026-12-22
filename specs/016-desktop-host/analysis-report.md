---
analyzed_at: 2026-12-22T01:46:07Z
input_digest: sha256:7e33e0ca17c6cf957cbbe68e7f4a29ef7049e364d7c1eb6dabc5610a60c4b9fd
critical: 0
high: 0
medium: 0
low: 5
coverage: 100
---

## Specification Analysis Report

Feature `specs/016-desktop-host`, analysed at 5d35066. Inputs: spec.md (plan-gate amendments D1, D2, D4, D5, D6 and
the F1/O1 deferral), plan.md, research.md (R1 to R22), data-model.md, contracts/ipc.md, contracts/rust-api.md,
contracts/ci.md, quickstart.md, tasks.md (T001 to T108) and `.specify/memory/constitution.md`. Also read for the U3
check: `gates/dormant.json`, `docs/ci.md` ("Gate structure" and "Dormant gates"), `gates/plants/mission-shell/plant.json`
(plant format) and `packages/mission-shell/src/shell.ts`, `ui/mount.ts`, `core/routes.ts`. `.specify/extensions.yml`
parses and registers no `before_analyze` or `after_analyze` hook.

This is the third analysis. The second one (a51dd16: 0 critical, 0 high, 1 medium, 7 low, 100%) is resolved as
follows:

- I1 (MEDIUM): resolved. FR-014 (spec.md:486-490) and the US5 independent test (spec.md:229-235) carry the F1 mark;
  R12 now asserts against `tauri.conf.json`'s resource list and the repository files and defers the built-bundle
  check (research.md:336-341), matching R22 and T056.
- I2: resolved. plan.md's F1 bullet and R22 attribute SC-005 to O1; plan.md:85-87 names the F1/O1 deferral among the
  amendments; data-model.md "Installer artifact" carries the O1 note.
- U1: resolved. T055 names one expected outcome for a non-project folder (no scenario, so the stub's default
  examples, `opened` and `{ ok: true, value }`), and routes a real service's refusal through the
  `refusal` row of contracts/ipc.md's mapping. The stub serves a route's default example when nothing is selected
  (`crates/kitty-stub/src/lib.rs`), so the expectation holds.
- U3: resolved (see "U3 consistency" below).
- I4: resolved. R12 and R18 refer to quickstart §7.
- I3, G1 and U2: carried over unchanged, left on purpose for the tasks gate.

The F1/O1 deferrals are operator-approved and count as covered by that record, not as gaps.

### U3 consistency (FR-001's web entry under an active gate)

Checked across every artifact that names `typecheck`, `typecheck:full` or `src/main.ts`:

- contracts/ci.md:72-80: phase 5 replaces `typecheck` by `typecheck:full` in the `desktop` gate's `ciCommand`, in the
  gate step and every plant alike; the ambient `*.svelte` declaration is `apps/desktop/src/svelte-modules.d.ts`. The
  plant table adds `plant_entry_desktop` and moves `plant_port_desktop` to `typecheck:full`; there are now 12 plant
  rows, and the budget text says "twelve planted runs". Consistent.
- research R2 (research.md:52-60): `typecheck` in phases 3 and 4, `typecheck:full` from phase 5; the probe and the
  stop-for-the-operator rule. Consistent with contracts/ci.md and T089.
- plan.md:279-281 (phase 5): typechecked by the active gate, which switches in this phase; both plants named.
  Consistent.
- quickstart.md §5 (lines 64, 72): runs `typecheck:full` and states the one tolerated diagnostic class. Consistent.
- tasks.md: the phase-5 independent test runs `typecheck:full` (547); T089 adds `svelte-modules.d.ts`, runs the probe,
  records it in `reviews/phase-5/evidence.md`, and stops for the operator on any other diagnostic outside
  `apps/desktop` without choosing a remedy (612-621); T090 switches the `ciCommand` in `ci.yml` and in every
  `plant.json` entry together and adds both plants with overlay sources (622-630); T091 records the probe and the
  `typecheck:full` run (631-632). Consistent, and T090 depends on T089, so a failed probe stops before the switch.
- `gates/dormant.json`: no conflict. The dormant `typecheck` gate is the workspace-wide one, dormant because two
  `mission-ui` tests import a removed `@spec-kitty/elements` file. The desktop script checks `apps/desktop` sources
  only, follows imports into `mission-shell` and `mission-ui`, and tolerates nothing but an unresolved `@spec-kitty/*`
  module inside `packages/mission-ui` (the tolerance already in force since phase 3 for the type-only imports). It does
  not claim `mission-ui` coverage and does not touch the dormant list; the dormant `desktop-bundle` gate keeps
  `typecheck:full` as its first step (contracts/ci.md:138, T104).
- Plant rules (`docs/ci.md`: one `id: gate` step whose `run` equals the plant's `ciCommand`; every plant fails with
  its text on the proof leg): T090 changes the gate step and every plant entry in one task, and the new path is proven
  by `plant_entry_desktop`. `ShellMode` (`'desktop' | 'dashboard'`, `core/routes.ts`) is exported from
  `@moes-media/mission-shell/shell`, so the plant's failure is expressible. Consistent.
- Residual wording only: I5 below.

No finding conflicts with a constitution MUST.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I3 | Inconsistency | LOW | spec.md:475-490 (FR-014), 545 (Native menu entity), 579 (SC-009); research.md R18; tasks.md:440 (T058), 814-817 (Notes "Mnemonics") | Carried over and intentionally left for the tasks gate. The spec says every menu item has a mnemonic; macOS menus have none. R18, T058 and T069 give mnemonics on Linux and Windows only, the only feasible behaviour, and the tasks Note records the gap. | At the tasks gate, record "a mnemonic where the OS supports one (Linux, Windows)" as a wording amendment, or keep the Note as the record. |
| G1 | Underspecification | LOW | approvals.md:7-8; spec.md:31-40 (F1/O1 amendment); spec Assumptions (014); research.md R1 | Carried over and intentionally left for the tasks gate. Principle VIII judges acceptance on operator decisions with the operator's id. The F1/O1 amendment and the 014 follow-up-op prerequisite are recorded as "relayed by orchestrator", not yet in approvals.md; the plan row (91934d4) names only D1, D2, D4, D5 and D6. Pending, not a violation. | The tasks-gate note (`record-gate.sh`) should name the F1/O1 amendment and the 014 follow-up-op prerequisite. |
| U2 | Underspecification | LOW | tasks.md:16-18 (Prerequisites), 236 (T031); research.md R1 | Carried over and intentionally left for the tasks gate. The follow-up op to 014 is described by behaviour only, with no op id or issue number yet. T031 verifies the behaviour, which is enough to stop correctly. | Add the op's id or issue number to the Prerequisites and T031 once it exists. |
| I5 | Inconsistency | LOW | plan.md:59-60 (Technical Context, Testing); contracts/ci.md:54-60 (`ciCommand` block), 94 (`plant_types_desktop` row); tasks.md:691 (T100) | After the U3 change, three places still name only `typecheck` for the `desktop` gate: the plan's Testing line ("`tsc --noEmit` (`typecheck`) over `src`, `test` and `e2e`"); the `ciCommand` block "set in full in phase 3", which shows `typecheck` with the phase-5 switch stated only in the bullet below it; and the `plant_types_desktop` row, whose "Fails at" is `typecheck` although from phase 5 the plant runs under `typecheck:full`. T100 (phase 6) confirms that `typecheck` covers `e2e/`, while the gate then runs `typecheck:full`. None changes what is built or tested: the bullet and T090 are explicit, and both scripts cover `e2e/`. | Name `typecheck:full` from phase 5 in plan.md's Testing line, mark the `ciCommand` block "(phases 3–4; `typecheck:full` from phase 5)", write "`typecheck` (`typecheck:full` from phase 5)" in the `plant_types_desktop` row, and let T100 confirm `typecheck:full`. |
| I6 | Inconsistency | LOW | plan.md:85-87; spec.md:31-40 | plan.md labels the F1/O1 deferral "amendment A1". The spec, research R22, data-model.md and tasks.md call it "plan-gate amendment F1" or "O1" and never use "A1". It is the same decision under two names. | Either drop "A1" from plan.md ("the F1/O1 deferral") or add the label to the spec amendment paragraph, so the tasks-gate note can cite one name. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 tauri-app-registers-elements-mounts-desktop | Yes | T033, T036, T064, T081, T089, T090 | web entry typechecked by the active gate from phase 5, plant `plant_entry_desktop`; running observation is US1-1 (Deferred F1) |
| FR-002 full-port-over-commands-and-channels | Yes | T042, T043, T062, T066, T079, T085, T090 | port plant at `typecheck:full` |
| FR-003 read-result-shapes | Yes | T055, T066, T079, T085 | |
| FR-004 channel-carries-raw-changes | Yes | T054, T065, T079 | |
| FR-005 connection-state-follows-hint | Yes | T055, T079, T085 | |
| FR-006 ipc-payloads-pinned-both-sides | Yes | T032, T037, T038, T039, T042, T043, T048 | |
| FR-007 csp-and-exact-capabilities | Yes | T061, T062, T071, T074 | |
| FR-008 real-webview-e2e-on-linux-ci | Yes | T093 to T100 | Deferred (F1); dormant gate written now |
| FR-009 one-client-and-core-per-project | Yes | T055, T064, T081, T087 | |
| FR-010 history-push-replace | Yes | T082, T087 | |
| FR-011 reason-specific-degraded-copy | Yes | T080, T081, T086 | |
| FR-012 retry-native-menu-only | Yes | T055, T058, T069 | |
| FR-013 desktop-shellhost-members | Yes | T055, T056, T057, T058, T066, T067, T068, T082, T083, T088 | |
| FR-014 about-licence-zoom-menu | Yes | T056, T058, T068, T069, T073 | built-bundle part Deferred (F1), marked; mnemonic wording (I3) |
| FR-015 exit-paths-await-stop | Yes | T059, T060, T064, T070, T072 | |
| FR-016 job-object-pathext-exit-hook-proof | Yes | T017 to T019, T023 to T026, T029, T030, T034, T047, T059 | runtime on macOS/Windows recorded not run |
| FR-017 studio-core-cross-target-warning-free | Yes | T002, T008, T009, T010 | |
| FR-018 workspace-check-out-of-studio-core | Yes | T003, T004, T011, T012 | |
| FR-019 default-members-no-test-binaries | Yes | T005, T007, T015, T028 | |
| FR-020 tauri-gate-decision | Yes | T010, T014, T046, T047, T049 | |
| FR-021 unsigned-installers-workflow | Yes | T073, T103, T104, T106 | Deferred (O1) |
| FR-022 readme-gates-and-limits | Yes | T013, T105 | |
| FR-023 shell-packages-unchanged | Yes | T107 | |
| FR-024 subscription-lifecycle | Yes | T020, T027, T054, T065, T079, T085 | |
| SC-001 nine-reads-five-changes-e2e | Yes | T096 | Deferred (F1) |
| SC-002 zero-outside-requests-and-csp | Yes | T061, T096 | CSP half active; webview half Deferred (F1) |
| SC-003 six-degraded-texts | Yes | T080, T097 | selection active; running-app part Deferred (F1) |
| SC-004 no-process-after-each-exit-path | Yes | T060 | |
| SC-005 three-unsigned-installers | Yes | T104, T106 | Deferred (O1) |
| SC-006 rust-gate-budget-and-cross-target | Yes | T010, T012, T014 | |
| SC-007 workspace-member-change-no-core-edit | Yes | T004, T005, T015 | |
| SC-008 ten-switches-one-process | Yes | T055, T098 | process half active; data part Deferred (F1) |
| SC-009 about-text-and-menu-tests | Yes | T056, T058 | |
| SC-010 stream-outcome-tests | Yes | T054, T055 | |
| SC-011 link-confirmation-seam | Yes | T056 | |

**Constrained-Field Coverage:**

Unchanged by 5d35066 (data-model.md changed only in "Installer artifact", which has no constrained fields).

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
| `RecentProjects.version` | data-model.md:87 | T067 (test T057) | covered; "version 1" matches |
| `RecentProjects.entries` | data-model.md:87-90 | T067 (tests T055, T057) | covered; "at most 10, newest first" matches |
| `LinkPrompt.host_ascii`, `LinkPrompt.url` | data-model.md:100 | T068 (test T056) | covered; consistent |
| `AboutText.name`, `.version`, `.licence`, `.notices_pointer`, `.third_party_fallback` | data-model.md:101-102 | T068 (test T056) | covered; `Apache-2.0` matches |
| `ExitCoordinator.exiting` | data-model.md:115 | T070 (test T059) | covered; consistent |
| `ExitCoordinator.stopped` | data-model.md:115 | T070 | covered |
| `NativeMenu` (zoom bound 0.5 to 3.0, Retry enabled rule) | data-model.md:104-111 | T069 (test T058) | section citation; data-model.md names no fields; values match R18 |

**Constitution Alignment Issues:** none. Notes for the operator's tasks gate:

- Principle VIII (operator decisions with the operator's id): G1. The tasks-gate row should name the F1/O1 amendment
  and the 014 follow-up-op prerequisite.
- Principle VIII (a check that did not run is reported as not run): T089's probe records its result, and a failure
  stops for the operator instead of passing; the deferred criteria stay in the T100/T105/T108 not-run records.
- Principle IX (quality standards not relaxed without operator approval): the U3 change tightens the active gate. The
  tolerated diagnostic class is the one already in force since phase 3, and any other diagnostic goes to the
  operator (T089).
- Quality gates: `desktop-e2e` and `desktop-bundle` stay dormant and never count as coverage; the new
  `typecheck:full` step is proven by `plant_entry_desktop`.

**Unmapped Tasks:** none. Preconditions (T001, T016, T031, T051, T077, T092, T101) and evidence tasks (T015, T030,
T050, T076, T091, T100, T108) serve the stories of their phases.

**Metrics:**

- Total requirements: 35 (24 FR, 11 SC; every SC needs buildable work)
- Total tasks: 108 (T001 to T108)
- Coverage: 100% (35 of 35 requirements with at least one task; deferred criteria count through the operator-approved
  F1/O1 record)
- Ambiguity count: 0
- Duplication count: 0
- Critical issues count: 0

**Checks not run:** the pnpm hygiene gate (`npm run hygiene`) was not run because `node_modules` is absent in this
checkout. The T089 typecheck probe is a phase-5 implementation step and was not run here. This report is
documentation only.

### Next Actions

- No CRITICAL, HIGH or MEDIUM issue. The tasks gate can proceed, and `/speckit-implement` may start once its
  prerequisites (005, 006, 014 on `origin/main`; the 014 follow-up op before phase 3) are met.
- At the tasks gate: decide the mnemonic wording (I3); name the F1/O1 amendment and the 014 follow-up-op prerequisite
  in the gate note (G1); add the op id when it exists (U2).
- Optional editorial clean-up: finish the `typecheck` to `typecheck:full` wording in plan.md, contracts/ci.md and T100
  (I5); use one name for the F1/O1 deferral (I6). Neither changes what the gates run.
- Suggested commands: edit plan.md, contracts/ci.md and tasks.md for I5 and I6 if wanted, then re-run
  `/speckit-squad-analyze`.
