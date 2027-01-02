# Data model: Spec Kit read model 0.1 (018)

These are the component schemas of `contracts/spec-kit/read-model/openapi.yaml`, under the rules of research R9:

- every object has `additionalProperties: false`;
- optional means "may be absent", and nothing is ever `null`;
- every union has a required discriminator whose value is a **string** `const` in each branch (never a boolean or a
  number: ajv's `discriminator` keyword and serde's internal tags both need string tags);
- every integer has a range.

Integer ranges are checked by ajv in the contract gate. The Rust structs check shape only (R9), and 019's provider
validates a document against the schema before it serves it.

`Count` is an integer from 0 to 1000000. `Size` is an integer from 0 to 9007199254740991. `RelPath` is a string
from 1 to 1024 characters, relative to the project root, `/`-separated, with no `..` segment and no leading `/`.

## Version field

`schemaVersion` (string, pattern `^0\.[0-9]+$`, required) is carried by:

- every top-level response document, next to its payload;
- every `ChangeEvent`, in both branches;
- the `NotFound` refusal body.

So every document the contract defines carries its version (FR-001), and the port can detect an unsupported version on
a read, on a refusal and on the stream. While the major is 0, every schema change raises the minor (R2), and a
consumer accepts only the exact `major.minor` it was built for.

## Project (`getProject`)

| Field | Type | Notes |
|---|---|---|
| `kind` | enum `spec-kit` | R6. A new value is a schema change (R2). |
| `specKitVersion` | `KnownString` \| `UnknownValue` | discriminator `state`; unknown reasons `no-marker` or `unreadable` |
| `integration` | `KnownString` \| `UnknownValue` | discriminator `state`; unknown reasons `not-recorded` or `unreadable` |
| `constitution` | `{ state: 'present', path: RelPath }` \| `{ state: 'absent' }` | discriminator `state` (string const) |
| `featureDirectory` | `RelPath` | normally `specs` |
| `featureCount` | `Count` | equals the length of `listFeatures`'s `features` (coherence, below) |

- `KnownString`: `{ state: 'known', value: string(1..128) }`
- `UnknownValue`: `{ state: 'unknown', reason: 'no-marker' | 'unreadable' | 'not-recorded' }`

`UnknownValue` is one shared component. The reasons that apply to each field are fixed here, and the coherence check
(R10) rejects a reason outside a field's set:

| Field | Reasons | Meaning |
|---|---|---|
| `specKitVersion` | `no-marker`, `unreadable` | the project has no version file; the version file exists but cannot be read |
| `integration` | `not-recorded`, `unreadable` | the init options record no integration; they cannot be read |
| `FeatureSummary.title` | `not-recorded`, `unreadable` | the spec has no first heading; the spec cannot be read |

## Feature list (`listFeatures`) and feature (`getFeature`)

`FeatureSummary`:

| Field | Type |
|---|---|
| `id` | string, pattern `^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$`: the directory name |
| `title` | `KnownString` \| `UnknownValue`: the spec's first heading text, or unknown |
| `path` | `RelPath` |
| `stage` | `Stage` |
| `documentCount` | `Count` |
| `taskCount` | `{ total: Count, checked: Count }` |

`listFeatures` returns `{ schemaVersion, features: FeatureSummary[] }`. The list is ordered by `id` ascending, and
may be empty (situation `empty-project`).

`getFeature(featureId)` returns `FeatureDetail`: `schemaVersion`, every field of `FeatureSummary`, plus:

- `documents: DocumentRef[]`;
- `unknown: UnknownEntry[]`;
- `checklists: ChecklistSummary[]`.

It answers 404 `NotFound` with a `feature` resource for an unknown id.

## Stage and evidence (FR-003, FR-003a)

`Stage` is discriminated on `state`, with a string `const` in each branch (R9):

- `{ state: 'known', value: 'specified' | 'clarified' | 'planned' | 'tasked' | 'implementing' | 'done', evidence: Evidence[] (minItems 1) }`
- `{ state: 'unknown', evidence: Evidence[] }`

The union is split so that `minItems` applies only to the known branch. A consumer reads the stage name as `value`
when `state` is `known`, and as `unknown` otherwise.

`Evidence` is discriminated on `kind`. The kinds and their fields are in
[contracts/stage-derivation.md](contracts/stage-derivation.md).

## Documents (`listDocuments`, `getDocumentContent`)

`DocumentRef`:

| Field | Type |
|---|---|
| `kind` | enum `spec`, `plan`, `tasks`, `research`, `data-model`, `quickstart`, `checklist`, `contract`, `other`, `unknown` |
| `path` | `RelPath` |
| `size` | `Size` |

`listDocuments(featureId)` returns `{ schemaVersion, documents: DocumentRef[] }`, equal to the feature's
`FeatureDetail.documents` (coherence, below). It answers 404 with a `feature` resource for an unknown feature.

`getDocumentContent(featureId, path)` returns `DocumentContent`. It answers 404 with a `feature` resource for an
unknown feature, and with a `document` resource for a known feature and an unknown path. The content is one of,
discriminated on `encoding`:

- `{ schemaVersion, encoding: 'utf-8', path, size, truncated: boolean, text: string }`. When `truncated` is true,
  `text` holds at most 262144 UTF-8 bytes (`DOCUMENT_TEXT_CAP`, R7) and `size` is the original file's size. When
  `truncated` is false, `size` equals the UTF-8 byte length of `text`.
- `{ schemaVersion, encoding: 'binary', path, size }`

## Tasks (`getTasks`)

`getTasks(featureId)` returns `Tasks`, discriminated on `state` (string const):

- `{ schemaVersion, state: 'present', path: RelPath, groups: TaskGroup[], unknown: UnknownEntry[] }`: the feature has
  a tasks document;
- `{ schemaVersion, state: 'absent' }`: the feature exists and has no tasks document (situation `spec-only`). This is a
  success, not a refusal.

It answers 404 with a `feature` resource for an unknown feature only.

- `TaskGroup`: `{ title: string(0..512), line: Count, tasks: Task[] }`. The groups are the document's headings, in
  order, and a group with an empty title holds the tasks before the first heading.
- `Task`:
  - `{ line: Count, checked: boolean, text: string(0..4096) }`;
  - optional `id` (pattern `^T[0-9]{3,4}$`), `parallel: boolean`, and `story` (pattern `^US[0-9]{1,3}$`): the
    stock template's markers.

## Unknown entries (FR-004)

`UnknownEntry`: `{ path: RelPath, rawKind: enum 'file' | 'section' | 'task-line' | 'front-matter', line?: Count }`.

The raw text is never copied into the model, which keeps the size bounded. "Absent" is an empty array. "Unknown" is
an entry in the array, never a missing field.

## Checklists

`ChecklistSummary`: `{ path: RelPath, total: Count, checked: Count }`.

## Workflow runs (`listWorkflowRuns`)

`listWorkflowRuns` returns `{ schemaVersion, runs: WorkflowRun[] }`.

`WorkflowRun`:

| Field | Type |
|---|---|
| `id` | string(1..128) |
| `workflow` | string(1..128) |
| `state` | enum `running`, `completed`, `failed`, `paused`, `unknown` |
| `featureId` | optional; the same pattern as a feature `id` |
| `startedAt` | optional; RFC 3339 string, `format: date-time` |
| `endedAt` | optional; RFC 3339 string, `format: date-time` |
| `steps` | `{ id: string(1..128), state: <same enum> }[]` |

## Change stream (`streamChanges`)

A `ChangeEvent` is discriminated on `kind`:

- `{ schemaVersion, kind: 'changed', seq: Seq, resource: ResourceRef }`
- `{ schemaVersion, kind: 'reset', seq: Seq, reason: 'opened' | 'gap' | 'provider-restart' | 'overflow' }`

`Seq` is an integer from 1 to 9007199254740991. Its scope is **one subscription** (R5):

- every subscription, a new one after a provider restart included, opens with a `reset` at `seq` 1. Its reason is
  `opened`, or `provider-restart` when the subscription replaces one that the provider's restart ended;
- within a subscription, `seq` increases by exactly 1 per event and never restarts;
- a consumer reads everything again on any `reset`, and treats any `seq` other than previous + 1 as a gap.

`ResourceRef` is discriminated on `type`:

- `{ type: 'project' }`
- `{ type: 'feature-list' }`
- `{ type: 'feature', featureId }`
- `{ type: 'documents', featureId }`
- `{ type: 'document', featureId, path }`
- `{ type: 'tasks', featureId }`
- `{ type: 'workflow-runs' }`

**Reads a change covers.** A `changed` event names the resource whose files changed. Because reads share fields
(§ Coherence), one change can alter more than the read of that resource. The event covers every read below, and a
consumer reads all of them again; a provider that changes any other read must emit another event for it.

| `resource.type` | Reads the event covers |
|---|---|
| `project` | `getProject` |
| `feature-list` | `listFeatures`, `getProject` (`featureCount`), and every read of each feature added or removed |
| `feature` F | `getFeature` F, `listFeatures` (F's summary) |
| `documents` F | `listDocuments` F, `getFeature` F (`documents`, `documentCount`, evidence, stage), `listFeatures`, and `getDocumentContent` F path for each document added or removed |
| `document` F, path | `getDocumentContent` F path, and every read that `documents` F and `tasks` F cover (an edit can change the title, the evidence, the tasks) |
| `tasks` F | `getTasks` F, `getFeature` F (`taskCount`, `task-count` evidence, stage), `listFeatures` |
| `workflow-runs` | `listWorkflowRuns`, and `getFeature` and `listFeatures` for each feature a changed run names (`workflow-run` evidence) |

## Errors

Exactly four reads declare a 404 `application/problem+json` body: `getFeature`, `listDocuments`,
`getDocumentContent` and `getTasks`. `getProject`, `listFeatures`, `listWorkflowRuns` and `streamChanges` declare no
refusal. The body is `NotFound`:

`{ schemaVersion, type: 'not-found', title: string(1..256), resource: ResourceRef }`

`resource` is `{ type: 'feature', featureId }` for an unknown feature, and `{ type: 'document', featureId, path }` for
an unknown path of a known feature. No other value is valid, and the check enforces it on the examples.

All other failures (unavailable, malformed, unsupported version) belong to the port (FR-012a). They are not wire
responses. See [contracts/client-port.md](contracts/client-port.md).

## Coherence across operations (one view)

The operations of one view describe one project, so their documents must agree. A **view** is the set of documents the
stub serves at one moment: a situation of the fixtures, or, for the change script, its base situation with the
replacements of steps 1 to n applied in order (the view after step n). The coherence check (R10) applies rules 1 to 4
and rule 6 to every situation of the fixtures and to the view after every step of the change script, and rule 5 to
every example and fixture, the replacement documents included:

1. Each `listFeatures` summary equals the `FeatureSummary` fields of the same feature's `getFeature` detail.
2. `featureCount` of `getProject` equals the length of `features`.
3. `documentCount` equals the length of `documents`, and `listDocuments` returns the same list as the detail.
4. `taskCount.total` and `taskCount.checked` equal the feature's `task-count` evidence item, and equal the count of all
   tasks and of checked tasks over the `getTasks` groups. With `getTasks` `absent`, `taskCount` is `{ 0, 0 }` and there
   is no `task-count` item.
5. Every `UnknownValue` reason is in its field's set (table above).
6. The view is complete, and serves nothing beyond what it lists:
   - for each feature in `listFeatures`, the view serves `getFeature`, `listDocuments` and `getTasks` of that feature
     (`getTasks` is `absent` for a feature with no tasks document, never missing);
   - for each document that a feature's `listDocuments` lists, the view serves `getDocumentContent` of that feature
     and path;
   - the view serves no `getFeature`, `listDocuments`, `getTasks` or `getDocumentContent` for a feature id that is not
     in `listFeatures`, and no `getDocumentContent` for a path its feature does not list.

   So the declared 404 (§ Errors) answers exactly the ids and paths the view does not list, and a listed feature or
   document never answers it.

A failure names the situation (for a script view, the base situation and the step's `seq`), the feature id, the two
operations and the field; for rule 6, the missing or extra read with its parameters.

The derivation check ([contracts/stage-derivation.md](contracts/stage-derivation.md), invariants 1 to 8) also runs on
every `getFeature` document of every post-step view.

**The change script's steps.** Each step of `changes.yaml` (client-port.md § Scripted sequence) is checked twice:

- every replacement's read is one the step's event covers (§ Change stream, Reads a change covers); a reset covers
  every read but carries no replacement;
- the view after the step satisfies rules 1 to 4, rule 6 and the derivation invariants. A step that replaces only
  part of what its change alters fails: `getTasks` without `getFeature` and `listFeatures` fails rule 1 or rule 4; a
  feature added without its `getTasks`, or a document listed without its `getDocumentContent`, fails rule 6.

A replacement replaces or adds a read; it never removes one. A step that removes a feature or a document would leave
its reads served and fail rule 6, so the change script has no such step.

## Operations: the coverage set (FR-011)

`getProject`, `listFeatures`, `getFeature`, `listDocuments`, `getDocumentContent`, `getTasks`, `listWorkflowRuns`
and `streamChanges`.

These are eight operations: seven resource kinds plus the stream, which matches SC-001.
