# Data model: Dashboard host (017)

## Server side (Rust, `studio-dashboard`)

### Config

| Field | Type | Rule |
|---|---|---|
| `project_root` | path | required; must exist and be a directory, else exit 2 with a message naming `--project-root` (FR-001) |
| `port` | `u16` | default `6280`; `0` = OS choice; in use → exit 1 naming the port |
| `web_root` | path | default `web` next to the executable; missing → bundle paths answer the missing-bundle `404` (D-08) |
| `read_limits` | `ReadLimits { body_cap, deadline }` | library field, defaults 16 MiB and 30 s; no command-line option (D-05) |
| `header_read_timeout` | duration | library field, default 10 s; no command-line option (D-20) |

No address field exists (FR-002). Unknown options exit 2.

### RequestClass (route.rs)

`Bundle(path)` · `Status` · `Read { operation_id }` · `Stream` · `NoMatch`. Decided after the Host, Origin and fetch
metadata checks; `NoMatch` and a non-`GET` method are answered locally (contracts/proxy-adapter.md §2). The fetch
metadata rule reads the class only for its bundle-navigation exception.

### ServerState

| Field | Meaning |
|---|---|
| `bound_port` | the listening port; used by the Host and Origin allowlists |
| `core` | `CoreSource`: `Real` (a real `studio_core::Core`, always compiled), or, with the `test-seams` feature only, `Scripted(ScriptedCore)` (D-16) |
| `status` | `watch` of the latest `HostStatus`, published by the status pump (below) |
| `platform` | `Platform { macos: bool }`, always compiled; `serve` uses `Platform::default()` (`cfg!(target_os = "macos")`), only `serve_with_seams` takes another (D-16) |
| `shutdown` | `watch` that every relay and status stream selects on (D-20) |

`HostStatus` = the `StatusMessage` plus `ready: Option<(ServiceEndpoint, u64)>`, the ready endpoint and its
`CoreStatus.generation` (present only when the core is ready). A request uses the pair current when it arrives; the
`/events` relay ends when the watched generation differs from the one it opened on (D-05).

### Status pump

Reads the core's `Subscription` (initial status, then every transition from a `broadcast` of capacity 64) and
publishes `HostStatus`. On `Lagged`: re-read `core.status()` and publish it. On `Closed`: publish host stop. If the
pump task ends unexpectedly the server publishes degraded `supervisor-panicked` (D-20).

### StatusMessage (contracts/status-stream.md)

| Field | Type | From |
|---|---|---|
| `state` | `"connecting" \| "connected" \| "reconnecting" \| "degraded: service-missing" \| "degraded: contract-mismatch" \| null` | rules below; `null` only for host stop |
| `cause` | `"not-found" \| "cannot-execute" \| "crashing" \| "contract-mismatch" \| "pin-unreadable" \| "supervisor-panicked" \| null` | `DegradedReason` / `MissingReason` when `state` is degraded, else `null` |
| `macos` | `bool` | `platform.macos` |
| `generation` | `u64` | `CoreStatus.generation` |

Mapping (FR-009 table):

| Core status | `state` | `cause` |
|---|---|---|
| `Stopped`, `ServiceMissing(NotFound)` | `degraded: service-missing` | `not-found` |
| `Stopped`, `ServiceMissing(CannotExecute)` | `degraded: service-missing` | `cannot-execute` |
| `Stopped`, `ServiceMissing(Crashing)` | `degraded: service-missing` | `crashing` |
| `Stopped`, `ContractMismatch(PinUnreadable)` (006's `Actual::PinUnreadable`) | `degraded: contract-mismatch` | `pin-unreadable` |
| `Stopped`, any other `ContractMismatch(_)` | `degraded: contract-mismatch` | `contract-mismatch` |
| `Stopped`, `SupervisorPanicked` | `degraded: service-missing` | `supervisor-panicked` |
| `Stopped`, any future `#[non_exhaustive]` reason | `degraded: service-missing` | `null` (the shell's default degraded copy) |
| any other status the hint maps | `connection_state_hint(&status)` | `null` |
| any other status the hint does not map (a future supervision state) | `reconnecting` if the core has left its initial start, else `connecting` | `null` |
| host stop (shutdown or pump `Closed`) | `null` | `null` |

The server maps degraded and unknown statuses itself, independently of `connection_state_hint` (which returns `None`
for host stop and for every unmapped combination), so `state: null` means host stop and nothing else.
`status-messages.json` has a case for each row.

### Local answer

`{ status, marker: "refused" | "not-found" | "degraded" | "transport", problem: { type, status, title, cause? } }`,
always `application/problem+json` with `X-Studio-Dashboard: <marker>`. `cause` only on `degraded`. Not-ready answers
(`degraded`, and `transport` while not ready or stopping) also carry `X-Studio-Generation: <n>`.

## Browser side (TypeScript, `@ocelle/studio-dashboard-web`)

### SharedStream (streams.ts)

| Field | Meaning |
|---|---|
| `key` | `missionId ?? ''` (empty and absent are the one unscoped scope) |
| `listeners` | set of `(change) => void` |
| `startCursor` | cursor of the first listener (mission scope only) |
| `resumeCursor` | `startCursor`, then the `id` of each delivered event; `null` after `log-truncated` (port rule) |
| `delivered` | whether the stream has delivered any event since it was opened (kept across reconnects) |
| `generation` | `X-Studio-Generation` of the current connection's `200`, or `null` while not connected |
| `phase` | `opening` → `open` → (`backoff` \| `waiting`) → `opening` … → `refused` \| `closed` |
| `retry` | backoff state (D-06) |

Transitions (outcomes per contracts/proxy-adapter.md §4): first listener → `opening`; `200` → `open`, record
`generation`, and if this is a reconnect deliver one `resync` to every listener before further events; frame →
deliver, update `resumeCursor` and `delivered`; end, transport failure, malformed frame, or a status message with a
greater generation than `generation` → `backoff` (triggers while already `backoff`/`waiting`/`opening` are no-ops);
local not-ready answer with generation `g` → `waiting` until the adapter's latest status is `connected` with
`generation >= g` (checked at once and on each status message), then `opening`; reconnect sends `streamCursor =
resumeCursor` (omitted when `null`); declared refusal with a problem body → one `refused` per listener → `refused` (no
retry); last listener leaves → abort → `closed`.

Join rule (D-07): a listener joining a non-`closed`, non-`refused` stream with cursor `c` gets later events only if
`c` is absent, or `!delivered && c === startCursor`, or `delivered && resumeCursor !== null && c === resumeCursor`;
otherwise one `resync` first.

### ConnectionReducer (connection.ts)

Inputs: status messages, status-stream lost/restored, shared-stream retrying/recovered. State: `ConnectionState`,
starting `connecting`. Rules (FR-014): a degraded hint wins; else if the status stream is lost after first contact or
any shared stream is retrying while the core is ready → `reconnecting`; else the hint. `null` hint (host stop) → keep
the previous state until the stream ends (then `reconnecting`). Only changes are emitted. `refused` changes do not
touch it.

### Copy (copy.ts)

`copyFor(cause, macos): ShellCopyOverrides` — `serviceMissing` text for the four service-missing causes (five rows
with the macOS variant: macOS text when `cause === 'not-found' && macos`), `contractMismatch` text for `contract-mismatch` and for `pin-unreadable`
(each its own text), and no override for `null` (contracts/degraded-copy.md).

### Host (host.ts)

`createHost({ window, navigator, document, onRouteChanged }): ShellHost` with `routeChanged`, `openExternalLink`,
`copyText` and `onWindowRefocus` (research D-19). `openExternalLink` opens an allowed link in a new tab with no
confirmation step and never navigates the dashboard's own window (operator decision L1).
