# Data model: 014

> **Superseded in part by spec 032** (`specs/032-mission-ui-story-suite/data-model.md`) for **Suite** (five suites:
> `mission-ui` joins, mission-shell gains the browser `unit` tool and the node suite the `gates` tool) and **Runner
> environment** (`STORY_BROWSER_CACHE`, `STORY_BROWSER_TOOL_TIMEOUT`, `STORY_TEST_BROWSER`,
> `STORY_TEST_BROWSER_SKIPPED`, `STORY_TEST_GATES`; `STORY_TEST_SVELTE_ONLY` is gone), and for the run result file
> additions (the browser record, tool `cause` and the node suite's `tools.gates`; the node suite's `files_exit` and its
> rule are in the `STORY_TEST_RESULT` description of `tooling/speckit/bin/story-test.sh`). Where the two differ, 032's
> applies.

- **Suite** — `id` (`node` | `contract` | `cargo` | `mission-shell`), `owns` (path globs), `root` (the path whose
  absence makes a selected suite exit 2), `run` (commands), `map` (tool result → 0/1/2).
- **Selection** — `{suites[], uncovered[], svelte_only[], shared[]}` from `story-suites.mjs`, computed for a commit
  range: `tdd-check` once for `base..HEAD`, `red.sh` for `base..<red sha>`. Invariants: every suite owning a changed
  path is in `suites`; any shared input selects all suites; `uncovered` non-empty or `suites` empty → run exit 2. A
  suite whose tests only read a changed path it does not own is not selected; CI is the regression gate (operator
  fork decision 2026-12-21, PLAN-FRESH-1-004 b).
- **Runner environment** — set by the flow in a cleaned environment (every other `STORY_TEST_*`, `STORY_MISSING_LOG`,
  `STORY_MODULE_LOG`, `NODE_OPTIONS`, `NODE_PATH` removed): `STORY_TOOLING`, `STORY_PNPM_VERSION`,
  `STORY_TEST_REQUIRED`, `STORY_TEST_UNCOVERED`, `STORY_TEST_SVELTE_ONLY`, `STORY_TEST_SETUP_OVERLAY`,
  `STORY_TEST_OVERLAY`, `STORY_TEST_RESULT`. Kept from the caller: `STORY_TEST_SUITES` (adds, logged),
  `STORY_CARGO_TARGET_DIR`. Hand runs only: `STORY_TEST_ONLY` (restricts; exit 2 if it drops a required suite),
  `STORY_TEST_NODE_FILES` (test-only, valid only with `STORY_TEST_ONLY` and never with a flow variable). Set by the
  runner per test file: `NODE_OPTIONS=--import=<hook>`, `STORY_MISSING_LOG=<one log per file>`, `STORY_MODULE_LOG=<one
  log per file>`, `STORY_TEST_FILE=<the file>`.
- **Missing-package log** (`STORY_MISSING_LOG`, one per test file, D6) — one JSON line per bare-package miss:
  `{"package":"<name>","in_node_modules":<bool>}`, `in_node_modules` true when the importer has a `node_modules`
  path segment (no importer path is written). A record with `in_node_modules` false always makes the file 2; one
  with `in_node_modules` true only when the file exits non-zero (*operator decision R1-02 option a*).
- **Run result file** (`STORY_TEST_RESULT`) — `{"suites":{"<id>":{"exit":N}}}`. All paths are worktree-relative;
  a path outside the worktree is recorded as `null`: since `files` is keyed by path, such an entry goes into the
  tool's `outside[]` array as `{"file": null, "exit", "signals"}` (*R1-04, phase 2 review round 1*), and its exit is
  part of the tool's exit.
  - `cargo` adds, on a build failure, `build_errors[]` (`code`, `files[]`, `targets[]`: the source path of each test
    target whose compilation reported the error; a codeless `CARGO_BIN_EXE_<name>` error has `code` null, `bin_exe`
    and `package`); after a successful build, `test_targets[]` and `failed_binaries[]`, each `{package, src}` (`src` =
    the test target's root file; cargo runs with `--no-fail-fast`, PLAN-FRESH-2-004 b); in every entry,
    `unattributed` (D12), the count of build errors without a code or a primary span and of failures nothing
    explains: a failed build with no compiler error counts once, and after a successful build a non-zero test run
    with no `test result: FAILED` line adds 1 (the suite is 2); and `orphan_tests[]`, the overlaid cargo test files of
    no workspace member package, which make the suite 2 (operator scope amendment 5).
  - `node` and `contract` add `files{<rel file>: {exit, signals[], module_errors[]}}`, each Node module error with
    `specifier`, `importer`, `resolved` and `own_process` (D14).
  - `mission-shell` adds `tools: {svelte_check: {exit, files{...}, outside[], problems[]}, logic: {exit, unhandled[],
    files{...}, outside[]}}`, so each tool has its own exit next to the suite's (the worst of the two). Phase 5's `moduleRed`
    and `countBase` refuse any `outside` entry (the run stays 2), rather than iterate `files` only. Their module errors have `specifier`,
    `importer` and `candidates[]` (the TypeScript resolution candidates, FR-018 condition 2) instead of `resolved`.
    `logic.unhandled[]` lists the unhandled errors of the vitest run (message only), taken from a source other than
    the JSON report, which does not carry them (D14, R-12); any entry makes `logic` 2. `svelte_check.problems[]`
    lists the tool-level problems of the svelte-check run and is written only when non-empty; any entry makes
    `svelte_check` 2, and `moduleRed` refuses the tool.
    *Amended 2027-01-02 (specs/034 FR-013, #152):* `logic` adds `problems[]`, written only when non-empty: one string
    per tool-level cause of the vitest run, beginning with the fixed text of its cause (`no tests ran`, `no report`,
    `could not start`, `tool exit <code>` or `report could not be parsed`), optionally followed by `: <detail>` with
    no absolute path. Every other cause (a failed assertion, a file-level error, a resolution error, an unhandled
    error) keeps its own record and adds no entry. `logic`'s exits do not change: `tool exit <code>` next to a failed
    assertion leaves it 1. The mapping lives in `tooling/speckit/bin/story-ts-map.mjs` (034 plan D3).
- **Run evidence** — exit code and redacted log per worktree. `tdd-check.json` adds `tooling_tree`,
  `final_tests_on_base_counted` and `final_tests_on_base_reason`; `final_tests_on_base_exit` stays the runner's raw
  exit. `red.sh`'s JSON adds `tooling_tree`; a `red-commits` line may carry a third field `tooling=<tree>`. Either
  script reports `unavailable` when the tooling has uncommitted changes.
- **States of one suite run** — `pass` (0), `assertion` (1), `unusable` (2: not run, absent root, tool error,
  unresolved module, missing package, zero tests, uncovered file, a cargo test file of no workspace member).
  Combination: worst wins (2 > 1 > 0). The only counted exceptions are FR-016's Rust compile-red (including a crate
  the phase adds, operator scope amendment 5) and FR-018's missing relative module on base, judged by
  `tdd-check`, never by the runner; each unusable suite may be accepted by its own rule, and the base run records
  every reason (O5 a).
