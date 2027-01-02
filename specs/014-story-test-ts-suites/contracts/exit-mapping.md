# Contract: runner exit mapping

> **Superseded in part by spec 032** (FR-001 to FR-006, FR-018, FR-019; `specs/032-mission-ui-story-suite/contracts/exit-mapping.md`).
> This table still holds for the node, contract, cargo and svelte-check rows and for the exit contract. 032 adds the
> rows for the browser tools (mission-ui `unit` and `perf`, mission-shell `unit`) and the node suite's `gates` tool:
> browser start (no cache, no complete build, the provider chain not resolving, a failed launch check), a browser
> that disconnects mid-run, a browser tool run that reaches its wall-clock bound (cause `timeout`, FR-019) and an
> unusable `STORY_BROWSER_TOOL_TIMEOUT` (the bound rows of FR-019), and a bound helper that is interrupted before the
> tool exits (032 plan D12). The FR-018 base rule for relative modules covers those tools too, as 032's contract
> states; where the two contracts differ, 032's applies.

Run result = worst over suites (2 > 1 > 0). Before any suite: `UNCOVERED` non-empty → 2; empty run set → 2;
`STORY_TEST_ONLY` dropping a required suite → 2; `STORY_TEST_NODE_FILES` together with any flow variable → 2. A
suite in the run set whose root is absent (no `Cargo.toml`; no `packages/mission-shell`; no tracked `*.test.mjs`
for `node` or `contract`), or that ran zero files, → 2 with a log line naming the suite.

| Suite / tool | 0 | 1 | 2 |
|---|---|---|---|
| node, contract (per file; `contract` = `scripts/contract/*.test.mjs`, `node` = every other tracked `*.test.mjs`) | `node --test` exit 0, no outside-importer record in the file's hook log (records whose importer is inside `node_modules` do not count when the file exits 0) | non-zero, no syntax/module error, the file's hook log empty, no "Cannot find package" / "Cannot find module '<bare>'" | SyntaxError, ERR_MODULE_NOT_FOUND, MODULE_NOT_FOUND, "Cannot find package", "Cannot find module '<bare>'", a hook record whose importer is outside `node_modules` (always, also for a caught optional import, ESM or CommonJS child), a hook record whose importer is inside `node_modules` when the file exits non-zero (R1-02), probe SKIPPED |
| cargo | build (`--no-run --message-format=json`) ok and `cargo test --no-fail-fast` exit 0 | build ok, `test result: FAILED` (every failing test binary recorded as `failed_binaries[]`) | build error (errors recorded in the result file), an overlaid cargo test file in no workspace member package (`orphan_tests[]`, a log line naming the file; operator scope amendment 5), other non-zero |
| svelte-check | `COMPLETED` with 0 diagnostics | ≥1 diagnostic, all under mission-shell `test/**` (test files and helpers), none in the unresolved set | unresolved-set code anywhere; diagnostic outside mission-shell `test/**`; no `COMPLETED`; tool exit ∉ {0,1}; tool exit 1 with no diagnostic; `COMPLETED` count that disagrees with the diagnostics parsed; a diagnostic line that cannot be parsed (R1-02) |
| vitest `logic` | `numFailedTests` 0, `numTotalTests` > 0, exit 0, no `unhandled` | `numFailedTests` > 0, no file-level error, no resolution error, no `unhandled` (a failed file whose non-resolution message sits next to a failed assertion stays 1) | report missing; `numTotalTests` 0; a file `failed` with a message and no failed assertion (none, all skipped or todo, or a failing `afterAll` after they passed): file-level error, signal `other` (or its resolution signal when the message is a resolution error) (*operator decision R2-01 option a, phase 2 review round 2*); a resolution error ("Cannot find package", "Cannot find module", "Failed to load url", "Failed to resolve import", `ERR_MODULE_NOT_FOUND`, or vitest 4's other import-error wording) in a failed assertion's `failureMessages` or a failed file's `message` (R1-01); `unhandled` (an unhandled error recorded apart from the JSON report, D14); non-zero exit with `numFailedTests` 0 that no file-level error explains (also recorded as `unhandled`) |

svelte-check and vitest `logic` each record their own exit under the suite's `tools` (data-model.md); the
`mission-shell` suite exit is the worse of the two.

vitest resolution errors (*operator decision R1-01 option a, phase 2 review round 1*): a package or module that does
not resolve makes the file 2 with its D14 signal, never 1, whether vitest reports it as a file error or as a failed
assertion (a dynamic import in a test body), as for the node suite (FR-003, FR-001/US2). Phase 5's FR-018 rule (below)
may later count a relative-module miss as red under its own conditions; the runner's exit stays 2.

svelte-check fail-closed rows (*operator decision R1-02, phase 2 review round 1*): tool exit 1 with no diagnostic, a
`COMPLETED` count that disagrees with the diagnostics parsed, and a diagnostic line that cannot be parsed each give 2
with a log line.

Hook records (D6; *operator decision R1-02 option a, phase 1 review round 1*): a bare-package miss whose importer is
outside `node_modules` (the test file, a child's script, any worktree source) always makes the file 2. A miss whose
importer is inside `node_modules` (a library's own import) makes the file 2 only when the file exits non-zero. So a
library's caught optional import (`ws`→`bufferutil`, `chokidar`→`fsevents`, `js-yaml`→`esprima`) in a passing file
leaves it 0, and in a failing file gives 2, not 1. Residual case, accepted by the operator: a library that needs a
missing package in a file that still passes reads as 0.

Unresolved set: TS2307, TS2792, TS7016, TS2688, TS6053, TS2306. Each `svelte_only` file logs
`covered by svelte-check only; runtime assertions did not run (unit project dormant, #69)`.

## Setup (`story-setup.sh`, before the tests; any failure → run exit 2)

| Condition | Result |
|---|---|
| root `packageManager` or `devEngines.packageManager` names a pnpm version other than `STORY_PNPM_VERSION` | 2, "pnpm <version> not available offline", pnpm not started |
| store miss in `pnpm install --frozen-lockfile --offline --ignore-scripts --ignore-pnpmfile --trust-lockfile --reporter=append-only` | 2, fast (no registry contact), the log names the package |
| lifecycle script in the root or a workspace `package.json` | not run (`--ignore-scripts`) |
| a commit's `.pnpmfile.mjs` (or other pnpmfile) | not run (`--ignore-pnpmfile`, R1-05) |
| lockfile entry younger than `minimumReleaseAge`, or failing `trustPolicy` | not re-checked in the flow worktree (`--trust-lockfile`); CI's install still enforces `minimumReleaseAge` (the 14-day gate) before merge |

`--trust-lockfile` (*operator decision R1-01 option a, phase 1 review round 1*) applies to flow-worktree installs
only. Without it, pnpm 11.18 contacts the registry under `--offline` to re-apply its supply-chain and age policy to
each lockfile entry, and with no network it hangs instead of failing, which breaks FR-006. It is a supply-chain
relevant relaxation that the operator accepted: in a flow worktree a store entry that never passed the age gate (for
example one written by another project sharing the per-user store) is linked and loaded by the commit's tests
unchecked. `--offline` (store only), `--ignore-scripts` and `--ignore-pnpmfile` limit what runs during setup, and CI
re-checks the lockfile before merge.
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
| every error code ∈ {E0425, E0412, E0433, E0599, E0432}, every error's primary spans in overlaid files under `crates/*/tests/**`, `apps/*/src-tauri/tests/**` or `apps/dashboard/server/tests/**`, `unattributed` 0, `scaffold.sha` present, the scaffold run's cargo suite exit 1, every error's `targets[]` among the scaffold's `failed_binaries[]` (PLAN-FRESH-2-004 b), every other suite 0 or 1 | 1, reason "rust compile-red: unresolved items in overlaid tests" with codes and files |
| every error otherwise as above, and an error is rustc's codeless "environment variable `CARGO_BIN_EXE_<name>` not defined" in an overlaid test file, for a `[[bin]]` or `src/bin/` target `<name>` of the test's package that exists at HEAD and not at base (operator scope amendment 4, 2026-12-21, source mission 005 phase 2) | 1 |
| the `CARGO_BIN_EXE_<name>` error for a binary that already exists on base, or that HEAD does not have | 2 |
| a syntax error, or any other error without a code | 2 |
| a type mismatch (E0308) or any other code, alone or next to accepted codes | 2 |
| an error located in `src/` or in any file the phase did not overlay | 2 |
| an error without a primary span (`unattributed` > 0) | 2 |
| `orphan_tests[]` non-empty (overlaid test files of a package that is not a workspace member at base), every other cargo condition above met or no build error, `scaffold.sha` present, the scaffold run's cargo suite exit 1, and for each orphan file: its test binary (`src` equal to the file) in the scaffold's `failed_binaries[]`, or, for a file that is no test target's root, a failing binary of the same package (operator scope amendment 5, 2026-12-21) | 1, reason "rust new package: overlaid tests of a package the phase adds" with the files |
| an orphan file whose test binary passes on the scaffold, or no scaffold, or the scaffold's cargo suite not 1 (amendment 5) | 2, the file named |
| no `scaffold.sha` | 2 |
| the scaffold run's cargo suite exit 0 or 2 (another suite's 1 does not count) | 2 |
| the scaffold's cargo suite exit 1, but a target of a counted error is not among its `failed_binaries[]` (only a non-overlaid binary failed, for example #62) | 2 |
| another selected suite gave 2 in the same run and FR-018 does not accept it (O5 a) | 2 |
| red commit, scaffold or HEAD run | raw exit, rule not applied |

## Missing relative module on base (FR-018; operator scope amendments 2 and 3, 2026-12-21)

Applied by `tdd-check` to the final-tests-on-base run only, with the runner's raw exit 2 and its result file
(per-file `signals` and `module_errors`; for mission-shell per tool). Node rows cover the `node` and `contract`
suites; vitest rows the mission-shell `logic` project. Same evidence fields as above; reason "missing relative module
in overlaid tests". Candidates (vitest and svelte-check): the specifier, resolved from the importer's directory, as
written, and with `.js`→`.ts`/`.tsx`, `.mjs`→`.mts`, `.cjs`→`.cts`, extensionless→`.ts`/`.tsx`/`/index.ts`; a
candidate outside the worktree is dropped. vitest's message is `Cannot find module '<spec>' imported from
<importer>` (probed 2026-12-21, vitest 4: specifier as written, importer absolute and unquoted); the runner makes the
importer worktree-relative, and an importer outside the worktree gives `other`.

| Case | Counted |
|---|---|
| Node: every file that gave 2 has only `module-not-found` (ESM `ERR_MODULE_NOT_FOUND`), raised in the test file's own process for an import in an overlaid test file; specifier relative or a path; resolved file inside the worktree, absent at base, present at HEAD; `scaffold.sha` present and that file exit 1 on the scaffold; every other file and suite 0 or 1 | 1 |
| vitest `logic`: every file that gave 2 is an overlaid `test/logic/**/*.test.ts` whose import error names that file as importer; specifier relative or a path; a candidate present at HEAD and none at base; no `unhandled`; `scaffold.sha` present and that file has a failed assertion and no file-level error on the scaffold; every other suite 0 or 1 | `logic` accepted |
| svelte-check (O3 a): every 2-giving diagnostic is TS2307 in an overlaid file under mission-shell `test/**`; specifier relative or a path; a candidate present at HEAD and none at base; `scaffold.sha` present, the mission-shell suite exit 1 on the scaffold and that file red there (a failed vitest assertion in it, or a test-located diagnostic in it not in the unresolved set); every other diagnostic test-located and not in the unresolved set | svelte-check accepted |
| vitest `logic` with an accepted import error and `unhandled` non-empty (an unhandled error elsewhere in the run) | 2 |
| vitest or svelte-check: no candidate present at HEAD (for example an extensionless specifier with no `.ts`, `.tsx` or `/index.ts` file at HEAD) | 2 |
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
