# Contract: desktop IPC (webview ↔ `studio-desktop`)

A cross-runtime contract (constitution III). The Rust side is `apps/desktop/src-tauri/src/commands.rs` and
`src/stream.rs`; the TypeScript side is `apps/desktop/src/client/`. Both are pinned by `apps/desktop/ipc-fixtures/`
(R5). JSON field names are camelCase on the wire. The port (`MissionStatusClient`) is unchanged.

## Commands

| Command | Arguments | Returns | Notes |
|---|---|---|---|
| `studio_platform` | – | `{ os: 'linux' \| 'macos' \| 'windows', arch: 'x86_64' \| 'aarch64' }` | once at start |
| `studio_open_project` | `{ target: { key } \| { location } }` | `OpenOutcome` | starts the session's core; stops the previous one first |
| `studio_close_project` | – | `null` | back to the picker; awaits `stop()` |
| `studio_list_recent` | – | `{ ok: true, entries: ProjectEntry[] } \| { ok: false }` | R13 |
| `studio_list_folders` | `{ location }` | `{ ok: true, location, folders: FolderEntry[] } \| { ok: false }` | R13 |
| `studio_pick_folder` | – | `{ location } \| null` | native picker; `null` on cancel |
| `studio_copy_text` | `{ text }` | `'copied' \| 'manual'` | clipboard plugin, native |
| `studio_open_link` | `{ href }` | `null` | re-validates scheme, confirms natively, opens once (R12) |
| `studio_read` | `{ session, op: ReadOp, params }` | `ReadResultWire` | `session` = the session id from `OpenOutcome` |
| `studio_subscribe` | `{ session, scope: SubscriptionScope, channel: Channel<ChannelMessage> }` | `{ id }` | |
| `studio_unsubscribe` | `{ id }` | `null` | idempotent |
| `studio_stream_reset` | `{ id, cursor: string \| null }` | `null` | adapter found malformed data (R9) |
| `studio_connection` | `{ session, channel: Channel<ChannelMessage> }` | `null` | state messages only |

A command for a session that is no longer current answers `{ stale: true }` for reads (resolved by the adapter as
`unavailable: 'transport'` and never delivered to a replaced client) and is a no-op otherwise.

## `ReadResultWire`

```text
{ "ok": true,  "value": <json> }
{ "ok": false, "refusal": { "status": <int>, "body": <json> } }
{ "ok": false, "unavailable": "service-missing" | "contract-mismatch" | "transport" }
```

Mapping from `studio-core`'s `ReadOutcome`: 200 → `value` (the body parsed as JSON; not JSON → `transport`);
declared problem → `refusal` (body not JSON → `transport`); service missing / supervisor panicked → `service-missing`;
contract mismatch → `contract-mismatch`; anything else (default problem, undeclared status, timeout, body over the
cap) → `transport`.

## `ChannelMessage`

```text
{ "type": "state",  "seq": <u64>, "state": ConnectionState, "cause": Cause | null, "detail": string | null }
{ "type": "change", "change": { "kind": "status-transition" | "mission-lifecycle" | "log-truncated",
                                "cursor": string | null, "data": <json> } }
{ "type": "change", "change": { "kind": "refused", "cursor": null, "refusal": { "status": <int>, "body": <json> } } }
{ "type": "change", "change": { "kind": "resync", "cursor": null, "reason": "reconnected" } }
```

- `ConnectionState`: the port's five strings. `Cause`: `not-found`, `cannot-execute`, `crashing`,
  `contract-mismatch`, `supervisor-panicked`.
- `seq` increases by one per state change of the session; the adapter forwards a state only when `seq` is greater
  than the last forwarded and the state differs (FR-005).
- Order guarantees per Channel (R9): a state message that an outage produced precedes that subscription's `resync`;
  exactly one `resync` per outage; nothing after `refused`.
- `data` is the service's event data unchanged; the TypeScript decoder validates it per kind (mismatch → reset).

## Fixtures

`apps/desktop/ipc-fixtures/` — one directory per message kind (`read-ok`, `read-refusal`, `read-unavailable`,
`state`, `change-status-transition`, `change-mission-lifecycle`, `change-log-truncated`, `change-refused`,
`change-resync`, `open-outcome`, `projects-listing`, `folders-listing`, `platform`), one JSON file per case, plus
`invalid/` cases (unknown field, missing field, wrong kind) that both sides must reject. Each file is read by
`src-tauri/tests/ipc_fixtures.rs` and `test/ipc-fixtures.test.ts`; a file not covered by both fails.
