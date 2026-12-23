# Contract: the `SpecKitClient` port and its stub (FR-010 to FR-014)

The decision is in [ADR 0001](../adr/0001-spec-kit-client-port.md). The port lives in
`packages/mission-shell/src/client/spec-kit/`.

## Where each piece lives

| Piece | Path | Entry |
|---|---|---|
| Generated types (`operations`, `components`) | `packages/mission-ui/src/contract/spec-kit.types.generated.ts` | deep import, as `client/port.ts` does |
| Generated runtime constants: the supported `schemaVersion` (`"0.1"`) and the schema's value lists the port uses | `packages/mission-shell/src/contract/spec-kit.generated.ts` | internal |
| The port's own vocabulary: `SPEC_KIT_CLIENT_OPERATIONS`, `SPEC_KIT_READ_OPS`, `SPEC_KIT_NOT_FOUND_OPS`, `SPEC_KIT_CHANGE_KINDS`, `SPEC_KIT_RESOURCE_TYPES`, `SPEC_KIT_FAILURE_KINDS` | `packages/mission-shell/src/contract/spec-kit-port.ts` | `.` |
| Port types, `checkEnvelope`, `createSeqTracker` | `packages/mission-shell/src/client/spec-kit/port.ts` | `.` |
| Stub | `packages/mission-shell/src/client/spec-kit/stub.ts` | `./testing` only |

`client/spec-kit/` holds no string literal of the Spec Kit vocabulary (resource names, stages, change kinds, failure
kinds). It compares against the named constants of `src/contract/`, which the data-driven gate's `ALLOW_LIST` already
covers (`**/src/contract/**`). The data-driven gate is not changed (plan decision on PLAN-FRONTEND-1-004, option a).

**Which lists are generated** (operator clarification of fork F6, research R17): schema-derived lists are generated,
into `spec-kit.generated.ts`. The port's own lists stay hand-written in the allow-listed `spec-kit-port.ts`, as the
independent side of the FR-011 coverage test: the test compares them with the schema, and a list generated from the
schema would compare the schema with itself.

## Port

```ts
import type { components, operations } from '@moes-media/mission-ui/src/contract/spec-kit.types.generated';
import type { ConnectionState } from '../port';   // the only type imported from the Mission Status port

type SpecKitReadOp = 'getProject' | 'listFeatures' | 'getFeature' | 'listDocuments' | 'getDocumentContent' | 'getTasks' | 'listWorkflowRuns';

type SpecKitParams<Op extends SpecKitReadOp> = operations[Op]['parameters'];
type SpecKitOk<Op extends SpecKitReadOp> = operations[Op]['responses'][200]['content']['application/json'];

/** Every declared application/problem+json refusal of the operation, mirroring `Refusal<Op>` of client/port.ts.
 *  `never` for an operation that declares none, so `not-found` exists only where the schema declares a 404. */
type SpecKitRefusal<Op extends SpecKitReadOp> = /* mapped over Exclude<keyof operations[Op]['responses'], 200 | 'default'> */;

/** The reads that declare a 404: getFeature, listDocuments, getDocumentContent, getTasks (derived, not listed). */
type SpecKitNotFoundOp = { [Op in SpecKitReadOp]: [SpecKitRefusal<Op>] extends [never] ? never : Op }[SpecKitReadOp];

type SpecKitResult<Op extends SpecKitReadOp> =
  | { ok: true; value: SpecKitOk<Op> }
  | { ok: false; refusal: SpecKitRefusal<Op> }                         // never where no 404 is declared
  | { ok: false; unavailable: 'service-missing' | 'transport' }
  | { ok: false; unavailable: 'malformed'; detail: string }             // produced by checkEnvelope
  | { ok: false; unavailable: 'unsupported-version'; received: string };// produced by checkEnvelope, R2

type SpecKitChange =
  | components['schemas']['ChangeEvent']                                // generated: changed, reset
  | { kind: 'failed'; reason: 'unavailable' | 'malformed' | 'unsupported-version'; received?: string }; // port only; the stream ends after it

interface SpecKitClient {
  getProject(p: SpecKitParams<'getProject'>): Promise<SpecKitResult<'getProject'>>;
  listFeatures(p: SpecKitParams<'listFeatures'>): Promise<SpecKitResult<'listFeatures'>>;
  getFeature(p: SpecKitParams<'getFeature'>): Promise<SpecKitResult<'getFeature'>>;
  listDocuments(p: SpecKitParams<'listDocuments'>): Promise<SpecKitResult<'listDocuments'>>;
  getDocumentContent(p: SpecKitParams<'getDocumentContent'>): Promise<SpecKitResult<'getDocumentContent'>>;
  getTasks(p: SpecKitParams<'getTasks'>): Promise<SpecKitResult<'getTasks'>>;
  listWorkflowRuns(p: SpecKitParams<'listWorkflowRuns'>): Promise<SpecKitResult<'listWorkflowRuns'>>;
  subscribe(listener: (c: SpecKitChange) => void): () => void;   // streamChanges
  readonly connection: { readonly state: ConnectionState; onChange(l: (s: ConnectionState) => void): () => void };
}
```

- Parameters, success bodies and refusals all come from the generated `operations`, as in `client/port.ts`. A renamed
  or moved parameter is a type error in the port and the stub, which `pnpm --filter @moes-media/mission-shell typecheck` reports.
- `SpecKitResult` is the port's own type. `Result<Op>` of `client/port.ts` is bound to the Mission Status reads, so it
  is not reused. `contract-mismatch` is not a Spec Kit reason: its counterparts are `malformed` and
  `unsupported-version`.
- A read never rejects.

**Connection state.** `ConnectionState` is imported from `client/port.ts`. An adapter, the stub included, sets it as
follows:

| Result | Connection state afterwards |
|---|---|
| `ok`, or a declared refusal | `connected` |
| `unavailable: 'service-missing'` | `degraded: service-missing` |
| `unavailable: 'transport'` | `reconnecting` |
| `unavailable: 'malformed'`, `unavailable: 'unsupported-version'`, or a stream `failed` with either reason | `degraded: contract-mismatch` |

The stub starts in `connected`.

**Runtime lists.** `SPEC_KIT_CLIENT_OPERATIONS` (method to `operationId`, `subscribe` to `streamChanges`),
`SPEC_KIT_READ_OPS`, `SPEC_KIT_NOT_FOUND_OPS`, `SPEC_KIT_CHANGE_KINDS` (including `failed`),
`SPEC_KIT_RESOURCE_TYPES` and `SPEC_KIT_FAILURE_KINDS` are runtime lists in `src/contract/spec-kit-port.ts`. A type
test asserts that each equals its union: `SpecKitReadOp`, `SpecKitNotFoundOp`, `SpecKitChange['kind']`, the
`ResourceRef['type']` union, and the failure kinds of the stub's `fail` option.

### Envelope check

```ts
function checkEnvelope(doc: unknown):
  | { ok: true }
  | { ok: false; unavailable: 'malformed'; detail: string }
  | { ok: false; unavailable: 'unsupported-version'; received: string };
```

`checkEnvelope` is a pure function in `client/spec-kit/port.ts`. It is the only producer of `malformed` and `unsupported-version` in
this mission:

- not a plain object, or `schemaVersion` missing or not a string of the form `<digits>.<digits>`: `malformed`, with a
  `detail` that names the field;
- `schemaVersion` other than the generated supported version: `unsupported-version`, with `received` set to it. The
  comparison is exact on `major.minor`, because every 0.x change is breaking (R2).

The stub sends every document it serves, every refusal body and every change event through it. Full schema validation
of a document is the providing adapter's job (019 validates before serving, R9); it reports through the same
`malformed` result.

### Sequence tracker

`createSeqTracker(): { accept(event: components['schemas']['ChangeEvent']): { reread: boolean } }` is a pure
function in `client/spec-kit/port.ts`, the consumer rule of R5 as code. `accept` answers `reread: true` for a
`reset`, and for a `changed` whose `seq` is not the previous `seq` + 1; otherwise `reread: false`. The first event of a
subscription is a `reset` at `seq` 1.

## Coverage (FR-011, SC-003)

`packages/mission-shell/test/logic/spec-kit/port-coverage.test.ts` makes three comparisons. Its oracles are generated
files, never hand lists:

1. `operationCoverage(Object.values(SPEC_KIT_CLIENT_OPERATIONS), routes.operationIds)`, using the existing function,
   with `contracts/fixtures/spec-kit.routes.json`;
2. the `kind` const values of every `ChangeEvent` branch in the generated bundle
   `contracts/fixtures/spec-kit.openapi.json` against `SPEC_KIT_CHANGE_KINDS`, minus the port-only kind `failed`;
3. the `type` const values of every `ResourceRef` branch in the same bundle against `SPEC_KIT_RESOURCE_TYPES`.

The situation list the stub tests iterate is `Object.keys(fixtures.situations)` of
`contracts/fixtures/spec-kit.fixtures.json`.

Seeded mutations, from R15, run on in-memory copies of the generated JSON:

- an extra route must fail and name the operation;
- an extra `ChangeEvent` branch with a new `kind` must fail and name the kind.

## Stub: `createSpecKitStub(options)` (FR-012, FR-012a)

Exported only from `@moes-media/mission-shell/testing` (`src/testing.ts`), never from `.`. The stub imports
`contracts/fixtures/spec-kit.fixtures.json` and `contracts/fixtures/spec-kit.changes.json` by JSON import, and does no
I/O. `src/client/spec-kit/stub.ts` is added to the ignores of the shell's import-boundary block in
`eslint.config.mjs`, beside `client/fixture.ts`.

Options:

- `fixture`: a situation name. Its type is `keyof typeof fixtures.situations`, and its default is the change script's
  `base` situation (`changes.base`), so no situation name is written in the stub.
- `fail`: per operation, either a failure or a function of the request params:
  `{ [Op in SpecKitReadOp]?: StubFailure<Op> | ((p: SpecKitParams<Op>) => StubFailure<Op> | undefined) }`.
  A function lets one request fail beside another that loads, for example one feature failing while the next loads.
  `undefined` serves the fixture.
  - `StubFailure<Op>` is `'service-missing'` or `'transport'` (the two unavailable reasons), `'malformed'`,
    `{ unsupportedVersion: string }`, or `'not-found'` only when `Op` is a `SpecKitNotFoundOp`.
    `fail: { getProject: 'not-found' }` is a type error.
  - `'malformed'` and `{ unsupportedVersion }` do not inject a result: the stub serves the fixture document with
    `schemaVersion` removed, or set to the given string, and `checkEnvelope` produces the failure.
- `hold`: a set of operations to keep pending;
- `stream`: `'script'` (the default) or `'break'`;
- `skipSeq`: a seq number to skip, which exercises gap detection.

Without `fail`, an id or path that is not in the situation answers the declared 404 refusal, with the `resource` that
data-model.md § Errors names (US2 scenario 6).

Handle:

- `release(op)`: settles every held request for that operation;
- `advance()`: emits the next scripted change, applies its replacements to the stub's view, and returns it, or returns
  `undefined` at the end;
- `drain()`: emits all remaining changes;
- `breakStream(reason)`: emits one `failed` change and then nothing.

Each `subscribe` starts its own sequence: the script's first event is the opening `reset` at `seq` 1 (R5).

The stub has no timers and no scheduler, and the no-I/O gate covers it.

## Scripted sequence: `contracts/spec-kit/read-model/changes.yaml`

The file is a **script envelope**, not a wire document. It sits outside the OpenAPI components and the construct rule:

```yaml
base: <situation name>          # a key of spec-kit.fixtures.json `situations`
steps:
  - event: <ChangeEvent>        # validated against the ChangeEvent component
    replace: [<replacement id>] # keys of spec-kit.fixtures.json `replacements`; may be empty
```

`check.mjs` validates the envelope shape, each `event` against `ChangeEvent`, and that `base` and every replacement id
exist in the fixtures JSON. A replacement is `{ op, params, document }`: after the step, the stub answers that read
with that document; for a read the view did not serve before (a new feature), it adds it. `generate.mjs` writes the
envelope as `contracts/fixtures/spec-kit.changes.json`.

A step replaces **every read its change alters**, not only the read of the resource its event names. Two rules, both
checked by `coherence.mjs` (data-model.md § Coherence, The change script's steps):

- each replacement's read is one the step's event covers (data-model.md § Change stream, Reads a change covers);
- the view after the step (the base situation with the replacements of every step so far) satisfies coherence rules 1
  to 4, the completeness rule 6 and the derivation invariants. Rule 6 makes the view serve every per-feature read of
  each listed feature and the content of each listed document, so a listed feature or document never answers a 404.

So the stub's view never contradicts itself between operations, after any step.

The base situation is `tasks-in-progress`; F is its tasked feature (stage `tasked`, 0 tasks checked). The sequence,
with the reads each step replaces:

1. `seq` 1, `reset`, reason `opened`: every subscription opens with it (no replacement);
2. `seq` 2, `changed` `tasks` F: one task of F becomes checked, so F's stage becomes `implementing` (derivation row 3).
   Replaces `getTasks` F, `getFeature` F (`taskCount`, `task-count` evidence, stage) and `listFeatures` (F's summary);
3. `seq` 3, `changed` `documents` F: a `research.md` document is added to F. Replaces `listDocuments` F, `getFeature`
   F (`documents`, `documentCount`) and `listFeatures` (F's summary), and adds `getDocumentContent` F `research.md`;
4. `seq` 4, `changed` `feature-list`: a new spec-only feature G appears. Replaces `listFeatures` (G's summary added)
   and `getProject` (`featureCount` + 1), and adds `getFeature` G, `listDocuments` G, `getTasks` G
   (`{ state: 'absent' }`) and `getDocumentContent` of G's spec;
5. `seq` 5, `reset`, reason `overflow`: the provider lost watcher events (no replacement);
6. `seq` 6, `changed` `workflow-runs`: one run that names no feature is added. Replaces `listWorkflowRuns` only.

## Tests (each maps to a scenario)

All of them live in `packages/mission-shell/test/logic/spec-kit/`, so the Node `logic` project runs them, and the
active mission-shell gate (`typecheck && test:logic`) runs that project on every pull request.

| Test | Covers |
|---|---|
| every read validates against its schema, over every situation of `spec-kit.fixtures.json` | US2 scenario 1, SC-002 |
| before any `advance()`: literal reads of the base situation (the tasked feature's stage is `tasked`; its tasks have 0 checked; `listFeatures` has its literal count of features; `listWorkflowRuns` has its literal count of runs) | US2 scenario 2 |
| the scripted sequence arrives in order, `seq` is 1 to 6, every event is valid, and after each step literal assertions written in the test hold, on every read the step alters: step 2, `getTasks` F has 1 task checked, and `getFeature` F and F's `listFeatures` summary both have `taskCount.checked` 1 and stage `implementing`; step 3, `listDocuments` F has the `research.md` entry, `getFeature` F and F's summary both have `documentCount` one higher, and `getDocumentContent` F `research.md` answers its literal content, not a 404; step 4, `listFeatures` has one more feature, with G's literal id, `getProject` has `featureCount` one higher, `getFeature` G answers G, `listDocuments` G lists only G's spec, `getDocumentContent` of that spec answers it, and `getTasks` G answers `{ state: 'absent' }`, not a 404; step 5, reads unchanged; step 6, `listWorkflowRuns` has one more run | US2 scenario 2 |
| `getDocumentContent` of the truncated fixture document answers `truncated: true`, `text` at `DOCUMENT_TEXT_CAP` and the original `size` | R7, spec edge case "Large documents" |
| a second `subscribe` opens with its own `reset` at `seq` 1 | R5 |
| port coverage, plus 2 seeded mutations | US2 scenario 3, SC-003 |
| `fail` with `'service-missing'` and with `'transport'` returns the typed unavailable failure, for every read | US2 scenario 6 |
| `fail` with `'not-found'` on each of the 4 reads that declare a 404 returns the declared refusal; a type test shows `'not-found'` is rejected on the other 3 | US2 scenario 6 |
| an id or path absent from the situation answers the declared 404 with the right `resource`; every feature id and document path the view lists answers its read, never a 404 (coherence rule 6), in the base situation and after each step | US2 scenario 6 |
| `fail` with `{ unsupportedVersion: '1.0' }` and `{ unsupportedVersion: '0.2' }` returns `unsupported-version` with that `received` and no `value`; `'malformed'` (missing `schemaVersion`) returns `malformed` and no `value`; the connection state becomes `degraded: contract-mismatch` | US2 scenario 6, R2 |
| `checkEnvelope` red cases: not an object, missing `schemaVersion`, `"1.0"`, `"0.2"`, `"0.1"` accepted | R2 |
| `fail` as a function: `getFeature` for one feature id fails while another loads, in the same stub | US2 scenario 6, FR-012a |
| a held request stays pending until `release` | US2 scenario 7 |
| `stream: 'break'` delivers `failed` and then nothing | US2 scenario 8 |
| `skipSeq`: `createSeqTracker().accept` answers `reread: true` on the event after the skipped number, and on every `reset` | R5 |
| entry surface: `.` exposes the port and its lists and no stub; `./testing` exposes `createSpecKitStub` | FR-012, CODE-BOUNDARY-003 |

**FR-014.** The existing `MissionStatusClient` behaviour tests are unchanged. The `logic` project's tests run in the
mission-shell gate and must pass unchanged. `test/port-coverage.test.ts` and `test/package.test.ts` sit in the browser
`unit` project, which the dormant `unit-tests` gate would run, and `pnpm --filter @moes-media/mission-shell typecheck` type-checks them:

- `test/port-coverage.test.ts`: its two exact key lists of the `.` and `./testing` entries (the `package entries`
  block) grow by the new exports. Nothing else in it changes.
- `test/package.test.ts`: unchanged, because no new subpath is added to the `exports` map.

The mission-shell gate-proof plant (plan, phase 4) proves that the spec-kit tests run in CI.
