# Data model: Desktop host (016)

Wire shapes are in [contracts/ipc.md](./contracts/ipc.md); this file covers ownership, fields and state machines.

## ProjectSession (native, `src-tauri/src/session.rs`)

| Field | Type | Rule |
|---|---|---|
| `id` | u64 | increases per open; the webview passes it on every read/subscribe; a non-current id is stale |
| `root` | canonical path | the opened folder; never logged |
| `core` | `studio_core::Core` | one per session (FR-009); restarted, not retried, after `SupervisorPanicked` (FR-012) |
| `seq` | u64 | state sequence for `ChannelMessage::State` |
| `last_state` | `(ConnectionState, Cause?, detail?)` | from `connection_state_hint` and `CoreStatus`; forwarded only on change |
| `subscriptions` | map id → `SubscriptionTask` | aborted and their streams closed on close/switch |

At most one current session. Open: stop and await the previous session (unsubscribe all, `stop()`), then
`Core::start`. Close: same, then no session. Exit: `ExitCoordinator` stops the current session (R9, FR-015).

## SubscriptionTask (native, `src-tauri/src/stream.rs`)

Fields: `id`, `scope` (`missionId?`), `last_cursor: Option<String>`, `channel`, `outage: bool`, `backoff_step`.

```text
Open ──end without refusal / generation gone / reset──▶ Reopening(outage = true)
Reopening ──core Ready + open ok──▶ Open   [send state 'connected' if it changed during the outage, then one resync]
Reopening ──open refused──▶ Ended          [send one refused]
Reopening ──open failed──▶ Reopening       [backoff 250 ms → 5 s steady; wait for Ready while not Ready]
Open ──refused──▶ Ended                    [one refused]
any ──unsubscribe / session closed──▶ Closed
```

Cursor: set from each delivered change with a cursor; cleared after `log-truncated`; unscoped streams never hold one.

## DesktopClient (web, `src/client/tauri-client.ts`)

Implements `MissionStatusClient` for one session id. `connection.state` starts `connecting`; `lastSeq` dedups state
messages across Channels. Reads map `ReadResultWire` to `Result` (decode failure → `transport`); an aborted read
rejects with `AbortError`; a read of a replaced client never resolves into the new shell (stale → dropped). Each
`subscribe` opens a Channel and returns an unsubscribe that calls `studio_unsubscribe` and ignores later messages.

## Copy key (web, `src/host/session.ts`)

`(cause, os, arch, detail)`; `setCopy(degradedCopy(...))` runs before forwarding a state whenever the key changed.

## RecentProjects (native, `src-tauri/src/recent.rs`)

`{ version: 1, entries: [{ key, location, openedAt }] }`, ≤ 10, newest first, atomic write. Invalid → listing fails.

## NativeUi seam (native, `src-tauri/src/native.rs`)

`confirm_open_link(href) -> bool`, `show_folder_missing(path)`, `pick_folder() -> Option<PathBuf>`,
`show_about(AboutText)`, `open_bundled(BundledFile) -> Result<(), OpenError>`; `BundledFile` = `License | Notice |
ThirdPartyNotices`. `AboutText { name, version, licence: "Apache-2.0", notice, notices_fallback: Option<String> }`.

## NativeMenu

Items: Retry (enabled iff a session is open and its state is degraded), About, Licence, Notices, Third-party notices
(absent when the notices file is not bundled), Quit. Each has a label and keyboard access through the native menu.

## Installer artifact

Per OS: file name (contracts/ci.md), unsigned, uploaded by the installer workflow.
