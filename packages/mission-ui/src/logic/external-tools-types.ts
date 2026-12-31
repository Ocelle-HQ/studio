// The External tools view types (029 data-model "ExternalToolsView", "RowState"; contracts/external-tools-screen.md
// § Properties): the data the settings session gives the screen through the controller snapshot. Types only. The shell
// imports them with `import type` by this deep path (mission-ui cannot import mission-shell); the screen element and
// the mission-ui root export them in phase 4. 030's vocabulary types are used as 030 defines them.
import type {
  Candidate,
  CapabilitySet,
  FailureCode,
  ToolId,
  ToolInventory,
  ToolObservation,
} from '../contract/settings/index.js';

/** The candidate of a tool test: 030's candidate, automatic or a custom location. */
export type TestCandidate = Candidate;

/** The outcome of an accepted test answer: the observation, or the failure code (`invalid-value` for the shell's decode). */
export type TestOutcome = { readonly ok: true; readonly observation: ToolObservation } | { readonly ok: false; readonly code: FailureCode };

/** The latest row failure to show (FR-038): the request kind that failed and its code. */
export interface RowFailure {
  readonly kind: 'test' | 'browse' | 'apply' | 'reset';
  readonly code: FailureCode;
}

/** A screen-level failure (FR-038); with view state `error` it is the error state's text. */
export interface ScreenNotice {
  readonly kind: 'read-inventory' | 'read-snapshot' | 'rescan';
  readonly code: FailureCode;
}

/** What an announcement says; the element turns the key into words (contracts/external-tools-screen.md § Copy). */
export type AnnouncementKey =
  | 'test-available'
  | 'test-not-available'
  | 'test-automatic'
  | 'test-failed'
  | 'apply-done'
  | 'apply-failed'
  | 'reset-done'
  | 'reset-failed'
  | 'rescan-done'
  | 'rescan-failed'
  | 'browse-failed';

/**
 * One announcement of the visit (FR-022). `seq` increases across the mount; the element speaks each `seq` once, in
 * order. `observation` is the test answer's, from which the element derives the status label (the shell passes none).
 */
export interface Announcement {
  readonly seq: number;
  readonly key: AnnouncementKey;
  readonly tool?: ToolId;
  readonly code?: FailureCode;
  readonly observation?: ToolObservation;
}

/** The accepted snapshot's device-scope custom location per tool (`null`: none saved), or `'unknown'` without one. */
export type SavedLocations = Readonly<Record<ToolId, string | null>> | 'unknown';

/** One tool's row state (data-model "RowState"). Initial value, and value after entry: every field `null`, counters 0. */
export interface RowState {
  /** The row's own pending request. */
  readonly pending: 'test' | 'browse' | null;
  /** The candidate of the pending test, for repeat detection (FR-021). */
  readonly pendingCandidate: TestCandidate | null;
  /** The latest accepted test answer, or the shell's decode refusal `invalid-value` for a relative candidate (FR-020). */
  readonly test: { readonly candidate: TestCandidate; readonly outcome: TestOutcome } | null;
  /** The latest accepted successful browse; the element applies it by `seq` (research R8). */
  readonly browsed: { readonly seq: number; readonly location: string } | null;
  /** The latest row failure to show. */
  readonly failure: RowFailure | null;
  /** Increments on an accepted successful device patch that set this tool. */
  readonly applied: number;
  /** Increments on an accepted successful reset of this tool. */
  readonly resetToAutomatic: number;
}

/** The External tools screen's data (data-model "ExternalToolsView"). */
export interface ExternalToolsView {
  /** The view state (FR-035). */
  readonly status: 'loading' | 'error' | 'empty' | 'ready';
  /** The newest issued accepted inventory, of a read or a rescan (FR-036). */
  readonly inventory: ToolInventory | null;
  /** The saved custom locations of the accepted snapshot. */
  readonly saved: SavedLocations;
  /** The resolved capabilities (once per mount; empty until they resolve). */
  readonly capabilities: CapabilitySet;
  /** The screen-level failure (FR-038). */
  readonly notice: ScreenNotice | null;
  /** The route's tool, applied on the first accepted inventory and on route changes within the section (FR-041). */
  readonly expandTool: ToolId | null;
  /** Increments each time `expandTool` must be (re)applied; 0 at entry. */
  readonly expandSeq: number;
  /** Per tool. */
  readonly rows: Readonly<Record<ToolId, RowState>>;
  /** A rescan is pending (FR-021). */
  readonly rescanPending: boolean;
  /** A device-scope patch is pending (FR-040); kept across visits. */
  readonly patchPending: boolean;
  /** The visit's announcements, oldest first, at most 16; emptied on entry. */
  readonly announcements: readonly Announcement[];
  /** The Diagnostics section is offered (FR-016). */
  readonly diagnosticsLink: boolean;
}
