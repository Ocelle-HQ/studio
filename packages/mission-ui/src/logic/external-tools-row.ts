// The row model of the External tools screen (029 data-model "Element-internal row state", contracts/external-tools-
// screen.md; research R7, R8). Pure: the element keeps one `ElementRow` per tool and asks these functions what to do.
// Scaffold (029 T053): signatures only; the behaviour lands in T042.
import type { CapabilitySet, Scope, SourceKind, ToolId, ToolInventory, ToolObservation } from '../contract/settings/index.js';
import type { Announcement, RowState, SavedLocations, TestCandidate } from './external-tools-types.js';

/** The row's path mode: Automatic or Custom (030's source kinds). */
export type RowMode = SourceKind;

/** An action the screen fires an intent for (contracts/external-tools-screen.md § Events). */
export type RowAction = 'test' | 'browse' | 'apply' | 'reset' | 'rescan' | 'open-diagnostics';

/** A row control that can be busy or disabled. */
export type RowControl = 'test' | 'browse' | 'apply' | 'reset';

/** Where focus goes after a result: the draft field (`field`), the mode choice, or Browse. */
export type FocusTarget = 'field' | 'mode' | 'browse';

/** The element-internal editing state of one row (data-model). `mode` is `null` until the row's first expansion. */
export interface ElementRow {
  readonly mode: RowMode | null;
  readonly draft: string;
  readonly revision: number;
  readonly testIssuedAt: { readonly candidate: TestCandidate; readonly revision: number } | null;
  readonly browseIssuedAt: { readonly revision: number } | null;
  readonly lastBrowsedSeq: number;
  readonly lastApplied: number;
  readonly lastReset: number;
}

/** A control's state: `busy` while its own request is pending, `disabled` behind a gate. */
export interface ControlFlags {
  readonly busy: boolean;
  readonly disabled: boolean;
}

/** Which controls a row renders (through 030's `offerAction`), and whether its location is shown. */
export interface OfferedControls {
  readonly test: boolean;
  readonly browse: boolean;
  readonly apply: boolean;
  readonly reset: boolean;
  readonly diagnostics: boolean;
  readonly path: boolean;
}

/** The expanded row and the last `expandSeq` acted on. */
export interface ExpandState {
  readonly expanded: ToolId | null;
  readonly lastExpandSeq: number;
}

/** `studio-tool-test` detail. */
export interface StudioToolTestDetail {
  readonly schemaVersion: 1;
  readonly tool: ToolId;
  readonly candidate: TestCandidate;
}

/** `studio-tool-browse` detail. */
export interface StudioToolBrowseDetail {
  readonly schemaVersion: 1;
  readonly tool: ToolId;
}

/** `studio-settings-patch` detail of Apply (`set`) or Reset to automatic (`reset`), device scope. */
export interface StudioSettingsPatchDetail {
  readonly schemaVersion: 1;
  readonly scope: Scope;
  readonly set?: Readonly<Record<string, string>>;
  readonly reset?: readonly string[];
}

/** `studio-tools-rescan` detail. */
export interface StudioToolsRescanDetail {
  readonly schemaVersion: 1;
}

/** `studio-open-diagnostics` detail. */
export interface StudioOpenDiagnosticsDetail {
  readonly schemaVersion: 1;
  readonly tool: ToolId;
}

/** The detail of each action's intent. */
export interface IntentDetails {
  readonly test: StudioToolTestDetail;
  readonly browse: StudioToolBrowseDetail;
  readonly apply: StudioSettingsPatchDetail;
  readonly reset: StudioSettingsPatchDetail;
  readonly rescan: StudioToolsRescanDetail;
  readonly 'open-diagnostics': StudioOpenDiagnosticsDetail;
}

export function createRow(): ElementRow {
  throw new Error('createRow: not implemented');
}
export function seedRow(row: ElementRow, saved: SavedLocations, tool: ToolId): ElementRow {
  void [row, saved, tool];
  throw new Error('seedRow: not implemented');
}
export function editDraft(row: ElementRow, value: string): ElementRow {
  void [row, value];
  throw new Error('editDraft: not implemented');
}
export function chooseMode(row: ElementRow, mode: RowMode): ElementRow {
  void [row, mode];
  throw new Error('chooseMode: not implemented');
}
export function currentCandidate(row: ElementRow): TestCandidate {
  void [row];
  throw new Error('currentCandidate: not implemented');
}
export function issueTest(row: ElementRow): ElementRow {
  void [row];
  throw new Error('issueTest: not implemented');
}
export function issueBrowse(row: ElementRow): ElementRow {
  void [row];
  throw new Error('issueBrowse: not implemented');
}
export function testedOk(row: ElementRow, state: RowState): boolean {
  void [row, state];
  throw new Error('testedOk: not implemented');
}
export function testSubmittable(row: ElementRow, state: RowState): boolean {
  void [row, state];
  throw new Error('testSubmittable: not implemented');
}
export function applySubmittable(row: ElementRow, state: RowState, patchPending: boolean): boolean {
  void [row, state, patchPending];
  throw new Error('applySubmittable: not implemented');
}
export function reactToRowState(row: ElementRow, previous: RowState, next: RowState): { readonly row: ElementRow; readonly focus: FocusTarget | null } {
  void [row, previous, next];
  throw new Error('reactToRowState: not implemented');
}
export function controlFlags(control: RowControl, row: ElementRow, state: RowState, patchPending: boolean): ControlFlags {
  void [control, row, state, patchPending];
  throw new Error('controlFlags: not implemented');
}
export function rescanFlags(rescanPending: boolean): ControlFlags {
  void [rescanPending];
  throw new Error('rescanFlags: not implemented');
}
export function offeredControls(observation: ToolObservation, capabilities: CapabilitySet, diagnosticsLink: boolean): OfferedControls {
  void [observation, capabilities, diagnosticsLink];
  throw new Error('offeredControls: not implemented');
}
export function rescanOffered(capabilities: CapabilitySet): boolean {
  void [capabilities];
  throw new Error('rescanOffered: not implemented');
}
export function applyExpand(state: ExpandState, view: { readonly expandTool: ToolId | null; readonly expandSeq: number; readonly inventory: ToolInventory | null }): ExpandState {
  void [state, view];
  throw new Error('applyExpand: not implemented');
}
export function toggleExpanded(expanded: ToolId | null, tool: ToolId, open: boolean): ToolId | null {
  void [expanded, tool, open];
  throw new Error('toggleExpanded: not implemented');
}
export function unspoken(announcements: readonly Announcement[], lastSpokenSeq: number): readonly Announcement[] {
  void [announcements, lastSpokenSeq];
  throw new Error('unspoken: not implemented');
}
export function intentDetail<A extends RowAction>(action: A, tool: ToolId, mode: RowMode, draft: string): IntentDetails[A] {
  void [action, tool, mode, draft];
  throw new Error('intentDetail: not implemented');
}
