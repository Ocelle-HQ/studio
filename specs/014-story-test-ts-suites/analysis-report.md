---
analyzed_at: 2026-12-21T22:10:53Z
input_digest: sha256:6fb67d3a86a08a889d75c9f2634a23c10b262cb5fefe77e53ae3e43ca18e0f26
critical: 0
high: 5
medium: 3
low: 7
coverage: 100
---

## Specification Analysis Report

Feature: `specs/014-story-test-ts-suites` (spec.md, plan.md D1-D14, tasks.md T001-T054, data-model.md, contracts,
quickstart.md, research.md), checked against `.specify/memory/constitution.md` 1.0.0. No `before_analyze` or
`after_analyze` hooks are registered in `.specify/extensions.yml`. Line numbers are the files at the digest above.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| C1 | Coverage | HIGH | tasks.md:L342-351; plan.md:L542-557, L573-579; data-model.md:L26-30 | No task makes the runner write the `node`/`contract` per-file result entries (`files{exit, signals[], module_errors[]}` with `own_process`), the check that every `ERR_MODULE_NOT_FOUND` output line matches a hook record (else `other`), or svelte-check's TS2307 `module_errors` with `candidates[]`. T051 changes only the hook, T052 only the vitest `logic` source, T053 only `story-suites.mjs`/`tdd-check.sh`. FR-018's Node and svelte-check parts have no producer of the records `moduleRed` reads; T047 feeds recorded files, so the gap would surface only in T048. | Add a phase 5 task that modifies `tooling/speckit/bin/story-test.sh` to write those entries (D14 "Records", "Node source", "svelte-check source"), and a T049-style recorded-output test for the unmatched-line `other` signal and the TS2307 candidate list. |
| C2 | Coverage | HIGH | tasks.md:L163-165; spec.md:L552-555 (SC-001), L61-62; plan.md:L520-526 (D13), L678-679 | SC-001 needs a real `red.sh` record with exit 1 for a failing `logic` test and, separately, for a type test, then a `tdd-check` pass. T022 covers only the `logic` case and puts it in `tdd-check.test.mjs`, which the plan keeps in `test:scripts` with a stub `test_command` (no store, no real vitest/svelte-check). With a stub it does not prove SC-001; with real tools it breaks D13's split. | Move the SC-001 flow fixture to `story-test-fixtures.test.mjs` (`test:story-flow`) with real tools, and add the type-test red commit next to the `logic` one. |
| C3 | Coverage | HIGH | data-model.md:L18-19 (Run result file: paths worktree-relative, outside the worktree `null`); plan.md:L548-549, L598-600; tasks.md:L290-299, L342-351 | Constrained field without a citation: no task cites or states the data-model rule that every path in the run result file is worktree-relative and a path outside the worktree is `null`. T043, T049, T051, T052 write paths, and T045/T053 copy files and specifiers into `final_tests_on_base_reason` in `tdd-check.json`, which is committed evidence (constitution VII: no absolute or temporary paths in evidence). No test asserts it. | Cite `data-model.md` Run result file (path rule) in T043, T051, T052, T045 and T053, and add a test that a reason never carries an absolute or out-of-worktree path. |
| C4 | Coverage | HIGH | data-model.md:L3-4, L20-25, L31-36; tasks.md:L95-101, L290-299, L342-351 | Other constrained fields are implemented with no explicit `data-model.md` + field citation: `Suite.id` enum (T012, T024, T032); `cargo.build_errors[].code` null with `bin_exe` and `package` (T043); `mission-shell.tools.logic.unhandled[]`, any entry gives 2 (T052); Run evidence `final_tests_on_base_exit` (raw), `_counted`, `_reason` (T045, T053); `red-commits` third field `tooling=<tree>` (T006, T014). Only T024 cites data-model.md (`mission-shell.tools`). The task prose that paraphrases these agrees with data-model.md; no contradiction was found. | Add the data-model.md field reference to each implementing task listed. |
| I1 | Inconsistency | HIGH | tasks.md:L90, L125-127, L177-179, L300-302, L342-344, L352-354; quickstart.md:L117-118; evidence.mjs `INPUTS.tasks` (spec, plan, research, data-model, quickstart, contracts, tasks) | T019, T026 and T054 write measurements into `plan.md`, and T010, T046, T051 and T052 write results into `research.md`, during implementation. Both are digest inputs, so the first such edit makes this report (`analysis-status.sh --final`) and the plan squad's verify stale, and the flow's resume treats stale evidence as needing a new review. quickstart step 9 records timing in `reviews/phase-N/` notes instead. | Record measurements and probe results under `reviews/phase-N/` (as quickstart.md says) or in a file outside the digest, and change those tasks' Modifies lists; or plan an explicit re-analysis after each edit. |
| C5 | Coverage | MEDIUM | spec.md:L202-210 (US4 independent test), L445-448 (FR-010); tasks.md:L238-243, L197 | US4's independent test asks for a fixture: a cargo failure in the known flaky test is reported `fail` with the test named, and no rerun appears in any log. Phase 3 claims US4 and FR-010, but only T037 (docs) serves it; no test asserts `fail`, `head_exit` 1, the named test or the absence of a retry. | Add a `tdd-check.test.mjs` case with a stub cargo failure that asserts `fail`, `head_exit` 1, the test name in the log and one runner call per worktree. |
| I2 | Inconsistency | MEDIUM | tasks.md:L145, L161-162, L181, L238-239; spec.md:L88-92 (US1-8), L428-430; story-config.yml `test_pathspec` today | US1-8 (a helper under `packages/mission-shell/test/**` counts as tests-only) is claimed in phase 2 (Covers US1 1-8, T021, checkpoint), but `test_pathspec` gains `:(glob)packages/mission-shell/test/**` only in T037, a phase 3 docs task labelled US4. Between the two phases a real red commit with a helper is not tests-only. | Move the `test_pathspec` change into phase 2 (T024 or its own task, with sync) and leave T037 as prose only. |
| U1 | Underspecification | MEDIUM | tasks.md:L13-15, L34-37, L80-81; spec.md:L452-456 (FR-012); plan.md:L69-70 | Phase 1's red commit is judged by today's runner, which runs every suite. As `root`, 3 `scripts/contract/*.test.mjs` files already fail on base (and the #62 flake can fail cargo), so `red.sh 1` gives exit 1 whether or not the new tests fail for the missing behaviour. T009 checks only the exit code. | In T009, require the red log to show each new test file failing for its missing behaviour (per-file results), not just exit 1, and record that in `reviews/phase-1/`. |
| D1 | Duplication | LOW | tasks.md:L61-62, L208-210 | "`STORY_TEST_ONLY` dropping a required suite gives 2" is a test in both T005 (phase 1) and T028 (phase 3). | Keep it in one task; T028 can test the `STORY_TEST_SUITES` addition only. |
| I3 | Inconsistency | LOW | contracts/story-suites.md:L70; tasks.md:L225-226 | The contract exports `select(paths, {testPathspec})`; T032 specifies `select(paths, {testPathspec, feature})`. | Align the contract with the feature-dir option the CLI's `--feature` needs. |
| I4 | Inconsistency | LOW | spec.md:L7; approvals.md (spec approve, 2026-12-21T17:07:10Z) | spec.md still says `Status: Draft`, although the operator approved it. | Set the status to Approved when the spec is next edited. |
| U2 | Underspecification | LOW | spec.md:L73-76 (US1-3, US1-4); tasks.md:L150-162 | US1-3's syntax error in a mission-shell source file and US1-4's "the log says why" for a zero-test `logic` run are not explicit in T020/T021, which list a source type error and `numTotalTests` 0 with exit codes only. | Add a source syntax-error fixture and assert the zero-tests log line. |
| U3 | Underspecification | LOW | spec.md:L469-471 (FR-014); plan.md:L382-383 (D10); tasks.md:L240, L300-302, L352-354 | FR-014 requires the `tdd-check.sh` header to state FR-016's and FR-018's rules. T037 updates the header before those rules exist, and T046/T054 ("docs per D10") list only `docs/development-workflow.md`. | Add `tooling/speckit/extensions/story/scripts/tdd-check.sh` (header) to T046's and T054's Modifies. |
| U4 | Underspecification | LOW | plan.md:L619-620; tasks.md:L332-334; spec.md:L584-585 | D14 lists a real combined O5 fixture (accepted cargo compile-red plus accepted Node import error, counted 1 with both reasons); T048 does not name it. SC-005 is still met by T047's pure `countBase` case. | Name the combined fixture in T048 or state that the pure test is the only proof. |
| U5 | Underspecification | LOW | contracts/story-suites.md:L54; tasks.md (every phase changes `tooling/speckit/**`); plan.md:L69-71, L85-89 | Every phase of this feature changes `tooling/speckit/**`, a shared input, so each phase's `tdd-check` selects all four suites in every worktree (cargo about 55 s and `contract` about 108 s each) and is exposed to #62. That is allowed (SC-004 binds mission-shell-only phases), but no task notes the cost or that a #62 `fail` goes to the phase gate. | Note the expected per-phase cost and the #62 path in the phase checkpoints. |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit-contract | Yes | T004, T005, T012, T020, T024, T028, T036 | |
| FR-002 mission-shell-suite | Yes | T020, T021, T024 | `unit` dormant, log line in T020/T021 |
| FR-003 vitest-mapping | Yes | T020, T021, T024 | |
| FR-004 svelte-check-mapping | Yes | T020, T021, T024 | helper part depends on I2 |
| FR-005 mission-ui-storybook-out | Yes | T027, T028, T036 | enforced as uncovered |
| FR-006 offline-setup | Yes | T003, T010, T013, T015 | |
| FR-007 missing-package-unusable | Yes | T004, T011, T012 | |
| FR-008 suite-selection | Yes | T027, T029, T032, T033, T034, T036, T037 | |
| FR-009 override-and-clean-env | Yes | T005, T006, T012, T013, T028, T033 | |
| FR-010 no-retry-62 | Yes | T037 | docs only, see C5 |
| FR-011 hygiene-tests-in-worktree | Yes | T002 | |
| FR-012 contract-root | Yes | T007, T016 | |
| FR-013 sync | Yes | T018, T038, T046, T054 | |
| FR-014 docs | Yes | T015, T037, T046, T054 | see U3 |
| FR-015 no-ci-change | Yes | T017, T025 | constraint, Notes |
| FR-016 rust-compile-red | Yes | T039-T046 | |
| FR-017 committed-tooling | Yes | T006, T013, T014 | |
| FR-018 missing-relative-module | Yes | T047-T053 | runner records missing, see C1 |
| SC-001 ts-red-green | Yes | T021, T022 | partial, see C2 |
| SC-002 no-skips-on-base | Yes | T002, T019, T054 | full-suite check is manual (quickstart step 4) |
| SC-003 setup-under-5s | Yes | T019 | measurement, see I1 |
| SC-004 focused-run-under-60s | Yes | T026 | measurement, see I1 |
| SC-005 every-exit-mapping-tested | Yes | T003-T008, T020-T022, T027-T030, T039-T041, T047-T049 | |
| SC-006 no-0-or-1-without-run | Yes | T028, T036, T040, T043 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Suite.id` (enum of four ids) | data-model.md:L3 | T012, T024, T032 | no data-model citation (C4); prose consistent |
| `Selection` (`suites`, `uncovered`, `svelte_only`, `shared`; invariants) | data-model.md:L5-9 | T032, T033, T036 | cited via contracts/story-suites.md only (C4); consistent |
| `Runner environment` (cleaned and set variables) | data-model.md:L10-17 | T001, T012, T013, T033 | cites plan D1 only; consistent |
| Run result file paths (worktree-relative, else `null`) | data-model.md:L18-19 | T043, T045, T049, T051, T052, T053 | not stated or cited anywhere (C3) |
| `cargo.build_errors[]` (`code` null with `bin_exe`, `package`), `unattributed`, `test_targets[]`, `failed_binaries[]`, `orphan_tests[]` | data-model.md:L20-25 | T043 | no data-model citation (C4); prose consistent |
| `node`/`contract` `files{exit, signals[], module_errors[]}` | data-model.md:L26-27 | none | no implementing task (C1) |
| `mission-shell.tools.svelte_check` / `.logic` | data-model.md:L28-30 | T024 | cited in T024; svelte-check `module_errors`/`candidates` not implemented (C1) |
| `mission-shell.tools.logic.unhandled[]` | data-model.md:L31-32 | T052 | no data-model citation (C4); consistent |
| Run evidence `tooling_tree`, `final_tests_on_base_exit`, `_counted`, `_reason`, `red-commits` `tooling=` | data-model.md:L33-36 | T006, T014, T045, T053 | no data-model citation (C4); prose consistent |

**Constitution Alignment Issues:** None found. Principle VIII is the feature's own subject: the plan keeps
FR-016/FR-018's counted red as recorded exceptions with the raw exit 2 kept, every phase has a tests-only red commit,
and no retry is added. C3 matters for principle VII (no absolute or temporary paths in committed evidence): the
plan requires worktree-relative paths, but no task carries that requirement into code or a test. U1 weakens the
evidence for phase 1's red commit; it does not break VIII.

**Unmapped Tasks:** None. T009, T023, T031, T042 and T050 are the red-commit steps of each phase; T018 and T038
are sync steps (FR-013).

**Metrics:**

- Total Requirements: 24 (18 FR, 6 SC)
- Total Tasks: 54
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 1
- Critical Issues Count: 0

## Next Actions

- No CRITICAL issues. Fix the five HIGH findings before `/speckit-implement`, and before the tasks gate if possible.
  They are edits to `tasks.md` (and `quickstart.md`/`contracts/story-suites.md` for I1/I3), not changes of scope:
  - C1: add the phase 5 runner task for the Node/contract and svelte-check result entries.
  - C2: move the SC-001 fixture to `test:story-flow` with real tools and add the type-test case.
  - C3, C4: cite data-model.md fields in the implementing tasks, and test the worktree-relative path rule.
  - I1: send measurements and probe results to `reviews/phase-N/` rather than `plan.md`/`research.md`, so the
    analysis and squad evidence stay fresh.
- MEDIUM: add the US4 fixture (C5), move the `test_pathspec` change into phase 2 (I2), and make T009 check
  per-file red (U1).
- LOW items can be folded into the same `tasks.md` edit.
- Suggested commands: edit `tasks.md` by hand (or rerun `/speckit-tasks` with these findings), then rerun
  `/speckit-squad-analyze` so the report's `input_digest` matches.
