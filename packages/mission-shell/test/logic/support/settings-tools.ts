// The host recorder, view reader and intent details shared by the External tools session tests (029 review round 3,
// OP-01): settings-tools-intents, settings-tools-session and settings-tools-stale.
import { SCHEMA_VERSION, type RequestEnvelope } from '@moes-media/mission-ui/src/contract/settings/index';
import type { ExternalToolsView } from '../../../../mission-ui/src/logic/external-tools-types';
import type { SettingsPort } from '../../../src/controller/settings-port';
import type { ShellHost } from '../../../src/core/host';

export type HostMember = 'readPreferences' | 'applyPreferencesPatch' | 'readToolInventory' | 'rescanTools' | 'testTool' | 'browseExecutable';
export const HOST_MEMBERS: readonly HostMember[] = ['readPreferences', 'applyPreferencesPatch', 'readToolInventory', 'rescanTools', 'testTool', 'browseExecutable'];
/** The host members an intent can call (the reads are the visit's). */
const INTENT_MEMBERS: readonly HostMember[] = ['applyPreferencesPatch', 'rescanTools', 'testTool', 'browseExecutable'];

export interface Call {
  readonly member: HostMember;
  readonly envelope: RequestEnvelope;
  readonly request: unknown;
}

export interface Recorded {
  readonly host: ShellHost;
  readonly calls: Call[];
  count(member: HostMember): number;
  of(member: HostMember): Call[];
  /** The calls an intent made: everything but the reads. */
  intentCalls(): Call[];
}

/** `base` with every settings call recorded (member, envelope, request); presence follows `base` at call time. */
export function recorded(base: ShellHost): Recorded {
  const calls: Call[] = [];
  const host: ShellHost = {};
  Object.defineProperty(host, 'capabilities', { enumerable: true, get: () => base.capabilities });
  for (const member of HOST_MEMBERS) {
    Object.defineProperty(host, member, {
      enumerable: true,
      get: () => {
        const call = base[member] as ((...args: unknown[]) => unknown) | undefined;
        if (call === undefined) return undefined;
        return (...args: unknown[]) => {
          calls.push({ member, envelope: args[0] as RequestEnvelope, request: args[1] });
          return call(...args);
        };
      },
    });
  }
  const of = (member: HostMember): Call[] => calls.filter((call) => call.member === member);
  return { host, calls, count: (member) => of(member).length, of, intentCalls: () => calls.filter((call) => INTENT_MEMBERS.includes(call.member)) };
}

/** The session's External tools view; a session without one is an error. */
export function view(session: SettingsPort): ExternalToolsView {
  const current = session.toolsView?.();
  if (current === undefined) throw new Error('the session has no toolsView');
  return current;
}

export const testDetail = (tool: string, location?: string): unknown => ({
  schemaVersion: SCHEMA_VERSION,
  tool,
  candidate: location === undefined ? { kind: 'automatic' } : { kind: 'custom', location },
});
export const browseDetail = (tool: string): unknown => ({ schemaVersion: SCHEMA_VERSION, tool });
export const applyDetail = (tool: string, location: string): unknown => ({ schemaVersion: SCHEMA_VERSION, scope: 'device', set: { [`tools.${tool}.customLocation`]: location } });
export const resetDetail = (tool: string): unknown => ({ schemaVersion: SCHEMA_VERSION, scope: 'device', reset: [`tools.${tool}.customLocation`] });
export const RESCAN = { schemaVersion: SCHEMA_VERSION };
