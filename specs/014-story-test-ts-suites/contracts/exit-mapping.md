# Contract: runner exit mapping

Run result = worst over suites (2 > 1 > 0). Before any suite: `UNCOVERED` non-empty → 2; empty run set → 2;
`STORY_TEST_ONLY` dropping a required suite → 2; `STORY_TEST_NODE_FILES` together with any flow variable → 2. A
suite in the run set whose root is absent (no `Cargo.toml`; no `packages/mission-shell`; no tracked `*.test.mjs`
for `node` or `contract`), or that ran zero files, → 2 with a log line naming the suite.

| Suite / tool | 0 | 1 | 2 |
|---|---|---|---|
| node, contract (per file; `contract` = `scripts/contract/*.test.mjs`, `node` = every other tracked `*.test.mjs`) | `node --test` exit 0, the file's hook log empty | non-zero, no syntax/module error, the file's hook log empty, no "Cannot find package" / "Cannot find module '<bare>'" | SyntaxError, ERR_MODULE_NOT_FOUND, MODULE_NOT_FOUND, "Cannot find package", "Cannot find module '<bare>'", the file's hook log non-empty (also for a caught optional import, ESM or CommonJS child), probe SKIPPED |
| cargo | build (`--no-run --message-format=json`) ok and `cargo test` exit 0 | build ok, `test result: FAILED` | build error (errors recorded in the result file), other non-zero |
| svelte-check | `COMPLETED` with 0 diagnostics | ≥1 diagnostic, all under mission-shell `test/**` (test files and helpers), none in the unresolved set | unresolved-set code anywhere; diagnostic outside mission-shell `test/**`; no `COMPLETED`; tool exit ∉ {0,1} |
| vitest `logic` | `numFailedTests` 0, `numTotalTests` > 0, exit 0 | `numFailedTests` > 0, no file-level error | report missing; `numTotalTests` 0; a file `failed` with message and no assertions; non-zero exit with `numFailedTests` 0 |

Unresolved set: TS2307, TS2792, TS7016, TS2688, TS6053, TS2306. Each `svelte_only` file logs
`covered by svelte-check only; runtime assertions did not run (unit project dormant, #69)`.

## Setup (`story-setup.sh`, before the tests; any failure → run exit 2)

| Condition | Result |
|---|---|
| root `packageManager` or `devEngines.packageManager` names a pnpm version other than `STORY_PNPM_VERSION` | 2, "pnpm <version> not available offline", pnpm not started |
| store miss in `pnpm install --frozen-lockfile --offline --ignore-scripts --reporter=append-only` | 2, the log names the package |
| lifecycle script in the root or a workspace `package.json` | not run (`--ignore-scripts`) |
| D3 setup overlay present | install with HEAD's manifests and lockfile, then the run commit's restored (deleted where absent) |
| worktree directory has a `node_modules` ancestor | 2 (`story_run_tests_at`, before setup) |
| `cargo fetch --locked` fails | 2 |

## Flow (`red.sh`, `tdd-check.sh`)

| Condition | Result |
|---|---|
| `git status --porcelain -- tooling/speckit .specify/extensions/story` not empty | `unavailable`, nothing recorded |
| any run | `tooling_tree` = `HEAD:tooling/speckit/bin` recorded |

## Rust compile-red on base (FR-016; operator scope amendment 2026-12-21)

Applied by `tdd-check` to the final-tests-on-base run only, with the runner's raw exit 2 and its result file.
`final_tests_on_base_exit` stays the raw exit; `final_tests_on_base_counted` is the judged exit.

| Case | Counted |
|---|---|
| every error code ∈ {E0425, E0412, E0433, E0599, E0432}, every error's primary spans in overlaid files under `crates/*/tests/**`, `apps/*/src-tauri/tests/**` or `apps/dashboard/server/tests/**`, `unattributed` 0, `scaffold.sha` present, scaffold run exit 1, every other suite 0 or 1 | 1, reason "rust compile-red: unresolved items in overlaid tests" with codes and files |
| every error otherwise as above, and an error is rustc's codeless "environment variable `CARGO_BIN_EXE_<name>` not defined" in an overlaid test file, for a `[[bin]]` or `src/bin/` target `<name>` of the test's package that exists at HEAD and not at base (operator scope amendment 4, 2026-12-21, source mission 005 phase 2) | 1 |
| the `CARGO_BIN_EXE_<name>` error for a binary that already exists on base, or that HEAD does not have | 2 |
| a syntax error, or any other error without a code | 2 |
| a type mismatch (E0308) or any other code, alone or next to accepted codes | 2 |
| an error located in `src/` or in any file the phase did not overlay | 2 |
| an error without a primary span (`unattributed` > 0) | 2 |
| no `scaffold.sha` | 2 |
| scaffold run exit 0 or 2 | 2 |
| another selected suite gave 2 in the same run and FR-018 does not accept it (O5 a) | 2 |
| red commit, scaffold or HEAD run | raw exit, rule not applied |

## Missing relative module on base (FR-018; operator scope amendments 2 and 3, 2026-12-21)

Applied by `tdd-check` to the final-tests-on-base run only, with the runner's raw exit 2 and its result file
(per-file `signals` and `module_errors`). Node rows cover the `node` and `contract` suites; vitest rows the
mission-shell `logic` project. Same evidence fields as above; reason "missing relative module in overlaid tests".

| Case | Counted |
|---|---|
| Node: every file that gave 2 has only `module-not-found` (ESM `ERR_MODULE_NOT_FOUND`), raised in the test file's own process for an import in an overlaid test file; specifier relative or a path; resolved file inside the worktree, absent at base, present at HEAD; `scaffold.sha` present and that file exit 1 on the scaffold; every other file and suite 0 or 1 | 1 |
| vitest `logic`: every file that gave 2 is an overlaid `test/logic/**/*.test.ts` whose import error names that file as importer; specifier relative or a path; resolved file absent at base, present at HEAD; `scaffold.sha` present and that file has a failed assertion on the scaffold; every other suite 0 or 1 | `logic` accepted |
| svelte-check (O3 a): every 2-giving diagnostic is TS2307 in an overlaid file under mission-shell `test/**`; specifier relative or a path; a candidate (as written, or with `.js`→`.ts`/`.tsx`, `.mjs`→`.mts`, `.cjs`→`.cts`, extensionless→`.ts`/`.tsx`/`/index.ts`) present at HEAD and none at base; `scaffold.sha` present, mission-shell exit 1 on the scaffold with that file red; every other diagnostic test-located and not in the unresolved set | svelte-check accepted |
| any other unresolved-set code (TS2792, TS7016, TS2688, TS6053, TS2306) | 2 |
| bare package specifier, or a missing package (hook log, "Cannot find package") | 2 |
| error raised for an import in a file the phase did not overlay (a source file) | 2 |
| resolved module also absent at HEAD, or outside the worktree | 2 |
| no `scaffold.sha`, or that file not exit 1 on the scaffold | 2 |
| Node: error raised in a child process the test starts (`own_process` false), or an `ERR_MODULE_NOT_FOUND` line with no matching hook record | 2 |
| CommonJS `MODULE_NOT_FOUND`, SyntaxError, SKIPPED, unparseable vitest message, any other signal | 2 |
| another file or suite gave 2 in the same run and is not accepted by its own rule | 2 |
| every suite that gave 2 accepted by its own rule (this one or FR-016), all others 0 or 1 (O5 a) | 1, every reason recorded |
| red commit, scaffold or HEAD run | raw exit, rule not applied |
