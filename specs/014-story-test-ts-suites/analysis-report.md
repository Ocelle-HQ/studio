---
analyzed_at: 2026-12-21T22:40:40Z
input_digest: sha256:ab08f26b7ca67596c05858db7f15dd2768cdb1199e2fe5ca5051131df0066b16
critical: 0
high: 0
medium: 1
low: 2
coverage: 100
---

## Specification Analysis Report

Feature: `specs/014-story-test-ts-suites` (spec.md, plan.md D1-D14, tasks.md T001-T054 plus T019a, T041a and
T049a, data-model.md, contracts, quickstart.md, research.md), checked against `.specify/memory/constitution.md`
1.0.0. `.specify/extensions.yml` exists but registers no `before_analyze` or `after_analyze` hooks (only
`after_specify`), so no hook ran. (The previous report said the file was absent; that was wrong.) Line numbers refer
to the files at the digest above. This run follows 7fb8041 (operator option b on I7) and 257d35f (plan squad round 2
verify 2, 0 unresolved).

These earlier findings are resolved and not repeated:
- I7: SC-003 and SC-004 (spec.md:L558-563), plan.md (L75, L89, L164, L348, L424, L513-514, L556, L569, L575) and
  research.md (R-02 L27-28, R-09 L109 and L117-118, R-12 L167-168) now name `reviews/phase-N/measurements.md` as the
  record. tasks.md:L23-26 drops the post-phase fold step and says the measurements files are the final record.
- I4: spec.md:L7 is `Status: Approved`.
- U5: tasks.md Notes give the per-phase `tdd-check` cost (about 200 s per worktree, 13 to 14 minutes per check),
  consistent with plan.md "Measured" (3.3 s setup, 25.8 s `node`, 107.5 s `contract`, 55.0 s cargo, about 13 s
  mission-shell).
- I6: T009, T026 and T051 add their phase's measurements file; T041 and T046 add the phase-4 file conditionally;
  later writers list it under Modifies.
- U9: T019a sits under "Scaffold (before the red commit)" (tasks.md:L168), and T021 says the scratch fixture
  repository uses the `story-config.yml` T019a changes.
- U10: T041a and T049a say how the stub supplies the `cargo metadata` and file-existence data, and the phase 4 and 5
  "Red evidence" lines name the expected red (no `final_tests_on_base_counted`/`_reason` in `tdd-check.json`).

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I8 | Inconsistency | MEDIUM | spec.md:L558-563 (SC-003, SC-004 changed in 7fb8041); approvals.md (last spec row 2026-12-21T17:07:10Z at 96f4982; no row for the I7 decision); tasks.md:L23-26 ("operator decision on analysis I7, option b"); `spec-status.sh` (`check-3`, `"fresh":false`) | 7fb8041 changes two success criteria after the spec gate and after spec check 3, citing an operator decision on I7. That decision has no row in approvals.md, and no other committed file holds it with the operator's id. Constitution VIII asks for operator decisions with the operator's id as evidence. Earlier scope changes were each recorded through `record-gate.sh` (scope-amendment-1 to 5). Spec check 3 is now stale against the edited spec. The plan squad did re-verify the change (round-2 verify-2, fresh). | Record the I7 decision through `tooling/speckit/bin/record-gate.sh` with the operator's id, for example as a scope amendment that covers the SC-003 and SC-004 wording, before the tasks gate. Let the operator decide whether the stale spec check needs a rerun. |
| I9 | Inconsistency | LOW | quickstart.md:L29-30 (step 9); tasks.md:L18-20 ("quickstart step 9"); spec.md:L558-563 | Quickstart step 9 says to record timings in "`reviews/phase-N/` notes" with the budget "per plan". The tasks, SC-003 and SC-004 name `reviews/phase-N/measurements.md`, and the budgets come from the spec. | When quickstart.md is next edited, name `reviews/phase-N/measurements.md` and SC-003/SC-004. |
| I10 | Inconsistency | LOW | research.md:L3 | The header still says "Measurements are in plan.md". The phase 1, 4 and 5 results are now recorded only in `reviews/phase-N/measurements.md`. | Add "phase results in `reviews/phase-N/measurements.md`" to the header when research.md is next edited. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit-contract | Yes | T004, T005, T012, T020, T024, T028, T036 | |
| FR-002 mission-shell-suite | Yes | T020, T021, T024 | `unit` dormant, log line in T020/T021 |
| FR-003 vitest-mapping | Yes | T020, T021, T024 | |
| FR-004 svelte-check-mapping | Yes | T019a, T020, T021, T024 | |
| FR-005 mission-ui-storybook-out | Yes | T027, T028, T036 | enforced as uncovered |
| FR-006 offline-setup | Yes | T003, T010, T013, T015 | |
| FR-007 missing-package-unusable | Yes | T004, T011, T012 | |
| FR-008 suite-selection | Yes | T019a, T027, T029, T032, T033, T034, T036, T037 | |
| FR-009 override-and-clean-env | Yes | T005, T006, T012, T013, T028, T033 | |
| FR-010 no-retry-62 | Yes | T029, T037 | |
| FR-011 hygiene-tests-in-worktree | Yes | T002 | |
| FR-012 contract-root | Yes | T007, T016 | |
| FR-013 sync | Yes | T018, T019a, T038, T046, T054 | |
| FR-014 docs | Yes | T015, T037, T046, T054 | |
| FR-015 no-ci-change | Yes | T017, T025 | constraint, Notes |
| FR-016 rust-compile-red | Yes | T039-T046, T041a | stub `cargo metadata` in T041a |
| FR-017 committed-tooling | Yes | T006, T013, T014 | |
| FR-018 missing-relative-module | Yes | T047-T054, T049a | stub existence data in T049a |
| SC-001 ts-red-green | Yes | T021, T022 | |
| SC-002 no-skips-on-base | Yes | T002, T019, T054 | |
| SC-003 setup-under-5s | Yes | T010, T019 | recorded in `reviews/phase-1/measurements.md` |
| SC-004 focused-run-under-60s | Yes | T026 | recorded in `reviews/phase-2/measurements.md` |
| SC-005 every-exit-mapping-tested | Yes | T003-T008, T020-T022, T027-T030, T039-T041a, T047-T049a | |
| SC-006 no-0-or-1-without-run | Yes | T028, T036, T040, T043 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Suite.id` (enum of four ids) | data-model.md:L3-4 | T012, T024, T032 | cited in T012; consistent |
| `Selection` (`suites`, `uncovered`, `svelte_only`, `shared`; invariants) | data-model.md:L5-9 | T032, T033, T036 | cited in T032, T033; consistent |
| `Runner environment` (cleaned, set, kept, hand-run variables) | data-model.md:L10-17 | T005, T012, T013, T033 | cited in T013, T033; consistent |
| Run result file paths (worktree-relative, else `null`) | data-model.md:L18-19 | T020, T024, T040, T043, T045, T049, T052 | cited (preamble and each task); red tests for every suite and for `tdd-check.json` (T041a, T049a) |
| `cargo.build_errors[]`, `unattributed`, `test_targets[]`, `failed_binaries[]`, `orphan_tests[]` | data-model.md:L20-25 | T043 | cited; consistent |
| `node`/`contract` `files{exit, signals[], module_errors[]}` with `own_process` | data-model.md:L26-27 | T052 (tests T049) | cited; consistent |
| `mission-shell.tools.svelte_check` / `.logic` with `candidates[]` | data-model.md:L28-30 | T024, T052 | cited; consistent |
| `mission-shell.tools.logic.unhandled[]` (any entry gives 2) | data-model.md:L31-32 | T052 (tests T047, T049a) | cited; consistent |
| Run evidence `tooling_tree`, `final_tests_on_base_exit` (raw), `_counted`, `_reason`, `red-commits` `tooling=` | data-model.md:L33-36 | T014, T045, T053 | cited in T014, T041a, T045; consistent |
| States of one suite run (0/1/2 reasons, worst wins) | data-model.md:L37-42 | T012, T024, T036 | cited in T012, T036; consistent |

**Constitution Alignment Issues:** None in the spec, plan or tasks. Every phase opens with a tests-only red commit
proved by `red.sh`, and no test is added in a green task (VIII). No task adds a retry (FR-010). The path rule (VII)
has red tests for every suite's result file and for `tdd-check.json`, and the measurements files go through
`redact-sandbox-paths.sh` before they are written. I8 is about missing evidence for an operator decision (VIII,
IX). The artifacts do not contradict a MUST, so it is not rated CRITICAL.

**Unmapped Tasks:** None. T009, T023, T031, T042 and T050 are the red-commit steps of their phases. T019a is phase
2's scaffold. T018 and T038 are sync steps (FR-013).

**Metrics:**

- Total Requirements: 24 (18 FR, 6 SC)
- Total Tasks: 57 (T001-T054, T019a, T041a, T049a)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 0

## Next Actions

- There are no CRITICAL or HIGH findings, so `/speckit-implement` may proceed once the operator approves the tasks.
- I8 (MEDIUM): record the operator's I7 option b decision with the operator's id (`record-gate.sh`) before the
  tasks gate. The operator decides whether spec check 3, now stale, needs a rerun after the SC-003/SC-004 edit.
- I9 and I10 (LOW): fix the wording at the next edit of quickstart.md and research.md. Any edit to a digest input
  makes this report stale, so rerun `/speckit-squad-analyze` afterwards.
