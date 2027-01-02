# Contract: exit mapping for browser tools and the gate self-tests (032; extends spec 014's contract)

Spec 014's contract (0 / 1 / 2, unusable outranks failed, worst suite decides) applies unchanged. Additions:

| Condition | Tool exit | Signal / cause |
|---|---|---|
| neither `STORY_BROWSER_CACHE` nor `PLAYWRIGHT_BROWSERS_PATH` set | 2 (every browser tool of the run) | cause `no-browser`, log names both variables |
| no cached build with both `chromium-R` and `chromium_headless_shell-R` and `INSTALLATION_COMPLETE` | 2 (every browser tool of the run) | cause `no-browser`, log names the variable used |
| the provider chain (`@vitest/browser-playwright` -> `playwright` -> `playwright-core`) does not resolve | 2 | cause `launch-failed`, naming the package |
| launch check fails (spawn error, crash, not executable, 30 s timeout) | 2 | cause `launch-failed`, first error line redacted |
| pinned build differs from the launched one, launch check passes | as the tests give | log `browser: pinned <p>, launched <R> (<version>)` |
| Playwright's closed or disconnected wording in a file's messages or an unhandled error | 2 | file signal `disconnected`, browser cause `disconnected`, log `browser disconnected mid-run`; files the report omits count as not run |
| a browser tool run (`vitest run` of mission-ui `unit`, mission-ui `perf` or mission-shell `unit`) reaches its wall-clock bound (`STORY_BROWSER_TOOL_TIMEOUT` seconds, default 300; 032 FR-019, plan D12) | 2 (that tool; the suite's other tools still run) | tool `cause` `timeout`, log `<suite>: <tool>: unusable: tool timed out (<N> s, <source>)`; its process tree is ended (SIGTERM, then SIGKILL after 5 s); any report or record it left is not read |
| the bound helper (`story-bound.mjs`) receives SIGINT, SIGTERM or SIGHUP before the tool exits (032 plan D12, ARCH-008) | 2 (that tool) | `cause` `null`, log `<suite>: <tool>: unusable: the bound helper was interrupted (<signal>)`; its process tree is ended the same way as at the bound; any report or record it left is not read |
| `STORY_BROWSER_TOOL_TIMEOUT` set but not a whole number of seconds from 1 to 3600 | 2 (the run, before any suite) | log names the variable and the allowed range |
| vitest report missing, zero tests, file-level error, non-zero exit without failed test, unhandled error | 2 | as 014 D5/D14 |
| `Failed to resolve import "<bare>"`, dependency-scan "could not be resolved", "Cannot find package" for a bare specifier, in any message of the file | 2 | `missing-package` |
| failed assertion, no unusable signal | 1 | — |
| all passed | 0 | — |

The same vitest rows apply to the node suite's `gates` tool (no browser rows, and no bound: the `timeout` row covers
browser tools only). Every vitest tool runs with the
story reporter as a second reporter, and a missing story-reporter record is 2 (014 D14). A suite in the run set in
which no tool ran is 2. The JSON report's `success` field is
never read. A tool's `unhandled` is an array. The suite exit is the worst of its tools and of the browser start. No
printed or recorded line holds the cache value or the per-run directory: they appear as `$STORY_BROWSER_CACHE` and
`<browser-dir>`.

## tdd-check base run (final tests on base)

- Spec 014 FR-018 applies to `mission-shell.logic`, `mission-ui.unit`, `mission-ui.perf`, `mission-shell.unit` and
  `node.gates` (032 FR-018). For the browser tools, `browser.started` true and no `browser.cause` are also required;
  `node.gates` has no browser condition, and its test files are the overlaid `gates/*.selftest.ts` that
  `gates/vitest.config.ts` includes. A vite importer is joined to the tool's working directory (the package directory
  for the browser tools, the repository root for `gates`) and made worktree-relative before the overlay comparison. A
  tool record with a missing or non-array `unhandled` is refused, and so is a tool record whose `cause` is `timeout`.
- A suite that has both its own files and tools (the `node` suite with `gates`) is judged in parts: its files under
  `<suite>` when any of them gave 2, each tool that gave 2 under `<suite>.<tool>`. It counts only when every part that
  gave 2 is accepted; every reason is recorded.
- 032 FR-017 (`workspace-deep`, phase 4) applies to node/contract, every vitest tool and svelte-check TS2307.
