// The External tools session (029 data-model "Session transitions", "Session-internal state"; research R8; plan D8 to
// D10): the visit's reads, the decode-first intent mapping onto 030's guarded entry points, the stale and pending rules
// and the announcements, as the screen's data. Every request is issued and accepted through the mount's late-result
// helper under the subjects of ./subjects; on top of it the session keeps its own checks: the newest issued inventory is
// shown (FR-036), one device patch at a time (FR-040), the shell's Apply check (FR-018), and answers whose visit ended
// change nothing shown (SPEC-3-05). Pure apart from the injected host; no timers, no storage. Every settings literal
// comes from mission-ui's constants, taken apart in the contract tables' order.
import {
  ACTIONS,
  AVAILABILITIES,
  CAPABILITIES,
  DECODE_CODES,
  FAILURE_CODES,
  INTENT_NAMES,
  SCAN_STATES,
  SCOPES,
  SOURCE_KINDS,
  TOOL_IDS,
  decodeIntentPayload,
  emptyCapabilitySet,
  isAbsoluteLocation,
  locationFieldTool,
  offerAction,
} from '@moes-media/mission-ui/src/contract/settings/index';
import type {
  BrowseValue,
  Candidate,
  CapabilitySet,
  DecodeError,
  FailureCode,
  IntentName,
  PatchDetail,
  PreferencesSnapshot,
  SettingsResult,
  ToolId,
  ToolInventory,
  ToolObservation,
} from '@moes-media/mission-ui/src/contract/settings/index';
import type {
  Announcement,
  ExternalToolsView,
  RowState,
  SavedLocations,
  ScreenNotice,
} from '@moes-media/mission-ui/src/logic/external-tools-types';
import type { ShellHost } from '../core/host';
import type { LateResults, ProjectBinding } from '../core/late-results';
import {
  safeApplyPreferencesPatch,
  safeBrowseExecutable,
  safeReadPreferences,
  safeReadToolInventory,
  safeRescanTools,
  safeTestTool,
} from './host-settings';
import { DEVICE_PATCH_SUBJECT, INVENTORY_SUBJECT, RESCAN_SUBJECT, SNAPSHOT_SUBJECT, browseSubject, testSubject } from './subjects';

// The contract tables, in order.
const [SETTINGS_READ, , TOOLS_OBSERVE, TOOLS_SCAN] = CAPABILITIES;
const [CAPABILITY_MISSING, , , MALFORMED_ANSWER, CANCELLED, STALE] = FAILURE_CODES;
const [, , , , INVALID_VALUE] = DECODE_CODES;
const [SETTINGS_PATCH, TOOL_TEST, TOOL_BROWSE, TOOLS_RESCAN, , OPEN_DIAGNOSTICS] = INTENT_NAMES;
const [TEST, BROWSE, SET_CUSTOM_PATH, RESET_TO_AUTOMATIC] = ACTIONS;
const [, , AVAILABLE] = AVAILABILITIES;
const [NEVER] = SCAN_STATES;
const [, DEVICE] = SCOPES;
const [AUTOMATIC, CUSTOM] = SOURCE_KINDS;

/** The visit's announcements are capped; the oldest is dropped. */
const MAX_ANNOUNCEMENTS = 16;

const EMPTY_ROW: RowState = { pending: null, pendingCandidate: null, test: null, browsed: null, failure: null, applied: 0, resetToAutomatic: 0 };

export interface ExternalToolsDeps {
  readonly host: ShellHost;
  /** The mount's late-result helper. */
  readonly late: LateResults;
  /** The resolved capabilities, or `null` while the capability read is pending. */
  readonly capabilities: () => CapabilitySet | null;
  /** Whether the Diagnostics section is offered (FR-016). */
  readonly diagnosticsOffered: () => boolean;
  /** Called after every change of the view. */
  readonly changed: () => void;
}

export interface ExternalTools {
  enter(binding: string | null): void;
  leave(): void;
  projectChanged(binding: string | null): void;
  route(tool: string | null): void;
  intent(name: IntentName, detail: unknown): void;
  /** The capability read settled: reads waiting for it are issued. */
  capabilitiesResolved(): void;
  view(): ExternalToolsView;
  destroy(): void;
}

/** One External tools visit: from an entry until the shell arrives outside the section (FR-035). */
interface Visit {
  readonly id: number;
  /** An inventory of this visit was accepted: the route's tool has been applied once. */
  inventoryAccepted: boolean;
}

/** The latest accepted test of a tool, for the shell's Apply check (FR-018). */
interface AcceptedTest {
  readonly candidate: Candidate;
  readonly available: boolean;
  readonly issueOrder: number;
}

/** What a device patch does: set one tool's location, or reset it. */
type PatchTarget = { readonly kind: 'apply'; readonly tool: ToolId; readonly location: string } | { readonly kind: 'reset'; readonly tool: ToolId };

const isKnownTool = (value: unknown): value is ToolId => typeof value === 'string' && (TOOL_IDS as readonly string[]).includes(value);

const record = (value: unknown): Readonly<Record<string, unknown>> | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;

const sameCandidate = (a: Candidate, b: Candidate): boolean =>
  a.kind === b.kind && (a.kind === AUTOMATIC || (b.kind === CUSTOM && a.location === b.location));

/** `capability-missing` and `stale` are never shown (FR-038). */
const silent = (code: FailureCode): boolean => code === CAPABILITY_MISSING || code === STALE;

/** The accepted snapshot's device-scope custom locations; unknown without a device scope (FR-035). */
function savedOf(snapshot: PreferencesSnapshot): SavedLocations {
  const device = snapshot.device;
  if (device === undefined) return 'unknown';
  return Object.fromEntries(TOOL_IDS.map((tool) => [tool, device.tools?.[tool]?.customLocation ?? null])) as Record<ToolId, string | null>;
}

/** The one location field a device patch sets or resets, or `null` for any other patch. */
function patchTarget(detail: PatchDetail): PatchTarget | null {
  if (detail.scope !== DEVICE) return null;
  const set = Object.entries(detail.set);
  if (set.length + detail.reset.length !== 1) return null;
  const [entry] = set;
  if (entry !== undefined) {
    const [path, value] = entry;
    const tool = locationFieldTool(path);
    return isKnownTool(tool) && typeof value === 'string' ? { kind: 'apply', tool, location: value } : null;
  }
  const tool = locationFieldTool(detail.reset[0] ?? '');
  return isKnownTool(tool) ? { kind: 'reset', tool } : null;
}

/** Decodes a `studio-open-diagnostics` detail with 030's decoder: `null` when it does not decode. */
export function decodeDiagnostics(detail: unknown): { readonly tool?: string } | null {
  const decoded = decodeIntentPayload(OPEN_DIAGNOSTICS, detail);
  if (!decoded.ok || decoded.value.intent !== OPEN_DIAGNOSTICS) return null;
  return decoded.value.tool === undefined ? {} : { tool: decoded.value.tool };
}

export function createExternalTools(deps: ExternalToolsDeps): ExternalTools {
  const { host, late } = deps;
  let destroyed = false;
  let visit: Visit | null = null;
  let visits = 0;
  /** The project binding of the latest visit; a project-bound answer is accepted only while it is still this one. */
  let binding: string | null = null;
  /** An entry happened before the capabilities resolved: its reads are issued once they do. */
  let readsWaiting = false;

  // ---- the view ----
  let status: ExternalToolsView['status'] = 'loading';
  let inventory: ToolInventory | null = null;
  let saved: SavedLocations = 'unknown';
  let notice: ScreenNotice | null = null;
  let expandTool: ToolId | null = null;
  let expandSeq = 0;
  let rows: Record<ToolId, RowState> = freshRows();
  let rescanPending = false;
  let patchPending = false;
  let announcements: readonly Announcement[] = [];
  let cached: ExternalToolsView | null = null;

  // ---- session-internal state ----
  /** Issue order of every inventory request (read or rescan), and of the inventory shown (FR-036). */
  let inventoryIssue = 0;
  let shownOrder = 0;
  /** Issue order of every test, and the latest per tool. */
  let testIssue = 0;
  const latestTest = new Map<ToolId, number>();
  const acceptedTest = new Map<ToolId, AcceptedTest>();
  /** The visit's pending requests per row. */
  const pendingTests = new Map<ToolId, Candidate>();
  const pendingBrowses = new Set<ToolId>();
  /** Announcement and browse sequence numbers increase across the mount. */
  let seq = 0;
  let browseSeq = 0;

  function freshRows(): Record<ToolId, RowState> {
    return Object.fromEntries(TOOL_IDS.map((tool) => [tool, EMPTY_ROW])) as Record<ToolId, RowState>;
  }

  function changed(): void {
    cached = null;
    if (!destroyed) deps.changed();
  }

  const capabilitiesNow = (): CapabilitySet => deps.capabilities() ?? emptyCapabilitySet();
  const bound = (): ProjectBinding => (binding === null ? { projectBound: true } : { projectBound: true, projectId: binding });
  const currentProject = (): string | undefined => binding ?? undefined;
  const rowOf = (tool: ToolId): ToolObservation | undefined => inventory?.tools.find((row) => row.tool === tool);
  const setRow = (tool: ToolId, change: Partial<RowState>): void => {
    rows = { ...rows, [tool]: { ...rows[tool], ...change } };
  };
  /** Accepted by the helper (which settles it) and issued in the visit still shown. */
  const acceptedInVisit = (subject: string, result: SettingsResult<unknown>, visitId: number): boolean =>
    !destroyed && late.accept(subject, result, currentProject()) && visit?.id === visitId;

  function announce(entry: Omit<Announcement, 'seq'>): void {
    seq += 1;
    announcements = [...announcements, { seq, ...entry }].slice(-MAX_ANNOUNCEMENTS);
  }

  // ---- reads (FR-035) ----
  function issueReads(): void {
    if (visit === null) return;
    const capabilities = deps.capabilities();
    if (capabilities === null) {
      readsWaiting = true;
      return;
    }
    readsWaiting = false;
    const visitId = visit.id;
    // The shell issues no read its capabilities do not grant (FR-038, `capability-missing`).
    if (capabilities.has(TOOLS_OBSERVE)) {
      inventoryIssue += 1;
      const order = inventoryIssue;
      const envelope = late.issue(INVENTORY_SUBJECT, bound());
      void safeReadToolInventory(host, capabilities, envelope).then((result) => inventoryAnswered(INVENTORY_SUBJECT, result, order, visitId));
    }
    if (capabilities.has(SETTINGS_READ)) {
      const envelope = late.issue(SNAPSHOT_SUBJECT, bound());
      void safeReadPreferences(host, capabilities, envelope).then((result) => snapshotAnswered(result, visitId));
    }
  }

  /** An inventory answer, of a read or (`RESCAN_SUBJECT`) a rescan. */
  function inventoryAnswered(subject: string, result: SettingsResult<ToolInventory>, order: number, visitId: number): void {
    if (!acceptedInVisit(subject, result, visitId) || visit === null) return;
    const rescan = subject === RESCAN_SUBJECT;
    if (rescan) rescanPending = false;
    // Issued before the inventory now shown: ignored and not announced; it only ended its own pending state (FR-036).
    if (order < shownOrder) {
      changed();
      return;
    }
    const { outcome } = result;
    const value = outcome.ok ? outcome.value : undefined;
    if (value === undefined) {
      const code = outcome.ok ? MALFORMED_ANSWER : outcome.code;
      if (!silent(code)) {
        notice = { kind: rescan ? 'rescan' : 'read-inventory', code };
        if (rescan) announce({ key: 'rescan-failed', code });
        else if (inventory === null) status = 'error';
      }
      changed();
      return;
    }
    inventory = value;
    shownOrder = order;
    status = value.scan === NEVER ? 'empty' : 'ready';
    if (notice !== null && notice.kind !== 'read-snapshot') notice = null;
    // The route's tool takes effect on the first accepted inventory of the visit (FR-041).
    if (!visit.inventoryAccepted) {
      visit.inventoryAccepted = true;
      expandSeq += 1;
    }
    if (rescan) announce({ key: 'rescan-done' });
    changed();
  }

  function snapshotAnswered(result: SettingsResult<PreferencesSnapshot>, visitId: number): void {
    if (!acceptedInVisit(SNAPSHOT_SUBJECT, result, visitId)) return;
    const { outcome } = result;
    const value = outcome.ok ? outcome.value : undefined;
    if (value === undefined) {
      const code = outcome.ok ? MALFORMED_ANSWER : outcome.code;
      // With view state `error` the notice is the inventory's error text; it stays.
      if (!silent(code) && status !== 'error') notice = { kind: 'read-snapshot', code };
    } else {
      saved = savedOf(value);
      if (notice?.kind === 'read-snapshot') notice = null;
    }
    changed();
  }

  // ---- intents (FR-020, FR-021, FR-024, FR-018, FR-040) ----
  /** The one undecodable detail that is shown: a test of a relative custom location is `invalid-value` (test). */
  function refusedCandidate(name: IntentName, detail: unknown, error: DecodeError): void {
    if (name !== TOOL_TEST || error.code !== INVALID_VALUE) return;
    const fields = record(detail);
    const tool = fields?.['tool'];
    const candidate = record(fields?.['candidate']);
    const location = candidate?.['location'];
    if (!isKnownTool(tool) || candidate?.['kind'] !== CUSTOM || typeof location !== 'string' || isAbsoluteLocation(location)) return;
    const refused: Candidate = { kind: CUSTOM, location };
    // It counts as a newer test of the tool: an earlier accepted test no longer allows Apply.
    testIssue += 1;
    latestTest.set(tool, testIssue);
    setRow(tool, { test: { candidate: refused, outcome: { ok: false, code: INVALID_VALUE } }, failure: { kind: 'test', code: INVALID_VALUE } });
    announce({ key: 'test-failed', tool, code: INVALID_VALUE });
    changed();
  }

  function test(tool: ToolId, candidate: Candidate, capabilities: CapabilitySet): void {
    const observation = rowOf(tool);
    if (observation === undefined || !offerAction(observation, capabilities, TEST)) return;
    const pending = pendingTests.get(tool);
    if (pending !== undefined && sameCandidate(pending, candidate)) return;
    testIssue += 1;
    const order = testIssue;
    latestTest.set(tool, order);
    pendingTests.set(tool, candidate);
    const visitId = visit?.id ?? 0;
    const envelope = late.issue(testSubject(tool), bound());
    changed();
    void safeTestTool(host, capabilities, envelope, { tool, candidate }).then((result) => testAnswered(tool, candidate, order, visitId, result));
  }

  function testAnswered(tool: ToolId, candidate: Candidate, order: number, visitId: number, result: SettingsResult<ToolObservation>): void {
    if (!acceptedInVisit(testSubject(tool), result, visitId)) return;
    pendingTests.delete(tool);
    const { outcome } = result;
    const observation = outcome.ok ? outcome.value : undefined;
    if (observation !== undefined) {
      const available = observation.availability === AVAILABLE;
      acceptedTest.set(tool, { candidate, available, issueOrder: order });
      setRow(tool, { test: { candidate, outcome: { ok: true, observation } }, failure: null });
      if (candidate.kind === AUTOMATIC) announce({ key: 'test-automatic', tool, observation });
      else if (available) announce({ key: 'test-available', tool });
      else announce({ key: 'test-not-available', tool, observation });
    } else {
      const code = outcome.ok ? MALFORMED_ANSWER : outcome.code;
      if (!silent(code)) {
        acceptedTest.set(tool, { candidate, available: false, issueOrder: order });
        setRow(tool, { test: { candidate, outcome: { ok: false, code } }, failure: { kind: 'test', code } });
        announce({ key: 'test-failed', tool, code });
      }
    }
    changed();
  }

  function browse(tool: ToolId, capabilities: CapabilitySet): void {
    const observation = rowOf(tool);
    if (observation === undefined || !offerAction(observation, capabilities, BROWSE) || pendingBrowses.has(tool)) return;
    pendingBrowses.add(tool);
    const visitId = visit?.id ?? 0;
    // A browse is project-independent.
    const envelope = late.issue(browseSubject(tool), { projectBound: false });
    changed();
    void safeBrowseExecutable(host, capabilities, envelope, { tool }).then((result) => browseAnswered(tool, visitId, result));
  }

  function browseAnswered(tool: ToolId, visitId: number, result: SettingsResult<BrowseValue>): void {
    if (!acceptedInVisit(browseSubject(tool), result, visitId)) return;
    pendingBrowses.delete(tool);
    const { outcome } = result;
    const value = outcome.ok ? outcome.value : undefined;
    if (value !== undefined) {
      browseSeq += 1;
      setRow(tool, { browsed: { seq: browseSeq, location: value.location }, failure: null });
    } else {
      const code = outcome.ok ? MALFORMED_ANSWER : outcome.code;
      // A cancelled browse shows and announces nothing (FR-038).
      if (code !== CANCELLED && !silent(code)) {
        setRow(tool, { failure: { kind: 'browse', code } });
        announce({ key: 'browse-failed', tool, code });
      }
    }
    changed();
  }

  /** The shell's Apply check (FR-018): the location is the candidate of the latest accepted test, answered available. */
  function applyAllowed(tool: ToolId, location: string): boolean {
    const accepted = acceptedTest.get(tool);
    return (
      accepted !== undefined &&
      accepted.available &&
      accepted.candidate.kind === CUSTOM &&
      accepted.candidate.location === location &&
      accepted.issueOrder === latestTest.get(tool)
    );
  }

  function patch(detail: PatchDetail, capabilities: CapabilitySet): void {
    const target = patchTarget(detail);
    if (target === null) return;
    const observation = rowOf(target.tool);
    const action = target.kind === 'apply' ? SET_CUSTOM_PATH : RESET_TO_AUTOMATIC;
    if (observation === undefined || !offerAction(observation, capabilities, action) || patchPending) return;
    if (target.kind === 'apply' && !applyAllowed(target.tool, target.location)) return;
    patchPending = true;
    const visitId = visit?.id ?? 0;
    // A device patch is project-independent; one at a time across rows.
    const envelope = late.issue(DEVICE_PATCH_SUBJECT, { projectBound: false });
    changed();
    void safeApplyPreferencesPatch(host, capabilities, envelope, detail).then((result) => patchAnswered(target, visitId, result));
  }

  function patchAnswered(target: PatchTarget, visitId: number, result: SettingsResult<never>): void {
    if (destroyed || !late.accept(DEVICE_PATCH_SUBJECT, result, currentProject())) return;
    // A settled device patch ends patchPending, in any visit; anything else only in its own.
    patchPending = false;
    if (visit?.id !== visitId) {
      changed();
      return;
    }
    const { tool, kind } = target;
    const { outcome } = result;
    if (outcome.ok) {
      if (kind === 'apply') {
        setRow(tool, { applied: rows[tool].applied + 1, failure: null });
        announce({ key: 'apply-done', tool });
      } else {
        setRow(tool, { resetToAutomatic: rows[tool].resetToAutomatic + 1, failure: null });
        announce({ key: 'reset-done', tool });
      }
      acceptedTest.delete(tool);
      // A successful apply or reset leads to the reads of FR-035.
      issueReads();
    } else if (!silent(outcome.code)) {
      setRow(tool, { failure: { kind, code: outcome.code } });
      announce({ key: kind === 'apply' ? 'apply-failed' : 'reset-failed', tool, code: outcome.code });
    }
    changed();
  }

  function rescan(capabilities: CapabilitySet): void {
    if (!capabilities.has(TOOLS_SCAN) || rescanPending) return;
    rescanPending = true;
    inventoryIssue += 1;
    const order = inventoryIssue;
    const visitId = visit?.id ?? 0;
    const envelope = late.issue(RESCAN_SUBJECT, bound());
    changed();
    void safeRescanTools(host, capabilities, envelope).then((result) => inventoryAnswered(RESCAN_SUBJECT, result, order, visitId));
  }

  return {
    enter(next) {
      if (destroyed) return;
      visits += 1;
      visit = { id: visits, inventoryAccepted: false };
      binding = next;
      // A fresh visit: nothing of the last one is shown, except a pending device patch (SPEC-3-05).
      status = 'loading';
      inventory = null;
      shownOrder = 0;
      saved = 'unknown';
      notice = null;
      expandTool = null;
      expandSeq = 0;
      rows = freshRows();
      rescanPending = false;
      announcements = [];
      pendingTests.clear();
      pendingBrowses.clear();
      acceptedTest.clear();
      latestTest.clear();
      issueReads();
      changed();
    },
    leave() {
      visit = null;
      readsWaiting = false;
      changed();
    },
    projectChanged(next) {
      binding = next;
      if (destroyed || visit === null) return;
      // Project-bound state is cleared: accepted tests, pending tests and the pending rescan; their answers will be
      // dropped by the helper. A pending browse and a pending device patch are project-independent and continue.
      for (const tool of TOOL_IDS) {
        const row = rows[tool];
        if (row.test !== null || row.failure?.kind === 'test') setRow(tool, { test: null, failure: row.failure?.kind === 'test' ? null : row.failure });
      }
      acceptedTest.clear();
      pendingTests.clear();
      rescanPending = false;
      issueReads();
      changed();
    },
    route(tool) {
      expandTool = isKnownTool(tool) ? tool : null;
      // Before the visit's first accepted inventory the tool waits for it (FR-041).
      if (visit?.inventoryAccepted === true) expandSeq += 1;
      changed();
    },
    intent(name, detail) {
      if (destroyed || visit === null) return;
      // Decode first, before any capability check or host request (FR-020).
      const decoded = decodeIntentPayload(name, detail);
      if (!decoded.ok) {
        refusedCandidate(name, detail, decoded.error);
        return;
      }
      const payload = decoded.value;
      const capabilities = capabilitiesNow();
      if (payload.intent === TOOL_TEST) test(payload.detail.tool, payload.detail.candidate, capabilities);
      else if (payload.intent === TOOL_BROWSE) browse(payload.detail.tool, capabilities);
      else if (payload.intent === SETTINGS_PATCH) patch(payload.detail, capabilities);
      else if (payload.intent === TOOLS_RESCAN) rescan(capabilities);
      // The navigation intents are not the session's: the controller handles `studio-open-diagnostics`.
    },
    capabilitiesResolved() {
      if (readsWaiting) issueReads();
      // The capabilities and the Diagnostics link are part of the view; only a visit shows it.
      cached = null;
      if (visit !== null) changed();
    },
    view() {
      if (cached !== null) return cached;
      const view: ExternalToolsView = {
        status,
        inventory,
        saved,
        capabilities: capabilitiesNow(),
        notice,
        expandTool,
        expandSeq,
        rows: Object.fromEntries(
          TOOL_IDS.map((tool) => {
            const pendingCandidate = pendingTests.get(tool) ?? null;
            const pending = pendingCandidate !== null ? 'test' : pendingBrowses.has(tool) ? 'browse' : null;
            return [tool, { ...rows[tool], pending, pendingCandidate }];
          }),
        ) as Record<ToolId, RowState>,
        rescanPending,
        patchPending,
        announcements,
        diagnosticsLink: deps.diagnosticsOffered(),
      };
      cached = view;
      return view;
    },
    destroy() {
      destroyed = true;
    },
  };
}
