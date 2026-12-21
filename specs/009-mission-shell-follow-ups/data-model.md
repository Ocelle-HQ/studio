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

Invariant: assignable to `Omit<ShellControllerOptions, 'afterRender'>` (type test).

## MountedShell (src/ui/mount.ts, now exported from `./shell`)

`setRoute(route: string): void`, `setClient(client: MissionStatusClient | null, route?: string): void`,
`setCopy(copy: ShellCopyOverrides): void`, `destroy(): void`.

## ShellHost.routeChanged (src/core/host.ts, public, additive)

`routeChanged?(route: string, change?: { readonly replace: boolean }): void`. The shell always passes `change`;
a host may ignore it. Values per call site: research R9.

## Banner episode (controller state, internal)

| State | Enters when | Leaves when | Effect |
|---|---|---|---|
| none | initial; condition leaves {`service-missing`, `contract-mismatch`} | — | banner body uses `dataLoaded(input)` (non-degraded conditions do not use it) |
| open `{ dataLoaded }` | condition enters the set while none | condition leaves the set | `bannerCopy(condition, overrides, episode.dataLoaded)` |

`SnapshotInput` gains `bannerDataLoaded?: boolean` (the latched flag; absent means "compute from data").

## ChromeSnapshot (snapshot.ts)

`status` and `errorMessage` now include the degraded rule (research R4); the view derives nothing.
