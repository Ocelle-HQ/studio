// The settings fixture host (FR-007, FR-011; mission 030 plan D12). Scaffold: signatures only. Reached only through the
// ./testing entry.
import type { Capability, JsonValue } from '@moes-media/mission-ui/src/contract/settings/index';
import type { ShellHost } from '../core/host';

/** The capability fixtures a fixture host can declare by name. */
export type SettingsCapabilityFixture = 'desktop' | 'dashboard' | 'no-capabilities' | 'capabilities-host-label';

/** The named examples of contracts/studio/settings/fixtures that the testing entry publishes (their `input` documents). */
export type SettingsFixtureName =
  | SettingsCapabilityFixture
  | 'inventory-desktop'
  | 'inventory-dashboard'
  | 'inventory-empty'
  | 'inventory-running'
  | 'inventory-partial'
  | 'degraded'
  | 'optional-only'
  | 'totals'
  | 'observation-untested'
  | 'observation-permission-denied'
  | 'snapshot-desktop'
  | 'snapshot-dashboard'
  | 'snapshot-no-project';

export type SettingsFixtures = Readonly<Record<SettingsFixtureName, JsonValue>>;

export interface SettingsFixtureHostOptions {
  /** The capabilities the host declares: a capability fixture by name, or any list of names. Default: `desktop`. */
  readonly capabilities?: SettingsCapabilityFixture | readonly Capability[];
}

export const settingsFixtures = {} as SettingsFixtures;

export function createSettingsFixtureHost(options: SettingsFixtureHostOptions = {}): ShellHost {
  void options;
  throw new Error('not implemented');
}
