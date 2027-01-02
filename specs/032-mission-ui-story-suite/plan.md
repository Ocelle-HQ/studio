# Implementation Plan: A mission-ui story suite and mission-shell's browser `unit` project for test-first evidence

**Branch**: `claude/032-mission-ui-story-suite` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/032-mission-ui-story-suite/spec.md` (approved 2026-12-30, gate row in
`approvals.md`; amended at plan squad round 1 by the operator's decisions D-1, D-2 and forks PLAN-ARCHITECTURE-1-006
= (a) and PLAN-DOCS-HYGIENE-1-002 = (a), 2026-12-30, decided by human:MOES-Media, relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck; amended again at plan squad round 2 by fork PLAN-ARCHITECTURE-2-002 = (a), which
extends FR-018 to the gate self-tests, 2026-12-30, decided by human:MOES-Media, relayed by orchestrator
session_01PdRUzLLMTUsYhrGHpfXHck; the spec re-gate is pending), triage 032.

## Summary

The story runner (`tooling/speckit/bin/story-test.sh`) gains a `mission-ui` suite with two browser tools (vitest
`unit` and `perf`, run one after the other), the `mission-shell` suite gains a third tool, the browser `unit`
project, and the `node` suite gains a `gates` tool that runs the gate self-tests when a phase changes `gates/**`
(D11, operator D-2). The browser starts offline from the shared browser cache through a per-run browser directory
that the runner builds outside the worktree, which maps Playwright's pinned build names onto the cached build (D1);
the pinned build and the launch check both come from the playwright-core that vitest's provider resolves, and a
launch check runs first and maps any failure to 2 with a named cause. The vitest classification of spec 014 D5/D14
is factored out and reused per vitest tool (D4), so a missing `@spec-kitty/*` package is 2 without any stand-in.
Selection (`story-suites.mjs`) selects a browser project only for changed test files or helpers of its own package,
never for package source or a shared input alone, and logs "browser projects not selected" otherwise (D3; operator
R1 = b and shared inputs = (i)). One tracked transition-flag line, which 031's phase 1 flips, widens that to package
source once 031 can load the tests (D3, operator D-1); a shared input alone never selects a browser project, before
or after the flip. FR-018's base rule extends to the browser tools and the `gates` tool (D7; fork
PLAN-ARCHITECTURE-2-002 = (a)), `countBase` judges a suite's own files and its tools separately (D11), and #194's
workspace-deep rule is the separable last phase (D8). CI, `ci.yml` and `gates/dormant.json` do not change.

## Technical Context

**Language/Version**: Bash (runner, flow scripts), Node 22 ESM (`story-suites.mjs`, the runner's Node helpers,
tests).

**Primary Dependencies**: vitest 4.1.11 with `@vitest/browser-playwright` 4.1.11, Playwright 1.62.1 reached through
the provider (`@vitest/browser-playwright` -> `playwright` -> `playwright-core`; its `browsers.json` pins `chromium`
and `chromium-headless-shell` revision 1234), the shared browser cache (`chromium-1243`, `chromium_headless_shell-1243`
in the cloud containers). No new dependency.

**Storage**: run result JSON (`STORY_TEST_RESULT`), logs, measurement records under `reviews/`.

**Testing**: `node --test` files in `tooling/speckit/test`. Pure tests (recorded vitest JSON, recorded run results
judged by `moduleRed`/`countBase`, stub tools on `PATH`, selection) in `test:scripts` (CI's hygiene gate, which has a
5-minute timeout and a 480 s proof deadline). Real-browser and whole-`tdd-check` fixture runs in `test:story-flow`
(run by hand, by the flow and the quickstart, not by CI), per spec 014 D13, bounded as D10 says. Both lists' wall
times are recorded per phase in `measurements.md`.

**Target Platform**: Linux cloud containers and contributor machines with a Playwright browser cache.

**Project Type**: development tooling (the review flow).

**Performance Goals**: SC-004 targets: mission-ui suite under 120 s per warm fresh worktree, mission-shell suite under
60 s, a full `tdd-check` of a mission-ui phase under 10 min. Targets, not pass conditions (SC-004).

**Constraints**: offline; no package config change (FR-004); no stand-in for `@spec-kitty/*` (FR-007); no retry, no
relaxed ceiling (FR-009); no absolute path committed, logged or in the result file (FR-004, SC-005).

**Scale/Scope**: mission-ui: 192 test files, 183 `unit` and 9 `perf`; mission-shell `unit`: 5 top-level files plus
`test/shell/**` (17 files); gate self-tests: `gates/*.selftest.ts` (3 files).

### Measured on 2026-12-30 (main checkout of this branch at 49edf5b7, cloud container as `root`, dependencies installed online with `--frozen-lockfile --ignore-scripts`)

These runs used the main checkout, whose `packages/mission-ui/node_modules/.vite` held a filled vite dependency cache
(97 MB). No flow worktree has that cache (story-setup.sh installs a fresh `node_modules` per worktree, and D6 keeps
vite's cache per worktree), so the times below are main-checkout, vite-warm figures, not FR-013's cold or warm
figures. Every time is also a lower bound: most files failed at load and ran no test.

| Probe | Result |
|---|---|
| mission-ui `unit`, one file, caller's `PLAYWRIGHT_BROWSERS_PATH` (cache with build 1243) | vitest exit 1; unhandled error `browserType.launch: Executable doesn't exist at …/chromium_headless_shell-1234/…`; JSON report `success: true`, 0 tests. A no-browser run looks green in the report: the classification must not read `success`. |
| same, through a scratch browser directory with `chromium_headless_shell-1234` and `chromium-1234` symlinked to the cached 1243 directories | browser launches; a no-import probe test passes; `test/sk-phase-bar.test.ts` fails on `Failed to resolve import "@spec-kitty/tokens"` (vite import analysis), "Tests: no tests" |
| mission-ui `unit`, all files, scratch browser directory, main checkout, vite-warm | 25.0 s (lower bound); 183 files: 62 load and pass (919 tests), 121 fail to load on `@spec-kitty/*`. So not every file fails, contrary to 031 R4's reading; the suite is still 2. |
| mission-ui `perf`, all files, same | 10.5 s (lower bound); 9 files: 3 load and pass, 6 fail to load |
| mission-shell `unit`, same | 1.1 s, a failed start (0 files loaded); vitest exit 1, "no tests", unhandled `Missing "./internal/init-operations" specifier in "svelte" package`. Root cause: `packages/mission-shell` pins `svelte` 5.57.1 while the root `@sveltejs/vite-plugin-svelte` 6.2.4 resolves its peer from the root `svelte` 5.60.2. This is issue #203 (R-05). |
| resolution of Playwright, `NODE_PATH` unset | `createRequire` from `packages/mission-ui`, `packages/mission-shell` and the root: `playwright-core`, `playwright-core/package.json` and `playwright` are MODULE_NOT_FOUND. The chain `@vitest/browser-playwright/package.json` -> `playwright/package.json` -> `playwright-core/package.json` resolves playwright-core 1.62.1 in the pnpm store. `resolve('playwright-core/browsers.json')` is ERR_PACKAGE_PATH_NOT_EXPORTED; reading `browsers.json` by path next to that `package.json` gives chromium 1234 and chromium-headless-shell 1234 (R-06). |
| launch through the symlinked directory | Playwright writes `DEPENDENCIES_VALIDATED` into the cached `chromium_headless_shell-1243/` (an idempotent marker whose write errors it ignores) (R-07). |

Not yet probed, measured in phase 1: vitest's JSON when the browser is killed mid-run (D1 "Disconnect"). Measured in
phase 3 (FR-013): the cold and warm fresh-worktree cost and the per-`tdd-check` cost (D9 "Measurements").

## Constitution Check

| Principle | How this plan meets it | Status |
|---|---|---|
| VIII Test-first, evidence | Every phase starts with red tooling tests. A browser that did not start, a project that ran zero tests, an unhandled error, a browser that disconnected, a suite in which no tool ran: all 2, never 0 (SC-007, D5). Gate self-tests run when `gates/**` changes, so such a phase has red and green evidence (D11), and FR-018 covers a self-test that imports a module the scaffold adds (D7). | Pass |
| VIII Not run is reported | "browser projects not selected" lines name the package and the reason, "gate self-tests not selected" says why (D3, D11), and a hand run that leaves out mission-shell `unit` or the `gates` tool logs it (D2). A browser suite a caller adds by `STORY_TEST_SUITES` is logged as added by the caller (D5). A malformed flow variable is 2 with a cause, never a silently skipped tool (D5). | Pass |
| VIII Fail closed on a run that does not end | Each browser tool run is bounded (default 300 s, `STORY_BROWSER_TOOL_TIMEOUT`); at the bound, or when the bound helper is interrupted, its whole process tree is ended and the tool is 2 ("unusable: tool timed out" at the bound), never a wait without an exit and no process left behind (D12, ARCH-001, ARCH-008). | Pass |
| IX Independent review, no relaxed checks | `perf` ceilings unchanged, no retry (D6); a timed-out tool is never retried or given a longer bound (D12). | Pass |
| Quality gates / dormant gates | `unit-tests` stays dormant; `ci.yml`, `gates/dormant.json` untouched (FR-016). | Pass |
| VII Public-repository hygiene | No operator id outside the hygiene rule's flow-record exception (none in `contracts/`). The cache path and the per-run directory are replaced by placeholders in every printed or recorded line, also for a cache outside the temp root and home (D1 "Redaction"). | Pass |
| Security | Browser binary only from the cache the environment names; no download; the pinned build and the launch check come from the provider's own playwright-core, never from `NODE_PATH` or the root; per-run directory outside the worktree; caller browser variables cleared by an exact prefix list (D1, D5). The one write into the shared cache (Playwright's `DEPENDENCIES_VALIDATED` marker) is recorded as accepted, and a read-only cache still starts (D1). | Pass |
| Sync | Every `tooling/speckit` change synced; sync check green (D10). | Pass |

Post-design re-check (after squad round 1 fixes): unchanged in outcome; the VII and Security rows and the VIII rows
gained the items above. After squad round 2 fixes: unchanged in outcome; the two VIII rows gained the no-tool-ran
rule, the hand-run and caller-added log lines and the `gates` FR-018 coverage. After the phase-1 architecture fix
(ARCH-001): unchanged in outcome; a VIII row for the bounded browser tool runs (D12) and the IX row's no-retry note.
After execution receipt 3 (ARCH-007, ARCH-008): unchanged in outcome; the bounded-run VIII row also covers an
interrupted bound helper. After the analysis fixes (C1, E10): unchanged in outcome; "Interface for 031" no longer
offers 031 any route (no `tdd-exempt.md` for a 031 behaviour change), it states the limit only, and the runner-level
interrupted, missing-status and survivors cases get red tests (D12 "Tests").

## Design

### D1. Offline browser start: a per-run browser directory and a launch check (FR-004, FR-005, R-01, R-02, R-06, R-07)

- **Cache location.** `STORY_BROWSER_CACHE` names the shared browser cache. Unset, it defaults to the caller's
  `PLAYWRIGHT_BROWSERS_PATH` (the cloud containers set it); there is no further fallback. With neither set: 2, cause
  `no-browser`, and the log line names both variables. The runner sets `STORY_BROWSER_CACHE` from
  `PLAYWRIGHT_BROWSERS_PATH` before it clears the `PLAYWRIGHT_` prefix (D5), and keeps it in every suite's
  environment, so a real-browser fixture test run by the node suite can pass it on (D10). The runner logs the
  variable it used, never the value.
- **Pinned builds.** `story-browser.mjs` resolves the provider chain from the package's `vitest.config.ts`:
  `createRequire` there resolves `@vitest/browser-playwright/package.json`, from that file `playwright/package.json`,
  and from that file `playwright-core/package.json`. It reads `browsers.json` by path next to that `package.json` (the
  subpath is not exported) and takes the revisions of `chromium` and `chromium-headless-shell`; never a hard-coded
  number. It runs with `NODE_PATH` unset (the runner already unsets it) and never resolves `playwright` or
  `playwright-core` from the root or the package directly. A broken chain: 2, cause `launch-failed`, naming the
  package that did not resolve.
- **Cached build.** The highest revision `R` for which both `chromium-R` and `chromium_headless_shell-R` exist in the
  cache with an `INSTALLATION_COMPLETE` marker. None: 2, cause `no-browser` with the variable's name.
- **Per-run directory.** `mktemp -d` under `${TMPDIR:-/tmp}` (outside the worktree, so nothing reaches a committed
  path), holding two symlinks named for the pinned revisions (`chromium-<pinned>`, `chromium_headless_shell-<pinned>`)
  to the cached directories. The runner exports `PLAYWRIGHT_BROWSERS_PATH=<that directory>` and
  `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` for the browser tools only, and removes the directory on exit (trap). When the
  pinned build is itself cached, the symlinks point at it.
- **Launch check.** Before vitest, `story-browser.mjs` imports the playwright-core found by the chain above (the same
  one vitest's provider uses) and launches the headless shell, opens `about:blank`, reads `browser.version()`, closes,
  with a 30 s timeout. Failure (spawn error, crash, timeout, not executable): 2 with cause `launch-failed` and the
  first error line, redacted (below). Success logs `browser: pinned <p>, launched <R> (<version>)`.
- **Shared-cache write (accepted).** Launching through the symlink lets Playwright write its `DEPENDENCIES_VALIDATED`
  marker into the cached build directory (R-07). The write is idempotent and Playwright ignores its errors, so it is
  accepted as shared state; nothing else is written into the cache. A launch-check test with a read-only cache must
  still start.
- **Disconnect mid-run.** The vitest mapper (D4) detects Playwright's closed or disconnected wording (`Target page,
  context or browser has been closed`, `Browser has been disconnected` and the wording the phase-1 probe records) in
  any message of a file or an unhandled error: the file is a file-level error with signal `disconnected`, files the
  report omits after the disconnect count as not run, the browser record gets cause `disconnected`, and the tool is
  2 with the log line `browser disconnected mid-run`. Phase 1 records vitest's JSON of a fixture run whose browser is
  killed mid-run as a probe and asserts this mapping.
- **Redaction.** `story-browser.mjs` and the vitest mapper replace the cache value and its realpath with
  `$STORY_BROWSER_CACHE`, and the per-run directory and its realpath with `<browser-dir>`, in every line they print
  or record, before the flow's own redactor (`redact-sandbox-paths.sh`, which covers only the repository, the temp
  root and home directories) sees it. The FR-006 evidence and FR-013 measurements go through the same substitution.
  A test uses a cache outside the temp root and home.
- **Why this way.** It needs no change to the packages' `vitest.config.ts` (FR-004, spec 014 FR-015) and no runner
  config overlay, because Playwright resolves executables only through `PLAYWRIGHT_BROWSERS_PATH` and the revision
  directory name. Rejected: passing `executablePath` (needs the provider options in the package config, or a
  generated overlay config that re-implements the package's projects); editing the configs (FR-004); installing the
  pinned build (no network, FR-004).

### D2. Suites (FR-002, FR-003)

- New suite id **`mission-ui`** in `KNOWN` (story-test.sh) and `SUITES` (story-suites.mjs), root
  `packages/mission-ui/vitest.config.ts`. Tools `unit` then `perf`: in `packages/mission-ui`, `vitest run --project
  unit` and, after it ends, `vitest run --project perf`, each with D4's common invocation. Never concurrent. Suite
  exit: the worse of the two (and of the browser start).
- **`mission-shell`** keeps svelte-check and `logic` and gains `unit` (`vitest run --project unit` in
  `packages/mission-shell`, with D4's common invocation) when selected (D3). Suite exit: the worst of the three.
  `STORY_TEST_SVELTE_ONLY` and its log line are removed.
- **`node`** gains the `gates` tool (D11).
- A separate suite id, rather than more tools in `mission-shell`, because its tools, its root and its browser
  selection differ (D3) and its result is judged per project. A mission-ui phase still runs mission-shell's
  svelte-check and `logic`, because the mission-shell suite keeps owning `packages/mission-ui/**` (fork
  PLAN-ARCHITECTURE-1-006 = (a)).
- **Hand runs** (no `STORY_TEST_REQUIRED`; fork PLAN-FRESH-2-002 = (a)) run both mission-ui tools when its root is
  present. They run mission-shell `unit` only when `STORY_TEST_ONLY` or `STORY_TEST_SUITES` names `mission-shell`;
  otherwise the mission-shell suite runs svelte-check and `logic` and the runner logs `hand run: mission-shell unit not
  run (name mission-shell in STORY_TEST_ONLY or STORY_TEST_SUITES to run it)`. They run the `gates` tool when
  `gates/vitest.config.ts` is present and the node suite runs, except with `STORY_TEST_NODE_FILES`, which runs only the
  files it names and never the `gates` tool, with the log line `gate self-tests not run (STORY_TEST_NODE_FILES)`
  (PLAN-ARCHITECTURE-2-004). So spec 014's mission-shell fixture hand runs (story-test-fixtures.test.mjs, msLayout and
  msCase, logic-only tests) keep their 0 and 1 outcomes, and story-test-worktree.test.mjs's `STORY_TEST_ONLY=node`
  run with two `STORY_TEST_NODE_FILES` keeps running only those files; phase 2 adds an assertion on each log line to
  those tests.
- **Flow runs:** the tools of a suite in `STORY_TEST_REQUIRED` come from the flow variables (D3, D5); a browser suite
  a caller adds by `STORY_TEST_SUITES` runs as D5 says.

### D3. Selection (FR-008, FR-012; operator R1 = b, shared inputs = (i), D-1, fork PLAN-ARCHITECTURE-1-006 = (a))

`story-suites.mjs` output drops `svelte_only` and gains `browser: {"mission-ui": ["unit","perf"] | [],
"mission-shell": ["unit"] | []}`, `browser_not_selected: [{package, reason}]` (reason `source-only` or `shared input
only`) and `gates: true | false` (D11). The sets it uses:

- **Owned sets** (unchanged, spec 014 FR-008; `owners()` and the drift test stay as they are, fork (a)): the
  `mission-shell` suite owns `MISSION_SHELL_DIRS` (`packages/mission-shell`, `packages/mission-ui`, `vendor/ocelle`),
  test paths included. For the browser rules, mission-ui's paths are `packages/mission-ui/**` and `vendor/ocelle/**`;
  mission-shell's are all of `MISSION_SHELL_DIRS`.
- **Browser test sets:** mission-ui: `packages/mission-ui/test/**`; mission-shell `unit`: `packages/mission-shell/test/**`
  minus `packages/mission-shell/test/logic/**`.
- **Transition flag:** one line in `tooling/speckit/bin/story-suites.mjs`, `export const BROWSER_SELECTS_SOURCE =
  false;`, the only place it lives (the file has no synced copy). 031's phase 1 changes it to `true` (operator D-1).

Rules, in this order:

1. Every changed path selects its owners as today. So a path in a browser test set or anywhere under
   `MISSION_SHELL_DIRS` puts `mission-shell` in `suites` (svelte-check, `logic`, and `unit` when rule 2 or 3 selects
   it). `mission-ui` is in `suites` exactly when `browser["mission-ui"]` is non-empty (rule 2 or 3), as
   contracts/story-suites.md rules 2 and 3 say; `owners()` never yields `mission-ui`, so the selection adds it after
   rules 2 and 3 (PLAN-FRESH-2-003).
2. **Flag off.** `browser["mission-ui"]` is `["unit","perf"]` iff a changed path is in mission-ui's browser test set;
   `browser["mission-shell"]` is `["unit"]` iff a changed path is in mission-shell's browser test set.
3. **Flag on.** `browser["mission-ui"]` is `["unit","perf"]` iff a changed path is under `packages/mission-ui/**` or
   `vendor/ocelle/**`; `browser["mission-shell"]` is `["unit"]` iff a changed path is under `MISSION_SHELL_DIRS`
   (mission-shell mounts mission-ui elements and keeps owning those paths, fork (a)).
4. A shared input selects every non-browser suite (spec 014 FR-008) and never a browser project, with the flag on or
   off. It does not put `mission-ui` in `suites`.
5. For each browser package not selected: `source-only` when one of that package's paths (above) changed that is not
   a test file (not matched by `test_pathspec`); else `shared input only` when a shared input changed; else no entry
   (no non-test path of the package changed). With the flag on, `source-only` cannot arise.
6. Deleted paths select by path only and are never uncovered (spec 014).

So, with the flag off: a mission-ui test change selects `mission-ui` and `mission-shell` (svelte-check, `logic`),
and adds no entry for mission-shell `unit` (only test files changed, and no shared input);
a mission-ui or `vendor/ocelle` source change selects `mission-shell` (svelte-check, `logic`) and adds `source-only`
for both packages; a mission-shell source change adds `source-only` for mission-shell; a mission-shell test helper
outside `test/logic/` selects `mission-shell` with `unit`. With the flag on, a mission-ui change also runs
mission-shell's browser `unit` project.

Plumbing (all in `tooling/speckit/extensions/story/scripts/common.sh` and its synced copy): `story_select` passes the
new keys through; `story_use_selection` parses `browser`, `browser_not_selected` and `gates`, refuses a selection
without them, and no longer parses `svelte_only`; `story_run_tests_at` exports `STORY_TEST_BROWSER` (comma-separated
`mission-ui:unit,mission-ui:perf,mission-shell:unit` entries), `STORY_TEST_BROWSER_SKIPPED` (newline
`package<TAB>reason`) and `STORY_TEST_GATES` (`1` or empty) in place of `STORY_TEST_SVELTE_ONLY`, after its existing
unset of `STORY_TEST_*`. `tdd-check.sh` and `red.sh` keep calling these functions. The runner logs
`browser projects not selected: <package> (<reason>)` for each skipped entry, in every run of the check.
`test_pathspec` (in `tooling/speckit/extensions/story/story-config.yml` and its synced copy) already matches
`**/*.test.ts` and `gates/**/*.selftest.ts`; it gains `packages/mission-ui/test/**` for the helpers. mission-ui
`*.test.ts` and the gate self-tests that `gates/vitest.config.ts` includes leave the uncovered list. The drift test
covers the mapping.

### D4. Vitest classification per vitest tool (FR-001, FR-006, FR-011)

The `logic` classification of spec 014 D5/D14 (JSON report plus story reporter; 2 on missing report, zero tests,
file-level error, resolution error, non-zero exit without failed test, unhandled error) becomes one function in the
runner's Node mapper (story-test.sh), called per tool: mission-shell `logic`, mission-shell `unit`, mission-ui
`unit`, mission-ui `perf`, node `gates`.

**Common invocation** (every vitest tool; D2, D11 and contracts/story-suites.md refer here): `vitest run` with the
tool's own selector (`--project <name>`, or `--config gates/vitest.config.ts`), `--reporter=json
--outputFile=<tmp report>`, the story reporter (`story-vitest-reporter.mjs`, spec 014 D14) as a second `--reporter`,
and `STORY_VITEST_UNHANDLED=<tmp record>` in the tool's environment, as the existing `logic` call does; the browser
tools add D6's `--browser.api.port` and run under D12's wall-clock bound (`story-bound.mjs`). Each tool gets its own temporary report and record. The working directory is the
package directory for the mission-ui and mission-shell tools and the repository root for `gates`; file paths from the
report are made worktree-relative in each case. A tool whose story-reporter record is missing is 2 (spec 014 D14),
with a recorded-JSON test per phase that introduces a tool (phase 1 for mission-ui, phase 2 for mission-shell `unit`
and `gates`; PLAN-ARCHITECTURE-2-003).

Additions:

- the vite import-analysis wording `Failed to resolve import "<spec>" from "<file>"` and the dependency-scan wording
  `The following dependencies are imported but could not be resolved` join the resolution-error set; a bare specifier
  gives the signal `missing-package` (never 1, also when the message sits in an assertion);
- the disconnect wording of D1 gives the signal `disconnected`;
- the report's `success` field is never read (the no-browser probe above);
- each tool records `{exit, unhandled, files, outside}` exactly as the existing vitest tool does, `unhandled` being
  an array (`[]` when none), and the browser suites record `browser {started, pinned, launched, cause}` (no paths;
  `cause` one of `no-browser`, `launch-failed`, `disconnected`, or `null`).

### D5. Environment and runner checks (FR-010, SC-007)

- **Cleared before any suite** (story-test.sh, by prefix, one exact list here and in data-model.md): every variable
  starting `PLAYWRIGHT_`, `PW_`, `PWTEST_`, `VITEST_` or `VITE_`, and `PWDEBUG`, `BROWSER`, `DEBUG`, `DEBUG_FILE`.
  `STORY_BROWSER_CACHE` is set from `PLAYWRIGHT_BROWSERS_PATH` first (D1) and kept. The runner then sets
  `PLAYWRIGHT_BROWSERS_PATH` and `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` for the browser tools only. Loader settings
  (`LD_PRELOAD`, `LD_LIBRARY_PATH`) are not browser or vitest variables and stay as for every suite (refute row
  PLAN-SECURITY-1-001). A test sets one variable of each kind and asserts none reaches a tool.
- Clearing in the runner, before any suite, meets FR-010: `story-setup.sh` installs with `--offline --ignore-scripts`,
  so no Playwright download or postinstall reads these variables before the runner starts.
- `red.sh` and `tdd-check.sh` pass the caller's `STORY_BROWSER_CACHE` and `PLAYWRIGHT_BROWSERS_PATH` through
  (`story_run_tests_at` does not unset them). A test asserts it through a worktree run.
- **Suites a caller adds** (fork PLAN-ARCHITECTURE-2-004 = (a)). In a flow run, a browser suite that is in
  `STORY_TEST_SUITES` and not in `STORY_TEST_REQUIRED` runs all its tools as in a hand run that names it:
  `mission-ui` runs `unit` then `perf`; `mission-shell` runs svelte-check, `logic` and `unit`. The runner logs
  `<suite>: added by the caller (STORY_TEST_SUITES); running all its tools`. A suite in both variables runs the tools
  the flow variables give, and the runner logs that the caller's entry added nothing. A `node` suite added that way
  runs its files and, as `STORY_TEST_GATES` is empty, not the `gates` tool, with the not-selected log line (D11).
- **No tool ran.** A suite in the run set in which no tool ran (every tool skipped, deselected or left out) is 2 with
  the log line `<suite>: no tool ran`, never 0 (SC-007, constitution VIII). Each phase that introduces a tool adds the
  SC-003 cases for it: phase 1 for `mission-ui` (a caller-added `mission-ui` in a flow run runs both tools; a
  `mission-ui` with no tool run is 2), phase 2 for mission-shell `unit` and `gates` (a caller-added `mission-shell`
  runs `unit`; `STORY_TEST_NODE_FILES` runs no `gates` tool and logs it).
- **Runner checks**, each 2 with a cause: an unknown `<suite>:<tool>` in `STORY_TEST_BROWSER`; a required
  `mission-ui` suite without both of its tools; a browser entry whose suite is in neither `STORY_TEST_REQUIRED` nor
  `STORY_TEST_SUITES`; in a flow run (`STORY_TEST_REQUIRED` set), a required `mission-ui` named in neither
  `STORY_TEST_BROWSER` nor `STORY_TEST_BROWSER_SKIPPED`; a malformed `STORY_TEST_BROWSER_SKIPPED` line;
  `STORY_TEST_GATES` set without `node` required. `STORY_TEST_BROWSER`, `STORY_TEST_BROWSER_SKIPPED` and
  `STORY_TEST_GATES` replace `STORY_TEST_SVELTE_ONLY` in the list of flow variables that `STORY_TEST_NODE_FILES`
  refuses. Each check has an SC-003 test.

### D6. Concurrency, ports and `perf` (FR-009)

- Each browser tool gets `--browser.api.port=<free port>` picked by the runner (bind port 0, read, release),
  so two worktrees never race for vitest's default port; vite's cache stays in the worktree's `node_modules/.vite`
  (so every flow worktree starts vite-cold; on the real tree that cold `unit` run does not end, which D12 bounds;
  warming the cache is a later follow-up, not this mission); attachments stay in the worktree's `test-results/`.
- `perf` runs after `unit`, `fileParallelism: false` from the package config; no retry, no ceiling change. A `perf`
  failure caused by machine load goes through the phase accept gate (spec FR-009, SPEC-1-06).
- A real-browser test runs two runner invocations at once on fixture packages and asserts both results.

### D7. FR-018 base rule for the browser tools and the gate self-tests (spec FR-018; fork PLAN-ARCHITECTURE-2-002 = (a))

`moduleRed` accepts, besides `mission-shell.logic`, the tools `mission-ui.unit`, `mission-ui.perf`,
`mission-shell.unit` and `node.gates` (verdict keys `<suite>.<tool>`, as story-suites.mjs keys them), with spec 014
FR-018's conditions unchanged. For the browser tools, condition 4 also requires `browser.started`, no
`browser.cause` and no tool `cause` (a `timeout` tool, D12, is never accepted); `node.gates` has no browser record and no browser condition.

- **Test files per tool.** mission-ui: overlaid `packages/mission-ui/test/**` test files; mission-shell `unit`:
  overlaid `packages/mission-shell/test/**/*.test.ts` outside `test/logic/`; `node.gates`: overlaid
  `gates/*.selftest.ts` files that `gates/vitest.config.ts` includes.
- **Importer.** The importer of a vite import-analysis error is the `from "<file>"` path, which vite writes relative
  to the process directory. The runner runs the browser tools in the package directory, so `moduleRed` joins it to the
  tool's package directory (`packages/mission-ui` or `packages/mission-shell`); it runs `gates` from the repository
  root, which `gates/vitest.config.ts` also sets as vite's `root`, so the importer is joined to the repository root.
  In each case it is normalised to a worktree-relative path before the overlay comparison.
- **Fail closed.** A tool record whose `unhandled` is missing or not an array, or whose `files` is not an object, is
  refused (stays 2).
- svelte-check TS2307 in a mission-shell `unit` test file counts as for `logic` files; a failed `unit` assertion on
  the scaffold counts as the file being red.

### D8. #194: workspace-package deep import on base (spec FR-017; last phase)

`moduleRed` gains a `workspace-deep` kind: the specifier's package name is a workspace member by HEAD's
`pnpm-workspace.yaml` and member manifests; the package directory and manifest exist at base; the subpath resolves
(Node: through the member's `exports` when present, else the path; vitest and svelte-check: the TypeScript-style
candidates of spec 014 D14) to no file at base and a file at HEAD; the importer is the overlaid test file in its own
process (vitest importers normalised as D7 says); FR-018 conditions 3 and 4 hold. Sources: node/contract
`ERR_MODULE_NOT_FOUND` (the hook's module log gains bare-specifier records for workspace members only), every vitest
tool (`mission-shell.logic`, `mission-shell.unit`, `mission-ui.unit`, `mission-ui.perf`), svelte-check TS2307 in
mission-shell test files. Every other case stays 2. Refused cases are tested on recorded results (D10), one per
refused case (spec SC-006).

### D9. Docs, spec 014 and measurements (FR-013, FR-014)

- **The `story-test.sh` header** changes in the phase whose behaviour it describes: phase 1 the `mission-ui` suite,
  browser start, environment and runner checks; phase 2 mission-shell's `unit`, the `gates` tool, the removal of
  "covered by svelte-check only" and the transition flag; phase 4 the workspace-deep records. The story-config prose
  changes with `test_pathspec` (phases 1 and 2).
- **spec 014** (phase 3): notes on FR-002, FR-005, FR-008's covered list and its "Not covered" list (mission-ui
  `*.test.ts` and the included gate self-tests leave it), open question 1 and the appendix pointing here;
  `contracts/exit-mapping.md` and `contracts/story-suites.md` gain a "superseded in part by 032" header pointing to
  this feature's `contracts/` (the `contracts/exit-mapping.md` header names the rows 032 adds: browser start,
  disconnect, the browser tool `timeout` and bound rows of FR-019, D12, and the interrupted bound helper row), and `data-model.md` the same for "Suite"
  and "Runner environment". No operator id goes into a `contracts/` file (hygiene rule `private-repo-ref`); those
  headers point to this spec's requirements.
- **This feature's** `contracts/story-suites.md` (suite ids, tools, selection incl. `browser`,
  `browser_not_selected`, `gates`, the transition flag, runner checks), `contracts/exit-mapping.md` (browser start,
  per-tool mapping, disconnect, tool timeout), `data-model.md` (`STORY_BROWSER_CACHE`, `STORY_BROWSER_TOOL_TIMEOUT`, `STORY_TEST_BROWSER`,
  `STORY_TEST_BROWSER_SKIPPED`, `STORY_TEST_GATES`, result-file additions).
- **`docs/development-workflow.md`** (phase 3): the section "The red/green check: suites, selection and dependencies"
  (five suites; mission-shell's third tool `unit`; the node suite's `gates` tool; a shared input runs every non-browser
  suite, while browser projects run only for their own package's tests and log "browser projects not selected"
  otherwise; the transition flag, off until 031's phase 1 flips it, and what it changes; a hand run runs mission-shell
  `unit` only when `STORY_TEST_ONLY` or `STORY_TEST_SUITES` names `mission-shell`; node-suite flow runs need a browser
  cache, because the node suite runs the real-browser fixture tests); the known-limitation bullet (browser projects
  selected only by their own tests until the flip; mission-shell `unit` is 2 wherever selected until #203 lands;
  mission-ui is 2 until 031 removes the `@spec-kitty/*` imports; every node-suite flow run in any lane needs
  `STORY_BROWSER_CACHE` or `PLAYWRIGHT_BROWSERS_PATH`, without which the real-browser fixture tests fail and the node
  suite is not green, and those tests add the per-worktree time the phases record; the effect on other lanes below; CI
  `unit-tests` still dormant, #69 open for it; each browser tool run is bounded by `STORY_BROWSER_TOOL_TIMEOUT`,
  default 300 s (D12), and on the real tree at this mission's base a flow run that selects mission-ui gives
  `mission-ui.unit` 2 `timeout` in its vite-cold worktree, whether removing the `@spec-kitty/*` imports clears it being
  unproven; warming vite's cache is filed as follow-up issue #216). `docs/ci.md`: the new `test:story-flow` and `test:scripts` files.
- **Measurements** (phase 3, FR-013, `reviews/phase-3/measurements.md`): cold = first run in a fresh container, warm =
  a later fresh worktree in the same container, both with an empty `node_modules/.vite`; vite's pre-bundle time on
  its own line; browser start, `unit` and `perf` separately; the mission-shell suite whole and its browser start and
  `unit`. The `tdd-check` subject is a throwaway phase range against the real `packages/mission-ui` (one red commit
  adding a failing `unit` test, a scaffold and a green commit, on a scratch branch that is never pushed), not the
  minimal fixture of D10, which serves correctness tests only. The record names each figure's tree and loaded-file
  count per project, gives every figure as a lower bound while files fail to load (2 for the `@spec-kitty` reason,
  and mission-shell `unit` for #203), records the worktree count and the time per worktree so the cost of N red
  commits (N + 3 worktrees) can be computed, and judges SC-004 against the warm fresh-worktree figures. It does not
  conclude that a budget is met from runs in which most files did not load. A real-tree browser tool run ended by the
  D12 bound (the cold real-tree `unit`) is recorded as "ended at the bound (`timeout`)" with the bound, its source
  and the cause, never as that tool's time or as a lower bound against SC-004; any worktree or total figure that
  includes it is marked so, and every such run is listed for the phase gate, as the phase-1 evidence (T017c) does.

### D10. Sync and test placement (FR-015, CI budget)

Every change under `tooling/speckit` reaches `.specify/` and `.claude/skills` copies; `sync-check.mjs` green.

- `test:scripts` (CI's hygiene gate): selection, recorded vitest JSON, stub tools on `PATH`, env clearing, runner
  checks, redaction, and FR-017/FR-018 accept and refuse logic tested by calling `moduleRed` and `countBase` on
  recorded run results, never by whole `tdd-check` fixture runs. Each phase records the `test:scripts` wall time in
  its `measurements.md`.
- `test:story-flow` (by hand and the flow): real-browser runs on a minimal Lit-free browser-mode fixture package
  under `tooling/speckit/test/fixtures/` that uses the workspace's vitest and provider. Real-browser `tdd-check`
  fixture runs are limited to SC-001's three red-then-green cases (mission-ui `unit`, mission-ui `perf`,
  mission-shell `unit`) plus one FR-018 accepted case per browser tool; the launch-check, disconnect and concurrency
  runs are single runner invocations, not `tdd-check` runs. The `node.gates` FR-018 accepted case is one whole
  `tdd-check` fixture run on `fixtures/gates-selftest/` (no browser) in `story-test-fixtures.test.mjs`. Each phase
  records the list's wall time in its `measurements.md`.
- **`browser-shell-pkg/` while #203 is open** (fork PLAN-FRESH-2-002 = (a)). The mission-shell-like fixture has its
  own `vitest.config.ts`, not a copy of mission-shell's: its `unit` project uses the Playwright provider and omits the
  svelte plugin, and its tests mount no `.svelte` component (plain DOM and TypeScript), so the svelte 5.57.1 vs 5.60.2
  mismatch of #203 does not reach it. Phase 2's first red test runs that project once through the runner on this tree
  and asserts that the browser starts and the file's tests run (not a failed start), before the SC-001 and FR-018
  cases build on it.
- Real-browser fixture tests pass `STORY_BROWSER_CACHE` to their children through `storyEnv`'s extras
  (`tooling/speckit/test/lib/story-env.mjs` drops every other `STORY_*`). A red test runs a real-browser fixture
  through an outer runner invocation whose caller sets only `PLAYWRIGHT_BROWSERS_PATH`, and asserts the inner run
  starts the browser.
- The list guard test (`story-test-lists.test.mjs`) covers both lists.

### D11. Gate self-tests in the node suite (FR-008; operator D-2)

- `owners()` gives `node` for every path under `gates/` (today only `gates/plants/**`), and the selection's `gates`
  key is `true` iff a changed path is under `gates/`. A shared input alone does not set it.
- The `node` suite then runs the `gates` tool: `vitest run --config gates/vitest.config.ts` with D4's common
  invocation (JSON report, story reporter, `STORY_VITEST_UNHANDLED`), from the repository root, which runs every file
  that config includes (today `gates/*.selftest.ts`: `no-io`, `markdown-lint`, `data-driven`; a superset of `pnpm
  test:no-io`). It is classified by D4's function (Node environment, no browser), recorded as tool `gates` of the
  `node` suite beside the suite's own per-file entries, and the suite exit is the worst of its files and that tool.
- **`countBase` for a suite with files and tools** (PLAN-ARCHITECTURE-2-001). Today `countBase` judges a suite that
  has a non-empty `tools` object only tool by tool, and judges the suite's own `files` under `<suite>` only when it has
  no tools, so `node`'s per-file FR-018 verdict would never be read once `gates` is recorded. Phase 2 changes it: for a
  suite with both top-level `files` and `tools`, `countBase` judges the top-level files under the verdict key
  `<suite>` (the existing `node` verdict from `moduleRed`) when any of them gave 2, and each tool that gave 2 under
  `<suite>.<tool>`; the suite counts as accepted only when every part that gave 2 is accepted, and the run records
  every reason. A suite with tools only, or files only, is judged as today. The shape of the result file stays as
  data-model.md shows. Red cases on recorded results in `tdd-check.test.mjs` (phase 2): node files 2 with an accepted
  `node` verdict and `gates` 0 counts 1; node files 0 with `gates` 2 and no `node.gates` verdict stays 2; node files 2
  and `gates` 2 with only `node.gates` accepted stays 2 (the files' 2 is judged); both accepted counts 1.
- When `node` runs without `gates`, the runner logs `gate self-tests not selected (no change under gates/)`.
- A changed `gates/**/*.selftest.ts` that the config includes is covered (not uncovered); any other stays uncovered.
- Phase 2 probes the three self-tests on `main` and records the result; a self-test that fails on `main` is reported
  to the operator at the phase gate, not changed (FR-016 leaves `gates/` alone).

### D12. A wall-clock bound on each browser tool run (spec FR-019; ARCH-001 = remediate)

Phase-1 finding ARCH-001 (receipt `reviews/phase-1/architecture-1.json`, decision `architecture-1-decision.md`):
with an empty `packages/mission-ui/node_modules/.vite`, which every flow worktree has (D6), mission-ui's `unit` run on
the real tree never ends (`reviews/phase-1/real-tree-run.md`, measurements.md: killed by `timeout 240` and `timeout
300`, runner stopped by hand after 10 min), and the runner bounded only the launch check (D1). The operator chose the
bound (option a) and left the vite warm-up (option b) out.

- **Bound.** Each browser tool run (`vitest run --project unit` and `--project perf` for mission-ui; mission-shell's
  `--project unit` from phase 2) gets its own wall-clock bound, measured from the spawn of vitest to its exit. Default
  **300 s**: 2.5 times the SC-004 target for mission-ui `unit` and `perf` together (120 s), more than 15 times the
  measured warm `unit` (17.8 s) and 30 times the cold `perf` (9.5 s); the fixture packages of D10 run in seconds. The
  measured hang is still running at 240 s and 300 s, so a longer default only delays the same 2. The browser start
  keeps its own 30 s launch-check bound (D1); the `gates` tool and mission-shell's Node `logic` are not browser tools
  and are not bounded by this entry.
- **Configuration.** `STORY_BROWSER_TOOL_TIMEOUT`, whole seconds from 1 to 3600, read once by `story-test.sh`.
  Unset or empty: 300. Any other value (`0`, negative, a fraction, text, above 3600): 2 before any suite, with the log
  line `unusable: STORY_BROWSER_TOOL_TIMEOUT must be a whole number of seconds from 1 to 3600`. The runner logs
  `browser tool bound: <N> s (<source>)`, source `default` or `STORY_BROWSER_TOOL_TIMEOUT`, once per run that has a
  browser tool. It is not a browser or vitest variable, so D5 does not clear it, and `story_run_tests_at` (common.sh)
  clears only `STORY_TEST_*`, so a caller's value reaches flow worktree runs with no change to `common.sh`. The
  ceiling of 3600 keeps every run bounded; the runner never retries a timed-out tool or lengthens its bound (spec 014
  FR-010, constitution IX).
- **How the process tree is ended.** A new helper, `tooling/speckit/bin/story-bound.mjs` (Node, no dependencies),
  runs the tool: `node story-bound.mjs --seconds <N> --grace-ms 5000 --status <file> -- <vitest> run ...`. It spawns
  the command with `detached: true`, so vitest leads a new process group, and passes stdout and stderr through to the
  runner's per-tool output file. When the command exits first, the helper writes `{"timed_out": false, "code": <c>,
  "signal": <s>}` to the status file and exits with the command's code. When the bound is reached, the helper:
  1. takes a snapshot of the tree: the group leader and every descendant found by walking parent ids in `ps -A -o
     pid=,ppid=` (Linux and macOS), so a browser that Playwright starts in its own process group (it spawns browsers
     detached) is included;
  2. sends SIGTERM to the process group and to each pid of the snapshot;
  3. waits up to the grace period (5 s) for them to exit, then sends SIGKILL to the group and to every pid of the
     snapshot still alive;
  4. writes `{"timed_out": true, "seconds": <N>, "survivors": <count alive after SIGKILL and a further 1 s>}` and
     exits 2.
  When the helper itself receives SIGINT, SIGTERM or SIGHUP before the command exits (an interrupted runner or flow
  run, or a test harness's `spawnSync` timeout), it ends the tree the same way (ARCH-008, execution receipt 3): vitest
  leads its own process group, so it no longer shares the runner's signals, and without this it and its browser would
  keep running. The helper runs steps 1-3, writes `{"timed_out": false, "interrupted": "<SIGINT|SIGTERM|SIGHUP>",
  "survivors": <count>}` and exits 128 plus the signal number (130, 143, 129); a further signal during the sequence
  does not restart it. SIGKILL of the helper cannot be caught and is not covered.
  The runner's existing EXIT trap still removes the per-run browser directory (D1). A non-zero `survivors` adds the
  log line `<suite>: <tool>: <k> processes still running after the kill` and does not change the exit (already 2).
  A missing or unreadable status file is 2 with `<suite>: <tool>: unusable: the bound helper wrote no status`; a
  status with `interrupted` is 2 the same way (report and record not read, `cause: null`), logged `<suite>: <tool>:
  unusable: the bound helper was interrupted (<signal>)`. The runner starts the helper from its own directory
  (`$here/story-bound.mjs`, as it finds its other helpers), so a test can run a copy of that directory in which
  `story-bound.mjs` is a stub that writes a given status (or none) and exits.
- **Exit mapping.** The runner reads the status file, never the helper's exit code, to tell a timeout from vitest's
  own exit. A timed-out run passes the sentinel code `timeout` to the mapper (as `no-browser` is passed today), and
  the mapper records the tool as `{"exit": 2, "cause": "timeout", "unhandled": [], "files": {}, "outside": []}`
  without reading the JSON report or the story-reporter record the run may have left (a partial or passing report
  never makes it 0 or 1). Log: `<suite>: <tool>: unusable: tool timed out (<N> s, <source>)`. The other browser tools
  of the suite still run, each with its own bound and record (a timed-out `unit` is followed by `perf`), and the suite
  exit is the worst, so 2. A browser tool record that did not time out has `cause: null`. contracts/exit-mapping.md
  and data-model.md carry the rows; `countBase` and `moduleRed` refuse a `timeout` tool (D7).
- **Tests** (phase 1, test-first; red commit `fix-1`). `tooling/speckit/test/story-bound.test.mjs` (`test:scripts`,
  stub processes, no browser): a command that ends under the bound keeps its code, output and `timed_out: false`; a
  command that hangs is ended at a 1 s bound, with a child that ignores SIGTERM and a grandchild in its own process
  group (as Playwright starts a browser) both gone after the grace period, status `timed_out: true`, `survivors: 0`;
  the same hanging command with SIGTERM sent to the helper (not to its child) under a long bound: the helper exits
  143, status `interrupted: "SIGTERM"`, and no stub process is left (ARCH-008); bad arguments exit 2. `tooling/speckit/test/story-test-exit.test.mjs` (with `muRepo`/`muStubs`/`muRun`): a stub
  vitest for `unit` that writes a passing report and then hangs, with `STORY_BROWSER_TOOL_TIMEOUT=1`, gives suite 2,
  the timeout log line, `tools.unit.cause` `timeout` with no files, `perf` still run and recorded, the runner ending
  within the bound plus the grace period plus a margin, and no stub process left; the default bound logged as `300 s
  (default)`; each unusable value (`0`, `-1`, `1.5`, `abc`, `3601`) 2 before any suite; a flow worktree run
  (`story_run_tests_at`) passes the caller's value through. The runner-level helper outcomes (analysis E10): a stub
  vitest for `unit` that sends SIGTERM to its parent (the real helper) and then hangs gives suite 2, `tools.unit`
  `{exit: 2, cause: null, files: {}}` with the report and record it wrote not read, the log line `mission-ui: unit:
  unusable: the bound helper was interrupted (SIGTERM)`, `perf` still run and recorded, and no stub process left; a
  stub helper that writes no status gives `tools.unit` 2 with `cause: null` and the log line `mission-ui: unit:
  unusable: the bound helper wrote no status`; a stub helper that writes `{"timed_out": true, "seconds": 1,
  "survivors": 2}` gives `tools.unit` 2 `timeout` and, besides the timeout line, the log line `mission-ui: unit: 2
  processes still running after the kill`, with the runner's exit unchanged (2). Red: `story-bound.mjs` is loaded by the guarded dynamic
  import of T006a; the runner tests give the hanging stub run their own `spawnSync` timeout and kill leftover stub
  processes by the pid files the stubs write, so the red run fails on assertions (exit 1) and leaves nothing running.
- **Not done here (follow-up only).** Warming vite's dependency cache in the runner before `unit` (option b) is out of
  scope by the operator's decision; it is filed as GitHub issue #216, a follow-up only and a precondition of nothing in
  this mission. The bound does not make the cold real-tree `unit` run end with a verdict of its own: on the real tree
  at this mission's base, every flow worktree that selects mission-ui gives `mission-ui.unit` 2 `timeout` after 300 s
  instead of hanging, and whether removing the `@spec-kitty/*` imports clears the hang is unproven. That is visible
  and fail-closed, but it is not usable mission-ui red or green evidence on the real tree; the phase-1 evidence
  (T017c) records it, and the D9 known-limitation bullet carries it. The limit for 031 is stated in "Interface for
  031" (ARCH-007, execution receipt 3; analysis C1), which names no route for 031.

### Effect on other lanes until #203 and 031 land (operator: R1 = b as specced before the flip)

Today a 029/030 phase that changes a mission-shell test helper outside `test/logic/` or a mounted mission-shell test
gets svelte-check and `logic` (0 or 1). After this mission it also selects mission-shell `unit`, which is 2 for the
#203 cause until #203 lands. A phase that changes a mission-ui test or helper selects the mission-ui suite, which is 2
until 031 removes the `@spec-kitty/*` imports (today such a test file is uncovered, also 2). Source-only phases of
those lanes are unaffected (they log `source-only`).

The node suite runs every tracked `*.test.mjs` outside `scripts/contract/`, so from phase 1 it also runs
`story-browser-real.test.mjs` and the real-browser cases later phases add to the story-flow files. Every
node-suite flow run in any lane (029, 030, ops, and every phase whose change selects `node`, including any shared-input
phase) therefore needs `STORY_BROWSER_CACHE` or `PLAYWRIGHT_BROWSERS_PATH` in the caller's environment. Without one,
those tests' inner runs give `no-browser`, the tests fail, and the node suite is not green: `red.sh` and `tdd-check`
then fail for a reason unrelated to the phase. Each node-suite worktree also pays those tests' time; the figure is
the `test:story-flow` wall time each phase of this mission records in its `measurements.md` (per worktree, so N + 3
times per `tdd-check`). The D9 known-limitation bullet records both effects, and the #203 one.

### Interface for 031 (pin)

What 031 relies on, stable once phases 1-3 of this mission have landed (031 needs phases 1-3: the FR-018 browser base
rule of phase 3 is P1 for 031, spec US8; only phase 4 is separable). Stable means the commands, selection, flag,
outcomes and record shape below; it does not mean a usable mission-ui `unit` verdict in every flow worktree (see
"What 031 gets on the real tree"):

- **Commands.** Suite `mission-ui`: in `packages/mission-ui`, vitest `--project unit`, then vitest `--project perf`
  (one file at a time). Suite `mission-shell`: svelte-check (the package typecheck script's flags), vitest `--project
  logic`, and the browser vitest `--project unit` when selected. All through the runner, with the cached browser of D1.
- **Selection on `main` before the flip.** `mission-ui` is selected by a change under `packages/mission-ui/test/**`;
  mission-shell `unit` by a mission-shell test file or helper outside `test/logic/`; any mission-ui or
  `vendor/ocelle` path also selects mission-shell's svelte-check and `logic` (fork (a)). A source-only change selects
  no browser project and logs `source-only`. A change to a shared input only does not select a browser project and
  logs `shared input only`.
- **The transition flag.** `BROWSER_SELECTS_SOURCE` in `tooling/speckit/bin/story-suites.mjs`, `false` on `main`
  after this mission. 031's phase 1 flips it to `true` (the operator accepts that 031 changes this one tooling line).
  After the flip, any change under `packages/mission-ui/**` or `vendor/ocelle/**` selects `mission-ui` and
  mission-shell `unit`, any change under `packages/mission-shell/**` selects mission-shell `unit`, and a shared input
  alone still selects no browser project. Mechanics 031 must know: the line is not a test path, so it cannot be in a
  red commit; it is under `tooling/speckit/`, a shared input, so the phase that flips it also selects every
  non-browser suite; and `red.sh` and `tdd-check` take the selection from the main checkout's committed tooling
  (common.sh), so the flag applies to runs made after the commit that flips it (a scaffold commit before the red
  commit makes the red run select with the flag on).
- **#203** (the svelte 5.57.1 vs 5.60.2 alignment, lane 033) is a separate issue that lands on `main` before 031's
  phase 1 and is a precondition of the flip. It is not a 031 task and not a 032 task. Until it lands, mission-shell
  `unit` is 2 for that cause wherever it is selected.
- **Agreed outcomes.** A test file that cannot load on a missing bare package is 2 with signal `missing-package`; a
  browser-start failure is 2 with a cause (`no-browser`, `launch-failed`, `disconnected`); a browser tool run that
  reaches its bound (`STORY_BROWSER_TOOL_TIMEOUT`, default 300 s) is 2 with tool cause `timeout` (D12); `STORY_BROWSER_CACHE`
  defaults only to `PLAYWRIGHT_BROWSERS_PATH`; tool keys `mission-ui.unit`, `mission-ui.perf`, `mission-shell.unit`.
- **What 031 gets on the real tree: the limit** (operator: ARCH-007 = remediate, execution receipt 3; analysis C1 =
  defer to 031's own approved plan, spec Context "The limit on the real tree"; both decided by human:MOES-Media). This
  mission delivers a fail-closed mission-ui flow, not one that is usable in every worktree. A mission-ui `unit` run
  gives usable evidence (0, 1, or 2 for a named file cause) only when vite's dependency cache in that worktree is warm.
  In a vite-cold worktree (every fresh flow worktree, D6) it gives `mission-ui.unit` 2 `timeout` after the bound
  (D12). `red.sh` records a red commit only at exit 1, and `countBase` and `moduleRed` refuse a `timeout` tool (D7),
  so such a run is neither red nor green evidence. Whether removing the `@spec-kitty/*` imports clears the cold hang
  is unproven (`reviews/phase-1/architecture-1.json`). This plan states the limit only: it names no route for how 031
  handles its phase that removes the imports and makes no claim about how 031 meets constitution VIII; that is 031's
  own approved plan's choice. Nothing in this mission depends on the vite warm-up follow-up (issue #216, D12 "Not
  done here").

## Research notes

- **R-01** Playwright resolves `chromium_headless_shell-<revision>` under `PLAYWRIGHT_BROWSERS_PATH`; a symlink to
  the 1243 directory launches and runs tests (probe above).
- **R-02** No browser: vitest exits 1, JSON `success: true`, zero tests, one unhandled error. Existing rules (zero
  tests, unhandled) give 2; the launch check gives the cause first.
- **R-03** mission-ui on `main`: 121 of 183 `unit` files and 6 of 9 `perf` files fail to load on `@spec-kitty/*`; 62
  and 3 load and pass. Suite 2 (any unusable file).
- **R-04** Main-checkout, vite-warm cost with most files not loading: `unit` 25 s, `perf` 10.5 s, browser start
  included. These are lower bounds of a state no flow worktree reaches; they say nothing yet about SC-004, which phase
  3 judges on fresh-worktree figures (D9).
- **R-05** mission-shell `unit` fails to start: `svelte` 5.57.1 pinned in `packages/mission-shell` vs 5.60.2 at the
  root, from which `@sveltejs/vite-plugin-svelte` resolves. This is issue #203, a separate change (lane 033) that lands
  on `main` before 031's phase 1 and is a precondition of the D-1 flip; it is neither a 031 nor a 032 task (package
  change, spec FR-016). Until it lands, the runner classifies the project 2 (unhandled) wherever it is selected.
- **R-06** Playwright is reachable only through the provider chain (`@vitest/browser-playwright` -> `playwright` ->
  `playwright-core`); `browsers.json` is read by path, as the subpath is not exported (probe above).
- **R-07** A launch writes `DEPENDENCIES_VALIDATED` into the cached build directory (probe above); accepted in D1.

## Project Structure

### Documentation (this feature)

```text
specs/032-mission-ui-story-suite/
├── spec.md, plan.md, data-model.md, quickstart.md
├── contracts/story-suites.md, contracts/exit-mapping.md
├── checklists/requirements.md
└── reviews/
```

### Source Code (repository root)

```text
tooling/speckit/bin/story-test.sh                         # suites, browser and gates tools, env, runner checks, result file, header
tooling/speckit/bin/story-browser.mjs                     # new: provider chain, cache lookup, per-run directory, launch check, redaction
tooling/speckit/bin/story-bound.mjs                       # new (D12): wall-clock bound of a browser tool run, process-tree kill, status file
tooling/speckit/bin/story-suites.mjs                      # selection: browser, browser_not_selected, gates, flag; moduleRed, countBase
tooling/speckit/bin/story-missing-hook.mjs                # phase 4: workspace-member bare-specifier records
tooling/speckit/extensions/story/scripts/common.sh        # story_select, story_use_selection, story_run_tests_at
tooling/speckit/extensions/story/scripts/tdd-check.sh     # only if the new keys need it beyond common.sh
tooling/speckit/extensions/story/scripts/red.sh           # only if the new keys need it beyond common.sh
tooling/speckit/extensions/story/story-config.yml         # test_pathspec, prose
.specify/extensions/story/scripts/common.sh, tdd-check.sh, red.sh, .specify/extensions/story/story-config.yml   # synced copies
tooling/speckit/test/                                      # tests first (files per phase below)
tooling/speckit/test/fixtures/browser-pkg/, browser-shell-pkg/, vitest-browser/, gates-selftest/   # new fixtures
package.json                                               # test:scripts and test:story-flow lists
specs/014-story-test-ts-suites/spec.md, data-model.md, contracts/exit-mapping.md, contracts/story-suites.md
docs/development-workflow.md, docs/ci.md
```

**Structure Decision**: tooling only; no package source, package config or CI file changes.

## Phasing (input to /speckit-tasks)

Every phase changes `tooling/speckit/`, a shared input, so each phase's own `tdd-check` selects every non-browser
suite; because the shared-input exclusion lands in phase 1 together with the `mission-ui` suite, no phase of this
mission selects a browser project for itself, and the real-browser fixture tests run inside the node suite (they need
the cache, D10). `red.sh` at a red commit uses the tooling committed before it.

1. **Browser start, the mission-ui suite and its selection** (US1, US3, US4, US5 scenarios 1-5 for mission-ui, and 8;
   FR-001, -002, -004 to -007, -010, -011, -012, -019 for mission-ui). Prerequisites: none. D1, D2 (mission-ui), D4, D5, D6, D12,
   D3 rules 1, 2, 4, 5 for mission-ui (including the shared-input exclusion), the `story-test.sh` header for these. Red:
   launch-check tests (no browser, neither variable set, not executable, launch failure, build mismatch that launches,
   read-only cache, decoy Playwright on `NODE_PATH` and at the root not used, provider chain carrying a different
   revision than the root), redaction with a cache outside the temp root and home, recorded-JSON mapping tests (zero
   tests, `beforeAll`, missing package in each wording, unhandled, `success: true` with zero tests, disconnect, a
   missing story-reporter record), env clearing (one variable of each prefix), runner checks for `STORY_TEST_BROWSER`
   and `STORY_TEST_BROWSER_SKIPPED` (a browser entry for a suite in neither `STORY_TEST_REQUIRED` nor
   `STORY_TEST_SUITES`), a caller-added `mission-ui` in a flow run running both tools with its log line, a `mission-ui`
   suite in which no tool ran being 2, story-suites cases (mission-ui test, helper, source-only, `vendor/ocelle`
   source-only, shared input only, shared input with a mission-ui test, Node-only), the no-stand-in search test, and
   real-browser runs: red and green for `unit` and `perf`, a mid-run disconnect (probe recorded), two concurrent runs,
   and the outer-runner cache pass-through. Evidence: the real-tree run at this mission's base (FR-006, redacted).
   Paths: modify `tooling/speckit/bin/story-test.sh`, `tooling/speckit/bin/story-suites.mjs`,
   `tooling/speckit/extensions/story/scripts/common.sh`, `tooling/speckit/extensions/story/story-config.yml`,
   `.specify/extensions/story/scripts/common.sh`, `.specify/extensions/story/story-config.yml`, `package.json`,
   `tooling/speckit/test/story-suites.test.mjs`, `tooling/speckit/test/story-test-exit.test.mjs`,
   `tooling/speckit/test/story-test-lists.test.mjs`; add `tooling/speckit/bin/story-browser.mjs`,
   `tooling/speckit/test/story-browser.test.mjs` (`test:scripts`), `tooling/speckit/test/story-browser-real.test.mjs`
   (`test:story-flow`), `tooling/speckit/test/fixtures/browser-pkg/**`,
   `tooling/speckit/test/fixtures/vitest-browser/**`,
   `specs/032-mission-ui-story-suite/reviews/phase-1/real-tree-run.md`,
   `specs/032-mission-ui-story-suite/reviews/phase-1/measurements.md`.
   **Fix for ARCH-001** (operator: remediate in phase 1; D12, FR-019): red commit `fix-1` with the bound tests (add
   `tooling/speckit/test/story-bound.test.mjs`, modify `tooling/speckit/test/story-test-exit.test.mjs`), then add
   `tooling/speckit/bin/story-bound.mjs`, modify `tooling/speckit/bin/story-test.sh` (bound, runner check, mapping,
   header) and `package.json` (`test:scripts`), and append the bounded real-tree run to `real-tree-run.md` and
   `measurements.md`.
2. **mission-shell `unit`, the rest of selection, the transition flag and the gate self-tests** (US2, US5 scenarios
   5-7 and 9-12; FR-003, -008, -012, -019 for the mission-shell tool). Prerequisites: phase 1. D2 (mission-shell, node `gates`), D12 (mission-shell `unit`), D3 rules 2, 3 and 5
   for mission-shell and the flag, D11, removal of `STORY_TEST_SVELTE_ONLY` and `svelte_only`, the rest of D5's
   runner checks, the hand-run rules of D2, the caller-added `mission-shell` of D5, the `countBase` change of D11, the
   `story-test.sh` header for these. Red: story-suites cases of US5 5-7 and 9-12 (flag on and off, the flag read from
   the constant; scenario 9 asserts that `suites` includes `mission-ui`), runner log lines, runner checks for
   `STORY_TEST_GATES` and the `STORY_TEST_NODE_FILES` refusal, `STORY_TEST_NODE_FILES` running no `gates` tool with its
   log line (story-test-worktree.test.mjs's existing run), a hand run without `mission-shell` named running no
   mission-shell `unit` with its log line (the existing msCase cases keep their 0 and 1), a caller-added
   `mission-shell` in a flow run running `unit`, recorded-JSON tests for the `gates` tool and mission-shell `unit`
   (including a missing story-reporter record, and a mission-shell `unit` run that reaches D12's bound),
   `countBase` on recorded results for a suite with files and tools (the
   four cases of D11) in `tdd-check.test.mjs`, one fixture run with a red then green gate self-test, the
   `browser-shell-pkg/` start test of D10, then that fixture with a browser `unit` test (red and green). Probe: the
   three gate self-tests on `main`. Paths: modify `tooling/speckit/bin/story-test.sh`,
   `tooling/speckit/bin/story-suites.mjs`, `tooling/speckit/extensions/story/scripts/common.sh`,
   `tooling/speckit/extensions/story/story-config.yml`, `.specify/extensions/story/scripts/common.sh`,
   `.specify/extensions/story/story-config.yml`, `tooling/speckit/test/story-suites.test.mjs`,
   `tooling/speckit/test/story-test-exit.test.mjs`, `tooling/speckit/test/story-test-fixtures.test.mjs`,
   `tooling/speckit/test/story-test-worktree.test.mjs`, `tooling/speckit/test/story-browser-real.test.mjs`,
   `tooling/speckit/test/tdd-check.test.mjs`; add
   `tooling/speckit/test/fixtures/browser-shell-pkg/**`, `tooling/speckit/test/fixtures/gates-selftest/**`,
   `specs/032-mission-ui-story-suite/reviews/phase-2/measurements.md`.
3. **Base rule for browser tools and gate self-tests, cost, docs** (US6, US8; FR-013, -014, -018). Prerequisites: phase
   2 only. D7, D9 (spec 014, docs, measurements), D12 (`timeout` refused by the base rule, its docs and how a bounded
   run is recorded). Red: `moduleRed`/`countBase` on recorded results for the accepted case
   per browser tool and for `node.gates`, and every refused case (including the importer normalisation for the package
   directory and for the repository root, and a non-array `unhandled`), in `tdd-check.test.mjs`; real-browser
   `tdd-check` runs for the accepted case per browser tool only; one whole `tdd-check` fixture run for the `node.gates`
   accepted case (a self-test that imports a rule module the scaffold adds). Measurement: the throwaway real-mission-ui
   phase range of D9. Paths: modify `tooling/speckit/bin/story-suites.mjs`, `tooling/speckit/test/tdd-check.test.mjs`,
   `tooling/speckit/test/story-browser-real.test.mjs`, `tooling/speckit/test/story-test-fixtures.test.mjs`,
   `tooling/speckit/test/fixtures/gates-selftest/**`, `tooling/speckit/extensions/story/story-config.yml` and
   `.specify/extensions/story/story-config.yml` (prose only), `specs/014-story-test-ts-suites/spec.md`,
   `specs/014-story-test-ts-suites/data-model.md`, `specs/014-story-test-ts-suites/contracts/exit-mapping.md`,
   `specs/014-story-test-ts-suites/contracts/story-suites.md`, `docs/development-workflow.md`, `docs/ci.md`; add
   `specs/032-mission-ui-story-suite/reviews/phase-3/measurements.md`. If `tdd-check.sh` needs more than common.sh
   gives, also `tooling/speckit/extensions/story/scripts/tdd-check.sh` and its synced copy.
4. **#194 workspace-deep imports** (US7; FR-017). Prerequisites: phase 3. D8. Red: `moduleRed` on recorded results,
   one accepted case per error source and one per refused case, in `tdd-check.test.mjs`; one whole `tdd-check`
   fixture run for the Node accepted case. Paths: modify `tooling/speckit/bin/story-suites.mjs`,
   `tooling/speckit/bin/story-missing-hook.mjs`, `tooling/speckit/bin/story-test.sh` (header),
   `tooling/speckit/test/tdd-check.test.mjs`, `tooling/speckit/test/story-test-fixtures.test.mjs`; add
   `tooling/speckit/test/fixtures/workspace-deep/**`, `specs/032-mission-ui-story-suite/reviews/phase-4/measurements.md`.

031 needs phases 1-3 (with the real-tree limit of "Interface for 031"); phase 4 is separable. No phase changes Rust, so no `tdd-exempt.md` of kind `rust-inline` is
expected.

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| Per-run browser directory with symlinks | Offline start without config changes | `executablePath` needs a config change or an overlay that duplicates the package's projects |
| Bound helper `story-bound.mjs` | D12: end a hung browser tool with every process it started, including the browser Playwright starts in its own process group | coreutils `timeout` signals only its child (or, with job control, its group), not a detached browser, and is not on macOS by default; a bash-only kill would need the same `ps` walk with less testable code |
| Separate `mission-ui` suite id | Different root, tools and browser selection from `mission-shell`, judged per project | Folding into `mission-shell` would blur the selection log and the per-tool record; the svelte-check cost of a mission-ui phase stays either way under fork (a) |
| Transition flag constant | Operator D-1: one tracked line 031 flips once its tests can load | Selecting by source from the start would make every mission-ui source phase of 029/030 2 before 031; a config key in story-config.yml would need its synced copy changed too |
| `gates` tool in the node suite | Operator D-2: honest red and green for `gates/**` phases | A separate suite id would need its own selection and `KNOWN` entry for three files |
| `countBase` judges a suite's files and tools separately | Keeps the node suite's FR-018 verdict once `gates` is recorded beside its files (D11) | Recording `gates` outside `tools` would give the result file a second tool shape for one tool |
