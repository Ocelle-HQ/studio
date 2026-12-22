---
analyzed_at: 2026-12-22T01:28:40Z
input_digest: sha256:54499feec59487ebcb3e3d6ce74d25f1f437559097df10fd4fd364e238b4f5bf
critical: 0
high: 6
medium: 5
low: 7
coverage: 97.1
---

## Specification Analysis Report

Feature `specs/016-desktop-host`. Inputs: spec.md (with its plan-gate amendments D1, D2, D4, D5, D6), plan.md
(decisions F1, F2, D1 to D6, O1), research.md (R1 to R22), data-model.md, contracts/ipc.md, contracts/rust-api.md,
contracts/ci.md, quickstart.md, tasks.md (T001 to T108) and `.specify/memory/constitution.md`. `.specify/extensions.yml`
parses, and it registers no `before_analyze` or `after_analyze` hook. This is the first analysis of this feature.

No finding conflicts with a constitution MUST. The two HIGH inconsistencies (I1, I2) come from operator decisions
F1 and O1 at the plan gate. Those decisions are deliberate, but the spec's MUST requirements were not amended to
match them. The constitution keeps them visible: a check that did not run is reported as not run. The tasks already
do that (T100, T105, T108).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | HIGH | spec.md:300-304 (US7-4), 500-505 (FR-021), 544-545 (SC-005); plan.md:116-120 (O1); tasks.md:662-664 (T106) | FR-021 says a CI workflow MUST build three unsigned installers, run on the named triggers and have its cost stated in `docs/ci.md`. SC-005 says one CI run produces all three. Plan decision O1 moves the workflow, its vitest check and the cost text to a later pull request, and T106 confirms they are absent. No task produces an installer, so SC-005 has zero coverage. The spec's plan-gate amendments list D1, D2, D4, D5 and D6, but not O1, so FR-021 and SC-005 still bind this mission. | Before `/speckit-implement`, have the operator either record O1 as a spec amendment (FR-021, US7-4 and SC-005 scoped to the `desktop-bundle` re-activation pull request) or accept at the tasks gate that this mission cannot meet FR-021 or SC-005. |
| I2 | Inconsistency | HIGH | spec.md:407-414 (FR-008), 532-541 (SC-001, SC-002, SC-003), 550-551 (SC-008), 60-79 (US1-1, US1-2, US1-6); plan.md:86-93 (F1); research.md:482-490 (R22); tasks.md:573-624 (phase 6) | FR-008 says the adapter MUST be tested end to end on Linux CI with the real webview. Under F1, that run and the bundle are dormant gates until #9 to #14 land. So SC-001, half of SC-002, the running-app half of SC-003, the data half of SC-008, US1-1, US1-2, US1-6 and US5-2's built-bundle check all end this mission as not run. The tasks record that correctly (T100, T105), but the spec still states these as MUST and as measurable outcomes of this mission, and F1 is not among its amendments. | Record F1 as a spec amendment (each affected FR or SC marked "deferred to the `desktop-e2e` / `desktop-bundle` re-activation"), or have the operator accept the R22 list explicitly at the tasks gate, so acceptance is not judged against criteria that cannot run. |
| U1 | Underspecification | HIGH | tasks.md:15-17, 224-228 (T031), 709-718 (Notes "Story runner coverage"); tooling/speckit/bin/story-test.sh:7-13 | The story runner has two suites: `node` (only `*.test.mjs`) and `cargo test --workspace`. It runs no `apps/desktop/test/*.test.ts` file. From phase 3 on, it would also compile `studio-desktop` without the webkit2gtk packages or a built `frontendDist`. So `red.sh` and `tdd-check.sh` cannot record the red and green steps of phases 3 and 5, and T031 stops the mission until a governance-security change to `tooling/speckit/` reaches `main`. No task, op or issue owns that change. Phases 3 to 7 (77 of 108 tasks) depend on it. | Have the operator decide the route before implementation starts, for example a separate governance-security op that adds an `apps/desktop` suite (vitest Node project, `build:minimal` before cargo, `xvfb-run`). Name its issue or op in tasks.md Notes and in T031. |
| C1 | Coverage | HIGH | data-model.md:52-69 ("DesktopClient"); tasks.md:517-525 (T079), 552-553 (T085) | The constrained fields of `DesktopClient` have no implementing-task citation in `Entity.field` form. `DesktopClient.replaced` is cited only by the test task T079. `DesktopClient.lastSeq` (forward only for a greater seq and a different state), `pendingUnsubscribe`, `expectedEpoch` (drop below, set to epoch + 1 after a reset), `lastDeliveredCursor` and the initial `connection.state` (`connecting`) are not cited at all. T085 cites only the section ("data-model.md "DesktopClient""). | In T085, cite `DesktopClient.replaced`, `DesktopClient.lastSeq`, `DesktopClient.pendingUnsubscribe`, `DesktopClient.expectedEpoch` and `DesktopClient.lastDeliveredCursor` with the rules they implement. |
| C2 | Coverage | HIGH | data-model.md:98-100 (`LinkPrompt`, `AboutText`); tasks.md:388-397 (T056), 456-459 (T068) | `LinkPrompt.host_ascii`, `LinkPrompt.url`, `AboutText.version`, `AboutText.licence` (`"Apache-2.0"`), `AboutText.notices_pointer` and `AboutText.third_party_fallback` are cited only in the test task T056. The implementing task T068 says "`LinkPrompt`" and "`AboutText` per D6" (generic). `AboutText.name` is cited nowhere. | In T068, cite each `LinkPrompt.*` and `AboutText.*` field (including `AboutText.name`) with data-model.md "NativeUi seam". |
| C3 | Coverage | HIGH | data-model.md:14 (`SessionManager.root`: canonical path, never logged); tasks.md:437-443 (T064) | T064 cites `SessionManager.id`, `.seq`, `.current_state`, `.core`, `.subscriptions` and `.connections`, but not `.root`. `.root` carries a validation rule (canonical form) and a hygiene rule (never logged, constitution VII). No task or test cites it. | Add `SessionManager.root` (canonical, never logged) to T064, and give T055 an assertion that the root is canonical. |
| U2 | Underspecification | MEDIUM | tasks.md:12-14, 69-72 (T001) | T001 says "Merge `main` into this branch". In this checkout, local `main` (ed2db7f) is 38 commits behind `origin/main` (512e97a). As last fetched, neither of them has mission 005 or 006: `crates/` still holds `kitty-core` and `kitty-stub`, and only `specs/011-*` is under `specs/`. Merging a stale local `main` would make T001 stop, or test the wrong base. | Write T001 as `git fetch origin` then merge `origin/main`, and record the merged SHA in the phase-1 evidence. |
| I3 | Inconsistency | MEDIUM | tasks.md:12-14, 69-72 (T001), 593 (T093); spec.md:565-569 (Assumptions); research.md:9-16 (R1) | tasks.md adds mission 014 (story-test TypeScript suites, "a build failure of the final tests on base counts as red") as a hard prerequisite, and T093's red fallback relies on it. spec.md Assumptions and research R1 list 005, 006 and 009 only. | Add 014 to research R1 and the spec's Assumptions (or to plan.md Technical Context), with its effect on phases 3, 5 and 6. |
| I4 | Inconsistency | MEDIUM | plan.md:233-234 (phase 1), 247-248 (phase 3); research.md:379; tasks.md:94-96 (T006), 241-242 (T032), 719-725 (Notes) | The plan and R15 define phase 1's red commit as "the new `Gate: rust` command with the failing cross-target checks", and phase 3's as the hand-written fixtures. tasks.md replaces both: phase 1's red commit is the workspace-check tests, with the cross-target failures recorded only by the probe (T002), and phase 3's red commit is both sides' fixture tests. The Notes explain the change (neither original commit is under `test_pathspec`), but plan.md and research.md were not updated. | Update plan.md phases 1 and 3 and R15 to the tasks' red definitions, so the phase reviews judge red evidence against one text. |
| E1 | Coverage | MEDIUM | spec.md:316-318, 318, 327-328, 338, 339-340 (Edge Cases); tasks.md:376-387 (T055), 411-414 (T059) | No task covers these spec edge cases: a folder that is not a Spec Kitty project; the same project opened twice in a row (no second process); an unsubscribe making the native side close the upstream stream; the window closed while a folder dialog, the link confirmation or About is open (clean-up still runs); quit during the core's start-up (`stop()` ends any process already started). | Add cases to T055 (same project twice; a non-project folder over the stub), T054 (`studio_unsubscribe` closes the stream task and its upstream) and T059 (exit with a pending `NativeUi` call; exit during `Core::start`). |
| A1 | Ambiguity | MEDIUM | spec.md:104-106 (US2 independent test), 539-541 (SC-003); tasks.md:608-610 (T097) | "The app stays responsive" / "still responsive" has no measurable check, and T097 carries the phrase over unchanged. | Define it in T097, for example: after the banner shows, a read issued through the shell resolves and a menu action completes within a stated bound. |
| I5 | Inconsistency | LOW | data-model.md:21-24; research.md:329-332 (R13); tasks.md:440-442 (T064) | data-model.md stores `getProject` only "on each transition to `connected`". R13 and T064 also store every `studio_read` of `getProject` that answers 200. Nothing contradicts, but data-model.md is incomplete. | Add the second storage rule to data-model.md "SessionManager and ProjectSession". |
| I6 | Inconsistency | LOW | spec.md:464-465 (FR-014), 523-525 (Key Entities), 555 (SC-009); research.md:423-428 (R18); tasks.md:404-405 (T058) | The spec says every menu item has a mnemonic. R18 and T058 give mnemonics on Linux and Windows only, because macOS menus have none. | Qualify FR-014 and the Key Entity as "a mnemonic where the OS supports one (Linux, Windows)". |
| U3 | Underspecification | LOW | tasks.md:665-666 (T107) | `<phase-1 base>` is a placeholder. | Use `$(cat specs/016-desktop-host/reviews/phase-1/base.sha)`. |
| I7 | Inconsistency | LOW | tasks.md:467-470 (T071), 476-477 (T073 [P]), 694 | T073 is marked [P] and both T071 and T073 edit `apps/desktop/src-tauri/tauri.conf.json`, which contradicts the [P] rule ("different files"). | Drop [P] from T073, or order it after T071. |
| U4 | Underspecification | LOW | tasks.md:108-111 (T010); spec.md:296, 498-499 (US7-2, FR-020) | From phase 1 until the `desktop` gate lands in phase 3 (T047), `Gate: rust` runs `--exclude studio-desktop`, so the placeholder desktop crate is compiled, linted and tested by no gate. The crate is empty and the interval is internal to the branch. | Accept the interval explicitly in the T010 text, or keep `studio-desktop` in `Gate: rust` until T047. |
| U5 | Underspecification | LOW | tasks.md:471-475 (T072), 600-602 (T095); research.md:482-490 (R22) | `STUDIO_DESKTOP_E2E_FAULT=supervisor-panic` (T072) and the resource-timing initialization script (T095) are run only by the dormant e2e. Clippy covers them, but no active test fails if they break, and neither is in R22's not-run list. | Add a `session.rs` case over the panicking `Discovery` hook, or list both in R22 and the phase-6 not-run record. |
| I8 | Inconsistency | LOW | spec.md:229-230; data-model.md:97-99; research.md:428 | The same artefact goes by "Licence" (menu label, `AboutText.licence`), `License` (`BundledFile::License`) and `LICENSE` (file). | Keep the file name, and pick one spelling for code identifiers and labels. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 tauri-app-registers-elements-mounts-desktop | Yes | T033, T036, T064, T089 | `main.ts` built only by dormant gates (F1) |
| FR-002 full-port-over-commands-and-channels | Yes | T042, T043, T062, T066, T079, T085 | no-event-emit check T062 |
| FR-003 read-result-shapes | Yes | T055, T066, T079, T085 | 16 MiB body round-trip in T055 |
| FR-004 channel-carries-raw-changes | Yes | T054, T065, T079 | |
| FR-005 connection-state-follows-hint | Yes | T055, T079, T085 | |
| FR-006 ipc-payloads-pinned-both-sides | Yes | T032, T037, T038, T039, T042, T043, T048 | |
| FR-007 csp-and-exact-capabilities | Yes | T061, T062, T071, T074 | |
| FR-008 real-webview-e2e-on-linux-ci | Yes | T093 to T100 | dormant gate, not run (I2) |
| FR-009 one-client-and-core-per-project | Yes | T055, T064, T081, T087 | |
| FR-010 history-push-replace | Yes | T082, T087 | |
| FR-011 reason-specific-degraded-copy | Yes | T080, T081, T086 | |
| FR-012 retry-native-menu-only | Yes | T055, T058, T069 | |
| FR-013 desktop-shellhost-members | Yes | T055, T056, T057, T058, T066, T067, T068, T082, T083, T088 | |
| FR-014 about-licence-zoom-menu | Yes | T056, T058, T068, T069, T073 | mnemonic wording (I6) |
| FR-015 exit-paths-await-stop | Yes | T059, T060, T070, T072 | |
| FR-016 job-object-pathext-exit-hook-proof | Yes | T017 to T019, T023 to T026, T029, T030, T034, T047, T059 | runtime not run in CI, recorded |
| FR-017 studio-core-cross-target-warning-free | Yes | T002, T008, T009, T010 | |
| FR-018 workspace-check-out-of-studio-core | Yes | T003, T004, T011, T012 | |
| FR-019 default-members-no-test-binaries | Yes | T005, T007, T015 | |
| FR-020 tauri-gate-decision | Yes | T010, T014, T046, T047, T049 | interval in phases 1 to 2 (U4) |
| FR-021 unsigned-installers-workflow | Partial | T073, T103, T104, T106 | workflow deferred by O1 (I1) |
| FR-022 readme-gates-and-limits | Yes | T013, T105 | |
| FR-023 shell-packages-unchanged | Yes | T107 | |
| FR-024 subscription-lifecycle | Yes | T020, T027, T054, T065, T079, T085 | |
| SC-001 nine-reads-five-changes-e2e | Yes | T096 | dormant, not run (I2) |
| SC-002 zero-outside-requests-and-csp | Yes | T061, T096 | CSP half active; request half dormant |
| SC-003 six-degraded-texts | Yes | T080, T097 | running half dormant; "responsive" (A1) |
| SC-004 no-process-after-each-exit-path | Yes | T060 | |
| SC-005 three-unsigned-installers | No | none | deferred by O1 (I1) |
| SC-006 rust-gate-budget-and-cross-target | Yes | T010, T012, T014 | |
| SC-007 workspace-member-change-no-core-edit | Yes | T004, T005, T015 | |
| SC-008 ten-switches-one-process | Yes | T055, T098 | data half dormant |
| SC-009 about-text-and-menu-tests | Yes | T056, T058 | |
| SC-010 stream-outcome-tests | Yes | T054, T055 | |
| SC-011 link-confirmation-seam | Yes | T056 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `SessionManager.id` | data-model.md:13 | T064 (test T055) | covered; consistent |
| `SessionManager.root` | data-model.md:14 | none | uncited (C3) |
| `SessionManager.core` | data-model.md:15 | T064 (test T055) | covered; consistent |
| `SessionManager.seq` | data-model.md:16 | T064 (test T055) | covered; consistent |
| `SessionManager.current_state` | data-model.md:17 | T064 (test T055) | covered; consistent |
| `SessionManager.subscriptions` | data-model.md:18 | T064 | covered |
| `SessionManager.connections` | data-model.md:19 | T064 | covered |
| `SubscriptionTask.epoch` | data-model.md:28, 47-48 | T065 (test T054) | covered; consistent |
| `SubscriptionTask.last_cursor` | data-model.md:28, 50 | T065 (test T054) | covered; consistent |
| `SubscriptionTask.backoff_step` | data-model.md:28, 46 | T065 (test T054) | covered; T054 states 250 ms to 5 s and the 30 s reset, matching |
| `SubscriptionTask.outage` | data-model.md:28 | T065 | covered |
| `DesktopClient.replaced` | data-model.md:60-61 | none (test T079 only) | test-only citation (C1) |
| `DesktopClient.lastSeq` | data-model.md:57-58 | none | uncited (C1); T079 prose matches |
| `DesktopClient.pendingUnsubscribe`, `.expectedEpoch`, `.lastDeliveredCursor` | data-model.md:64-69 | none | uncited (C1); T079 prose matches |
| `RecentProjects.version` | data-model.md:86 | T067 (test T057) | covered; "version 1" matches |
| `RecentProjects.entries` | data-model.md:86-89 | T067 (tests T055, T057) | covered; "at most 10, newest first" matches |
| `LinkPrompt.host_ascii`, `LinkPrompt.url` | data-model.md:98 | none (test T056 only) | test-only citation (C2) |
| `AboutText.version`, `.licence`, `.notices_pointer`, `.third_party_fallback` | data-model.md:99-100 | none (test T056 only) | test-only citation (C2); `Apache-2.0` matches |
| `AboutText.name` | data-model.md:99 | none | uncited (C2) |
| `ExitCoordinator.exiting` | data-model.md:113 | T070 (test T059) | covered; consistent |
| `ExitCoordinator.stopped` | data-model.md:113 | T070 | covered |
| `NativeMenu` (zoom bound 0.5 to 3.0, Retry enabled rule) | data-model.md:102-109 | T069 (test T058) | section citation, no field names in data-model.md; T058's 1.1x step, 0.5 to 3.0 bound and Actual Size 1.0 match R18 |

**Constitution Alignment Issues:** none. Two notes for the operator's tasks gate:

- Principle VIII: the red-test evidence for phases 3 and 5 depends on story-runner coverage that is not on `main` (U1). The tasks stop instead of claiming it, which is compliant.
- Quality gates: `desktop-e2e` and `desktop-bundle` are dormant gates, and the tasks never count them as coverage (T100, T105, Notes). The review-routing gap of principle III is operator decision D3 (follow-up #125).

**Unmapped Tasks:** none. Each task names its FR, SC or decision. T001, T016, T031, T051, T077, T092 and T101 (preconditions) and T050, T076, T091, T100 and T108 (evidence) serve their phases' stories.

**Metrics:**

- Total requirements: 35 (24 FR, 11 SC; every SC needs buildable work)
- Total tasks: 108 (T001 to T108)
- Coverage: 97.1% (34 of 35 requirements with at least one task; SC-005 has none; FR-021 is partial)
- Ambiguity count: 1 (A1)
- Duplication count: 0
- Critical issues count: 0

### Next Actions

- No CRITICAL issue. Resolve the six HIGH findings before `/speckit-implement`:
  - I1, I2: the operator records F1 and O1 as spec amendments, or accepts the affected FR and SC as not met by this mission at the tasks gate.
  - U1: the operator chooses the route for the story-runner coverage (a governance-security op or issue) before phase 3; without it, implementation stops at T031.
  - C1, C2, C3: edit tasks.md to add `Entity.field` citations to T085, T068 and T064 (and an assertion to T055).
- MEDIUM: edit T001 to merge `origin/main` after a fetch (U2). Add mission 014 to R1 and the Assumptions (I3). Align plan.md and R15 with the tasks' red definitions (I4). Add the missing edge-case tests to T054, T055 and T059 (E1). Define "responsive" in T097 (A1).
- LOW: these can be fixed while editing tasks.md, or left (I5, I6, U3, I7, U4, U5, I8).
- Prerequisite state as last fetched: `origin/main` does not yet have missions 005, 006 or 014. T001 will stop until they land.
- Suggested commands: manually edit tasks.md for C1 to C3, U2, E1, A1, U3 and I7; run `/speckit-plan` or edit plan.md and research.md for I3 and I4; record the operator's F1 and O1 amendment in spec.md for I1 and I2; then re-run `/speckit-squad-analyze`.
