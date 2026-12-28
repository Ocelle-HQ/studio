# Phase 3 evidence: routeChanged replace

Supplementary record (tasks.md T024, T028). The red evidence proper is `red-commits` and `red-phase.log`, written by
`red.sh`.

## T024: the gate at the red commit

Red commit `d8f6809`. `red.sh 3 phase` reports `"tests_only":true`, `"red":true`, `"recorded":true`.

`pnpm --filter @moes-media/mission-shell typecheck` at the red commit exits 1: `svelte-check found 7 errors and 0
warnings in 2 files`. They are all the missing signature:

```text
host.test.ts:115/120/124  TS2554 Expected 2 arguments, but got 3.          (safeRouteChanged with an explicit replace)
route-changed.test.ts:25  TS2322 '(r, change) => undefined' is not assignable to '(route: string) => void'
route-changed.test.ts:25  TS7006 Parameter 'r' / 'change' implicitly has an 'any' type (no contextual second parameter)
route-changed.test.ts:141 TS2344 parameter(1) of routeChanged is not '{ readonly replace: boolean } | undefined'
```

`pnpm --filter @moes-media/mission-shell test:logic` at the red commit exits 1: 18 files, 415 tests, 11 failed, 404
passed. Every failure is the missing `change` argument (the route is right, the second element is `undefined`), with
no syntax, import or setup error. There is one failure per call site, and the re-selection row is among them:

```text
FAIL route-changed.test.ts > navigate to another destination is a push: { replace: false }
FAIL route-changed.test.ts > a navigation intent to another destination is a push: { replace: false }
FAIL route-changed.test.ts > navigate re-selecting the current destination is a replace with the same route: { replace: true }
FAIL route-changed.test.ts > setRoute with a non-canonical route announces the canonical form as a replace
FAIL route-changed.test.ts > setRoute coerced by the dashboard (/projects) is a replace
FAIL route-changed.test.ts > setClient with a non-canonical route is a replace
FAIL route-changed.test.ts > setClient without a route, moving the host screen to the default, is a replace
FAIL route-changed.test.ts > Refresh on artifacts is a replace (US4 scenario 2: never anything but true)
FAIL route-changed.test.ts > Refresh on ops is a replace (US4 scenario 2: never anything but true)
FAIL route-changed.test.ts > initial mount with a non-canonical route option is a replace
FAIL route-changed.test.ts > a one-parameter routeChanged is a valid ShellHost member and still receives the canonical route
  e.g. expected [ [ '/ops', undefined ] ] to deeply equal [ [ '/ops', { replace: true } ] ]
```

The `types:` case of `route-changed.test.ts` holds only `expectTypeOf` checks. Vitest treats them as inert at run time,
so it passes there. Its red is the TS2344 above, from `typecheck`, which covers `test/**`. The `host.test.ts` changes
(T023) are red only in `typecheck` (TS2554). At run time the extra argument is ignored.

## T028: gate and mutations

On the phase commit: `pnpm --filter @moes-media/mission-shell typecheck` (0 errors, 0 warnings),
`pnpm --filter @moes-media/mission-shell test:logic` (18 files, 415 tests passed), `pnpm lint` (exit 0),
`pnpm lint:styles` (exit 0). `node scripts/check-hygiene.mjs`: 0 findings.

Each call site's `replace` was flipped once in `src/controller/shell-controller.ts`, then
`vitest run --project logic test/logic/route-changed.test.ts` was run and the source restored. Every flip fails:

| Mutation | Result | Failing cases |
|---|---|---|
| `navigate` to another destination: `same` → `true` | exit 1, 3 failed | navigate push; navigation intent push; one-parameter host |
| `navigate` re-selection: `same` → `false` | exit 1, 1 failed | navigate re-selecting the current destination |
| `setRoute` normalise: `true` → `false` | exit 1, 2 failed | setRoute non-canonical; setRoute coerced on the dashboard |
| `setClient` (one call, both branches): `true` → `false` | exit 1, 2 failed | setClient with a non-canonical route; setClient without a route |
| Refresh: `true` → `false` | exit 1, 2 failed | Refresh on artifacts; Refresh on ops |
| initial mount: `true` → `false` | exit 1, 1 failed | initial mount with a non-canonical route |

`safeRouteChanged` takes `replace` as a required parameter, so `typecheck` rejects a call site that drops it.
