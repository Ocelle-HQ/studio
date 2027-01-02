# Data model: Desktop host (016)

Wire shapes are in [contracts/ipc.md](./contracts/ipc.md); this file covers ownership, fields and state machines.

## SessionManager and ProjectSession (native, `src-tauri/src/session.rs`)

`SessionManager` holds at most one current `ProjectSession` behind one async mutex; open, close and exit each run
their whole stop-then-start (or stop) under it (R20). An open takes a ticket on entry; an open whose ticket is no
longer the latest when it holds the lock is abandoned and answers `superseded`.

| Field | Type | Rule |
|---|---|---|
| `id` | u64 | increases per open; the webview passes it on every read, subscribe and connection; a non-current id is stale (contracts/ipc.md "Stale session") |
| `root` | canonical path | the opened folder; never logged |
| `core` | `studio_core::Core` | one per session (FR-009); built with `CoreConfig::discovery` replaced only under `e2e-faults` (R10); restarted, not retried, after `SupervisorPanicked` (FR-012) |
| `seq` | u64 | state sequence for `ChannelMessage::State` |
| `current_state` | `(seq, ConnectionState, Cause?, detail?)` | from `connection_state_hint` and `CoreStatus`; a new `seq` only on change; sent as the first message of every Channel and then on change |
| `subscriptions` | map id → `SubscriptionHandle` | supervised tasks; aborted and their streams closed on close/switch |
| `connections` | list of Channels | `studio_connection` Channels of this session |

Open: (under the lock) stop and await the previous session (unsubscribe all, `stop()`), check the folder (missing →
`show_folder_missing`, answer `folder-missing`, no core), then `Core::start`, record the recent entry, answer
`opened`. `Core::start` only spawns the supervisor and returns, so the open answers while the core is still
`Starting` (discovery, launch and the contract check run after it); a stop in that window goes through `stop()`, which
ends any process already launched (spec Edge Cases). Close: same stop, then no session. Exit: the `ExitCoordinator`
stops the current session (R19, FR-015).
On each transition to `connected` the session reads `getProject` once for the recent entry, and every `studio_read`
of `getProject` that answers `200` in the current session also stores its `Project` in that entry (R13).

## SubscriptionTask (native, `src-tauri/src/stream.rs`)

Fields: `id`, `scope` (`ScopeWire` mapped per contracts/ipc.md), `last_cursor: Option<String>`, `epoch: u64`,
`channel`, `outage: bool`, `backoff_step`, `live_since`. Reads the core through `ChangeSource`; timings from
`StreamTimings` (R9).

```text
(start)    ──first message: current state──▶ Opening
Opening    ──is_live()──▶ Open
Opening    ──CursorWithoutMission / declared refusal──▶ Ended        [one refused]
Opening    ──NotReady / ContractMismatch──▶ Opening                  [wait for Ready]
Open       ──end without refusal / generation gone / reset (epoch+1) / task panic──▶ Reopening(outage = true)
Reopening  ──core Ready + is_live()──▶ Open   [send state 'connected' if it changed during the outage, then one resync]
Reopening  ──refused (JSON body)──▶ Ended     [send one refused]
Reopening  ──open failed / not live──▶ Reopening   [backoff 250 ms → 5 s steady; wait for Ready while not Ready]
Open       ──refused (JSON body)──▶ Ended     [one refused]
any        ──unsubscribe / session closed──▶ Closed
```

- `EmptyMission` opens unscoped; a refusal whose body is not JSON counts as an end without refusal.
- `backoff_step` resets to 0 only after the reopened stream delivered a change or stayed live for 30 s.
- A reset (`studio_stream_reset`) is accepted only for the current epoch; it bumps `epoch`, sets `last_cursor` to the
  reset's cursor and reopens. Every `change` message carries the current `epoch`.
- A task panic is caught by its supervisor, which holds the Channel and restarts the task in `Reopening`.
- Cursor: set from each delivered change with a cursor; cleared after `log-truncated`; unscoped streams never hold one.

## DesktopClient (web, `src/client/tauri-client.ts`)

Implements `MissionStatusClient` for one session id over an injected `IpcTransport` (`invoke`, `openChannel`;
production wraps `@tauri-apps/api`, R11).

- `connection.state` starts `connecting`; `lastSeq` dedups state messages across Channels; a state is forwarded only
  when its `seq` is greater than `lastSeq` and the state differs (FR-005). The client opens a `studio_connection`
  Channel at creation, so the first-message rule moves it off `connecting` even with no subscription.
- `replaced: boolean`: set by the host before `setClient` with another client. Once set, nothing the client receives
  is delivered: reads stay pending (unless aborted), Channel messages are ignored.
- Reads map `ReadResultWire` to `Result` (decode failure → `transport`; `stale` → never resolved); an aborted read
  rejects with `AbortError`.
- Each `subscribe` opens a Channel and returns an unsubscribe synchronously. Per subscription: `id?`,
  `pendingUnsubscribe`, `expectedEpoch`, `lastDeliveredCursor`. An unsubscribe before `{ id }` arrives sets
  `pendingUnsubscribe`, and the id's arrival then calls `studio_unsubscribe` at once; after an unsubscribe later
  messages are ignored. A change with `epoch < expectedEpoch` is dropped; a change whose `data` fails its kind's
  decoder triggers `studio_stream_reset { id, epoch, cursor: lastDeliveredCursor }` and sets
  `expectedEpoch = epoch + 1`.

## Web host (web, `src/host/`)

- `session.ts`: takes `mount` as a parameter (type-only shell imports). Mounts the shell once with no client on the
  start route; switch = mark the old client replaced, `setClient(new, '/missions')`; a `routeChanged('/projects')`
  with a project open = `setClient(null)`, then await `studio_close_project`. Applies `AppMessage project-opened` as
  its own open's answer. Never calls `destroy()` on a switch.
- Copy key `(cause, os, arch, detail)`: `setCopy(degradedCopy(...))` runs before forwarding a state whenever the key
  changed.
- `history.ts`: routes as `#<route>`; start route from `location.hash`; replace on `change.replace` true, push on
  false; a call without `change` falls back to replace inside mount/`setRoute`/`setClient`, else push (R11); equal
  route not pushed; `popstate` → `setRoute`.
- `refocus.ts`: `visibilitychange` (visible) and window `focus`, one call per return from a loss, none after
  unsubscribe.
- `desktop-host.ts`: `listRecentProjects()` resolves the decoded entries of an `ok: true` projects listing and
  `listFolders(location)` the `{ location, folders }` of an `ok: true` folders listing; on a wire `{ ok: false }` or a
  decode failure each rejects (never resolves `[]` or an empty folder list), so the shell's `safeListRecentProjects`
  and `safeListFolders` map it to `{ ok: false }` and the screen shows its listing error, not the empty view (spec Edge
  Cases: corrupt recent-projects store, unreadable location; contracts/ipc.md).

## RecentProjects (native, `src-tauri/src/recent.rs`)

`{ version: 1, entries: [{ key, location, openedAt, project? }] }`, ≤ 10, newest first, atomic write. `project` is
the last `Project` read while that project was open (D2). Invalid → listing fails. Listing: `project` as stored;
`state: "unavailable"` when the folder is missing; `openedAt` not sent. An entry never read successfully has no
`project` and is listed as the shell's unopenable stub (recorded limit, spec US3-5, research R13).

## NativeUi seam (native, `src-tauri/src/native.rs`)

Async methods (R12): `confirm_open_link(&LinkPrompt) -> bool`, `show_folder_missing(&str)`,
`pick_folder() -> Option<PathBuf>`, `show_about(&AboutText)`, `open_bundled(BundledFile) -> Result<(), OpenError>`,
`open_url(&Url) -> Result<(), OpenError>`, `write_clipboard(&str) -> bool`.

- `BundledFile` = `Licence | Notice | ThirdPartyNotices`. Spelling: code identifiers and menu labels use "licence"
  (`BundledFile::Licence`, `AboutText.licence`, the Licence menu item); only the file keeps its name `LICENSE`.
- `LinkPrompt { host_ascii: String, url: String }` from the parsed URL (`link.rs`).
- `AboutText { name, version, licence: "Apache-2.0", notices_pointer: String, third_party_fallback: Option<String> }`
  (D6: no `NOTICE` text in About).

## NativeMenu (native, `src-tauri/src/menu.rs`)

Built per OS from one table (R18): macOS app menu (About Studio, Quit Studio), File (Open Folder…, Retry, Quit on
Linux/Windows), View (Zoom In, Zoom Out, Actual Size), Help (About Studio on Linux/Windows, Licence, Notices,
Third-party notices; the last absent when the notices file is not bundled). Each item has an id, a label, a mnemonic
on Linux/Windows and, where R18 gives one, an accelerator. Retry is enabled iff a session is open and its state is
degraded, recomputed on every state change. `handle_menu(id, &state) -> MenuAction` is pure; the zoom actions call
the webview's `set_zoom` (bounded 0.5–3.0).

## ExitCoordinator (native, `src-tauri/src/exit.rs`)

`exiting: AtomicBool`, `stopped: Notify`. Entries: `ExitRequested` (prevent once, stop all, `exit(code)`),
`RunEvent::Exit` (block on stop-all, 10 s bound, if not done), SIGTERM/SIGINT and menu Quit (same as `ExitRequested`).

## Installer artifact

Per OS: file name (contracts/ci.md), unsigned, uploaded by the installer workflow's `build` job. *Deferred (O1):
the installer workflow and its artifacts land in the pull request that re-activates `desktop-bundle` (spec
plan-gate amendment O1; FR-021, SC-005); this mission adds neither.*
