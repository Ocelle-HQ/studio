# Data model: Spec Kit reader

The wire documents are the read model 0.1, unchanged: `contracts/spec-kit/read-model/` and
`specs/018-spec-kit-read-model/data-model.md`, served through the `studio_core::spec_kit` structs. This file lists
only the reader's own types, which are Rust API types and not wire types
([contracts/reader-api.md](contracts/reader-api.md)), and the state the watcher keeps.

## Limits (research R4)

`Reader::open` calls `Limits::validate()`. A field outside its range gives `OpenError::InvalidLimits { field }` in
every build; nothing is clamped. `limits.rs` tests each field at its bound and one past it.

| Field | Default | Range |
|---|---|---|
| `read_cap` | 1048576 bytes | ≥ `DOCUMENT_TEXT_CAP` (262144) |
| `max_features` | 1000 | ≥ 1 |
| `max_documents` | 200 | per feature, ≥ 1 |
| `max_runs` | 200 | ≥ 1 |
| `max_steps` | 200 | per run, ≥ 1 |
| `max_depth` | 2 | below a feature folder, 1 or 2 |
| `queue` | 1024 | items per subscriber, ≥ 2 (room for the reset) |
| `debounce` | 50 ms | 1 ms to 199 ms |
| `max_watches` | 4096 | ≥ 6 (the fixed targets: root, `.specify`, `.specify/memory`, `.specify/workflows`, `.specify/workflows/runs`, `specs`) |
| `max_pending` | 4096 | pending paths, ≥ 1 |
| `raw_queue` | 4096 | raw events between the backend and the watcher thread, ≥ 1 |

## Found and errors

- `Found<T>`: `Ok(T)` or `NotFound(studio_core::spec_kit::NotFound)`.
- `ReaderError`: `Unavailable { reason: root-missing | root-unreadable | watcher-start }` or
  `Malformed { operation, field }`. `watcher-start` comes from `subscribe` only.
- `OpenError`: `Unavailable(root-missing | root-unreadable)` or `InvalidLimits { field }`.
- `EndReason`: `RootUnavailable`, `WatcherFailed` or `ReaderDropped`.

## Diagnostics

- `Diagnostic { path: RelPathBuf, category }`. `path` is root-relative with `/` separators. It is never absolute and
  never holds content.
- Categories (closed):
  - `symlink-outside-root`, `symlink-loop`, `changed-during-read`, `not-a-regular-file`, `handle-unverified`;
  - `cap { cap: read | features | documents | runs | steps | depth | queue | watches | pending }`;
  - `not-a-feature-id`, `unreadable-run`, `unreadable-json`, `watch-failed`.
- The reader keeps the latest 1000 and drops the oldest first.

## Text content (research R6)

- A file of at most `DOCUMENT_TEXT_CAP` bytes is served whole if it is valid UTF-8, and as `binary` otherwise,
  including when only its last code point is incomplete.
- A larger file is cut at `DOCUMENT_TEXT_CAP` on a code-point boundary (a code point split by the cut is dropped),
  served with `truncated: true` and the original size, unless the served bytes hold invalid UTF-8 (`binary`).

## Watcher state (research R9)

- **Watch set**: the directories watched, each with one `NonRecursive` watch, at most `max_watches`: the fixed
  targets that exist, each run folder, each feature folder and each feature subfolder down to `max_depth`. A target
  that does not exist is covered by its nearest existing ancestor. No symlinked directory is watched.
- **Index**: the set of watched files and directories (feature subfolders included) that existed at the last
  settle, bounded by the caps.
- **Pending**: a map from relative path to the time of its last raw event, at most `max_pending` entries. Access
  events never enter it. The raw channel from the backend holds at most `raw_queue` events. Either bound full: the
  pending set is dropped, the index rebuilt, `reset` `gap` to every subscription.
- **Debouncer** (pure): `push(RawEvent, now)`, then `settle(now, probe: &dyn Probe) -> Settled`.
  - `Probe::kind(path) -> File | Dir | Absent` and `Probe::list(dir) -> capped entries` are injected, so the tests
    run without the file system.
  - `Settled { resources: Vec<ResourceRef>, watch_add: Vec<RelPathBuf>, watch_drop: Vec<RelPathBuf> }`.
  - It applies the table of [contracts/event-mapping.md](contracts/event-mapping.md), expands settled directories,
    and updates the index.
- **Subscription**: `{ last_delivered_seq: u64, queue: bounded (Limits.queue) of items without seq, state: open |
  ended(EndReason) }`.
  - `seq` is assigned at delivery: the delivered item gets `last_delivered_seq + 1`. A dropped item never consumes
    a number.
  - Transitions:
    - `open → open` on an event;
    - `open → open` on overflow (the queue is cleared, one `reset overflow` is queued);
    - `open → ended(RootUnavailable)` when the root becomes unavailable, after the queued items;
    - `open → ended(WatcherFailed)` when the watcher loop panics;
    - `open → ended(ReaderDropped)` when the `Reader` is dropped.
  - `ended` is terminal.
- **FD**: always `specs` (FR-004). `.specify/feature.json` is neither read nor watched.

## What a read computes (no state)

Each read resolves the root, `specs` and the needed files through `safe_open` (research R3), parses them (R6),
builds the document with the core structs, validates it with the schema and the single-read coherence (R7) and
returns it. Two reads share no cached state.
