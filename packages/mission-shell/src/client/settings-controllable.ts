// The controllable settings host (FR-026, research R10): test and story support, reached only through the ./testing
// entry (the boundary lint keeps every other shell source from importing it). It wraps any ShellHost and lets a test
// hold, release, reject and reorder the answer of each settings request, answer capabilities as granted, empty, throwing
// or malformed, make any guarded entry point answer a failure code, and drop inventory rows. No I/O, no time.
import { SCHEMA_VERSION } from '@moes-media/mission-ui/src/contract/settings/index';
import type {
  Capability,
  FailureCode,
  JsonValue,
  PreferencesPatch,
  RequestEnvelope,
  ToolId,
} from '@moes-media/mission-ui/src/contract/settings/index';
import type { ShellHost } from '../core/host';

/**
 * The settings requests a test controls. `apply` and `reset` are both `applyPreferencesPatch`: a patch that only resets
 * fields is `reset`, any other is `apply`.
 */
export type SettingsMember = 'capabilities' | 'snapshot' | 'inventory' | 'test' | 'browse' | 'apply' | 'reset' | 'rescan';

/** How `capabilities()` answers. */
export type CapabilitiesAnswer =
  | { readonly kind: 'granted'; readonly capabilities: readonly Capability[] }
  | { readonly kind: 'empty' }
  | { readonly kind: 'throwing' }
  | { readonly kind: 'malformed' };

/** The failure codes a host can make a guarded entry point answer (`capability-missing` and `stale` are the shell's). */
export type HostFailure = Exclude<FailureCode, 'capability-missing' | 'stale'>;

export interface ControllableSettingsHost {
  /** The wrapped host: every member of the base host, with the settings members controlled. */
  readonly host: ShellHost;
  /** From now on, calls of `member` wait until released or rejected. */
  hold(member: SettingsMember): void;
  /** From now on, calls of `member` answer at once again; calls already held stay held. */
  pass(member: SettingsMember): void;
  /** The number of held calls of `member`. */
  held(member: SettingsMember): number;
  /** Answers the held call at `index` (default 0, the oldest); resolves once the answer is delivered. */
  release(member: SettingsMember, index?: number): Promise<void>;
  /** Rejects the held call at `index` (default 0, the oldest); resolves once the rejection is delivered. */
  reject(member: SettingsMember, index?: number): Promise<void>;
  /** How `capabilities()` answers from now on; `null` restores the base host's answer. */
  setCapabilities(answer: CapabilitiesAnswer | null): void;
  /**
   * Makes the guarded entry point of `member` answer `code` from now on; `null` restores the base host's answer.
   * `host-failed` rejects the call, `malformed-answer` answers a document that does not decode, `not-available` makes the
   * member absent (for `apply` and `reset` that is the one `applyPreferencesPatch` member), and any other code is the
   * host's failure outcome, which 030's validator passes on where the host may send it.
   */
  failWith(member: Exclude<SettingsMember, 'capabilities'>, code: HostFailure | null): void;
  /** The inventory and rescan answers keep only the rows of `tools` from now on; `null` keeps every row. */
  inventoryRows(tools: readonly ToolId[] | null): void;
}

interface Held {
  readonly answer: () => Promise<unknown>;
  readonly resolve: (value: unknown) => void;
  readonly reject: (reason: unknown) => void;
}

const MEMBERS: readonly SettingsMember[] = ['capabilities', 'snapshot', 'inventory', 'test', 'browse', 'apply', 'reset', 'rescan'];

/** A patch that only resets fields is a reset. */
const patchMember = (patch: PreferencesPatch): SettingsMember =>
  Object.keys(patch.set).length === 0 && patch.reset.length > 0 ? 'reset' : 'apply';

export function createControllableSettingsHost(base: ShellHost): ControllableSettingsHost {
  const holding = new Set<SettingsMember>();
  const queues = new Map<SettingsMember, Held[]>(MEMBERS.map((member) => [member, []]));
  const failures = new Map<SettingsMember, HostFailure>();
  let capabilitiesAnswer: CapabilitiesAnswer | null = null;
  let rows: readonly ToolId[] | null = null;

  const queue = (member: SettingsMember): Held[] => queues.get(member) ?? [];

  /** Runs `answer` now, or holds it while `member` is held. */
  function control(member: SettingsMember, answer: () => Promise<unknown>): Promise<never> {
    if (!holding.has(member)) return answer() as Promise<never>;
    return new Promise<never>((resolve, reject) => {
      queue(member).push({ answer, resolve: resolve as (value: unknown) => void, reject });
    });
  }

  /** The answer of a settings request: the failure set for its member, else the base host's (with rows dropped). */
  function answerOf(member: SettingsMember, envelope: RequestEnvelope, call: () => unknown): () => Promise<unknown> {
    const code = failures.get(member);
    if (code === 'host-failed') return () => Promise.reject(new Error(`controllable settings host: ${member} failed`));
    if (code === 'malformed-answer') return () => Promise.resolve({ schemaVersion: SCHEMA_VERSION });
    if (code !== undefined && code !== 'not-available') {
      const outcome = { ok: false, code };
      return () =>
        Promise.resolve(
          envelope.projectId === undefined
            ? { schemaVersion: SCHEMA_VERSION, requestId: envelope.requestId, outcome }
            : { schemaVersion: SCHEMA_VERSION, requestId: envelope.requestId, projectId: envelope.projectId, outcome },
        );
    }
    const keep = member === 'inventory' || member === 'rescan' ? rows : null;
    return async () => {
      const answered: unknown = await call();
      return keep === null ? answered : withRows(answered, keep);
    };
  }

  const capabilitiesDocument = (answer: CapabilitiesAnswer): JsonValue => {
    switch (answer.kind) {
      case 'granted':
        return { schemaVersion: SCHEMA_VERSION, capabilities: [...answer.capabilities] };
      case 'empty':
        return { schemaVersion: SCHEMA_VERSION, capabilities: [] };
      case 'malformed':
        return { schemaVersion: SCHEMA_VERSION, capabilities: 'all' };
      case 'throwing':
        throw new Error('controllable settings host: capabilities failed');
    }
  };

  /** Present when the base host has the member and no `not-available` is set for it. */
  const present = (members: readonly SettingsMember[], has: boolean): boolean =>
    has && !members.some((member) => failures.get(member) === 'not-available');

  const host: ShellHost = {};
  for (const [name, value] of Object.entries(base)) {
    if (typeof value === 'function') Object.defineProperty(host, name, { value: (...args: unknown[]) => (value as (...a: unknown[]) => unknown).apply(base, args), enumerable: true, configurable: true });
  }
  const define = (name: keyof ShellHost, members: readonly SettingsMember[], member: (...args: never[]) => unknown): void => {
    Object.defineProperty(host, name, {
      enumerable: true,
      configurable: true,
      get: () => (present(members, base[name] !== undefined) ? member : undefined),
    });
  };
  define('capabilities', ['capabilities'], () =>
    control('capabilities', () => {
      const answer = capabilitiesAnswer;
      if (answer === null) return Promise.resolve().then(() => base.capabilities?.());
      return Promise.resolve().then(() => capabilitiesDocument(answer));
    }),
  );
  define('readPreferences', ['snapshot'], (envelope: RequestEnvelope) =>
    control('snapshot', answerOf('snapshot', envelope, () => base.readPreferences?.(envelope))),
  );
  define('readToolInventory', ['inventory'], (envelope: RequestEnvelope) =>
    control('inventory', answerOf('inventory', envelope, () => base.readToolInventory?.(envelope))),
  );
  define('rescanTools', ['rescan'], (envelope: RequestEnvelope) =>
    control('rescan', answerOf('rescan', envelope, () => base.rescanTools?.(envelope))),
  );
  define('testTool', ['test'], (envelope: RequestEnvelope, request: Parameters<NonNullable<ShellHost['testTool']>>[1]) =>
    control('test', answerOf('test', envelope, () => base.testTool?.(envelope, request))),
  );
  define('browseExecutable', ['browse'], (envelope: RequestEnvelope, request: Parameters<NonNullable<ShellHost['browseExecutable']>>[1]) =>
    control('browse', answerOf('browse', envelope, () => base.browseExecutable?.(envelope, request))),
  );
  define('applyPreferencesPatch', ['apply', 'reset'], (envelope: RequestEnvelope, patch: PreferencesPatch) => {
    const member = patchMember(patch);
    return control(member, answerOf(member, envelope, () => base.applyPreferencesPatch?.(envelope, patch)));
  });

  async function settle(member: SettingsMember, index: number, deliver: (held: Held) => Promise<void>): Promise<void> {
    const [held] = queue(member).splice(index, 1);
    if (held === undefined) throw new Error(`controllable settings host: no held ${member} call at ${index}`);
    await deliver(held);
  }

  return {
    host,
    hold: (member) => void holding.add(member),
    pass: (member) => void holding.delete(member),
    held: (member) => queue(member).length,
    release: (member, index = 0) =>
      settle(member, index, async (held) => {
        try {
          held.resolve(await held.answer());
        } catch (error) {
          held.reject(error);
        }
      }),
    reject: (member, index = 0) =>
      settle(member, index, (held) => {
        held.reject(new Error(`controllable settings host: ${member} rejected`));
        return Promise.resolve();
      }),
    setCapabilities: (answer) => {
      capabilitiesAnswer = answer;
    },
    failWith: (member, code) => {
      if (code === null) failures.delete(member);
      else failures.set(member, code);
    },
    inventoryRows: (tools) => {
      rows = tools;
    },
  };
}

/** A settings result whose successful inventory keeps only the rows of `keep`, in their order; anything else as given. */
function withRows(answered: unknown, keep: readonly ToolId[]): unknown {
  const record = (value: unknown): Record<string, unknown> | null =>
    typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  const result = record(answered);
  const outcome = record(result?.['outcome']);
  const value = record(outcome?.['value']);
  const tools = value?.['tools'];
  if (result === null || outcome === null || outcome['ok'] !== true || value === null || !Array.isArray(tools)) return answered;
  const kept = tools.filter((row: unknown) => keep.includes(record(row)?.['tool'] as ToolId));
  return { ...result, outcome: { ...outcome, value: { ...value, tools: kept } } };
}
