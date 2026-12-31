---
analyzed_at: 2026-12-31T01:36:12Z
input_digest: sha256:b7e8b376ae39d1b26bed30f2b65fa8d9ca6d0f908c00456b50f35c0d832ab35e
critical: 0
high: 2
medium: 0
low: 10
coverage: 100
---

## Specification Analysis Report

Feature: `specs/032-mission-ui-story-suite`, analysed at 7af01dbb ("docs(spec): check 6 — issues"). Artifacts read:
spec.md, plan.md, tasks.md, data-model.md, contracts/story-suites.md, contracts/exit-mapping.md, quickstart.md,
approvals.md, checklists/requirements.md, reviews/spec/check-5-fixes.md and check-6.md. They are checked against
constitution 1.1.0. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks.

Changes since the previous analysis (85920b9c): the operator's gate row of 2026-12-31T01:28:16Z (spec check 6
authorised: "amend spec for 031 wording (route left to 031 own plan), bound-run recording, interrupted helper"),
85e7cdb0 (fixes for check 5, applying C1 = defer to 031's own approved plan, option (i) for I13, U4 and L10, and E10;
amends spec.md, plan.md, tasks.md and checklists/requirements.md), and 7af01dbb (spec check 6: verdict `issues`, one
operator question SPEC-6-01, notes SPEC-6-02 and SPEC-6-03). data-model.md, both contracts and quickstart.md are
unchanged.

Resolved since the previous analysis, verified in the text:

- C1 (was CRITICAL): plan "Interface for 031" L532-575 now states the limit only ("What 031 gets on the real tree: the
  limit", L563-575) and names no route; the `tdd-exempt.md` route is gone from the plan and from the tasks phase 3
  checkpoint (tasks L374-377). The only remaining mention of `tdd-exempt.md` for 031 (plan L99-101) records its
  removal; plan L709 refers only to the `rust-inline` kind. No artifact now offers an exemption that constitution
  VIII does not name.
- I13 (was HIGH): the spec Context gains "The limit on the real tree" (L125-131) with the operator's id, US1 and US4
  "Why this priority" (L149-152, L237-240) no longer claim how 031 meets constitution VIII, and the amendment list
  (L137-138) names the changed requirements.
- U4: FR-013 (L538-547) and US6 scenarios 1 and 3 word a run ended at the bound as plan D9 does ("never ... as a
  lower bound against SC-004").
- E10: T017a (tasks L163-191) and plan D12 "Tests" (L484-503) add the runner-level red tests for an `interrupted`
  status, a missing status and non-zero `survivors`; plan D12 (L476-478) states how a test stubs the helper.
- L10: FR-019 (L620-624) covers an interrupted bound, with the operator's id.

Repository facts used: `spec-status.sh` (check 6, `fresh: true`, `verdict: issues`, `operator_questions: 1`,
`fix_allowed: false`); `status.sh` (plan squad round 2, `fresh: false`); approvals.md has no spec, plan or tasks
gate row after 2026-12-30T22:21:37Z and no row mentioning SPEC-5-01.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I10 | Inconsistency | HIGH | spec.md US4 scenario 1 L249-253, FR-006 L484-491, SC-002 L641-645 vs Context L125-128 and US4 "Why this priority" L237-240; tasks.md T016 L146 (done); reviews/spec/check-6.md SPEC-6-01; reviews/spec/check-5-fixes.md row SPEC-5-01; approvals.md | Carried, now sharper inside the spec itself. The amended Context says every fresh flow worktree is vite-cold and gives `mission-ui.unit` 2 "tool timed out" "with no per-file result", and US4's reason says the per-file classification shows only with a warm vite cache. US4 scenario 1 and SC-002 still require the real-tree run "in a fresh worktree" to show every unloadable file as 2 `missing-package`. The two agree only under the operator's answer SPEC-5-01 = (1) (a second, warm run in the same fresh worktree counts), which the check-5 fix note cites as "recorded by the operator in the re-gate note". No such note or gate row exists on this branch, so the answer is not evidence with the operator's id (constitution VIII), and T016 stays marked done on a vite-warm second run. | Operator answers SPEC-6-01: record SPEC-5-01 = (1) with their id (spec re-gate row in approvals.md), and preferably cite it inline at US4 scenario 1, FR-006 and SC-002 as the spec does for every other decision; otherwise reword those three or reopen T016. |
| I5 | Inconsistency | HIGH | approvals.md (spec and plan approved 2026-12-30T21:57:39Z, tasks 22:21:37Z; later rows are spec-check-beyond-cap only); spec.md L121-138, L149-152, L237-240, US6, FR-013, FR-019; plan.md L99-101, D12 L455-515, "Interface for 031" L563-575; tasks.md T017a L163-191, T017c, T037, T038, phase 3 checkpoint L374-377 | Carried. Since their approvals the spec, plan and tasks were amended again at 85e7cdb0 (after 74e8d8be, 12299476 and 5d3ac5f6). The row of 2026-12-31T01:28:16Z authorises spec check 6 and names the intended amendments; it does not approve the amended spec, plan or tasks. Spec check 6 ended `issues` with an open operator question, and plan squad round 2 is stale (`fresh: false`). Constitution IX leaves approving a spec, a plan and tasks to the operator. This becomes a conflict if T017a starts first. | Operator: answer SPEC-6-01, then record spec, plan and tasks gate rows for the amended artifacts (or order a squad re-verify) before T017a starts. |
| L11 | Coverage | LOW | spec.md FR-019 L620-624 vs SC-003 L646-666, Edge Cases L455-456, amendment list L137-138; tasks.md T017a L181-191 | New (check 6 SPEC-6-02). FR-019's interrupted-bound clause has no case in SC-003's list of tooling tests or in the Edge Cases, and the amendment list does not name SC-003. T017a already plans the red tests, so implementation is covered. | At the next spec edit, add the interrupted bound (SIGINT, SIGTERM, SIGHUP: process tree ended, tool 2 logged with the signal) to SC-003 and the Edge Cases, and SC-003 to the amendment list. |
| I2 | Inconsistency | LOW | plan.md L5-10 vs approvals.md and spec.md L106-138 | Carried. The plan's input line still says "the spec re-gate is pending" and mentions neither the ARCH-001 amendment nor the 2026-12-31 analysis amendment of the spec. | Update at the next plan edit. |
| I4 | Inconsistency | LOW | plan.md § Phasing phase 1 L635-663 vs tasks.md T013 (plan D10 L400) | Carried. Phase 1 tasks extend `tooling/speckit/test/lib/story-env.mjs` (done), but plan § Phasing phase 1 does not name the file. | Add it at the next plan edit. |
| L1 | Underspecification | LOW | spec.md SC-003 L646-666; plan.md D5; tasks.md T006, T020 | Carried SPEC-4-01. The runner checks of fork PLAN-ARCHITECTURE-2-004 appear in the spec only in SC-003. | None needed for implementation. |
| L2 | Inconsistency | LOW | spec.md Context L38 vs D-1 and FR-012; tasks.md T011, T030 | Carried SPEC-4-02. "031 itself changes no tooling" is outdated under operator decision D-1 (031 flips the transition flag). | At the next spec edit, add "except the transition-flag line (D-1)". |
| L3 | Coverage | LOW | spec.md FR-008 L492; tasks.md T022, T025 | Carried SPEC-4-03. No US5 scenario or SC-003 case covers "gate self-tests not run, logged". T022 and T025 test it. | Covered by tasks. |
| L4 | Inconsistency | LOW | spec.md US6 L334; plan.md D9 L372, L529; tasks.md T038 | Carried SPEC-4-04. The worktree count is N + 3 with a scaffold and N + 2 without, but the spec and plan say only N + 3. | Covered by T038. Fix the wording at the next edit. |
| L5 | Underspecification | LOW | spec.md FR-013 L538-547, SC-004 L667-670; tasks.md T031, T038 | Carried SPEC-4-05. mission-shell `unit` on the real tree is recorded as "not started (#203)", not as a time. | Covered by tasks. |
| L6 | Underspecification | LOW | spec.md Key Entities L626-633; data-model.md | Carried SPEC-4-06. Key Entities omit the transition flag, the gate self-tests and the tool bound, which data-model.md and the contracts carry. | None for implementation. |
| L9 | Underspecification | LOW | spec.md FR-010 L511 vs FR-019 L611-624; plan.md D12 L444-451; tasks.md T017a | Carried SPEC-5-04 / SPEC-6-03. The spec does not say the FR-019 bound setting is passed through in flow runs. Plan D12 and T017a decide and test that it is. | Say so in FR-010 or FR-019 at the next spec edit. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit-contract-unchanged | Yes | T002, T010, T019, T029 | |
| FR-002 mission-ui-suite-unit-then-perf | Yes | T002, T007, T010 | |
| FR-003 mission-shell-unit-third-tool | Yes | T019, T021, T023, T029, T030 | |
| FR-004 offline-browser-from-cache | Yes | T001, T004, T009, T012, T013 | |
| FR-005 browser-failure-is-2 | Yes | T001, T002, T007, T009 | |
| FR-006 missing-package-is-2 | Yes | T002, T010, T016 | real-tree part: I10 |
| FR-007 no-stand-in | Yes | T005 | |
| FR-008 selection-mapping | Yes | T003, T011, T012, T018, T024, T025, T030 | |
| FR-009 no-shared-state-no-retry | Yes | T007, T010, T017a, T017b | |
| FR-010 clear-caller-vars | Yes | T004, T010, T012, T013, T017a | bound passed through (L9) |
| FR-011 result-file-browser-tools | Yes | T002, T009, T010, T017b | |
| FR-012 browser-selected-by-own-tests | Yes | T003, T006, T011, T012, T018, T030 | |
| FR-013 cost-measured | Yes | T017, T017c, T031, T038 | bound-run recording now in the spec (U4 resolved) |
| FR-014 spec-014-and-docs-amended | Yes | T014, T017b, T029, T037, T043 | |
| FR-015 sync-and-tests-first | Yes | T006a, T015, T017a, T030, T036, T037 | |
| FR-016 ci-untouched | Yes | Phase 3 checkpoint | |
| FR-017 workspace-deep-red | Yes | T039, T040, T042, T043 | |
| FR-018 relative-module-red-browser-gates | Yes | T032, T033, T034, T036 | |
| FR-019 browser-tool-run-bounded | Yes | T017a, T017b, T017c, T019, T029, T032, T036 | interrupted bound: T017a (helper and runner level), T017b |
| SC-001 red-and-pass-per-browser-project | Yes | T007, T008, T023, T028 | fixtures; real-tree limit stated in the Context |
| SC-002 missing-package-fixture-and-evidence | Yes | T002, T005, T016 | see I10 |
| SC-003 every-new-mapping-tested | Yes | T001-T007, T017a, T018-T026, T032 | interrupted case tested by T017a, not listed in SC-003 (L11) |
| SC-004 cost-recorded-and-reported | Yes | T017, T017c, T031, T038 | |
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
| `RunResult.tools.<tool>.cause` (`null` or `timeout`) | data-model.md L58-63 | T017a, T017b, T019, T032, T036 | cited; interrupted and no-status records (`cause: null`, L61-63) agree with spec FR-019, plan D12, contracts/exit-mapping.md L14 and the new T017a runner tests |
| `RunResult.tools.<tool>.unhandled` / `.exit` / `.files` / `.outside` | data-model.md L38-39 | T010, T017b, T036 | cited; agrees |
| `RunResult.files.<file>.signals` | data-model.md L57 | T010 | cited; agrees |
| verdict keys `<suite>.<tool>` | data-model.md L64-65 | T010, T030, T036 | cited; agrees |

**Constitution Alignment Issues:** none. C1 is resolved: no artifact offers 031 a `tdd-exempt.md` for a behaviour
change, and the plan states the real-tree limit without naming a route (VIII). The bound and the interrupted-helper
behaviour stay fail-closed (VIII: never 0 or 1, process tree ended); there is no retry or longer bound (IX). `ci.yml`
and `gates/dormant.json` are untouched. Process notes under VIII and IX: I10 (the SPEC-5-01 answer is not recorded
with the operator's id) and I5 (no gate rows for the amended artifacts) need the operator before T017a starts.

**Unmapped Tasks:** none. The earlier mapping notes (T006a, T008, T015, T027, T028, T035, T041) stand.

**Metrics:**

- Total Requirements: 26 (19 FR, 7 SC)
- Total Tasks: 48 (T001-T044, T006a, T017a-T017c); 18 done (T001-T017, T006a)
- Coverage % (requirements with >=1 task): 100 (26 of 26)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- No CRITICAL finding. The two HIGH findings are operator decisions, not artifact defects that block a rewrite.
- HIGH I10: the operator answers SPEC-6-01, recording SPEC-5-01 = (1) with their id (spec re-gate row in
  approvals.md, and preferably an inline citation at US4 scenario 1, FR-006 and SC-002 by a manual spec edit). If the
  answer is not (1), reword those three requirements (`/speckit-specify` refinement) or reopen T016.
- HIGH I5: the operator records spec, plan and tasks gate rows for the amended artifacts (or orders a squad
  re-verify) before the fix round (`fix-1` red commit, T017a) starts.
- LOW: L11, L2, L9 (and L1, L3-L6 if wanted) at the next spec edit; I2 and I4 at the next plan edit. None blocks
  `/speckit-implement`.
