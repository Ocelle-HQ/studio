# Contract: the `SpecKitClient` port and its stub (FR-010 to FR-014)

The decision is in [ADR 0001](../adr/0001-spec-kit-client-port.md). The port lives in
`packages/mission-shell/src/client/spec-kit/`.

## Port

```ts
type SpecKitReadOp = 'getProject' | 'listFeatures' | 'getFeature' | 'listDocuments' | 'getDocumentContent' | 'getTasks' | 'listWorkflowRuns';

type SpecKitResult<Op> =
  | { ok: true; value: Ok<Op> }
  | { ok: false; refusal: { status: 404; body: NotFound } }            // not found (declared ops only)
  | { ok: false; unavailable: 'service-missing' | 'transport' }         // unavailable
  | { ok: false; unavailable: 'malformed'; detail: string }             // data fails the schema
  | { ok: false; unavailable: 'unsupported-version'; received: string };// R2

type SpecKitChange =
  | { kind: 'changed'; seq: number; resource: ResourceRef }
  | { kind: 'reset'; seq: number; reason: 'gap' | 'provider-restart' | 'overflow' }
  | { kind: 'failed'; reason: 'unavailable' | 'malformed' | 'unsupported-version' }; // the stream ends after it

interface SpecKitClient {
  getProject(): Promise<SpecKitResult<'getProject'>>;
  listFeatures(): Promise<SpecKitResult<'listFeatures'>>;
  getFeature(p: { featureId: string }): Promise<SpecKitResult<'getFeature'>>;
  listDocuments(p: { featureId: string }): Promise<SpecKitResult<'listDocuments'>>;
  getDocumentContent(p: { featureId: string; path: string }): Promise<SpecKitResult<'getDocumentContent'>>;
  getTasks(p: { featureId: string }): Promise<SpecKitResult<'getTasks'>>;
  listWorkflowRuns(): Promise<SpecKitResult<'listWorkflowRuns'>>;
  subscribe(listener: (c: SpecKitChange) => void): () => void;   // streamChanges
  readonly connection: { readonly state: ConnectionState; onChange(l: (s: ConnectionState) => void): () => void };
}
```

- `Ok<Op>` comes from the generated `operations` of `spec-kit.types.generated.ts`.
- `ConnectionState` is imported from the existing `client/port.ts`, not copied.
- A read never rejects.

Every reachable value of `SPEC_KIT_CLIENT_OPERATIONS`, `SPEC_KIT_READ_OPS` and `SPEC_KIT_CHANGE_KINDS` is a runtime
list, and a type test asserts that each equals its union.

## Coverage (FR-011, SC-003)

`test/spec-kit/port-coverage.test.ts` makes three comparisons:

1. `operationCoverage(Object.values(SPEC_KIT_CLIENT_OPERATIONS), routes.operationIds)`, using the existing function;
2. the `kind` const values of the schema's `ChangeEvent` branches against `SPEC_KIT_CHANGE_KINDS`, minus the
   port-only kind `failed`;
3. the `type` values of `ResourceRef` against the port's resource list.

Seeded mutations, from R15, run on in-memory copies:

- an extra route must fail and name the operation;
- an extra event kind must fail and name the kind.

## Stub: `createSpecKitStub(options)` (FR-012, FR-012a)

The stub reads `contracts/fixtures/spec-kit.examples.json` and `spec-kit.changes.json` by JSON import, and does no
I/O.

Options:

- `fixture`: a situation name; the default is `feature-mixed`;
- `fail`: a map from operation to `'not-found' | 'unavailable' | 'malformed' | 'unsupported-version'`;
- `hold`: a set of operations to keep pending;
- `stream`: `'script'` (the default) or `'break'`;
- `skipSeq`: a seq number to skip, which exercises gap detection.

Handle:

- `release(op)`: settles every held request for that operation;
- `advance()`: emits the next scripted change, applies it to the stub's view, and returns it, or returns `undefined`
  at the end;
- `drain()`: emits all remaining changes;
- `breakStream(reason)`: emits one `failed` change and then nothing.

The stub has no timers and no scheduler, and the no-I/O gate covers it.

After `advance()`, a read returns the state the change describes. The script lists, for each step, the fixture
document that replaces the current one.

## Scripted sequence: `contracts/spec-kit/read-model/changes.yaml`

The sequence is hand-authored and validated against `ChangeEvent`:

1. `seq` 1, `tasks` of a tasked feature changes, so it becomes implementing;
2. `seq` 2, `feature` changes (its stage, the same feature);
3. `seq` 3, `feature-list` changes (a new feature appears);
4. `seq` 4, `reset` with reason `provider-restart`;
5. `seq` 5, `workflow-runs` changes.

## Tests (each maps to a scenario)

| Test | Covers |
|---|---|
| every read validates against its schema, over every fixture situation | US2 scenario 1, SC-002 |
| the scripted sequence arrives in order, `seq` is +1, every event is valid, and reads reflect each change | US2 scenario 2 |
| port coverage, plus 2 seeded mutations | US2 scenario 3, SC-003 |
| `fail` for each of the 4 kinds returns the typed failure, and `unsupported-version` returns no data | US2 scenario 6 |
| a held request stays pending until `release` | US2 scenario 7 |
| `stream: 'break'` delivers `failed` and then nothing | US2 scenario 8 |
| `skipSeq` lets a consumer helper detect the gap | R5 |
| the existing `MissionStatusClient` tests still pass, unchanged | FR-014 |
