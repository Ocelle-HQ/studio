# Phase 3 review round 2, fixes

Operator round at landing (stale `routeChanged` docs). All three findings are documentation or a doc comment with no
behaviour change, so no red test applies (fix procedure step 3, non-behavioural findings).

Tested candidate: `34acab71febd745979cfc6f2e7995de6feae1b59`. Checks run on it, all passing: `pnpm --filter
@moes-media/mission-shell typecheck` (svelte-check, 0 errors, 0 warnings), `eslint --max-warnings 0` on
`packages/mission-shell/src/core/routes.ts`, `pnpm hygiene` (0 findings), `pnpm --filter @moes-media/mission-shell
test:logic` (18 files, 421 tests passed).

| ID | Resolution | Red test | Where |
| --- | --- | --- | --- |
| OP-01 | fixed | none (docs only) | `kitty-specs/mission-shell-01M50D2J/quickstart.md:19`: the mount example now reads `routeChanged: (route, change) => { /* change?.replace ? replace the host's history entry : push one */ }`, the same line as the README mount example. |
| OP-02 | fixed | none (docs only) | `kitty-specs/mission-shell-01M50D2J/data-model.md:206`: the `ShellHost` row gives `(route, change?: { readonly replace: boolean }) => void`, states `replace` is `false` for a shell-made navigation to another destination and `true` for a re-selection, a non-canonical or coerced `setRoute`, `setClient(client, route)` or `mountShell` route, the `setClient(client)` default route and Refresh, and that one-parameter implementations stay valid, consistent with `contracts/shell-api.md` and `specs/009-mission-shell-follow-ups/contracts/shell-surface.md`. |
| OP-03 | fixed | none (comment only) | `packages/mission-shell/src/core/routes.ts:171`: the `normaliseRoute` JSDoc now says the controller fires `routeChanged(route, { replace: true })`; comment rewrapped to the line limit, no code change. |
