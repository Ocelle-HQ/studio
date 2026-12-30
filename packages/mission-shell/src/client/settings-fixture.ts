// The settings fixture host (FR-007, FR-011; mission 030 plan D12). The named examples of
// contracts/studio/settings/fixtures arrive by JSON import, and `createSettingsFixtureHost` is a ShellHost that declares
// any capability set and answers every settings member from those fixtures. It is reached only through the ./testing
// entry: the boundary lint (eslint.config.mjs, SHELL_BOUNDARY_PATTERNS) and test/logic/settings-boundary.test.ts keep the
// fixture JSON out of the production entries. No I/O, no time, no randomness.
//
// Like every host it enforces its own declared capabilities (contract § Host enforcement, FR-030): a request they do not
// grant is answered `not-permitted`, and without `tools.edit-path` it omits the snapshot's `device` member and every
// observation location. Settings literals come from mission-ui's constants (this file is outside the data-driven
// allow-list): each tuple below is taken apart in the contract table's order.
import desktopJson from '../../../../contracts/studio/settings/fixtures/desktop.json' with { type: 'json' };
import dashboardJson from '../../../../contracts/studio/settings/fixtures/dashboard.json' with { type: 'json' };
import noCapabilitiesJson from '../../../../contracts/studio/settings/fixtures/no-capabilities.json' with { type: 'json' };
import hostLabelJson from '../../../../contracts/studio/settings/fixtures/capabilities-host-label.json' with { type: 'json' };
import inventoryDesktopJson from '../../../../contracts/studio/settings/fixtures/inventory-desktop.json' with { type: 'json' };
import inventoryDashboardJson from '../../../../contracts/studio/settings/fixtures/inventory-dashboard.json' with { type: 'json' };
import inventoryEmptyJson from '../../../../contracts/studio/settings/fixtures/inventory-empty.json' with { type: 'json' };
import inventoryRunningJson from '../../../../contracts/studio/settings/fixtures/inventory-running.json' with { type: 'json' };
import inventoryPartialJson from '../../../../contracts/studio/settings/fixtures/inventory-partial.json' with { type: 'json' };
import degradedJson from '../../../../contracts/studio/settings/fixtures/degraded.json' with { type: 'json' };
import optionalOnlyJson from '../../../../contracts/studio/settings/fixtures/optional-only.json' with { type: 'json' };
import totalsJson from '../../../../contracts/studio/settings/fixtures/totals.json' with { type: 'json' };
import observationUntestedJson from '../../../../contracts/studio/settings/fixtures/observation-untested.json' with { type: 'json' };
import permissionDeniedJson from '../../../../contracts/studio/settings/fixtures/observation-permission-denied.json' with { type: 'json' };
import snapshotDesktopJson from '../../../../contracts/studio/settings/fixtures/snapshot-desktop.json' with { type: 'json' };
import snapshotDashboardJson from '../../../../contracts/studio/settings/fixtures/snapshot-dashboard.json' with { type: 'json' };
import snapshotNoProjectJson from '../../../../contracts/studio/settings/fixtures/snapshot-no-project.json' with { type: 'json' };
import browseOkJson from '../../../../contracts/studio/settings/fixtures/result-browse-ok.json' with { type: 'json' };
import {
  CAPABILITIES,
  FAILURE_CODES,
  SCHEMA_VERSION,
  decodeCapabilities,
  decodeInventory,
  decodeSnapshot,
  locationFieldTool,
} from '@moes-media/mission-ui/src/contract/settings/index';
import type {
  Capability,
  CapabilitySet,
  DecodeResult,
  JsonValue,
  Outcome,
  PreferencesPatch,
  PreferencesSnapshot,
  RequestEnvelope,
  SettingsResult,
  ToolInventory,
  ToolObservation,
} from '@moes-media/mission-ui/src/contract/settings/index';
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

const input = (fixture: { readonly input: unknown }): JsonValue => fixture.input as JsonValue;

/** The named examples by their `input` documents (frozen; the host answers copies). */
export const settingsFixtures: SettingsFixtures = Object.freeze({
  desktop: input(desktopJson),
  dashboard: input(dashboardJson),
  'no-capabilities': input(noCapabilitiesJson),
  'capabilities-host-label': input(hostLabelJson),
  'inventory-desktop': input(inventoryDesktopJson),
  'inventory-dashboard': input(inventoryDashboardJson),
  'inventory-empty': input(inventoryEmptyJson),
  'inventory-running': input(inventoryRunningJson),
  'inventory-partial': input(inventoryPartialJson),
  degraded: input(degradedJson),
  'optional-only': input(optionalOnlyJson),
  totals: input(totalsJson),
  'observation-untested': input(observationUntestedJson),
  'observation-permission-denied': input(permissionDeniedJson),
  'snapshot-desktop': input(snapshotDesktopJson),
  'snapshot-dashboard': input(snapshotDashboardJson),
  'snapshot-no-project': input(snapshotNoProjectJson),
});

// The contract tables, in order (constants.ts keeps each table's order; host-settings.test.ts pins the host's answers).
const [SETTINGS_READ, SETTINGS_WRITE, TOOLS_OBSERVE, TOOLS_SCAN, TOOLS_TEST, TOOLS_BROWSE, TOOLS_EDIT_PATH] = CAPABILITIES;
const [, , HOST_FAILED, , , , NOT_PERMITTED] = FAILURE_CODES;

/** A fixture the contract pins as valid; a decode failure means the fixture set itself is broken. */
function valid<T>(name: string, decoded: DecodeResult<T>): T {
  if (!decoded.ok) throw new Error(`settings fixture ${name} does not decode (${decoded.error.code} at ${decoded.error.path})`);
  return decoded.value;
}

const DESKTOP_SNAPSHOT: PreferencesSnapshot = valid('snapshot-desktop', decodeSnapshot(settingsFixtures['snapshot-desktop']));
const DESKTOP_INVENTORY: ToolInventory = valid('inventory-desktop', decodeInventory(settingsFixtures['inventory-desktop']));
const DASHBOARD_INVENTORY: ToolInventory = valid('inventory-dashboard', decodeInventory(settingsFixtures['inventory-dashboard']));
const BROWSE_LOCATION: string = browseOkJson.input.result.outcome.value.location;

const CAPABILITY_FIXTURES: Readonly<Record<SettingsCapabilityFixture, JsonValue>> = {
  desktop: settingsFixtures.desktop,
  dashboard: settingsFixtures.dashboard,
  'no-capabilities': settingsFixtures['no-capabilities'],
  'capabilities-host-label': settingsFixtures['capabilities-host-label'],
};

/** The observation without its location. */
function withoutLocation(row: ToolObservation): ToolObservation {
  const { location, ...rest } = row;
  void location;
  return rest;
}

/**
 * A host that declares `options.capabilities` (a capability fixture by name or any list of names; default `desktop`)
 * and answers every settings member from the fixtures, echoing the envelope:
 * - `capabilities()`: the capability document (a copy of the fixture's, or one listing the given names);
 * - `readPreferences`: snapshot-desktop, with `project` following the envelope's binding and no `device` without
 *   `tools.edit-path`;
 * - `applyPreferencesPatch`: success, except a location patch without `tools.edit-path`;
 * - `readToolInventory` and `rescanTools`: inventory-desktop, or inventory-dashboard without `tools.edit-path`;
 * - `testTool`: the row of `request.tool` from inventory-desktop (no location without `tools.edit-path`);
 * - `browseExecutable`: the location of result-browse-ok.
 * A request its declared capabilities do not grant is answered `not-permitted` (FR-030).
 */
export function createSettingsFixtureHost(options: SettingsFixtureHostOptions = {}): ShellHost {
  const declared = options.capabilities ?? 'desktop';
  const document: JsonValue =
    typeof declared === 'string' ? CAPABILITY_FIXTURES[declared] : { schemaVersion: SCHEMA_VERSION, capabilities: [...declared] };
  const own: CapabilitySet = valid('capabilities', decodeCapabilities(document)).capabilities;
  const editPath = own.has(TOOLS_EDIT_PATH);

  const result = <T>(envelope: RequestEnvelope, outcome: Outcome<T>): Promise<SettingsResult<T>> =>
    Promise.resolve(
      envelope.projectId === undefined
        ? { schemaVersion: SCHEMA_VERSION, requestId: envelope.requestId, outcome }
        : { schemaVersion: SCHEMA_VERSION, requestId: envelope.requestId, projectId: envelope.projectId, outcome },
    );
  /** The answer when `capability` is granted, else `not-permitted`. */
  const granted = <T>(envelope: RequestEnvelope, capability: Capability, outcome: () => Outcome<T>): Promise<SettingsResult<T>> =>
    result(envelope, own.has(capability) ? outcome() : { ok: false, code: NOT_PERMITTED });

  const snapshotFor = (envelope: RequestEnvelope): PreferencesSnapshot => {
    const { device, project, ...rest } = structuredClone(DESKTOP_SNAPSHOT);
    return {
      ...rest,
      ...(editPath && device !== undefined ? { device } : {}),
      ...(envelope.projectId === undefined ? {} : { project: { ...project, projectId: envelope.projectId } }),
    };
  };
  const inventory = (): ToolInventory => structuredClone(editPath ? DESKTOP_INVENTORY : DASHBOARD_INVENTORY);
  const touchesLocation = (patch: PreferencesPatch): boolean =>
    [...Object.keys(patch.set), ...patch.reset].some((path) => locationFieldTool(path) !== undefined);

  return {
    capabilities: () => Promise.resolve(structuredClone(document)),
    readPreferences: (envelope) => granted(envelope, SETTINGS_READ, () => ({ ok: true, value: snapshotFor(envelope) })),
    applyPreferencesPatch: (envelope, patch) =>
      result<never>(envelope, own.has(SETTINGS_WRITE) && (editPath || !touchesLocation(patch)) ? { ok: true } : { ok: false, code: NOT_PERMITTED }),
    readToolInventory: (envelope) => granted(envelope, TOOLS_OBSERVE, () => ({ ok: true, value: inventory() })),
    testTool: (envelope, request) =>
      granted<ToolObservation>(envelope, TOOLS_TEST, () => {
        const row = DESKTOP_INVENTORY.tools.find((candidate) => candidate.tool === request.tool);
        if (row === undefined) return { ok: false, code: HOST_FAILED };
        const observation = structuredClone(row);
        return { ok: true, value: editPath ? observation : withoutLocation(observation) };
      }),
    browseExecutable: (envelope) => granted(envelope, TOOLS_BROWSE, () => ({ ok: true, value: { location: BROWSE_LOCATION } })),
    rescanTools: (envelope) => granted(envelope, TOOLS_SCAN, () => ({ ok: true, value: inventory() })),
  };
}
