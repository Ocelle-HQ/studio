# Data model: Dashboard host (017)

## Server side (Rust, `studio-dashboard`)

### Config

| Field | Type | Rule |
|---|---|---|
| `project_root` | path | required; must exist and be a directory, else exit 2 with a message naming it (FR-001) |
| `port` | `u16` | default `6280`; `0` = OS choice; in use → exit 1 naming the port |
| `web_root` | path | default `web` next to the executable; missing → `/` answers a local 404 page (D-08) |

No address field exists (FR-002). Unknown options exit 2.

### RequestClass (route.rs)

`Bundle(path)` · `Status` · `Read { operation_id }` · `Stream` · `NoMatch`. Decided after the Host and Origin checks;
`NoMatch` and a non-`GET` method are answered locally (contracts/proxy-adapter.md §2).

### ServerState

| Field | Meaning |
|---|---|
| `bound_port` | the listening port; used by the Host and Origin allowlists |
| `core` | `CoreSource` (real `studio_core::Core`, or scripted in tests, D-16) |
| `status` | `watch` of the latest `StatusMessage`, updated from the core's `Subscription` (initial + every transition) |
| `platform` | `{ macos: bool }` |

The ready endpoint is re-read from the latest status on every transition (FR-009); a request uses the endpoint and
generation current when it arrives.

### StatusMessage (contracts/status-stream.md)

| Field | Type | From |
|---|---|---|
| `state` | `"connecting" \| "connected" \| "reconnecting" \| "degraded: service-missing" \| "degraded: contract-mismatch" \| null` | `connection_state_hint(&status)` (`null` = host stop) |
| `cause` | `"not-found" \| "cannot-execute" \| "crashing" \| "contract-mismatch" \| "supervisor-panicked" \| null` | `DegradedReason` / `MissingReason` when `state` is degraded, else `null` |
| `macos` | `bool` | `platform.macos` |
| `generation` | `u64` | `CoreStatus.generation` |

Mapping (FR-009 table): `ServiceMissing(NotFound)` → `not-found`; `ServiceMissing(CannotExecute)` →
`cannot-execute`; `ServiceMissing(Crashing)` → `crashing`; `ContractMismatch(_)` → `contract-mismatch`;
`SupervisorPanicked` → `supervisor-panicked`; any future `#[non_exhaustive]` variant → cause `null` with the hint's state (the shell's default
degraded copy).

### Local answer

`{ status, marker: "refused" | "not-found" | "degraded" | "transport", problem: { type, status, title, cause? } }`,
always `application/problem+json` with `X-Studio-Dashboard: <marker>`. `cause` only on `degraded`.

## Browser side (TypeScript, `@ocelle/studio-dashboard-web`)

### SharedStream (streams.ts)

| Field | Meaning |
|---|---|
| `key` | `missionId ?? ''` (empty and absent are the one unscoped scope) |
| `listeners` | set of `(change) => void` |
| `startCursor` | cursor of the first listener (mission scope only) |
| `lastCursor` | cursor of the last delivered event, `null` after `log-truncated` (port rule) |
| `phase` | `opening` → `open` → (`backoff` → `opening`)* → `refused` \| `closed` |
| `retry` | backoff state (D-06) |

Transitions: first listener → `opening`; `200` → `open`; frame → deliver; end/transport failure/malformed frame →
`backoff` (or wait for a `connected` status when the core is not ready), then `opening` with `streamCursor =
lastCursor`, then one `resync` to every listener before further events; refusal with a problem body → one `refused`
per listener → `refused` (no retry); last listener leaves → abort → `closed`.

Join rule: a listener joining an `open`/`backoff` stream with cursor `c`: if `c` is absent or `c === (lastCursor ??
startCursor)` → later events only; otherwise one `resync` first.

### ConnectionReducer (connection.ts)

Inputs: status messages, status-stream lost/restored, shared-stream retrying/recovered. State: `ConnectionState`,
starting `connecting`. Rules (FR-014): a degraded hint wins; else if the status stream is lost after first contact or
any shared stream is retrying while the core is ready → `reconnecting`; else the hint. `null` hint (host stop) → keep
the previous state until the stream ends (then `reconnecting`). Only changes are emitted. `refused` changes do not
touch it.

### Copy (copy.ts)

`copyFor(cause, macos): ShellCopyOverrides` — `serviceMissing` text for the five service-missing rows (macOS text when
`cause === 'not-found' && macos`), `contractMismatch` text for the mismatch row (contracts/degraded-copy.md).
