# Data model: Mission-shell follow-ups

Types only; no persisted data.

## ShellOptions (src/ui/options.ts, public)

| Field | Type | Required |
|---|---|---|
| `client` | `MissionStatusClient \| null` | yes |
| `host` | `ShellHost` | no |
| `mode` | `ShellMode` | yes |
| `route` | `string` | no |
| `scheduler` | `ShellScheduler` | no |
| `clock` | `() => Date` | no |
| `copy` | `ShellCopyOverrides` | no |

Invariant: equal to `Omit<ShellControllerOptions, 'afterRender'>` in both directions
(`expectTypeOf<ShellOptions>().toEqualTypeOf<Omit<ShellControllerOptions, 'afterRender'>>()`), so a member added to or
removed from either side fails `svelte-check` (research R2). Declared, not derived by `Omit`: verified by review.

## MountedShell (src/ui/mount.ts, now exported from `./shell`)

`setRoute(route: string): void`, `setClient(client: MissionStatusClient | null, route?: string): void`,
`setCopy(copy: ShellCopyOverrides): void`, `destroy(): void`.

## ShellHost.routeChanged (src/core/host.ts, public, additive)

`routeChanged?(route: string, change?: { readonly replace: boolean }): void`. The shell always passes `change`;
a host may ignore it. Values per call site: spec US4 scenario 1 and research R9 (`navigate` re-selecting the
current destination passes `true`).

`safeRouteChanged(host, route, replace: boolean)` (internal): `replace` is required; every caller passes it.

## Banner episode (controller state, internal)

| State | Enters when | Leaves when | Effect |
|---|---|---|---|
| none | initial; condition leaves {`service-missing`, `contract-mismatch`}; `detach()` (`setClient`, `destroy`) | — | banner body uses `dataLoaded(input)` (non-degraded conditions do not use it) |
| open `{ dataLoaded }` | condition is in the set while none: in `attach()` for a client already degraded, or on a condition change | condition leaves the set; `detach()` | `bannerCopy(condition, overrides, episode.dataLoaded)` |

The episode is per-client state. Transitions are evaluated where the condition can change (`attach()` after the
presenter is created, the presenter's `onChange` path, `onState`), before `emit()`; never in `build()`, which stays
free of state changes (research R5).

`SnapshotInput` gains `bannerDataLoaded?: boolean` (the latched flag; absent means "compute from data").

## ChromeSnapshot (snapshot.ts)

`status` and `errorMessage` now include the degraded rule (research R4); the view derives nothing.
