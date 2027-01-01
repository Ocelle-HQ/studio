// The one copy table of the External tools screen (029 contracts/external-tools-screen.md § Copy, data-model § Copy;
// FR-014 to FR-016, FR-018, FR-035, FR-038). Pure. The shell passes keys and codes; only the screen turns them into
// words, through these functions.
// The viewing impact is 030's `viewingImpact`, never computed here; the Spec Kit CLI is 030's tool constant.
import { DECODE_CODES, IMPACTS, REASONS, TOOL_IDS, viewingImpact } from '../contract/settings/index.js';
import type { FailureCode, Impact, InventoryTotals, ScanState, ToolId, ToolObservation, Via } from '../contract/settings/index.js';
import type { Announcement, RowFailure, SavedLocations, ScreenNotice } from './external-tools-types.js';

/** The request kind a failure belongs to: a screen-level read or rescan, or a row request. */
export type RequestKind = ScreenNotice['kind'] | RowFailure['kind'];

/** The status key of an observation (first match wins, contracts/external-tools-screen.md § Copy). */
export type StatusKey =
  | 'permission-denied'
  | 'incompatible'
  | 'unavailable-required'
  | 'unavailable-optional'
  | Exclude<ToolObservation['availability'], 'unavailable' | 'incompatible'>;

/** One total: its count as text, its label, and the two together. */
export interface TotalText {
  readonly value: string;
  readonly label: string;
  readonly text: string;
}

const [, PERMISSION_DENIED] = REASONS;
const [GIT, SPEC_KITTY, MISSION_STATUS, SPEC_KIT] = TOOL_IDS;
const [NONE, UNKNOWN, REDUCED, BLOCKED] = IMPACTS;

/** The scope statement shown before Apply. */
export const SCOPE_STATEMENT = 'Applies to this device only.';
/** The loading text (view state `loading`); it equals no scan-state label. */
export const LOADING_TEXT = 'Loading the tools.';
/** The empty-state text (view state `empty`). */
export const EMPTY_TEXT = 'No tools found yet. A scan has not run.';
/** The Spec Kit CLI's files-only sentence (FR-016). */
const FILES_ONLY = 'Missions are read from files only.';

/** The lead of each request kind's failure text. */
const LEADS: Readonly<Record<RequestKind, string>> = {
  'read-inventory': 'Could not read the tools:',
  'read-snapshot': 'Could not read the saved locations:',
  rescan: 'Rescan failed:',
  test: 'Test connection failed:',
  browse: 'Browse failed:',
  apply: 'Apply failed:',
  reset: 'Reset to automatic failed:',
};

/** The sentence of each host code, for every request kind. */
const HOST_SENTENCES: Readonly<Partial<Record<FailureCode, string>>> = {
  'not-permitted': 'the host refused this request.',
  'not-available': 'this host does not support this request.',
  'host-failed': 'the host could not complete the request.',
  'malformed-answer': "the host's answer could not be used.",
};

/** The patch validation codes (030's decode codes, the FR-024 patch codes) and their sentences. */
const PATCH_CODES: readonly FailureCode[] = DECODE_CODES;
const [, , , , INVALID_VALUE] = DECODE_CODES;
const PATCH_REJECTED = 'the change was rejected as invalid.';
const TEST_NOT_ABSOLUTE = 'the location is not an absolute location.';
const APPLY_NOT_ABSOLUTE = 'the location is not accepted as an absolute location.';

/** The sentence of a code for a request kind, or `null` when nothing is shown (FR-038). */
function sentence(kind: RequestKind, code: FailureCode): string | null {
  const host = HOST_SENTENCES[code];
  if (host !== undefined) return host;
  if (code === INVALID_VALUE && kind === 'test') return TEST_NOT_ABSOLUTE;
  if (code === INVALID_VALUE && kind === 'apply') return APPLY_NOT_ABSOLUTE;
  if (PATCH_CODES.includes(code) && (kind === 'apply' || kind === 'reset')) return PATCH_REJECTED;
  // `cancelled` shows nothing; `stale` and `capability-missing` are never shown.
  return null;
}

/** A failure's text: the request kind's lead, then the code's sentence; `null` when nothing is shown (FR-038). */
export function failureText(kind: RequestKind, code: FailureCode): string | null {
  const said = sentence(kind, code);
  return said === null ? null : `${LEADS[kind]} ${said}`;
}

/** The status key: `permission-denied` by reason first, then by availability and requirement (FR-015). */
export function statusKey(observation: ToolObservation): StatusKey {
  if (observation.reason === PERMISSION_DENIED) return 'permission-denied';
  if (observation.availability === 'unavailable') return `unavailable-${observation.requirement}`;
  return observation.availability;
}

const STATUS_LABELS: Readonly<Record<StatusKey, string>> = {
  'permission-denied': 'Permission denied',
  incompatible: 'Incompatible',
  'unavailable-required': 'Unavailable (required)',
  'unavailable-optional': 'Unavailable (optional)',
  pending: 'Checking',
  untested: 'Not tested',
  available: 'Available',
};

/** The status label of an observation: the text of its pill and of its spoken status. */
export function statusLabel(observation: ToolObservation): string {
  return STATUS_LABELS[statusKey(observation)];
}

/** The impact sentence (`none`, `unknown`) or lead (`reduced`, `blocked`), and whether a cause follows. */
const IMPACT_COPY: Readonly<Record<Impact, { readonly text: string; readonly cause: boolean }>> = {
  [NONE]: { text: 'Viewing not affected.', cause: false },
  [UNKNOWN]: { text: 'Effect on viewing not known until the tool is checked.', cause: false },
  [REDUCED]: { text: 'Viewing works with less information:', cause: true },
  [BLOCKED]: { text: 'Viewing is blocked:', cause: true },
};

/** The cause of a reduced or blocked impact, by status key. */
const CAUSES: Readonly<Partial<Record<StatusKey, string>>> = {
  'permission-denied': 'running this tool is not permitted.',
  incompatible: 'this version is not compatible.',
  'unavailable-required': 'a required tool is unavailable.',
  'unavailable-optional': 'an optional tool is unavailable.',
};

/** The viewing-impact text: 030's `viewingImpact`, with the cause of the status key when reduced or blocked. */
export function impactText(observation: ToolObservation): string {
  const copy = IMPACT_COPY[viewingImpact(observation)];
  const cause = CAUSES[statusKey(observation)];
  return copy.cause && cause !== undefined ? `${copy.text} ${cause}` : copy.text;
}

/** The files-only sentence on a Spec Kit CLI row whose impact is reduced or blocked (FR-016), else `null`. */
export function filesOnlyText(observation: ToolObservation): string | null {
  return observation.tool === SPEC_KIT && IMPACT_COPY[viewingImpact(observation)].cause ? FILES_ONLY : null;
}

/** The failure kind of each failure announcement key. */
const FAILED_KEYS: Readonly<Partial<Record<Announcement['key'], RequestKind>>> = {
  'test-failed': 'test',
  'apply-failed': 'apply',
  'reset-failed': 'reset',
  'rescan-failed': 'rescan',
  'browse-failed': 'browse',
};

/** What an announcement says, or `null` when it says nothing (a code never shown) (contracts § Copy). */
export function announcementText(announcement: Announcement): string | null {
  const failed = FAILED_KEYS[announcement.key];
  if (failed !== undefined) return announcement.code === undefined ? null : failureText(failed, announcement.code);
  const label = announcement.observation === undefined ? null : statusLabel(announcement.observation);
  switch (announcement.key) {
    case 'test-available':
      return 'Test connection: available.';
    case 'test-not-available':
      return label === null ? null : `Test connection: ${label}.`;
    case 'test-automatic':
      return label === null ? null : `Automatic resolution: ${label}.`;
    case 'apply-done':
      return 'Custom location applied.';
    case 'reset-done':
      return 'Reset to automatic resolution.';
    case 'rescan-done':
      return 'Rescan complete.';
    default:
      return null;
  }
}

const SCAN_LABELS: Readonly<Record<ScanState, string>> = {
  never: 'Never scanned',
  running: 'Scanning',
  partial: 'Partial scan',
  complete: 'Scan complete',
};

/** The label of a scan state (FR-015). */
export function scanLabel(scan: ScanState): string {
  return SCAN_LABELS[scan];
}

/** The last completed scan, as the inventory gives it, or none yet (FR-014). */
export function lastScanText(lastCompletedScanAt: string | undefined): string {
  return lastCompletedScanAt === undefined ? 'No completed scan yet.' : `Last completed scan: ${lastCompletedScanAt}.`;
}

/** The three totals of 030's `inventoryTotals`, in order available, attention, untested; never counted here. */
export function totalsText(totals: InventoryTotals): readonly TotalText[] {
  const total = (count: number, label: string): TotalText => ({ value: String(count), label, text: `${count} ${label}` });
  return [total(totals.available, 'available'), total(totals.attention, 'need attention'), total(totals.untested, 'not tested')];
}

/** The saved location of a tool: the location, none, or unknown without an accepted snapshot (FR-035). */
export function savedText(saved: SavedLocations, tool: ToolId): string {
  if (typeof saved === 'string') return 'Saved location: unknown.';
  const location = saved[tool];
  return location === null ? 'Saved location: none.' : `Saved location: ${location}`;
}

const TOOL_NAMES: Readonly<Record<ToolId, string>> = {
  [GIT]: 'Git',
  [SPEC_KITTY]: 'Spec Kitty CLI',
  [MISSION_STATUS]: 'Mission Status',
  [SPEC_KIT]: 'Spec Kit CLI',
};

/** A known tool's name. */
export function toolName(tool: ToolId): string {
  return TOOL_NAMES[tool];
}

const ROLES: Readonly<Record<ToolId, string>> = {
  [GIT]: 'Version control',
  [SPEC_KITTY]: 'Mission workflow',
  [MISSION_STATUS]: 'Mission status service',
  [SPEC_KIT]: 'Spec Kit missions',
};

/** The role of a row's tool (FR-014). */
export function roleText(observation: ToolObservation): string {
  return ROLES[observation.tool];
}

const VIAS: Readonly<Record<Via, string>> = {
  'search-path': 'search path',
  environment: 'environment',
  'default-location': 'default location',
};

/** The source of the active binary (FR-014): automatic and how it was found, or the custom location. */
export function sourceText(observation: ToolObservation): string {
  const source = observation.source;
  return source.kind === 'custom' ? 'Custom location' : `Automatic (${VIAS[source.via]})`;
}
