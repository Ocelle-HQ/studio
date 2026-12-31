---
analyzed_at: 2026-12-31T00:52:24Z
input_digest: sha256:58631ff0bbff30e9a52a50375400635fa75c83872d4538c79ac580fdbf2e8511
critical: 0
high: 1
medium: 3
low: 13
coverage: 100
---

## Specification Analysis Report

Feature: `specs/032-mission-ui-story-suite`, analysed at 12299476 ("032 phase-1 architecture receipt 1 fix,
ARCH-001"). Artifacts read: spec.md, plan.md, tasks.md, data-model.md, contracts/story-suites.md,
contracts/exit-mapping.md, quickstart.md, approvals.md, reviews/spec/check-4.md, reviews/execution/architecture-2.json,
reviews/phase-1/architecture-1.json and architecture-1-decision.md. They are checked against constitution 1.1.0.
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks.

Changes since the previous analysis (6bc38840): execution receipt 2 (3cd50e6b, one note, ARCH-006), the tasks
approval (988b7edf), phase 1 implemented and marked done (T001-T017), phase-1 architecture receipt 1 with the blocking
ARCH-001, the operator's "remediate" decision (architecture-1-decision.md, 2026-12-31T00:43:11Z), and 12299476. That
commit amends the spec (FR-019 new, US3 scenario 6, an Edge Case, SC-003, an amendment note at L107-120), the plan
(D12 new; Constitution Check, D4, D6, D7, D9, Interface for 031, Project Structure, Phasing and Complexity Tracking),
data-model.md, contracts/exit-mapping.md and quickstart.md, and adds tasks T017a-T017c and edits T019, T029 and T032.

Repository facts used: `node tooling/speckit/bin/route-implementer.mjs N` for N = 1..3 (exit 0, rule `unmatched`);
`tooling/speckit/bin/lib/phase-paths.mjs` (task first lines only, `TASK_LINE` L22);
`.specify/extensions/squad/scripts/spec-status.sh` (check 4 `fresh: false`) and `status.sh` (plan squad round 2
`fresh: false`); `.specify/extensions/story/scripts/red.sh` accepts the label `fix-<round>` (L20);
`test_pathspec` in story-config.yml covers `tooling/speckit/test/**`.

ARCH-001 itself is carried through consistently: FR-019, plan D12, exit-mapping L13-14, data-model L8, L19-23 and
L58-61, quickstart step 2, and tasks T017a (red, `red.sh 1 fix-1`), T017b (implementation), T017c (bounded real-tree
evidence), T019/T029 (mission-shell `unit` under the bound) and T032 (`moduleRed`/`countBase` refuse a `timeout`
tool) agree on the default (300 s), the variable and its range (1-3600), the log lines, the record
`{exit: 2, cause: "timeout", ...}`, the no-retry rule and the process-tree kill. No contradiction was found between
these artifacts on the bound.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I5 | Inconsistency | HIGH | approvals.md (spec and plan approved 2026-12-30T21:57:39Z, tasks 22:21:37Z); spec.md L107-120, FR-019 L583-591; plan.md D12 L419-485; reviews/spec/check-4.md; reviews/plan/round-2 | The spec, plan, data-model, exit contract and quickstart were amended after their approvals, by an agent, under the operator's ARCH-001 "remediate" decision. The decision note says only "move the browser-run timeout task (exit 2 on timeout) into phase 1; fix test-first in phase 1". New requirement FR-019 and the design values (300 s default, `STORY_BROWSER_TOOL_TIMEOUT` 1-3600, `story-bound.mjs`, 5 s grace) have no approval row. Spec check 4 and squad round 2 are now stale (`spec-status.sh` and `status.sh` both report `fresh: false`). Earlier amendments (PLAN-ARCHITECTURE-2-002) went through spec check 4 and a new spec approval. Constitution IX leaves approving a spec, a plan and tasks to the operator. This is not a conflict in the text itself, but it becomes one if T017a-T017c start before the operator approves the amended artifacts. | Operator decision at the next gate: approve the amended spec, plan and tasks explicitly (record-gate rows), or order a fresh spec check (this needs another beyond-cap approval, since check 4 already passed the cap of 3) and a squad re-verify. Do not start T017a until then. |
| I6 | Inconsistency | MEDIUM | tasks.md T017a L159, T017b L177 (first lines); plan.md § Phasing phase 1, fix paragraph L618-622; `route-implementer.mjs 1` output | The first lines of T017a and T017b name no path. The phase 1 paths that route-implementer.mjs and review-plan.mjs derive therefore lack `tooling/speckit/bin/story-bound.mjs` and `tooling/speckit/test/story-bound.test.mjs`, although plan § Phasing phase 1 lists both. This brings back the ARCH-002 pattern that the earlier first-line edits fixed. Routing stays `unmatched` (implementer-ivan), and phase-1 `route.json` was written before the fix. | Name `tooling/speckit/test/story-bound.test.mjs` and `tooling/speckit/test/story-test-exit.test.mjs` on T017a's first line, and `tooling/speckit/bin/story-bound.mjs`, `tooling/speckit/bin/story-test.sh` and `package.json` on T017b's first line. |
| E9 | Coverage | MEDIUM | plan.md D9 L349-356 (docs/development-workflow.md known-limitation bullet); tasks.md T037 L323-329; spec FR-014 L520 | Plan D9 now requires the docs to state the bound (`STORY_BROWSER_TOOL_TIMEOUT`, default 300 s) and that a real-tree flow run selecting mission-ui gives `mission-ui.unit` 2 `timeout` until 031, with vite warm-up as a follow-up. T037's list of docs content does not include it. Spec 014's exit-mapping supersession note does not mention the `timeout` row either. The runner header is covered by T017b. | Add the D12 bound and the `timeout` known limitation to T037's `docs/development-workflow.md` content (and the `timeout` row to the spec 014 exit-mapping note). |
| U3 | Underspecification | MEDIUM | plan.md D9 "Measurements" L357-367; tasks.md T038 L330-333; spec SC-004 L634-637 | The phase 3 measurement runs the real mission-ui in fresh worktrees "with an empty `node_modules/.vite`". Under D12 the cold `unit` run is now ended at 300 s (`timeout`) instead of hanging. Neither D9 nor T038 says how such a run is recorded. #203 has a "not started" rule, but there is none for a timed-out run. Without one, the bound itself may be reported as `unit`'s cold time, or as a "lower bound", against SC-004. | In T038 (and D9 at the next plan edit), record a timed-out real-tree `unit` as "ended at the bound (`timeout`)" with the cause, not as a time against SC-004. List it for the phase gate, as T017c does. |
| I2 | Inconsistency | LOW | plan.md L10 vs approvals.md | Carried: the plan's input line still says "the spec re-gate is pending". | Update at the next plan edit. |
| I4 | Inconsistency | LOW | plan.md § Phasing phase 1 L593-621 vs tasks.md T013 L135 (plan D10) | Carried: phase 1 tasks extend `tooling/speckit/test/lib/story-env.mjs` (done), but plan § Phasing phase 1 does not name the file. | Add it at the next plan edit. |
| I8 | Inconsistency | LOW | tasks.md phase 1 "Covers" L52-54 and "Test-first" L49-50 vs plan.md § Phasing phase 1 L593-594 | The phase 1 Covers line lacks FR-019, US3 scenario 6 and D12, and the Test-first line names only the `phase` red commit. The plan's phase 1 lists FR-019 and D12, and the fix section's preamble (L151-157) gives the `fix-1` red commit. | Add FR-019, D12 and the `fix-1` red commit to the phase 1 header. |
| I9 | Inconsistency | LOW | contracts/story-suites.md L86-92 vs data-model.md L19-23, contracts/exit-mapping.md L14 | The runner-check list in story-suites.md omits the `STORY_BROWSER_TOOL_TIMEOUT` range check. data-model.md and exit-mapping.md carry it. | Add it to the list, or point to exit-mapping.md. |
| A1 | Ambiguity | LOW | spec.md FR-019 L583-591 vs reviews/phase-1/architecture-1.json ARCH-001 remedy (a) | The remedy's option (a) asked for "the bound and its value set in the spec". FR-019 leaves the default and how it is set to the plan (D12: 300 s, 1-3600). The plan makes it measurable, so implementation is not blocked. | Operator may accept the split or have the default named in FR-019 at the next spec edit. |
| U2 | Underspecification | LOW | tasks.md T036 L318-322 vs T032 L301-308 and plan.md D7 L299-302 | T036 (the `moduleRed` implementation) does not name the refusal of a tool record with `cause: "timeout"`. T032 tests it and plan D7 requires it, so test-first drives it. | Add "no tool `cause` (D12)" to T036's condition 4. |
| L1 | Underspecification | LOW | spec.md SC-003 L613-633; plan.md D5 L256; tasks.md L27-28, T006 L89, T020 L235 | Carried SPEC-4-01: the runner checks of fork PLAN-ARCHITECTURE-2-004 appear in the spec only in SC-003. plan D5 and the contracts define them, and T006/T020 test them. | None needed for implementation. |
| L2 | Inconsistency | LOW | spec.md Context L37-38 vs D-1 L70-75 and FR-012 L492; tasks.md L29-30, T011 L127, T030 L263; plan.md "Interface for 031" L503 | Carried SPEC-4-02: "031 itself changes no tooling" is outdated under operator decision D-1. Plan, contracts, quickstart and tasks follow D-1. | When the spec is next edited, add "except the transition-flag line (D-1)" at L38. |
| L3 | Coverage | LOW | spec.md FR-008 L467; tasks.md L31, T025 L250, T022 L242 | Carried SPEC-4-03: no US5 scenario or SC-003 case covers "gate self-tests not run, logged". T025 and T022 test it. | Covered by tasks. |
| L4 | Inconsistency | LOW | spec.md US6 L311; plan.md D9 L365, "Effect on other lanes" L500; tasks.md L32, T038 L330 | Carried SPEC-4-04: the worktree count is N + 3 with a scaffold and N + 2 without. Spec and plan say only N + 3. | Covered by T038. Wording at the next edit. |
| L5 | Underspecification | LOW | spec.md FR-013 L513, SC-004 L634; tasks.md L33-34, T031 L276, T038 L330 | Carried SPEC-4-05: mission-shell `unit` on the real tree is recorded as "not started (#203)", not as a time. | Covered by tasks (see U3 for the analogous `timeout` case). |
| L6 | Underspecification | LOW | spec.md Key Entities L593-604; data-model.md; tasks.md L35 | Carried SPEC-4-06: Key Entities omit the transition flag and the gate self-tests. They now also omit the tool bound. data-model.md and the contracts carry all three. | None for implementation. |
| L7 | Underspecification | LOW | tasks.md phase 3 Checkpoint L335-339; reviews/execution/architecture-2.json ARCH-006 | Carried execution receipt 2 note ARCH-006 (not folded in): the committed-tree `git grep -nF` for the expanded `STORY_BROWSER_CACHE` does not say what to do when it is unset or empty (an empty pattern matches every line). Only `PLAYWRIGHT_BROWSERS_PATH` carries "if set". | Grep each of the two variables only when set and non-empty, at least one set, and record which were checked. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit-contract-unchanged | Yes | T002, T010, T019, T029 | |
| FR-002 mission-ui-suite-unit-then-perf | Yes | T002, T007, T010 | |
| FR-003 mission-shell-unit-third-tool | Yes | T019, T021, T023, T029, T030 | |
| FR-004 offline-browser-from-cache | Yes | T001, T004, T009, T012, T013 | package configs untouched; D12 adds no optimizeDeps change |
| FR-005 browser-failure-is-2 | Yes | T001, T002, T007, T009 | |
| FR-006 missing-package-is-2 | Yes | T002, T010, T016 | |
| FR-007 no-stand-in | Yes | T005 | |
| FR-008 selection-mapping | Yes | T003, T011, T012, T018, T024, T025, T030 | |
| FR-009 no-shared-state-no-retry | Yes | T007, T010, T017a, T017b | no retry of a timed-out tool (D12) |
| FR-010 clear-caller-vars | Yes | T004, T010, T012, T013 | bound variable is not cleared (D12), tested in T017a |
| FR-011 result-file-browser-tools | Yes | T002, T009, T010, T017b | tool `cause` added |
| FR-012 browser-selected-by-own-tests | Yes | T003, T006, T011, T012, T018, T030 | |
| FR-013 cost-measured | Yes | T017, T017c, T031, T038 | see U3 |
| FR-014 spec-014-and-docs-amended | Yes | T014, T017b, T029, T037, T043 | see E9 (bound missing from T037) |
| FR-015 sync-and-tests-first | Yes | T006a, T015, T017a, T030, T036, T037 | |
| FR-016 ci-untouched | Yes | Phase 3 checkpoint | |
| FR-017 workspace-deep-red | Yes | T039, T040, T042, T043 | |
| FR-018 relative-module-red-browser-gates | Yes | T032, T033, T034, T036 | `timeout` refused (T032) |
| FR-019 browser-tool-run-bounded | Yes | T017a, T017b, T017c, T019, T029, T032 | new (ARCH-001) |
| SC-001 red-and-pass-per-browser-project | Yes | T007, T008, T023, T028 | |
| SC-002 missing-package-fixture-and-evidence | Yes | T002, T005, T016 | |
| SC-003 every-new-mapping-tested | Yes | T001-T007, T017a, T018-T026, T032 | timeout and bad-bound cases in T017a, T019 |
| SC-004 cost-recorded-and-reported | Yes | T017, T017c, T031, T038 | see U3 |
| SC-005 no-abs-path-sync-ci-identical | Yes | T001, T015, T017c, T030, Phase 3 checkpoint | see L7 |
| SC-006 workspace-deep-fixtures | Yes | T039, T040 | |
| SC-007 no-0-or-1-without-run | Yes | T002, T006, T017a | a timed-out run never 0 or 1 |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `RunnerEnvironment.STORY_BROWSER_CACHE` | data-model.md L7 | T009, T010, T012, T013 | cited; agrees |
| `RunnerEnvironment.STORY_BROWSER_TOOL_TIMEOUT` | data-model.md L8 | T017a, T017b | cited by T017b ("data-model.md") and preamble L153-154; range 1-3600, default 300, 2 before any suite, flow pass-through all agree |
| `RunnerEnvironment.STORY_TEST_BROWSER` | data-model.md L9 | T010, T012 | cited; agrees with T006 |
| `RunnerEnvironment.STORY_TEST_BROWSER_SKIPPED` | data-model.md L10 | T010, T012 | cited; agrees with T003 |
| `RunnerEnvironment.STORY_TEST_GATES` | data-model.md L11 | T029, T030 | cited in T030; agrees |
| `RunResult.browser.started` / `.cause` / `.pinned` / `.launched` | data-model.md L55-56 | T009, T010 | cited; agrees with T001 |
| `RunResult.tools.<tool>.cause` (`null` or `timeout`) | data-model.md L58-61 | T017a, T017b, T019, T032 | cited in the fix preamble (L154, "tool `cause`"); record shape in T017a/T017b matches data-model exactly |
| `RunResult.tools.<tool>.unhandled` / `.exit` / `.files` / `.outside` | data-model.md L38-39 | T010, T017b, T036 | cited in T010; agrees |
| `RunResult.files.<file>.signals` | data-model.md L57 | T010 | cited; agrees with T002 |
| verdict keys `<suite>.<tool>` | data-model.md L62-63 | T010, T030, T036 | cited; agrees |

**Constitution Alignment Issues:** none in the artifacts' content. The fix keeps test-first (red commit `fix-1`, tests
only, exit 1 by assertion, T006a's guarded import, no hang left by the red run) (VIII). A run that does not end is now
2, and a timed-out run is never 0 or 1 (VIII fail-closed). No retry and no longer bound (IX). Evidence is redacted
(VII). `ci.yml` and `gates/dormant.json` stay untouched. Process note (I5, HIGH): the amended spec, plan and tasks need
the operator's approval under IX before T017a starts. This report flags it and leaves the decision to the operator.

**Unmapped Tasks:** none. T017c is the bounded real-tree evidence (FR-013, FR-019, SC-004). The earlier mapping notes
(T006a, T008, T015, T027, T028, T035, T041) stand.

**Metrics:**

- Total Requirements: 26 (19 FR, 7 SC)
- Total Tasks: 48 (T001-T044, T006a, T017a-T017c); 18 done (T001-T017, T006a)
- Coverage % (requirements with >=1 task): 100 (26 of 26)
- Ambiguity Count: 1 (A1)
- Duplication Count: 0
- Critical Issues Count: 0

### Next Actions

- HIGH I5: the operator decides before T017a whether the ARCH-001 amendments to spec, plan and tasks are approved as
  they are (record spec, plan and tasks gate rows) or need a fresh spec check (beyond the cap) and a squad re-verify.
  `/speckit-implement` for the fix round should wait for that decision.
- MEDIUM I6: edit T017a and T017b first lines to name their paths (manual tasks.md edit), so the derived phase 1 paths
  match plan § Phasing. This is best done before the fix round starts.
- MEDIUM E9, U3: add the bound and the `timeout` known limitation to T037, and a recording rule for a timed-out
  real-tree `unit` to T038 (manual tasks.md edit; plan D9 wording at the next plan edit). Both are phase 3, so neither
  blocks the phase 1 fix round.
- LOW: I8, I9, U2 and L7 are small wording edits to tasks.md and the contract. I2, I4 are for the next plan edit. A1
  and L1-L6 are for the next spec edit, or can be accepted.
