// A fake SettingsPort for the controller's settings tests (029 T003, T004; research R2): the offer is set by the test
// (null while pending), project sections drop out while no project is open, and every state the controller asks
// with is recorded. The real session is composed in settings-composition.test.ts.
import { TOOL_IDS } from '@moes-media/mission-ui/src/contract/settings/index';
import type { OfferState, SectionOffer, SettingsPort } from '../../src/controller/settings-port';
import type { SettingsSection } from '../../src/core/routes';

/** Every section, in sidebar order. */
export const ALL_SECTIONS: SectionOffer = ['general', 'appearance', 'tools', 'diagnostics', 'project', 'dashboard-layout'];
const PROJECT_SECTIONS: readonly SettingsSection[] = ['project', 'dashboard-layout'];

export interface FakeSettingsPort {
  readonly port: SettingsPort;
  /** Settles the offer (the first capability resolution) and calls the offer listeners. */
  resolve(offer: SectionOffer): void;
  /** Every state `offer` was asked with, oldest first. */
  readonly states: OfferState[];
  /** The offer listeners currently registered. */
  offerListeners(): number;
  /** The session listeners currently registered. */
  sessionListeners(): number;
  destroyed(): boolean;
}

export function fakeSettingsPort(initial: SectionOffer | null = ALL_SECTIONS): FakeSettingsPort {
  let offer: SectionOffer | null = initial;
  let destroyed = false;
  const offerListeners = new Set<() => void>();
  const sessionListeners = new Set<() => void>();
  const states: OfferState[] = [];
  const port: SettingsPort = {
    isKnownTool: (id) => (TOOL_IDS as readonly string[]).includes(id),
    offer(state) {
      states.push(state);
      if (offer === null) return null;
      return offer.filter((section) => state.projectOpen || !PROJECT_SECTIONS.includes(section));
    },
    onOfferChange(listener) {
      offerListeners.add(listener);
      return () => void offerListeners.delete(listener);
    },
    subscribe(listener) {
      sessionListeners.add(listener);
      return () => void sessionListeners.delete(listener);
    },
    destroy() {
      destroyed = true;
    },
  };
  return {
    port,
    resolve(next) {
      offer = next;
      for (const listener of [...offerListeners]) listener();
    },
    states,
    offerListeners: () => offerListeners.size,
    sessionListeners: () => sessionListeners.size,
    destroyed: () => destroyed,
  };
}
