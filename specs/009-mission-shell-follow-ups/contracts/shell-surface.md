# Contract: `@moes-media/mission-shell/shell` after this mission

Additive changes only. Runtime exports unchanged: `MissionShell`, `mountShell`, `formatRoute`, `parseRoute`.

| Export | Kind | Change |
|---|---|---|
| `ShellOptions` | type | now a declared interface with exactly `client`, `host`, `mode`, `route`, `scheduler`, `clock`, `copy` (same types as before) |
| `MountedShell` | type | newly exported (was internal) |
| `ShellHost` | type | `routeChanged?(route, change?: { readonly replace: boolean })`; one-parameter implementations stay valid |
| `Destination`, `ShellMode`, `ShellScheduler`, `ShellCopyOverrides` | types | unchanged |

Behaviour:

- `routeChanged` `replace` values: navigate `false`; setRoute normalise, setClient (given or default route), Refresh,
  initial mount `true`.
- Degraded banner (CP-1 A2): the with-data or without-data body is chosen when the degraded episode starts and kept
  until the condition leaves `service-missing` / `contract-mismatch`.
- Chrome: while `service-missing` or `contract-mismatch` is shown, the chrome shows no error (CP-1 A1), now computed in
  the snapshot.
- `openExternalLink`: residual risks documented (research R11); obligations unchanged.
