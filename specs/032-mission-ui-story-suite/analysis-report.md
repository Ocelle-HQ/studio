---
analyzed_at: 2026-12-31T01:24:40Z
input_digest: sha256:6e7e6589897b061f52526c7514e75231f6cbc13bf32a10378f291abf52fcc867
critical: 1
high: 3
medium: 2
low: 10
coverage: 100
---

## Specification Analysis Report

Feature: `specs/032-mission-ui-story-suite`, analysed at 74e8d8be ("docs(tasks): 032 execution receipt 3 fixes,
ARCH-007 and ARCH-008"). Artifacts read: spec.md, plan.md, tasks.md, data-model.md, contracts/story-suites.md,
contracts/exit-mapping.md, quickstart.md, approvals.md, reviews/execution/architecture-3.json and
architecture-3-decision.md, reviews/spec/check-5.md. They are checked against constitution 1.1.0.
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks.

Changes since the previous analysis (1b29e5e1): execution receipt 3 (2def1c4d: ARCH-007 blocking, ARCH-008 note),
the operator's ARCH-007 decision (d8faa085, `remediate`: "031 gets warm-cache evidence or timeout 2; 031 chooses
warm-up (#216) or tdd-exempt"), and 74e8d8be, which amends plan.md (Constitution Check VIII row, D9, D12 interrupted
helper and "Not done here", "Interface for 031" with "What 031 gets on the real tree" and "031's route", Phasing),
tasks.md (T017a, T017b, T017c, T037, phase 2 and 3 Covers lines, phase 3 checkpoint, Dependencies), data-model.md,
contracts/exit-mapping.md (interrupted-helper row) and quickstart.md. spec.md and contracts/story-suites.md are
unchanged.

Resolved since the previous analysis, verified in the text: I11 (tasks phase 2 Covers L227-229 now lists FR-019 and
D12, phase 3 Covers L310 lists D12, plan § Phasing phase 2 L656-657), I12 (T017c L204-205 marks the total as
including a run ended at the bound, never judged against SC-004). L8 is folded into the new I13.

Repository facts used: `spec-status.sh` (check 5, `fresh: true`, `operator_questions: 1`, `fix_allowed: false`);
`status.sh` (plan squad round 2, `fresh: false`); `tdd-check.sh` L95 accepts only the exemption kinds `docs-only`,
`rust-inline`, `runner-setup` and `no-behaviour`; `speckit.story.review.md` step 3 makes an exemption blocking "if any
test could have failed for this phase".

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Constitution | CRITICAL | plan.md "Interface for 031" route 2 L558-565, "What 031 gets" L551-557; tasks.md phase 3 checkpoint L365-368; reviews/execution/architecture-3-decision.md; constitution VIII L71-76, Governance L121-122 | New. For the 031 phase that removes the `@spec-kitty/*` imports (a mission-ui behaviour change), the plan and the phase 3 checkpoint offer 031 a `tdd-exempt.md` record "as the reason red and green cannot be recorded". Constitution VIII: "Behaviour changes start with a failing test committed on its own (red)"; the only exemption it names for a behaviour change is `rust-inline`. None of the kinds `tdd-check.sh` accepts (L95) describes this case truthfully (`no-behaviour` and `runner-setup` would be false), and the review procedure blocks an exemption when a test could have failed. The operator's ARCH-007 decision names the route, but it is not recorded as a constitutional exception in the form Governance requires (in the pull request, with scope, rationale and sunset criteria). This report does not decide whether that decision is enough. | Operator decides. Either remove route 2 from plan "Interface for 031" and the phase 3 checkpoint, leaving 031 the #216 route or a choice its own plan makes and checks against the constitution, or record an explicit exception under Governance (scope: the 031 phase that removes the imports; rationale; sunset, for example when #216 lands) and name the exemption kind `tdd-check.sh` will accept. |
| I13 | Inconsistency | HIGH | spec.md Context L36-41, US1 "Why this priority" L130-131, US4 "Why this priority" L216-217, amendment list L118-119; plan.md "Interface for 031" L520-565, D12 "Not done here" L494-501; tasks.md phase 3 checkpoint L365-368, Dependencies L409-411 | New (absorbs L8). The spec still gives the mission's reason as letting 031 meet constitution VIII under the flow, and says 031 phase 1 relies on the per-file missing-package classification. Under the ARCH-007 decision the plan now states that the mission delivers a fail-closed flow that is not usable in every worktree: every fresh (vite-cold) flow worktree gives `mission-ui.unit` 2 `timeout`, which is neither red nor green evidence, and whether removing the imports clears the hang is unproven. The spec was not amended. Its last amendment list (L118-119) does not include US1, US4 or the Context. | Amend the spec (Context, US1 and US4 rationale, and the amendment list) to the "What 031 gets" wording once C1 is decided, then run a spec check. |
| I5 | Inconsistency | HIGH | approvals.md (spec and plan approved 2026-12-30T21:57:39Z, tasks 22:21:37Z; no later spec, plan or tasks row); plan.md L95-99, D12 L459-472, L520-565; tasks.md T017a-T017c L163-207, phase 3 checkpoint L365-368; data-model.md L61-63; contracts/exit-mapping.md L14 | Carried, broadened. Since their approvals the plan, tasks, data model and exit-mapping contract were amended again at 74e8d8be (ARCH-007 rewording and ARCH-008 interrupted-helper behaviour), after 12299476 and 5d3ac5f6. The ARCH-007 decision authorises a rewording, not the amended artifacts. ARCH-008 (a note) added behaviour with no operator row. There is still no new spec, plan or tasks approval row, and plan squad round 2 is stale. Constitution IX leaves approving a spec, a plan and tasks to the operator. This becomes a conflict if T017a starts first. | Operator: decide C1, answer SPEC-5-01, then record spec, plan and tasks gate rows for the amended artifacts (or order a squad re-verify) before T017a starts. |
| I10 | Inconsistency | HIGH | spec.md US4 scenario 1 L226-230, FR-006 L461-464, SC-002 L608-612 vs Context ARCH-001 L110-114 and FR-019 L583-591; tasks.md T016 (done), T017c L195-207; reviews/phase-1/real-tree-run.md; check-5 SPEC-5-01 | Carried, unchanged. US4 scenario 1 and SC-002 require the real-tree mission-ui run "in a fresh worktree" to show every unloadable file as 2 `missing-package`. Under FR-019 the first run in a fresh worktree (vite-cold) gives `mission-ui.unit` 2 `timeout` with no per-file results. T016 is marked done on evidence from a vite-warm second run. Operator question SPEC-5-01 is still open (`spec-status.sh`: `operator_questions: 1`). | Operator answers SPEC-5-01. Then reword US4 scenario 1, FR-006 and SC-002 to the accepted run, or reopen T016 until 031 or #216. |
| U4 | Underspecification | MEDIUM | spec.md FR-013 L513-519, US6 scenario 3 L326-329, SC-004 L634-637; plan.md D9 L370-373; tasks.md T038 L349-356, T017c L204-205; check-5 SPEC-5-03 | Carried. The spec does not say how a browser tool figure ended at the FR-019 bound is recorded. Plan D9, T017c and T038 say "never as that tool's time or as a lower bound against SC-004". SPEC-5-03's suggested fix says "as a lower bound", which would contradict them. | At the next spec edit, word FR-013/US6 to match plan D9, not SPEC-5-03. |
| E10 | Coverage | MEDIUM | tasks.md T017a L163-185 vs T017b L186-200; plan.md D12 L462-472, "Tests" L480-492; data-model.md L61-63; contracts/exit-mapping.md L14; constitution VIII | New. T017b implements runner behaviour for which no red test exists. A status with `interrupted` must be 2 with `cause: null`, the report and record not read, logged `the bound helper was interrupted (<signal>)`. A missing or unreadable status file must be 2 `the bound helper wrote no status`. A non-zero `survivors` must add a log line. T017a tests only the helper's own interrupted exit and status (story-bound.test.mjs), not the runner mapping in story-test-exit.test.mjs. The phase review blocks untested error paths. | Add to T017a (story-test-exit.test.mjs, stub `story-bound` status or stub vitest): an `interrupted` status gives tool 2, `cause: null`, no files read, the log line; a missing status gives 2 with its log line. Add the same cases to plan D12 "Tests". |
| I2 | Inconsistency | LOW | plan.md L5-10 vs approvals.md | Carried. The plan's input line still says "the spec re-gate is pending" and does not mention the ARCH-001 amendment. | Update at the next plan edit. |
| I4 | Inconsistency | LOW | plan.md § Phasing phase 1 L640-652 vs tasks.md T013 (plan D10 L397) | Carried. Phase 1 tasks extend `tooling/speckit/test/lib/story-env.mjs` (done), but plan § Phasing phase 1 does not name the file. | Add it at the next plan edit. |
| L10 | Underspecification | LOW | spec.md FR-019 L583-591, US3 scenario 6 L199-203; plan.md D12 L462-472; data-model.md L61-63; contracts/exit-mapping.md L14 | New. The interrupted-helper behaviour (SIGINT, SIGTERM or SIGHUP ends the process tree; the tool is 2 with `cause: null`) is in the plan, data model and contract but not in the spec. FR-019 covers only the bound. It is consistent with FR-019's intent and with constitution VIII (fail closed). | Mention it in FR-019 at the next spec edit (with I13). |
| L1 | Underspecification | LOW | spec.md SC-003 L613-633; plan.md D5 L270; tasks.md T006, T020 | Carried SPEC-4-01. The runner checks of fork PLAN-ARCHITECTURE-2-004 appear in the spec only in SC-003. | None needed for implementation. |
| L2 | Inconsistency | LOW | spec.md Context L38 vs D-1 L70-75 and FR-012; tasks.md T011, T030 | Carried SPEC-4-02. "031 itself changes no tooling" is outdated under operator decision D-1. | At the next spec edit, add "except the transition-flag line (D-1)". |
| L3 | Coverage | LOW | spec.md FR-008 L467; tasks.md T022, T025 | Carried SPEC-4-03. No US5 scenario or SC-003 case covers "gate self-tests not run, logged". T022 and T025 test it. | Covered by tasks. |
| L4 | Inconsistency | LOW | spec.md US6 L311; plan.md D9 L369, L517; tasks.md T038 L350 | Carried SPEC-4-04. The worktree count is N + 3 with a scaffold and N + 2 without, but the spec and plan say only N + 3. | Covered by T038. Fix the wording at the next edit. |
| L5 | Underspecification | LOW | spec.md FR-013 L518, SC-004 L634; tasks.md T031, T038 | Carried SPEC-4-05. mission-shell `unit` on the real tree is recorded as "not started (#203)", not as a time. | Covered by tasks. |
| L6 | Underspecification | LOW | spec.md Key Entities L593-604; data-model.md | Carried SPEC-4-06. Key Entities omit the transition flag, the gate self-tests and the tool bound, which data-model.md and the contracts carry. | None for implementation. |
| L9 | Underspecification | LOW | spec.md FR-010 L486-488 vs FR-019 L583-591; plan.md D12 L491; tasks.md T017a | Carried SPEC-5-04. The spec does not say the FR-019 bound setting is passed through in flow runs. Plan D12 and T017a decide and test that it is. | Say so in FR-010 or FR-019 at the next spec edit. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit-contract-unchanged | Yes | T002, T010, T019, T029 | |
| FR-002 mission-ui-suite-unit-then-perf | Yes | T002, T007, T010 | |
| FR-003 mission-shell-unit-third-tool | Yes | T019, T021, T023, T029, T030 | |
| FR-004 offline-browser-from-cache | Yes | T001, T004, T009, T012, T013 | |
| FR-005 browser-failure-is-2 | Yes | T001, T002, T007, T009 | |
| FR-006 missing-package-is-2 | Yes | T002, T010, T016 | see I10 (real-tree part) |
| FR-007 no-stand-in | Yes | T005 | |
| FR-008 selection-mapping | Yes | T003, T011, T012, T018, T024, T025, T030 | |
| FR-009 no-shared-state-no-retry | Yes | T007, T010, T017a, T017b | |
| FR-010 clear-caller-vars | Yes | T004, T010, T012, T013, T017a | bound passed through (L9) |
| FR-011 result-file-browser-tools | Yes | T002, T009, T010, T017b | |
| FR-012 browser-selected-by-own-tests | Yes | T003, T006, T011, T012, T018, T030 | |
| FR-013 cost-measured | Yes | T017, T017c, T031, T038 | see U4 |
| FR-014 spec-014-and-docs-amended | Yes | T014, T017b, T029, T037, T043 | |
| FR-015 sync-and-tests-first | Yes | T006a, T015, T017a, T030, T036, T037 | see E10 |
| FR-016 ci-untouched | Yes | Phase 3 checkpoint | |
| FR-017 workspace-deep-red | Yes | T039, T040, T042, T043 | |
| FR-018 relative-module-red-browser-gates | Yes | T032, T033, T034, T036 | |
| FR-019 browser-tool-run-bounded | Yes | T017a, T017b, T017c, T019, T029, T032, T036 | see E10, L10 |
| SC-001 red-and-pass-per-browser-project | Yes | T007, T008, T023, T028 | real-tree usability: I13 |
| SC-002 missing-package-fixture-and-evidence | Yes | T002, T005, T016 | see I10 |
| SC-003 every-new-mapping-tested | Yes | T001-T007, T017a, T018-T026, T032 | runner mapping of interrupted/missing status: E10 |
| SC-004 cost-recorded-and-reported | Yes | T017, T017c, T031, T038 | see U4 |
| SC-005 no-abs-path-sync-ci-identical | Yes | T001, T015, T017c, T030, Phase 3 checkpoint | |
| SC-006 workspace-deep-fixtures | Yes | T039, T040 | |
| SC-007 no-0-or-1-without-run | Yes | T002, T006, T017a | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `RunnerEnvironment.STORY_BROWSER_CACHE` | data-model.md L7 | T009, T010, T012, T013 | cited; agrees |
| `RunnerEnvironment.STORY_BROWSER_TOOL_TIMEOUT` | data-model.md L8 | T017a, T017b | cited; 1-3600, default 300, 2 before any suite, passed through; agrees with spec FR-019 and contracts |
| `RunnerEnvironment.STORY_TEST_BROWSER` | data-model.md L9 | T010, T012 | cited; agrees |
| `RunnerEnvironment.STORY_TEST_BROWSER_SKIPPED` | data-model.md L10 | T010, T012 | cited; agrees |
| `RunnerEnvironment.STORY_TEST_GATES` | data-model.md L11 | T029, T030 | cited; agrees |
| `RunResult.browser.started` / `.cause` / `.pinned` / `.launched` | data-model.md L55-56 | T009, T010 | cited; agrees |
| `RunResult.tools.<tool>.cause` (`null` or `timeout`) | data-model.md L58-63 | T017a, T017b, T019, T032, T036 | cited; the interrupted and no-status records (`cause: null`, L61-63) agree with T017b and plan D12; runner-level test missing (E10) |
| `RunResult.tools.<tool>.unhandled` / `.exit` / `.files` / `.outside` | data-model.md L38-39 | T010, T017b, T036 | cited; agrees |
| `RunResult.files.<file>.signals` | data-model.md L57 | T010 | cited; agrees |
| verdict keys `<suite>.<tool>` | data-model.md L64-65 | T010, T030, T036 | cited; agrees |

**Constitution Alignment Issues:** C1 (CRITICAL). Plan "Interface for 031" route 2, repeated in the tasks phase 3
checkpoint, offers a `tdd-exempt.md` record for a 031 behaviour change. Constitution VIII names no such exemption, and
the operator's ARCH-007 decision is not recorded as a Governance exception with scope and sunset. This report flags
it and leaves the decision to the operator. Otherwise the artifacts align. The ARCH-008 change keeps the run
fail-closed (VIII: an interrupted helper ends its tree and the tool is 2). There is no retry or longer bound (IX).
`ci.yml` and `gates/dormant.json` are untouched. Process notes under IX: I5 and I10 need the operator before T017a
starts.

**Unmapped Tasks:** none. The earlier mapping notes (T006a, T008, T015, T027, T028, T035, T041) stand.

**Metrics:**

- Total Requirements: 26 (19 FR, 7 SC)
- Total Tasks: 48 (T001-T044, T006a, T017a-T017c); 18 done (T001-T017, T006a)
- Coverage % (requirements with >=1 task): 100 (26 of 26)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 1

### Next Actions

- CRITICAL C1: resolve before `/speckit-implement`. The operator either removes route 2 (`tdd-exempt.md`) from plan
  "Interface for 031" and the tasks phase 3 checkpoint (a manual plan.md and tasks.md edit), or records a
  constitutional exception under Governance with scope, rationale and sunset.
- HIGH I13: after C1, amend the spec (Context, US1 and US4 rationale, amendment list) to what 031 actually gets
  (`/speckit-specify` refinement or a manual spec edit), then run a spec check (beyond the cap, so the operator
  approves it).
- HIGH I10: the operator answers SPEC-5-01, and the spec wording, and T016's done state if needed, follow.
- HIGH I5: the operator records spec, plan and tasks gate rows for the amended artifacts (or orders a squad
  re-verify). The fix round (T017a) should wait for C1, I13, I10 and I5.
- MEDIUM E10: add the runner-level `interrupted` and missing-status cases to T017a and plan D12 "Tests" (a manual
  tasks.md and plan.md edit) before the `fix-1` red commit. MEDIUM U4: at the next spec edit, word the timeout
  recording rule as plan D9 does.
- LOW: I2 and I4 at the next plan edit; L1-L6, L9 and L10 at the next spec edit, or accept them.
