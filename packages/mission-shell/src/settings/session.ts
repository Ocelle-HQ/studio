// The settings session (research R2, plan D2): implements the controller's SettingsPort over a ShellHost. Phase 1: the
// offer part. Capabilities are read once, at creation, through 030's guarded entry point (they describe the host, not
// the project, research R4); until that read settles the offer is pending (FR-033). The known tool ids are 030's.
import { TOOL_IDS } from '@moes-media/mission-ui/src/contract/settings/index';
import type { CapabilitySet, ToolId } from '@moes-media/mission-ui/src/contract/settings/index';
import type { ExternalToolsView, RowState } from '@moes-media/mission-ui/src/logic/external-tools-types';
import type { SettingsPort } from '../controller/settings-port';
import type { ShellHost } from '../core/host';
import type { LateResults } from '../core/late-results';
import { safeCapabilities } from './host-settings';
import { sectionOffer } from './sections';

export interface SettingsSessionOptions {
  /** Offer the in-development sections (029 FR-011); decides the Diagnostics link (FR-016). Default false. */
  readonly inDevelopment?: boolean;
  /** The mount's late-result helper; default a new one (a test seam, like the controller's scheduler). */
  readonly late?: LateResults;
}

const EMPTY_ROW: RowState = { pending: null, pendingCandidate: null, test: null, browsed: null, failure: null, applied: 0, resetToAutomatic: 0 };

export function createSettingsSession(host: ShellHost, options: SettingsSessionOptions = {}): SettingsPort {
  void options;
  const inertView: ExternalToolsView = {
    status: 'loading',
    inventory: null,
    saved: 'unknown',
    capabilities: new Set(),
    notice: null,
    expandTool: null,
    expandSeq: 0,
    rows: Object.fromEntries(TOOL_IDS.map((tool) => [tool, EMPTY_ROW])) as Record<ToolId, RowState>,
    rescanPending: false,
    patchPending: false,
    announcements: [],
    diagnosticsLink: false,
  };
  let capabilities: CapabilitySet | null = null;
  let destroyed = false;
  const offerListeners = new Set<() => void>();
  const sessionListeners = new Set<() => void>();

  // safeCapabilities never rejects: absent, throwing or malformed is the empty set (030 FR-010).
  void safeCapabilities(host).then((resolved) => {
    if (destroyed) return;
    capabilities = resolved;
    for (const listener of [...offerListeners]) listener();
    offerListeners.clear();
  });

  return {
    isKnownTool: (id) => (TOOL_IDS as readonly string[]).includes(id),
    offer: (state) => (capabilities === null ? null : sectionOffer(capabilities, state)),
    onOfferChange(listener) {
      if (destroyed || capabilities !== null) return () => undefined;
      offerListeners.add(listener);
      return () => void offerListeners.delete(listener);
    },
    enterTools: () => undefined,
    leaveTools: () => undefined,
    projectChanged: () => undefined,
    toolsRoute: () => undefined,
    intent: () => undefined,
    decodeDiagnostics: () => null,
    toolsView: () => inertView,
    subscribe(listener) {
      if (destroyed) return () => undefined;
      sessionListeners.add(listener);
      return () => void sessionListeners.delete(listener);
    },
    destroy() {
      destroyed = true;
      offerListeners.clear();
      sessionListeners.clear();
    },
  };
}
