# Contract: the reader's Rust API

The public surface of `studio_spec_kit` (research R2). The hosts call this API later (#35). It is a Rust API, not a
wire contract: the wire documents it returns are the read model's (`contracts/spec-kit/read-model/`, schema 0.1,
unchanged) and the `studio_core::spec_kit` structs. The names below are normative for the plan. The squad or the
implementer may refine a signature, as long as every behaviour listed here stays observable.

## Opening

```text
Reader::open(root: &Path, limits: Limits) -> Result<Reader, OpenError>
Limits::default()   // research R4 values; every field public, for tests
Limits::validate(&self) -> Result<(), LimitsError>
OpenError = Unavailable(UnavailableReason) | InvalidLimits { field: &'static str }
```

- `open` validates `limits` (data-model § Limits; one behaviour in every build, nothing clamped), then canonicalizes
  `root` once and keeps the result. It fails with `OpenError::Unavailable` when `root` does not exist, is not a
  directory or cannot be read.
- `open` reads no Spec Kit file and starts no watcher. Reads never start the watcher; only the first `subscribe`
  does.
- `Reader: Send + Sync`. `tests/api.rs` asserts it at compile time.

## Reads

| Method | Returns | Contract operation |
|---|---|---|
| `project()` | `Result<Project, ReaderError>` | `getProject` |
| `features()` | `Result<FeatureList, ReaderError>` | `listFeatures` |
| `feature(id)` | `Result<Found<FeatureDetail>, ReaderError>` | `getFeature` |
| `documents(id)` | `Result<Found<DocumentList>, ReaderError>` | `listDocuments` |
| `document_content(id, path)` | `Result<Found<DocumentContent>, ReaderError>` | `getDocumentContent` |
| `tasks(id)` | `Result<Found<Tasks>, ReaderError>` | `getTasks` |
| `workflow_runs()` | `Result<WorkflowRunList, ReaderError>` | `listWorkflowRuns` |

- The three reads without a 404 in the contract (`project`, `features`, `workflow_runs`) cannot return one by type.
- `Found<T>` is `Ok(T)` or `NotFound(NotFound)`. The `NotFound` names a `feature` resource for an unknown id, and a
  `document` resource `{ featureId, path }` for a known id with a path it does not list (018 data-model § Errors).
- **`document_content(id, path)`.** `path` is the root-relative `DocumentRef.path`, `/`-separated, as
  `documents(id)` serves it (`specs/<id>/<q>`). The read answers `Ok` exactly for the paths `documents(id)` lists at
  that moment, under the same ignore rule, depth cap and `max_documents` cap, and `NotFound` with the `document`
  resource for every other path of a known feature, without opening the file. So a root-level `.env`,
  `.git/config`, a dotfile in the feature folder, a file deeper than `max_depth`, a path under another feature, the
  document past `max_documents` and a feature-relative path such as `tasks.md` are all `NotFound`.
- Every returned document has passed the schema check and the single-read coherence (research R7) and carries
  `schemaVersion` `"0.1"`.
- `ReaderError`:
  - `Unavailable { reason: UnavailableReason }`: the root vanished or became unreadable (`root-missing`,
    `root-unreadable`), or, from `subscribe` only, the watcher could not start (`watcher-start`). The reasons are a
    closed enum.
  - `Malformed { operation: &'static str, field: String }`: a document failed the check; `field` is the JSON
    pointer. This is a reader defect. Tests reach it on every read through the pre-validation hook (§ Test
    surface), and the read then returns no document.
- **Intended mapping to the port (input for #35; the port does not change).** A read's `Unavailable` → failure
  kind `transport`; `Malformed` → `malformed`; `NotFound` → the 404 body (`not-found`); `subscribe`'s
  `Err(Unavailable)` and every `StreamItem::Ended(_)` → a stream `failed` with reason `unavailable`.
  `service-missing` and `unsupported-version` are #35's. #35 owns the final mapping.
- The reads never panic on any repository content. Tests assert this over the damaged and hostile suites.

## Change stream

```text
Reader::subscribe() -> Result<Subscription, ReaderError>
Subscription::recv_timeout(Duration) -> Result<StreamItem, RecvTimeout>
Subscription::try_recv() -> Option<StreamItem>
StreamItem = Event(ChangeEvent) | Ended(EndReason)
EndReason  = RootUnavailable | WatcherFailed | ReaderDropped
```

- `subscribe` returns `Err(Unavailable { reason: root-unreadable | root-missing })` when the root cannot be read,
  and `Err(Unavailable { reason: watcher-start })` when the backend fails to start or the thread fails to spawn
  (`std::thread::Builder`).
- `Subscription: Send`.
- The first item of every subscription is `Event(reset{ reason: opened, seq: 1 })`.
- `seq` is assigned when an item is delivered: each delivered event has `seq` one more than the previous delivered
  event of the same subscription. A queued event dropped on overflow consumes no number.
- `reset` reasons emitted: `opened`, `overflow` and `gap`. `provider-restart` is never emitted by this crate (spec
  FR-015).
- A `changed` event's `document` resource carries the root-relative path `documents(id)` serves.
- `Ended(RootUnavailable)` comes after the queued items when the root is removed or becomes unreadable;
  `Ended(WatcherFailed)` when the watcher loop panics (caught); `Ended(ReaderDropped)` when the `Reader` is dropped.
  After `Ended`, the subscription yields nothing more. A new `subscribe()` on a `Reader` whose root is readable
  again opens with `reset` `opened` at `seq` 1.
- Dropping a `Subscription` unregisters it.

## Diagnostics

```text
Reader::diagnostics() -> Vec<Diagnostic>     // those recorded since open, oldest first, capped at 1000 (oldest dropped)
Diagnostic { path: RelPathBuf, category: DiagnosticCategory }
DiagnosticCategory = symlink-outside-root | symlink-loop | changed-during-read | not-a-regular-file
                   | handle-unverified | cap{ cap: CapName } | not-a-feature-id | unreadable-run
                   | unreadable-json | watch-failed
```

- `path` is relative to the root. A diagnostic never holds file content, an absolute path or a home directory.
- Diagnostics are not part of the wire contract and never appear in a read-model document.

## Schema check

```text
schema::validate(component: &str, document: &serde_json::Value) -> Result<(), SchemaViolation>
SchemaViolation { component, pointer, keyword }
```

This is public so the tests can seed violations per keyword. The reader calls it, with the single-read coherence,
on every document before returning it.

## Test surface

`#[doc(hidden)] pub mod testing`. It is not part of the API the hosts use; it exists so that the integration tests
under `tests/` can drive behaviour deterministically (constitution VIII). Each phase's scaffold commit adds the
items its tests call.

```text
Reader::open_with(root: &Path, limits: Limits, hooks: Hooks) -> Result<Reader, OpenError>
Hooks {
  after_check:     Option<Box<dyn Fn(&RelPath) + Send + Sync>>,       // between the canonical check and the open (R3)
  after_metadata:  Option<Box<dyn Fn(&RelPath) + Send + Sync>>,       // between the metadata read and the read
  before_validate: Option<Box<dyn Fn(&'static str, &mut Value) + Send + Sync>>,  // corrupt a built document
  on_open:         Option<Box<dyn Fn(&RelPath) + Send + Sync>>,       // log of every file opened
}
Reader::subscribe_with(source: EventSource) -> Result<Subscription, ReaderError>
EventSource: a test channel of SourceEvent, or StartError to fail the backend start
SourceEvent = Raw(RelPathBuf, RawKind) | Error | Rescan | Lost | RootGone | Panic
Debouncer::new(&Limits)
Debouncer::push(RawEvent, now: Instant)
Debouncer::settle(now: Instant, probe: &dyn Probe) -> Settled
Probe { fn kind(&self, &RelPath) -> EntryKind; fn list(&self, &RelPath) -> Vec<(RelPathBuf, EntryKind)> }
Settled { resources: Vec<ResourceRef>, watch_add: Vec<RelPathBuf>, watch_drop: Vec<RelPathBuf> }
```

- `stream.rs` drives overflow, gap, every `EndReason` and the start failure only through `subscribe_with` and the
  `Debouncer`.
- `trust.rs` drives the check-to-open swap and the growing file through `after_check` and `after_metadata`, and
  proves that `document_content` and the `feature.json` cases open nothing through `on_open`.
- `schema.rs` drives `Malformed` on each read through `before_validate`.
