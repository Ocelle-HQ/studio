/**
 * @moes-media/mission-shell/testing: the in-memory fixture adapter of the MissionStatusClient port, for tests, stories and
 * the hosts' own test suites. It is a separate entry so the production entry (`.`) never pulls in the fixture JSON of
 * contracts/fixtures (CODE-BOUNDARY-003). The connection-state test hook `setConnectionState` is deliberately not exported
 * here either: it stays internal to this package's tests, which import it from ./client/fixture by relative path.
 */
export { createFixtureClient } from './client/fixture';
export type { ChangesEnvelope, ExampleTable, FixtureClientOptions, RouteEntry, Scheduler } from './client/fixture';
// The settings fixtures and fixture host (mission 030 FR-007, FR-011, plan D12): reached only through this entry.
export { createSettingsFixtureHost, settingsFixtures } from './client/settings-fixture';
// The controllable settings host (mission 029 FR-026, research R10): holds, releases, rejects and reorders the settings
// answers of any host, for tests and stories. Reached only through this entry.
export { createControllableSettingsHost } from './client/settings-controllable';
export type {
  CapabilitiesAnswer,
  ControllableSettingsHost,
  HostFailure,
  SettingsMember,
} from './client/settings-controllable';
export { createSpecKitStub, type SpecKitSituation, type SpecKitStub, type SpecKitStubFailure, type SpecKitStubOptions } from './client/spec-kit/stub';
