# Data model: Spec Kit read model 0.1 (018)

These are the component schemas of `contracts/spec-kit/read-model/openapi.yaml`, under the rules of research R9:

- every object has `additionalProperties: false`;
- optional means "may be absent", and nothing is ever `null`;
- every union has a required `const` discriminator;
- every integer has a range.

`Count` is an integer from 0 to 1000000. `Size` is an integer from 0 to 9007199254740991. `RelPath` is a string
from 1 to 1024 characters, relative to the project root, `/`-separated, with no `..` segment and no leading `/`.

## Envelope

Every top-level response document has `schemaVersion` (string, pattern `^0\.[0-9]+$`, required) next to its payload.

## Project (`getProject`)

| Field | Type | Notes |
|---|---|---|
| `kind` | enum `spec-kit` | R6. Open for future values (non-breaking). |
| `specKitVersion` | `KnownString` \| `UnknownValue` | discriminator `state` |
| `integration` | `KnownString` \| `UnknownValue` | discriminator `state` |
| `constitution` | `{ present: true, path: RelPath }` \| `{ present: false }` | discriminator `present` (boolean const) |
| `featureDirectory` | `RelPath` | normally `specs` |
| `featureCount` | `Count` | |

- `KnownString`: `{ state: 'known', value: string(1..128) }`
- `UnknownValue`: `{ state: 'unknown', reason: 'no-marker' | 'unreadable' | 'not-recorded' }`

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
may be empty (situation: no features).

`getFeature(featureId)` returns `FeatureDetail`: every field of `FeatureSummary`, plus:

- `documents: DocumentRef[]`;
- `unknown: UnknownEntry[]`;
- `checklists: ChecklistSummary[]`.

It answers 404 `not-found` for an unknown id.

## Stage and evidence (FR-003, FR-003a)

`Stage` is discriminated on `state`, with a `const` in each branch (R9):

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

`getDocumentContent(featureId, path)` returns `DocumentContent`. It answers 404 for an unknown feature or path. The
content is one of:

- `{ encoding: 'utf-8', path, size, truncated: boolean, text: string }`. When `truncated` is true, `text` holds at
  most 262144 UTF-8 bytes (`DOCUMENT_TEXT_CAP`, R7).
- `{ encoding: 'binary', path, size }`

## Tasks (`getTasks`)

`getTasks(featureId)` returns `{ schemaVersion, path: RelPath, groups: TaskGroup[], unknown: UnknownEntry[] }`, or
404 when the feature has no tasks document.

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

- `{ kind: 'changed', seq: Seq, resource: ResourceRef }`
- `{ kind: 'reset', seq: Seq, reason: 'gap' | 'provider-restart' | 'overflow' }`

`Seq` is an integer from 1 to 9007199254740991. It increases by exactly 1 per event and never restarts (R5).

`ResourceRef` is discriminated on `type`:

- `{ type: 'project' }`
- `{ type: 'feature-list' }`
- `{ type: 'feature', featureId }`
- `{ type: 'documents', featureId }`
- `{ type: 'document', featureId, path }`
- `{ type: 'tasks', featureId }`
- `{ type: 'workflow-runs' }`

## Errors

Reads that take a `featureId` or `path` declare a 404 `application/problem+json` body:
`{ type: 'not-found', title: string, resource: ResourceRef }`.

All other failures (unavailable, malformed, unsupported version) belong to the port (FR-012a). They are not wire
responses. See [contracts/client-port.md](contracts/client-port.md).

## Operations: the coverage set (FR-011)

`getProject`, `listFeatures`, `getFeature`, `listDocuments`, `getDocumentContent`, `getTasks`, `listWorkflowRuns`
and `streamChanges`.

These are eight operations: seven resource kinds plus the stream, which matches SC-001.
