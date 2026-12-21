# Data model: 014

- **Suite** — `id` (`node` | `cargo` | `mission-shell`), `owns` (path globs), `run` (commands), `map` (tool result → 0/1/2).
- **Selection** — `{suites[], uncovered[], svelte_only[], shared[]}` from `story-suites.mjs`, computed for a commit
  range: `tdd-check` once for `base..HEAD`, `red.sh` for `base..<red sha>`. Invariants: every suite owning a changed
  path is in `suites`; any shared input selects all suites; `uncovered` non-empty or `suites` empty → run exit 2.
- **Runner environment** — `STORY_TOOLING`, `STORY_TEST_REQUIRED`, `STORY_TEST_UNCOVERED`, `STORY_TEST_SVELTE_ONLY`
  (set by the flow); `STORY_TEST_SUITES` (adds), `STORY_TEST_ONLY` (restricts; exit 2 if it drops a required suite),
  `STORY_TEST_NODE_FILES` (test-only, valid only with `STORY_TEST_ONLY`).
- **Run evidence** — unchanged: exit code and redacted log per worktree; `tdd-check.json` fields unchanged.
- **States of one suite run** — `pass` (0), `assertion` (1), `unusable` (2: not run, tool error, unresolved module,
  missing package, zero tests, uncovered file). Combination: worst wins (2 > 1 > 0).
