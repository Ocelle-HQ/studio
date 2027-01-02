# Squad round 2: fixes 1

Applied by the planner to `spec.md`, `plan.md`, `data-model.md`, `contracts/story-suites.md`,
`contracts/exit-mapping.md` and `quickstart.md`, with the operator's fork decisions of `refute.md` (all three (a);
2026-12-30, decided by human:MOES-Media, relayed by orchestrator session_01PdRUzLLMTUsYhrGHpfXHck). The round-1
operator decisions (D-1, D-2, #203, the Interface pin) still bind and are unchanged.

| ID | Resolution | Where |
|----|------------|-------|
| PLAN-ARCHITECTURE-2-001 | fixed | plan D11 (`countBase` for a suite with files and tools: files under `<suite>` when any gave 2, each 2-tool under `<suite>.<tool>`, every part that gave 2 must be accepted; four recorded-result cases in `tdd-check.test.mjs`), Phasing 2 (the change and `tooling/speckit/test/tdd-check.test.mjs` added to its paths), Summary, Complexity Tracking; data-model.md (node example with files and `tools.gates`, `countBase` rule); contracts/exit-mapping.md "tdd-check base run" |
| PLAN-ARCHITECTURE-2-002 | decided: (a) | spec Context (round-2 amendment), FR-001, FR-018 (gate self-tests as a fourth tool, test files `gates/**/*.selftest.ts` the config includes, importer relative to the repository root, no browser condition), US8 (title, description, Independent Test, scenarios 4 and 6), SC-003; plan Input, Summary, D7 (`node.gates`, test files per tool, importer joined to the repository root), D10 (one whole `tdd-check` run for the `node.gates` accepted case), Phasing 3 (recorded cases for `node.gates`, the whole run, `story-test-fixtures.test.mjs` and `fixtures/gates-selftest/**` added to its paths), Constitution Check VIII row; contracts/exit-mapping.md |
| PLAN-ARCHITECTURE-2-003 | fixed | plan D4 "Common invocation" (JSON report, story reporter as second reporter, `STORY_VITEST_UNHANDLED`, working directory per tool, paths made worktree-relative; missing record is 2), D2 and D11 refer to it, Phasing 1 and 2 (missing-record cases per tool); contracts/story-suites.md Suites (one invocation for every vitest tool, `gates` from the repository root); contracts/exit-mapping.md |
| PLAN-ARCHITECTURE-2-004 | decided: (a) | spec Context (round-2 amendment), SC-003 (runner-check wording); plan D5 "Suites a caller adds" (a browser suite in `STORY_TEST_SUITES` and not required runs all its tools, logged; a suite in both follows the flow variables; a caller-added `node` runs no `gates`), "No tool ran" (2, with SC-003 cases in phases 1 and 2), runner check widened to `STORY_TEST_REQUIRED` or `STORY_TEST_SUITES`; D2 (`STORY_TEST_NODE_FILES` never runs `gates`, logged; fix part in either option); Phasing 1 and 2 (cases, `story-test-worktree.test.mjs` added to phase 2's paths); Constitution Check VIII rows; contracts/story-suites.md; contracts/exit-mapping.md; data-model.md |
| PLAN-FRESH-2-002 | decided: (a) | plan D2 "Hand runs" (mission-shell `unit` only when `STORY_TEST_ONLY` or `STORY_TEST_SUITES` names `mission-shell`, logged otherwise; msCase cases keep 0 and 1), D10 "`browser-shell-pkg/` while #203 is open" (own `vitest.config.ts`, Playwright provider, no svelte plugin, no `.svelte` component; a red start test on this tree first), D9 docs line, Phasing 2; contracts/story-suites.md; data-model.md; quickstart step 2 |
| PLAN-FRESH-2-003 | fixed | plan D3 rule 1 (`mission-ui` is in `suites` exactly when `browser["mission-ui"]` is non-empty, added after rules 2 and 3 as `owners()` never yields it), Phasing 2 (US5 scenario 9 asserts `suites` includes `mission-ui`); contracts/story-suites.md rules 2 and 3 already said so |
| PLAN-FRESH-2-005 | fixed | plan § Effect on other lanes (every node-suite flow run in any lane needs `STORY_BROWSER_CACHE` or `PLAYWRIGHT_BROWSERS_PATH`; without one the real-browser fixture tests fail and the node suite is not green; the per-worktree cost is the `test:story-flow` wall time each phase records, N + 3 times per `tdd-check`), D9 known-limitation bullet; quickstart step 4 |

Duplicates (no separate fix): PLAN-ARCHITECTURE-2-005 (carried by PLAN-FRESH-2-005), PLAN-FRESH-2-001 (carried by
PLAN-ARCHITECTURE-2-001), PLAN-FRESH-2-004 (carried by PLAN-ARCHITECTURE-2-004).

Planner choices inside those decisions, for the operator to see at the re-gate:

- Fork PLAN-ARCHITECTURE-2-004 (a) covers a suite that is in `STORY_TEST_SUITES` and not in `STORY_TEST_REQUIRED`. A
  suite in both runs the tools the flow variables give, and the runner logs that the caller's entry added nothing, so a
  caller cannot widen a required suite's browser tools unseen. A `node` suite a caller adds runs its files but not the
  `gates` tool (the selection's `gates` key decides that), with the not-selected log line.
- Fork PLAN-FRESH-2-002 (a) is applied to mission-shell `unit` only; hand runs still run both mission-ui tools when
  `packages/mission-ui` is present, as the fork names only mission-shell `unit`.
- The `node.gates` FR-018 accepted case is one whole `tdd-check` fixture run (no browser) in
  `story-test-fixtures.test.mjs`, so SC-003's "fixture for the accepted case" holds as for the browser tools; the
  refused cases are recorded results.

## Spec requirements changed (for the spec re-gate)

- Context: a round-2 amendment paragraph recording forks PLAN-ARCHITECTURE-2-002 = (a) and PLAN-ARCHITECTURE-2-004 =
  (a).
- FR-001: the relative-module base rule is extended to the browser projects and the gate self-tests.
- FR-018: covers the node suite's gate self-tests with the same conditions; condition 1 names their test files
  (`gates/**/*.selftest.ts` that `gates/vitest.config.ts` includes) and their importer (relative to the repository
  root); condition 4's browser-start part does not apply to them and now names tools beside files and suites.
- US8: title, description and Independent Test include the gate self-tests; scenario 4's refused cases apply to them;
  new scenario 6 (the gate self-test accepted case).
- SC-003: FR-018's accepted-case fixtures include the gate self-tests; the runner check "a browser tool whose suite is
  not required" now reads "neither required nor added by the caller", as fork PLAN-ARCHITECTURE-2-004 = (a) makes a
  caller-added browser suite valid (wording only, to keep SC-003 consistent with the decided fork).

No other spec requirement changed. Fork PLAN-FRESH-2-002 and the four fixes change only the plan and design
artifacts.
