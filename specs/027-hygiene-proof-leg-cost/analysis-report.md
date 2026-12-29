---
analyzed_at: 2026-12-29T03:25:58Z
input_digest: sha256:bab08327b3c9b984bfaf5825549beee64cb828b205bca187538b8c15e442c3b4
critical: 0
high: 0
medium: 0
low: 8
coverage: 100
---

## Specification Analysis Report

Feature: `specs/027-hygiene-proof-leg-cost`. Artifacts read: spec.md, plan.md, tasks.md, data-model.md,
contracts/leg-cli.md, quickstart.md, research.md § R2 and § R4, approvals.md, reviews/phase-2/round-2.md,
reviews/phase-2/round-2-fixes.md and reviews/phase-2/architecture-1-decision.md, checked against constitution
1.1.0. `.specify/extensions.yml` registers no `before_analyze` or `after_analyze` hooks.

This run replaces the report on 5979ac85. Since then, these digest artifacts changed:

- ce59fbe7 (the reason for this run): plan.md D3 now runs the traced `ciCommand` as `/bin/bash -c` (a fixed path,
  not a `PATH` lookup, with the run's environment unchanged). Once per leg, before any run, it probes `/bin/bash`'s
  version and refuses the leg below 4.1 or when there is no usable `/bin/bash`. contracts/leg-cli.md adds the
  refusal message `stage tracing needs bash 4.1 or later at /bin/bash (found <X.Y>)` / `(found none)`. Both cite
  reviews/phase-2/round-2.md OP-01 and OP-02.
- 8787c5d9, 2522232e, b2934893 and 79b71e7d: research.md § R2 landing records (the L2 CI runs at b9883493, 9fa511d8
  and c615a3b6, and a third run at a7640e08). These end by saying that the operator's code fix moves L2's two runs to
  the head after that fix (research.md L195-198).

spec.md, tasks.md, data-model.md and quickstart.md are unchanged.

Facts checked for this run:

- The plan and contract text match the operator's decision in reviews/phase-2/round-2.md. OP-01 asks for
  `/bin/bash` with `PATH` unchanged for the `ciCommand`. OP-02 asks for a version probe before the first traced
  run, the exact refusal text, and "no design change: a traced planted run still never records a null stage". D3
  also says this.
- The code already does what D3 now describes (8d6f5ea5, `scripts/gate-proof/lib.mjs`). `TRACED_BASH = '/bin/bash'`
  is at L188 and `probeBashVersion` at L196. `runLeg` takes a `probeBash` seam (L473) and checks it for traced gates
  at L482. That fix was test-first: red commit 9239be34 (`red-commits` label `fix-2`, `red-fix-2.log`), with the red
  tests listed in round-2-fixes.md. The plan and contract caught up with the code afterwards, as round-2-fixes.md
  says ("plan.md D3 still says `bash -c`; ... left to the planner").
- "Below 4.1 (no `BASH_XTRACEFD`)" is correct: bash added `BASH_XTRACEFD` in 4.1.
- The refusal fits FR-013 and data-model.md `Run record.refusingStage`. A traced leg either refuses before any run
  or traces every stage, so no planted run records `null` on a traced gate. No data-model field changes.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Coverage | LOW | plan.md:L124-131 (D3 `/bin/bash`, version probe); contracts/leg-cli.md:L54-56 (refusal message); plan.md:L205-235 (D9 test list); tasks.md:L133-142 (T007), L144-150 (T008) | New. The `/bin/bash` runner and the bash 4.1 probe and refusal are in plan D3 and the contract, but no task in tasks.md names them, and D9 lists no test for them. They were built and tested outside the task list, in the phase 2 review fix loop: OP-01 and OP-02, red commit 9239be34, fix 8d6f5ea5, with the tests named in reviews/phase-2/round-2-fixes.md. They are not untested and execution is not affected, but tasks.md and D9 no longer list everything the plan specifies. | Optional: add a line to T007 (or a done follow-up task) and a D9 phase 2 bullet that point to reviews/phase-2/round-2.md OP-01/OP-02 and the round-2-fixes.md tests. Do not add new work: the fix is done. |
| I3 | Inconsistency | LOW | tasks.md:L137 (T007 "`bash -c` spawned `detached`"); plan.md:L124-127 (D3 "`/bin/bash -c <ciCommand>`, a fixed path rather than a `PATH` lookup") | New. T007 still describes the traced runner as `bash -c`. D3 now says `/bin/bash -c` and rules out a `PATH` lookup. Read alone, the task describes the form that SonarCloud S4036 flagged. T007 is done, and the code follows D3 (lib.mjs L188), so this is wording left behind on a finished task. That is why it is LOW and not MEDIUM drift. | Optional: change T007 to "`/bin/bash -c` (plan D3)" in the same edit as C1. |
| I4 | Inconsistency | LOW | docs/ci.md:L237-244 ("at the final code and workflow head ... 9fa511d8 ... c615a3b6"); research.md:L195-198 ("L2's two runs move to the head after that fix"); tasks.md:L322, L331-349 (L1, L2, unchecked) | New. docs/ci.md still calls 9fa511d8/c615a3b6 the final code head and lists those two runs as the L2 pair. Since 8d6f5ea5 changed `lib.mjs`, that is no longer true, and research.md § R2 says so. tasks.md is consistent: L1 and L2 are open, and L2 requires two runs at the final head. docs/ci.md is outside the digest, but L2 writes to it, and SC-001 and SC-002 need two runs at the post-fix head (round-2.md Notes). | During L2: take the two runs at the post-fix final head and replace the docs/ci.md "final code head" paragraph. Keep the earlier runs as history. |
| U2 | Underspecification | LOW | spec.md:L242-244 (SC-002 "the same 27 plants"), spec.md:L91-93 (US2 "every one of the 27 plants"); tasks.md:L337-346 (L2 SC-002); reviews/phase-2/architecture-1-decision.md | Carried, unchanged. L2 states the 29-plant comparison from the operator's ARCH-001 overrule, and research/sc002-compare.mjs runs it. The spec text still says 27 plants. The operator's recorded decision covers the gap, and execution is not affected. | Optional: reword SC-002 and US2 to match the overrule. A spec edit needs the operator's spec gate again. |
| U3 | Underspecification | LOW | spec.md:L233-241 (SC-001); tasks.md:L334-336 (L2); reviews/spec/check-3.md SPEC-3-02 | Carried, unchanged. The 480 s clause is implied by "proven", because the leg's own `--deadline-ms` is 480000. "Below about 592 s" then follows from it. SC-001 no longer measures a speed-up. The operator approved this (19eab2d). | Optional: state SC-001 as "proven in each of two final-head CI runs, within the leg deadline". |
| I2 | Inconsistency | LOW | spec.md:L88 (US2 title "fits comfortably"), spec.md:L90 ("well within"), spec.md:L46 (Background); spec.md:L233 (SC-001); reviews/spec/check-3.md SPEC-3-03 | Carried, unchanged. US2 promises comfortable headroom, but SC-001 accepts up to 80 % of the job timeout. The recorded CI legs (250-344 s) are 42-57 % of it. | Optional: reword US2 to "fits within its leg deadline" and point to #179/#180. |
| U1 | Underspecification | LOW | tasks.md:L57 (phase 1 red preamble, "T007 adds the seam"), tasks.md:L95 (T004), tasks.md:L133 (T007), tasks.md:L144 (T008) | Carried. The red preamble says T007 adds the validation seam, but T008 builds the identity validation. Phase 1 is done and approved. | No action needed. |
| I1 | Inconsistency | LOW | plan.md:L259 (D11 "Phase 1 head"; was L253 before ce59fbe7 added six lines above it); quickstart.md:L31-32 (step 8); tasks.md:L182-183; research.md:L93 | Carried. D11 and quickstart step 8 file a phase 1 CI run under FR-011. Only the local run at b26dd00 is recorded under that label. FR-011 does not require this figure. | Drop the FR-011 tag from quickstart step 8, or record the phase 1 CI run ids in research.md § R2. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 per-run duration, exit, stage; log and fragment | Yes | T001, T003, T008, T009, T010 | Done. |
| FR-002 exact `ciCommand`, one plant per tree | Yes | T003, T014, T018 | Done. `/bin/bash -c` still passes the `ciCommand` byte for byte (round-2-fixes.md OP-01 test). |
| FR-003 clean run exact command, exit 0, no token | Yes | T002, T014, T018 | Done. |
| FR-004 identity matching, fail on missing, duplicate or unknown | Yes | T004, T008, T010 | Done. Seam wording (U1). |
| FR-005 gate commands' results unchanged | Yes | T012, T021 | Vacuous by the D8 diff check. |
| FR-006 SC-001 without timeout, job, matrix entry or install | Yes | T016, T019 | Done. The bash probe adds no install. |
| FR-007 hygiene deadline names the plant | Yes | T015, T018, T019 | Done. |
| FR-008 checkout as found; signal cleanup | Yes | T002, T007, T014, T015, T018 | Done. The refusal happens before the trace file and the pool exist (round-2-fixes.md). |
| FR-009 existing guards hold | Yes | T004, T005, T010, T011 | Done. |
| FR-010 test-first | Yes | T006, T017 | Red records in reviews/phase-1 and reviews/phase-2, plus fix-2 (9239be34) for OP-01/OP-02. |
| FR-011 before and after figures | Yes | T020, T022, L1, L2 | The post-fix final-head runs are still to come (I4). Phase 1 CI figure not recorded (I1, not required). |
| FR-012 comments and docs | Yes | T009, T019, T020 | docs/ci.md traced runner bullet updated by the OP-01 fix. |
| FR-013 refusing stage, hygiene only | Yes | T002, T007, T008, T012, L2 | The D3 probe keeps "no null stage on a traced run" true. The plan element itself has no task (C1). |
| SC-001 proven, at most 480 s, below serial baseline, in two final-head CI runs | Yes | L1, L2 | Must be taken again at the post-fix head (research.md L195-198). Redundant clauses (U3). |
| SC-002 same plants, patterns and stages | Yes | T012, T021, L2 | 29-plant comparison per ARCH-001 overrule. Spec still says 27 (U2). |
| SC-003 slowest run visible from one log | Yes | T001, T009 | Done. |
| SC-004 fixed costs once, one run per plant | Yes | T001, T014 | Done. The probe runs once per leg (round-2-fixes.md "probed exactly once"). |

**Constrained-Field Coverage:**

data-model.md and the tasks that cite it have not changed. ce59fbe7 adds no field and no constraint.

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Run record.id` | data-model.md:L7 | T008, T010 | Cited explicitly. Consistent with plan D7. |
| `Run record.expectFailPattern` | data-model.md:L8 | T008, T010 | Cited, planted shape only. Consistent. |
| `Run record.exit` | data-model.md:L9 | T008, T010 | Cited. Consistent. |
| `Run record.ms` | data-model.md:L10 | T008, T010 | Cited. Consistent. |
| `Run record.startMs` | data-model.md:L11 | T008, T010, T018 | Cited. Consistent. |
| `Run record.worker` | data-model.md:L12 | T008, T010, T018 | Cited. Consistent (0 for clean, D1). |
| `Run record.refusingStage` | data-model.md:L13, L18-27 | T008, T010 | Cited. The D3 probe adds no null case. |
| `Run record.matched` | data-model.md:L14 | T008, T010 | Cited, planted shape only. Consistent. |
| `Proof fragment.runs` | data-model.md:L35-37 | T008, T018 | Cited. Sort order matches. |
| `Proof fragment.jobs` | data-model.md:L38 | T008 | Cited. Consistent with 1-32. |
| `Leg options.--jobs` | data-model.md:L60 | T015 (test), T018, T019 | Cited in T018. "Integer from 1 to 32" matches. |
| `Leg options.--deadline-ms` | data-model.md:L61 | T015 (test), T018, T019 | Cited in T018. "Integer > 0" and `480000` match D5 and SC-001. |

**Constitution Alignment Issues:** None.

- VIII: the OP-01/OP-02 code change has its own tests-only red commit (9239be34, `red-fix-2.log`) before the fix
  (8d6f5ea5), and `check-red-fix-2.log` records the red/green check (3a498851). L2's acceptance runs move to the
  post-fix head instead of reusing the runs taken before the fix (research.md L195-198), so acceptance evidence is
  not carried across a code change.
- IX: the D3 and contract change comes from the operator's decision in reviews/phase-2/round-2.md ("No design
  change"), which quotes the operator. The text does not widen that decision: `PATH` is unchanged for the
  `ciCommand`, and the null-stage rule stands. Gate note (not a finding): plan.md and contracts/leg-cli.md changed at
  ce59fbe7, after the last plan approval (704509d, 2026-12-29T00:54:03Z). It is for the operator to re-record the
  plan gate at the current head, if the flow requires it before landing goes on. The tasks approval (23494f7) still
  matches tasks.md, which has not changed since.
- VII: ce59fbe7 adds no absolute home or temporary path. `/bin/bash` is a system interpreter path inside the design,
  not a sandbox path.
- X: ce59fbe7 is signed off and conventional. Agents do not merge; L1 merges main into the feature branch only.

**Unmapped Tasks:** T013 (pool-mix measurement) supports FR-006 by fixing N. T012 and T021 are verification runs.
None is out of scope. The OP-01/OP-02 fix is mapped work without a task row (C1).

**Metrics:**

- Total Requirements: 17 (FR-001 to FR-013, SC-001 to SC-004)
- Total Tasks: 24 (T001 to T022, landing steps L1 and L2; 22 done, 2 open)
- Coverage %: 100 (17 of 17 requirements have at least one task)
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There are no CRITICAL, HIGH or MEDIUM findings. Landing may go on with L1 and L2.
- L2: take the two CI hygiene runs at the final head after 8d6f5ea5, not at 9fa511d8/c615a3b6. Run
  `research/sc002-compare.mjs` on their logs, and rewrite the docs/ci.md "final code head" paragraph (I4).
- Optional: in one tasks.md edit, change T007 to say `/bin/bash -c` and point to OP-01/OP-02 and their tests (C1, I3).
  Add a D9 phase 2 bullet for the OP-01/OP-02 tests if the plan is edited again.
- Optional: spec wording U2, U3 and I2 (needs the operator's spec gate again), and U1 and I1, carried over.
- The operator re-records the plan gate at the current head, if the flow requires it after ce59fbe7.
- Any edit to tasks.md, plan.md, data-model.md, quickstart.md, research.md, spec.md or contracts/ makes this report
  stale. Run `/speckit-squad-analyze` again afterwards.
