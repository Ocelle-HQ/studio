# Implementation Plan: Story test suites for TypeScript and Svelte, and Node dependencies in red/green worktrees

**Branch**: `claude/tooling-story-test-suites` | **Date**: 2026-12-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/014-story-test-ts-suites/spec.md` (approved, `approvals.md`)

## Summary

The story flow's test command (`tooling/speckit/bin/story-test.sh`) gets a third suite, `mission-shell`, which runs
the same checks as CI's "Gate: mission-shell" (svelte-check, the vitest `logic` project) and maps their results onto
the 0/1/2 contract from machine-readable output. Every red/green worktree installs Node dependencies offline from the
shared pnpm store. A missing package anywhere, including in a child process, makes the run unusable (exit 2). The
flow selects suites from the phase's changed paths, using one mapping module, and passes that selection to the
runner. The runner always comes from the main checkout, never from the commit under test. The contract checker's
username rule gets the shared-account exclusion the hygiene rules already have. #62 stays visible: no retries.
The browser `unit` project stays dormant until #69.

## Technical Context

**Language/Version**: Bash 5 (story scripts, runner), Node.js 22 ESM (`.mjs` helpers and tests), as the tooling
already uses.

**Primary Dependencies**: Already in the workspace, nothing new: pnpm 11 (offline install), vitest 4 (`--reporter=json`),
svelte-check (`--output machine-verbose`), node:test, cargo.

**Storage**: None. The evidence stays in `reviews/phase-N/` logs and `tdd-check.json`, as today.

**Testing**: `node --test tooling/speckit/test/*.test.mjs`. The tests use temporary git repositories built from
fixtures, in the style of `tooling/speckit/test/tdd-check.test.mjs`. `scripts/contract/*.test.mjs` covers FR-012.

**Target Platform**: Linux containers that run the flow (cloud sessions, as `root`), plus contributors' machines.

**Project Type**: Developer tooling: shell scripts plus small Node CLIs.

**Performance Goals**: Setup takes 5 s or less per worktree with a warm store (SC-003). A focused mission-shell run takes
under 60 s, setup included (SC-004).

**Constraints**: Offline only: no network fallback. Synced copies stay identical (`sync-check.mjs`). `pnpm test`,
CI jobs and the vitest configs keep their meaning (FR-015). The exit contract is unchanged.

**Scale/Scope**: 3 suites; 40 `*.test.mjs` files; 31 mission-shell test files, of which 14 are `logic`; 4
worktrees per `tdd-check` run (red commits, base overlay, optional scaffold overlay, HEAD).

### Measured on 2026-12-21 (fresh detached worktree of `main` at 753b212, 4 vCPU cloud container as `root`, store and cargo cache warm)

| Step | Wall time | Exit |
|---|---|---|
| `pnpm install --frozen-lockfile --offline` | 2.2 s (1.9 s in an earlier run) | 0 |
| `cargo fetch --locked --quiet` | 1.1 s | 0 |
| **setup total** | **3.3 s** | |
| mission-shell svelte-check (`--fail-on-warnings`) | 7.1 s (5.8 s earlier) | 0 |
| mission-shell vitest `logic` (14 files, 338 tests) | 2.8 s (2.5 s earlier) | 0 |
| **focused mission-shell run, one worktree incl. setup** | **about 13 s** | |
| Node suite, today's runner, 40 files serially | 218.8 s | 1 (3 contract files, the root false positive) |
| of which `scripts/contract/check.test.mjs` | 124.7 s | 1 |
| cargo suite (`cargo test --workspace --locked --offline`, warm target dir) | 55.0 s | 0 |

A `tdd-check` run of a mission-shell-only phase has about four worktrees, so it takes about 50 s. With the Node suite
selected, it is far over budget unless the Node suite gets faster. The plan runs Node files concurrently (R-07) and
measures again after the FR-012 fix, because failing contract tests may run slower than passing ones.

## Constitution Check

*GATE: must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | Status | Note |
|---|---|---|
| I-VI (screens, boundaries, contracts, a11y, design system, naming) | n/a | No product code changes. |
| VII Public-repository hygiene | pass, with care | FR-012 narrows the contract checker's username rule to the hygiene rules' shared-account list, by operator decision (SPEC-1-01). Logs keep going through the redactor. The new preload writes package names only, never paths outside the worktree. |
| VIII Test-first, evidence-based acceptance | pass | This is the principle's own machinery. No path yields 0 or 1 for a suite that did not run (SC-006). No retries (FR-010). A missing dependency is "not run" (2), never red. The tooling changes themselves are test-first in `tooling/speckit/test`. |
| IX Independent review; the operator decides | pass | The operator's decisions are recorded (approvals.md). Interim #62 acceptance is the operator's phase gate. |
| X Signed-off, conventional commits | pass | |

There are no violations, so the Complexity Tracking section is empty.

## Design

### D1. The runner comes from the main checkout (R-01)

`story_run_tests_at` exports `STORY_TOOLING=<main checkout>/tooling/speckit/bin`. `test_command` becomes
`bash "$STORY_TOOLING/story-test.sh"`, and the runner falls back to the worktree's own copy only when the variable is
unset (a hand run). This follows the rule already stated in `common.sh`: commands come from the current
configuration, never from the commit under test. Without it, a base or red commit that predates this feature would
run the old runner. That would happen to mission 009's phase base.

### D2. Setup (FR-006, R-02)

`setup_command`: `pnpm install --frozen-lockfile --offline --reporter=silent` when `pnpm-lock.yaml` exists, then
the existing `cargo fetch`. A non-zero install is already mapped to exit 2 by `story_run_tests_at`. The setup prints
pnpm's `ERR_PNPM_NO_OFFLINE_TARBALL` / "not found in the store" line with the package name, so the redacted log
names it. Build scripts: only the workspace's `allowBuilds` (esbuild, rs-module-lexer) run, the same as a normal
checkout's install. The security lens confirms this.

### D3. Base and scaffold overlays carry the dependency manifests (SPEC-1-12, R-03)

When the phase changed `pnpm-lock.yaml`, `pnpm-workspace.yaml`, or any `package.json` between base and HEAD,
`tdd-check` adds those files to the overlay of the "final tests on base" and "on scaffold" runs. The worktree then
installs HEAD's dependencies, so a final test that imports a newly added package fails on the missing behaviour
(1), not on the missing package (2). The overlay already brings HEAD's test files. Dependencies are test
infrastructure, not the behaviour under test. A phase that changes dependencies and nothing else still has no test
that is red on base, so no false pass is possible. Scenario: a fixture phase adds a package and a test that uses
it.

### D4. Suite selection in one module (FR-008, FR-009, R-04)

New `tooling/speckit/bin/story-suites.mjs`, a pure function plus a CLI:
`node story-suites.mjs --from <sha> --to <sha> [--feature <rel>]` prints
`{"suites":[...],"uncovered":[...],"svelte_only":[...],"shared":[...]}`. The mapping lives here alone
([contracts/story-suites.md](contracts/story-suites.md)):

- shared inputs (select all suites): `pnpm-lock.yaml`, `pnpm-workspace.yaml`, root `package.json`, `Cargo.toml`,
  `Cargo.lock`, `rust-toolchain.toml`, `.npmrc`, `tooling/speckit/**`, `.specify/extensions/story/**`;
- `node`: `**/*.test.mjs`, `scripts/**`, `tooling/speckit/test/**`;
- `cargo`: `crates/**`, `apps/*/src-tauri/**`, `apps/dashboard/server/**`;
- `mission-shell`: `packages/mission-shell/**` and the source of its workspace dependencies (today
  `packages/mission-ui/**` and `vendor/ocelle/**`). A test checks this list against the `workspace:` dependencies in
  `packages/mission-shell/package.json`, so the list cannot drift;
- the feature's own `specs/`/`ops/` directory and `knowledge/speckit-flows/runs/` are ignored;
- `uncovered`: test files (`test_pathspec`) that no selected suite runs. That covers other `*.test.ts`, every
  `*.spec.ts`, `gates/**/*.selftest.ts` and `gates/plants/**`;
- `svelte_only`: mission-shell `test/**/*.test.ts` outside `test/logic/`.

`common.sh` gets `story_select <from> <to>`. `tdd-check.sh` calls it once with `base..head` and passes the same JSON
to every worktree. `red.sh` calls it with `base.sha..<red sha>`. The values reach the runner as
`STORY_TEST_REQUIRED` (suites), `STORY_TEST_UNCOVERED` and `STORY_TEST_SVELTE_ONLY` (newline-separated paths).
In the runner:

- the run set is `REQUIRED ∪ STORY_TEST_SUITES` (an override adds suites);
- if `STORY_TEST_ONLY` is set and lacks a required suite, the result is exit 2 (FR-009);
- `UNCOVERED` that is not empty gives exit 2 and names the files;
- an empty run set gives exit 2;
- each `SVELTE_ONLY` file logs `story-test: mission-shell: <file>: covered by svelte-check only; runtime assertions
  did not run (unit project dormant, #69)`;
- with no flow variables (a hand run), the default is all three suites.

### D5. mission-shell suite (FR-002 to FR-004, R-05)

The suite runs in `packages/mission-shell`:

1. `svelte-check --tsconfig ./tsconfig.json --fail-on-warnings --output machine-verbose`: the same flags as the
   package's `typecheck` script, except the output format (a test asserts that the flags match). The runner parses
   the JSON lines (`type`, `filename`, `code`, `message`).
   - Exit 2 when any diagnostic code is in the **unresolved set**:
     - 2307 Cannot find module or its type declarations;
     - 2792 Cannot find module, did you mean to set moduleResolution;
     - 7016 Could not find a declaration file (a missing types package);
     - 2688 Cannot find type definition file;
     - 6053 File not found;
     - 2306 File is not a module.
   - Exit 2 when any diagnostic is outside `test/**/*.test.ts`, when there is no `COMPLETED` line, or when the tool
     exits with neither 0 nor 1.
   - Otherwise exit 1 when there is at least one diagnostic, and 0 when there are none.
   - A missing export from a module that exists (2305, 2724) is in a test file and counts as **1**. That is mission
     009 Phase 1's red evidence (SPEC-3-01).
2. `vitest run --project logic --reporter=json --outputFile=<tmp>`, mapped from the JSON report
   ([contracts/exit-mapping.md](contracts/exit-mapping.md)):
   - exit 2 when the report is missing or unreadable, when `numTotalTests` is 0, when a test file has status
     `failed` with a message and no assertion results (collection, import or transform error, which covers
     `Cannot find module`), or when vitest exits non-zero with `numFailedTests` 0 (unhandled errors);
   - exit 1 when `numFailedTests` > 0 and none of the above applies;
   - exit 0 otherwise.
   Verified on 2026-12-21: a relative import that does not resolve gives `status: failed`, a message "Cannot find
   module './nope.js'…" and 0 assertions; a failed expectation gives 1 assertion with status failed.
3. The suite result is the worst of the two.

### D6. Missing packages in the Node suite, including in children (FR-007, R-06)

- The runner sets `NODE_OPTIONS=--import=<STORY_TOOLING>/story-missing-hook.mjs` and
  `STORY_MISSING_LOG=<tmp file>` for the Node suite. The hook registers a `module.register` resolve hook. When
  `nextResolve` throws `ERR_MODULE_NOT_FOUND` for a bare specifier, the hook appends the package name to the log
  and rethrows, so behaviour is unchanged.
- Child processes inherit `NODE_OPTIONS`, so a child whose stderr is discarded still writes the log.
- After each file, a non-empty log, or "Cannot find package" in the output, makes that file unusable (2).
- The pre-run `missing-deps.mjs` probe stays as a fast pre-check, but a SKIPPED file now gives 2 instead of not
  counting.
- `NODE_OPTIONS` reaches `node --test` and its children only. The other suites do not set it.
- A test that spawns `node` with `env: {}` would drop the hook. Today none of the 40 files does this; a tooling test
  greps for `env: {` in spawning tests as a guard. A child that drops the hook is still caught by its "Cannot find
  package" text when that output is echoed.

### D7. Node suite run time (R-07)

Node files run in parallel, with up to `nproc` files at a time (`xargs -P`). Each file keeps its own output file and
classification, and the outputs are printed in file order afterwards, so logs stay deterministic. The run is
measured again after FR-012. If the Node suite still exceeds 60 s, the plan records it as a known cost of phases
that touch shared inputs or `scripts/**`. SC-004 binds only mission-shell-only phases.

### D8. Contract checker username rule (FR-012)

`scripts/contract/check.mjs`'s `currentUsername()` uses `forbiddenNames(name)` from `scripts/hygiene/rules.mjs` (an
empty extra list), so `root` and the other shared accounts give no name. The regex and the reporting are unchanged.
Tests in `scripts/contract/check.test.mjs`:

- under `root` (or with the username stubbed to `root`), fixture text containing "root" is not flagged;
- with the username stubbed to a non-shared name present in the text, the text is flagged.

The username is injected through an existing parameter or a new optional parameter of the check entry point, never
through an environment variable that would widen the rule's inputs.

### D9. #63 reproduction (FR-011)

`tooling/speckit/test/story-test-worktree.test.mjs` builds a detached worktree of the repository's HEAD, runs the
configured `setup_command`, then `STORY_TEST_ONLY=node` with the two hygiene files only (`STORY_TEST_NODE_FILES`, a
test-only filter that the runner accepts only together with `STORY_TEST_ONLY`, so the flow never sets it). It asserts
exit 0, "ran 2 of 2", and no SKIPPED line. This test needs the warm store, so without a store it fails, which is
correct: it must not skip.

### D10. #62 and the docs (FR-010, FR-014)

There is no retry anywhere. `story-config.yml`'s comments, `story-test.sh`'s header (which drops "#8 unblocks") and
`docs/development-workflow.md` say three things:

- cargo runs only when a phase selects it;
- a kitty-core supervisor flake (#62) shows as `fail` with the test named;
- the operator's phase accept gate is the only interim acceptance.

### D11. Sync (FR-013)

`story-config.yml` and `common.sh`, `red.sh` and `tdd-check.sh` change in `tooling/speckit/extensions/story/`, and
`install.sh` (or a copy that is byte-identical) updates `.specify/extensions/story/`. `tooling/speckit/bin/*` is
not copied, so the runner, `story-suites.mjs` and the hook live there alone. `sync-check.mjs` must stay green.
Bumping the extension version follows the existing practice for a changed extension.

## Project Structure

### Documentation (this feature)

```text
specs/014-story-test-ts-suites/
├── plan.md            # this file
├── research.md        # R-01..R-08
├── data-model.md      # suite, selection, run evidence
├── quickstart.md      # validation runs
├── contracts/
│   ├── story-suites.md    # selection CLI and mapping
│   └── exit-mapping.md    # per-tool exit mapping and runner environment
└── tasks.md           # /speckit-tasks
```

### Source Code (repository root)

```text
tooling/speckit/
├── bin/
│   ├── story-test.sh            # runner: mission-shell suite, selection env, parallel node, missing-package hook
│   ├── story-suites.mjs         # NEW: path-to-suite mapping and selection CLI
│   ├── story-missing-hook.mjs   # NEW: --import hook that logs unresolved bare packages
│   └── missing-deps.mjs         # unchanged probe
├── extensions/story/
│   ├── story-config.yml         # setup_command, test_command, prose
│   └── scripts/{common.sh,red.sh,tdd-check.sh}  # STORY_TOOLING, story_select, manifest overlay
└── test/
    ├── story-suites.test.mjs          # NEW: mapping, uncovered, svelte_only, override, drift guard
    ├── story-test-exit.test.mjs       # NEW: fixture repos for every SC-005 mapping
    ├── story-test-worktree.test.mjs   # NEW: #63 reproduction (FR-011, SC-002)
    └── tdd-check.test.mjs             # extended: selection shared by worktrees, manifest overlay, red re-judged
.specify/extensions/story/             # synced copies
scripts/contract/check.mjs, check.test.mjs   # FR-012
docs/development-workflow.md                 # FR-010, FR-014
```

**Structure Decision**: Everything stays in the existing tooling layout. The two new helpers sit next to the
runner in `tooling/speckit/bin`, which is not copied into `.specify/`.

## Phasing (input to /speckit-tasks)

1. **Worktree dependencies and honest Node results** (US2, #63): D1, D2, D6, D8, D9, plus a parallel Node run (D7).
   Red: the worktree reproduction test, child-missing-package fixtures, the contract root tests.
2. **mission-shell suite** (US1): D5, plus the `svelte_only` log line. Red: fixture repos for each mapping in SC-005
   that concerns mission-shell.
3. **Selection and flow wiring** (US3, US4): D3, D4, D10, D11, and the remaining SC-005 cases. Red: story-suites
   and the tdd-check tests.

## Complexity Tracking

No violations.
