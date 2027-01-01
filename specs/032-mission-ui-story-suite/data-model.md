# Data model (032; extends spec 014's data-model.md)

## Runner environment

| Variable | Set by | Meaning |
|---|---|---|
| `STORY_BROWSER_CACHE` | caller; the flow passes it through; the runner sets it from `PLAYWRIGHT_BROWSERS_PATH` when unset | shared browser cache. Its only default is the caller's `PLAYWRIGHT_BROWSERS_PATH`; with neither set the browser suites are 2 (cause `no-browser`, naming both variables). Kept in every suite's environment. Logged by name, never by value. |
| `STORY_BROWSER_TOOL_TIMEOUT` | caller (optional); the flow passes it through (it clears only `STORY_TEST_*`) | wall-clock bound of each browser tool run, whole seconds from 1 to 3600; unset or empty: 300. Any other value: 2 before any suite, naming the variable and the range. The runner logs the bound and its source (`default` or the variable's name) once per run (plan D12, spec FR-019). |
| `STORY_TEST_BROWSER` | flow | browser tools to run, comma-separated `<suite>:<tool>` from `mission-ui:unit`, `mission-ui:perf`, `mission-shell:unit` |
| `STORY_TEST_BROWSER_SKIPPED` | flow | newline-separated `<package>\t<reason>` lines, reason `source-only` or `shared input only`; each logged |
| `STORY_TEST_GATES` | flow | `1` when the node suite runs the `gates` tool, else empty |
| `STORY_TEST_SVELTE_ONLY` | removed | — |

Cleared by the runner before any suite (one exact list, plan D5): every variable whose name starts with `PLAYWRIGHT_`,
`PW_`, `PWTEST_`, `VITEST_` or `VITE_`, and `PWDEBUG`, `BROWSER`, `DEBUG`, `DEBUG_FILE`. `STORY_BROWSER_CACHE` is set
from `PLAYWRIGHT_BROWSERS_PATH` before the clearing and kept. The runner then sets `PLAYWRIGHT_BROWSERS_PATH` to its
per-run directory and `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` for the browser tools only.

The runner refuses (2, with a cause) an unknown `<suite>:<tool>`, a required `mission-ui` without both tools, a browser
entry whose suite is neither required nor in `STORY_TEST_SUITES`, a required `mission-ui` named in neither browser
variable in a flow run, a malformed skipped line, `STORY_TEST_GATES` without `node` required, and any of the three
variables together with `STORY_TEST_NODE_FILES` (contracts/story-suites.md), and a `STORY_BROWSER_TOOL_TIMEOUT`
value outside its range (plan D12). A suite in the run set in which no tool ran is 2.

`STORY_TEST_SUITES` (spec 014, kept from the caller by the flow): in a flow run, a browser suite it names that is not
in `STORY_TEST_REQUIRED` runs all its tools (`mission-ui`: `unit`, `perf`; `mission-shell`: svelte-check, `logic`,
`unit`), logged as added by the caller. In a hand run, naming `mission-shell` in it or in `STORY_TEST_ONLY` is what
runs mission-shell `unit`. `STORY_TEST_NODE_FILES` never runs the `gates` tool, and the runner logs that.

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
    "node": {
      "exit": 2,
      "files": { "tooling/x.test.mjs": { "exit": 2, "signals": ["module-not-found"] } },
      "tools": { "gates": { "exit": 0, "unhandled": [], "files": {}, "outside": [] } }
    }
  }
}
```

- `unhandled` is an array, as for the existing vitest tool (`[]` when none); a reader refuses a missing or non-array
  value.
- `browser.cause` is `null`, `no-browser`, `launch-failed` or `disconnected`; `pinned` and `launched` are build
  numbers, never paths.
- A file signal `disconnected` marks a file-level error caused by a browser disconnect.
- A browser tool record (mission-ui `unit` and `perf`, mission-shell `unit`) carries `cause`: `null`, or `timeout`
  when the run reached its bound (plan D12). A timed-out tool is `{"exit": 2, "cause": "timeout", "unhandled": [],
  "files": {}, "outside": []}`: the report and story-reporter record it may have left are not read, so no file of
  it is 0 or 1. `countBase` and `moduleRed` refuse a tool record whose `cause` is `timeout`. A tool whose bound
  helper was interrupted (SIGINT, SIGTERM or SIGHUP, plan D12) or wrote no status is `{"exit": 2, "cause": null,
  "unhandled": [], "files": {}, "outside": []}`, its report and record not read.
- Verdict keys are `<suite>.<tool>`: `mission-ui.unit`, `mission-ui.perf`, `mission-shell.unit`, `node.gates`. The
  `node` suite keeps its per-file entries (spec 014) beside `tools.gates`; their verdict key stays `node`.
- `countBase` (tdd-check's base-run judge): a suite with only tools is judged per tool that gave 2
  (`<suite>.<tool>`), and a suite with only files under `<suite>`, as in spec 014. A suite with both judges its
  top-level files under `<suite>` when their own exit is 2: `files_exit`, which the `node` suite writes beside
  `tools.gates` (2 when no file ran or the node mapping wrote no result), else the worst file entry. That part is
  refused when no file entry gave 2. Each tool that gave 2 is judged under `<suite>.<tool>`. The run counts only when
  every part that gave 2 is accepted, and every reason is recorded.

No absolute path; a path outside the worktree is `null`. The cache value and the per-run directory appear only as
`$STORY_BROWSER_CACHE` and `<browser-dir>` in any recorded or printed line.

## Selection

As contracts/story-suites.md (`browser`, `browser_not_selected`, `gates`, the transition flag).
