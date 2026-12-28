# Squad round 1: fixes 1

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-CI-PERF-1-001 | fixed | plan.md D13, Constitution Check (quality gates row), Project Structure (package.json, test file lists); research.md R-11; spec.md FR-015; quickstart.md steps 1-2 |
| PLAN-CI-PERF-1-002 | decided: (b) | plan.md D2 (worktree on the main checkout's filesystem; the example location under the git common dir is not used because it lies inside the main checkout, whose `node_modules` would satisfy bare imports; `node_modules`-ancestor guard), open question O1, Measured note; research.md R-02 |
| PLAN-CI-PERF-1-003 | decided: (b) | plan.md D4 (`contract` suite), D7, Technical Context (split measured 2026-12-21: node 49.4 s serial / 25.8 s at 4, contract 107.5 s at 4); research.md R-07; spec.md FR-008, Key Entities; data-model.md; contracts/story-suites.md, exit-mapping.md |
| PLAN-CORRECTNESS-1-001 | fixed | plan.md D4 (shared inputs `contracts/**`, `tsconfig.base.json`, `.nvmrc`, rule and one test per path); contracts/story-suites.md; research.md R-04; spec.md US3-3 |
| PLAN-CORRECTNESS-1-002 | fixed | plan.md D2 (`--reporter=append-only`, fixture asserts the package name); contracts/exit-mapping.md Setup; research.md R-02; spec.md FR-006 |
| PLAN-CORRECTNESS-1-003 | fixed | plan.md D1 (nested runs, `tooling/speckit/test/lib/story-env.mjs`, tdd-check case under flow-set variables), D9; data-model.md |
| PLAN-CORRECTNESS-1-004 | fixed | plan.md D6 (one missing log per file, two-file parallel fixture), D7; contracts/exit-mapping.md |
| PLAN-CORRECTNESS-1-005 | decided: (a) | plan.md D3 (install with HEAD's manifests and lockfile, restore the run commit's, deletion at HEAD handled, limit recorded; the lockfile is restored too because hygiene tests read it); research.md R-03; spec.md Edge Cases; contracts/exit-mapping.md Setup |
| PLAN-CORRECTNESS-1-006 | fixed | plan.md D3 (dependency lands before the red commit, two fixtures), D10; spec.md US2-10, FR-014; research.md R-03 |
| PLAN-CORRECTNESS-1-007 | decided: (a) | spec.md FR-004, FR-008, US1-8, Edge Cases (operator fork decision 2026-12-21, squad round 1); plan.md D4 (`test_pathspec` gains `packages/mission-shell/test/**`), D5 (test-located = `test/**`, helper fixture); contracts/exit-mapping.md, story-suites.md; research.md R-05 |
| PLAN-CORRECTNESS-1-008 | fixed | plan.md D4, D5 (absent root or zero files is exit 2 with a log line); contracts/exit-mapping.md; data-model.md; spec.md US3-10, Edge Cases, SC-005 |
| PLAN-CORRECTNESS-1-009 | fixed | plan.md D4 (drift test over the transitive `workspace:` closure); contracts/story-suites.md; research.md R-04 |
| PLAN-CORRECTNESS-1-010 | fixed | plan.md D1 (`${STORY_TOOLING:-tooling/speckit/bin}` in `test_command` and `setup_command`, test with the variable unset); research.md R-01 |
| PLAN-DOCS-HYGIENE-1-001 | fixed | spec.md FR-014; plan.md D10 (story-test.sh header suite block, docs/development-workflow.md known-limitation bullet) |
| PLAN-DOCS-HYGIENE-1-002 | fixed | spec.md FR-002 (#69), Appendix retitled "Follow-up issue (filed as #69)" |
| PLAN-DOCS-HYGIENE-1-003 | fixed | spec.md Context measurement table (browser cache path removed) |
| PLAN-DOCS-HYGIENE-1-004 | fixed | spec.md Context gap 1 (PR #68, `specs/009-mission-shell-follow-ups`) |
| PLAN-FRESH-1-004 | decided: (b) | spec.md FR-008, US3-9, Edge Cases, FR-014 (operator fork decision 2026-12-21, squad round 1); plan.md D4 (scope of a selection), D10 (tdd-check header, workflow doc); contracts/story-suites.md; data-model.md; research.md R-04 |
| PLAN-FRESH-1-006 | fixed | plan.md D6 (`module.registerHooks`, both codes, "Cannot find module '<bare>'", CJS fixture, caught optional import is 2); spec.md FR-007; contracts/exit-mapping.md; research.md R-06 |
| PLAN-FRESH-1-008 | fixed | plan.md D6 (guard: node spawn whose env neither spreads `process.env`, sets `NODE_OPTIONS`, nor comes from `story-env.mjs`; `gate-proof.test.mjs:269` the known non-node case) |
| PLAN-SECURITY-1-001 | fixed | plan.md D2 (`packageManager` check against the main checkout's pnpm, version switching disabled, fixture with no download); spec.md FR-006, US2-8; contracts/exit-mapping.md Setup; research.md R-02 |
| PLAN-SECURITY-1-002 | decided: (a) | plan.md D2 (`--ignore-scripts`, postinstall fixture); spec.md Edge Cases, FR-006, US2-9; contracts/exit-mapping.md Setup; research.md R-02 |
| PLAN-SECURITY-1-003 | fixed | plan.md D1 (clean environment, NODE_FILES rejected with flow variables, honoured overrides logged, fixtures); spec.md FR-009, US3-8; data-model.md; contracts/exit-mapping.md |
| PLAN-SECURITY-1-004 | decided: (b) | spec.md FR-017, US3-11, Key Entities; plan.md D1 (clean-tooling check, `tooling_tree` in tdd-check.json, red.sh JSON and red-commits), Constitution Check; contracts/exit-mapping.md Flow; data-model.md; research.md R-10 |

Operator scope amendment 2026-12-21 (relayed by the orchestrator), Rust compile-red on base: spec.md FR-016, US5,
Edge Cases, SC-005, SC-006, open question 2; plan.md D12, Constitution Check (VIII, IX), Phasing phase 4;
contracts/exit-mapping.md (Rust compile-red rows), story-suites.md (`compileRed`); data-model.md; research.md R-09;
quickstart.md step 6.
