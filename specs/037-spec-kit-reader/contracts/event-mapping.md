# Contract: file changes to change events

Normative for the reader's watcher (research R9). It follows spec US3 and 018's data-model "Reads a change covers".
`FD` is the feature directory, always `specs` (FR-004). `F` is a feature id, a direct subfolder of `FD` that matches
the feature id pattern. A *document path* `p` is the root-relative path `specs/F/q` of a file at depth 1 or 2 under
`specs/F` that is not ignored; it is the same string `listDocuments` F serves as `DocumentRef.path`.

## Resource paths

Every `document` resource this table emits is `{ type: document, featureId: F, path: p }` with `p` root-relative,
for example `specs/001-photo-albums/tasks.md`, never `tasks.md`. `stream.rs` and `watch.rs` assert the exact
resource JSON.

## Watched and ignored

- The watcher watches directories only, each with one non-recursive watch, inside the root and within the caps
  (research R9): the root, `.specify`, `.specify/memory`, `.specify/workflows`, `.specify/workflows/runs`, each run
  folder, `specs`, each feature folder and each feature subfolder down to `max_depth`. A target that does not exist
  is seen through its nearest existing ancestor and watched once it appears. No symlinked directory is watched.
- Access events (a file opened or read) are never changes; the backend is configured without them and the debouncer
  drops any that arrive.
- **Ignored names.** An entry whose name starts with `.`, ends with `~`, or equals `4913` is ignored by the reads
  **and** by the watcher. This covers editor swap and temporary files, and Vim's write test. An ignored file is never
  listed as a document, and its changes emit nothing. The rule applies under `FD`, where no Spec Kit 1.4.8 document
  has such a name (no fixture situation does).

## Settling

A path settles when it has had no raw event for the debounce window (50 ms, `Limits.debounce`). At settle the watcher
asks the probe for the path's kind now (file, directory or absent) and compares it with its index: the set of watched
files and directories that existed at the previous settle, built when the watch starts and bounded by the caps.

- It exists now and existed before: **edited**.
- It exists now and did not exist before: **added**.
- It existed before and does not exist now: **removed**.
- Neither: **nothing**. For example, an atomic save's temporary file, created and renamed away within the window.

**Directories.** A settled directory is mapped by its own row, and then expanded: when added, each entry of its
capped listing is mapped as added; when removed, each index entry under it is mapped as removed. An added directory
also gets its watch and the watches of its sub-targets (research R9). Expansion is skipped under `FD` and `FD/F`
themselves (rows 1 and 2), because `feature-list` already covers every read of each feature added or removed.

## Mapping, first row that matches

| # | Settled path | Change | Resource |
|---|---|---|---|
| 1 | `specs` (`FD` itself) | added or removed | `feature-list` |
| 2 | `specs/F` (a folder) | added or removed | `feature-list` |
| 3 | `specs/F/tasks.md` | any | `document` F `specs/F/tasks.md` |
| 4 | a document path `p` | edited | `document` F `p` |
| 5 | a document path `p` | added or removed | `documents` F |
| 6 | a folder `specs/F/d` at depth 1 up to `max_depth` − 1 | added or removed | nothing of its own; its expansion gives row 5 for each document in it |
| 7 | `.specify/memory/constitution.md`, `.specify/init-options.json`, `.specify/integration.json` | any | `project` |
| 8 | `.specify/workflows/runs` itself, or any path under it | any | `workflow-runs` |
| 9 | `.specify`, `.specify/memory`, `.specify/workflows` (folders) | added or removed | nothing of their own; their expansion gives rows 7 and 8 |
| 10 | `.specify/feature.json` | any | nothing (FR-004: neither read nor watched for location) |
| 11 | anything else | any | nothing |

- **Why row 3 comes before rows 4 and 5.** Adding or deleting `tasks.md` also flips `getTasks` between `absent` and
  `present`, which `documents` F does not cover. `document` F `specs/F/tasks.md` covers the tasks read, the document
  list and the feature reads (spec US3 scenarios 2 and 3; FR-014).
- **Why row 5 is enough for `spec.md` added or removed.** `documents` F covers the read `getFeature` F and
  `listFeatures`, so it also covers the title and the stage. It does not cover `getTasks`, and a document other
  than `tasks.md` cannot change that read.
- **Rename of a feature folder.** Row 2 twice: the old id removed and the new id added, giving one `feature-list`
  event after deduplication.
- **A feature subfolder moved as a whole** (for example `checklists/` renamed or moved away). Row 6 expands the
  removed folder into its index entries and the added folder into its listing; each document gives row 5, so one
  `documents` F event follows after deduplication. An empty folder emits nothing.
- **`.specify/` or `.specify/memory/` created, moved or removed as a whole.** Row 9 expands it: a constitution, an
  `init-options.json` or an `integration.json` gives `project` (row 7), a runs folder gives `workflow-runs` (row 8).
- **The first run.** `.specify/workflows/runs` appearing in a tree that had none is row 8 (`workflow-runs`), seen
  through the watch on `.specify/workflows` or, if that is missing too, on its nearest existing ancestor.
- **Events in one settled window** are deduplicated and emitted in this order: `project`, `feature-list`, then per
  feature id ascending (`feature`, `documents`, `tasks`, then `document` by path), then `workflow-runs`.
- The resource `feature` F is not produced by any row in this mission. No file change alters `getFeature` alone
  without also altering a read that `documents` F or `document` F covers. The type stays in the contract for other
  providers.
- A `workflow-runs` event covers no feature read in this mission, because no run names a feature (research R14).

## Stream-level events

| Condition | Event |
|---|---|
| Subscription opened | `reset` `opened`, `seq` 1 |
| The subscriber's queue is full (`Limits.queue`) | Queued items dropped; one `reset` `overflow`, delivered with the last delivered `seq` + 1 |
| notify error, `Rescan` flag, or the backend reports lost events | `reset` `gap` to every subscription |
| The raw channel (`raw_queue`) or the pending map (`max_pending`) is full | Pending set dropped, index rebuilt; `reset` `gap` to every subscription |
| A watch add fails other than `PathNotFound`, or `max_watches` is reached | `watch-failed` or `cap watches` diagnostic; `reset` `gap` to every subscription |
| A watch add fails with `PathNotFound` | The directory is treated as removed; no event of its own |
| Root removed or unreadable | No event; `StreamItem::Ended(RootUnavailable)` after the queued items |
| The watcher loop panics | No event; `StreamItem::Ended(WatcherFailed)` |
| The `Reader` is dropped | No event; `StreamItem::Ended(ReaderDropped)` |
| Watcher restart | Never in this mission; `provider-restart` is not emitted |

`seq` is assigned at delivery, so every delivered event, the resets included, has the previous delivered `seq` + 1.
