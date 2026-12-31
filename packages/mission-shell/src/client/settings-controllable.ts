// The controllable settings host (FR-026, research R10): test and story support, reached only through the ./testing
// entry. It wraps any ShellHost and lets a test hold, release, reject and reorder the answer of each settings request.
import type { Capability, FailureCode, ToolId } from '@moes-media/mission-ui/src/contract/settings/index';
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
  /** Makes the guarded entry point of `member` answer `code` from now on; `null` restores the base host's answer. */
  failWith(member: Exclude<SettingsMember, 'capabilities'>, code: HostFailure | null): void;
  /** The inventory and rescan answers keep only the rows of `tools` from now on; `null` keeps every row. */
  inventoryRows(tools: readonly ToolId[] | null): void;
}

export function createControllableSettingsHost(base: ShellHost): ControllableSettingsHost {
  return {
    host: base,
    hold: () => undefined,
    pass: () => undefined,
    held: () => 0,
    release: () => Promise.resolve(),
    reject: () => Promise.resolve(),
    setCapabilities: () => undefined,
    failWith: () => undefined,
    inventoryRows: () => undefined,
  };
}
