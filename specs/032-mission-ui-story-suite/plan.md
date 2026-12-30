# Implementation Plan: A mission-ui story suite and mission-shell's browser `unit` project for test-first evidence

**Branch**: `claude/032-mission-ui-story-suite` | **Date**: 2026-12-30 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/032-mission-ui-story-suite/spec.md` (approved 2026-12-30, gate row in
`approvals.md`), triage 032.

## Summary

The story runner (`tooling/speckit/bin/story-test.sh`) gains a `mission-ui` suite with two browser tools (vitest
`unit` and `perf`, run one after the other), and the `mission-shell` suite gains a third tool, the browser `unit`
project. The browser starts offline from the shared browser cache through a per-run browser directory that the
runner builds outside the worktree, which maps Playwright's pinned build names onto the cached build (D1); a launch
check runs first and maps any failure to 2 with a named cause. The vitest classification of spec 014 D5/D14 is
factored out and reused per browser tool (D4), so a missing `@spec-kitty/*` package is 2 without any stand-in.
Selection (`story-suites.mjs`) selects a browser project only for changed test files or helpers of its own package,
never for package source or a shared input alone, and logs "browser projects not selected" otherwise (D3; operator
R1 = b and shared inputs = (i)). FR-018's base rule extends to the browser tools (D7), and #194's workspace-deep rule
is the separable last phase (D8). CI, `ci.yml` and `gates/dormant.json` do not change.

## Technical Context

**Language/Version**: Bash (runner), Node 22 ESM (`story-suites.mjs`, the runner's Node helpers, tests).

**Primary Dependencies**: vitest 4.1.11 with `@vitest/browser-playwright` 4.1.11, Playwright 1.62.1
(`playwright-core/browsers.json` pins `chromium` and `chromium-headless-shell` revision 1234), the shared browser
cache (`chromium-1243`, `chromium_headless_shell-1243` in the cloud containers). No new dependency.

**Storage**: run result JSON (`STORY_TEST_RESULT`), logs, measurement records under `reviews/`.

**Testing**: `node --test` files in `tooling/speckit/test`. Pure tests (recorded vitest JSON, stub tools on `PATH`,
selection) in `test:scripts` (CI's hygiene gate); real-browser fixture tests in `test:story-flow` (run by the flow and
the quickstart, not CI), per spec 014 D13.

**Target Platform**: Linux cloud containers and contributor machines with a Playwright browser cache.

**Project Type**: development tooling (the review flow).

**Performance Goals**: SC-004 targets: mission-ui suite under 120 s per warm worktree, mission-shell suite under
60 s, a full `tdd-check` of a mission-ui phase under 10 min.

**Constraints**: offline; no package config change (FR-004); no stand-in for `@spec-kitty/*` (FR-007); no retry, no
relaxed ceiling (FR-009); no absolute path committed or in the result file.

**Scale/Scope**: mission-ui: 183 `unit` files, 9 `perf` files; mission-shell `unit`: 5 top-level files plus
`test/shell/**` (17 files).

### Measured on 2026-12-30 (main checkout of this branch at 49edf5b7, cloud container as `root`, dependencies installed online with `--frozen-lockfile --ignore-scripts`)

| Probe | Result |
|---|---|
| mission-ui `unit`, one file, caller's `PLAYWRIGHT_BROWSERS_PATH` (cache with build 1243) | vitest exit 1; unhandled error `browserType.launch: Executable doesn't exist at …/chromium_headless_shell-1234/…`; JSON report `success: true`, 0 tests. A no-browser run looks green in the report: the classification must not read `success`. |
| same, through a scratch browser directory with `chromium_headless_shell-1234` and `chromium-1234` symlinked to the cached 1243 directories | browser launches; a no-import probe test passes; `test/sk-phase-bar.test.ts` fails on `Failed to resolve import "@spec-kitty/tokens"` (vite import analysis), "Tests: no tests" |
| mission-ui `unit`, all files, scratch browser directory, warm | 25.0 s; 183 files: 62 pass (919 tests), 121 fail to load on `@spec-kitty/*`. So not every file fails, contrary to 031 R4's reading; the suite is still 2. |
| mission-ui `perf`, all files, same | 10.5 s; 9 files: 3 pass, 6 fail to load |
| mission-shell `unit`, same | 1.1 s; vitest exit 1, "no tests", unhandled `Missing "./internal/init-operations" specifier in "svelte" package`. Root cause found: `packages/mission-shell` pins `svelte` 5.57.1 while the root `@sveltejs/vite-plugin-svelte` 6.2.4 resolves its peer from the root `svelte` 5.60.2 (R-05). The project cannot start on `main` for a reason unrelated to `@spec-kitty`. |

The cold cost (first run in a fresh container) and the per-`tdd-check` cost are measured in phase 3 (FR-013).

## Constitution Check

| Principle | How this plan meets it | Status |
|---|---|---|
| VIII Test-first, evidence | Every phase starts with red tooling tests. A browser that did not start, a project that ran zero tests, an unhandled error: all 2, never 0 (SC-007). | Pass |
| VIII Not run is reported | "browser projects not selected" lines name the package and the reason (D3). | Pass |
| IX Independent review, no relaxed checks | `perf` ceilings unchanged, no retry (D6). | Pass |
| Quality gates / dormant gates | `unit-tests` stays dormant; `ci.yml`, `gates/dormant.json` untouched (FR-016). | Pass |
| Security | Browser binary only from the cache the environment names; no download; per-run directory outside the worktree; caller browser variables cleared (D1, D5). | Pass |
| Sync | Every `tooling/speckit` change synced; sync check green (D10). | Pass |

Post-design re-check: unchanged.

## Design

### D1. Offline browser start: a per-run browser directory and a launch check (FR-004, FR-005, R-01, R-02)

- **Cache location.** `STORY_BROWSER_CACHE` names the shared browser cache. Unset, it defaults to the caller's
  `PLAYWRIGHT_BROWSERS_PATH` (the cloud containers set it), else `$HOME/.cache/ms-playwright` (Playwright's default
  on Linux). The runner logs the variable it used, never the expanded path.
- **Pinned builds.** The runner reads the revisions of `chromium` and `chromium-headless-shell` from the
  `playwright-core/browsers.json` that the package under test resolves (`node -p` with `createRequire` from the
  package directory), never a hard-coded number.
- **Cached build.** The highest revision `R` for which both `chromium-R` and `chromium_headless_shell-R` exist in the
  cache with an `INSTALLATION_COMPLETE` marker. None: 2, cause `no-browser` with the variable's name.
- **Per-run directory.** `mktemp -d` under `${TMPDIR:-/tmp}` (outside the worktree, so nothing reaches a committed
  path), holding two symlinks named for the pinned revisions (`chromium-<pinned>`, `chromium_headless_shell-<pinned>`)
  to the cached directories. The runner exports `PLAYWRIGHT_BROWSERS_PATH=<that directory>` and
  `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` for the browser tools only, and removes the directory on exit (trap). When the
  pinned build is itself cached, the symlinks point at it.
- **Launch check.** Before vitest, a runner-owned Node helper (`story-browser.mjs`) launches the headless shell with
  `playwright-core` from the package's resolution, opens `about:blank`, reads `browser.version()`, closes, with a 30 s
  timeout. Failure (spawn error, crash, timeout, not executable): 2 with cause `launch-failed` and the first error line,
  paths redacted. Success logs `browser: pinned <p>, launched <R> (<version>)`.
- **Why this way.** It needs no change to the packages' `vitest.config.ts` (FR-004, spec 014 FR-015) and no runner
  config overlay, because Playwright resolves executables only through `PLAYWRIGHT_BROWSERS_PATH` and the revision
  directory name. Rejected: passing `executablePath` (needs the provider options in the package config, or a
  generated overlay config that re-implements the package's projects); editing the configs (FR-004); installing the
  pinned build (no network, FR-004).
- **Disconnect mid-run** is seen by vitest as file errors or an unhandled error, which D4 maps to 2.

### D2. Suites (FR-002, FR-003)

- New suite id **`mission-ui`** in `KNOWN` and `SUITES`, root `packages/mission-ui/vitest.config.ts`. Tools `unit`
  then `perf`: `vitest run --project unit` and, after it ends, `vitest run --project perf`, each with
  `--reporter=json --outputFile=<tmp>` and the story reporter (spec 014 D14) as a second reporter. Never concurrent.
  Suite exit: the worse of the two (and of the browser start).
- **`mission-shell`** keeps svelte-check and `logic` and gains `unit` (`--project unit`) when selected (D3). Suite
  exit: the worst of the three. `STORY_TEST_SVELTE_ONLY` and its log line are removed.
- A separate suite id, rather than more tools in `mission-shell`, because its selection differs (D3) and because a
  mission-ui phase should not pay for svelte-check.
- Hand runs (no `STORY_TEST_REQUIRED`) run every browser tool whose root is present.

### D3. Selection (FR-008, FR-012; operator R1 = b, shared inputs = (i))

`story-suites.mjs` output gains `browser: {"mission-ui": ["unit","perf"] | [], "mission-shell": ["unit"] | []}` and
`browser_not_selected: [{package, reason}]`, where `reason` is `source-only` or `shared input only`:

- `mission-ui` is selected when a changed path is under `packages/mission-ui/test/**`; then both tools run.
- mission-shell `unit` is selected when a changed path is a mission-shell test file or helper outside `test/logic/`
  (`packages/mission-shell/test/**` minus `test/logic/**`).
- A changed mission-ui or mission-shell source path (anything under `MISSION_SHELL_DIRS` outside those test sets)
  still selects the `mission-shell` suite (svelte-check and `logic`) as spec 014 FR-008 maps it, and adds a
  `source-only` entry for the package whose browser project is not selected.
- A shared input selects every non-browser suite and no browser project; it adds a `shared input only` entry for each
  browser package not selected by its own tests.
- `tdd-check.sh` and `red.sh` pass `STORY_TEST_BROWSER` (comma-separated `mission-ui:unit,mission-ui:perf,
  mission-shell:unit` entries) and `STORY_TEST_BROWSER_SKIPPED` (newline `package<TAB>reason`). The runner logs
  `browser projects not selected: <package> (<reason>)` for each, in every run of the check.
- `test_pathspec` already matches `**/*.test.ts`; it gains `packages/mission-ui/test/**` for the helpers. mission-ui
  `*.test.ts` leaves the uncovered list. The drift test covers the mapping.

### D4. Vitest classification per browser tool (FR-001, FR-006, FR-011)

The `logic` classification of spec 014 D5/D14 (JSON report plus story reporter; 2 on missing report, zero tests,
file-level error, resolution error, non-zero exit without failed test, unhandled error) becomes one function in the
runner's Node mapper, called per tool (`logic`, `unit`, `perf`, mission-ui `unit`). Additions:

- the vite import-analysis wording `Failed to resolve import "<spec>" from "<file>"` and the dependency-scan wording
  `The following dependencies are imported but could not be resolved` join the resolution-error set; a bare specifier
  gives the signal `missing-package` (never 1, also when the message sits in an assertion);
- the report's `success` field is never read (the no-browser probe above);
- each tool records `{exit, unhandled, files, outside}` and the suite records `browser {started, pinned, launched,
  cause}` (no paths).

### D5. Environment (FR-010)

`story-test.sh` unsets `PLAYWRIGHT_*` (except as D1 sets them), `VITEST_*`, `VITE_*`, `BROWSER`, `DEBUG`, `CI`-style
headed switches, and `PWDEBUG` before any suite. `red.sh` and `tdd-check.sh` pass `STORY_BROWSER_CACHE` (or, unset,
the caller's `PLAYWRIGHT_BROWSERS_PATH` copied into it) into worktree runs. A test asserts both.

### D6. Concurrency, ports and `perf` (FR-009)

- Each browser tool gets `--browser.api.port=<free port>` picked by the runner (bind port 0, read, release),
  so two worktrees never race for vitest's default port; vite's cache stays in the worktree's `node_modules/.vite`;
  attachments stay in the worktree's `test-results/`.
- `perf` runs after `unit`, `fileParallelism: false` from the package config; no retry, no ceiling change. A `perf`
  failure caused by machine load goes through the phase accept gate (spec FR-009, SPEC-1-06).
- A real-browser test runs two runner invocations at once on fixture packages and asserts both results.

### D7. FR-018 base rule for the browser tools (spec FR-018)

`moduleRed` accepts, besides `logic`, the tools `mission-ui/unit`, `mission-ui/perf` and `mission-shell/unit`, with
spec 014 FR-018's conditions unchanged and condition 4 also requiring `browser.started`. The importer of a vite
import-analysis error is the `from "<file>"` path. svelte-check TS2307 in a mission-shell `unit` test file counts as
for `logic` files; a failed `unit` assertion on the scaffold counts as the file being red.

### D8. #194: workspace-package deep import on base (spec FR-017; last phase)

`moduleRed` gains a `workspace-deep` kind: the specifier's package name is a workspace member by HEAD's
`pnpm-workspace.yaml` and member manifests; the package directory and manifest exist at base; the subpath resolves
(Node: through the member's `exports` when present, else the path; vitest and svelte-check: the TypeScript-style
candidates of spec 014 D14) to no file at base and a file at HEAD; the importer is the overlaid test file in its own
process; FR-018 conditions 3 and 4 hold. Sources: node/contract `ERR_MODULE_NOT_FOUND` (the hook's module log gains
bare-specifier records for workspace members only), every vitest tool, svelte-check TS2307 in mission-shell test
files. Every other case stays 2. One fixture per refused case (spec SC-006).

### D9. Docs and spec 014 (FR-014)

- spec 014: notes on FR-002, FR-005, FR-008's covered list, open question 1 and the appendix pointing here;
  `contracts/exit-mapping.md` and `contracts/story-suites.md` gain a "superseded in part by 032" header pointing to
  this feature's `contracts/`, and `data-model.md` the same for "Suite" and "Runner environment".
- This feature's `contracts/story-suites.md` (suite ids, tools, selection incl. `browser` and
  `browser_not_selected`), `contracts/exit-mapping.md` (browser start, per-tool mapping), `data-model.md`
  (`STORY_BROWSER_CACHE`, `STORY_TEST_BROWSER`, `STORY_TEST_BROWSER_SKIPPED`, result-file additions).
- `story-test.sh` header, story-config prose, `docs/development-workflow.md` known-limitation bullet (browser
  projects selected only by their own tests; source-only and shared-input-only phases log it; CI `unit-tests` still
  dormant, #69 open for it), `docs/ci.md` (the new `test:story-flow` files).

### D10. Sync and test placement (FR-015)

Every change under `tooling/speckit` reaches `.specify/` and `.claude/skills` copies; `sync-check.mjs` green. Real
browser fixtures (a minimal Lit-free browser-mode fixture package under `tooling/speckit/test/fixtures/`, using the
workspace's vitest and provider) go into `test:story-flow`; everything else into `test:scripts`. The list guard test
covers both.

### Interface for 031 (pin)

What 031 relies on, stable from phase 1 of this mission: suite id `mission-ui`; selected by any change under
`packages/mission-ui/test/**`; mission-shell `unit` selected by mission-shell test files and helpers outside
`test/logic/`; a test file that cannot load on a missing bare package is 2 with signal `missing-package`; browser start
failure is 2 with a cause; `STORY_BROWSER_CACHE` (default `PLAYWRIGHT_BROWSERS_PATH`); FR-018 base rule for the
browser tools from phase 3. 031 must also fix the mission-shell svelte version mismatch (R-05) or mission-shell `unit`
stays 2 for a reason unrelated to `@spec-kitty`.

## Research notes

- **R-01** Playwright resolves `chromium_headless_shell-<revision>` under `PLAYWRIGHT_BROWSERS_PATH`; a symlink to
  the 1243 directory launches and runs tests (probe above).
- **R-02** No browser: vitest exits 1, JSON `success: true`, zero tests, one unhandled error. Existing rules (zero
  tests, unhandled) give 2; the launch check gives the cause first.
- **R-03** mission-ui on `main`: 121 of 183 `unit` files and 6 of 9 `perf` files fail to load on `@spec-kitty/*`; 62
  and 3 pass. Suite 2 (any unusable file).
- **R-04** Warm cost: `unit` 25 s, `perf` 10.5 s, browser start included; within SC-004's 120 s.
- **R-05** mission-shell `unit` fails to start: `svelte` 5.57.1 pinned in `packages/mission-shell` vs 5.60.2 at the
  root, from which `@sveltejs/vite-plugin-svelte` resolves. Out of scope here (package change, spec FR-016); the
  runner classifies it 2 (unhandled). To be raised with the orchestrator for 031 or a separate issue.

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
tooling/speckit/bin/story-test.sh        # suites, browser tools, env, result file
tooling/speckit/bin/story-browser.mjs    # new: cache lookup, per-run directory, launch check
tooling/speckit/bin/story-suites.mjs     # selection: browser, browser_not_selected; moduleRed, countBase
tooling/speckit/bin/tdd-check.sh, red.sh # pass STORY_TEST_BROWSER*, STORY_BROWSER_CACHE
tooling/speckit/test/                     # tests first; fixtures/browser-pkg for real-browser runs
.specify/extensions/story/…, .claude/skills/…   # synced copies
specs/014-story-test-ts-suites/…         # notes and "superseded in part" headers
docs/development-workflow.md, docs/ci.md
```

**Structure Decision**: tooling only; no package source, config or CI file changes.

## Phasing (input to /speckit-tasks)

1. **Browser start and the mission-ui suite** (US1, US3, US4; FR-001, -002, -004 to -007, -010, -011): D1, D2
   (mission-ui), D4, D5, D6, mission-ui selection from D3. Red: launch-check fixtures (no browser, not executable,
   launch failure, build mismatch that launches), recorded-JSON mapping tests (zero tests, `beforeAll`, missing package
   in each wording, unhandled, `success: true` with zero tests), env clearing, the real-browser fixture runs (red and
   green for `unit` and `perf`, two concurrent runs), the no-stand-in search test, and evidence of the `main` run at
   this mission's base.
2. **mission-shell `unit` and the rest of selection** (US2, US5; FR-003, -008, -012): D2 (mission-shell), D3
   (source-only, shared input only, helpers), removal of `STORY_TEST_SVELTE_ONLY`. Red: story-suites cases of US5
   1-8, runner log lines, a mission-shell-like fixture with a browser `unit` test.
3. **Base rule for browser tools, cost, docs** (US6, US8; FR-013, -014, -018): D7, D9, measurements. Red: `moduleRed`
   with recorded browser results, fixture `tdd-check` runs for accepted and refused cases.
4. **#194 workspace-deep imports** (US7; FR-017): D8. Red: one fixture per accepted source and per refused case.

Phases 1 and 2 are what 031 needs; 3 completes the base rule and the record; 4 is separable.

## Complexity Tracking

| Item | Why needed | Simpler alternative rejected because |
|---|---|---|
| Per-run browser directory with symlinks | Offline start without config changes | `executablePath` needs a config change or an overlay that duplicates the package's projects |
| Separate `mission-ui` suite id | Different selection and cost from `mission-shell` | Folding into `mission-shell` would make every mission-ui phase pay for svelte-check and blur the selection log |
