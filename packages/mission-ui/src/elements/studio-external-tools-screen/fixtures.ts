// Element-local synthetic data for the External tools screen's stories and tests (029 research R7 "Fixtures";
// contracts/external-tools-screen.md § Stories). Data only, typed by the settings vocabulary and the view types;
// excluded from the manifest. mission-ui does not import mission-shell, so 030's fixture host is not used here.
import type { Capability, CapabilitySet, ToolId, ToolInventory, ToolObservation } from '../../contract/settings/index.js';
import type { Announcement, RowState, SavedLocations } from '../../logic/external-tools-types.js';

const set = (names: readonly Capability[]): CapabilitySet => new Set<Capability>(names);

/** A desktop host that grants every capability. */
export const DESKTOP_CAPABILITIES: CapabilitySet = set([
  'settings.read',
  'settings.write',
  'tools.observe',
  'tools.scan',
  'tools.test',
  'tools.browse',
  'tools.edit-path',
  'diagnostics.read',
]);

/** The dashboard: observe and read only (no test, browse, scan, write or path). */
export const DASHBOARD_CAPABILITIES: CapabilitySet = set(['settings.read', 'tools.observe']);

const ALL_ACTIONS = ['test', 'browse', 'set-custom-path', 'reset-to-automatic', 'open-diagnostics'] as const;

const git: ToolObservation = {
  tool: 'git',
  purpose: 'version-control',
  kind: 'cli',
  requirement: 'optional',
  source: { kind: 'automatic', via: 'search-path' },
  version: '2.47.1',
  availability: 'available',
  lastCheckedAt: '2026-12-30T09:00:00Z',
  location: '/usr/bin/git',
  actions: ALL_ACTIONS,
};

const specKitty: ToolObservation = {
  tool: 'spec-kitty',
  purpose: 'mission-workflow',
  kind: 'cli',
  requirement: 'required',
  source: { kind: 'automatic', via: 'search-path' },
  version: '1.4.0',
  requiredVersion: '1.2.0',
  availability: 'available',
  lastCheckedAt: '2026-12-30T09:00:00Z',
  location: '/usr/local/bin/spec-kitty',
  actions: ALL_ACTIONS,
};

const missionStatus: ToolObservation = {
  tool: 'mission-status',
  purpose: 'mission-status',
  kind: 'service',
  requirement: 'required',
  source: { kind: 'automatic', via: 'default-location' },
  version: '0.9.2',
  availability: 'available',
  lastCheckedAt: '2026-12-30T09:00:00Z',
  location: '/opt/mission-status/bin/mission-status',
  actions: ['test', 'open-diagnostics'],
};

const specKit: ToolObservation = {
  tool: 'specify',
  purpose: 'spec-kit',
  kind: 'cli',
  requirement: 'optional',
  source: { kind: 'automatic', via: 'environment' },
  version: '0.3.1',
  availability: 'available',
  lastCheckedAt: '2026-12-30T09:00:00Z',
  location: '/opt/spec-kit/bin/specify',
  actions: ALL_ACTIONS,
};

/** SET-03: four available rows, scan complete. */
export const HEALTHY_INVENTORY: ToolInventory = {
  schemaVersion: 1,
  scan: 'complete',
  lastCompletedScanAt: '2026-12-30T09:00:00Z',
  tools: [git, specKitty, missionStatus, specKit],
};

/**
 * SET-04: needs attention. Git available; the Spec Kitty CLI incompatible (required: viewing blocked); the Mission
 * Status service missing (required: blocked); the Spec Kit CLI missing (optional: reduced, files only).
 */
export const DEGRADED_INVENTORY: ToolInventory = {
  schemaVersion: 1,
  scan: 'complete',
  lastCompletedScanAt: '2026-12-30T09:00:00Z',
  tools: [
    git,
    { ...specKitty, version: '0.8.0', availability: 'incompatible', reason: 'contract-mismatch' },
    {
      tool: 'mission-status',
      purpose: 'mission-status',
      kind: 'service',
      requirement: 'required',
      source: { kind: 'automatic', via: 'default-location' },
      availability: 'unavailable',
      reason: 'not-found',
      lastCheckedAt: '2026-12-30T09:00:00Z',
      actions: ['test', 'open-diagnostics', 'open-setup-guidance'],
    },
    {
      tool: 'specify',
      purpose: 'spec-kit',
      kind: 'cli',
      requirement: 'optional',
      source: { kind: 'automatic', via: 'search-path' },
      availability: 'unavailable',
      reason: 'not-found',
      lastCheckedAt: '2026-12-30T09:00:00Z',
      actions: ['test', 'browse', 'set-custom-path', 'reset-to-automatic', 'open-diagnostics', 'open-setup-guidance'],
    },
  ],
};

/** A Git row whose binary may not be run. */
export const PERMISSION_DENIED_GIT: ToolObservation = { ...git, availability: 'unavailable', reason: 'permission-denied' };

/** A partial scan with three rows (no Mission Status row): one available, one untested, one checking. */
export const PARTIAL_INVENTORY: ToolInventory = {
  schemaVersion: 1,
  scan: 'partial',
  lastCompletedScanAt: '2026-12-29T18:30:00Z',
  tools: [
    git,
    {
      tool: 'spec-kitty',
      purpose: 'mission-workflow',
      kind: 'cli',
      requirement: 'required',
      source: { kind: 'automatic', via: 'search-path' },
      availability: 'untested',
      location: '/usr/local/bin/spec-kitty',
      actions: ALL_ACTIONS,
    },
    { ...specKit, availability: 'pending' },
  ],
};

/** A scan running: every row checking, no completed scan yet. */
export const RUNNING_INVENTORY: ToolInventory = {
  schemaVersion: 1,
  scan: 'running',
  tools: [
    { ...git, availability: 'pending' },
    { ...specKitty, availability: 'pending' },
    { ...missionStatus, availability: 'pending' },
    { ...specKit, availability: 'pending' },
  ],
};

/** Never scanned (view state `empty`). */
export const NEVER_SCANNED_INVENTORY: ToolInventory = { schemaVersion: 1, scan: 'never', tools: [] };

/** The dashboard's inventory: no locations, no mutating or probing action. */
export const DASHBOARD_INVENTORY: ToolInventory = {
  schemaVersion: 1,
  scan: 'complete',
  lastCompletedScanAt: '2026-12-30T09:00:00Z',
  tools: HEALTHY_INVENTORY.tools.map((row) => {
    const { location, ...rest } = row;
    void location;
    return { ...rest, actions: ['open-diagnostics'] };
  }),
};

/** Long values for the mobile story (SET-S-13). */
export const LONG_VALUES_INVENTORY: ToolInventory = {
  schemaVersion: 1,
  scan: 'complete',
  lastCompletedScanAt: '2026-12-30T09:00:00Z',
  tools: [
    {
      ...git,
      source: { kind: 'custom' },
      version: '2.47.1.windows.2-experimental-build-with-a-very-long-suffix',
      location: '/opt/toolchains/a-project-with-a-rather-long-name/vendor/version-control/git-2.47.1-portable/bin/git',
    },
    specKitty,
    missionStatus,
    specKit,
  ],
};

/** The initial row state (every field `null`, counters 0). */
export const EMPTY_ROW: RowState = {
  pending: null,
  pendingCandidate: null,
  test: null,
  browsed: null,
  failure: null,
  applied: 0,
  resetToAutomatic: 0,
};

/** Every tool's row in its initial state. */
export const EMPTY_ROWS: Readonly<Record<ToolId, RowState>> = {
  git: EMPTY_ROW,
  'spec-kitty': EMPTY_ROW,
  'mission-status': EMPTY_ROW,
  specify: EMPTY_ROW,
};

/** No custom location saved for any tool. */
export const NONE_SAVED: SavedLocations = { git: null, 'spec-kitty': null, 'mission-status': null, specify: null };

/** A saved custom location for Git. */
export const GIT_SAVED: SavedLocations = { ...NONE_SAVED, git: '/opt/git/bin/git' };

/** A long saved location for the mobile story. */
export const LONG_SAVED: SavedLocations = {
  ...NONE_SAVED,
  git: '/opt/toolchains/a-project-with-a-rather-long-name/vendor/version-control/git-2.47.1-portable/bin/git',
};

/** An accepted browse answer for Git (SET-S-09). */
export const GIT_BROWSED_ROWS: Readonly<Record<ToolId, RowState>> = {
  ...EMPTY_ROWS,
  git: { ...EMPTY_ROW, browsed: { seq: 1, location: '/opt/homebrew/bin/git' } },
};

/** A test of Git pending (SET-S-10). */
export const GIT_TESTING_ROWS: Readonly<Record<ToolId, RowState>> = {
  ...EMPTY_ROWS,
  git: { ...EMPTY_ROW, pending: 'test', pendingCandidate: { kind: 'automatic' } },
};

/** No announcement. */
export const NO_ANNOUNCEMENTS: readonly Announcement[] = [];
