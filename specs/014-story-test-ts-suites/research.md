# Research: 014 story test suites

Each entry: decision, rationale, alternatives. Measurements are in [plan.md](plan.md#technical-context).

## R-01 Where the runner comes from
- **Decision**: the main checkout's `tooling/speckit/bin` (`STORY_TOOLING`), not the commit under test.
- **Rationale**: `common.sh` already takes commands from the current configuration; a base or red commit older than
  this feature would otherwise run a runner with no mission-shell suite and no selection (mission 009's base).
- **Alternatives**: run the worktree's copy (today; breaks old commits); vendor the runner into each commit (impossible
  for history).

## R-02 Offline install
- **Decision**: `pnpm install --frozen-lockfile --offline` in `setup_command`; failure is exit 2.
- **Rationale**: 2.2 s per worktree warm; a store miss fails with the package named; no network makes evidence
  independent of registry state (spec open question 4).
- **Alternatives**: `--prefer-offline` (silently goes online); symlinking the main checkout's `node_modules` (wrong
  for a commit with a different lockfile); `pnpm fetch` (needs network).

## R-03 Base overlay and dependency manifests (SPEC-1-12)
- **Decision**: overlay HEAD's `pnpm-lock.yaml`, `pnpm-workspace.yaml` and changed `package.json` files with the final
  tests when the phase changed them.
- **Rationale**: otherwise a phase that adds a package can never show its final tests red on base (always 2).
  Manifests carry no behaviour under test.
- **Alternatives**: accept 2 on base for such phases (forces operator acceptance every time); overlay everything
  outside src (too broad).

## R-04 Selection module
- **Decision**: one Node module with a static mapping and a drift test against mission-shell's workspace deps.
- **Rationale**: testable without git worktrees; one place to review (security lens).
- **Alternatives**: mapping in bash (hard to test); per-package `story.json` files (spreads the judges into the
  changed code, which a phase could edit).

## R-05 Exit mapping of svelte-check and vitest
- **Decision**: parse `svelte-check --output machine-verbose` (JSON lines with `code`) and vitest `--reporter=json`.
- **Rationale**: codes and per-file status are stable machine output; text matching of human output is brittle.
  Verified 2026-12-21: 2307 for package and relative imports, 2305 for a missing export, 2322 for a type mismatch;
  vitest import error = file `failed` with message and 0 assertions.
- **Unresolved set (SPEC-3-01)**: 2307, 2792, 7016, 2688, 6053, 2306. Not in the set: 2305/2724 (export missing from
  an existing module: red).
- **Alternatives**: exit codes alone (cannot tell type test from broken build).

## R-06 Missing package in a child with discarded stderr
- **Decision**: `NODE_OPTIONS=--import` resolve hook that logs bare-specifier `ERR_MODULE_NOT_FOUND` to a file.
- **Rationale**: inherited by children; independent of what the parent does with stderr; no change to behaviour.
- **Alternatives**: grep output only (misses #63's case); strace (unavailable, heavy).

## R-07 Node suite cost
- **Decision**: run files concurrently (`nproc`), keep per-file classification, print in order; re-measure after FR-012.
- **Rationale**: 219 s serial measured, 125 s of it one file; the budget binds mission-shell phases, but shared-input
  phases should not take minutes per worktree.
- **Alternatives**: one `node --test` over all files (loses per-file classification); select node files by path
  (a changed helper can affect any test).

## R-08 Browser `unit` project
- **Decision**: dormant, as CI (operator, SPEC-1-02); follow-up #69.
- **Rationale**: pinned headless build 1234 absent, cdn.playwright.dev blocked, 12 of 17 files fail on `@spec-kitty/*`.
