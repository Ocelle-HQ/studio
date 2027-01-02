// The settings session (research R2, plan D2): implements the controller's SettingsPort over a ShellHost. The offer:
// capabilities are read once, at creation, through 030's guarded entry point (they describe the host, not the project,
// research R4); until that read settles the offer is pending (FR-033). The known tool ids are 030's. External tools
// (phase 3): the visit boundaries, the intents and the screen's data, from ./external-tools over the mount's late-result
// helper.
import { TOOL_IDS } from '@moes-media/mission-ui/src/contract/settings/index';
import type { CapabilitySet } from '@moes-media/mission-ui/src/contract/settings/index';
import type { ExternalToolsView } from '@moes-media/mission-ui/src/logic/external-tools-types';
import type { SettingsPort } from '../controller/settings-port';
import type { ShellHost } from '../core/host';
import { createLateResults, type LateResults } from '../core/late-results';
import { createExternalTools, decodeDiagnostics } from './external-tools';
import { safeCapabilities } from './host-settings';
import { sectionOffer } from './sections';

export interface SettingsSessionOptions {
  /** Offer the in-development sections (029 FR-011); decides the Diagnostics link (FR-016). Default false. */
  readonly inDevelopment?: boolean;
  /** The mount's late-result helper; default a new one (a test seam, like the controller's scheduler). */
  readonly late?: LateResults;
}

export function createSettingsSession(host: ShellHost, options: SettingsSessionOptions = {}): SettingsPort {
  const inDevelopment = options.inDevelopment === true;
  let capabilities: CapabilitySet | null = null;
  let destroyed = false;
  const offerListeners = new Set<() => void>();
  const sessionListeners = new Set<() => void>();

  const notify = (): void => {
    if (destroyed) return;
    for (const listener of [...sessionListeners]) listener();
  };

  const tools = createExternalTools({
    host,
    late: options.late ?? createLateResults(),
    capabilities: () => capabilities,
    // Diagnostics needs no project, so the offer without one decides it.
    diagnosticsOffered: () => capabilities !== null && sectionOffer(capabilities, { projectOpen: false, inDevelopment }).includes('diagnostics'),
    changed: notify,
  });

  // safeCapabilities never rejects: absent, throwing or malformed is the empty set (030 FR-010).
  void safeCapabilities(host).then((resolved) => {
    if (destroyed) return;
    capabilities = resolved;
    for (const listener of [...offerListeners]) listener();
    offerListeners.clear();
    tools.capabilitiesResolved();
  });

  return {
    isKnownTool: (id) => (TOOL_IDS as readonly string[]).includes(id),
    offer: (state) => (capabilities === null ? null : sectionOffer(capabilities, state)),
    onOfferChange(listener) {
      if (destroyed || capabilities !== null) return () => undefined;
      offerListeners.add(listener);
      return () => void offerListeners.delete(listener);
    },
    enterTools: (binding) => tools.enter(binding),
    leaveTools: () => tools.leave(),
    projectChanged: (binding) => tools.projectChanged(binding),
    toolsRoute: (tool) => tools.route(tool),
    intent: (name, detail) => tools.intent(name, detail),
    decodeDiagnostics,
    toolsView: (): ExternalToolsView => tools.view(),
    subscribe(listener) {
      if (destroyed) return () => undefined;
      sessionListeners.add(listener);
      return () => void sessionListeners.delete(listener);
    },
    destroy() {
      destroyed = true;
      tools.destroy();
      offerListeners.clear();
      sessionListeners.clear();
    },
  };
}
