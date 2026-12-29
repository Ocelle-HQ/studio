---
analyzed_at: 2026-12-29T00:50:13Z
input_digest: sha256:fa2867c2e3ba7ffb4d4045ebd5ac25374e3cf2bbcb9327be7e678b86e5cd848a
critical: 0
high: 0
medium: 0
low: 5
coverage: 100
---

## Specification Analysis Report

Feature: `specs/027-hygiene-proof-leg-cost`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/leg-cli.md, quickstart.md, research.md § R2, approvals.md, reviews/spec/check-3.md and
reviews/phase-2/architecture-1-decision.md, checked against constitution 1.1.0. `.specify/extensions.yml` registers
no `before_analyze` or `after_analyze` hooks.

This run replaces the report on 8be52600, which went stale with e91d19f5 ("L2 states the SC-002 comparison for 29
plants"). That commit changes only tasks.md: landing task L2's SC-002 bullet (tasks.md L337-346). No other
artifact in the digest changed. T001 to T022 are done; only the landing steps L1 and L2 are open.

Facts checked for this run:

- The new L2 text cites the operator's ARCH-001 overrule. `reviews/phase-2/architecture-1-decision.md` records it
  (2026-12-28T21:17:36Z, overrule, operator id, HEAD 1cedd9a): "SC-002 covers every plant.json plant at final head:
  27 from dee076e keep stages+patterns, plants added on main each refused by own pattern, L2 checks both". L2 now
  states exactly that comparison, so it is not an agent's own reading of SC-002 (constitution VIII, IX).
- L2's first part matches `research/measure-dee076e.jsonl` (27 plant lines plus the clean line, 28 lines) and the
  stage split quoted in quickstart step 2 (index 1 for 25 plants, 2 for `plant-hygiene-node-test`, 0 for the sync
  plant). L2's second part names ids 27 `[licence-field]` and 28 `[email-address]` from #74, which matches
  research.md L145-157. Both parts fail closed: any difference, a plant not refused or a pattern not matched stops
  landing ("do not merge").
- The ARCH-001 at tasks.md L105 is the execution review's finding (helper migration), a different finding with the
  same id. L2 removes the ambiguity by citing the phase-2 decision file by path.
- The SC-001 facts of the previous report are unchanged: the operator's re-approval at 19eab2d, the 480000 ms
  deadline, #150 on main and in the branch, 29 plants at HEAD.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| U2 | Underspecification | LOW | spec.md:L242-244 (SC-002 "the same 27 plants"), spec.md:L91-93 (US2 "every one of the 27 plants"); tasks.md:L337-346 (L2 SC-002); reviews/phase-2/architecture-1-decision.md | Was MEDIUM; the task side is resolved. L2 now writes the 29-plant comparison down in two parts: the 27 dee076e plants by pattern and recorded stage, and each plant added since refused by its own pattern with its stage recorded. It rests on the operator's ARCH-001 overrule, so the landing runner no longer has to interpret it. What is left: the spec text still says "the same 27 plants" (SC-002) and "every one of the 27 plants" (US2), so the spec and the acceptance task describe the plant set differently. The operator's recorded decision covers the gap, and execution is not affected. | Optional: reword SC-002 and US2 to match the overrule ("the 27 plants of the before run keep their stages and patterns; every plant added since is refused by its own pattern"). A spec edit needs the operator's spec gate again. |
| U3 | Underspecification | LOW | spec.md:L233-241 (SC-001); tasks.md:L334-336 (L2); reviews/spec/check-3.md SPEC-3-02 | Carried, unchanged. The amended SC-001 has three clauses: proven, at most 480 s, and below about 592 s. Only "proven" can fail on its own. 480 s is the leg's own `--deadline-ms`, and reaching it kills the leg with no fragment, so a proven leg is always under 480 s. 480 < 592 makes the third clause follow from the second, and 592 s is a lower bound taken from a cancelled run. L2's check works, but SC-001 no longer measures any speed-up from this feature. This is what the operator approved, so it is recorded and not reopened. | Optional: state outright that SC-001 is "proven in each of two final-head CI runs, within the leg deadline". Keep the duration figures as FR-011 evidence. |
| I2 | Inconsistency | LOW | spec.md:L88 (US2 title "fits comfortably"), spec.md:L90 ("well within its 10-minute job timeout"), spec.md:L46 (Background "fit comfortably"); spec.md:L233 (SC-001); reviews/spec/check-3.md SPEC-3-03 | Carried, unchanged. US2 and the Background still promise comfortable headroom. The criterion that US2 points to now accepts up to 80 % of the job timeout, and the post-#150 CI figures (327.5 s and 341.6 s) use 55-57 %. Story and criterion describe different goals. Execution is not affected, because L2 checks SC-001. | Optional: reword US2 to "fits within its leg deadline" and point to #179/#180 for the comfortable-headroom goal. |
| U1 | Underspecification | LOW | tasks.md:L57 (phase 1 red preamble, "T007 adds the seam"), tasks.md:L95 (T004), tasks.md:L133 (T007), tasks.md:L144 (T008) | Carried. e91d19f5 edited tasks.md but left the preamble as it was. The red preamble says T007 adds the validation seam, but the identity validation is built in T008. T001 to T011 are done, and phase 1 was reviewed and approved (reviews/phase-1/round-1.md), so the gap no longer affects execution. | No action needed. |
| I1 | Inconsistency | LOW | plan.md:L253 (D11 "Phase 1 head"); quickstart.md:L31-32 (step 8); tasks.md:L182-183 (phase 1 checkpoint); research.md:L93 | Carried, still present. Plan D11 and quickstart step 8 file a CI run at the phase 1 head under FR-011, labelled "serial breakdown on the new harness". research.md L93 records only the local run at b26dd00 under that label, and no task records the CI run. FR-011 does not require this figure. | Drop the FR-011 tag from quickstart step 8 and call it a check, or record the phase 1 CI run's ids in research.md § R2. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 per-run duration, exit, stage; log and fragment | Yes | T001, T003, T008, T009, T010 | Done. |
| FR-002 exact `ciCommand`, one plant per tree | Yes | T003, T014, T018 | Done. |
| FR-003 clean run exact command, exit 0, no token | Yes | T002, T014, T018 | Done. |
| FR-004 identity matching, fail on missing, duplicate or unknown | Yes | T004, T008, T010 | Done. Seam wording (U1). |
| FR-005 gate commands' results unchanged | Yes | T012, T021 | Vacuous by the D8 diff check. D8's scope stays as it was (no CPU reduction here). |
| FR-006 SC-001 without timeout, job, matrix entry or install | Yes | T016, T019 | Done. |
| FR-007 hygiene deadline names the plant | Yes | T015, T018, T019 | Done. The 480000 deadline is also SC-001's bound now. |
| FR-008 checkout as found; signal cleanup | Yes | T002, T007, T014, T015, T018 | Done. |
| FR-009 existing guards hold | Yes | T004, T005, T010, T011 | Done. |
| FR-010 test-first | Yes | T006, T017 | Red records in reviews/phase-1, reviews/phase-2. |
| FR-011 before and after figures | Yes | T020, T022, L1, L2 | Post-#150 CI figures are in research.md § R2. The phase 1 CI figure is not recorded (I1, not required). |
| FR-012 comments and docs | Yes | T009, T019, T020 | Done. |
| FR-013 refusing stage, hygiene only | Yes | T002, T007, T008, T012, L2 | |
| SC-001 proven, at most 480 s, below serial baseline, in two final-head CI runs | Yes | L1, L2 | Amended at 152defd8 and approved by the operator at 19eab2d. The clauses are redundant (U3). |
| SC-002 same plants, patterns and stages | Yes | T012, T021, L2 | L2 states the 29-plant comparison per the operator's ARCH-001 overrule. Spec wording still says 27 (U2, LOW). |
| SC-003 slowest run visible from one log | Yes | T001, T009 | Done. |
| SC-004 fixed costs once, one run per plant | Yes | T001, T014 | Done. |

**Constrained-Field Coverage:**

data-model.md has not changed since the last report, and neither have the cited tasks; e91d19f5 touches only L2.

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
| `Proof fragment.runs` | data-model.md:L35-37 | T008, T018 | Cited. The sort order matches. |
| `Proof fragment.jobs` | data-model.md:L38 | T008 | Cited. Consistent with 1-32. |
| `Leg options.--jobs` | data-model.md:L60 | T015 (test), T018, T019 | Cited in T018. "Integer from 1 to 32" matches. |
| `Leg options.--deadline-ms` | data-model.md:L61 | T015 (test), T018, T019 | Cited in T018. "Integer > 0" and `480000` match D5 and the amended SC-001 bound. |

**Constitution Alignment Issues:** None.

- VIII and IX: the relaxed SC-001 rests on an operator decision with the operator's id (approvals.md spec row at
  19eab2d). L2's broadened SC-002 comparison rests on the operator's ARCH-001 overrule
  (reviews/phase-2/architecture-1-decision.md). No standard is relaxed without approval; L2 adds checks for the
  new plants and keeps every check for the 27 earlier ones. Each phase has a tests-only red commit with its red
  record (T006, T017).
- IX, gate note (not a finding): tasks.md changed again at e91d19f5, and plan.md and tasks.md changed at 152defd8.
  Both are after the last plan approval (9dbbf7a) and the last tasks approval (e8c42e6). The changes restate
  operator decisions (the spec re-approval at 19eab2d and the ARCH-001 overrule). Even so, these artifacts' gates
  are the operator's to re-record at the current head, if the flow requires it before landing goes on.
- VII: the edit adds no absolute paths.
- X: e91d19f5 is signed off. Agents do not merge (L1 merges main into the feature branch only).

**Unmapped Tasks:** T013 (pool-mix measurement) supports FR-006 by fixing N. T012 and T021 are verification runs.
None is out of scope.

**Metrics:**

- Total Requirements: 17 (FR-001 to FR-013, SC-001 to SC-004)
- Total Tasks: 24 (T001 to T022, landing steps L1 and L2; 22 done, 2 open)
- Coverage %: 100 (17 of 17 requirements have at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There are no CRITICAL, HIGH or MEDIUM findings. Landing (L1, L2) may go on.
- U2 is settled for execution: L2 now states the SC-002 comparison over 29 plants. Optional: bring SC-002 and US2
  in line with it via `/speckit-specify` refinement; a spec edit needs the operator's spec gate again.
- Optional: U3 and I2 (spec wording after the SC-001 amendment), U1 and I1 (wording carried over).
- The operator re-records the plan and tasks gates at the current head, if the flow requires it after 152defd8 and
  e91d19f5.
- Any edit to tasks.md, plan.md, data-model.md, quickstart.md, research.md, spec.md or contracts/ makes this report
  stale. Run `/speckit-squad-analyze` again afterwards.
