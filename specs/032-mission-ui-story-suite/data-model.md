# Data model (032; extends spec 014's data-model.md)

## Runner environment

| Variable | Set by | Meaning |
|---|---|---|
| `STORY_BROWSER_CACHE` | caller; the flow passes it through | shared browser cache; default the caller's `PLAYWRIGHT_BROWSERS_PATH`, else `$HOME/.cache/ms-playwright`. Logged by name, never by value. |
| `STORY_TEST_BROWSER` | flow | browser tools to run, `<suite>:<tool>` |
| `STORY_TEST_BROWSER_SKIPPED` | flow | `<package>\t<reason>` lines, logged |
| `STORY_TEST_SVELTE_ONLY` | removed | — |

Cleared before any suite: `PLAYWRIGHT_*` (the runner then sets `PLAYWRIGHT_BROWSERS_PATH` to its per-run directory and
`PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1`), `VITEST_*`, `VITE_*`, `PWDEBUG`, `BROWSER`, `DEBUG`.

## Run result file additions

```json
{
  "suites": {
    "mission-ui": {
      "exit": 2,
      "browser": { "started": true, "pinned": "1234", "launched": "1243", "cause": null },
      "tools": {
        "unit": { "exit": 2, "unhandled": false, "files": { "packages/mission-ui/test/x.test.ts": { "exit": 2, "signals": ["missing-package"] } }, "outside": [] },
        "perf": { "exit": 0, "unhandled": false, "files": {}, "outside": [] }
      }
    },
    "mission-shell": { "tools": { "svelte_check": {}, "logic": {}, "unit": {} }, "browser": {} }
  }
}
```

No absolute path; a path outside the worktree is `null`.

## Selection

As contracts/story-suites.md (`browser`, `browser_not_selected`).
