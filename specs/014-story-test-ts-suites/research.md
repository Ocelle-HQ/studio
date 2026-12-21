# Research: 014 story test suites

Each entry: decision, rationale, alternatives. Measurements are in [plan.md](plan.md#technical-context).

## R-01 Where the runner comes from
- **Decision**: the main checkout's `tooling/speckit/bin` (`STORY_TOOLING`), not the commit under test, and only
  when it is committed (R-10). `test_command` and `setup_command` carry the fallback
  `${STORY_TOOLING:-tooling/speckit/bin}` for a hand run.
- **Rationale**: `common.sh` already takes commands from the current configuration; a base or red commit older than
  this feature would otherwise run a runner with no mission-shell suite and no selection (mission 009's base).
- **Alternatives**: run the worktree's copy (today; breaks old commits); vendor the runner into each commit (impossible
  for history).

## R-02 Offline install
- **Decision**: `pnpm install --frozen-lockfile --offline --ignore-scripts --ignore-pnpmfile --trust-lockfile
  --reporter=append-only` in
  `story-setup.sh`, with the main checkout's pnpm and version switching disabled, after a `packageManager` check;
  the worktree on the main checkout's filesystem; failure is exit 2.
- **Rationale**: 2.2 s per worktree warm; a store miss fails with the package named; no network makes evidence
  independent of registry state (spec open question 4). Squad round 1 re-probes: `--reporter=silent` prints nothing
  on a store miss (pnpm 11.18, exit 1, 0 bytes), so the append-only reporter is used; `--offline` still downloads
  and runs the pnpm version a commit's `packageManager` names (pnpm 11.15 probe), so a different version is exit 2
  before pnpm starts; root and workspace lifecycle scripts run despite `allowBuilds`, so `--ignore-scripts`
  (operator fork decision 2026-12-21, PLAN-SECURITY-1-002 a); pnpm resolves `<mount>/.pnpm-store` for a project on
  another filesystem than home, so the worktree stays on the main checkout's filesystem (operator fork decision
  2026-12-21, PLAN-CI-PERF-1-002 b), but never inside the main checkout, whose `node_modules` would satisfy bare
  imports by upward lookup (plan D2; confirmed by the operator 2026-12-21, O1). The pnpm 11 key that disables version
  switching is verified in phase 1 and recorded under "R-02" in
  `specs/014-story-test-ts-suites/reviews/phase-1/measurements.md`. The `packageManager` check covers `devEngines.packageManager` too,
  since pnpm can also take the version from that field (squad round 1 verify 1, residual risk).
  Phase 1 review round 1: without `--trust-lockfile`, pnpm 11.18 contacts the registry under `--offline` to re-apply
  `minimumReleaseAge` / `trustPolicy` to each lockfile entry; with the registry unreachable and `fetch-retries=0` a
  store miss hung for more than 60 s, and with the flag it failed in 0.5 s with `ERR_PNPM_NO_OFFLINE_TARBALL` naming
  the package. The operator accepted the flag for flow-worktree installs only (R1-01 option a): a supply-chain
  relevant relaxation, since a store entry that skipped the age gate is linked unchecked in the worktree; CI's
  install still enforces `minimumReleaseAge` (the 14-day gate) before merge. A commit's `.pnpmfile.mjs` ran during
  setup despite `--ignore-scripts`, so `--ignore-pnpmfile` is added (R1-05).
- **Alternatives**: `--prefer-offline` (silently goes online); symlinking the main checkout's `node_modules` (wrong
  for a commit with a different lockfile); `pnpm fetch` (needs network); `--store-dir` set to the main checkout's
  store from a `mktemp -d` worktree (copies instead of hard links across filesystems; fork option a, not chosen);
  worktrees under the git common dir (inside the main checkout, see above).

## R-03 Base overlay and dependency manifests (SPEC-1-12)
- **Decision** (operator fork decision 2026-12-21, squad round 1, PLAN-CORRECTNESS-1-005 a): when the phase changed
  them, install with HEAD's `pnpm-lock.yaml`, `pnpm-workspace.yaml` and `package.json` files (a deletion at HEAD
  overlaid as a deletion), then restore the run commit's versions before the tests run. The dependency change lands
  before the red commit, normally in the scaffold (PLAN-CORRECTNESS-1-006).
- **Rationale**: otherwise a phase that adds a package can never show its final tests red on base (always 2). The
  earlier premise that manifests carry no behaviour is false: `exports` and `main` are contract
  (CODE-BOUNDARY-003), so the tests must see the run commit's manifests.
- **Limit**: `node_modules` follows HEAD, so a test of what is installed (not of a manifest) sees HEAD's packages on
  base. Red commits get no overlay, so a dependency added after the red commit makes that red commit exit 2.
- **Alternatives**: accept 2 on base for such phases (forces operator acceptance every time); overlay everything
  outside src (too broad); overlay only when the diff touches dependency fields alone (fork option b, not
  chosen).

## R-04 Selection module
- **Decision**: one Node module with a static mapping and a drift test against the transitive closure of
  mission-shell's `workspace:` dependencies. Shared inputs include every root input a suite's build or run reads
  (`contracts/**`, `tsconfig.base.json`, `.nvmrc`). A suite is selected when it owns a changed path; a suite whose
  tests only read a changed path is not, and CI is the regression gate (operator fork decision 2026-12-21,
  PLAN-FRESH-1-004 b).
- **Rationale**: testable without git worktrees; one place to review (security lens).
- **Alternatives**: mapping in bash (hard to test); per-package `story.json` files (spreads the judges into the
  changed code, which a phase could edit).

## R-05 Exit mapping of svelte-check and vitest
- **Decision**: parse `svelte-check --output machine-verbose` (JSON lines with `code`) and vitest `--reporter=json`.
- **Rationale**: codes and per-file status are stable machine output; text matching of human output is brittle.
  Verified 2026-12-21: 2307 for package and relative imports, 2305 for a missing export, 2322 for a type mismatch;
  vitest import error = file `failed` with message and 0 assertions.
- **Unresolved set (SPEC-3-01)**: 2307, 2792, 7016, 2688, 6053, 2306. Not in the set: 2305/2724 (export missing from
  an existing module: red). Test-located means under mission-shell `test/**`, helpers included (operator fork
  decision 2026-12-21, PLAN-CORRECTNESS-1-007 a).
- **Alternatives**: exit codes alone (cannot tell type test from broken build).

## R-06 Missing package in a child with discarded stderr
- **Decision**: `NODE_OPTIONS=--import` hook registered with `module.registerHooks` that logs bare-specifier
  `ERR_MODULE_NOT_FOUND` and `MODULE_NOT_FOUND` to one log file per test file.
- **Rationale**: inherited by children; independent of what the parent does with stderr; no change to behaviour.
  Re-probed on node v22.23.5 (squad round 1): `module.register` logs only an ESM child's miss, `registerHooks`
  logs both the ESM and the CommonJS child's. One log per file keeps parallel files apart.
- **Alternatives**: grep output only (misses #63's case); strace (unavailable, heavy).

## R-07 Node suite cost
- **Decision** (operator fork decision 2026-12-21, squad round 1, PLAN-CI-PERF-1-003 b): split
  `scripts/contract/**` into a `contract` suite; run the files of both suites concurrently (`nproc`), keep per-file
  classification, print in order; re-measure after FR-012.
- **Rationale**: 219 s serial measured, 125 s of it one file, which parallelism cannot shorten. After the split the
  other 26 files take 49.4 s serially and 25.8 s 4 at a time; the 14 contract files take 107.5 s 4 at a time. Only
  phases that touch shared inputs, `scripts/contract/**` or `contracts/**` pay for `contract`.
- **Alternatives**: one `node --test` over all files (loses per-file classification); select node files by path
  (a changed helper can affect any test); keep one suite and accept its cost (fork option a, not chosen).

## R-08 Browser `unit` project
- **Decision**: dormant, as CI (operator, SPEC-1-02); follow-up #69.
- **Rationale**: pinned headless build 1234 absent, cdn.playwright.dev blocked, 12 of 17 files fail on `@spec-kitty/*`.

## R-09 Rust compile-red on base (FR-016)
- **Decision** (operator scope amendment 2026-12-21, relayed by the orchestrator): in the final-tests-on-base run
  only, a cargo build failure counts as red when every error is an unresolved-item error (E0425, E0412, E0433, E0599,
  E0432) located in an overlaid cargo test file, and the scaffold run of the same tests is assertion red. Read from
  `cargo ... --message-format=json` `compiler-message` records.
- **Rationale**: Rust phases (missions 005, 006) write tests against API the phase adds, so on base they cannot
  build; their specs count compile-red as red. The scaffold condition keeps an assertion red on record for the same
  tests, so a build failure alone never passes the check. JSON codes and spans are stable; text matching of
  rustc's human output is not.
- **Alternatives**: accept exit 2 on base for Rust phases (every such phase fails); count any build failure in a
  test file (would accept syntax errors and type mismatches).
- **Crate added in the scaffold** (operator, 2026-12-21, O2): its E0432/E0433 on base count under the rule when the
  scaffold run is assertion red.
- **Binary added by the phase** (operator scope amendment 4, 2026-12-21, relayed by the orchestrator; source: mission
  005 phase 2): rustc's codeless "environment variable `CARGO_BIN_EXE_<name>` not defined" from `env!()` in an
  overlaid test file counts when `<name>` is a bin target of the test's package at HEAD and not at base (`cargo
  metadata --no-deps --offline`), and the scaffold run is assertion red. Every other codeless error stays 2. Phase 4
  verifies that a bin with unmet `required-features` leaves the variable undefined (the refused-case fixture) and
  records the result under "R-09" in `specs/014-story-test-ts-suites/reviews/phase-4/measurements.md`.
- **Per test binary** (operator fork decision 2026-12-21, squad round 2, PLAN-FRESH-2-004 option b): the scaffold
  condition is the cargo suite's own exit 1 and, for every test target that reported a counted error on base, a
  failing test binary of that target on the scaffold. cargo runs with `--no-fail-fast` so every failing binary is
  seen. *Rationale*: `tdd-check.sh` already requires the scaffold run as a whole to give 1, so a run-level condition
  added nothing; a red Node test or another crate's failing test (#62) could stand in for Rust tests that are green
  on the scaffold, against SC-006 and constitution VIII. *Alternative*: per suite only (option a), which leaves the
  other-crate case open. Phase 4 verifies the `Running <src> (<executable>)` attribution against cargo's closing
  "targets failed" summary and records it under "R-09" in
  `specs/014-story-test-ts-suites/reviews/phase-4/measurements.md`.
- **Crate added by the phase** (operator scope amendment 5, 2026-12-21, relayed by the orchestrator; PLAN-FRESH-2-005
  option b): `Cargo.toml` lists its members explicitly and the overlay brings only test files, so on base a new
  crate's `tests/*.rs` belongs to no member and is never compiled while the other crates still run. The runner
  makes such a file 2 with its name (from `cargo metadata --no-deps --offline` members), never 0; `tdd-check` counts
  it as red when the file's test binary fails on the scaffold. *Alternative*: always 2 with a `tdd-exempt.md` for
  such phases (option a, not chosen).

## R-10 The judge is committed tooling (FR-017)
- **Decision** (operator fork decision 2026-12-21, squad round 1, PLAN-SECURITY-1-004 b): `red.sh` and `tdd-check`
  report `unavailable` when `git status --porcelain -- tooling/speckit .specify/extensions/story` is not empty, and
  record `HEAD:tooling/speckit/bin`'s tree id with their evidence.
- **Rationale**: constitution VIII asks for test output on a named commit; an uncommitted mapping or exit mapping
  could turn a fail into a pass with no trace.
- **Alternatives**: export HEAD's committed tooling with `git archive` and run that (fork option a, not chosen).

## R-11 Where the tooling tests run
- **Decision**: pure and stubbed tests in `test:scripts` (hygiene gate); workspace-dependent ones in
  `test:story-flow`, named in `docs/ci.md`; a guard puts each tooling test file in exactly one list.
- **Rationale**: the constitution runs the governance tooling's tests in the hygiene gate, which has no store or
  cargo; `ci.yml` stays unchanged (FR-015).
- **Alternatives**: a new CI job (changes CI, against FR-015).

## R-12 Missing relative module on base, Node and vitest `logic` (FR-018)
- **Decision** (operator scope amendment 2 (ii), 2026-12-21, relayed by the orchestrator from mission 005; vitest
  `logic`: operator scope amendment 3, 2026-12-21): in the final-tests-on-base run only, an import error of an
  overlaid test file counts as red when its specifier is relative or a path, resolves to a file absent at base and
  present at HEAD, the error is raised in the test file's own process (Node), and the same file is assertion red on
  the scaffold. Records come from the D6 hook's `STORY_MODULE_LOG` (Node) and the vitest JSON report.
- **Rationale**: mission 005 phase 3 and op 003 phase 1 write tests that import a module the phase adds; on base
  they can only fail to import. The scaffold condition keeps an assertion red on record for the same tests, as in
  R-09. Restricting the importer to an overlaid test file and the target to the phase's new file keeps a broken
  source tree, a missing package or a typo (absent at HEAD too) at 2.
- **vitest resolution** (squad round 2, PLAN-FRESH-2-001): probed on vitest 4 with a mission-shell `logic` test
  importing a missing `../../src/core/zz-nope`, the file is `failed` with 0 assertions and the message
  `Cannot find module '../../src/core/zz-nope' imported from <absolute importer>`: the specifier as written,
  unquoted absolute importer, no resolved path. The `logic` tests import relatively without an extension and
  `tsconfig.base.json` sets `moduleResolution: Bundler`, so vitest records carry TypeScript resolution candidates, as
  svelte-check's do, and the importer is made worktree-relative.
- **Unhandled errors** (squad round 2, PLAN-FRESH-2-002): an unhandled rejection alone gives exit 1, `success: true`
  and every file `passed`; next to a missing-import file the JSON report equals the import error's alone. The JSON
  report has no field for them, so the runner records `logic.unhandled[]` from a second source, and `moduleRed`
  refuses whenever it is non-empty.
- **Per-tool records** (squad round 2, PLAN-FRESH-2-003): mission-shell's result entry holds svelte-check and vitest
  `logic` separately (`tools`), and svelte-check's "file red on the scaffold" includes a failed vitest assertion in
  that file, since a `logic` file that is red only at runtime has no diagnostic there.
- **To verify in phase 5**: which process entry `node --test`'s per-file subprocess has on Node 22.23 (for
  `own_process`); any vitest 4 import-error message form besides the probed one (vite's "Failed to resolve import");
  and the source of `logic.unhandled[]` (a reporter module receiving vitest's unhandled errors, or the default
  reporter's "Unhandled Errors" section); all recorded under "R-12" in
  `specs/014-story-test-ts-suites/reviews/phase-5/measurements.md`.
- **Alternatives**: accept exit 2 on base (every such phase fails); count any `ERR_MODULE_NOT_FOUND` in a test file
  (would accept missing packages and typos); vitest without svelte-check (rejected by the operator, O3 a: the
  mission-shell suite would stay 2).
- **svelte-check TS2307** (operator answer 2026-12-21, O3 a): counted under the same conditions, with TypeScript's
  extension substitution when resolving the specifier. **Combining** (O5 a): each unusable suite may be accepted by
  its own rule (R-09 or this one); the base run records every reason. **Plants** (O4 a): `gates/plants/**` selects
  `node` only; the PR's CI catches contract drift.
