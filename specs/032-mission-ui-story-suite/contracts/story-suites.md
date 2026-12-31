# Contract: story suites and selection (032; supersedes spec 014's contract in part)

Spec 014's `contracts/story-suites.md` stays binding except where this file says otherwise.

## Suites

| Suite | Root | Tools (in order) |
|---|---|---|
| `node` | as 014 | as 014, then `gates` (`vitest run --config gates/vitest.config.ts` from the repository root; only when selected) |
| `contract` | as 014 | as 014 |
| `cargo` | as 014 | as 014 |
| `mission-shell` | `packages/mission-shell` | `svelte_check`, `logic`, `unit` (browser; only when selected) |
| `mission-ui` (new) | `packages/mission-ui/vitest.config.ts` | `unit` (browser), then `perf` (browser) |

Every vitest tool (`logic`, `unit`, `perf`, `gates`) runs with one invocation: `--reporter=json --outputFile=<tmp>`,
the story reporter (`story-vitest-reporter.mjs`) as a second `--reporter`, and `STORY_VITEST_UNHANDLED=<tmp>` in its
environment; the browser tools add `--browser.api.port=<free port>`. The mission-ui and mission-shell tools run in
their package directory, `gates` from the repository root; report paths are made worktree-relative.

Hand runs (no `STORY_TEST_REQUIRED`): `mission-ui` runs both tools when its root is present; mission-shell `unit` runs
only when `STORY_TEST_ONLY` or `STORY_TEST_SUITES` names `mission-shell`, and the runner logs `hand run: mission-shell
unit not run (name mission-shell in STORY_TEST_ONLY or STORY_TEST_SUITES to run it)` otherwise; `gates` runs when
`gates/vitest.config.ts` is present and the node suite runs, never with `STORY_TEST_NODE_FILES` (logged
`gate self-tests not run (STORY_TEST_NODE_FILES)`).

## Selection (`story-suites.mjs --from --to`)

Output adds three keys to 014's `{"suites","uncovered","shared"}` (`svelte_only` is removed):

```json
{
  "browser": { "mission-ui": ["unit", "perf"], "mission-shell": ["unit"] },
  "browser_not_selected": [{ "package": "mission-ui", "reason": "source-only" }],
  "gates": false
}
```

Sets:

- Owned sets are 014's, unchanged: `mission-shell` owns `packages/mission-shell`, `packages/mission-ui` and
  `vendor/ocelle`, test paths included. For the rules below, mission-ui's paths are `packages/mission-ui/**` and
  `vendor/ocelle/**`; mission-shell's are all three directories.
- Browser test sets: mission-ui `packages/mission-ui/test/**`; mission-shell `unit` `packages/mission-shell/test/**`
  not under `packages/mission-shell/test/logic/**`.
- Transition flag: `BROWSER_SELECTS_SOURCE` in `tooling/speckit/bin/story-suites.mjs`, `false` when 032 lands; 031's
  phase 1 sets it to `true` (spec FR-012).

Rules:

1. Every changed path selects its owners as in 014. A path in either browser test set, or anywhere under the
   mission-shell directories, puts `mission-shell` in `suites`; with `unit` when rule 2 or 3 selects it, otherwise
   svelte-check and `logic`.
2. Flag off: `mission-ui` is in `suites` and `browser["mission-ui"]` is `["unit","perf"]` iff a changed path is in
   mission-ui's browser test set; `browser["mission-shell"]` is `["unit"]` iff a changed path is in mission-shell's
   browser test set.
3. Flag on: `mission-ui` is in `suites` and `browser["mission-ui"]` is `["unit","perf"]` iff a changed path is under
   `packages/mission-ui/**` or `vendor/ocelle/**`; `browser["mission-shell"]` is `["unit"]` iff a changed path is under
   any mission-shell directory.
4. A shared input selects every non-browser suite and never a browser project, with the flag on or off.
5. For each browser package not selected, `browser_not_selected` has `{package, reason: "source-only"}` when a path of
   that package changed that `test_pathspec` does not count as a test file; else `{package, reason: "shared input
   only"}` when a shared input changed; else no entry. With the flag on, `source-only` does not occur.
6. `gates` is `true` iff a changed path is under `gates/`; every such path selects `node`. A shared input alone leaves
   it `false`.
7. A changed test file under `packages/mission-ui/test/**`, and a changed gate self-test that `gates/vitest.config.ts`
   includes, is covered (not in `uncovered`) when its suite is selected. Any other `gates/**/*.selftest.ts` and every
   `*.spec.ts` stay uncovered.

The rules follow spec FR-008 and FR-012.

## Runner variables passed by the flow

- `STORY_TEST_BROWSER`: comma-separated `<suite>:<tool>` from `browser`.
- `STORY_TEST_BROWSER_SKIPPED`: newline-separated `<package>\t<reason>` from `browser_not_selected`; each logged as
  `story-test: browser projects not selected: <package> (<reason>)`.
- `STORY_TEST_GATES`: `1` from `gates: true`, else empty. When `node` runs without it, the runner logs
  `story-test: gate self-tests not selected (no change under gates/)`.
- `STORY_BROWSER_CACHE`: the cache location (see data-model.md).

`STORY_TEST_SUITES` (014, kept from the caller): in a flow run, a browser suite it names that is not in
`STORY_TEST_REQUIRED` runs all its tools (`mission-ui`: `unit`, `perf`; `mission-shell`: `svelte_check`, `logic`,
`unit`), logged as `story-test: <suite>: added by the caller (STORY_TEST_SUITES); running all its tools`. A suite in
both runs the tools the flow variables give. A `node` suite added that way does not run `gates`.

A suite in the run set in which no tool ran is 2 (`story-test: <suite>: no tool ran`).

The runner gives 2 with a cause for: an unknown `<suite>:<tool>` in `STORY_TEST_BROWSER`; a required `mission-ui`
without both of its tools; a browser entry whose suite is in neither `STORY_TEST_REQUIRED` nor `STORY_TEST_SUITES`;
in a flow run, a required
`mission-ui` named in neither `STORY_TEST_BROWSER` nor `STORY_TEST_BROWSER_SKIPPED`; a malformed
`STORY_TEST_BROWSER_SKIPPED` line; `STORY_TEST_GATES` set without `node` required; a `STORY_BROWSER_TOOL_TIMEOUT`
that is set, not empty and not a whole number of seconds from 1 to 3600 (before any suite; see exit-mapping.md and
data-model.md). `STORY_TEST_NODE_FILES` refuses `STORY_TEST_BROWSER`, `STORY_TEST_BROWSER_SKIPPED` and
`STORY_TEST_GATES` (in place of `STORY_TEST_SVELTE_ONLY`).
