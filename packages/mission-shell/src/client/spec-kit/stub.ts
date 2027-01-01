/**
 * The in-memory stub of the `SpecKitClient` port (018 contracts/client-port.md § Stub; FR-012, FR-012a). Reached only
 * through `@moes-media/mission-shell/testing`. Scaffold: every read resolves as a transport failure.
 */
import type fixtures from '../../../../../contracts/fixtures/spec-kit.fixtures.json';
import type { ConnectionState } from '../port';
import type {
  SpecKitChange,
  SpecKitChangeEvent,
  SpecKitClient,
  SpecKitFailedChange,
  SpecKitNotFoundOp,
  SpecKitParams,
  SpecKitReadOp,
  SpecKitResult,
} from './port';

/** A situation of contracts/fixtures/spec-kit.fixtures.json. */
export type SpecKitSituation = keyof typeof fixtures.situations;

/** A failure the stub injects into one read. `not-found` exists only for a read that declares a 404. `malformed` and
 *  `{ unsupportedVersion }` alter the served document, and `checkEnvelope` produces the failure. */
export type SpecKitStubFailure<Op extends SpecKitReadOp> =
  | 'service-missing'
  | 'transport'
  | 'malformed'
  | { unsupportedVersion: string }
  | (Op extends SpecKitNotFoundOp ? 'not-found' : never);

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

export function createSpecKitStub(options: SpecKitStubOptions = {}): SpecKitStub {
  void options;
  const unavailable = (): Promise<{ ok: false; unavailable: 'transport' }> => Promise.resolve({ ok: false, unavailable: 'transport' });
  const state: ConnectionState = 'connected';
  return {
    getProject: unavailable,
    listFeatures: unavailable,
    getFeature: unavailable,
    listDocuments: unavailable,
    getDocumentContent: unavailable,
    getTasks: unavailable,
    listWorkflowRuns: unavailable,
    subscribe: (listener: (c: SpecKitChange) => void) => {
      void listener;
      return () => undefined;
    },
    connection: { state, onChange: () => () => undefined },
    release: () => undefined,
    advance: () => undefined,
    drain: () => [],
    breakStream: () => undefined,
  } satisfies { [K in SpecKitReadOp]: (p: SpecKitParams<K>) => Promise<SpecKitResult<K>> } & SpecKitStub;
}
