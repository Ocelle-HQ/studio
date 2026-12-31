// The section offer (029 T004; data-model "Section-to-capability table", "Controller settings state" actionMounted
// and offer; FR-002, FR-007, FR-008, FR-011; US2 AS4, AS5): the table, the in-development switch, the offer the
// controller asks the port for and shows, the Settings action mounted only for a resolved non-empty offer, the offer
// recomputed on setClient, and a controller with no port (empty offer, settings routes fall back).
import { CAPABILITIES, TOOL_IDS, capabilitySet, emptyCapabilitySet } from '@moes-media/mission-ui/src/contract/settings/index';
import { describe, expect, it } from 'vitest';
import { createFixtureClient } from '../../src/client/fixture';
import { createShellController, type ShellController, type ShellControllerOptions } from '../../src/controller/shell-controller';
import type { ShellHost } from '../../src/core/host';
import type { OfferState, SectionOffer, SettingsPort } from '../../src/controller/settings-port';
import { formatRoute, type SettingsSection } from '../../src/core/routes';
import { SECTION_TABLE, sectionOffer } from '../../src/settings/sections';
import { createFakeScheduler, flushMicrotasks } from '../support/fake-scheduler';

const [SETTINGS_READ, , TOOLS_OBSERVE, , , , , DIAGNOSTICS_READ] = CAPABILITIES;
const ALL = capabilitySet(CAPABILITIES);
const OPEN_DEV = { projectOpen: true, inDevelopment: true } as const;

// A fake SettingsPort (research R2): the offer is set by the test (null while pending), project sections drop out
// while no project is open, and every state the controller asks with is recorded. It lives in this file, not in
// test/support, so that its import of the phase's port module is red only inside a test file (review round 1, R1-01).
/** Every section, in sidebar order. */
const ALL_SECTIONS: SectionOffer = ['general', 'appearance', 'tools', 'diagnostics', 'project', 'dashboard-layout'];
const PROJECT_SECTIONS: readonly SettingsSection[] = ['project', 'dashboard-layout'];

interface FakeSettingsPort {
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

function fakeSettingsPort(initial: SectionOffer | null = ALL_SECTIONS): FakeSettingsPort {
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

describe('the section-to-capability table', () => {
  it('has one row per section, in sidebar order, with its capability, project need and in-development flag', () => {
    expect(SECTION_TABLE).toEqual([
      { section: 'general', capability: SETTINGS_READ, needsProject: false, inDevelopment: true },
      { section: 'appearance', capability: SETTINGS_READ, needsProject: false, inDevelopment: true },
      { section: 'tools', capability: TOOLS_OBSERVE, needsProject: false, inDevelopment: false },
      { section: 'diagnostics', capability: DIAGNOSTICS_READ, needsProject: false, inDevelopment: true },
      { section: 'project', capability: SETTINGS_READ, needsProject: true, inDevelopment: true },
      { section: 'dashboard-layout', capability: SETTINGS_READ, needsProject: true, inDevelopment: true },
    ]);
  });
});

describe('sectionOffer (FR-007, FR-008, FR-011)', () => {
  it('every capability, a project and in-development sections: every section, in sidebar order', () => {
    expect(sectionOffer(ALL, OPEN_DEV)).toEqual(ALL_SECTIONS);
  });

  it('in-development sections off (the live default): External tools only', () => {
    expect(sectionOffer(ALL, { projectOpen: true, inDevelopment: false })).toEqual(['tools']);
    expect(sectionOffer(ALL, { projectOpen: false, inDevelopment: false })).toEqual(['tools']);
  });

  it('no project open: the project group is not offered', () => {
    expect(sectionOffer(ALL, { projectOpen: false, inDevelopment: true })).toEqual(['general', 'appearance', 'tools', 'diagnostics']);
  });

  it('each section needs its own capability', () => {
    expect(sectionOffer(capabilitySet([TOOLS_OBSERVE]), OPEN_DEV)).toEqual(['tools']);
    expect(sectionOffer(capabilitySet([SETTINGS_READ]), OPEN_DEV)).toEqual(['general', 'appearance', 'project', 'dashboard-layout']);
    expect(sectionOffer(capabilitySet([DIAGNOSTICS_READ]), OPEN_DEV)).toEqual(['diagnostics']);
    expect(sectionOffer(capabilitySet([SETTINGS_READ, TOOLS_OBSERVE, DIAGNOSTICS_READ]), { projectOpen: false, inDevelopment: false })).toEqual(['tools']);
  });

  it('no capability: nothing is offered', () => {
    expect(sectionOffer(emptyCapabilitySet(), OPEN_DEV)).toEqual([]);
    // Positive control for the same call shape.
    expect(sectionOffer(capabilitySet([TOOLS_OBSERVE]), { projectOpen: false, inDevelopment: false })).toEqual(['tools']);
  });
});

function controllerWith(options: Partial<ShellControllerOptions> & Pick<ShellControllerOptions, 'client'>): {
  controller: ShellController;
  routes: unknown[][];
} {
  const routes: unknown[][] = [];
  const host: ShellHost = { routeChanged: (route, change) => void routes.push([route, change]) };
  const controller = createShellController({ mode: 'desktop', scheduler: createFakeScheduler(), host, ...options });
  return { controller, routes };
}

function settingsOf(controller: ShellController) {
  const state = controller.snapshot().settings;
  expect(state, 'the snapshot carries the settings state').toBeDefined();
  return state;
}

describe('the offer in the controller (FR-008)', () => {
  it('the Settings action is mounted only for a resolved, non-empty offer', async () => {
    const fake = createFakeScheduler();
    const pending = fakeSettingsPort(null);
    const { controller } = controllerWith({ client: createFixtureClient({ scheduler: fake }), settingsPort: pending.port });
    expect(settingsOf(controller)?.offer).toBeNull();
    expect(settingsOf(controller)?.actionMounted).toBe(false);
    pending.resolve(['tools']);
    await flushMicrotasks();
    expect(settingsOf(controller)?.offer).toEqual(['tools']);
    expect(settingsOf(controller)?.actionMounted).toBe(true);

    const empty = fakeSettingsPort([]);
    const second = controllerWith({ client: createFixtureClient({ scheduler: fake }), settingsPort: empty.port });
    expect(settingsOf(second.controller)?.offer).toEqual([]);
    expect(settingsOf(second.controller)?.actionMounted).toBe(false);
  });

  it('asks the port with the project state and the in-development switch (default off)', () => {
    const fake = createFakeScheduler();
    const off = fakeSettingsPort();
    const first = controllerWith({ client: createFixtureClient({ scheduler: fake }), settingsPort: off.port });
    settingsOf(first.controller);
    expect(off.states.at(-1)).toEqual({ projectOpen: true, inDevelopment: false });

    const on = fakeSettingsPort();
    const second = controllerWith({ client: null, settingsPort: on.port, settings: { inDevelopment: true } });
    settingsOf(second.controller);
    expect(on.states.at(-1)).toEqual({ projectOpen: false, inDevelopment: true });
  });

  it('setClient recomputes the offer, and a section no longer offered falls back with one replace', () => {
    const fake = createFakeScheduler();
    const port = fakeSettingsPort();
    const { controller, routes } = controllerWith({
      client: createFixtureClient({ scheduler: fake }),
      route: '/settings/project',
      settingsPort: port.port,
      settings: { inDevelopment: true },
    });
    expect(settingsOf(controller)?.offer).toEqual(ALL_SECTIONS);
    controller.setClient(null);
    expect(settingsOf(controller)?.offer).toEqual(['general', 'appearance', 'tools', 'diagnostics']);
    expect(formatRoute(controller.snapshot().destination)).toBe('/settings/general');
    expect(routes).toEqual([['/settings/general', { replace: true }]]);
    controller.setClient(createFixtureClient({ scheduler: fake }), undefined, 'project-1');
    expect(settingsOf(controller)?.offer).toEqual(ALL_SECTIONS);
    expect(formatRoute(controller.snapshot().destination)).toBe('/settings/general');
    expect(routes).toHaveLength(1);
  });

  it('with no port the offer is empty: no action, and a settings route falls back to the default destination (US2 AS5)', () => {
    const fake = createFakeScheduler();
    const withClient = controllerWith({ client: createFixtureClient({ scheduler: fake }), route: '/settings/tools' });
    expect(settingsOf(withClient.controller)?.offer).toEqual([]);
    expect(settingsOf(withClient.controller)?.actionMounted).toBe(false);
    expect(formatRoute(withClient.controller.snapshot().destination)).toBe('/missions');
    expect(withClient.routes).toEqual([['/missions', { replace: true }]]);
    withClient.controller.setRoute('/settings/general');
    expect(formatRoute(withClient.controller.snapshot().destination)).toBe('/missions');
    expect(withClient.routes).toHaveLength(2);

    const picker = controllerWith({ client: null, route: '/settings/tools' });
    expect(formatRoute(picker.controller.snapshot().destination)).toBe('/projects');
    expect(picker.routes).toEqual([['/projects', { replace: true }]]);
  });
});
