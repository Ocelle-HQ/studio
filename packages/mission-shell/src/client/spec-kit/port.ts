/**
 * The `SpecKitClient` port (018 ADR 0001, contracts/client-port.md § Port): the seven reads of the Spec Kit read model,
 * a change subscription and the connection state of the Mission Status port. Parameters, success bodies, refusals and
 * change events come from the generated Spec Kit types by deep import; only `ConnectionState` is imported from the
 * Mission Status port. The port performs no I/O. This directory spells no word of the Spec Kit vocabulary: it names the
 * words of ../../contract/ (research R17).
 */
import type { components, operations } from '@moes-media/mission-ui/src/contract/spec-kit.types.generated';
import { SPEC_KIT_SCHEMA_VERSION } from '../../contract/spec-kit.generated';
import { SPEC_KIT_WORDS as W } from '../../contract/spec-kit-port';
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
  | { ok: false; unavailable: SpecKitUnavailableReason }
  | SpecKitEnvelopeFailure;

/** The reasons a provider cannot serve a read. */
export type SpecKitUnavailableReason = typeof W.serviceMissing | typeof W.transport;

/** A document that fails the envelope check: produced by `checkEnvelope` only. */
export type SpecKitEnvelopeFailure =
  | { ok: false; unavailable: typeof W.malformed; detail: string }
  | { ok: false; unavailable: typeof W.unsupportedVersion; received: string };

/** One event of the generated change stream. */
export type SpecKitChangeEvent = components['schemas']['ChangeEvent'];

/** The port-only end of a stream: it arrives once, and nothing follows it. */
export type SpecKitFailedChange = {
  kind: typeof W.failed;
  reason: typeof W.unavailable | typeof W.malformed | typeof W.unsupportedVersion;
  received?: string;
};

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
export type SpecKitEnvelopeCheck = { ok: true } | SpecKitEnvelopeFailure;

const VERSION_FORM = /^\d+\.\d+$/;

/**
 * Checks the envelope of a document, a refusal body or a change event (research R2): not a plain object, or a
 * `schemaVersion` missing or not `<digits>.<digits>`, is `malformed`, with a detail naming the field; a version other
 * than the supported one is `unsupported-version`, compared exactly on major.minor (every 0.x change is breaking).
 * Full schema validation is the providing adapter's job (R9).
 */
export function checkEnvelope(doc: unknown): SpecKitEnvelopeCheck {
  if (typeof doc !== 'object' || doc === null || Array.isArray(doc)) {
    return { ok: false, unavailable: W.malformed, detail: 'the document is not an object, so it has no schemaVersion' };
  }
  const version: unknown = (doc as { schemaVersion?: unknown }).schemaVersion;
  if (version === undefined) return { ok: false, unavailable: W.malformed, detail: 'schemaVersion is missing' };
  if (typeof version !== 'string' || !VERSION_FORM.test(version)) {
    return { ok: false, unavailable: W.malformed, detail: `schemaVersion is not <digits>.<digits>: ${JSON.stringify(version)}` };
  }
  if (version !== SPEC_KIT_SCHEMA_VERSION) return { ok: false, unavailable: W.unsupportedVersion, received: version };
  return { ok: true };
}

/** The consumer rule of research R5: read everything again on a `reset` and on a gap in `seq`. */
export interface SpecKitSeqTracker {
  accept(event: SpecKitChangeEvent): { reread: boolean };
}

/** A tracker for one subscription: `reread` for a `reset`, and for a `changed` whose `seq` is not the previous + 1. */
export function createSeqTracker(): SpecKitSeqTracker {
  let previous: number | undefined;
  return {
    accept(event) {
      const gap = previous === undefined || event.seq !== previous + 1;
      previous = event.seq;
      return { reread: event.kind === W.reset || gap };
    },
  };
}

/**
 * The connection state an adapter moves to after a read's result or a stream's `failed` (ADR 0001,
 * contracts/client-port.md § Port): ok and a declared refusal are `connected`, `service-missing` is degraded,
 * `transport` and an unavailable stream are `reconnecting`, and a document that fails the envelope check is
 * `degraded: contract-mismatch`.
 */
export function specKitConnectionStateAfter(outcome: SpecKitResult<SpecKitReadOp> | SpecKitFailedChange): ConnectionState {
  if ('kind' in outcome) return outcome.reason === W.unavailable ? 'reconnecting' : 'degraded: contract-mismatch';
  if (outcome.ok || 'refusal' in outcome) return 'connected';
  switch (outcome.unavailable) {
    case W.serviceMissing:
      return 'degraded: service-missing';
    case W.transport:
      return 'reconnecting';
    default:
      return 'degraded: contract-mismatch';
  }
}
