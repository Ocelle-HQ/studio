---
analyzed_at: 2026-12-22T01:40:13Z
input_digest: sha256:9c65de3cb1929e896060d15ef4b781a43ee1c8af109b8675a1ce8522f8cdafb2
critical: 0
high: 0
medium: 1
low: 7
coverage: 100
---

## Specification Analysis Report

Feature `specs/016-desktop-host`, analysed at 3ab34da. Inputs: spec.md (with its plan-gate amendments D1, D2, D4,
D5 and D6, and the F1 and O1 deferrals recorded after the first analysis), plan.md (decisions F1, F2, D1 to D6 and O1),
research.md (R1 to R22), data-model.md, contracts/ipc.md, contracts/rust-api.md, contracts/ci.md, quickstart.md,
tasks.md (T001 to T108) and `.specify/memory/constitution.md`. `.specify/extensions.yml` parses and registers no
`before_analyze` or `after_analyze` hook.

This is the second analysis. The first one (435c8cf: 0 critical, 6 high, 5 medium, 7 low, 97.1%) is resolved as
follows:

- I1 and I2 (F1 and O1 not in the spec): resolved. spec.md now records them as plan-gate amendments, and the affected
  lines carry "Deferred (F1)" or "Deferred (O1)" marks. Two lines still lack the mark (I1 below).
- U1 and I3 (story runner, mission 014): resolved as the operator decided. The spec Assumptions, R1 and the tasks
  Prerequisites name 014 before phase 1 and its follow-up op before phase 3. T031 stops the run if the op is missing.
- U2: resolved. T001 fetches `origin/main` and checks it without merging.
- I4: resolved. plan.md phases 1 and 3, R5, R15 and contracts/ipc.md now match the tasks' red commits.
- C1, C2 and C3: resolved. T085, T068 and T064 cite the `Entity.field` names, and T055 asserts that the root is
  canonical.
- E1: resolved. T054, T055 and T059 cover the five edge cases.
- A1: resolved. T097 defines "responsive" with measurable bounds: a 2 s IPC call, a 2 s picker render, and the
  process still running.
- LOW findings: I5, U3, I7, U4, U5 and I8 are resolved. I6 remains as a tasks Note (I3 below).

The operator approved the deferred criteria (FR-021, US7-4 and SC-005 under O1; FR-008, SC-001, half of SC-002, the
running-app part of SC-003, the data part of SC-008, US1-1, US1-2, US1-6 and US5-2's built-bundle check under F1).
This report counts them as covered by that record and not as gaps. Only places where the record is inconsistent are
reported.

No finding conflicts with a constitution MUST.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | MEDIUM | spec.md:485-488 (FR-014 last sentence), 229-234 (US5 independent test); research.md:329-332 (R12 "Licence files"); spec.md:36-40 (amendment) | The F1 amendment defers "US5-2's built-bundle check" and says "each affected line below carries a mark". Two more lines state the same check without a mark: FR-014 ("Tests on Linux MUST cover ... that each licence item resolves to a file present in the built bundle") and US5's independent test. R12 also still says the test asserts that "the file exists in the built bundle's resources". T056 asserts against `tauri.conf.json`'s resource list and the repository files (R22). As written, FR-014 binds a check that the amendment defers. | Add "*Deferred (F1): the built-bundle part; until then asserted against the resource list and the repository files.*" to FR-014 and to the US5 independent test (an editorial completion of the recorded amendment), and align R12 with R22. |
| I2 | Inconsistency | LOW | plan.md:83-84, 86-93 (F1 bullet); research.md:500-507 (R22 heading "(F1)"); data-model.md:118-120 ("Installer artifact"); spec.md:33-36 | spec.md places SC-005 under O1. plan.md's F1 bullet and R22 (headed "F1") list SC-005 among the F1 criteria. plan.md:83-84 still names only D1, D2, D4, D5 and D6 as spec amendments. data-model.md's "Installer artifact" has no O1 deferral note. | Attribute SC-005 to O1 in plan.md F1 and R22. Name F1 and O1 among the amendments in plan.md:83-84. Add "(deferred by O1)" to data-model.md "Installer artifact". |
| I3 | Inconsistency | LOW | spec.md:481-482 (FR-014), 543-545 (Native menu entity), 579-580 (SC-009); research.md:441-446 (R18); tasks.md:435-441 (T058), 798-801 (Notes "Mnemonics") | Carried over from I6 and still unresolved. The spec says every menu item has a mnemonic, but macOS menus have none. R18, T058 and T069 give mnemonics on Linux and Windows only. The tasks Note records the gap and leaves the spec unchanged. The requirement cannot be met on macOS as written. The design's behaviour is the only feasible one, and the menu test asserts it. | Optionally record "a mnemonic where the OS supports one (Linux, Windows)" as a wording amendment at the tasks gate. Otherwise keep the Note as the record. |
| G1 | Underspecification | LOW | approvals.md:5-8; spec.md:31-40 (F1/O1 amendment), 595-601 (014 Assumption); research.md R1 | Constitution VIII judges acceptance on "operator decisions with the operator's id". The two operator decisions made after the plan gate are not yet in approvals.md: the F1/O1 spec amendment and the 014/follow-up-op prerequisite. They are recorded as "relayed by orchestrator session_…". The plan row (91934d4) allows only the D1, D2, D4, D5 and D6 amendments. This is pending, not a violation: the tasks gate records the next row. | When the tasks gate is recorded (`record-gate.sh`), its note should name the F1/O1 spec amendment and the 014 follow-up-op prerequisite, so both carry the operator's id. |
| U1 | Underspecification | LOW | tasks.md:412-414 (T055, non-project folder); spec.md:332-333 (Edge Cases) | T055 asserts that a folder that is not a Spec Kitty project "answers as the stub reports such a folder ... (a refusal or `unavailable`)". The stub takes its answers from per-project fixture files (R8, T021) and has no notion of "not a Spec Kitty project", so the assertion does not name one expected outcome. The spec edge case is equally open ("refuses or reports it the way the contract defines"). | In T055, set up the folder with a named stub scenario, or with none, and assert the one answer that results. The test's guarantee stays "never a panic answer, no crash". |
| U2 | Underspecification | LOW | tasks.md:14-18, 236-245 (T031); research.md R1; spec.md:597-601 | The follow-up op to 014 is described by its behaviour only: `apps/*` vitest suites and a desktop cargo leg with opt-in `studio-desktop` and `e2e-faults` legs. It has no op directory or issue number yet (`ops/` holds 004 and 013 only). T031 verifies the behaviour, which is enough to stop correctly. The operator accepted this (T1). | Once the op exists, add its id or issue number to the tasks Prerequisites and T031, so the phase-3 evidence can cite it. |
| U3 | Underspecification | LOW | spec.md:374-377 (FR-001); tasks.md:608-611 (T089); contracts/ci.md ("typecheck" bullet) | FR-001's web half (the entry registers the `mission-ui` elements and mounts the shell in desktop mode) is implemented only in `src/main.ts`. Under F1 that file is excluded from `typecheck` and built only by the dormant gates, and it has no red test of its own. `host/session.ts` is tested with an injected `mount` (T081). FR-001 carries no deferral mark, though US1-1, which observes that behaviour, is deferred. | Add FR-001's web entry to the T100/T105 not-run record. Optionally mark FR-001 "built and typechecked by `desktop-bundle` (F1)". |
| I4 | Inconsistency | LOW | research.md:332 (R12), 459 (R18) | Both refer to "quickstart §6" for the not-run record, but the not-run section is quickstart §7 (§6 is the end-to-end run). | Change both references to quickstart §7. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 tauri-app-registers-elements-mounts-desktop | Yes | T033, T036, T064, T081, T089 | `main.ts` built only by dormant gates (U3) |
| FR-002 full-port-over-commands-and-channels | Yes | T042, T043, T062, T066, T079, T085 | no-event-emit check T062, plant T074 |
| FR-003 read-result-shapes | Yes | T055, T066, T079, T085 | 16 MiB body and malformed body in T055 |
| FR-004 channel-carries-raw-changes | Yes | T054, T065, T079 | |
| FR-005 connection-state-follows-hint | Yes | T055, T079, T085 | |
| FR-006 ipc-payloads-pinned-both-sides | Yes | T032, T037, T038, T039, T042, T043, T048 | |
| FR-007 csp-and-exact-capabilities | Yes | T061, T062, T071, T074 | |
| FR-008 real-webview-e2e-on-linux-ci | Yes | T093 to T100 | Deferred (F1); written now, dormant gate |
| FR-009 one-client-and-core-per-project | Yes | T055, T064, T081, T087 | |
| FR-010 history-push-replace | Yes | T082, T087 | |
| FR-011 reason-specific-degraded-copy | Yes | T080, T081, T086 | |
| FR-012 retry-native-menu-only | Yes | T055, T058, T069 | |
| FR-013 desktop-shellhost-members | Yes | T055, T056, T057, T058, T066, T067, T068, T082, T083, T088 | |
| FR-014 about-licence-zoom-menu | Yes | T056, T058, T068, T069, T073 | built-bundle mark missing (I1); mnemonic wording (I3) |
| FR-015 exit-paths-await-stop | Yes | T059, T060, T064, T070, T072 | |
| FR-016 job-object-pathext-exit-hook-proof | Yes | T017 to T019, T023 to T026, T029, T030, T034, T047, T059 | runtime not run in CI, recorded (T030, T076, T105) |
| FR-017 studio-core-cross-target-warning-free | Yes | T002, T008, T009, T010 | |
| FR-018 workspace-check-out-of-studio-core | Yes | T003, T004, T011, T012 | |
| FR-019 default-members-no-test-binaries | Yes | T005, T007, T015, T028 | |
| FR-020 tauri-gate-decision | Yes | T010, T014, T046, T047, T049 | interval accepted in T010 |
| FR-021 unsigned-installers-workflow | Yes | T073, T103, T104, T106 | Deferred (O1); dormant gate and contract land now |
| FR-022 readme-gates-and-limits | Yes | T013, T105 | |
| FR-023 shell-packages-unchanged | Yes | T107 | |
| FR-024 subscription-lifecycle | Yes | T020, T027, T054, T065, T079, T085 | |
| SC-001 nine-reads-five-changes-e2e | Yes | T096 | Deferred (F1) |
| SC-002 zero-outside-requests-and-csp | Yes | T061, T096 | CSP half active; webview half Deferred (F1) |
| SC-003 six-degraded-texts | Yes | T080, T097 | selection active; running-app part Deferred (F1) |
| SC-004 no-process-after-each-exit-path | Yes | T060 | |
| SC-005 three-unsigned-installers | Yes | T104, T106 | Deferred (O1); covered by the deferral record |
| SC-006 rust-gate-budget-and-cross-target | Yes | T010, T012, T014 | |
| SC-007 workspace-member-change-no-core-edit | Yes | T004, T005, T015 | |
| SC-008 ten-switches-one-process | Yes | T055, T098 | process half active; data part Deferred (F1) |
| SC-009 about-text-and-menu-tests | Yes | T056, T058 | |
| SC-010 stream-outcome-tests | Yes | T054, T055 | |
| SC-011 link-confirmation-seam | Yes | T056 | |

**Constrained-Field Coverage:**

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
| `DesktopClient.lastSeq` | data-model.md:58-59 | T085 (test T079) | covered; "greater seq and different state" matches |
| `DesktopClient.pendingUnsubscribe` | data-model.md:66-67 | T085 (test T079) | covered; consistent |
| `DesktopClient.expectedEpoch` | data-model.md:68-70 | T085 (test T079) | covered; "epoch + 1 after a reset" matches |
| `DesktopClient.lastDeliveredCursor` | data-model.md:66-69 | T085 (test T079) | covered; consistent |
| `RecentProjects.version` | data-model.md:87 | T067 (test T057) | covered; "version 1" matches |
| `RecentProjects.entries` | data-model.md:87-90 | T067 (tests T055, T057) | covered; "at most 10, newest first" matches |
| `LinkPrompt.host_ascii`, `LinkPrompt.url` | data-model.md:100 | T068 (test T056) | covered; consistent |
| `AboutText.name`, `.version`, `.licence`, `.notices_pointer`, `.third_party_fallback` | data-model.md:101-102 | T068 (test T056) | covered; `Apache-2.0` matches |
| `ExitCoordinator.exiting` | data-model.md:115 | T070 (test T059) | covered; consistent |
| `ExitCoordinator.stopped` | data-model.md:115 | T070 | covered |
| `NativeMenu` (zoom bound 0.5 to 3.0, Retry enabled rule) | data-model.md:104-111 | T069 (test T058) | section citation, and data-model.md names no fields; T058's 1.1x step, 0.5 to 3.0 bound and Actual Size 1.0 match R18 |

**Constitution Alignment Issues:** none. Notes for the operator's tasks gate:

- Principle VIII (operator decisions with the operator's id): the F1/O1 spec amendment and the 014 follow-up-op
  prerequisite should be named in the tasks-gate row (G1).
- Principle VIII (red evidence): phases 3 to 5 depend on the follow-up op to 014. T031 stops the run if the op is
  missing and claims no evidence, which complies.
- Quality gates: `desktop-e2e` and `desktop-bundle` are dormant and never count as coverage (T100, T105, Notes). The
  principle III review-routing gap is operator decision D3 (follow-up #125).

**Unmapped Tasks:** none. Each task names its FR, SC or decision. T001, T016, T031, T051, T077, T092 and T101
(preconditions) and T015, T030, T050, T076, T091, T100 and T108 (evidence) serve the stories of their phases.

**Metrics:**

- Total requirements: 35 (24 FR, 11 SC; every SC needs buildable work)
- Total tasks: 108 (T001 to T108)
- Coverage: 100% (35 of 35 requirements with at least one task; the deferred criteria count through the F1/O1
  deferral record)
- Ambiguity count: 0
- Duplication count: 0
- Critical issues count: 0

**Checks not run:** the pnpm hygiene gate (`npm run hygiene`) was not run because `node_modules` is absent in this
checkout. This report is documentation only.

### Next Actions

- No CRITICAL or HIGH issue. The tasks gate can proceed, and `/speckit-implement` may start once its prerequisites are
  met.
- MEDIUM: complete the F1 marks on FR-014 and the US5 independent test, and align R12 with R22 (I1). This is an
  editorial completion of the amendment the operator already approved.
- LOW: attribute SC-005 to O1 in plan.md and R22, and add the deferral note to data-model.md (I2). Decide on the
  mnemonic wording (I3). Name the F1/O1 amendment and the 014 follow-up op in the tasks-gate note (G1). Fix T055's
  non-project expectation (U1). Add the op id when it exists (U2). Add FR-001's web entry to the not-run record (U3).
  Fix the quickstart §6 references (I4).
- Known and accepted: phase 1 waits until 005, 006 and 014 are on `origin/main` and in this branch, and T001 stops
  until then. Phase 3 waits on the follow-up op to 014 (T031).
- Suggested commands: edit spec.md for I1 (the marks) and, optionally, I3. Edit plan.md, research.md and
  data-model.md for I1, I2 and I4. Edit tasks.md for U1, U2 and U3. Then re-run `/speckit-squad-analyze` if any
  artifact changed.
