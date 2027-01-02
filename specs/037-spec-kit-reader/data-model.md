# Data model: Spec Kit reader

The wire documents are the read model 0.1, unchanged: `contracts/spec-kit/read-model/` and
`specs/018-spec-kit-read-model/data-model.md`, served through the `studio_core::spec_kit` structs. This file lists
only the reader's own types, which are Rust API types and not wire types
([contracts/reader-api.md](contracts/reader-api.md)), and the state the watcher keeps.

## Limits (research R4)

| Field | Default | Rule |
|---|---|---|
| `read_cap` | 1048576 bytes | ≥ `DOCUMENT_TEXT_CAP` (262144); `open` rejects a smaller value as a programming error (panics in debug, clamps in release) |
| `max_features` | 1000 | ≥ 1 |
| `max_documents` | 200 | per feature, ≥ 1 |
| `max_runs` | 200 | ≥ 1 |
| `max_steps` | 200 | per run, ≥ 1 |
| `max_depth` | 2 | below a feature folder |
| `queue` | 1024 | events per subscriber, ≥ 2 (room for the reset) |
| `debounce` | 50 ms | > 0, < 200 ms |

## Found and errors

- `Found<T>`: `Ok(T)` or `NotFound(studio_core::spec_kit::NotFound)`.
- `ReaderError`: `Unavailable { reason: root-missing | root-unreadable }` or
  `Malformed { operation, field }`.

## Diagnostics

- `Diagnostic { path: RelPathBuf, category }`. `path` is root-relative with `/` separators. It is never absolute and
  never holds content.
- Categories (closed):
  - `symlink-outside-root`, `symlink-loop`, `changed-during-read`;
  - `cap { cap: read | features | documents | runs | steps | depth | queue }`;
  - `not-a-feature-id`, `unreadable-run`, `unreadable-json`.
- The reader keeps the latest 1000 and drops the oldest first.

## Watcher state (research R9)

- **Index**: the set of watched relative paths that existed at the last settle, bounded by the caps.
- **Pending**: a map from relative path to the time of its last raw event.
- **Debouncer** (pure): `push(path, now)`, then `settle(now, exists) -> Vec<ResourceRef>`. It applies the table of
  [contracts/event-mapping.md](contracts/event-mapping.md) and updates the index.
- **Subscription**: `{ seq: u64 (last emitted), queue: bounded (Limits.queue), state: open | ended }`.
  - Transitions:
    - `open → open` on an event;
    - `open → open` on overflow (the queue is cleared, `reset overflow` is queued);
    - `open → ended` when the root becomes unavailable.
  - `ended` is terminal.
- **FD in use**: the current feature directory (FR-004), resolved again on any `feature.json` change.

## What a read computes (no state)

Each read resolves the root, `FD` and the needed files through `safe_open` (research R3), parses them (R6), builds
the document with the core structs, validates it (R7) and returns it. Two reads share no cached state.
