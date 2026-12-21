---
analyzed_at: 2026-12-21T22:17:44Z
input_digest: sha256:cef817bdf9635da7e3fb07bc594bc0cb357293a2fea612d9c7afdeccc48d0dc6
critical: 1
high: 1
medium: 4
low: 6
coverage: 100
---

## Specification Analysis Report

Feature: `specs/014-story-test-ts-suites` (spec.md, plan.md D1-D14, tasks.md T001-T054 plus T019a, data-model.md,
contracts, quickstart.md, research.md), checked against `.specify/memory/constitution.md` 1.0.0. No `before_analyze`
or `after_analyze` hooks are registered in `.specify/extensions.yml`. Line numbers are the files at the digest above.
This run follows the tasks revision in e46e69d. The earlier findings C1-C5, I1-I3, U1-U4 and D1 are resolved in
tasks.md and are not repeated. I4 and U5 are still open and appear below as I4 and U5.

| ID | Category | Severity | Location(s) | Summary | Recommendation |
|----|----------|----------|-------------|---------|----------------|
| CA1 | Constitution | CRITICAL | tasks.md:L330-335 (T045), L295-296, L300-319 (phase 4 red commit T039-T041); constitution VIII | T045 is a green (implementation) task, but it also adds a test: "a test in `tdd-check.test.mjs` asserts no absolute path reaches `tdd-check.json`". That test is written in the same step as the behaviour it checks (the `final_tests_on_base_*` fields T045 creates), so it is never a failing test committed on its own first. Phase 4's red commit (T039-T041) has no `tdd-check.test.mjs` task, and T045's Modifies list does not name that file. This conflicts with VIII ("Behaviour changes start with a failing test committed on its own (red), then the implementation"). | Move the assertion into phase 4's red commit: either a new `[P]` test task on `tooling/speckit/test/tdd-check.test.mjs` before T042, or add it to T041. Then remove the test from T045. |
| C6 | Coverage | HIGH | data-model.md:L5-9 (Selection), L10-17 (Runner environment), L37-42 (States of one suite run); tasks.md:L109-120 (T012, T013), L257-263 (T032, T033), L269-270 (T036) | These constrained fields are implemented by tasks that do not cite them explicitly as data-model.md + entity. `Selection` (`suites[]`, `uncovered[]`, `svelte_only[]`, `shared[]`; invariant: `uncovered` non-empty or `suites` empty gives exit 2) is implemented by T032, T033 and T036, which cite contracts/story-suites.md and D4 only. `Runner environment` (the cleaned list, the set list, the rules for `STORY_TEST_ONLY` and `STORY_TEST_NODE_FILES`) is implemented by T012, T013 and T033, which cite plan D1/D6 only. `States of one suite run` (the reasons for 2, worst wins) is implemented by T012, T024 and T036, which cite contracts/exit-mapping.md. The task prose matches data-model.md and no contradiction was found. Only the citation is missing. | Add "data-model.md Selection" to T032/T036, "data-model.md Runner environment" to T013/T033 (and T012 for the runner side), and "data-model.md States of one suite run" to T012/T036. |
| I5 | Inconsistency | MEDIUM | spec.md:L558-559 (SC-003: "recorded in the plan with the environment named"); tasks.md:L17-21, L140-142 (T019); `.claude/skills/ocelle-land/SKILL.md` | The tasks now record SC-003's setup measurement only in `reviews/phase-1/measurements.md`, and say that "`/ocelle-land` folds them into the design files after the last review". `/ocelle-land` has no such step: it folds history and redacts, but it does not copy measurements into plan.md or research.md. So no task meets SC-003's "recorded in the plan". The plan's R-02/R-09/R-12 entries are also left without their results. | Either add a post-review task that folds the measurements into plan.md/research.md (and re-runs this analysis), or amend SC-003 and the plan's "records it in R-xx" wording (through the spec/plan flow) to name `reviews/phase-N/measurements.md`. |
| U6 | Underspecification | MEDIUM | tasks.md:L388-395 (T052: "Record ... vitest 4's exact import-error wording"), L17-21, L140-142, L206-208, L336-340; contracts/exit-mapping.md:L68-70 (importer absolute); constitution VII | The new committed evidence files `reviews/phase-N/measurements.md` hold probe output and "the environment named". vitest's import-error wording carries the absolute importer path of a temporary worktree, and the setup/R-12 probes run in `mktemp -d` worktrees. No task says to redact these notes before committing them (VII: evidence is redacted with `tooling/speckit/bin/redact-sandbox-paths.sh`; no temporary paths in evidence). | State in the "Evidence files" preamble that every measurements.md entry goes through `redact-sandbox-paths.sh` and records worktree-relative or placeholder paths, for example `Cannot find module '<spec>' imported from <worktree>/...`. |
| C7 | Coverage | MEDIUM | tasks.md:L323-327 (T043: "worktree-relative paths only"), L310-312 (T040); data-model.md:L18-25; plan.md:L419-421, L437-438 | Cargo's JSON gives `target.src_path` and span file names as absolute paths. T043 must make `test_targets[].src`, `build_errors[].files/targets` and `orphan_tests[]` worktree-relative, but no red test asserts this for cargo. T040's recorded-output tests check attribution and the orphan exit only. The path rule has red tests for mission-shell (T020) and for node/contract (T049), but not for cargo. | Add to T040: recorded cargo JSON with absolute `src_path`/span paths gives worktree-relative entries in the result file, and an out-of-worktree path gives `null`. |
| C8 | Coverage | MEDIUM | plan.md:L520-523 (D13: "`tdd-check` selection, D12 and D14 with a stub `test_command`" in `test:scripts`), L678-679 (`tdd-check.test.mjs`: "D12 and D14 with recorded results"); tasks.md:L302-318, L363-380 | No task adds the D12/D14 `tdd-check.test.mjs` cases with a stub `test_command` (recorded result files, stubbed `cargo metadata`/`existsAt`, and the counted fields in `tdd-check.json`). The `tdd-check.sh` side of FR-016/FR-018 (T045, T053) is proved only by the real fixtures in `story-test-fixtures.test.mjs` (`test:story-flow`). The hygiene gate does not run `test:story-flow`, so it would not catch a regression in that wiring. | Add phase 4 and phase 5 red-commit cases to `tooling/speckit/test/tdd-check.test.mjs` (stub runner writing recorded result files) for one accepted and one refused case each, and for the counted/raw/reason fields. These can also hold CA1's path assertion. |
| I4 | Inconsistency | LOW | spec.md:L7; approvals.md (spec approve) | spec.md still says `Status: Draft`, but the operator approved it. | Set the status to Approved when the spec is next edited. |
| U5 | Underspecification | LOW | tasks.md (every phase changes `tooling/speckit/**`); contracts/story-suites.md:L54; plan.md:L85-89 | Every phase of this feature changes a shared input, so each phase's `tdd-check` selects all four suites in every worktree (contract about 108 s, cargo about 55 s per worktree) and can hit #62. The Notes name the #62 path. No checkpoint states the expected cost. | Note the per-phase cost in the phase checkpoints or Notes. |
| I6 | Inconsistency | LOW | tasks.md:L90-95 (T009 writes `reviews/phase-1/measurements.md`), L99-104 (T010 "Adds" it); L206-208 (T026), L336-340 (T046) | T009 writes the phase-1 measurements file first, but T010 lists it under Adds. T026 and T046 list the first write of their phase's file under Modifies. | Make the first writer of each measurements file the one that lists it under Adds. |
| U7 | Underspecification | LOW | tasks.md:L313-318 (T041: "record that in R-09"), L17-21 | T041 says to record the `required-features` result "in R-09". By the preamble's rule that means `reviews/phase-4/measurements.md` under "R-09", but T041 names neither the file nor that rule. T041 is also a red-commit task, while T046 records R-09. | Write "record it under R-09 in `reviews/phase-4/measurements.md` (T046)" in T041. |
| U8 | Underspecification | LOW | spec.md:L469-471 (FR-014: the `tdd-check.sh` header MUST say that a phase adding a package commits it before its red commit); tasks.md:L271-276 (T037); plan.md:L382-383 (D10) | FR-014 requires the `tdd-check.sh` header to say that a phase adding a package commits it before its red commit (US2-10). T037 puts that rule only in `docs/development-workflow.md`. Its `tdd-check.sh` header list (selection scope, clean tooling, `tooling_tree`) leaves it out, and so does plan D10. | Add "dependency before the red commit (US2-10)" to T037's `tdd-check.sh` header items. |
| U9 | Underspecification | LOW | tasks.md:L157-165 (T019a and the Test-first note), L182-187 (T021) | T019a sits between the phase-2 "Test-first" and "Covers" lines, not under a heading. Its stated purpose is "so the helper fixture of US1-8 counts as a test file in this phase", but phase 2's red commit (T020-T022) changes only `tooling/speckit/test/**`. The US1-8 helper lives in T021's scratch fixture repository, whose own `test_pathspec` decides whether it counts. It is not clear whether that fixture copies the repository's story config. | Move T019a under its own "Scaffold" heading. In T021, state that the fixture repository uses the repository's `story-config.yml` (or sets the same `test_pathspec` entry). |

**Coverage Summary Table:**

| Requirement Key | Has Task? | Task IDs | Notes |
|-----------------|-----------|----------|-------|
| FR-001 exit-contract | Yes | T004, T005, T012, T020, T024, T028, T036 | |
| FR-002 mission-shell-suite | Yes | T020, T021, T024 | `unit` dormant, log line in T020/T021 |
| FR-003 vitest-mapping | Yes | T020, T021, T024 | zero-tests log line in T020 |
| FR-004 svelte-check-mapping | Yes | T019a, T020, T021, T024 | helper `test_pathspec` in T019a |
| FR-005 mission-ui-storybook-out | Yes | T027, T028, T036 | enforced as uncovered |
| FR-006 offline-setup | Yes | T003, T010, T013, T015 | |
| FR-007 missing-package-unusable | Yes | T004, T011, T012 | |
| FR-008 suite-selection | Yes | T019a, T027, T029, T032, T033, T034, T036, T037 | |
| FR-009 override-and-clean-env | Yes | T005, T006, T012, T013, T028, T033 | |
| FR-010 no-retry-62 | Yes | T029, T037 | stub #62 fixture in T029 |
| FR-011 hygiene-tests-in-worktree | Yes | T002 | |
| FR-012 contract-root | Yes | T007, T016 | |
| FR-013 sync | Yes | T018, T019a, T038, T046, T054 | |
| FR-014 docs | Yes | T015, T037, T046, T054 | see U8 |
| FR-015 no-ci-change | Yes | T017, T025 | constraint, Notes |
| FR-016 rust-compile-red | Yes | T039-T046 | `tdd-check.sh` wiring only in `test:story-flow`, see C8 |
| FR-017 committed-tooling | Yes | T006, T013, T014 | |
| FR-018 missing-relative-module | Yes | T047-T054 | see C8 |
| SC-001 ts-red-green | Yes | T021, T022 | `logic` and type-test flows, real tools |
| SC-002 no-skips-on-base | Yes | T002, T019, T054 | full-suite check is quickstart step 4 |
| SC-003 setup-under-5s | Yes | T019 | recorded outside the plan, see I5 |
| SC-004 focused-run-under-60s | Yes | T026 | |
| SC-005 every-exit-mapping-tested | Yes | T003-T008, T020-T022, T027-T030, T039-T041, T047-T049 | |
| SC-006 no-0-or-1-without-run | Yes | T028, T036, T040, T043 | |

**Constrained-Field Coverage:**

| Field (`Entity.field`) | Canonical Location | Implementing Task IDs | Coverage / Consistency Notes |
|------------------------|--------------------|-----------------------|------------------------------|
| `Suite.id` (enum of four ids) | data-model.md:L3-4 | T012, T024, T032 | cited in T012; consistent |
| `Selection` (`suites`, `uncovered`, `svelte_only`, `shared`; invariants) | data-model.md:L5-9 | T032, T033, T036 | no data-model citation (C6); consistent |
| `Runner environment` (cleaned, set, kept, hand-run variables) | data-model.md:L10-17 | T005, T012, T013, T033 | no data-model citation (C6); consistent |
| Run result file paths (worktree-relative, else `null`) | data-model.md:L18-19 | T020, T024, T043, T045, T049, T052 | cited (preamble L23-25 and each task); cargo red test missing (C7) |
| `cargo.build_errors[]` (`code` null with `bin_exe`, `package`), `unattributed`, `test_targets[]`, `failed_binaries[]`, `orphan_tests[]` | data-model.md:L20-25 | T043 | cited; consistent |
| `node`/`contract` `files{exit, signals[], module_errors[]}` with `own_process` | data-model.md:L26-27 | T052 (tests T049) | cited; consistent |
| `mission-shell.tools.svelte_check` / `.logic` with `candidates[]` | data-model.md:L28-30 | T024, T052 | cited; consistent |
| `mission-shell.tools.logic.unhandled[]` (any entry gives 2) | data-model.md:L31-32 | T052 | cited ("as data-model.md defines them"); consistent |
| Run evidence `tooling_tree`, `final_tests_on_base_exit` (raw), `_counted`, `_reason`, `red-commits` `tooling=` | data-model.md:L33-36 | T014, T045, T053 | cited in T014 and T045; consistent |
| States of one suite run (0/1/2 reasons, worst wins) | data-model.md:L37-42 | T012, T024, T036 | cited via contracts/exit-mapping.md only (C6); consistent |

**Constitution Alignment Issues:** CA1 (VIII): T045 adds a test in the implementation step. Everything else
aligns. Each phase opens with a tests-only red commit proved by `red.sh`, and T009 now checks per-file red. No retry
is added (FR-010, T029). FR-016/FR-018's counted red keeps the raw exit 2. The path rule of VII is now carried into
the tasks (preamble, T020, T024, T043, T045, T049, T052). U6 and C7 cover what is still missing for VII.

**Unmapped Tasks:** None. T009, T023, T031, T042 and T050 are the red-commit steps of each phase. T019a is phase 2's
scaffold (FR-004/FR-008 helper entry). T018 and T038 are sync steps (FR-013).

**Metrics:**

- Total Requirements: 24 (18 FR, 6 SC)
- Total Tasks: 55 (T001-T054 and T019a)
- Coverage % (requirements with >=1 task): 100
- Ambiguity Count: 0
- Duplication Count: 0
- Critical Issues Count: 1

## Next Actions

- Resolve CA1 before `/speckit-implement`: move the "no absolute path in `tdd-check.json`" test from T045 into phase
  4's red commit. That is a `tasks.md` edit; scope does not change.
- Fix the HIGH finding C6 in the same edit by adding the data-model.md entity citations to T012, T013, T032, T033 and
  T036.
- MEDIUM:
  - C7: add a cargo path-rule case to T040.
  - C8: add stub `tdd-check.test.mjs` cases for D12 and D14 to the phase 4 and 5 red commits. This also gives CA1's
    test a home.
  - U6: require redaction of measurements.md.
  - I5: decide where SC-003's measurement ends up. Either add a fold task, or amend SC-003 and the plan's R-xx
    wording through `/speckit-specify` and `/speckit-plan`.
- LOW items (I4, U5, I6, U7, U8, U9) can go into the same `tasks.md` edit.
- Suggested commands: edit `tasks.md` by hand (or rerun `/speckit-tasks` with these findings), then rerun
  `/speckit-squad-analyze` so the report's `input_digest` matches.
