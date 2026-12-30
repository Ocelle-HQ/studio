# Data model (032; extends spec 014's data-model.md)

## Runner environment

| Variable | Set by | Meaning |
|---|---|---|
| `STORY_BROWSER_CACHE` | caller; the flow passes it through; the runner sets it from `PLAYWRIGHT_BROWSERS_PATH` when unset | shared browser cache. Its only default is the caller's `PLAYWRIGHT_BROWSERS_PATH`; with neither set the browser suites are 2 (cause `no-browser`, naming both variables). Kept in every suite's environment. Logged by name, never by value. |
| `STORY_TEST_BROWSER` | flow | browser tools to run, comma-separated `<suite>:<tool>` from `mission-ui:unit`, `mission-ui:perf`, `mission-shell:unit` |
| `STORY_TEST_BROWSER_SKIPPED` | flow | newline-separated `<package>\t<reason>` lines, reason `source-only` or `shared input only`; each logged |
| `STORY_TEST_GATES` | flow | `1` when the node suite runs the `gates` tool, else empty |
| `STORY_TEST_SVELTE_ONLY` | removed | — |

Cleared by the runner before any suite (one exact list, plan D5): every variable whose name starts with `PLAYWRIGHT_`,
`PW_`, `PWTEST_`, `VITEST_` or `VITE_`, and `PWDEBUG`, `BROWSER`, `DEBUG`, `DEBUG_FILE`. `STORY_BROWSER_CACHE` is set
from `PLAYWRIGHT_BROWSERS_PATH` before the clearing and kept. The runner then sets `PLAYWRIGHT_BROWSERS_PATH` to its
per-run directory and `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` for the browser tools only.

The runner refuses (2, with a cause) an unknown `<suite>:<tool>`, a required `mission-ui` without both tools, a browser
entry whose suite is not required, a required `mission-ui` named in neither browser variable in a flow run, a
malformed skipped line, `STORY_TEST_GATES` without `node` required, and any of the three variables together with
`STORY_TEST_NODE_FILES` (contracts/story-suites.md).

## Run result file additions

```json
{
  "suites": {
    "mission-ui": {
      "exit": 2,
      "browser": { "started": true, "pinned": "1234", "launched": "1243", "cause": null },
      "tools": {
        "unit": { "exit": 2, "unhandled": [], "files": { "packages/mission-ui/test/x.test.ts": { "exit": 2, "signals": ["missing-package"] } }, "outside": [] },
        "perf": { "exit": 0, "unhandled": [], "files": {}, "outside": [] }
      }
    },
    "mission-shell": { "tools": { "svelte_check": {}, "logic": {}, "unit": {} }, "browser": {} },
    "node": { "tools": { "gates": { "exit": 0, "unhandled": [], "files": {}, "outside": [] } } }
  }
}
```

- `unhandled` is an array, as for the existing vitest tool (`[]` when none); a reader refuses a missing or non-array
  value.
- `browser.cause` is `null`, `no-browser`, `launch-failed` or `disconnected`; `pinned` and `launched` are build
  numbers, never paths.
- A file signal `disconnected` marks a file-level error caused by a browser disconnect.
- Verdict keys are `<suite>.<tool>`: `mission-ui.unit`, `mission-ui.perf`, `mission-shell.unit`, `node.gates`.

No absolute path; a path outside the worktree is `null`. The cache value and the per-run directory appear only as
`$STORY_BROWSER_CACHE` and `<browser-dir>` in any recorded or printed line.

## Selection

As contracts/story-suites.md (`browser`, `browser_not_selected`, `gates`, the transition flag).
