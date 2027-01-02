# Contract: file changes to change events

Normative for the reader's watcher (research R9). It follows spec US3 and 018's data-model "Reads a change covers".
`FD` is the feature directory in use (FR-004). `F` is a feature id, a direct subfolder of `FD` that matches the
feature id pattern. A *document path* `p` is a file at depth 1 or 2 under `FD/F` that is not ignored.

## Ignored names

An entry whose name starts with `.`, ends with `~`, or equals `4913` is ignored by the reads **and** by the watcher.
This covers editor swap and temporary files, and Vim's write test. An ignored file is never listed as a document,
and its changes emit nothing. The rule applies under `FD`, where no Spec Kit 1.4.8 document has such a name (no
fixture situation does).

## Settling

A path settles when it has had no raw event for the debounce window (50 ms, `Limits.debounce`). At settle the watcher
compares the path's existence now with its index: the set of watched paths that existed at the previous settle,
built when the watch starts and bounded by the caps.

- It exists now and existed before: **edited**.
- It exists now and did not exist before: **added**.
- It existed before and does not exist now: **removed**.
- Neither: **nothing**. For example, an atomic save's temporary file, created and renamed away within the window.

## Mapping, first row that matches

| # | Settled path | Change | Resource |
|---|---|---|---|
| 1 | `.specify/feature.json` | any | Resolve `FD` again. Unchanged: nothing. Changed: `project`, `feature-list`, and for each `F` under both the old and the new `FD`: `documents` F, `tasks` F, and `document` F `p` for each document path F has under either directory. Re-watch the new `FD` and drop the old one. |
| 2 | `FD` itself | added or removed | `feature-list` |
| 3 | `FD/F` (a folder) | added or removed | `feature-list` |
| 4 | `FD/F/tasks.md` | any | `document` F `tasks.md` |
| 5 | a document path `FD/F/p` | edited | `document` F `p` |
| 6 | a document path `FD/F/p` | added or removed | `documents` F |
| 7 | `.specify/memory/constitution.md`, `.specify/init-options.json`, `.specify/integration.json` | any | `project` |
| 8 | any path under `.specify/workflows/runs/` | any | `workflow-runs` |
| 9 | anything else | any | nothing |

- **Why row 4 comes before rows 5 and 6.** Adding or deleting `tasks.md` also flips `getTasks` between `absent` and
  `present`, which `documents` F does not cover. `document` F `tasks.md` covers the tasks read, the document list and
  the feature reads (spec US3 scenarios 2 and 3; FR-014).
- **Why row 6 is enough for `spec.md` added or removed.** `documents` F covers the read `getFeature` F and
  `listFeatures`, so it also covers the title and the stage. It does not cover `getTasks`, and a document other
  than `tasks.md` cannot change that read.
- **Rename of a feature folder.** Row 3 twice: the old id removed and the new id added, giving one `feature-list`
  event after deduplication.
- **Events in one settled window** are deduplicated and emitted in this order: `project`, `feature-list`, then per
  feature id ascending (`feature`, `documents`, `tasks`, then `document` by path), then `workflow-runs`.
- The resource `feature` F is not produced by any row in this mission. No file change alters `getFeature` alone
  without also altering a read that `documents` F or `document` F covers. The type stays in the contract for other
  providers.

## Stream-level events

| Condition | Event |
|---|---|
| Subscription opened | `reset` `opened`, `seq` 1 |
| The subscriber's queue is full (`Limits.queue`) | Queued events dropped; `reset` `overflow`, next `seq` |
| notify error, `Rescan` flag, or the backend reports lost events | `reset` `gap` to every subscription, next `seq` |
| Root removed or unreadable | No event; `StreamItem::Ended(RootUnavailable)` after the queued events |
| Watcher restart | Never in this mission; `provider-restart` is not emitted |
