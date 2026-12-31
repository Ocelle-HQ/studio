---
analyzed_at: 2026-12-31T01:14:06Z
input_digest: sha256:cedcf855d1e91891d2109c48d19a6243ef5bf060ad92a1d873ead065fac84c99
critical: 0
high: 2
medium: 1
low: 12
coverage: 100
---

## Specification Analysis Report

Feature: `specs/032-mission-ui-story-suite`, analysed at 7b9a1ca7 ("docs(spec): check 5 — issues"). Artifacts read:
spec.md, plan.md, tasks.md, data-model.md, contracts/story-suites.md, contracts/exit-mapping.md, quickstart.md,
approvals.md, reviews/spec/check-5.md, reviews/phase-1/real-tree-run.md and route.json. They are checked against
constitution 1.1.0. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks.

Changes since the previous analysis (104db5c6): the operator's `spec-check-beyond-cap` approval (a0addb09,
2026-12-31T01:07:06Z), commit 5d3ac5f6 resolving analysis findings I6, E9, U3, I8, I9, U2, L7 and A1 (tasks.md
T017a/T017b first lines, phase 1 header, T036, T037, T038 and the phase 3 checkpoint; plan.md D9; contracts/story-suites.md
runner checks; spec.md FR-019 now names the 300 s default), and spec check 5 (7b9a1ca7, verdict `issues`, 0 blocking,
1 operator question, `spec-status.sh` `fresh: true`). data-model.md, contracts/exit-mapping.md and quickstart.md are
unchanged.

Resolved since the previous analysis, verified in the text: I6 (`route-implementer.mjs 1` now derives
`tooling/speckit/bin/story-bound.mjs` and `tooling/speckit/test/story-bound.test.mjs`), E9 (T037 L330-338, plan D9
L335-341), U3 (T038 L339-347, plan D9 L368-371), I8 (tasks L49-60), I9 (contracts/story-suites.md L91-93), U2 (T036
L324-328), L7 (phase 3 checkpoint L349-356), A1 (spec FR-019 L584-585).

Repository facts used: `node tooling/speckit/bin/route-implementer.mjs N` for N = 1..3 (exit 0, rule `unmatched`);
`.specify/extensions/squad/scripts/spec-status.sh` (check 5, `fresh: true`, `operator_questions: 1`, `fix_allowed:
false`); `status.sh` (plan squad round 2, `fresh: false`); `reviews/phase-1/route.json` names no `story-bound` path
(written before the fix round).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I5 | Inconsistency | HIGH | approvals.md (spec and plan approved 2026-12-30T21:57:39Z, tasks 22:21:37Z; beyond-cap row 2026-12-31T01:07:06Z); spec.md L107-120, FR-019 L583-591; plan.md D9 L335-341, L368-371, D12 L424-485; tasks.md T017a-T017c L163-202, T036-T038 L324-347; reviews/spec/check-5.md | Carried, narrowed. The spec, plan and tasks were amended after their approvals, at 12299476 and again at 5d3ac5f6 (a commit titled `docs(tasks)` that also edits spec FR-019, plan D9 and the contract). The operator has since authorised spec check 5 (beyond the cap), and check 5 found no blocking issue but left one operator question (SPEC-5-01) open. There is still no new spec, plan or tasks approval row after the amendments, and plan squad round 2 is stale. Constitution IX leaves approving a spec, a plan and tasks to the operator. Not a conflict in the text; it becomes one if T017a starts before the operator approves the amended artifacts. | Operator: answer SPEC-5-01, then record spec, plan and tasks gate rows for the amended artifacts (or order a squad re-verify) before T017a starts. |
| I10 | Inconsistency | HIGH | spec.md US4 scenario 1 L226-230, FR-006 L461-464, SC-002 L608-612 vs Context ARCH-001 L110-114 and FR-019 L583-591; tasks.md T016 L146-149 (done), T017c L195-202; reviews/phase-1/real-tree-run.md L14-33; check-5 SPEC-5-01 | US4 scenario 1 and SC-002 require the real-tree mission-ui run "in a fresh worktree" to show every unloadable file as 2 `missing-package`. Under ARCH-001 and FR-019 the first run in a fresh worktree (vite-cold) gives `mission-ui.unit` 2 `timeout` with no per-file results. T016 is marked done on evidence from a second, vite-warm run in the same worktree (real-tree-run.md L33), which US6 scenario 1 says is not a fresh-worktree figure. The spec requirements conflict with each other as written, and whether the warm-run evidence is accepted is an operator decision (open as SPEC-5-01). T017c records the cold timeout but does not resolve the per-file requirement. | Operator answers SPEC-5-01. Then reword US4 scenario 1, FR-006 and SC-002 to the accepted run (and add them to the amendment list at L118-119), or record that this evidence waits for 031 or the vite warm-up follow-up and reopen T016 accordingly. |
| U4 | Underspecification | MEDIUM | spec.md FR-013 L513-519, US6 scenario 3 L326-329, SC-004 L634-637; plan.md D9 L368-371; tasks.md T038 L343-346; check-5 SPEC-5-03 | The spec does not say how a browser tool figure ended at the FR-019 bound is recorded; FR-013's lower-bound clause covers files that fail to load, not a timeout. Plan D9 and T038 now say "never as that tool's time or as a lower bound against SC-004". Spec check 5's suggested fix (SPEC-5-03) says to record it "as a lower bound". Applying SPEC-5-03 as worded would make the spec contradict plan D9 and T038. | At the next spec edit, word FR-013/US6 to match plan D9 ("ended at the bound (`timeout`)", with bound and source, not a time or lower bound against SC-004, reported at the phase gate), not the "lower bound" wording of SPEC-5-03. |
| I2 | Inconsistency | LOW | plan.md L5-10 vs approvals.md | Carried: the plan's input line still says "the spec re-gate is pending" and does not mention the ARCH-001 amendment. | Update at the next plan edit. |
| I4 | Inconsistency | LOW | plan.md § Phasing phase 1 L604-616 vs tasks.md T013 (plan D10 L395) | Carried: phase 1 tasks extend `tooling/speckit/test/lib/story-env.mjs` (done), but plan § Phasing phase 1 does not name the file (the route derivation from tasks does). | Add it at the next plan edit. |
| I11 | Inconsistency | LOW | tasks.md phase 2 Covers L221-222, phase 3 Covers L303; plan.md § Phasing phase 2 L623-626; tasks T019 L239, T029 L266, T032 L314, T036-T038 | Phase 2 tasks put mission-shell `unit` under the D12 bound (T019, T029), and phase 3 tasks cite D12 (T032, T036, T037, T038), but the phase 2 Covers line and plan phase 2 list neither FR-019 nor D12, and the phase 3 Covers line lacks D12. | Add FR-019 (mission-shell tool) and D12 to phase 2's Covers line and plan § Phasing phase 2; add D12 to phase 3's Covers line. |
| I12 | Inconsistency | LOW | tasks.md T017c L199-200 vs plan.md D9 L370-371, tasks.md T038 L344-346 | T017c lists "the run's total time against SC-004 for the phase gate". Plan D9 and T038 (which says "as T017c does") require any total that includes a run ended at the bound to be marked so and not judged as a time against SC-004. | Have T017c mark the total as including a run ended at the bound, as T038 does. |
| L1 | Underspecification | LOW | spec.md SC-003 L613-633; plan.md D5 L256; tasks.md T006, T020 | Carried SPEC-4-01: the runner checks of fork PLAN-ARCHITECTURE-2-004 appear in the spec only in SC-003. | None needed for implementation. |
| L2 | Inconsistency | LOW | spec.md Context L38 vs D-1 L70-75 and FR-012; tasks.md T011, T030 | Carried SPEC-4-02 (still open per check 5): "031 itself changes no tooling" is outdated under operator decision D-1. | At the next spec edit, add "except the transition-flag line (D-1)". |
| L3 | Coverage | LOW | spec.md FR-008 L467; tasks.md T022, T025 | Carried SPEC-4-03: no US5 scenario or SC-003 case covers "gate self-tests not run, logged". T022 and T025 test it. | Covered by tasks. |
| L4 | Inconsistency | LOW | spec.md US6 L311; plan.md D9 L363; tasks.md T038 L341 | Carried SPEC-4-04: the worktree count is N + 3 with a scaffold and N + 2 without; spec and plan say only N + 3. | Covered by T038. Wording at the next edit. |
| L5 | Underspecification | LOW | spec.md FR-013 L518, SC-004 L634; tasks.md T031, T038 L342 | Carried SPEC-4-05: mission-shell `unit` on the real tree is recorded as "not started (#203)", not as a time. | Covered by tasks (see U4 for the `timeout` case). |
| L6 | Underspecification | LOW | spec.md Key Entities L593-604; data-model.md | Carried SPEC-4-06: Key Entities omit the transition flag, the gate self-tests and the tool bound. data-model.md and the contracts carry all three. | None for implementation. |
| L8 | Underspecification | LOW | spec.md US4 "Why this priority" L216-217, US1 L130-131; plan.md D12 L479-485; check-5 SPEC-5-02 | The spec says 031 phase 1 relies on the per-file missing-package classification, but until 031 or a vite warm-up every flow worktree selecting mission-ui gives `unit` 2 `timeout` with no files. Plan D12 and T037 state the limitation; the spec does not. | Add the sentence check 5 proposes at the next spec edit. |
| L9 | Underspecification | LOW | spec.md FR-010 L486-488 vs FR-019 L584-585; plan.md D12 L441-444; tasks.md T017a | FR-010 clears caller browser variables in flow runs; the spec text does not say the FR-019 bound setting is passed through. Plan D12 and T017a decide and test that it is (SPEC-5-04). | Say so in FR-010 or FR-019 at the next spec edit. |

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
| FR-015 sync-and-tests-first | Yes | T006a, T015, T017a, T030, T036, T037 | |
| FR-016 ci-untouched | Yes | Phase 3 checkpoint | |
| FR-017 workspace-deep-red | Yes | T039, T040, T042, T043 | |
| FR-018 relative-module-red-browser-gates | Yes | T032, T033, T034, T036 | |
| FR-019 browser-tool-run-bounded | Yes | T017a, T017b, T017c, T019, T029, T032, T036 | see I11 |
| SC-001 red-and-pass-per-browser-project | Yes | T007, T008, T023, T028 | |
| SC-002 missing-package-fixture-and-evidence | Yes | T002, T005, T016 | see I10 |
| SC-003 every-new-mapping-tested | Yes | T001-T007, T017a, T018-T026, T032 | |
| SC-004 cost-recorded-and-reported | Yes | T017, T017c, T031, T038 | see U4, I12 |
| SC-005 no-abs-path-sync-ci-identical | Yes | T001, T015, T017c, T030, Phase 3 checkpoint | |
| SC-006 workspace-deep-fixtures | Yes | T039, T040 | |
| SC-007 no-0-or-1-without-run | Yes | T002, T006, T017a | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `RunnerEnvironment.STORY_BROWSER_CACHE` | data-model.md L7 | T009, T010, T012, T013 | cited; agrees |
| `RunnerEnvironment.STORY_BROWSER_TOOL_TIMEOUT` | data-model.md L8 | T017a, T017b | cited (fix preamble, T017b "data-model.md"); 1-3600, default 300, 2 before any suite, pass-through; now also agrees with spec FR-019 (300 s) and contracts/story-suites.md L91-93 |
| `RunnerEnvironment.STORY_TEST_BROWSER` | data-model.md L9 | T010, T012 | cited; agrees |
| `RunnerEnvironment.STORY_TEST_BROWSER_SKIPPED` | data-model.md L10 | T010, T012 | cited; agrees |
| `RunnerEnvironment.STORY_TEST_GATES` | data-model.md L11 | T029, T030 | cited; agrees |
| `RunResult.browser.started` / `.cause` / `.pinned` / `.launched` | data-model.md L55-56 | T009, T010 | cited; agrees |
| `RunResult.tools.<tool>.cause` (`null` or `timeout`) | data-model.md L58-61 | T017a, T017b, T019, T032, T036 | cited; T036 now names the refusal; agrees |
| `RunResult.tools.<tool>.unhandled` / `.exit` / `.files` / `.outside` | data-model.md L38-39 | T010, T017b, T036 | cited; agrees |
| `RunResult.files.<file>.signals` | data-model.md L57 | T010 | cited; agrees |
| verdict keys `<suite>.<tool>` | data-model.md L62-63 | T010, T030, T036 | cited; agrees |

**Constitution Alignment Issues:** none in the artifacts' content. The fix round keeps test-first (red `fix-1`, tests
only, assertion failures, nothing left running) (VIII); a timed-out run is 2 and never 0 or 1 (VIII fail-closed); no
retry or longer bound (IX); evidence redacted (VII); `ci.yml` and `gates/dormant.json` untouched. Process notes under IX
(no conflict yet): I5 (re-approval of the amended spec, plan and tasks) and I10 (operator question SPEC-5-01 on
accepting the warm-run evidence) need the operator before T017a starts. This report flags them and leaves the decision
to the operator.

**Unmapped Tasks:** none. The earlier mapping notes (T006a, T008, T015, T027, T028, T035, T041) stand.

**Metrics:**

- Total Requirements: 26 (19 FR, 7 SC)
- Total Tasks: 48 (T001-T044, T006a, T017a-T017c); 18 done (T001-T017, T006a)
- Coverage % (requirements with >=1 task): 100 (26 of 26)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- HIGH I10: the operator answers SPEC-5-01 (does the warm second run in the same fresh worktree meet US4 scenario 1,
  FR-006 and SC-002, or does that evidence wait for 031 or the vite warm-up?). Then the spec wording, and T016's done
  state if needed, follow that answer (`/speckit-specify` refinement or a manual spec edit, then a manual tasks.md edit).
- HIGH I5: after that, the operator records spec, plan and tasks gate rows for the amended artifacts (or orders a squad
  re-verify). `/speckit-implement` for the fix round (T017a) should wait for both.
- MEDIUM U4: when the spec is next edited, word the timeout recording rule as plan D9 does, not as SPEC-5-03 suggests
  ("lower bound").
- LOW: I11 and I12 are small tasks.md edits (and plan § Phasing phase 2 at the next plan edit). I2 and I4 are for the
  next plan edit. L1-L6, L8 and L9 are for the next spec edit, or can be accepted.
