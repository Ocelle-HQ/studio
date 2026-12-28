---
analyzed_at: 2026-12-28T16:12:00Z
input_digest: sha256:cd3073df4de5cafffc729aaf4b3fb53109467b207f4a6c1607fd909e3b3851a7
critical: 0
high: 0
medium: 1
low: 3
coverage: 100
---

## Specification Analysis Report

Feature: `specs/027-hygiene-proof-leg-cost`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/leg-cli.md, research.md (section headings), quickstart.md and approvals.md, against constitution 1.1.0.
`.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks. This run re-analyses the artifacts
after 9ce419d, which addressed the previous report (79dcaa4).

All 13 findings of that report are resolved:

- D1: T002 now has the cleanup bullet, T004 has the `renderProofMd` bullet, T015 has the option-value bullet, and
  T019 drops the contended-time note.
- C1: T008, T010 and T018 cite `Run record.<field>`.
- E1: landing steps L1 and L2 were added.
- E2 and E4: T014 has the SC-004 and sanitised-path bullets.
- E3: T012 and T021 run the D8 diff check.
- I1: the summary line is unchanged.
- I2: T012 runs without `--jobs`.
- I3: research.md § R2, quoted by the feature summary.
- I4: T001 names the fields per shape.
- U1: T001 has the failing-leg fixture.
- U2: the unfinished clean run is named `clean` in the contract, the data model, T015 and T018.
- B1: T020's placeholders point to L1 and L2.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I1 | Inconsistency | MEDIUM | tasks.md:L291-304 (L1, L2), tasks.md:L314 (Dependencies); spec.md:L205-206, L211-212 (FR-011), spec.md:L233-236 (SC-001); plan.md:L238-242 (D11) | L2 runs after L1 (`Needs: L1`). If #150 is on main before the merge, L2 merges main into the branch. That merge becomes the new final head, so L1's two runs no longer sit "at the feature's final head", which FR-011 After and SC-001 require. L2 itself records only one CI run, and SC-001 needs at least two at the final head. As ordered, the acceptance figures can end up bound to a head that is not the one merged. | Reverse the order or make it conditional. If #150 is on main, do L2's merge of main first, then take L1's two runs at the resulting head (they also give the post-#150 figure). Otherwise take L1 and file the follow-up. Mirror the change in plan D11 and quickstart steps 8-9. |
| I2 | Inconsistency | LOW | tasks.md:L185-189 (T013), tasks.md:L261 (T019); plan.md:L29-30, L155 (D6); contracts/leg-cli.md:L127; quickstart.md:L144 (step 3) | T013 measures N = 3, 4 and 5 and "fix[es] N for hygiene", and T019 wires "the N fixed in T013". But plan D6, the contract's CI section and quickstart step 3 already fix hygiene at 4. No task updates them if T013 picks 3 or 5, so the contract and the CI wiring could disagree. | Add to T013 (or T019): if the chosen N is not 4, update plan D6, contracts/leg-cli.md § CI and quickstart step 3. Or say that 4 is the default unless T013 shows a clear gain. |
| U1 | Underspecification | LOW | data-model.md:L35-36 (`Proof fragment.runs` "ordered by `id`"); tasks.md:L59-65 (T001), tasks.md:L194-196 (T014), tasks.md:L131-135 (T008) | The data model requires `runs` to hold the clean entry first, then the plant entries in `id` order. With `--jobs` > 1, runs finish out of order. No test asserts the order, T008 does not mention sorting, and the data model's validation list (L39-49) does not check it. So the rule is neither built nor enforced. | Assert the order in T001 (serial) and T014 (pooled), and say in T008/T018 that `runs` is sorted by `id` before the fragment is written. Or drop "ordered by `id`" from the data model. |
| U2 | Underspecification | LOW | contracts/leg-cli.md:L111-120; data-model.md:L47-48; tasks.md:L96-97 (T004) | The contract lists new problem messages, but none for a planted run with the wrong `expectFailPattern`, `exit` 0 or `matched: false` in the run checks (`runLeg` and `assemble`). Its `run missing/duplicated/unknown for plant <id>` calls an unknown run a "plant", even though its id is not a plant index. T004 only asserts "naming the plant or run", so tests and implementation may settle on different texts. | Add the messages for the wrong pattern and for exit/match to the contract, and word the unknown case as `unknown run <id>`. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 per-run duration, exit, stage; log and fragment | Yes | T001, T008, T009, T010 | |
| FR-002 exact `ciCommand`, one plant per tree | Yes | T003, T014, T018 | |
| FR-003 clean run exact command, exit 0, no token | Yes | T002, T014, T018 | |
| FR-004 identity matching, fail on missing, duplicate or unknown | Yes | T004, T008, T010 | Message wording (U2). |
| FR-005 gate commands' results unchanged | Yes | T012, T021 | Guarded vacuously by the D8 diff check. |
| FR-006 SC-001 without timeout, job, matrix entry or install | Yes | T016, T019 | |
| FR-007 hygiene deadline names the plant | Yes | T015, T018, T019 | |
| FR-008 checkout as found; signal cleanup | Yes | T002, T007, T014, T015, T018 | |
| FR-009 existing guards hold | Yes | T004, T005, T010, T011 | |
| FR-010 test-first | Yes | T006, T017 | Every green behaviour has a red bullet in its phase. |
| FR-011 before and after figures | Yes | T020, T022, L1, L2 | Before is an orchestrator step (unnumbered). Ordering of L1/L2 (I1). |
| FR-012 comments and docs | Yes | T009, T019, T020 | |
| FR-013 refusing stage, hygiene only | Yes | T002, T007, T008, T012 | |
| SC-001 ≤ 300 s in two final-head CI runs | Yes | L1 | I1. |
| SC-002 same plants, patterns and stages | Yes | T012, T021, L1 | |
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
| `Run record.refusingStage` | data-model.md:L13, L18-27 | T007, T008, T010 | Cited. T002 restates the rules consistently. |
| `Run record.matched` | data-model.md:L14 | T008, T010 | Cited, planted shape only. Consistent. |
| `Proof fragment.runs` | data-model.md:L35-36 | T008 | Cited. Order rule unenforced (U1). |
| `Proof fragment.jobs` | data-model.md:L37 | T008 | Cited. T009's "always 1 in phase 1" fits 1-32. |
| `Leg options.--jobs` | data-model.md:L57 | T015 (test), T018, T019 | Cited in T018. T019's "integer from 1 to 32" matches. |
| `Leg options.--deadline-ms` | data-model.md:L58 | T015 (test), T018, T019 | Cited in T018. T019's "integer > 0" matches. 480000 matches D5. |

The Pool worktree and the Trace environment file (data-model.md:L60-72) have no field table. T007 and T018 restate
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
- No product code, contract or boundary is touched (I-VI).
- Path sanitising is tested (VII, T014).
- The forks were decided by the operator (IX; approvals.md, plan Complexity Tracking).
- Commits are signed off (X).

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
- Recommended before landing: fix I1 by editing tasks.md L1/L2 (and plan D11, quickstart steps 8-9), so that SC-001's
  two runs are taken at the head that actually merges.
- Optional, in the same tasks.md/contract edit: I2 (N vs the fixed 4), U1 (`runs` order), U2 (problem messages).
- Any edit to tasks.md, plan.md, data-model.md, quickstart.md, research.md or contracts/ makes this report stale.
  Rerun `/speckit-squad-analyze` afterwards.
