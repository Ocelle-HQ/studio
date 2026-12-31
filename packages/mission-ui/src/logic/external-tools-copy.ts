// The one copy table of the External tools screen (029 contracts/external-tools-screen.md § Copy, data-model § Copy;
// FR-014 to FR-016, FR-018, FR-035, FR-038). Pure. The shell passes keys and codes; only the screen turns them into
// words, through these functions.
// Scaffold (029 T053): signatures only; the behaviour lands in T042.
import type { FailureCode, InventoryTotals, ScanState, ToolId, ToolObservation } from '../contract/settings/index.js';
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

/** The scope statement shown before Apply. */
export const SCOPE_STATEMENT = '';
/** The loading text (view state `loading`). */
export const LOADING_TEXT = '';
/** The empty-state text (view state `empty`). */
export const EMPTY_TEXT = '';

export function failureText(kind: RequestKind, code: FailureCode): string | null {
  void [kind, code];
  throw new Error('failureText: not implemented');
}
export function statusKey(observation: ToolObservation): StatusKey {
  void [observation];
  throw new Error('statusKey: not implemented');
}
export function statusLabel(observation: ToolObservation): string {
  void [observation];
  throw new Error('statusLabel: not implemented');
}
export function impactText(observation: ToolObservation): string {
  void [observation];
  throw new Error('impactText: not implemented');
}
export function filesOnlyText(observation: ToolObservation): string | null {
  void [observation];
  throw new Error('filesOnlyText: not implemented');
}
export function announcementText(announcement: Announcement): string | null {
  void [announcement];
  throw new Error('announcementText: not implemented');
}
export function scanLabel(scan: ScanState): string {
  void [scan];
  throw new Error('scanLabel: not implemented');
}
export function lastScanText(lastCompletedScanAt: string | undefined): string {
  void [lastCompletedScanAt];
  throw new Error('lastScanText: not implemented');
}
export function totalsText(totals: InventoryTotals): readonly TotalText[] {
  void [totals];
  throw new Error('totalsText: not implemented');
}
export function savedText(saved: SavedLocations, tool: ToolId): string {
  void [saved, tool];
  throw new Error('savedText: not implemented');
}
export function toolName(tool: ToolId): string {
  void [tool];
  throw new Error('toolName: not implemented');
}
export function roleText(observation: ToolObservation): string {
  void [observation];
  throw new Error('roleText: not implemented');
}
export function sourceText(observation: ToolObservation): string {
  void [observation];
  throw new Error('sourceText: not implemented');
}
