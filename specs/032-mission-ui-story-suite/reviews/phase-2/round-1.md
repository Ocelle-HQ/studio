---
phase: 2
round: 1
reviewer: reviewer-renata
verdict: changes_requested
base: 4a57083264b3411db3cc6e3f059b45f8566c6387
head: 190fcd87be11e9a0d566fdf65b606550e8c03cc5
tdd_check: pass
lenses: [security]
architecture_receipt: architecture-1.json
architecture_digest: sha256:15ac78f74ca42339a93fc9a8745d4b67d7863e9e968ad1ddbedf363c57d24944
---

# Phase 2 review, round 1

Scope: `git diff 4a570832..190fcd87` (red commit `d232cd38`, implementation `a6945223`, red/green record `3c6d0832`,
architecture receipt `190fcd87`). Lenses from `review-plan.mjs phase 2`: `security` (ci-perf and docs-hygiene are
dropped: no changed path matches them; no stack lens applies). Architect Andy receipt `architecture-1.json`:
`phase-status 2` exit 0, ready, 0 blocking, 0 operator-required, nothing overruled, so there are no `ARCH` rows.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | blocking | contract-fidelity | security | tooling/speckit/bin/story-suites.mjs:313-324; tooling/speckit/bin/story-test.sh:880-883 | `countBase` does not judge the node files part on its own when that part gave 2 but no single file entry gave 2. Plan D11 (plan.md:419) says "the suite counts as accepted only when every part that gave 2 is accepted". The files-and-tools branch decides whether the files part gave 2 only through `files.some((e) => e?.exit === 2)` (line 315). GATES_MAP then overwrites the node entry's `exit` with the worst of files and tool (story-test.sh:881-883), so the files part's own exit is lost. Two runner outcomes give a node files part of 2 with no file at 2: "no files ran" (NODE_MAP writes `files: {}`) and a node mapping that wrote no result (`node_suite` writes `{"exit":2}`; GATES_MAP's catch keeps no `files`, so the tools-only branch at line 324 applies). In both, an accepted `node.gates` verdict alone counts the base run as red. I checked this with disposable cases (not committed). `countBase({suites:{node:{exit:2,files:{},tools:{gates:{exit:2}}}}}, scaffold, {'node.gates':{accepted:true}})` gives `{"exit":1}`, and the same entry without `files` also gives `{"exit":1}`. Today no rule accepts `node.gates`, so the gate still fails closed. Phase 3 (T032, plan "node.gates" FR-018 rule) adds that rule, and from then on the hole decides what tdd-check counts as red, which affects what may merge. The four tdd-check.test.mjs D11 cases (from :773) all carry a file entry, so none covers this. | Keep the files part's own exit in the node result entry when the gates tool is added: for example, GATES_MAP records the node mapper's exit separately, and a missing or unreadable node entry stays a files part of 2. In `countBase`, treat a files part that gave 2 with no file entry at 2 (including no `files` at all on a suite whose files part is not known to be 0 or 1) as refused, with a reason, never as covered by a tool verdict. Add a red test first in tdd-check.test.mjs for both shapes (`files: {}` and no `files`, node exit 2, `gates` 2 with only `node.gates` accepted: stays 2). |
| R1-02 | note | other | security | specs/032-mission-ui-story-suite/reviews/phase-2/measurements.md ("The real tree") | On the real tree, mission-shell `unit` gives 2 (`Missing "./internal/init-operations" specifier in "svelte"`, #203). Until #203 is fixed, any phase that changes `packages/mission-shell/test/**` outside `test/logic/` gets mission-shell 2. The plan expects this and it is listed for the phase gate (SPEC-4-05). The operator decides at the gate. | None for the implementer; the operator decides at the phase gate. |
| R1-03 | note | test-quality | security | tooling/speckit/test/story-test-fixtures.test.mjs (flow 2305 case, US1-8 helper case, D3 exports case, D14 US6-9 case) | The red commit moved four existing type-only cases from `test/*.test.ts`, `test/support/` and `test/types/` to helpers under `test/logic/support/*.check.ts`. Their assertions are unchanged apart from the paths, and the red commit message gives the reason: at the old paths they now select mission-shell `unit`, which this layout cannot start while #203 is open. This is not a weakening. The svelte-check-only evidence path for type tests outside `test/logic/` has no fixture case at its old location until #203 is fixed. | None now; once #203 is fixed, consider moving the cases back. |

## Contract fidelity

- **Selection (plan D3, rules 1-6, FR-008, FR-012).** `select()` (story-suites.mjs:152-199) keeps a per-package
  record for mission-ui (`MU_PATHS`, its test set) and mission-shell (`MISSION_SHELL_DIRS`, `test/**` outside
  `test/logic/`). I checked it with disposable cases (not committed), each with the flag off and on: mission-shell
  test, logic test, source; mission-ui source and test helper; `vendor/ocelle`; `pnpm-lock.yaml`; a gate self-test;
  a self-test under `gates/plants/` and under `gates/sub/`; `gates/dormant.json`. Every output matches the plan's
  worked examples. A shared input never selects a browser project, with the flag off or on. `source-only` never
  arises with the flag on. A mission-ui test change selects mission-ui and mission-shell (fork 1-006 a). With the
  flag off, mission-ui or `vendor/ocelle` source logs `source-only` for both packages. A self-test that
  `GATES_INCLUDE` does not match stays uncovered.
- **Flag isolation (ARCH-003, ARCH-005).** `BROWSER_SELECTS_SOURCE` is `false` and appears in one place. Nothing
  else reads it except the default of `select()`'s parameter (story-suites.mjs:41, 152). No `process.env` read and
  no CLI option affect it (grep). The CLI test asserts this.
- **Gates (plan D11).** `owners()` gives `node` for every path under `gates/`. `gates` is true for any path under
  `gates/`. `GATES_INCLUDE` equals `gates/vitest.config.ts`'s include list, and a drift test holds the two equal.
  The runner (story-test.sh:168-185, 885-909) runs the tool in these cases: a flow run with
  `STORY_TEST_GATES=1`, or a hand run with the config present. It never runs with `STORY_TEST_NODE_FILES`, which
  logs it. `STORY_TEST_GATES` other than `1`, or without `node` required, is 2. The node suite's exit is the worst
  of its files and the tool.
- **mission-shell `unit` (plan D2, D4, D12, FR-019).** The browser start, the per-tool run under `story-bound.mjs`
  and the verdict mapping are taken out of the mission-ui code into `browser_start`, `browser_tool` and
  `browserRun()`, unchanged. mission-shell uses them when `ms_unit` is set: a flow run with
  `mission-shell:unit`, a mission-shell the caller adds (logged), or a hand run that names mission-shell. Every
  other hand run logs the hand-run line. A suite in both `STORY_TEST_REQUIRED` and `STORY_TEST_SUITES` runs the
  flow's tools, with the log line. The suite exit is the worst of the three tools and the browser start.
- **Runner checks (plan D5).** `mission-shell:unit` joins `BROWSER_TOOLS`. `STORY_TEST_GATES` replaces
  `STORY_TEST_SVELTE_ONLY` in the `STORY_TEST_NODE_FILES` refusals. `STORY_TEST_SVELTE_ONLY`, `svelte_only` and the
  "covered by svelte-check only" line are removed everywhere.
- **Plumbing.** `story_use_selection` refuses a selection without a boolean `gates`, and `story_run_tests_at`
  exports `STORY_TEST_GATES`. The story-config.yml prose matches ARCH-004. The `.specify` copies are byte-identical
  to the source copies, and sync-check passes.
- **countBase (plan D11).** The four planned cases are implemented and tested. One case is not: a files part that
  gave 2 without a per-file 2, see R1-01.
- **Tasks.** T018-T031 are all ticked and their work is present. The only tasks.md change is the ticks. No file
  outside the phase's `route.json` paths changed, apart from the feature's own review evidence.
- **Constitution.** VII: no absolute or home paths in the fixtures or the committed evidence (`git grep`); browser
  output passes through `browserRun`'s redactor; hygiene finds 0. VIII: a red commit on its own, then green; tdd-check
  passes. X: every commit in the range is signed off and conventional. No manifest, lockfile or workflow changed, so
  the supply chain and pins are unchanged.

## Test quality

- Red commit `d232cd38` changes tests and fixtures only (`tests_only` true in tdd-check). Its run gave exit 1. The
  failing files are story-suites, story-test-exit, story-test-fixtures, story-test-worktree, tdd-check and
  story-browser-real, each `exit 1 (assertion failures)`. The reasons are missing behaviour, not setup errors.
  Examples: the selection output has no `browser["mission-shell"]` or `gates`; the real-browser mission-shell case
  shows svelte-check ran and `unit` did not; the fixture flow's `red.sh` gave `exit_code: 0` because `unit` did not
  run.
- `git diff d232cd38..HEAD -- tooling/speckit/test` is empty: no test changed after the red commit.
- I found no `skip`, `only` or `todo` and no conditional assertion in the added tests (grep of the added lines).
  The tests assert recorded results, log lines and exit codes from real runner invocations or from `select()` and
  `countBase()` directly, not mocks.
- Coverage: US5 scenarios 5-7 and 9-12 have tests with the flag off and on. The mission-shell `unit` tests cover a
  missing reporter record, zero tests, no browser and the timeout at `STORY_BROWSER_TOOL_TIMEOUT=1`. The gates tests
  cover pass, 1, missing-package, missing record, zero tests and no config. The STORY_TEST_GATES runner checks,
  caller-added and hand-run paths, the drift guards, and the real-browser and real-vitest red then green pairs
  (including `red.sh` and `tdd-check` on the fixture) are all covered. The one gap is R1-01.
- No `scaffold.sha` in this phase.

## Checks run

All on candidate `190fcd87be11e9a0d566fdf65b606550e8c03cc5` (HEAD; the working tree differed only by the evidence
logs and `tdd-check.json` that the tdd-check rerun below rewrote, committed with this review).

| Command | Candidate | Result |
|---------|-----------|--------|
| `.specify/extensions/story/scripts/tdd-check.sh 2` (rerun: the recorded `tdd-check.json` had head `a6945223`, not HEAD) | 190fcd87 | `pass`: red `phase` exit 1, final tests on base exit 1 (counted 1), head exit 0, no problems |
| `pnpm test:scripts` | 190fcd87 | exit 0, 1757 pass, 0 fail |
| `pnpm test:story-flow` (worktree, fixtures, real browser) | 190fcd87 | exit 0, 78 pass, 0 fail |
| `pnpm hygiene` (sync-check, then check-hygiene) | 190fcd87 plus the regenerated evidence | exit 0, in sync, 0 findings |
| `tooling/speckit/bin/architecture-check.sh phase-status 2` | 190fcd87 | exit 0, ready, 0 blocking |
| Disposable boundary probes of `select()` and `countBase()` (scratch script outside the repository, not committed) | 190fcd87 | `select()` as the plan says; `countBase()` fails open as R1-01 describes |

Rust checks (`cargo fmt`, `clippy`, `cargo test`): not run, because the phase changes no Rust. The tdd-check runs
included the cargo suite as part of the shared-input selection.

## Earlier findings

None: this is the first round of phase 2.
