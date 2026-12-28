---
phase: 3
round: 1
reviewer: reviewer-renata
verdict: approved
base: 7dc5335344dcc2b33ff43b346ece9ac9e2c1133b
head: 66279930c1176296a3450143d7b2ed6acf3ebdd9
tdd_check: pass
lenses: [a11y, docs-hygiene, svelte]
---

# Phase 3 review, round 1

Lenses from `node tooling/speckit/bin/review-plan.mjs phase 3` (exit 0): `a11y`, `docs-hygiene`, `svelte` (class
`feature`; areas `frontend` and `ci-perf` dropped by the tool for this phase). No `lenses=` input.
`tooling/speckit/bin/architecture-check.sh required` prints `{"applicable":false}`, so no Architect Andy receipt is
bound.

The recorded `tdd-check.json` named head `c26d54e`, not HEAD (`6627993`, which adds only the check evidence), so this
review re-ran `.specify/extensions/story/scripts/tdd-check.sh 3` on HEAD: `pass`, no problems. The refreshed
`tdd-check.json` and `check-*.log` files are committed with this round.

## Findings

| ID | Severity | Category | Lens | Where | Finding | Required change |
|----|----------|----------|------|-------|---------|-----------------|
| R1-01 | note | docs-hygiene | docs-hygiene | kitty-specs/mission-shell-01M50D2J/quickstart.md:19; kitty-specs/mission-shell-01M50D2J/data-model.md:206; packages/mission-shell/src/core/routes.ts:171 | Three passages outside the ones research R9 names still describe the old one-argument `routeChanged`: the quickstart mount example `(route) => { /* push to the host's history */ }` (it tells a host to always push), the data-model row `(route) => void`, and the `normaliseRoute` JSDoc `routeChanged(route)`. US4 scenario 3 and T027 require only the README and `shell-api.md`, which are updated, so this does not block the phase. | Optional: update them in phase 4 (docs) or record them as historical mission records. |

No blocking findings.

## Contract fidelity

- **FR-009 / US4 scenario 1, signature.** `packages/mission-shell/src/core/host.ts:33` declares
  `routeChanged?(route: string, change?: { readonly replace: boolean }): void`, as research R9 and the data model say.
  The type test (`route-changed.test.ts:138-141`) pins both the optional readonly parameter and the fact that a
  one-parameter host is still a `ShellHost`. `safeRouteChanged` (`host.ts:79-85`) takes `replace` as a required
  parameter and always passes `{ replace }`. The throw/rejection guard is unchanged (spec Edge Cases). In a
  disposable worktree I removed the third argument at the initial-mount call site, and `svelte-check` rejected it
  (`828:58 Expected 3 arguments, but got 2`). So no call site can drop `replace` without failing the `mission-shell`
  gate.
- **Call sites against the US4 table** (`shell-controller.ts`):
  - `navigate` (`:562-566`) passes `same`, the value `show` returns. `show` computes it as
    `formatRoute(destination) === formatRoute(next)` (`:542`) after coercion, and the same flag drives the
    re-selection re-read (`:551`). So "re-selection" means exactly what the spec says, "the canonical route is
    unchanged". This includes a navigation that the null-client or dashboard coercion turns into the screen already
    shown, which correctly announces the unchanged route as a replace. `show` returns `false` when destroyed, but
    `navigate` returns before calling it in that case, so that value is never announced.
  - The `setRoute` normalisation (`:575`), `setClient` with both branches in one call (`:755`), Refresh (`:772`, call
    left after `explicitRefresh`, timing unchanged per SPEC-2-01) and the initial mount (`:828`) pass `true`.
  - `grep` finds no other `safeRouteChanged` or `host.routeChanged` call in `src/`.
- **US4 scenario 2.** Refresh passes a literal `true`; the Refresh test refreshes twice and asserts both calls are
  `{ replace: true }`.
- **US4 scenario 3, docs.** `README.md:60` (mount example chooses from `change?.replace`), `:113-128` (the two
  host-side heuristics are replaced by the table) and `:174` (Host interface row), and `shell-api.md:38-50`
  (signature and every call site with its value, `studio#30` for the issue reference). The README Refresh row says
  "Refresh has been requested", where the spec table says "Refresh completes". The README wording matches the
  actual call timing (right after the request, research R9), so it is accurate.
- **Scope.** The changed files are the ones listed in the phase's Touches plus the phase evidence and the ticks for
  T021-T028 in `tasks.md`. Nothing outside the phase changed.

## Test quality

- `route-changed.test.ts` has one case per row of US4 scenario 1, including the re-selection row (same route,
  `{ replace: true }`). It also covers the intent path (`sk-navigate`), two `setRoute` normalisations, the dashboard
  coercion, Refresh on `artifacts` and `ops`, and the initial mount. Every case asserts the full `(route, change)`
  call list with `toEqual`, so an extra or missing call fails too. There are no conditional assertions and no
  skip/only, and every assertion is on the unit's calls to the fake host, not on a mock's own setup. In the
  one-parameter host case, the `vi.fn` is the host, the system's output, and the test asserts both what the host saw
  and the arguments it received.
- The red log (`red-phase.log`, commit `d8f6809`) fails 11 cases. Each fails on the missing `change`, for example
  `expected [ [ '/ops', undefined ] ] to deeply equal [ [ '/ops', { replace: false } ] ]`, and none fails on setup.
  The type case is red only in `typecheck` (TS2344, recorded in `evidence.md`). That is consistent with
  `expectTypeOf` being inert at run time.
- `git diff d8f6809..HEAD -- packages/mission-shell/test` is empty, so no test was changed after its red commit.
- `host.test.ts:115,120,124` gain an explicit `false`, and the `:124` assertion stays on the route alone, as T023
  asks.
- My own mutations, in a disposable worktree on HEAD with `vitest run --project logic test/logic/route-changed.test.ts`.
  Every one fails:

  | Mutation | Failed cases |
  |---|---|
  | `navigate` `same` → `!same` | 4 |
  | `navigate` `same` → `false` (re-selection broken) | 1 |
  | `navigate` `same` → `true` | 3 |
  | `setRoute` `true` → `false` | 2 |
  | `setClient` `true` → `false` | 2 |
  | Refresh `true` → `false` | 2 |
  | initial mount `true` → `false` | 1 |
  | `safeRouteChanged` drops `{ replace }` | 11 |

  This meets SC-002 for the `replace` value at every call site.

## Checks run

All on candidate `66279930c1176296a3450143d7b2ed6acf3ebdd9`. The only uncommitted changes were the refreshed
tdd-check evidence under `reviews/phase-3/`.

| Command | Result |
|---|---|
| `.specify/extensions/story/scripts/tdd-check.sh 3` | pass, no problems (red `d8f6809` exit 1, final tests on base exit 1, head exit 0) |
| `pnpm --filter @moes-media/mission-shell typecheck` | exit 0, svelte-check 0 errors 0 warnings |
| `pnpm --filter @moes-media/mission-shell test:logic` | exit 0, 415 tests passed |
| `pnpm lint` | exit 0 |
| `pnpm lint:styles` | exit 0 |
| `pnpm lint:no-io` | exit 0 |
| `pnpm lint:data-driven` | exit 0 |
| `npm run hygiene` | exit 0, sync-check in sync, 0 findings |

Not run: the browser or shell vitest projects (`test/shell/*`). They are not part of the active `mission-shell` gate
(`typecheck && test:logic` in `.github/workflows/ci.yml`). This review does not claim them. The phase changes no
Svelte component and no rendered output, so the `a11y` lens finds nothing to check (no keyboard path, focus or ARIA
change). The `svelte` lens: no I/O was added to the shell, the host is reached only through the `safe*` wrappers, and
svelte-check is clean.

## Earlier findings

None. This is round 1.
