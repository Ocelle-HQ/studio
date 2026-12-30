# Contract: story suites and selection (032; supersedes spec 014's contract in part)

Spec 014's `contracts/story-suites.md` stays binding except where this file says otherwise.

## Suites

| Suite | Root | Tools (in order) |
|---|---|---|
| `node` | as 014 | as 014 |
| `contract` | as 014 | as 014 |
| `cargo` | as 014 | as 014 |
| `mission-shell` | `packages/mission-shell` | `svelte_check`, `logic`, `unit` (browser; only when selected) |
| `mission-ui` (new) | `packages/mission-ui/vitest.config.ts` | `unit` (browser), then `perf` (browser) |

## Selection (`story-suites.mjs --from --to`)

Output adds two keys to 014's `{"suites","uncovered","shared"}` (`svelte_only` is removed):

```json
{
  "browser": { "mission-ui": ["unit", "perf"], "mission-shell": ["unit"] },
  "browser_not_selected": [{ "package": "mission-ui", "reason": "source-only" }]
}
```

- `mission-ui` is in `suites` and `browser["mission-ui"]` is `["unit","perf"]` iff a changed path is under
  `packages/mission-ui/test/**`.
- `browser["mission-shell"]` is `["unit"]` iff a changed path is under `packages/mission-shell/test/**` and not under
  `packages/mission-shell/test/logic/**`.
- A changed path under `MISSION_SHELL_DIRS` outside those sets selects `mission-shell` (svelte-check, `logic`) and adds
  `{package, reason: "source-only"}` for each browser package not selected by its own tests.
- A shared input selects every non-browser suite and adds `{package, reason: "shared input only"}` for each browser
  package not selected by its own tests. It never selects a browser project.
- Operator decisions: R1 = b and shared inputs = (i), decided by human:MOES-Media, relayed by orchestrator
  session_01PdRUzLLMTUsYhrGHpfXHck (spec FR-012).

## Runner variables passed by the flow

- `STORY_TEST_BROWSER`: comma-separated `<suite>:<tool>` from `browser`.
- `STORY_TEST_BROWSER_SKIPPED`: newline-separated `<package>\t<reason>` from `browser_not_selected`; each logged as
  `story-test: browser projects not selected: <package> (<reason>)`.
- `STORY_BROWSER_CACHE`: the cache location (see data-model.md).
