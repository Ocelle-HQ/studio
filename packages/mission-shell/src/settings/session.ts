// The settings session (research R2, plan D2): implements the controller's SettingsPort over a ShellHost. Phase 1: the
// offer part. Capabilities are read once, at creation, through 030's guarded entry point (they describe the host, not
// the project, research R4); until that read settles the offer is pending (FR-033). The known tool ids are 030's.
import { TOOL_IDS } from '@moes-media/mission-ui/src/contract/settings/index';
import type { CapabilitySet } from '@moes-media/mission-ui/src/contract/settings/index';
import type { SettingsPort } from '../controller/settings-port';
import type { ShellHost } from '../core/host';
import { safeCapabilities } from './host-settings';
import { sectionOffer } from './sections';

export function createSettingsSession(host: ShellHost): SettingsPort {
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
