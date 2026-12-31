---
verify: 2
input_digest: sha256:017f11248fad9f9e796da97d710feae91be69571c504f614d99910a1f03b6065
---

# Squad round 1: verify 2

Every confirmed finding is re-checked against the artifacts as they are after fix pass 2. That pass also folded in
operator scope amendments 2 to 4 and the answers to O1 to O5. Each of those carries its provenance and is judged
here only for whether it reopens a finding or contradicts a fix.

| ID | Status | Reason |
|----|--------|--------|
| PLAN-CI-PERF-1-001 | resolved | D13 still splits `test:scripts` and `test:story-flow` and keeps the exactly-one-list guard (`story-test-lists.test.mjs`). The new D14 tests follow the same split: pure `moduleRed` and `countBase` go in `test:scripts`, and the real fixtures go in `story-test-fixtures.test.mjs` (`test:story-flow`). `ci.yml` is unchanged, so FR-015 holds. |
| PLAN-CI-PERF-1-002 | resolved | Option b. D2 still keeps the worktree on the main checkout's filesystem and refuses a `node_modules` ancestor. O1 is now recorded as confirmed by the operator (plan.md "Operator questions", R-02), with no change to the rule. |
| PLAN-CI-PERF-1-003 | resolved | Option b. The `contract` split and its measurements are unchanged. Under O4 a, `gates/plants/**` selects only `node`, even though `scripts/contract/drift.test.mjs` reads `gates/plants/contract/plant.json`. That fits the PLAN-FRESH-1-004 b scope rule and does not make `contract` a cost for plant-only phases. |
| PLAN-CORRECTNESS-1-001 | resolved | The shared inputs (`contracts/**`, `tsconfig.base.json`, `.nvmrc`) still appear in D4, contracts/story-suites.md and R-04, with one test per path. |
| PLAN-CORRECTNESS-1-002 | resolved | D2, exit-mapping.md Setup and R-02 still use `--reporter=append-only` with a fixture that asserts the package by name. |
| PLAN-CORRECTNESS-1-003 | resolved | `story-env.mjs` still deletes every `STORY_*` and `NODE_OPTIONS`/`NODE_PATH`, so the new per-file `STORY_MODULE_LOG` and `STORY_TEST_FILE` cannot leak into nested runs. The nested `tdd-check.test.mjs` case remains. |
| PLAN-CORRECTNESS-1-004 | resolved | D6 now gives each file its own `STORY_MISSING_LOG`, `STORY_MODULE_LOG` and `STORY_TEST_FILE`, so the D14 records are per file too. The two-file parallel fixture remains. |
| PLAN-CORRECTNESS-1-005 | resolved | Option a. D3's overlay and restore, the deleted-`package.json` handling and the limit recorded in R-03 are unchanged. The new `packageManager` and `devEngines.packageManager` check reads the manifest after the overlay, as before. |
| PLAN-CORRECTNESS-1-006 | resolved | D3, FR-014 and US2-10 still say the dependency lands before the red commit, with both fixtures. FR-018 changes no red-commit judgement ("Red commits, the scaffold run and HEAD are not affected"). |
| PLAN-CORRECTNESS-1-007 | resolved | Option a. spec.md § "Open questions carried from triage" item 2 now reads "located only under mission-shell `test/**` (test files and their helpers) is exit 1, unless it is in the unresolved set". That matches amended FR-004, FR-008, US1-8, D4, D5, R-05 and exit-mapping.md, so the contradiction from verify 1 is gone. The fix is limited to that sentence. |
| PLAN-CORRECTNESS-1-008 | resolved | The rule that an absent suite root or zero files is exit 2 still stands in D4, D5, exit-mapping.md and data-model.md. FR-018 and D14 accept only files whose sole signal is `module-not-found`, so a suite that did not run is never counted. SC-006 names the two counted exceptions. |
| PLAN-CORRECTNESS-1-009 | resolved | D4 and contracts/story-suites.md still use the transitive `workspace:` closure, and the `@ocelle/*` packages come through mission-ui. |
| PLAN-CORRECTNESS-1-010 | resolved | `${STORY_TOOLING:-tooling/speckit/bin}` is still in `test_command` and `setup_command` (plan.md D1, R-01), with the unset-variable test. |
| PLAN-DOCS-HYGIENE-1-001 | resolved | FR-014 and D10 still require rewriting the `story-test.sh` block and the `docs/development-workflow.md` bullet. They now also add FR-018/D14 to the docs, which does not reopen this finding. |
| PLAN-DOCS-HYGIENE-1-002 | resolved | FR-002 cites #69, and the Appendix is titled "Follow-up issue (filed as #69)". |
| PLAN-DOCS-HYGIENE-1-003 | resolved | No `/opt` path appears in spec.md, plan.md or research.md. |
| PLAN-DOCS-HYGIENE-1-004 | resolved | spec.md Context gap 1 still cites "mission 009, PR #68, `specs/009-mission-shell-follow-ups`". |
| PLAN-FRESH-1-004 | resolved | Option b. FR-008's scope bullet, US3-9, D4 and data-model.md still say that the selection covers the phase's own tests and CI is the regression gate. `gates/plants/**` has moved from uncovered to Node-owned in FR-008, US3-12, the Edge Cases, D4, contracts/story-suites.md, quickstart step 8 and SC-005, and no artifact still lists it as uncovered. O4 a applies the same scope rule to `drift.test.mjs`. |
| PLAN-FRESH-1-006 | resolved | D6 and R-06 still use `module.registerHooks`, match `ERR_MODULE_NOT_FOUND` and `MODULE_NOT_FOUND` for bare specifiers, and keep a CommonJS child fixture and the rule that a caught optional import is 2. The new relative-miss log "changes no exit". FR-018 refuses CommonJS `MODULE_NOT_FOUND` and errors raised in a child process. |
| PLAN-FRESH-1-008 | resolved | D6's guard wording is unchanged (a node spawn whose env neither spreads `process.env`, nor sets `NODE_OPTIONS`, nor comes from `story-env.mjs`), and verify 1 checked it against the tracked sites. |
| PLAN-SECURITY-1-001 | resolved | D2 step 1, FR-006, US2-8, SC-005, exit-mapping.md Setup and R-02 now check both `packageManager` and `devEngines.packageManager` against the main checkout's pnpm before pnpm starts, with a no-download fixture for each. This closes the residual risk noted in verify 1. |
| PLAN-SECURITY-1-002 | resolved | Option a. `--ignore-scripts`, the corrected allowBuilds claim, the spec edge case and the postinstall fixture are unchanged. |
| PLAN-SECURITY-1-003 | resolved | D1 "Clean environment" now removes `STORY_MODULE_LOG` as well, and data-model.md matches. The runner still rejects `STORY_TEST_NODE_FILES` when any flow variable is present. The inherited ONLY plus NODE_FILES and the preload fixtures remain. |
| PLAN-SECURITY-1-004 | resolved | Option b. FR-017, D1 "Committed only", US3-11, exit-mapping.md Flow and R-10 are unchanged: `unavailable` when the tooling is dirty, and `tooling_tree` is recorded in `tdd-check.json`, `red.sh`'s JSON and `red-commits`. |
