---
analyzed_at: 2026-12-21T22:20:29Z
input_digest: sha256:a3cc5c0e5a82405f184dba9fb61cc9245c918a6c50cae65b29fe38f1ebb3095f
critical: 0
high: 0
medium: 1
low: 5
coverage: 100
---

## Specification Analysis Report

Feature: `specs/014-story-test-ts-suites` (spec.md, plan.md D1-D14, tasks.md T001-T054 plus T019a, T041a and
T049a, data-model.md, contracts, quickstart.md, research.md), checked against `.specify/memory/constitution.md`
1.0.0. No `before_analyze` or `after_analyze` hooks are registered (`.specify/extensions.yml` is absent). Line
numbers refer to the files at the digest above. This run follows the tasks revision in 05591dd.

These earlier findings are resolved and not repeated:
- CA1: the path assertion moved to the red-commit task T041a, and T045 says "tested by T041a".
- C6: T012, T013, T032, T033 and T036 now cite the data-model.md entities.
- U6: the preamble's redaction rule uses the flow's redactor, which is `redact-sandbox-paths.sh`
  (common.sh:L22-24).
- C7: T040 now covers the cargo path rule.
- C8: T041a and T049a are stub `tdd-check.test.mjs` cases.
- U7: T041 names `reviews/phase-4/measurements.md`.
- U8: T037 adds the dependency rule to the `tdd-check.sh` header.

I5 is replaced by I7 below. I4, U5, I6 and U9 are still open.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| I7 | Inconsistency | MEDIUM | tasks.md:L26-29 ("After the last phase"); `.claude/skills/ocelle-run/SKILL.md`:L27-35 (role table), L46 (steps come from the class), L138-140 (after the last phase: `units.sh --require-all`, `summary.sh`, gate "feature"); `.specify/extensions/squad/scripts/evidence.mjs`:L249-252; spec.md:L558-559 (SC-003) | The new step closes I5's gap on paper. It has the planner copy the measurements into plan.md "Measured" and research.md R-02, R-09 and R-12 after phase 5. But `/ocelle-run` has no such step: the planner's roles are spec fix, squad fix and op setup, and after the last phase the run goes straight to `summary.sh` and gate "feature". So nothing in the flow runs this step. If it does run, it edits plan.md and research.md after the plan and tasks gates with no operator gate. That makes the plan squad's last `verify-K.md` stale, so `squad-status --final` fails ("the design artifacts changed after it"), and the analysis goes stale too. | Pick one. (a) Have the operator add this step to `/ocelle-run` (a planner "measurements fold" role, the squad/analysis freshness it needs, and a gate). (b) Amend SC-003 and the plan's "records it in R-xx" wording through `/speckit-specify` and `/speckit-plan` so they name `reviews/phase-N/measurements.md`, and drop the post-phase step. |
| I4 | Inconsistency | LOW | spec.md:L7; approvals.md (spec approve) | spec.md still says `Status: Draft`, but the operator approved it. | Set the status to Approved when the spec is next edited. |
| U5 | Underspecification | LOW | tasks.md (every phase changes `tooling/speckit/**`); contracts/story-suites.md; plan.md:L85-89 | Every phase changes a shared input, so each phase's `tdd-check` selects all four suites in every worktree (contract about 108 s, cargo about 55 s per worktree) and can hit #62. No checkpoint states the expected cost. | Note the per-phase cost in the phase checkpoints or in Notes. |
| I6 | Inconsistency | LOW | tasks.md:L98-103 (T009 writes `reviews/phase-1/measurements.md`), L107-112 (T010 "Adds" it); L215-217 (T026 "Modifies"); L325-331 (T041 may write the phase-4 file), L353-357 (T046 "Modifies") | The first writer of each measurements file does not always list it under Adds. T009 writes the phase-1 file but T010 adds it. T026 lists its first write under Modifies. T041 may write the phase-4 file before T046. | List the file under Adds in the task that writes it first. |
| U9 | Underspecification | LOW | tasks.md:L166-174 (T019a between "Test-first" and "Covers"), L191-196 (T021) | T019a is not under a heading. Its stated purpose (the US1-8 helper counts as a test file) depends on the `test_pathspec` of T021's scratch fixture repository. The tasks do not say whether that fixture uses the repository's `story-config.yml`. | Move T019a under a "Scaffold" heading. In T021, state that the fixture repository uses the repository's `story-config.yml` or sets the same `test_pathspec` entry. |
| U10 | Underspecification | LOW | tasks.md:L332-336 (T041a), L398-402 (T049a), L305-306 and L372-373 (phase 4/5 "Red evidence"), L348-349 (T045 reads `cargo metadata` in the base and HEAD worktrees), L418-420 (T053 existence data) | T041a and T049a run `tdd-check.sh` with a stub runner, but T045 and T053 also read `cargo metadata` and file existence at base, HEAD and the scaffold. The tasks do not say how the stub test supplies these. The phase 4 and 5 "Red evidence" lines do not name the failure these new tests are expected to show (no `final_tests_on_base_counted` or `_reason` in `tdd-check.json`). | In T041a and T049a, say how the stub provides the added-binary/package data and the existence data (recorded fixtures or a stub `cargo`). Add their expected red reason to each phase's "Red evidence" line. |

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
| FR-016 rust-compile-red | Yes | T039-T046, T041a | stub wiring in T041a |
| FR-017 committed-tooling | Yes | T006, T013, T014 | |
| FR-018 missing-relative-module | Yes | T047-T054, T049a | stub wiring in T049a |
| SC-001 ts-red-green | Yes | T021, T022 | |
| SC-002 no-skips-on-base | Yes | T002, T019, T054 | |
| SC-003 setup-under-5s | Yes | T019 | "recorded in the plan" relies on the post-phase step, see I7 |
| SC-004 focused-run-under-60s | Yes | T026 | |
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

**Constitution Alignment Issues:** None. Every phase opens with a tests-only red commit proved by `red.sh`, and no
test is added in a green task (VIII). No task adds a retry (FR-010). The path rule (VII) has red tests for the
result file of every suite and for `tdd-check.json`, and the measurements files go through `redact-sandbox-paths.sh`.
I7 is a conflict with the run procedure, not with a constitution MUST.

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
- I7 (MEDIUM) needs an operator decision before phase 5 ends. Either the run procedure gains the measurements fold,
  with its gate and fresh squad and analysis evidence, or SC-003 and the plan's R-xx wording are amended through
  `/speckit-specify` and `/speckit-plan` to name `reviews/phase-N/measurements.md`.
- The LOW items (I4, U5, I6, U9, U10) can go into the next `tasks.md` edit. Rerun `/speckit-squad-analyze`
  afterwards so `input_digest` matches.
