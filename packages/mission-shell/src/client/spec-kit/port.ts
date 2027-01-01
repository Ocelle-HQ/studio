/**
 * The `SpecKitClient` port (018 ADR 0001, contracts/client-port.md § Port): the seven reads of the Spec Kit read model,
 * a change subscription and the connection state of the Mission Status port. Parameters, success bodies, refusals and
 * change events come from the generated Spec Kit types by deep import; only `ConnectionState` is imported from the
 * Mission Status port. The port performs no I/O. Scaffold: the functions are not implemented yet.
 */
import type { components, operations } from '@moes-media/mission-ui/src/contract/spec-kit.types.generated';
import type { ConnectionState } from '../port';

/** The seven reads of the contract. `streamChanges` is reached through `subscribe`. */
export type SpecKitReadOp = 'getProject' | 'listFeatures' | 'getFeature' | 'listDocuments' | 'getDocumentContent' | 'getTasks' | 'listWorkflowRuns';

/** Path and query parameters of a read, exactly as generated. */
export type SpecKitParams<Op extends SpecKitReadOp> = operations[Op]['parameters'];

/** The `200` `application/json` body of a read. */
export type SpecKitOk<Op extends SpecKitReadOp> = operations[Op]['responses'][200]['content']['application/json'];

type SpecKitRefusalStatus<Op extends SpecKitReadOp> = Exclude<keyof operations[Op]['responses'], 200 | 'default'>;

/** Every declared `application/problem+json` refusal of the read, in the `{ status, body }` shape of `Refusal<Op>` of
 *  client/port.ts; `never` for a read that declares none, so `not-found` exists only where the schema declares a 404. */
export type SpecKitRefusal<Op extends SpecKitReadOp> = {
  [S in SpecKitRefusalStatus<Op>]: operations[Op]['responses'][S] extends { content: { 'application/problem+json': infer B } }
    ? { status: number; body: B }
    : never;
}[SpecKitRefusalStatus<Op>];

/** The reads that declare a 404, derived from the generated operations (never listed here). */
export type SpecKitNotFoundOp = { [Op in SpecKitReadOp]: [SpecKitRefusal<Op>] extends [never] ? never : Op }[SpecKitReadOp];

/** The outcome of a read. A read never rejects. `malformed` and `unsupported-version` come from `checkEnvelope` only. */
export type SpecKitResult<Op extends SpecKitReadOp> =
  | { ok: true; value: SpecKitOk<Op> }
  | { ok: false; refusal: SpecKitRefusal<Op> }
  | { ok: false; unavailable: 'service-missing' | 'transport' }
  | { ok: false; unavailable: 'malformed'; detail: string }
  | { ok: false; unavailable: 'unsupported-version'; received: string };

/** One event of the generated change stream. */
export type SpecKitChangeEvent = components['schemas']['ChangeEvent'];

/** The port-only end of a stream: it arrives once, and nothing follows it. */
export type SpecKitFailedChange = { kind: 'failed'; reason: 'unavailable' | 'malformed' | 'unsupported-version'; received?: string };

/** One change of the stream: a generated event, or the port-only `failed`. */
export type SpecKitChange = SpecKitChangeEvent | SpecKitFailedChange;

export interface SpecKitClient {
  getProject(p: SpecKitParams<'getProject'>): Promise<SpecKitResult<'getProject'>>;
  listFeatures(p: SpecKitParams<'listFeatures'>): Promise<SpecKitResult<'listFeatures'>>;
  getFeature(p: SpecKitParams<'getFeature'>): Promise<SpecKitResult<'getFeature'>>;
  listDocuments(p: SpecKitParams<'listDocuments'>): Promise<SpecKitResult<'listDocuments'>>;
  getDocumentContent(p: SpecKitParams<'getDocumentContent'>): Promise<SpecKitResult<'getDocumentContent'>>;
  getTasks(p: SpecKitParams<'getTasks'>): Promise<SpecKitResult<'getTasks'>>;
  listWorkflowRuns(p: SpecKitParams<'listWorkflowRuns'>): Promise<SpecKitResult<'listWorkflowRuns'>>;
  /** streamChanges. Returns the unsubscribe function. */
  subscribe(listener: (c: SpecKitChange) => void): () => void;
  readonly connection: { readonly state: ConnectionState; onChange(l: (s: ConnectionState) => void): () => void };
}

/** The outcome of `checkEnvelope`. */
export type SpecKitEnvelopeCheck =
  | { ok: true }
  | { ok: false; unavailable: 'malformed'; detail: string }
  | { ok: false; unavailable: 'unsupported-version'; received: string };

/** Checks the envelope of a document, a refusal body or a change event: its `schemaVersion` (research R2). */
export function checkEnvelope(doc: unknown): SpecKitEnvelopeCheck {
  void doc;
  throw new Error('not implemented');
}

/** The consumer rule of research R5: read everything again on a `reset` and on a gap in `seq`. */
export interface SpecKitSeqTracker {
  accept(event: SpecKitChangeEvent): { reread: boolean };
}

export function createSeqTracker(): SpecKitSeqTracker {
  throw new Error('not implemented');
}

/** The connection state an adapter moves to after a read's result or a stream's `failed` (ADR 0001). */
export function specKitConnectionStateAfter(outcome: SpecKitResult<SpecKitReadOp> | SpecKitFailedChange): ConnectionState {
  void outcome;
  throw new Error('not implemented');
}
