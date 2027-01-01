/**
 * The in-memory stub of the `SpecKitClient` port (018 contracts/client-port.md § Stub; FR-012, FR-012a). Reached only
 * through `@moes-media/mission-shell/testing`. It serves a situation of contracts/fixtures/spec-kit.fixtures.json, plays
 * the change script of spec-kit.changes.json one step per `advance()`, and sends every document, refusal body and change
 * event through `checkEnvelope`. No I/O: the data arrives by JSON import; no timers: a held read waits for `release`.
 */
import fixturesJson from '../../../../../contracts/fixtures/spec-kit.fixtures.json' with { type: 'json' };
import changesJson from '../../../../../contracts/fixtures/spec-kit.changes.json' with { type: 'json' };
import { SPEC_KIT_SCHEMA_NOT_FOUND_TYPE, SPEC_KIT_SCHEMA_VERSION } from '../../contract/spec-kit.generated';
import {
  SPEC_KIT_CLIENT_OPERATIONS as OPS,
  SPEC_KIT_NOT_FOUND_OPS,
  SPEC_KIT_NOT_FOUND_TITLES,
  SPEC_KIT_READ_OPS,
  SPEC_KIT_WORDS as W,
} from '../../contract/spec-kit-port';
import type { ConnectionState } from '../port';
import {
  checkEnvelope,
  specKitConnectionStateAfter,
  type SpecKitChange,
  type SpecKitChangeEvent,
  type SpecKitClient,
  type SpecKitFailedChange,
  type SpecKitNotFoundOp,
  type SpecKitParams,
  type SpecKitReadOp,
  type SpecKitResult,
} from './port';

/** A situation of contracts/fixtures/spec-kit.fixtures.json. */
export type SpecKitSituation = keyof typeof fixturesJson.situations;

/** A failure the stub injects into one read. `not-found` exists only for a read that declares a 404. `malformed` and
 *  `{ unsupportedVersion }` alter the served document, and `checkEnvelope` produces the failure. */
export type SpecKitStubFailure<Op extends SpecKitReadOp> =
  | typeof W.serviceMissing
  | typeof W.transport
  | typeof W.malformed
  | { unsupportedVersion: string }
  | (Op extends SpecKitNotFoundOp ? typeof W.notFound : never);

export interface SpecKitStubOptions {
  /** The situation served; default the change script's base situation. */
  fixture?: SpecKitSituation;
  /** Per read: a failure, or a function of the request params that returns one (or `undefined` to serve the fixture). */
  fail?: { [Op in SpecKitReadOp]?: SpecKitStubFailure<Op> | ((p: SpecKitParams<Op>) => SpecKitStubFailure<Op> | undefined) };
  /** Reads kept pending until `release`. */
  hold?: Iterable<SpecKitReadOp>;
  /** `script` (the default) plays the change script; `break` ends every subscription with one `failed`. */
  stream?: 'script' | 'break';
  /** A seq number no subscription receives, so the next event shows a gap. */
  skipSeq?: number;
}

/** The stub: a `SpecKitClient` plus the handle that drives it. */
export interface SpecKitStub extends SpecKitClient {
  /** Settles every held request of the read. */
  release(op: SpecKitReadOp): void;
  /** Emits the next scripted change, applies its replacements, and returns it; `undefined` at the end. */
  advance(): SpecKitChangeEvent | undefined;
  /** Emits every remaining scripted change and returns them. */
  drain(): SpecKitChangeEvent[];
  /** Emits one `failed` change to every subscription, and then nothing. */
  breakStream(reason: SpecKitFailedChange['reason']): void;
}

/** The flat params of a fixture read. */
interface FlatParams {
  featureId?: string;
  path?: string;
}

interface FixtureRead {
  op: string;
  params: FlatParams;
  document: unknown;
}

const fixtures = fixturesJson as unknown as { situations: Record<string, FixtureRead[]>; replacements: Record<string, FixtureRead> };
const script = changesJson as unknown as { base: SpecKitSituation; steps: { event: SpecKitChangeEvent; replace: string[] }[] };

const NOT_FOUND_OPS: readonly string[] = SPEC_KIT_NOT_FOUND_OPS;

/** The key of a read in the stub's view: its operation and flat params. */
const keyOf = (op: string, params: FlatParams): string => JSON.stringify([op, params.featureId ?? null, params.path ?? null]);

/** The flat params of a port request: `featureId` from the path, the document `path` from the query. */
function flatOf(params: unknown): FlatParams {
  const p = params as { path?: { featureId?: string }; query?: { path?: string } } | undefined;
  const flat: FlatParams = {};
  if (p?.path?.featureId !== undefined) flat.featureId = p.path.featureId;
  if (p?.query?.path !== undefined) flat.path = p.query.path;
  return flat;
}

/** A NotFound body for a read of `op`: a `document` resource for a document of a known feature, else a `feature` one. */
function notFoundBody(op: string, params: FlatParams, featureKnown: boolean): Record<string, unknown> {
  const featureId = params.featureId ?? '';
  const document = op === OPS.getDocumentContent && featureKnown && params.path !== undefined;
  return {
    schemaVersion: SPEC_KIT_SCHEMA_VERSION,
    type: SPEC_KIT_SCHEMA_NOT_FOUND_TYPE,
    title: document ? SPEC_KIT_NOT_FOUND_TITLES.document : SPEC_KIT_NOT_FOUND_TITLES.feature,
    resource: document ? { type: W.document, featureId, path: params.path } : { type: W.feature, featureId },
  };
}

type AnyFailure = SpecKitStubFailure<SpecKitNotFoundOp>;
type AnyResult = SpecKitResult<SpecKitReadOp>;

interface Subscription {
  listener: (c: SpecKitChange) => void;
  seq: number;
}

export function createSpecKitStub(options: SpecKitStubOptions = {}): SpecKitStub {
  const situation = fixtures.situations[options.fixture ?? script.base] ?? [];
  const view = new Map<string, unknown>(situation.map((r) => [keyOf(r.op, r.params), r.document]));
  const held = new Set<SpecKitReadOp>(options.hold ?? []);
  const waiting = new Map<SpecKitReadOp, (() => void)[]>();
  const subscriptions = new Set<Subscription>();
  let cursor = 0;
  let broken = options.stream === 'break';

  let state: ConnectionState = 'connected';
  const stateListeners = new Set<(s: ConnectionState) => void>();
  const moveTo = (next: ConnectionState): void => {
    if (next === state) return;
    state = next;
    for (const l of [...stateListeners]) l(next);
  };

  const failureFor = (op: SpecKitReadOp, params: unknown): AnyFailure | undefined => {
    const entry = (options.fail as Record<string, AnyFailure | ((p: unknown) => AnyFailure | undefined) | undefined> | undefined)?.[op];
    return typeof entry === 'function' ? entry(params) : entry;
  };

  /** The document with its envelope altered as a `malformed` or `{ unsupportedVersion }` failure asks. */
  const altered = (doc: unknown, failure: AnyFailure | undefined): unknown => {
    if (failure === W.malformed) {
      const { schemaVersion, ...rest } = doc as Record<string, unknown>;
      void schemaVersion;
      return rest;
    }
    if (typeof failure === 'object') return { ...(doc as Record<string, unknown>), schemaVersion: failure.unsupportedVersion };
    return doc;
  };

  /** The outcome of a read now, from the view and the configured failure. */
  const answer = (op: SpecKitReadOp, params: unknown): AnyResult => {
    const failure = failureFor(op, params);
    if (failure === W.serviceMissing || failure === W.transport) return { ok: false, unavailable: failure };
    const flat = flatOf(params);
    const featureKnown = flat.featureId !== undefined && view.has(keyOf(OPS.getFeature, { featureId: flat.featureId }));
    const key = keyOf(op, flat);
    const refused = failure === W.notFound || (!view.has(key) && NOT_FOUND_OPS.includes(op));
    if (!refused && !view.has(key)) return { ok: false, unavailable: W.transport };
    const doc = altered(refused ? notFoundBody(op, flat, featureKnown || failure === W.notFound) : view.get(key), failure);
    const envelope = checkEnvelope(doc);
    if (!envelope.ok) return envelope;
    return refused ? ({ ok: false, refusal: { status: 404, body: doc } } as AnyResult) : ({ ok: true, value: doc } as AnyResult);
  };

  const settle = (op: SpecKitReadOp, params: unknown): AnyResult => {
    const result = answer(op, params);
    moveTo(specKitConnectionStateAfter(result));
    return result;
  };

  const readOf =
    (op: SpecKitReadOp) =>
    (params: unknown): Promise<AnyResult> => {
      if (!held.has(op)) return Promise.resolve(settle(op, params));
      return new Promise((resolve) => {
        const queue = waiting.get(op) ?? [];
        queue.push(() => resolve(settle(op, params)));
        waiting.set(op, queue);
      });
    };

  const fail = (sub: Subscription, change: SpecKitFailedChange): void => {
    subscriptions.delete(sub);
    moveTo(specKitConnectionStateAfter(change));
    sub.listener(change);
  };

  /** Sends one event to a subscription with its own next seq, through `checkEnvelope`. */
  const deliver = (sub: Subscription, event: SpecKitChangeEvent): void => {
    let seq = sub.seq + 1;
    if (seq === options.skipSeq) seq += 1;
    sub.seq = seq;
    const numbered = { ...event, seq };
    const envelope = checkEnvelope(numbered);
    if (envelope.ok) {
      sub.listener(numbered);
      return;
    }
    fail(
      sub,
      envelope.unavailable === W.unsupportedVersion
        ? { kind: W.failed, reason: W.unsupportedVersion, received: envelope.received }
        : { kind: W.failed, reason: W.malformed },
    );
  };

  const advance = (): SpecKitChangeEvent | undefined => {
    const step = script.steps[cursor];
    if (!step) return undefined;
    cursor += 1;
    for (const id of step.replace) {
      const r = fixtures.replacements[id];
      if (r) view.set(keyOf(r.op, r.params), r.document);
    }
    for (const sub of [...subscriptions]) deliver(sub, step.event);
    return step.event;
  };

  const opening = script.steps[0]?.event;

  const stub = {
    subscribe(listener: (c: SpecKitChange) => void): () => void {
      const sub: Subscription = { listener, seq: 0 };
      if (broken) {
        fail(sub, { kind: W.failed, reason: W.unavailable });
        return () => undefined;
      }
      subscriptions.add(sub);
      // A subscription opens with the script's opening reset at seq 1 (R5): played by the first advance(), or sent now
      // when the script has already started.
      if (cursor > 0 && opening) deliver(sub, opening);
      return () => {
        subscriptions.delete(sub);
      };
    },
    connection: {
      get state(): ConnectionState {
        return state;
      },
      onChange(l: (s: ConnectionState) => void): () => void {
        stateListeners.add(l);
        return () => stateListeners.delete(l);
      },
    },
    release(op: SpecKitReadOp): void {
      const queue = waiting.get(op) ?? [];
      waiting.delete(op);
      for (const settleOne of queue) settleOne();
    },
    advance,
    drain(): SpecKitChangeEvent[] {
      const emitted: SpecKitChangeEvent[] = [];
      for (let event = advance(); event; event = advance()) emitted.push(event);
      return emitted;
    },
    breakStream(reason: SpecKitFailedChange['reason']): void {
      broken = true;
      for (const sub of [...subscriptions]) fail(sub, { kind: W.failed, reason });
    },
  };
  const reads = Object.fromEntries(SPEC_KIT_READ_OPS.map((op) => [op, readOf(op)]));
  return Object.assign(stub, reads) as unknown as SpecKitStub;
}
