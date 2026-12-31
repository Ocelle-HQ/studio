# Contract: desktop IPC (webview ↔ `studio-desktop`)

A cross-runtime contract (constitution III). The Rust side is `apps/desktop/src-tauri/src/wire.rs` (types),
`src/commands.rs` and `src/stream.rs`; the TypeScript side is `apps/desktop/src/client/wire.ts` (types, encoder),
`src/client/decode.ts` and `src/client/tauri-client.ts`. Both are pinned by `apps/desktop/ipc-fixtures/` (R5). JSON
field names are camelCase on the wire. The port (`MissionStatusClient`) is unchanged. Integers on the wire (`session`,
`id`, `seq`, `epoch`, `status`) are JSON numbers below 2^53.

Review routing: `tooling/speckit/governance/classes.json` maps `apps/desktop/src-tauri/**` to the rust-host area only,
and `apps/desktop/ipc-fixtures/**` and `apps/desktop/src/client/**` to no area, so a later change to this contract is
not routed to the contract lens automatically. This mission leaves the governance file unchanged (operator decision
D3, option b); the gap is recorded in plan.md and research R21 and is closed by issue #125 before the first change to
these files after 016.

## Commands

Thirteen commands. The `build.rs` app manifest lists exactly these names, `generate_handler!` registers exactly these,
and the capability grants exactly their thirteen permissions (R7); `src-tauri/tests/capabilities.rs` asserts the three
lists are equal to this table.

| Command | Permission | Arguments | Returns |
|---|---|---|---|
| `studio_platform` | `allow-studio-platform` | – | `Platform` |
| `studio_app_events` | `allow-studio-app-events` | `{ channel: Channel<AppMessage> }` | `null` |
| `studio_open_project` | `allow-studio-open-project` | `{ target: { key: string } \| { location: string } }` | `OpenOutcome` |
| `studio_close_project` | `allow-studio-close-project` | – | `null` |
| `studio_list_recent` | `allow-studio-list-recent` | – | `ProjectsListingWire` |
| `studio_list_folders` | `allow-studio-list-folders` | `{ location: string }` | `FoldersListingWire` |
| `studio_copy_text` | `allow-studio-copy-text` | `{ text: string }` | `"copied" \| "manual"` |
| `studio_open_link` | `allow-studio-open-link` | `{ href: string }` | `null` |
| `studio_read` | `allow-studio-read` | `{ session, op: ReadOp, params: ReadParams }` | `ReadResultWire` |
| `studio_subscribe` | `allow-studio-subscribe` | `{ session, scope: ScopeWire, channel: Channel<ChannelMessage> }` | `{ "id": <int> } \| { "stale": true }` |
| `studio_unsubscribe` | `allow-studio-unsubscribe` | `{ id }` | `null` (idempotent) |
| `studio_stream_reset` | `allow-studio-stream-reset` | `{ id, epoch, cursor: string \| null }` | `null` |
| `studio_connection` | `allow-studio-connection` | `{ session, channel: Channel<ChannelMessage> }` | `null \| { "stale": true }` |

There is no folder-picker command: the native folder picker is reached only from the native menu's Open Folder…
item (operator decision D1, option a), whose result reaches the webview as an `AppMessage`.

`studio_open_link`, `studio_open_project` and the menu handlers are async on the native side and never block the main
thread (R12). A panic inside a command body is caught (R20): `studio_read` answers `transport`, `studio_open_project`
answers `failed`, the listings answer `{ ok: false }`, `studio_copy_text` answers `manual`, the others answer `null`.
No command rejects its promise for a payload the contract declares.

### Stale session

A `session` that is no longer current gets these answers, each a declared arm with a fixture:

- `studio_read` → `{ "ok": false, "stale": true }`. The adapter never resolves the read of a replaced client into
  any shell (spec Edge Cases: "a read never resolves after its client is replaced"); its promise stays pending unless
  the caller aborts it (`AbortError`).
- `studio_subscribe` → `{ "stale": true }`. The adapter's replaced client delivers nothing for it; no unsubscribe is
  sent (there is no id).
- `studio_connection` → `{ "stale": true }`. The replaced client's connection is left as it was.

`studio_unsubscribe` and `studio_stream_reset` take a subscription id: an unknown or ended id is a no-op answering
`null`.

## Request payloads

- `ReadOp`: the port's nine read operation names (`READ_OPS` in `packages/mission-shell/src/client/port.ts`).
- `ReadParams`: a JSON object whose keys are the port's parameter names for that op and whose values keep their
  generated types (string, number, boolean); an absent optional parameter is omitted, never `null`. Rust deserializes
  `params` into a per-op struct with `deny_unknown_fields` and converts it to `studio-core`'s `ReadRequest` string
  pairs through the routes table: numbers in decimal, booleans as `true`/`false`, strings unchanged.
- `ScopeWire`: `{ "missionId": string | null, "cursor": string | null }`. The port's
  `{ missionId, cursor? }` encodes `cursor` absent as `null`; the port's `{}` encodes both as `null`.
- `studio_stream_reset { id, epoch, cursor }`: `epoch` is the epoch of the malformed change the adapter saw; a reset
  whose `epoch` is older than the subscription's current epoch is a no-op.

Scope mapping on the native side (from `studio-core`'s `StreamOpenError`, R9):

| Wire scope | `studio-core` | Outcome on the Channel |
|---|---|---|
| `missionId` null, `cursor` null | unscoped | live stream |
| `missionId` `""`, `cursor` null | `EmptyMission` | treated as unscoped: live stream |
| `missionId` `""` or null, `cursor` a string | `CursorWithoutMission` | exactly one `refused` with status 400 and the contract's body (`contracts/spec-kitty/mission-status/examples/StreamRefusal.cursor-without-mission.yaml`), then the subscription ends |
| `missionId` non-empty | scoped (resumes after `cursor` when present) | stream |
| any, while the core is not `Ready` | `NotReady(_)` | wait for `Ready`, then open (no message) |
| any, contract mismatch | `ContractMismatch(_)` | wait for `Ready` (the state message says `degraded`), no `refused` |

## Result payloads

```text
Platform           { "os": "linux" | "macos" | "windows", "arch": "x86_64" | "aarch64" }

OpenOutcome        { "outcome": "opened", "session": <int>, "project": { "key": string, "location": string } }
                   { "outcome": "folder-missing" }       the native message was shown; no core; the picker stays
                   { "outcome": "failed" }               key unknown or location not a readable directory
                   { "outcome": "superseded" }           a later open (webview or menu) replaced this one

ProjectsListingWire { "ok": true, "entries": [ ProjectEntryWire ] }
                    { "ok": false }
ProjectEntryWire   { "key": string, "location": string, "name"?: string, "project"?: <json object>,
                     "state"?: "unavailable" }
                   `project` is the last `Project` read while that project was open (R13), sent as stored;
                   `state: "unavailable"` when its folder is missing at listing time; `openedAt` is never sent.

FoldersListingWire { "ok": true, "location": string, "folders": [ FolderEntryWire ] }
                   { "ok": false }
FolderEntryWire    { "name": string, "location": string, "kind": "parent" | "folder", "valid": boolean }
```

- These map onto `mission-ui`'s `ProjectEntry` and `FolderEntry` (`packages/mission-ui/src/project-types.ts`); a
  TypeScript type test asserts the decoder's output types are assignable to them, and the `typecheck` script fails
  otherwise.
- `{ "ok": false }` and a listing that fails to decode make the web host's `ShellHost.listRecentProjects()` or
  `listFolders()` reject; neither resolves an empty list. The shell turns the rejection into its listing error
  (`{ ok: false }`, `packages/mission-shell/src/core/host.ts` `safeListRecentProjects`, `safeListFolders`), so a corrupt
  store or an unreadable location shows the error view, never the empty view (spec Edge Cases; data-model.md "Web
  host"; `apps/desktop/test/desktop-host.test.ts`).
- `studio_list_folders` (R13): `""` resolves to the user's home directory (never logged); the answered `location` is
  the canonical form of the requested one; the first entry is `kind: "parent"` (`name: ".."`, `valid: false`) except
  at a filesystem root; the rest are sub-directories sorted by name, unreadable ones left out; `valid` is true when the
  folder contains both `.kittify/` and `kitty-specs/` directories. `valid` is an existence-only test: it checks that
  the two directories exist and opens, reads or lists nothing under them (constitution II). Spec 021 D3 (ii) rules
  that checking a `.specify/` or `.kittify/` marker exists is not reading state; the `kitty-specs/` check is the same
  existence-only kind of check. A
  location that cannot be read answers `{ ok: false }`.
  `location` strings are opaque to the webview.

## `ReadResultWire`

```text
{ "ok": true,  "value": <json> }
{ "ok": false, "refusal": { "status": <int>, "body": <json> } }
{ "ok": false, "unavailable": "service-missing" | "contract-mismatch" | "transport" }
{ "ok": false, "stale": true }
```

Mapping from `studio-core`'s `ReadOutcome` (`client.rs`), one Rust test per row:

| `ReadOutcome` | Wire |
|---|---|
| `Answer` 200, body JSON | `value` |
| `Answer` 200, body not JSON | `transport` |
| `Answer` with a status the op declares as a problem, body JSON | `refusal { status, body }` |
| `Answer` with a declared problem status, body not JSON | `transport` |
| `Answer` with any other status (default problem, undeclared) | `transport` |
| `Transport(_)` (timeout, connect, body over the cap, …) | `transport` |
| `NotReady(CoreStatus { degraded: ServiceMissing(_) \| SupervisorPanicked, .. })` | `service-missing` |
| `ContractMismatch(_)` (`Core::gate` answers it for `Stopped` with a contract mismatch; a mismatch never reaches `NotReady`) | `contract-mismatch` |
| any other `NotReady(_)` (`SupervisionState` `Starting`, `Crashed`, `Backoff` or `Stopped` without those causes; there is no reconnecting state) | `transport` |
| the command body panicked | `transport` |
| the session is not current | `stale` |

## `ChannelMessage`

```text
{ "type": "state",  "seq": <int>, "state": ConnectionState, "cause": Cause | null, "detail": string | null }
{ "type": "change", "epoch": <int>, "change": { "kind": "status-transition" | "mission-lifecycle",
                                                "cursor": string | null, "data": <json> } }
{ "type": "change", "epoch": <int>, "change": { "kind": "log-truncated", "cursor": null, "data": <json> } }
{ "type": "change", "epoch": <int>, "change": { "kind": "refused", "cursor": null,
                                                "refusal": { "status": <int>, "body": <json> } } }
{ "type": "change", "epoch": <int>, "change": { "kind": "resync", "cursor": null, "reason": "reconnected" } }
```

- `ConnectionState`: the port's five strings. `Cause`: `not-found`, `cannot-execute`, `crashing`,
  `contract-mismatch`, `supervisor-panicked`.
- **First message**: the first message on every Channel (`studio_subscribe` and `studio_connection`) is a `state`
  message with the session's current `seq`, state, cause and detail, sent even when nothing changed. The adapter's
  dedup (`seq` greater than the last forwarded and the state differs, FR-005) still holds, so a repeated state is not
  forwarded, and a transition that happened before the Channel attached is not lost.
- `seq` increases by one per state change of the session.
- `epoch` starts at 0 per subscription and increases by one on each accepted `studio_stream_reset`. The adapter
  drops every `change` message whose `epoch` is lower than the one it expects; after it sends a reset for epoch `e`
  it expects `e + 1`. The native task resumes from the reset's `cursor`.
- Order guarantees per Channel (R9): a state message that an outage produced precedes that subscription's `resync`;
  exactly one `resync` per outage; nothing after `refused`. A stream refusal whose body is not JSON is not a declared
  refusal: it is handled as an end without refusal (reopen with backoff), as a read's non-JSON problem body is
  `transport`.
- `data` is the service's event data unchanged; the TypeScript decoder validates it per kind against the port's
  `Change` (mismatch → reset). `log-truncated` always has `cursor: null` (port.ts), and Rust emits `null`.

## `AppMessage`

```text
{ "type": "project-opened", "outcome": OpenOutcome }    a project opened from the native menu (Open Folder…)
```

Sent on the Channel the web entry passes to `studio_app_events` once at start; nothing is sent on it until the menu
opens a project. The adapter applies an `opened` outcome as it applies its own `studio_open_project` answer (R11).

## Fixtures

`apps/desktop/ipc-fixtures/`, hand-written from this file and committed alone in phase 3 before either side's types
exist (the phase's red commit is the two sides' fixture tests); neither test has a generate, update or bless mode
(FR-006). One directory per message kind, one JSON file per case:

- Requests (TypeScript encodes a typed value and compares canonical JSON with the file; Rust deserializes the file
  with `deny_unknown_fields` and asserts the resulting `ReadRequest`, `StreamScope` or argument struct):
  `req-open-project` (key, location), `req-list-folders` (a location, `""`), `req-copy-text`, `req-open-link`,
  `req-read` (one file per `ReadOp`, among them one with a number parameter and one with a boolean parameter),
  `req-subscribe` (scoped, scoped with cursor, unscoped, empty mission, cursor without mission), `req-unsubscribe`,
  `req-stream-reset`, `req-connection`.
- Results (Rust serializes a value built in Rust and compares canonical JSON with the file; TypeScript decodes the file
  into the port or `mission-ui` type, asserts the value and re-encodes it): `platform`, `open-outcome` (four arms),
  `projects-listing` (an entry with `project`, an `unavailable` entry, `ok: false`), `folders-listing` (with a parent,
  at a root, `ok: false`), `copy-text`, `subscribe-result` (id, stale), `connection-result` (null, stale), `read-ok`,
  `read-refusal`, `read-unavailable` (three values), `read-stale`, `state` (first message, each cause),
  `change-status-transition`, `change-mission-lifecycle`, `change-log-truncated`, `change-refused` (among them
  `cursor_without_mission`), `change-resync`, `app-project-opened`.
- `invalid/request/`: unknown field, missing field, wrong `op`, a number where the op declares a string; Rust must
  reject each. `invalid/result/`: unknown field, missing field, wrong kind, `log-truncated` with a string cursor,
  `stale` with `ok: true`; TypeScript must reject each.

The `data` of every `change-status-transition`, `change-mission-lifecycle` and `change-log-truncated` fixture equals
an event example of `contracts/fixtures/mission-status.examples.json` (a test checks the equality), and a vitest case
runs the per-kind decoder over every event example in that file and expects acceptance, so a contract bump that
changes the events fails here instead of turning real events into resets.

Each fixture file is read in place by `apps/desktop/src-tauri/tests/ipc_fixtures.rs` and
`apps/desktop/test/ipc-fixtures.test.ts`, except `invalid/request/` (Rust only) and `invalid/result/` (TypeScript
only); a file not covered by the side(s) named here fails that side's test, and a directory with no case fails both.
