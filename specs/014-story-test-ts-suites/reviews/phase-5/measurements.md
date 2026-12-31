# Phase 5 measurements (plan D14, D6, R-12)

Environment: 4 vCPU cloud container as `root`, Node 22.23.5, vitest 4.1.11, svelte-check 4 (the workspace's locked
version), branch `claude/tooling-story-test-suites`. Probes ran in a scratch directory outside the repository, and
in `packages/mission-shell` of the main checkout with temporary `zzprobe-*` test files that were removed afterwards.
Captured output went through the flow's redactor; remaining absolute paths are shown as `<tmp>` (a scratch
directory) or `<wt>` (the worktree or package root).

## R-12

### `node --test`'s per-file process and `own_process` (T051)

Probe: a hook preloaded with `NODE_OPTIONS=--import=<hook>` that logs `process.argv`, `process.execArgv` and
`NODE_TEST_CONTEXT` in every process it loads in, then `node --test --test-reporter=tap test/a.test.mjs` (as the
runner starts it) for a test file that imports `../lib/new.mjs` (absent), and for a test file that starts
`node test/child.mjs` with the default environment, the child importing `../lib/gone.mjs` (absent).

Result:

- The test file runs in a subprocess whose `process.argv` is `[<node>, <tmp>/test/a.test.mjs]`: `argv[1]` is the test
  file's absolute path, and `execArgv` is empty. `NODE_TEST_CONTEXT` is `child-v8` there.
- The child the test starts has `argv[1]` = `<tmp>/test/child.mjs`, and it inherits `NODE_TEST_CONTEXT=child-v8`, so
  that variable cannot tell the test file's process from its children.
- The marker is therefore the one plan D14 names: `own_process` is true when the real path of `process.argv[1]` equals
  the real path of `STORY_TEST_FILE` (resolved from the process's working directory when the hook loads). The test
  file's process records true and the child records false (`story-test-exit.test.mjs`, "hook: each relative miss is
  one STORY_MODULE_LOG record").

### Node's module-not-found wordings (T052)

- ESM, static import that fails at load (TAP diagnostic lines of the file):
  `# Error [ERR_MODULE_NOT_FOUND]: Cannot find module '<tmp>/lib/new.mjs' imported from <tmp>/test/a.test.mjs`,
  followed by `#   code: 'ERR_MODULE_NOT_FOUND',` and `#   url: 'file://<tmp>/lib/new.mjs'`. Node names the resolved
  file (absolute), not the specifier; the hook's error carries the same file as `err.url`.
- ESM, a dynamic `import()` in a test body: the TAP YAML block has
  `error: "Cannot find module '<tmp>/lib/dyn-absent.mjs' imported from <tmp>/test/d.test.mjs"` and
  `code: 'ERR_MODULE_NOT_FOUND'`.
- A child's error echoed by the test appears in the same `Error [ERR_MODULE_NOT_FOUND]: Cannot find module ...
  imported from <tmp>/test/child.mjs` form.
- CommonJS `require('./lib/cjs-absent.js')`: `Cannot find module './lib/cjs-absent.js'` (the specifier as written),
  `Require stack:` and `code: 'MODULE_NOT_FOUND'`; the resolve hook sees it with code `MODULE_NOT_FOUND`, so it writes
  no `STORY_MODULE_LOG` record (FR-018 never counts it).
- `file:///…` and `/…` specifiers fail with `ERR_MODULE_NOT_FOUND` and are recorded like relative ones.

The runner matches each `Cannot find module '<path>' imported from <importer>` line with the file's hook records by
the resolved file and the importer; a line no record matches gives the file the signal `other`.

### vitest 4's import-error wording (T052)

Probe: `vitest run --project logic --reporter=json --outputFile=<tmp>/vt.json --reporter=<tmp>/rep.mjs` in
`packages/mission-shell` over three probe files: an extensionless import of a missing `../../src/core/zz-none`, a
`.js` import of a missing `../../src/core/zz-none.js`, and a file whose test starts an unhandled rejection
(`void Promise.reject(new Error('zz-unhandled'))`) and passes.

Result (JSON report):

- Both import files: `status: "failed"`, no assertion results, and `message` =
  `Cannot find module '../../src/core/zz-none' imported from <wt>/packages/mission-shell/test/logic/zzprobe-a.test.ts`
  (and the same with `zz-none.js` for the `.js` import): the specifier as written, the importer absolute and
  unquoted, as plan D14 recorded on 2026-12-21. The runner parses this form (and its unquoted-specifier variant).
- The unhandled-rejection file: `status: "passed"`; the report says `success: false`, `numFailedTests: 0`; vitest
  exits 1. Nothing in the report names the unhandled error.
- vite's `Failed to resolve import "<spec>" from "<importer>"` did not appear in the `logic` project (node
  environment) in these probes. The runner still parses it as a second form, with the importer resolved from the
  package directory (vite prints it relative to its working directory, which the runner sets to the package); every
  other wording of a relative miss in a file with no assertion results gets the signal `other`.

### svelte-check TS2307 wording (T052)

Probe: a type test in `packages/mission-shell/test/` importing `../src/core/zz-none.js`, `../src/core/zz-none2` and
the bare `zz-absent-pkg`, checked with the runner's flags and `--output machine-verbose`:

```text
<n> {"type":"ERROR","filename":"test/zzprobe.test.ts","start":{"line":0,"character":18},"end":{"line":0,"character":42},"message":"Cannot find module '../src/core/zz-none.js' or its corresponding type declarations.","code":2307}
<n> {"type":"ERROR","filename":"test/zzprobe.test.ts","start":{"line":1,"character":18},"end":{"line":1,"character":40},"message":"Cannot find module '../src/core/zz-none2' or its corresponding type declarations.","code":2307}
<n> {"type":"ERROR","filename":"test/zzprobe.test.ts","start":{"line":2,"character":14},"end":{"line":2,"character":29},"message":"Cannot find module 'zz-absent-pkg' or its corresponding type declarations.","code":2307}
<n> COMPLETED 730 FILES 3 ERRORS 0 WARNINGS 1 FILES_WITH_PROBLEMS
```

The specifier is as written for both relative forms; the runner records each relative one with the TypeScript
candidates of plan D14 (for example `packages/mission-shell/src/core/zz-none.js`, `.ts` and `.tsx`).

### Source of `logic.unhandled[]` (T052)

Choice: **a reporter module**, `tooling/speckit/bin/story-vitest-reporter.mjs`, passed as a second `--reporter`
after `--reporter=json`. vitest 4 calls its `onTestRunEnd(testModules, unhandledErrors, reason)`; in the probe above
it received one error, `{"message":"zz-unhandled","name":"Error","type":"Unhandled Rejection"}`, with reason
`failed`. The other source the plan names, the default reporter's "Unhandled Errors" section, does not exist in this
run: with `--reporter=json` the output is only `JSON report written to <tmp>/vt.json`. The reporter writes the
messages to the runner's temporary file (`STORY_VITEST_UNHANDLED`); the runner strips the worktree's path from them.
When no record is written (the reporter did not run), the runner fails closed with an `unhandled` entry saying so.

## Red evidence (T050)

`red.sh 5 phase` on the red commit `86b6274` (tests only, `base.sha` included): `"tests_only": true`, `"red": true`,
exit 1, recorded in `red-commits`; the full log is `red-phase.log`. Per file: `story-suites.test.mjs`,
`story-test-exit.test.mjs`, `story-test-fixtures.test.mjs` and `tdd-check.test.mjs` exit 1 (assertion failures);
contract, cargo and mission-shell exit 0. 89 tests fail, each for the missing behaviour:

- the 46 pure cases: `story-suites.mjs exports no moduleRed(base, scaffold, overlaid, existsAt)`;
- the runner cases: no `STORY_MODULE_LOG` record (`[]`), no per-file `files` in the node and contract entries, no
  `module_errors`, `problems` or reporter record, no `story-vitest-reporter.mjs`, and the vitest argument list
  without the reporter;
- the fixture and stub-runner `tdd-check` cases: `final_tests_on_base_counted` 2 with the phase 4 reason
  `node: gave 2 and no rule accepts it` (or the mission-shell tools' equivalent) where 1 or FR-018's own refusal is
  expected; the "runner's own tests" case of `tdd-check.test.mjs` fails because it runs the red runner tests.

Two earlier runs of `red.sh` on unpushed versions of the red commit were not kept: the first gave exit 2 because a
test title containing a module-error code made the runner read `story-suites.test.mjs` as unusable (title renamed),
and the second left the three no-scaffold fixtures passing (today's `countBase` already refuses without a scaffold);
they now assert FR-018's own refusal naming the file.

## Checks on the implementation (T054)

On the green commit `be8aa62`:

- `pnpm test:scripts`: 1011 tests, 1011 pass (97 s).
- `pnpm test:story-flow`: 63 tests, 63 pass, none skipped (478 s). The D14 fixtures take 2 to 5 s each for the Node
  and O5 cases and 15 to 23 s each for the mission-shell cases (real svelte-check and vitest, four worktrees per
  `tdd-check`).
- `node tooling/speckit/bin/sync-check.mjs`: in sync (the installed `tdd-check.sh` copied byte-identically; the
  extension version bump is deferred to landing, R1-05).
- Quickstart step 5 (scratch repository): a range that changes only `packages/mission-shell/src/a.ts` prints
  `{"suites":["mission-shell"],"uncovered":[],"svelte_only":[],"shared":[]}`; step 8: a range that changes only a
  `gates/plants/**` file prints `{"suites":["node"],"uncovered":[],"svelte_only":[],"shared":[]}`.

## Quickstart end to end and final measurements (T054)

Quickstart step 4 on `be8aa62` (a fresh worktree of HEAD made by `story_run_tests_at`, setup, then every suite with
the main checkout's runner) gave exit 0, but its log lost the node suite's last verdicts and its `ran` and `exit`
lines: the per-file classification ended with `process.exit()`, which drops stdout still pending on the pipe to the
redactor. Fixed test-first in `e1da5c2` (the new slow-pipe test in `story-test-exit.test.mjs` failed on `be8aa62`).

On `e1da5c2`:

- Quickstart step 4: exit 0 in 655 s, run set `node contract cargo mission-shell`; `node: ran 50 of 50 files`, every
  file exit 0 (`story-test-worktree.test.mjs` and `story-test-fixtures.test.mjs`, the `test:story-flow` files,
  among them), `contract: ran 14 of 14 files`, `cargo: exit 0`, `mission-shell: exit 0`; no SKIPPED file.
- `pnpm test:scripts`: 1012 tests, 1012 pass.
- Step 9 timing in a fresh worktree of HEAD: setup (`story-setup.sh`, offline install and `cargo fetch`) 2.8 s;
  `STORY_TEST_ONLY=mission-shell` with the new reporter 6.5 s, exit 0.
- Step 10: `node tooling/speckit/bin/sync-check.mjs` in sync.
- Steps 1 to 3 and 5 to 8 as above; step 6's fixtures are among the 63 `test:story-flow` tests that pass.

The other two inline mappings of the runner (`CARGO_MAP`, `MS_MAP`, phases 2 and 4) also end with `process.exit()`.
`MS_MAP` prints only short verdict lines; `CARGO_MAP` prints the compiler messages and cargo's test output, which
stayed whole in both step 4 runs (about 400 lines). Neither is changed here.
