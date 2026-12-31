// createShellController (plan IC-03): the deep module that ties the core (routes, displayed sets, refresh policy, read
// scheduler) to one MissionStatusClient. It turns port results into each screen's properties and view state, holds the
// session state, runs the explicit refresh triggers and owns the connection presentation's logic. Plain TypeScript: no
// Svelte, no I/O. Time comes only from the injected scheduler and clock. Nothing of the controller's own is caught
// (NFR-007); only host calls are guarded, in core/host.ts.
import type { Change, ConnectionState, MissionStatusClient } from '../client/port';
import type {
  DriftCopyResult,
  DriftFindingKey,
  FolderEntry,
  IntentName,
  OpsLoadMoreError,
  RetryLoadDetail,
  ShellNavigateDetail,
  SkArtifactRetryLoadDetail,
  SkBrowseFolderDetail,
  SkConfirmOpenProjectDetail,
  SkCopyCommandDetail,
  SkDriftRetryLoadDetail,
  SkFilterChangeDetail,
  SkLoadMoreDetail,
  SkOpenArtifactDetail,
  SkOpenLinkDetail,
  SkOpenMissionDetail,
  SkOpenProjectDetail,
  SkOpsRetryLoadDetail,
  SkRescanDriftDetail,
  SkRetryLoadDetail,
  SkSearchDetail,
  SkSelectArtifactDetail,
  SkSelectFindingDetail,
  SkSelectWorkPackageDetail,
  SkViewArtifactsDetail,
  StudioOpenDiagnosticsDetail,
  ToggleDrawerDetail,
  ToggleFlyoutDetail,
  TreeToggleDetail,
} from '@moes-media/mission-ui';
import {
  createConnectionPresenter,
  type ConnectionPresenter,
  type ShellCopyOverrides,
} from '../core/connection';
import { displayedKeys, displayedSet, keyString, type ResourceKey } from '../core/displayed';
import { isStreamChange, refreshKeys } from '../core/refresh-policy';
import { appendFailure, applyResult, RESULT_RULES } from '../core/results';
import {
  safeCopyText,
  safeListFolders,
  safeListRecentProjects,
  safeOnWindowRefocus,
  safeOpenExternalLink,
  safeOpenProject,
  safeRouteChanged,
  type ShellHost,
} from '../core/host';
import { isAllowedExternalHref } from '../core/links';
import { formatRoute, isValidDestination, normaliseRoute, parseRoute, type Destination, type ShellMode } from '../core/routes';
import {
  createConnectionGate,
  createReadScheduler,
  type ReadOutcome,
  type ReadResult,
  type ResourceSlot,
  type ShellScheduler,
} from '../core/scheduler';
import { INTENT_TABLE } from '../intents/table';
import { readKey } from './read-key';
import type { SectionOffer, SettingsPort } from './settings-port';
import { buildSnapshot, dataLoaded, type PickerState, type ReturnPoint, type ShellSnapshot, type SlotRead } from './snapshot';

export type { ShellSnapshot } from './snapshot';

export interface ShellControllerOptions {
  /** One client per project; `null` has no subscription and no reads. */
  client: MissionStatusClient | null;
  host?: ShellHost;
  mode: ShellMode;
  route?: string;
  /** Default: the global timers. */
  scheduler?: ShellScheduler;
  /** Default: the system clock. */
  clock?: () => Date;
  copy?: ShellCopyOverrides;
  settings?: {
    /** Offer the in-development settings sections (029 FR-011). Default false. */
    inDevelopment?: boolean;
  };
  /** The open project's identity, bound to project-bound settings requests (029 research R4). Ignored while `client` is null. */
  projectId?: string;
  /** Flushes the screen after a snapshot (T017). The view supplies Svelte's `tick`; the default resolves at once. */
  afterRender?: () => Promise<void>;
  /**
   * The settings session (029 research R2), controller-only like `afterRender`: the view creates it and passes it here.
   * Without it nothing is offered: no Settings action, and settings routes fall back to the default destination.
   */
  settingsPort?: SettingsPort;
}

/**
 * The commands the intent table calls (plan IC-05). Each is typed by the detail the screens export for its event (FR-003), and
 * every field read names a field that every member of that type has (`field`, `text`); a member's own field is read only after
 * `member` has narrowed a union detail on its `target`. So a field renamed in the type, or in any one member of a union, is a
 * type error here. At run time the detail still arrives
 * untrusted (the lookup in `intent()` is untyped), so each command reads it tolerantly: a malformed detail does nothing rather
 * than throw. `mode` lets the table guard the dashboard (FR-015). Not part of the public `ShellController`.
 */
export interface IntentCommands {
  readonly mode: ShellMode;
  navigateHref(detail: ShellNavigateDetail): void;
  toggleFolder(detail: TreeToggleDetail): void;
  toggleDrawer(detail: ToggleDrawerDetail): void;
  toggleFlyout(detail: ToggleFlyoutDetail): void;
  retryChrome(): void;
  openMission(detail: SkOpenMissionDetail): void;
  openMissions(): void;
  openArtifacts(detail: SkViewArtifactsDetail): void;
  openArtifact(detail: SkSelectArtifactDetail | SkOpenArtifactDetail): void;
  openWorkPackage(detail: SkSelectWorkPackageDetail): void;
  search(detail: SkSearchDetail): void;
  filterChange(detail: SkFilterChangeDetail): void;
  loadMoreMissions(detail: SkLoadMoreDetail): void;
  loadMoreOps(detail: SkLoadMoreDetail): void;
  retryWorkPackage(detail: SkRetryLoadDetail): void;
  retryArtifact(detail: SkArtifactRetryLoadDetail): void;
  retryDrift(detail: SkDriftRetryLoadDetail): void;
  retryOps(detail: SkOpsRetryLoadDetail): void;
  selectFinding(detail: SkSelectFindingDetail): void;
  rescanDrift(detail: SkRescanDriftDetail): void;
  openLink(detail: SkOpenLinkDetail): void;
  copyCommand(detail: SkCopyCommandDetail): Promise<void>;
  openProject(detail: SkOpenProjectDetail): void;
  requestOpenProject(): Promise<void>;
  retryProjects(detail: RetryLoadDetail): Promise<void>;
  browseFolder(detail: SkBrowseFolderDetail): Promise<void>;
  confirmOpenProject(detail: SkConfirmOpenProjectDetail): void;
  retryFolders(detail: RetryLoadDetail): Promise<void>;
  /** An External tools intent (029 data-model "Intent commands"): handed, undecoded, to the settings port; nothing without one. */
  settingsIntent(name: IntentName, detail: unknown): void;
  /**
   * `studio-open-diagnostics` (029 FR-039): a push to Diagnostics, with the detail's tool, only when the settings port
   * decodes the detail and the Diagnostics section is offered; otherwise nothing.
   */
  openDiagnostics(detail: StudioOpenDiagnosticsDetail): void;
}

export interface ShellController {
  /** The current immutable view model. */
  snapshot(): ShellSnapshot;
  /** The Svelte store contract without importing Svelte: calls `run` at once, then on every change. */
  subscribe(run: (snapshot: ShellSnapshot) => void): () => void;
  navigate(destination: Destination): void;
  setRoute(route: string): void;
  /**
   * A new client and its project identity, replaced together: releases the old subscription and listener, drops all state
   * and starts the new client's gate. Without a route, a settings destination stays (re-resolved for the new client's
   * offer); any other goes to the default route.
   */
  setClient(client: MissionStatusClient | null, route?: string, projectId?: string): void;
  /** The Settings action (029 FR-031a): enters Settings at the landing section, or closes it while it is shown. */
  toggleSettings(): void;
  /** Closes Settings (029 FR-005, FR-031): a push to the return destination, or to the default destination without one. */
  closeSettings(): void;
  /** Replaces the host's banner copy overrides as a whole (not a merge); `{}` restores the defaults. Shown on the next render. */
  setCopy(copy: ShellCopyOverrides): void;
  destroy(): void;
  /** Re-reads the destination's own data (Artifact and Ops only). */
  refresh(): void;
  windowRefocused(): void;
  /** The single entry for the screens' intents; a pair it does not know does nothing. */
  intent(tag: string, event: string, detail?: unknown): Promise<void>;
  // The named commands the intent table calls.
  setQuery(query: string): void;
  setFilter(filter: string): void;
  selectFinding(finding: DriftFindingKey | null): void;
  toggleFolder(id: string, expanded: boolean): void;
  setDrawerOpen(open: boolean): void;
  setFlyoutOpen(open: boolean): void;
  retry(key: ResourceKey, cursor?: string): void;
  retryChrome(): void;
  loadMore(key: ResourceKey, cursor: string): void;
  rescan(missionId: string | null): void;
  copyCommand(text: string): Promise<void>;
  // Desktop picker commands (FR-014); each ignores itself on a dashboard controller (no host call, no state change).
  openProject(key: string): void;
  requestOpenProject(): Promise<void>;
  retryProjects(): Promise<void>;
  browseFolder(location: string): Promise<void>;
  confirmOpenProject(location: string): void;
  retryFolders(): Promise<void>;
  openExternalLink(href: string): void;
}

const defaultScheduler: ShellScheduler = {
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

/**
 * A field name that every member of the detail type D has. Not distributive: `keyof` of a union is the keys its members share,
 * so a name that only some members have (or that one member renamed) is rejected (review R1-01).
 */
type DetailKey<D> = keyof D & string;

/**
 * Reads one field of an intent detail. The name must be a field of every member of the detail's type, so a field renamed in the
 * screen's exported type, or in one member of a union detail, fails here (FR-003); a member's own field is read through
 * `member` first. The read stays tolerant because the detail is untrusted at run time. Exported for the type tests only; not
 * part of the package's surface.
 */
export function field<D>(detail: D, name: NoInfer<DetailKey<D>>): unknown {
  return typeof detail === 'object' && detail !== null && name in detail ? (detail as Record<string, unknown>)[name] : undefined;
}

/** `field`, kept only when the value is a string. */
export function text<D>(detail: D, name: NoInfer<DetailKey<D>>): string | undefined {
  const value = field(detail, name);
  return typeof value === 'string' ? value : undefined;
}

/**
 * Narrows a union detail discriminated by `target` to the members with the given target, when the untrusted detail carries it;
 * otherwise `undefined`. The member's own fields are then read with `field` and `text` on the result.
 */
export function member<D extends { target: string }, T extends D['target']>(detail: D, target: T): Extract<D, { target: T }> | undefined {
  return field(detail, 'target') === target ? (detail as Extract<D, { target: T }>) : undefined;
}

function driftScope(destination: Destination): string | null {
  return destination.screen === 'drift' ? (destination.missionId ?? '*') : null;
}

/** The table read by run-time strings: any (tag, event) may be absent. */
type IntentHandler = (commands: IntentCommands, detail: unknown) => void | Promise<void>;
type IntentEntry = IntentHandler | { readonly via: string };
type IntentLookup = Readonly<Record<string, Readonly<Record<string, IntentEntry>>>>;

const table = INTENT_TABLE as unknown as IntentLookup;

function ownEntry(tag: string, event: string): IntentEntry | undefined {
  const events = Object.hasOwn(table, tag) ? table[tag] : undefined;
  return events !== undefined && Object.hasOwn(events, event) ? events[event] : undefined;
}

function resolveHandler(tag: string, event: string): IntentHandler | undefined {
  const entry = ownEntry(tag, event);
  if (typeof entry === 'function') return entry;
  if (typeof entry === 'object' && entry !== null && typeof entry.via === 'string') {
    const hosted = ownEntry(entry.via, event);
    return typeof hosted === 'function' ? hosted : undefined;
  }
  return undefined;
}

const CLOSED_DIALOG: PickerState['dialog'] = { open: false, location: '', folders: [], selected: null, status: 'ready' };
const FRESH_PICKER: PickerState = { status: 'loading', entries: [], dialog: CLOSED_DIALOG };

const MISSIONS_KEY: ResourceKey = { kind: 'missions' };
const OPS_KEY: ResourceKey = { kind: 'ops' };

/** The route a client gets when none is given: `/missions`, or `/projects` for a null client on the desktop. */
function defaultRouteOf(client: MissionStatusClient | null, mode: ShellMode): string {
  return client === null && mode === 'desktop' ? '/projects' : '/missions';
}

type SettingsDestination = Extract<Destination, { screen: 'settings' }>;

/** A route normalised and resolved for a client. `pending`: a settings route waiting for the offer (029 FR-033). */
interface Target {
  readonly destination: Destination;
  readonly route: string;
  readonly canonical: boolean;
  readonly pending: boolean;
}

export function createShellController(options: ShellControllerOptions): ShellController {
  const { mode } = options;
  const defaultRoute = (forClient: MissionStatusClient | null): string => defaultRouteOf(forClient, mode);
  /**
   * A null client on the desktop has one destination, the picker (data-model "Destination"), except Settings: a settings
   * destination stays, and its project sections fall back through the offer (029 research R4).
   */
  const coerce = (requested: Destination, forClient: MissionStatusClient | null): Destination =>
    forClient === null && mode === 'desktop' && requested.screen !== 'projects' && requested.screen !== 'settings' ? { screen: 'projects' } : requested;
  /** The default destination of a client: Missions, or the picker for a null client on the desktop. */
  const defaultDestination = (forClient: MissionStatusClient | null): Destination =>
    forClient === null && mode === 'desktop' ? { screen: 'projects' } : { screen: 'missions' };

  // ---- settings (029 research R2 to R5): the port, the switch, the project identity ----
  const port: SettingsPort | null = options.settingsPort ?? null;
  const inDevelopment = options.settings?.inDevelopment === true;
  /** The open project's identity; the External tools visit boundaries bind requests to it (029 research R4). */
  const project: { id: string | undefined } = { id: options.projectId };
  /** The binding of project-bound settings requests: the identity while a project is open, else none (data-model). */
  const bindingNow = (): string | null => (client !== null && project.id !== undefined ? project.id : null);
  /** The External tools visit shown: its route tool and binding; `null` outside External tools. */
  let toolsVisit: { readonly tool: string | null; readonly binding: string | null } | null = null;
  /** The sections offered for a client; `null` while the first capability resolution is pending; empty without a port. */
  const offerFor = (forClient: MissionStatusClient | null): SectionOffer | null =>
    port === null ? [] : port.offer({ projectOpen: forClient !== null, inDevelopment });

  /**
   * Resolution order of a settings destination once the offer is known (contracts/settings-routes.md): the landing
   * marker or a section not offered gives the landing section (the first offered), an empty offer the default
   * destination, and a tool that is not a known tool is dropped (FR-002, FR-003).
   */
  function resolveSettings(requested: SettingsDestination, landing: boolean, offer: SectionOffer, forClient: MissionStatusClient | null): Destination {
    const first = offer[0];
    if (first === undefined) return defaultDestination(forClient);
    if (landing || !offer.includes(requested.section)) return { screen: 'settings', section: first };
    if (requested.tool !== undefined && port?.isKnownTool(requested.tool) !== true) return { screen: 'settings', section: requested.section };
    return requested;
  }

  /** A route normalised, coerced and resolved for a client: `canonical` is false when what is shown differs from the input. */
  function reconcile(route: string, forClient: MissionStatusClient | null): Target {
    const normalised = normaliseRoute(route, mode);
    const requested = normalised.destination;
    let destination: Destination;
    if (requested.screen === 'settings') {
      const offer = offerFor(forClient);
      // Waiting: the provisional destination is shown and nothing is announced until the offer resolves (FR-033).
      if (offer === null) return { destination: requested, route, canonical: true, pending: true };
      destination = resolveSettings(requested, normalised.settings === 'landing', offer, forClient);
    } else {
      destination = coerce(requested, forClient);
    }
    const canonicalRoute = formatRoute(destination);
    return { destination, route: canonicalRoute, canonical: canonicalRoute === route, pending: false };
  }
  const host: ShellHost = options.host ?? {};
  const timers = options.scheduler ?? defaultScheduler;
  const clock = options.clock ?? ((): Date => new Date());
  const afterRender = options.afterRender ?? ((): Promise<void> => Promise.resolve());
  let overrides: ShellCopyOverrides = options.copy ?? {};

  // ---- per-controller state ----
  let client: MissionStatusClient | null = null;
  const initial = reconcile(options.route ?? defaultRoute(options.client), options.client);
  let destination: Destination = initial.destination;
  // The return point of Settings (029 FR-005, FR-032) and the settings route waiting for the offer (FR-033): its raw
  // route, and whether it came from a navigation of the shell's own (a push) or from the host.
  let returnPoint: ReturnPoint | null = null;
  let returnToken = 0;
  let pending: { readonly route: string; readonly push: boolean } | null =
    initial.pending && options.route !== undefined ? { route: options.route, push: false } : null;
  let destroyed = false;
  // The clock when the controller is created, and again whenever a port read or a host result is applied (CP-1 A4).
  let now: string | null = clock().toISOString();
  let copyResult: DriftCopyResult | null = null;
  let copyToken = 0;
  let rescanKey: string | null = null;
  const loadMoreErrors = new Map<string, OpsLoadMoreError>();
  // The desktop picker (session state, FR-014); each listing carries a counter so a stale answer is dropped.
  let picker: PickerState = FRESH_PICKER;
  let projectsSeq = 0;
  let foldersSeq = 0;
  const listeners = new Set<(snapshot: ShellSnapshot) => void>();

  // ---- session ----
  let query = '';
  let filter = '';
  let selected: { scope: string; finding: DriftFindingKey } | null = null;
  const expandedByMission = new Map<string, Record<string, boolean>>();
  let drawerOpen = false;
  let flyoutOpen = false;

  // ---- per-client state (FS2-01): the gate, the first-connected mark and the refused flag all reset in `attach` ----
  const gate = createConnectionGate('connecting');
  let presenter: ConnectionPresenter | null = null;
  let release: (() => void) | null = null;
  let releaseRefocus: (() => void) | null = null;
  let epoch = 0;
  // The degraded banner episode (FR-006, research R5): whether data was on screen when the condition entered
  // {service-missing, contract-mismatch}; kept across a switch between the two, ended on leaving the set and in `detach`.
  let bannerEpisode: { dataLoaded: boolean } | null = null;

  const scheduler = createReadScheduler({
    scheduler: timers,
    read: (key, cursor) => {
      if (client === null) throw new Error('shell controller: a read was issued without a client');
      return readKey(client, key, cursor);
    },
    apply,
    isOpen: () => client !== null && gate.isOpen(),
  });

  // ---- the snapshot ----
  const missionOf = (): string | undefined => ('missionId' in destination ? destination.missionId : undefined);

  function effective(key: ResourceKey): SlotRead {
    // A dashboard without a client has nothing to read: its project layout is the shell error (R-10).
    if (client === null && mode === 'dashboard') return { value: undefined, view: 'error', refusal: null };
    const slot = scheduler.slot(key);
    if (slot === undefined) return { value: undefined, view: 'loading', refusal: null };
    if (slot.value !== undefined) return { value: slot.value, view: slot.view, refusal: slot.refusal };
    const degraded = presenter?.state().startsWith('degraded') ?? false;
    const answered = slot.view !== 'idle' && !(slot.inFlight && degraded === false);
    // FS-05: while degraded, a slot without a value shows error even with a read in flight; an answered view stays.
    if (degraded) return { value: undefined, view: slot.view === 'idle' || slot.view === 'loading' ? 'error' : slot.view, refusal: slot.refusal };
    return { value: undefined, view: answered ? slot.view : 'loading', refusal: slot.refusal };
  }

  function build(): ShellSnapshot {
    const mission = missionOf();
    return buildSnapshot({
      mode,
      destination,
      read: effective,
      loadingMore: (key) => scheduler.loadingMore(key),
      loadMoreError: (key) => loadMoreErrors.get(keyString(key)) ?? null,
      rescanning: (key) => rescanKey === keyString(key),
      connectionState: client === null || presenter === null ? null : presenter.state(),
      condition: presenter?.condition() ?? null,
      refused: presenter?.refused() ?? false,
      copyOverrides: overrides,
      query,
      filter,
      selectedFinding: selected !== null && selected.scope === driftScope(destination) ? selected.finding : null,
      expanded: (mission === undefined ? undefined : expandedByMission.get(mission)) ?? {},
      drawerOpen,
      flyoutOpen,
      copyResult,
      now,
      picker,
      noProject: client === null && mode === 'dashboard',
      settings: settingsState(),
      ...(bannerEpisode === null ? {} : { bannerDataLoaded: bannerEpisode.dataLoaded }),
    });
  }

  /** Where closing Settings goes: the return destination, else the default destination (FR-005, FR-031). */
  const closeTarget = (): Destination => returnPoint?.destination ?? defaultDestination(client);

  function settingsState(): Omit<ShellSnapshot['settings'], 'projectName'> {
    const offer = offerFor(client);
    const target = closeTarget();
    return {
      actionMounted: offer !== null && offer.length > 0,
      actionPressed: destination.screen === 'settings',
      offer,
      pendingRoute: pending?.route ?? null,
      returnPoint,
      closeLabel: target.screen === 'projects' ? 'projects' : 'missions',
      closeRoute: formatRoute(target),
      tools: toolsVisit === null ? null : (port?.toolsView?.() ?? null),
    };
  }

  /**
   * The External tools visit (029 FR-035, FR-041): entered when the shell arrives at `settings/tools` from outside it
   * (never while the route waits for the offer), left when it arrives anywhere else. Within the visit a route change
   * passes the route's tool and a change of the project binding is a project change. Called after every change of the
   * destination or the client; each port member is optional, so a port without External tools gets no call.
   */
  function syncToolsVisit(): void {
    if (port === null || destroyed) return;
    const shown = destination.screen === 'settings' && destination.section === 'tools' && pending === null ? destination : null;
    if (shown === null) {
      if (toolsVisit !== null) {
        toolsVisit = null;
        port.leaveTools?.();
      }
      return;
    }
    const tool = shown.tool ?? null;
    const binding = bindingNow();
    if (toolsVisit === null) {
      toolsVisit = { tool, binding };
      port.enterTools?.(binding);
      port.toolsRoute?.(tool);
      return;
    }
    if (binding !== toolsVisit.binding) {
      toolsVisit = { ...toolsVisit, binding };
      port.projectChanged?.(binding);
    }
    if (tool !== toolsVisit.tool) {
      toolsVisit = { ...toolsVisit, tool };
      port.toolsRoute?.(tool);
    }
  }

  /**
   * Opens or ends the degraded banner episode for the presenter's current condition. Called where the condition can change
   * (`attach`, the presenter's `onChange`, `onState`), before `emit`; never from `build`, which stays free of state
   * changes (research R5).
   */
  function trackBannerEpisode(): void {
    const condition = presenter?.condition() ?? null;
    if (condition !== 'service-missing' && condition !== 'contract-mismatch') {
      bannerEpisode = null;
      return;
    }
    if (bannerEpisode === null) bannerEpisode = { dataLoaded: dataLoaded({ destination, read: effective }) };
  }

  function emit(): void {
    if (destroyed || listeners.size === 0) return;
    const current = build();
    for (const run of [...listeners]) run(current);
  }

  // ---- applying results ----
  function apply(slot: ResourceSlot, outcome: ReadOutcome): void {
    if (destroyed) return;
    now = clock().toISOString();
    const { key } = outcome;
    const id = keyString(key);
    switch (outcome.kind) {
      case 'result':
        Object.assign(slot, applyResult(slot, outcome.result, RESULT_RULES[key.kind]));
        break;
      case 'chain': {
        // Pages read so far when a later page failed (WP02): applied as they are.
        const result: ReadResult = { ok: true, value: outcome.pages };
        Object.assign(slot, applyResult(slot, result, RESULT_RULES[key.kind]));
        loadMoreErrors.delete(id);
        break;
      }
      case 'append':
        slot.value = [...(Array.isArray(slot.value) ? (slot.value as unknown[]) : []), outcome.value];
        slot.refusal = null;
        loadMoreErrors.delete(id);
        break;
      case 'append-failed': {
        if (key.kind !== 'missions' && key.kind !== 'ops') break;
        const outcomeOf = appendFailure(key.kind, outcome.result);
        if (outcomeOf.action === 'restart') scheduler.restartFromFirstPage(key);
        else if (outcomeOf.action === 'load-more-error') loadMoreErrors.set(id, outcomeOf.error);
        break;
      }
    }
    if (rescanKey === id) rescanKey = null;
    emit();
  }

  // ---- per-client wiring ----
  function detach(): void {
    epoch += 1;
    release?.();
    release = null;
    releaseRefocus?.();
    releaseRefocus = null;
    presenter?.dispose();
    presenter = null;
    bannerEpisode = null;
  }

  function attach(next: MissionStatusClient | null): void {
    client = next;
    // Exactly one refocus registration per client. The listener is the shell's own: a throw inside it is a shell error.
    releaseRefocus = safeOnWindowRefocus(host, () => controller.windowRefocused());
    if (destination.screen === 'projects') void loadProjects();
    if (next === null) {
      gate.reset('connecting');
      scheduler.setDisplayed(displayedKeys(destination));
      return;
    }
    const mine = epoch;
    const current = next.connection.state;
    presenter = createConnectionPresenter({
      scheduler: timers,
      initial: current,
      onChange: () => {
        trackBannerEpisode();
        emit();
      },
    });
    gate.reset(current);
    // A client that is already connected has had its first connected: the open gate issues the displayed set (a bypass,
    // never a resync).
    scheduler.setDisplayed(displayedKeys(destination));
    // A client that is already degraded starts its episode here, with this client's (empty) slots.
    trackBannerEpisode();
    const unsubscribe = next.subscribe((change) => onChange(mine, change));
    const unwatch = next.connection.onChange((state) => onState(mine, state));
    release = (): void => {
      unsubscribe();
      unwatch();
    };
  }

  function onChange(mine: number, change: Change): void {
    if (destroyed || mine !== epoch) return;
    switch (change.kind) {
      case 'refused':
        presenter?.setRefused();
        return;
      case 'resync':
        scheduler.requestAll('resync');
        break;
      default:
        if (isStreamChange(change.kind)) for (const key of refreshKeys(change, displayedKeys(destination))) scheduler.request(key, 'stream');
    }
    emit();
  }

  function onState(mine: number, state: ConnectionState): void {
    if (destroyed || mine !== epoch) return;
    const observed = gate.observe(state);
    presenter?.setState(state);
    if (observed === 'first-connected') scheduler.requestAll('navigation');
    else if (observed === 'reconnected' && presenter?.refused() === true) scheduler.requestAll('resync');
    trackBannerEpisode();
    emit();
  }

  function resetSession(): void {
    query = '';
    filter = '';
    selected = null;
    expandedByMission.clear();
    // drawerOpen and flyoutOpen are shell-wide, for the life of the mounted shell: a client swap keeps them (CP-1 A5).
    copyResult = null;
    copyToken += 1;
    rescanKey = null;
    loadMoreErrors.clear();
    leavePicker();
  }

  // ---- the desktop picker ----
  /** The one predicate behind FR-015: the picker and dialog commands act on the desktop only. */
  const pickerAllowed = mode === 'desktop';

  /** Drops any listing in flight and closes the dialog. */
  function leavePicker(): void {
    projectsSeq += 1;
    foldersSeq += 1;
    picker = FRESH_PICKER;
  }

  async function loadProjects(): Promise<void> {
    if (destroyed || !pickerAllowed) return;
    const seq = ++projectsSeq;
    picker = { ...picker, status: 'loading', entries: [] };
    emit();
    const answer = await safeListRecentProjects(host);
    if (destroyed || seq !== projectsSeq) return;
    now = clock().toISOString();
    picker = answer.ok
      ? { ...picker, status: answer.entries.length === 0 ? 'empty' : 'ready', entries: answer.entries }
      : { ...picker, status: 'error', entries: [] };
    emit();
  }

  async function listFolders(location: string, selected: string | null): Promise<void> {
    if (destroyed || !pickerAllowed) return;
    const seq = ++foldersSeq;
    picker = { ...picker, dialog: { ...picker.dialog, open: true, selected, status: 'loading' } };
    emit();
    const answer = await safeListFolders(host, location);
    if (destroyed || seq !== foldersSeq) return;
    now = clock().toISOString();
    const dialog = picker.dialog;
    const folders: readonly FolderEntry[] = answer.ok ? answer.folders : dialog.folders;
    picker = {
      ...picker,
      dialog: {
        ...dialog,
        location: answer.ok ? answer.location : dialog.location,
        folders,
        status: !answer.ok ? 'error' : answer.folders.length === 0 ? 'empty' : 'ready',
      },
    };
    emit();
  }

  const requestOpenProject = (): Promise<void> => {
    if (destroyed || !pickerAllowed) return Promise.resolve();
    picker = { ...picker, dialog: { open: true, location: '', folders: [], selected: null, status: 'loading' } };
    return listFolders('', null);
  };

  // ---- navigation ----
  /**
   * Shows a destination: all the state work, and no `routeChanged`. Answers whether it re-selected the one shown. `wait`
   * is the settings route the destination stands in for while the offer is pending; any other show drops it.
   */
  function show(requested: Destination, wait: { route: string; push: boolean } | null = null): boolean {
    if (destroyed) return false;
    // The picker does not exist on the dashboard: `/projects` is Missions there, as in parseRoute.
    const hosted: Destination = requested.screen === 'projects' && !pickerAllowed ? { screen: 'missions' } : requested;
    // A null client on the desktop shows the picker whatever is asked for (ARCH-001), Settings excepted.
    const next = coerce(hosted, client);
    const same = formatRoute(destination) === formatRoute(next);
    // Arriving in Settings from outside remembers where from; arriving anywhere outside clears it (FR-032).
    if (next.screen !== 'settings') returnPoint = null;
    else if (destination.screen !== 'settings') returnPoint = { destination, token: ++returnToken };
    // Every settings navigation (entering, a section change, closing, Back out of it) closes the drawer and the flyout:
    // the frame closes them only on `sk-navigate`, which the settings sidebar never emits (029 research R5).
    if (next.screen === 'settings' || destination.screen === 'settings') {
      drawerOpen = false;
      flyoutOpen = false;
    }
    pending = wait;
    destination = next;
    if (next.screen !== 'projects') leavePicker();
    copyToken += 1;
    copyResult = null;
    const scope = driftScope(next);
    if (scope !== null && selected !== null && selected.scope !== scope) selected = null;
    scheduler.setDisplayed(displayedKeys(next));
    // Re-selecting the current destination reads its own data fresh (US6-2).
    if (same) for (const key of displayedSet(next).explicit) scheduler.request(key, 'navigation');
    const shown = new Set(displayedKeys(next).map(keyString));
    for (const id of [...loadMoreErrors.keys()]) if (!shown.has(id)) loadMoreErrors.delete(id);
    if (rescanKey !== null && !shown.has(rescanKey)) rescanKey = null;
    if (next.screen === 'projects') void loadProjects();
    syncToolsVisit();
    emit();
    return same;
  }

  /** A navigation the shell makes itself: the state first, then `routeChanged` with the canonical route. Another
   *  destination is a push; re-selecting the one shown re-reads it, like Refresh, so it is a replace (US4). */
  function navigate(requested: Destination): void {
    if (destroyed) return;
    let next = requested;
    if (next.screen === 'settings') {
      const offer = offerFor(client);
      // Waiting for the offer: shown provisionally, announced as a push once resolved (FR-033).
      if (offer === null) {
        show(next, { route: formatRoute(next), push: true });
        return;
      }
      next = resolveSettings(next, false, offer, client);
    }
    const same = show(next);
    safeRouteChanged(host, formatRoute(destination), same);
  }

  /** A route the host set: normalised, and announced once only when it was not already canonical (no echo loop). */
  function applyHostRoute(route: string): void {
    if (destroyed) return;
    const normalised = normaliseRoute(route, mode);
    if (normalised.destination.screen === 'settings') {
      const offer = offerFor(client);
      if (offer === null) {
        show(normalised.destination, { route, push: false });
        return;
      }
      show(resolveSettings(normalised.destination, normalised.settings === 'landing', offer, client));
      const shown = formatRoute(destination);
      if (shown !== route) safeRouteChanged(host, shown, true);
      return;
    }
    show(normalised.destination);
    // Announce what is shown when it is not the route given: a normalisation, or the null-client coercion.
    const shown = formatRoute(destination);
    if (!normalised.canonical || shown !== normalised.route) safeRouteChanged(host, shown, true);
  }

  /**
   * The offer resolved or changed: a waiting route is resolved once (a push for the shell's own navigation; for a host
   * route a replace only when it falls back), and a settings destination no longer offered is replaced by the landing
   * section, or by the default destination when nothing is offered (FR-002, FR-008, FR-033).
   */
  function offerChanged(): void {
    if (destroyed) return;
    const offer = offerFor(client);
    if (offer === null) return;
    if (pending !== null) {
      const { route, push } = pending;
      const normalised = normaliseRoute(route, mode);
      const requested = normalised.destination;
      show(requested.screen === 'settings' ? resolveSettings(requested, normalised.settings === 'landing', offer, client) : requested);
      const shown = formatRoute(destination);
      if (push) safeRouteChanged(host, shown, false);
      else if (shown !== route) safeRouteChanged(host, shown, true);
      return;
    }
    if (destination.screen === 'settings') {
      const resolved = resolveSettings(destination, false, offer, client);
      if (formatRoute(resolved) !== formatRoute(destination)) {
        show(resolved);
        safeRouteChanged(host, formatRoute(destination), true);
        return;
      }
    }
    syncToolsVisit();
    emit();
  }

  function explicitRefresh(trigger: 'refresh' | 'refocus'): void {
    if (destroyed) return;
    if (destination.screen !== 'artifacts' && destination.screen !== 'ops') return;
    for (const key of displayedSet(destination).explicit) scheduler.request(key, trigger);
    emit();
  }

  // ---- commands ----
  function chromeKeys(): ResourceKey[] {
    switch (destination.screen) {
      case 'missions':
      case 'drift':
      case 'ops':
        return [{ kind: 'project' }];
      case 'pipeline':
      case 'work-packages':
      case 'artifacts':
        return [{ kind: 'mission', missionId: destination.missionId }];
      case 'projects':
      case 'settings':
        return [];
    }
  }

  async function copyCommand(value: string): Promise<void> {
    if (destroyed) return;
    const token = ++copyToken;
    copyResult = null;
    emit();
    await afterRender();
    const answer = await safeCopyText(host, value);
    // The destination changed while the host was copying: navigation reset copyResult; the late answer is not applied.
    if (destroyed || token !== copyToken) return;
    copyResult = answer;
    emit();
  }

  const retry = (key: ResourceKey, cursor?: string): void => {
    if (destroyed) return;
    scheduler.request(key, 'retry', cursor);
    emit();
  };

  const loadMore = (key: ResourceKey, cursor: string): void => {
    if (destroyed) return;
    loadMoreErrors.delete(keyString(key));
    scheduler.loadMore(key, cursor);
    emit();
  };

  const rescan = (missionId: string | null): void => {
    if (destroyed) return;
    const key: ResourceKey = missionId === null ? { kind: 'drift' } : { kind: 'drift', missionId };
    if (scheduler.slot(key) === undefined) return;
    rescanKey = keyString(key);
    scheduler.request(key, 'rescan');
    emit();
  };

  const mutate = (change: () => void): void => {
    if (destroyed) return;
    change();
    emit();
  };

  // ---- the intent commands (the table in ../intents/table.ts is the only dispatcher) ----
  // An intent's detail is untrusted: a destination whose ids miss their contract patterns is dropped silently, with no host
  // call, no read and no routeChanged (CON-002).
  const go = (next: Destination): void => {
    if (isValidDestination(next)) navigate(next);
  };
  const hrefDestination = (d: ShellNavigateDetail): Destination => parseRoute((text(d, 'href') ?? '').replace(/^#/, ''), mode);

  function openMission(d: SkOpenMissionDetail): void {
    const missionId = text(d, 'missionId');
    if (missionId !== undefined) go({ screen: 'pipeline', missionId });
  }
  function openArtifacts(d: SkViewArtifactsDetail): void {
    const missionId = text(d, 'missionId');
    if (missionId !== undefined) go({ screen: 'artifacts', missionId });
  }
  function openArtifact(d: SkSelectArtifactDetail | SkOpenArtifactDetail): void {
    const missionId = text(d, 'missionId');
    const path = text(d, 'path');
    if (missionId !== undefined && path !== undefined) go({ screen: 'artifacts', missionId, path });
  }
  function openWorkPackage(d: SkSelectWorkPackageDetail): void {
    const missionId = text(d, 'missionId');
    const wpId = text(d, 'wpId');
    if (missionId !== undefined && wpId !== undefined) go({ screen: 'work-packages', missionId, wpId });
  }
  function retryDrift(d: SkDriftRetryLoadDetail): void {
    const missionId = text(d, 'missionId');
    const key: ResourceKey = missionId === undefined ? { kind: 'drift' } : { kind: 'drift', missionId };
    if (isValidDestination({ screen: 'drift', ...(missionId === undefined ? {} : { missionId }) })) retry(key);
  }
  function retryWorkPackage(d: SkRetryLoadDetail): void {
    const target = text(d, 'target');
    const wp = target === 'work-package' || target === 'detail' ? member(d, target) : undefined;
    if (wp === undefined) return;
    const missionId = text(wp, 'missionId');
    const wpId = text(wp, 'wpId');
    if (missionId === undefined || wpId === undefined) return;
    if (!isValidDestination({ screen: 'work-packages', missionId, wpId })) return;
    retry({ kind: target === 'work-package' ? 'wp' : 'wp-detail', missionId, wpId });
  }
  function retryArtifact(d: SkArtifactRetryLoadDetail): void {
    const missionId = text(d, 'missionId');
    if (missionId === undefined) return;
    const target = text(d, 'target');
    const content = member(d, 'content');
    const path = content === undefined ? undefined : text(content, 'path');
    if (!isValidDestination({ screen: 'artifacts', missionId, ...(path === undefined ? {} : { path }) })) return;
    if (target === 'content' && path !== undefined) retry({ kind: 'artifact', missionId, path });
    else if (target === 'listing') retry({ kind: 'artifacts', missionId });
  }
  function findingOf(d: SkSelectFindingDetail): DriftFindingKey | null {
    const missionId = text(d, 'missionId');
    const kind = text(d, 'kind');
    const artifactPath = text(d, 'artifactPath');
    return missionId === undefined || kind === undefined || artifactPath === undefined ? null : { missionId, kind, artifactPath };
  }

  /** `studio-open-diagnostics` (029 FR-039): decoded by the port first; a push only while Diagnostics is offered. */
  function openDiagnostics(detail: StudioOpenDiagnosticsDetail): void {
    if (destroyed) return;
    const decoded = port?.decodeDiagnostics?.(detail) ?? null;
    if (decoded === null || offerFor(client)?.includes('diagnostics') !== true) return;
    navigate(decoded.tool === undefined ? { screen: 'settings', section: 'diagnostics' } : { screen: 'settings', section: 'diagnostics', tool: decoded.tool });
  }

  const intentCommands: IntentCommands = {
    mode,
    navigateHref: (d) => go(hrefDestination(d)),
    toggleFolder: (d) => controller.toggleFolder(text(d, 'id') ?? '', field(d, 'expanded') === true),
    toggleDrawer: (d) => controller.setDrawerOpen(field(d, 'open') === true),
    toggleFlyout: (d) => controller.setFlyoutOpen(field(d, 'open') === true),
    retryChrome: () => controller.retryChrome(),
    openMission,
    openMissions: () => go({ screen: 'missions' }),
    openArtifacts,
    openArtifact,
    openWorkPackage,
    search: (d) => controller.setQuery(text(d, 'query') ?? ''),
    filterChange: (d) => controller.setFilter(text(d, 'filter') ?? ''),
    loadMoreMissions: (d) => loadMore(MISSIONS_KEY, text(d, 'cursor') ?? ''),
    loadMoreOps: (d) => loadMore(OPS_KEY, text(d, 'cursor') ?? ''),
    retryWorkPackage,
    retryArtifact,
    retryDrift,
    retryOps: (d) => retry(OPS_KEY, text(d, 'cursor')),
    selectFinding: (d) => controller.selectFinding(findingOf(d)),
    rescanDrift: (d) => rescan(text(d, 'missionId') ?? null),
    openLink: (d) => controller.openExternalLink(text(d, 'href') ?? ''),
    copyCommand: (d) => copyCommand(text(d, 'text') ?? ''),
    openProject: (d) => controller.openProject(text(d, 'key') ?? ''),
    requestOpenProject,
    retryProjects: (d) => (['projects', 'project'].includes(text(d, 'target') ?? '') ? loadProjects() : Promise.resolve()),
    browseFolder: (d) => controller.browseFolder(text(d, 'location') ?? ''),
    confirmOpenProject: (d) => controller.confirmOpenProject(text(d, 'location') ?? ''),
    retryFolders: (d) => (text(d, 'target') === 'folders' ? controller.retryFolders() : Promise.resolve()),
    settingsIntent: (name, d) => port?.intent?.(name, d),
    openDiagnostics,
  };

  const controller: ShellController = {
    snapshot: build,
    subscribe(run) {
      listeners.add(run);
      run(build());
      return () => {
        listeners.delete(run);
      };
    },
    navigate,
    setRoute: applyHostRoute,
    setClient(next, route, projectId) {
      if (destroyed) return;
      detach();
      scheduler.setDisplayed([]);
      resetSession();
      project.id = projectId;
      // The return destination belonged to the old project: closing goes to the new client's default (029 FR-005).
      returnPoint = null;
      // No route: the default of (client, mode), never the old client's destination (ARCH-001a). A settings destination
      // is not the project's: it stays, re-resolved for the new client's offer (029 FR-008, edge case "the project
      // closes while Settings shows a project section").
      const previous = formatRoute(destination);
      const stay = route === undefined && destination.screen === 'settings';
      const waiting = pending;
      const target = reconcile(route ?? (stay ? (waiting?.route ?? previous) : defaultRoute(next)), next);
      destination = target.destination;
      pending = target.pending ? { route: route ?? waiting?.route ?? previous, push: waiting?.push === true && route === undefined } : null;
      attach(next);
      syncToolsVisit();
      emit();
      if (target.pending) return;
      // A given route is announced when it was not canonical; a defaulted one when it moves the host's screen.
      if (route === undefined ? target.route !== previous : !target.canonical) safeRouteChanged(host, target.route, true);
    },
    toggleSettings() {
      if (destroyed) return;
      if (destination.screen === 'settings') {
        controller.closeSettings();
        return;
      }
      const landing = offerFor(client)?.[0];
      if (landing !== undefined) navigate({ screen: 'settings', section: landing });
    },
    closeSettings() {
      if (destroyed || destination.screen !== 'settings') return;
      navigate(closeTarget());
    },
    setCopy(copy) {
      mutate(() => {
        overrides = copy ?? {};
      });
    },
    destroy() {
      if (destroyed) return;
      detach();
      scheduler.dispose();
      releaseOffer?.();
      releaseSession?.();
      destroyed = true;
      listeners.clear();
    },
    refresh() {
      explicitRefresh('refresh');
      // The Refresh flow counts as a navigation the shell made itself (R-02).
      if (!destroyed && (destination.screen === 'artifacts' || destination.screen === 'ops')) safeRouteChanged(host, formatRoute(destination), true);
    },
    windowRefocused: () => explicitRefresh('refocus'),
    intent(tag, event, detail) {
      // Own properties only: a name inherited from Object.prototype is no pair. One hop at most: a nested element's `via`
      // names the hosting element whose entry handles the same event.
      const handler = resolveHandler(tag, event);
      return handler === undefined ? Promise.resolve() : Promise.resolve(handler(intentCommands, detail));
    },
    setQuery: (value) => mutate(() => (query = value)),
    setFilter: (value) => mutate(() => (filter = value)),
    selectFinding(finding) {
      const scope = driftScope(destination);
      mutate(() => {
        selected = finding === null || scope === null ? null : { scope, finding };
      });
    },
    toggleFolder(id, expanded) {
      const mission = missionOf();
      if (mission === undefined) return;
      mutate(() => {
        expandedByMission.set(mission, { ...(expandedByMission.get(mission) ?? {}), [id]: expanded });
      });
    },
    setDrawerOpen: (open) => mutate(() => (drawerOpen = open)),
    setFlyoutOpen: (open) => mutate(() => (flyoutOpen = open)),
    retry,
    retryChrome() {
      if (destroyed) return;
      for (const key of chromeKeys()) {
        const view = effective(key).view;
        if (view === 'error' || view === 'not-found') scheduler.request(key, 'retry');
      }
      emit();
    },
    loadMore,
    rescan,
    copyCommand,
    openProject(key) {
      if (destroyed || !pickerAllowed) return;
      safeOpenProject(host, { key });
    },
    requestOpenProject,
    retryProjects: loadProjects,
    browseFolder: (location) => listFolders(location, location),
    confirmOpenProject(location) {
      if (destroyed || !pickerAllowed) return;
      safeOpenProject(host, { location });
    },
    retryFolders: () => listFolders(picker.dialog.location, picker.dialog.selected),
    openExternalLink(href) {
      if (!destroyed && isAllowedExternalHref(href)) safeOpenExternalLink(host, href);
    },
  };

  // The session's state is re-emitted; the offer resolving or changing resolves any waiting route (029 FR-033).
  const releaseOffer = port?.onOfferChange(offerChanged) ?? null;
  const releaseSession = port?.subscribe(emit) ?? null;
  attach(options.client);
  syncToolsVisit();
  if (options.route !== undefined && !initial.canonical) safeRouteChanged(host, initial.route, true);
  return controller;
}
