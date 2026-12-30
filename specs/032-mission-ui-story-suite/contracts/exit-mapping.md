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
| vitest report missing, zero tests, file-level error, non-zero exit without failed test, unhandled error | 2 | as 014 D5/D14 |
| `Failed to resolve import "<bare>"`, dependency-scan "could not be resolved", "Cannot find package" for a bare specifier, in any message of the file | 2 | `missing-package` |
| failed assertion, no unusable signal | 1 | — |
| all passed | 0 | — |

The same vitest rows apply to the node suite's `gates` tool (no browser rows). The JSON report's `success` field is
never read. A tool's `unhandled` is an array. The suite exit is the worst of its tools and of the browser start. No
printed or recorded line holds the cache value or the per-run directory: they appear as `$STORY_BROWSER_CACHE` and
`<browser-dir>`.

## tdd-check base run (final tests on base)

- Spec 014 FR-018 applies to `mission-shell.logic`, `mission-ui.unit`, `mission-ui.perf` and `mission-shell.unit`,
  with `browser.started` true and no `browser.cause` required (032 FR-018). A vite importer is joined to the tool's
  package directory and made worktree-relative before the overlay comparison. A tool record with a missing or
  non-array `unhandled` is refused.
- 032 FR-017 (`workspace-deep`, phase 4) applies to node/contract, every vitest tool and svelte-check TS2307.
