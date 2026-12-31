# Phase 1 evidence: mission-shell runs on the svelte the compiler targets

Tested candidate: 1378b212ac1fd16b22a512bc145c2d910c4787a2 (`fix(mission-shell): phase 1 — align svelte peer pin
with the workspace pin`). Toolchain: pnpm 11.18.0 (the `packageManager` pin), vitest 4.1.11, Playwright 1.62.1.

## Red (T001)

Red commit: f1d5d0a (tests only; `red.sh 1 phase` reported `tests_only: true`, `red: true`, `recorded: true`, exit 1).
In `red-phase.log`, `test/logic/svelte-pin.test.ts` fails three tests because the pin is wrong, not because of a
load or setup error:

- peer pin equals the root pin: `expected '5.57.1' to be '5.60.2'`;
- `packages/mission-shell` importer specifier: `expected '5.57.1' to be '5.60.2'`;
- svelte keys of `packages`: `expected [ 'svelte@5.57.1', 'svelte@5.60.2' ] to deeply equal [ 'svelte@5.60.2' ]`.

The `apps/storybook` guard passes, as planned.

## Green (T002)

`peerDependencies.svelte` 5.57.1 to 5.60.2, then `pnpm install` (age gate on, no bypass flag; it printed "Lockfile
passes supply-chain policies", `Packages: -4`). The lockfile diff:

- the `packages/mission-shell` importer: `specifier`/`version` 5.57.1 to 5.60.2;
- removed: `svelte@5.57.1` (package and snapshot), and the entries only it used: `devalue@5.9.4`
  (package and snapshot), `esrap@2.4.0` (package and snapshot), and the snapshot
  `@sveltejs/acorn-typescript@1.0.13(acorn@8.18.0)`.

Nothing is added and no other package changes version. `svelte@5.60.2`, `devalue@6.0.4`, `esrap@2.4.2` and
`@sveltejs/acorn-typescript@1.0.13(acorn@8.19.0)` were already locked. No exception entry, no
`minimumReleaseAgeExclude`, no stand-in package. Once installed, mission-shell resolves `svelte/package.json` to
5.60.2, and its `exports` include `./internal/init-operations`.

## Checks on the candidate (T003)

| Command | Result |
|---|---|
| `pnpm install --frozen-lockfile` | exit 0 ("Already up to date") |
| `pnpm --filter @moes-media/mission-shell typecheck` | exit 0: `svelte-check found 0 errors and 0 warnings` |
| `pnpm --filter @moes-media/mission-shell test:logic` | exit 0: 19 files, 425 tests passed (svelte-pin included) |
| `pnpm --filter @moes-media/mission-shell exec vitest run --project unit` | browser started; no `init-operations` error; see below |

### `unit` project

Local browser start: Playwright 1.62.1 expects Chromium build 1234, and only build 1243 is cached in the sandbox's
browser directory. The first run failed before any test with `browserType.launch: Executable doesn't exist`, which
is an environment cause, not this defect. Following lane 032's probe, a per-run browser directory in the scratch area
(never committed; no config or CI change) linked `chromium-1234` and `chromium_headless_shell-1234` to the cached
1243 builds. With it set as `PLAYWRIGHT_BROWSERS_PATH`, Chromium started.

Whole-project run: Chromium started and the run reported **no** `Missing "./internal/init-operations" specifier in
"svelte" package` error and no unhandled error (0 matches for `init-operations`). It listed 11 shell files with 0
tests (import failures) and then stalled until the local 600 s timeout (exit 124). Because of that stall, each file
was also run on its own (`vitest run --project unit <file>`, 120 s timeout each). Every file finished, and no file
reported an `init-operations` or unhandled error:

| File | Exit | Result |
|---|---|---|
| `test/fixture-client.test.ts` | 0 | 39 passed |
| `test/package.test.ts` | 0 | 2 passed (includes CODE-BOUNDARY-004) |
| `test/port-coverage.test.ts` | 0 | 19 passed |
| `test/shell/bind-intents.test.ts` | 0 | 16 passed |
| `test/stream.test.ts` | 0 | 5 passed |
| `test/binding.test.ts` | 1 | import failed: stale `@spec-kitty/*` only (out of scope) |
| `test/shell/banners.test.ts` | 1 | import failed: stale `@spec-kitty/*` only (out of scope) |
| `test/shell/copy.test.ts` | 1 | import failed: stale `@spec-kitty/*` only (out of scope) |
| `test/shell/entry.test.ts` | 1 | import failed: stale `@spec-kitty/*` only (out of scope) |
| `test/shell/intents.test.ts` | 1 | import failed: stale `@spec-kitty/*` only (out of scope) |
| `test/shell/latency.test.ts` | 1 | import failed: stale `@spec-kitty/*` only (out of scope) |
| `test/shell/modes.test.ts` | 1 | import failed: stale `@spec-kitty/*` only (out of scope) |
| `test/shell/mount.test.ts` | 1 | import failed: stale `@spec-kitty/*` only (out of scope) |
| `test/shell/props.test.ts` | 1 | import failed: stale `@spec-kitty/*` only (out of scope) |
| `test/shell/refresh.test.ts` | 1 | import failed: stale `@spec-kitty/*` only (out of scope) |
| `test/shell/routing.test.ts` | 1 | import failed: stale `@spec-kitty/*` only (out of scope) |
| `test/shell/surrogates.test.ts` | 1 | import failed: stale `@spec-kitty/*` only (out of scope) |

For each of the 12 failing files, every vite `Failed to resolve import` line names a `@spec-kitty/*` specifier (0
others): `@spec-kitty/elements`, `@spec-kitty/styles/breadcrumbs/sk-breadcrumbs.css?inline` and
`@spec-kitty/styles/progress/sk-progress.css?inline`, all imported through `packages/mission-ui/src`. Each fails as
`Failed to import test file ... Failed to fetch dynamically imported module`. Mission 031 removes these imports, so
they are out of scope here. The whole-project stall happens alongside these import failures; it is recorded here
and not investigated (out of scope; enabling `unit` in CI is #69).

Not done: a before/after `unit` run on the red commit (that would mean reinstalling the old lockfile). The defect's
absence rests on the run above and on the resolved svelte now exporting `./internal/init-operations`.
