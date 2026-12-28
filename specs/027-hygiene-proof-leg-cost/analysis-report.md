---
analyzed_at: 2026-12-28T16:05:35Z
input_digest: sha256:118ed3fcf7be5e7ff9c6d4a74abd228aabf68ba200e23727e4dbdd7be13e6432
critical: 1
high: 1
medium: 4
low: 7
coverage: 94
---

## Specification Analysis Report

Feature: `specs/027-hygiene-proof-leg-cost` (artifacts: spec.md, plan.md, tasks.md, data-model.md,
contracts/leg-cli.md, research.md, quickstart.md; constitution 1.1.0). No `before_analyze` or `after_analyze` hooks
are registered (`.specify/extensions.yml` has none). The feature's base is dee076e (merge-base with `origin/main`),
so FR-013's "before" refusing stages come from `research/measure-dee076e.jsonl` with no re-measurement needed.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| D1 | Constitution Alignment | CRITICAL | tasks.md:L98-100 (T007), tasks.md:L50-86 (phase 1 red T001-T006), tasks.md:L157-163 (T015), tasks.md:L109-110 (T010), tasks.md:L188-189 (T019); plan.md:L187-204 (D9 phase 1); spec.md:L199-201 (FR-010); constitution VIII | Some green tasks add behaviour that no earlier red test covers. (a) Phase 1's T007 registers the trace file and the detached process groups for the SIGINT/SIGTERM path and removes the trace file "on every exit path", but phase 1's red list (D9 phase 1, T001-T005) has no signal or cleanup test. The only signal test is T015 in phase 2, after that code has landed. FR-010 says the red tests for FR-008 come "before the code that makes them pass", and constitution VIII says "Behaviour changes start with a failing test committed on its own". (b) T010 adds "the slowest run per gate" to `renderProofMd`, and T004 has no test for it. (c) T019 adds the `--jobs` 1-32 range check, the `--deadline-ms` > 0 check and a contended-time note in the summary line. T015 tests only that the two options are refused for an untraced gate. | Add a phase 1 red test to T002 for this: on SIGINT/SIGTERM and on a normal or failing end, the traced run's process group is gone and the trace file is removed. Or move the signal registration to T018, after T015. Add red tests for the `renderProofMd` slowest-run line (T004) and for the out-of-range or non-integer `--jobs`/`--deadline-ms` values (T015). |
| C1 | Coverage | HIGH | data-model.md:L5-16 (Run record), tasks.md:L101-103 (T008), tasks.md:L107-110 (T010), tasks.md:L182 (T018) | The constrained fields of the Run record (`Run record.id`, `.expectFailPattern`, `.exit`, `.ms`, `.startMs`, `.worker`, `.refusingStage`, `.matched`) are cited field by field only in T001, a test-only task. The tasks that implement them cite less. T008 cites "data-model.md Run record" as a whole entity. T010 builds the schema from "the two run shapes of plan D7", not from data-model.md. T018 sets `startMs` and `worker` as bare names, next to a data-model.md citation for Leg options and Pool worktree, which does not count as citing these fields. | In T008 and T010, cite the fields explicitly, e.g. "data-model.md `Run record.id`, `.expectFailPattern`, `.exit`, `.ms`, `.startMs`, `.worker`, `.refusingStage`, `.matched`, per shape". In T018, cite "data-model.md `Run record.startMs` and `Run record.worker`". |
| E1 | Coverage | MEDIUM | spec.md:L205-212 (FR-011 After, After #150), spec.md:L233-236 (SC-001); plan.md:L281-283 (Phase 2 ends with FR-011 measurements), plan.md:L229-233 (D11); tasks.md:L205-206 (Checkpoint) | No task covers the acceptance figures. These are the two CI runs at the final head (SC-001), recording their per-run breakdown, the SC-002 comparison of CI refusing stages with the jsonl, and the post-#150 CI run with its D8 trigger check. The plan puts them at the end of phase 2. tasks.md moves them to a checkpoint "recorded at landing (`/ocelle-land`)", which has no ID and no owner beyond "the orchestrator relays them". | Add a numbered task, or a named landing step, that records both final-head CI runs (run id, job id, leg ms, breakdown) in `docs/ci.md` and the feature records. It should check SC-001 (≤ 300 000 ms each) and SC-002 (stages equal the jsonl), and apply the D8 trigger to the post-#150 run. Or amend plan Phases so the two documents agree. |
| E2 | Coverage | MEDIUM | spec.md:L242-245 (SC-004); tasks.md:L50-56 (T001), tasks.md:L145-156 (T014) | SC-004 asks for structural tests showing that "any per-leg setup happens once" and that "adding one plant to a fixture therefore adds exactly one planted run and nothing else". T001 and T014 check one clean run and one run per plant. No task tests that the pool worktrees and the `BASH_ENV` trace file are created once per leg, not once per plant, or compares a fixture with k plants against one with k+1. | Add both checks to T014: count the `git worktree add` calls and trace-file creations, which must equal N and 1. Run the same fixture with one more plant and assert exactly one more run and no other new side effect. |
| I1 | Inconsistency | MEDIUM | tasks.md:L188-189 (T019); contracts/leg-cli.md:L97, L99-103 | T019 says to "print the contended-time note in the summary line when `jobs` > 1 (contracts/leg-cli.md)". The contract's summary line, `gate-proof: <gate> runs <count>, sum <sum of run ms> ms, jobs <N>, leg <durationMs> ms`, has no such note. Contended time appears only as a documentation remark on `<ms>`. A test written to the contract would then fail on the implementation, or the other way round. | Either add the note's exact text to the contract's summary-line format, or remove it from T019 (the `jobs <N>` field already signals contention). |
| I2 | Inconsistency | MEDIUM | quickstart.md:L11 (step 2); tasks.md:L104-106 (T009), tasks.md:L114-117 (T012), tasks.md:L45 (phase 1 independent test); scripts/gate-proof.mjs:L32 | T012 (phase 1) runs "quickstart step 2", and that step's command passes `--jobs 1`. T009 says not to add `--jobs` until phase 2, and today's `parse` throws `unknown argument` for any flag it does not know. So T012 fails as written. The phase 1 independent test (L45) uses the command without `--jobs`, which shows the drift. | In T012, run the L45 command (no `--jobs`), or note in quickstart step 2 that `--jobs 1` applies from phase 2 on. |
| E3 | Coverage | LOW | spec.md:L184-188 (FR-005), spec.md:L116-118 (US2 AS6); plan.md:L32, L175-178 (D8) | FR-005 and US2 AS6 hold vacuously only if `check-hygiene.mjs` and the `test:scripts` command stay unchanged (D8). Nothing in the tasks confirms that they do, and FR-005 has no task. It is counted as uncovered in the coverage figure. | Add a check to T012 and T021: the diff from base to HEAD of `scripts/check-hygiene.mjs` and of the `test:scripts` script in `package.json` is empty. Otherwise FR-005's equivalence tests apply. |
| E4 | Coverage | LOW | plan.md:L88 (Constitution Check VII); tasks.md (no task) | The plan's VII check says "Worktree and trace-file paths are sanitised like `cwd`". No task or test checks that excerpts or problems from pool runs contain no absolute path, for example a pool worktree path or a path under the `tmpdir()` trace directory. | In T014, assert that a pool run's excerpt and problems hold only `<repo>`-relative paths. |
| B1 | Ambiguity | LOW | tasks.md:L194-195 (T020) | T020 commits placeholders "to be filled at landing" into `docs/ci.md`. No task fills them (see E1), so the docs can ship with placeholders. | Tie the placeholders to the task or landing step that E1 adds. |
| I3 | Inconsistency | LOW | quickstart.md:L27-28 (step 7); tasks.md:L200-203 (T022); plan.md:L230 (D11 Headroom) | The headroom result goes to different places: quickstart says "the feature summary", T022 says research.md § R2, and the plan names no place. | Pick one location (or both, explicitly) and use it in quickstart, T022 and D11. |
| I4 | Inconsistency | LOW | tasks.md:L52-54 (T001); data-model.md:L8, L14, L16 | T001 says each `runs` entry carries all eight Run record fields, `.matched` and `.expectFailPattern` included. In data-model.md the clean shape has neither field, and `additionalProperties: false` applies. Read literally, the test would require fields the schema forbids on the clean entry. | Say "the fields of its shape (clean or planted) in data-model.md Run record". |
| U1 | Underspecification | LOW | spec.md:L83-84 (US1 AS3); contracts/leg-cli.md:L106; tasks.md:L50-56 (T001) | US1 AS3 says that on a failing leg the breakdown is printed for the runs that completed, before the problems. No red test exercises a failing leg's log. | In T001, add a fixture leg with one unrefused plant and assert that the completed runs' lines come before the problem lines. |
| U2 | Underspecification | LOW | data-model.md:L58 (`--deadline-ms`); contracts/leg-cli.md:L112; plan.md:L147-148 (D5) | The deadline message lists unfinished runs as `<id> '<expectFailPattern>'`. It does not say how an unfinished clean run, which has no pattern, is named. With `--jobs` > 1 the clean run is live in the first round. | Define the clean run's token, e.g. `clean`, in the contract and data model, and cover it in T015. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 per-run duration, exit, stage; log and fragment | Yes | T001, T008, T009, T010 | |
| FR-002 exact `ciCommand`, one plant per tree | Yes | T003, T014, T018 | |
| FR-003 clean run exact command, exit 0, no token | Yes | T002, T014, T018 | |
| FR-004 identity matching, fail on missing, duplicate or unknown | Yes | T004, T008, T010 | |
| FR-005 speed-up of gate commands leaves results unchanged | No | - | Holds vacuously by plan D8. Not guarded (E3). |
| FR-006 SC-001 without timeout, job, matrix entry or install | Yes | T016, T019 | |
| FR-007 hygiene deadline names the plant | Yes | T015, T018, T019 | |
| FR-008 checkout left as found; signal cleanup | Yes | T007, T014, T015, T018 | The phase 1 part has no red test (D1). |
| FR-009 existing guards hold | Yes | T004, T005, T010, T011 | |
| FR-010 test-first | Yes | T006, T017 | D1 |
| FR-011 before and after figures | Partial | T020, T022 | The final-head CI and post-#150 figures are a checkpoint only (E1). |
| FR-012 comments and docs | Yes | T009, T019, T020 | |
| FR-013 refusing stage, hygiene only | Yes | T002, T007, T008, T012 | |
| SC-001 ≤ 300 s in two final-head CI runs | Partial | T019 (wiring) | Measurement is a checkpoint only (E1). |
| SC-002 same plants, patterns and stages | Yes | T012, T021 | The CI comparison is at landing (E1). |
| SC-003 slowest run visible from one log | Yes | T009 | |
| SC-004 fixed costs once, one run per plant | Yes | T001, T014 | "Setup once" and "+1 plant" are not tested (E2). |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Run record.id` | data-model.md:L7 | T008, T010 | Entity-level citation only (C1). |
| `Run record.expectFailPattern` | data-model.md:L8 | T008, T010 | Entity-level citation only (C1). Clean-shape wording in T001 (I4). |
| `Run record.exit` | data-model.md:L9 | T008, T010 | Entity-level citation only (C1). |
| `Run record.ms` | data-model.md:L10 | T008, T010 | Entity-level citation only (C1). |
| `Run record.startMs` | data-model.md:L11 | T008, T018 | Bare name in T018 (C1). |
| `Run record.worker` | data-model.md:L12 | T008, T018 | Bare name in T018 (C1). |
| `Run record.refusingStage` | data-model.md:L13, L18-27 | T007, T008 | Entity-level citation only (C1). T002 restates the rules consistently. |
| `Run record.matched` | data-model.md:L14 | T008, T010 | Entity-level citation only (C1). Clean-shape wording (I4). |
| `Proof fragment.runs` | data-model.md:L35-36 | T008, T010 | Cited in T008 ("`runs` ... per data-model.md ... Proof fragment"). Consistent. |
| `Proof fragment.jobs` | data-model.md:L37 | T008, T009, T010 | Cited in T008. T009's "always 1 in phase 1" is consistent with 1-32. |
| `Leg options.--jobs` | data-model.md:L57 | T018, T019 | Cited in T018. T019's "1 to 32" matches. |
| `Leg options.--deadline-ms` | data-model.md:L58 | T018, T019 | Cited in T018. T019 restates no range. 480000 matches D5. |

The Pool worktree and the Trace environment file (data-model.md:L60-72) are entities without a field table. T018 and
T007 restate their rules (mkdtemp base, cleanliness, mode 0600) consistently.

**Constitution Alignment Issues:**

- D1 (VIII, test-first): phase 1 signal and trace-file cleanup, the `renderProofMd` slowest-run line, and the
  validation of the option ranges and the contended-time note are implemented without a red test first.
- Principles I-VII, IX and X: no conflict found. No product code, contract or boundary is touched. The operator
  decided the forks (approvals.md, plan Complexity Tracking). Commits are signed off.

**Unmapped Tasks:** T013 (pool-mix measurement) serves plan D1/D6 choosing N, which supports FR-006 and SC-001
indirectly. T012 and T021 are verification runs. None is out of scope.

**Metrics:**

- Total Requirements: 17 (FR-001 to FR-013, SC-001 to SC-004)
- Total Tasks: 22 (T001 to T022)
- Coverage %: 94 (16 of 17 have at least one task; FR-005 has none. FR-011 and SC-001 are partial.)
- Ambiguity Count: 1
- Duplication Count: 0
- Critical Issues Count: 1

## Next Actions

- Resolve D1 before `/speckit-implement`: edit tasks.md (and plan D9 to match). Either add a phase 1 red test for
  signal and exit-path cleanup of the trace file and process groups, or move that registration to T018. Also add red
  tests for the `renderProofMd` line and the option ranges.
- Fix C1 by editing tasks.md so T008, T010 and T018 cite the Run record fields as `data-model.md` `Run record.<field>`.
- Medium items. E1: add a numbered task or landing step for the SC-001/SC-002 CI figures and the post-#150 run. E2:
  add the SC-004 structural checks to T014. I1: reconcile T019 with the contract's summary line. I2: drop `--jobs 1`
  from T012's phase 1 run.
- The LOW items (E3, E4, B1, I3, I4, U1, U2) can be done in the same tasks.md edit.
- Then rerun `/speckit-squad-analyze`, since any edit to tasks.md, plan.md or contracts/ makes this report stale.
