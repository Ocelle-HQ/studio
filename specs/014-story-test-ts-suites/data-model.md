# Data model: 014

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
- **Run result file** (`STORY_TEST_RESULT`) — `{"suites":{"<id>":{"exit":N}}}`; the cargo entry adds
  `build_errors[]` (`code`, `files[]`; a codeless `CARGO_BIN_EXE_<name>` error has `code` null, `bin_exe` and
  `package`) and `unattributed` on a build failure (D12); the `node`, `contract` and
  mission-shell `logic` entries add `files{<rel file>: {exit, signals[], module_errors[]}}`, each module error with
  `specifier`, `importer`, `resolved` (worktree-relative or null) and, for Node, `own_process` (D14).
- **Run evidence** — exit code and redacted log per worktree. `tdd-check.json` adds `tooling_tree`,
  `final_tests_on_base_counted` and `final_tests_on_base_reason`; `final_tests_on_base_exit` stays the runner's raw
  exit. `red.sh`'s JSON adds `tooling_tree`; a `red-commits` line may carry a third field `tooling=<tree>`. Either
  script reports `unavailable` when the tooling has uncommitted changes.
- **States of one suite run** — `pass` (0), `assertion` (1), `unusable` (2: not run, absent root, tool error,
  unresolved module, missing package, zero tests, uncovered file). Combination: worst wins (2 > 1 > 0). The one
  counted exceptions are FR-016's Rust compile-red and FR-018's missing relative module on base, judged by
  `tdd-check`, never by the runner; each unusable suite may be accepted by its own rule, and the base run records
  every reason (O5 a).
