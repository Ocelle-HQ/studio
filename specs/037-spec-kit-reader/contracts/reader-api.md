# Contract: the reader's Rust API

The public surface of `studio_spec_kit` (research R2). The hosts call this API later (#35). It is a Rust API, not a
wire contract: the wire documents it returns are the read model's (`contracts/spec-kit/read-model/`, schema 0.1,
unchanged) and the `studio_core::spec_kit` structs. The names below are normative for the plan. The squad or the
implementer may refine a signature, as long as every behaviour listed here stays observable.

## Opening

```text
Reader::open(root: &Path, limits: Limits) -> Result<Reader, ReaderError>
Limits::default()   // research R4 values; every field public, for tests
```

- `open` canonicalizes `root` once and keeps the result. It fails with `ReaderError::Unavailable` when `root` does not
  exist, is not a directory or cannot be read.
- `open` reads no Spec Kit file and starts no watcher; the first read or `subscribe` does.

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

- `Found<T>` is `Ok(T)` or `NotFound(NotFound)`. The `NotFound` names a `feature` resource for an unknown id, and a
  `document` resource for a known id with an unknown path (018 data-model § Errors).
- Every returned document has passed the schema check (R7) and carries `schemaVersion` `"0.1"`.
- `ReaderError`:
  - `Unavailable { reason: UnavailableReason }`: the root vanished or became unreadable. The reasons are a closed
    enum: `root-missing`, `root-unreadable`.
  - `Malformed { operation: &'static str, field: String }`: a document failed the schema check. This is a reader
    defect, reached in tests only through `schema::validate`.
- The reads never panic on any repository content. Tests assert this over the damaged and hostile suites.

## Change stream

```text
Reader::subscribe() -> Subscription
Subscription::recv_timeout(Duration) -> Result<StreamItem, RecvTimeout>
Subscription::try_recv() -> Option<StreamItem>
StreamItem = Event(ChangeEvent) | Ended(EndReason)
EndReason  = RootUnavailable
```

- The first item of every subscription is `Event(reset{ reason: opened, seq: 1 })`.
- Each later event has `seq` one more than the previous event of the same subscription.
- `reset` reasons emitted: `opened`, `overflow` and `gap`. `provider-restart` is never emitted by this crate (spec
  FR-015).
- After `Ended`, the subscription yields nothing more. A new `subscribe()` on a `Reader` whose root is readable again
  opens with `reset` `opened` at `seq` 1.
- Dropping a `Subscription` unregisters it. Dropping the `Reader` stops the watcher thread and ends every
  subscription.

## Diagnostics

```text
Reader::diagnostics() -> Vec<Diagnostic>     // those recorded since open, oldest first, capped at 1000 (oldest dropped)
Diagnostic { path: RelPathBuf, category: DiagnosticCategory }
DiagnosticCategory = symlink-outside-root | symlink-loop | changed-during-read | cap{ cap: CapName }
                   | not-a-feature-id | unreadable-run | unreadable-json
```

- `path` is relative to the root. A diagnostic never holds file content, an absolute path or a home directory.
- Diagnostics are not part of the wire contract and never appear in a read-model document.

## Schema check

```text
schema::validate(component: &str, document: &serde_json::Value) -> Result<(), SchemaViolation>
SchemaViolation { component, pointer, keyword }
```

This is public so the tests can seed violations. The reader calls it on every document before returning it.
