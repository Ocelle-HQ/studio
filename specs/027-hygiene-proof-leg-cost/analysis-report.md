---
analyzed_at: 2026-12-28T16:35:00Z
input_digest: sha256:3333ba91f36707f6f709747e43563337dda71e19c47d18f31b50df1e2bf162e2
critical: 0
high: 0
medium: 0
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/027-hygiene-proof-leg-cost`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/leg-cli.md, quickstart.md, research.md (section headings), approvals.md, checked against constitution 1.1.0.
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks. This run analyses the artifacts at
8fde0ee ("architecture execution 1 fixes"), which addressed the previous report (f2686b5) and the architecture
receipt.

All four findings of the previous report are resolved:

- I1: L1 now settles the final head first, merging main if #150 is on it. L2 then takes the two SC-001 runs at that
  head (tasks.md L316-340, plan D11, quickstart step 9).
- I2: T013 updates plan D6, contracts/leg-cli.md § CI and quickstart step 3 when N is not 4. Plan D6 and the contract
  say 4 is the default.
- U1: data-model.md `Proof fragment.runs` states the sort. T001 and T014 assert the order, and T008 and T018 sort.
- U2: the contract lists the wrong-pattern, exit-0 and not-matched messages, and words the unknown case as
  `unknown run <id>`.

Facts checked for this run:

- The feature's base, `git merge-base origin/main HEAD`, is dee076e. So `research/measure-dee076e.jsonl` is the right
  before-stage source under FR-013, and no re-run of the method is needed.
- #150's head (`origin/claude/tooling-story-test-suites`) changes `test:scripts` in `package.json`. It does not
  change `gates/plants/hygiene/plant.json`, `scripts/check-hygiene.mjs` or `ci.yml`.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U1 | Underspecification | LOW | tasks.md:L54-57 (phase 1 red preamble), tasks.md:L97-99 (T004), tasks.md:L133-143 (T007), tasks.md:L144-151 (T008) | T004 asserts that a missing, duplicated or unknown run, a wrong `expectFailPattern`, exit 0 and `matched: false` each fail in `runLeg`'s validation. `runLeg` builds `runs` itself, so a test can only inject such runs through an exported validator (a seam). The preamble says "T007 adds the seam", but T007 (traced runner) lists no seam, and the identity validation is built in T008, which does not mention exporting one. The red test and the implementation may then disagree on the seam's name and signature. | Name the seam in the preamble (for example an exported `runsProblems(runs, plants, { traced })`) and move "adds the seam" to T008, which is also what T010's `assemble` check can call. |
| U2 | Underspecification | LOW | tasks.md:L322-329 (L1), tasks.md:L336-337 (L2 SC-002); spec.md:L217-220 (FR-013), spec.md:L237-239 (SC-002) | L2 compares the final head's CI refusing stages with fixed expectations ("index 1 for 25 plants, 2 for `plant-hygiene-node-test`, 0 for the sync plant"). Those come from the 27 plants and the four-stage `ciCommand` at dee076e. L1 may merge main into the branch first. If main gained or changed a hygiene plant, or changed the hygiene `ciCommand`, by then, SC-002's "same 27 plants" and the fixed indexes no longer apply, and no artifact says what the comparison is. #150's head changes neither today, so this is an edge case. | In L2, say what happens when the final head's `plant.json` or hygiene `ciCommand` differs from dee076e: compare the plants common to both and record the new ones, or stop and report to the operator. |
| I1 | Inconsistency | LOW | plan.md:L243 (D11 "Phase 1 head"), plan.md:L22, L292; quickstart.md:L31-32 (step 8); tasks.md:L178-179 (T012), tasks.md:L182-183 (phase 1 checkpoint) | Plan D11 lists the CI run at the phase 1 head as a labelled figure ("serial breakdown on the new harness"), and quickstart step 8 files it under FR-011. No task or landing step records that CI run's figures. T012 records only the local leg under the same label, and the checkpoint says only that CI runs the leg. FR-011 does not require this figure, so nothing is missing for acceptance. But plan and quickstart suggest it is recorded, and the label covers two different measurements. | Either add to the phase 1 checkpoint (or T013) that the phase 1 head's CI run id, job id and per-run lines are recorded in research.md § R2 as "serial breakdown on the new harness (CI)", or drop the FR-011 tag from quickstart step 8 and call it a check, not a record. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 per-run duration, exit, stage; log and fragment | Yes | T001, T003, T008, T009, T010 | |
| FR-002 exact `ciCommand`, one plant per tree | Yes | T003, T014, T018 | |
| FR-003 clean run exact command, exit 0, no token | Yes | T002, T014, T018 | |
| FR-004 identity matching, fail on missing, duplicate or unknown | Yes | T004, T008, T010 | Seam naming (U1). |
| FR-005 gate commands' results unchanged | Yes | T012, T021 | Vacuous by the D8 diff check, which stops and reports if it fails. |
| FR-006 SC-001 without timeout, job, matrix entry or install | Yes | T016, T019 | |
| FR-007 hygiene deadline names the plant | Yes | T015, T018, T019 | |
| FR-008 checkout as found; signal cleanup | Yes | T002, T007, T014, T015, T018 | |
| FR-009 existing guards hold | Yes | T004, T005, T010, T011 | T004 migrates the existing assemble tests (ARCH-001). |
| FR-010 test-first | Yes | T006, T017 | Every green behaviour has a red bullet in its phase. |
| FR-011 before and after figures | Yes | T020, T022, L1, L2 | Before is an orchestrator step (unnumbered). Phase 1 CI figure not recorded (I1, not required). |
| FR-012 comments and docs | Yes | T009, T019, T020 | |
| FR-013 refusing stage, hygiene only | Yes | T002, T007, T008, T012, L2 | |
| SC-001 at most 300 s in two final-head CI runs | Yes | L1, L2 | |
| SC-002 same plants, patterns and stages | Yes | T012, T021, L2 | Edge case when main changes plants (U2). |
| SC-003 slowest run visible from one log | Yes | T001, T009 | |
| SC-004 fixed costs once, one run per plant | Yes | T001, T014 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Run record.id` | data-model.md:L7 | T008, T010 | Cited explicitly. Consistent with plan D7. |
| `Run record.expectFailPattern` | data-model.md:L8 | T008, T010 | Cited, planted shape only. Consistent. |
| `Run record.exit` | data-model.md:L9 | T008, T010 | Cited. Consistent. |
| `Run record.ms` | data-model.md:L10 | T008, T010 | Cited. Consistent. |
| `Run record.startMs` | data-model.md:L11 | T008, T010, T018 | Cited. Consistent. |
| `Run record.worker` | data-model.md:L12 | T008, T010, T018 | Cited. Consistent (0 for clean, D1). |
| `Run record.refusingStage` | data-model.md:L13, L18-27 | T008, T010 | Cited. T002 and T004 restate the rules consistently. |
| `Run record.matched` | data-model.md:L14 | T008, T010 | Cited, planted shape only. Consistent. |
| `Proof fragment.runs` | data-model.md:L35-37 | T008, T018 | Cited. Sort order in T008 and T018 matches the data model. |
| `Proof fragment.jobs` | data-model.md:L38 | T008 | Cited. T009's "always 1 in phase 1" fits 1-32. |
| `Leg options.--jobs` | data-model.md:L60 | T015 (test), T018, T019 | Cited in T018. T019's "integer from 1 to 32" matches. |
| `Leg options.--deadline-ms` | data-model.md:L61 | T015 (test), T018, T019 | Cited in T018. T019's "integer > 0" and `480000` match D5. |

The Pool worktree and the Trace environment file (data-model.md:L63-75) have no field table. T007 and T018 restate
their rules (mkdtemp base, cleanliness, mode 0600, removal on every exit path) consistently.

**Constitution Alignment Issues:** None.

- VIII: each phase opens with a tests-only red commit (T006, T017), and every green behaviour has a red bullet:
  - T007 by T002;
  - T008 by T001, T002 and T004;
  - T009 by T001;
  - T010 by T004;
  - T011 by T005;
  - T018 by T014 and T015;
  - T019 by T015 and T016.

  T006 names the existing tests that the migration leaves red by assertion.
- I to VI: no product code, `contracts/` or boundary is touched.
- VII: path sanitising is tested (T014). Throwaway scripts and merges stay uncommitted (T013, T022).
- IX: the operator decided the forks (approvals.md, plan Complexity Tracking). L1 merges main into the feature branch
  only; no agent merges into main.
- X: commits are signed off (T006, T017, L1).

**Unmapped Tasks:** T013 (pool-mix measurement) supports FR-006 and SC-001 by fixing N. T012 and T021 are
verification runs. None is out of scope.

**Metrics:**

- Total Requirements: 17 (FR-001 to FR-013, SC-001 to SC-004)
- Total Tasks: 24 (T001 to T022, landing steps L1 and L2)
- Coverage %: 100 (17 of 17 requirements have at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- No CRITICAL or HIGH issues: `/speckit-implement` may proceed.
- Optional, in one tasks.md edit:
  - U1: name the validation seam and move it to T008.
  - U2: state L2's comparison when main changes the plant set or `ciCommand`.
  - I1: record the phase 1 CI figure, or drop its FR-011 tag in quickstart step 8.
- Any edit to tasks.md, plan.md, data-model.md, quickstart.md, research.md, spec.md or contracts/ makes this report
  stale. Rerun `/speckit-squad-analyze` afterwards.
