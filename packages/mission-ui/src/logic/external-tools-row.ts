// The row model of the External tools screen (029 data-model "Element-internal row state", contracts/external-tools-
// screen.md; research R7, R8). Pure: the element keeps one `ElementRow` per tool and asks these functions what to do.
// Every intent detail is built here from 030's constants (FR-019, FR-028): the element only dispatches what
// `intentDetail` returns. Which controls render is 030's `offerAction` (FR-016, FR-018).
import { ACTIONS, AVAILABILITIES, CAPABILITIES, LOCATION_FIELD_PREFIX, LOCATION_FIELD_SUFFIX, SCHEMA_VERSION, SCOPES, SOURCE_KINDS, offerAction } from '../contract/settings/index.js';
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

const [AUTOMATIC, CUSTOM] = SOURCE_KINDS;
const [, , AVAILABLE] = AVAILABILITIES;
const [, DEVICE] = SCOPES;
const [, , , SCAN, , , EDIT_PATH] = CAPABILITIES;
const [TEST, BROWSE, SET_PATH, RESET, , DIAGNOSTICS] = ACTIONS;

/** The device-scope patch path of a tool's custom location: `tools.<tool>.customLocation`. */
const locationField = (tool: ToolId): string => `${LOCATION_FIELD_PREFIX}${tool}${LOCATION_FIELD_SUFFIX}`;

/** Two candidates are the same: the same kind and, for a custom one, the same location. */
function sameCandidate(a: TestCandidate | null, b: TestCandidate | null): boolean {
  if (a === null || b === null) return a === b;
  if (a.kind !== b.kind) return false;
  return a.kind === AUTOMATIC || (b.kind !== AUTOMATIC && a.location === b.location);
}

/** A new row: no mode until its first expansion, an empty draft, revision 0, nothing acted on. */
export function createRow(): ElementRow {
  return { mode: null, draft: '', revision: 0, testIssuedAt: null, browseIssuedAt: null, lastBrowsedSeq: 0, lastApplied: 0, lastReset: 0 };
}

/**
 * The row's first expansion seeds its mode from the snapshot only (FR-018): Custom with an empty draft when a custom
 * location is saved for the tool, Automatic otherwise (none saved, or unknown). A seeded row is returned unchanged.
 */
export function seedRow(row: ElementRow, saved: SavedLocations, tool: ToolId): ElementRow {
  if (row.mode !== null) return row;
  const location = typeof saved === 'string' ? null : saved[tool];
  return { ...row, mode: typeof location === 'string' ? CUSTOM : AUTOMATIC, draft: '' };
}

/** An edit of the draft: its text, and the next revision, even for the same text (FR-018). */
export function editDraft(row: ElementRow, value: string): ElementRow {
  return { ...row, draft: value, revision: row.revision + 1 };
}

/** A switch of mode is an edit (FR-018); choosing the current mode changes nothing. */
export function chooseMode(row: ElementRow, mode: RowMode): ElementRow {
  return row.mode === mode ? row : { ...row, mode, revision: row.revision + 1 };
}

/** The candidate Test connection probes: automatic, or the draft as typed in Custom mode. */
export function currentCandidate(row: ElementRow): TestCandidate {
  return row.mode === CUSTOM ? { kind: CUSTOM, location: row.draft } : { kind: AUTOMATIC };
}

/** Test connection was emitted: records its candidate and the draft's revision. */
export function issueTest(row: ElementRow): ElementRow {
  return { ...row, testIssuedAt: { candidate: currentCandidate(row), revision: row.revision } };
}

/** Browse was emitted: records the draft's revision. */
export function issueBrowse(row: ElementRow): ElementRow {
  return { ...row, browseIssuedAt: { revision: row.revision } };
}

/**
 * The draft is tested (FR-018, FR-037): the row's accepted test answered `available` for the current candidate, and
 * that candidate was issued at the current revision (any edit since, even back to the same text, drops it).
 */
export function testedOk(row: ElementRow, state: RowState): boolean {
  const test = state.test;
  const issued = row.testIssuedAt;
  if (test === null || issued === null || !test.outcome.ok) return false;
  if (test.outcome.observation.availability !== AVAILABLE || issued.revision !== row.revision) return false;
  const current = currentCandidate(row);
  return sameCandidate(test.candidate, current) && sameCandidate(issued.candidate, current);
}

/** A test of the current candidate is pending. */
const testPending = (row: ElementRow, state: RowState): boolean => state.pending === TEST && sameCandidate(state.pendingCandidate, currentCandidate(row));

/** Test connection can be sent: a non-empty draft in Custom mode (always in Automatic), not already pending (FR-021). */
export function testSubmittable(row: ElementRow, state: RowState): boolean {
  return (row.mode !== CUSTOM || row.draft !== '') && !testPending(row, state);
}

/** Apply can be sent (FR-018, FR-040): Custom mode, a non-empty tested draft, no row request, no device patch pending. */
export function applySubmittable(row: ElementRow, state: RowState, patchPending: boolean): boolean {
  return row.mode === CUSTOM && row.draft !== '' && testedOk(row, state) && state.pending === null && !patchPending;
}

/**
 * The row's reaction to a new row state (FR-023, research R8): a new browse answer becomes the draft when the row is in
 * Custom mode and the draft was not edited since the browse was issued (or, with no browse emitted, never edited); a
 * new `applied` clears the draft and moves focus to the draft field; a new `resetToAutomatic` sets Automatic, discards
 * the draft and moves focus to the mode choice; a browse that settled with no answer and no failure (cancelled) keeps
 * focus on Browse. A row not yet expanded only records what it has seen.
 */
export function reactToRowState(row: ElementRow, previous: RowState, next: RowState): { readonly row: ElementRow; readonly focus: FocusTarget | null } {
  let out = row;
  let focus: FocusTarget | null = null;
  const browsed = next.browsed;
  if (browsed !== null && browsed.seq > out.lastBrowsedSeq && out.mode !== null) {
    const unedited = out.browseIssuedAt === null ? out.revision === 0 : out.revision === out.browseIssuedAt.revision;
    out = out.mode === CUSTOM && unedited ? { ...out, draft: browsed.location, revision: out.revision + 1, lastBrowsedSeq: browsed.seq } : { ...out, lastBrowsedSeq: browsed.seq };
  }
  if (next.applied > out.lastApplied) {
    out = out.mode === null ? { ...out, lastApplied: next.applied } : { ...out, draft: '', revision: out.revision + 1, lastApplied: next.applied };
    if (out.mode !== null) focus = 'field';
  }
  if (next.resetToAutomatic > out.lastReset) {
    out = out.mode === null ? { ...out, lastReset: next.resetToAutomatic } : { ...out, mode: AUTOMATIC, draft: '', revision: out.revision + 1, lastReset: next.resetToAutomatic };
    if (out.mode !== null) focus = 'mode';
  }
  const cancelled = previous.pending === BROWSE && next.pending === null && next.browsed === previous.browsed && next.failure === previous.failure;
  if (focus === null && cancelled) focus = 'browse';
  return { row: out, focus };
}

const flags = (busy: boolean, disabled: boolean): ControlFlags => ({ busy, disabled: !busy && disabled });

/**
 * A control's state (research R7): `busy` while its own request is pending (it keeps focus and reports `aria-busy`),
 * `disabled` behind a gate the user did not cause by activating it (an empty or untested draft).
 */
export function controlFlags(control: RowControl, row: ElementRow, state: RowState, patchPending: boolean): ControlFlags {
  switch (control) {
    case 'test':
      return flags(testPending(row, state), row.mode === CUSTOM && row.draft === '');
    case 'browse':
      return flags(state.pending === BROWSE, false);
    case 'apply':
      return flags(patchPending, !applySubmittable(row, state, false));
    case 'reset':
      return flags(patchPending, false);
  }
}

/** Rescan is busy while a rescan is pending (FR-021). */
export function rescanFlags(rescanPending: boolean): ControlFlags {
  return flags(rescanPending, false);
}

/**
 * The controls a row renders (FR-016, FR-018), each through 030's `offerAction`: the Diagnostics link only while the
 * Diagnostics section is offered; never a setup guidance control. The location only with `tools.edit-path` (FR-014).
 */
export function offeredControls(observation: ToolObservation, capabilities: CapabilitySet, diagnosticsLink: boolean): OfferedControls {
  return {
    test: offerAction(observation, capabilities, TEST),
    browse: offerAction(observation, capabilities, BROWSE),
    apply: offerAction(observation, capabilities, SET_PATH),
    reset: offerAction(observation, capabilities, RESET),
    diagnostics: diagnosticsLink && offerAction(observation, capabilities, DIAGNOSTICS),
    path: capabilities.has(EDIT_PATH),
  };
}

/** Rescan renders only with `tools.scan` (FR-018). */
export function rescanOffered(capabilities: CapabilitySet): boolean {
  return capabilities.has(SCAN);
}

/**
 * The route's tool (FR-041): a new `expandSeq` expands `expandTool` and only it (none when the inventory has no row for
 * it, or no tool); the same `expandSeq`, as with a later inventory, changes nothing.
 */
export function applyExpand(state: ExpandState, view: { readonly expandTool: ToolId | null; readonly expandSeq: number; readonly inventory: ToolInventory | null }): ExpandState {
  if (view.expandSeq === state.lastExpandSeq) return state;
  const tool = view.expandTool;
  const shown = tool !== null && (view.inventory?.tools.some((row) => row.tool === tool) ?? false);
  return { expanded: shown ? tool : null, lastExpandSeq: view.expandSeq };
}

/** A disclosure toggle (FR-017): opening a row expands it and closes the others; closing the expanded row leaves none. */
export function toggleExpanded(expanded: ToolId | null, tool: ToolId, open: boolean): ToolId | null {
  if (open) return tool;
  return expanded === tool ? null : expanded;
}

/** The announcements still to speak, in `seq` order: every one after the last spoken (FR-022). */
export function unspoken(announcements: readonly Announcement[], lastSpokenSeq: number): readonly Announcement[] {
  return announcements.filter((announcement) => announcement.seq > lastSpokenSeq).sort((a, b) => a.seq - b.seq);
}

/** The exact detail of each fired intent (contracts/external-tools-screen.md § Events), from 030's constants. */
export function intentDetail<A extends RowAction>(action: A, tool: ToolId, mode: RowMode, draft: string): IntentDetails[A] {
  const details: { readonly [K in RowAction]: () => IntentDetails[K] } = {
    test: () => ({ schemaVersion: SCHEMA_VERSION, tool, candidate: mode === CUSTOM ? { kind: CUSTOM, location: draft } : { kind: AUTOMATIC } }),
    browse: () => ({ schemaVersion: SCHEMA_VERSION, tool }),
    apply: () => ({ schemaVersion: SCHEMA_VERSION, scope: DEVICE, set: { [locationField(tool)]: draft } }),
    reset: () => ({ schemaVersion: SCHEMA_VERSION, scope: DEVICE, reset: [locationField(tool)] }),
    rescan: () => ({ schemaVersion: SCHEMA_VERSION }),
    'open-diagnostics': () => ({ schemaVersion: SCHEMA_VERSION, tool }),
  };
  return details[action]();
}
