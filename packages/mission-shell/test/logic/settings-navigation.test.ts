// Settings navigation in the controller (029 T003; data-model "Controller settings state" and "Transitions",
// contracts/settings-routes.md "Resolution order"; US1 AS1 to AS4, AS6, AS7; US2 AS2 to AS4, AS7; FR-002, FR-003,
// FR-005 to FR-007, FR-031, FR-032, FR-033). A fake SettingsPort stands in for the session: enter from every
// destination, close to the return destination, Back and Forward as host routes, the return point and its token, the
// close target and label, one routeChanged per change, the synchronous callback order, the null-client exemption,
// project sections without a project, and the pending route while the offer is unresolved.
import { TOOL_IDS } from '@moes-media/mission-ui/src/contract/settings/index';
import { describe, expect, it } from 'vitest';
import { createFixtureClient } from '../../src/client/fixture';
import { createShellController, type ShellController } from '../../src/controller/shell-controller';
import type { OfferState, SectionOffer, SettingsPort } from '../../src/controller/settings-port';
import type { ShellHost } from '../../src/core/host';
import { formatRoute, type Destination, type SettingsSection, type ShellMode } from '../../src/core/routes';
import { M } from '../support/expected-recording';
import { createFakeScheduler, flushMicrotasks } from '../support/fake-scheduler';

type Recorded = readonly [route: string, change: unknown];
const PUSH = { replace: false } as const;
const REPLACE = { replace: true } as const;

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

const settings = (section: SettingsSection, tool?: string): Destination =>
  (tool === undefined ? { screen: 'settings', section } : { screen: 'settings', section, tool }) as Destination;

interface RigOptions {
  readonly route?: string;
  readonly client?: 'fixture' | null;
  readonly mode?: ShellMode;
  readonly offer?: SectionOffer | null;
  /** Runs inside the host's routeChanged, after the call is recorded. */
  readonly onRoute?: (route: string, controller: ShellController) => void;
}

interface Rig {
  readonly controller: ShellController;
  readonly calls: Recorded[];
  readonly port: FakeSettingsPort;
  /** The destination shown when each routeChanged call arrived. */
  readonly shownAtCall: string[];
}

function rig(options: RigOptions = {}): Rig {
  const fake = createFakeScheduler();
  const client = options.client === null ? null : createFixtureClient({ scheduler: fake });
  const port = fakeSettingsPort(options.offer === undefined ? ALL_SECTIONS : options.offer);
  const calls: Recorded[] = [];
  const shownAtCall: string[] = [];
  const created: { controller?: ShellController } = {};
  const host: ShellHost = {
    routeChanged: (route, change) => {
      calls.push([route, change]);
      const current = created.controller;
      if (current !== undefined) {
        shownAtCall.push(formatRoute(current.snapshot().destination));
        options.onRoute?.(route, current);
      }
    },
  };
  const controller = createShellController({
    client,
    mode: options.mode ?? 'desktop',
    ...(options.route === undefined ? {} : { route: options.route }),
    scheduler: fake,
    host,
    settings: { inDevelopment: true },
    settingsPort: port.port,
  });
  created.controller = controller;
  settingsOf(controller);
  return { controller, calls, port, shownAtCall };
}

/** The settings part of the snapshot; its absence is a failed assertion, not a crash. */
function settingsOf(controller: ShellController) {
  const state = controller.snapshot().settings;
  expect(state, 'the snapshot carries the settings state').toBeDefined();
  return state;
}

function closeSettings(controller: ShellController): void {
  expect(controller.closeSettings, 'the controller has closeSettings').toBeTypeOf('function');
  controller.closeSettings();
}

function toggleSettings(controller: ShellController): void {
  expect(controller.toggleSettings, 'the controller has toggleSettings').toBeTypeOf('function');
  controller.toggleSettings();
}

const shown = (controller: ShellController): string => formatRoute(controller.snapshot().destination);

const MISSION: Destination = { screen: 'pipeline', missionId: M };
const OUTSIDE: readonly Destination[] = [
  { screen: 'missions' },
  { screen: 'drift' },
  { screen: 'drift', missionId: M },
  { screen: 'ops' },
  MISSION,
  { screen: 'work-packages', missionId: M, wpId: 'WP02' },
  { screen: 'artifacts', missionId: M, path: 'spec.md' },
];

describe('entering Settings (US1, FR-005, FR-032)', () => {
  it('from every destination: settings layout, a push, and the previous destination as the return point', () => {
    let token = 0;
    for (const from of OUTSIDE) {
      const { controller, calls } = rig({ route: formatRoute(from) });
      controller.navigate(settings('tools'));
      const snapshot = controller.snapshot();
      expect(snapshot.destination, formatRoute(from)).toEqual(settings('tools'));
      expect(snapshot.layout, formatRoute(from)).toBe('settings');
      expect(calls, formatRoute(from)).toEqual([['/settings/tools', PUSH]]);
      const state = settingsOf(controller);
      expect(state?.returnPoint?.destination, formatRoute(from)).toEqual(from);
      expect(state?.returnPoint?.token, formatRoute(from)).toBeTypeOf('number');
      expect(state?.actionPressed).toBe(true);
      expect(state?.closeRoute).toBe(formatRoute(from));
      expect(state?.closeLabel).toBe('missions');
      token = state?.returnPoint?.token ?? token;
      controller.destroy();
    }
    expect(token).toBeGreaterThan(0);
  });

  it('from the project picker (no project): close goes back to the picker, labelled projects (FR-031b)', () => {
    const { controller, calls } = rig({ route: '/projects', client: null });
    controller.navigate(settings('general'));
    expect(shown(controller)).toBe('/settings/general');
    expect(settingsOf(controller)?.returnPoint?.destination).toEqual({ screen: 'projects' });
    expect(settingsOf(controller)?.closeLabel).toBe('projects');
    expect(settingsOf(controller)?.closeRoute).toBe('/projects');
    closeSettings(controller);
    expect(shown(controller)).toBe('/projects');
    expect(calls).toEqual([
      ['/settings/general', PUSH],
      ['/projects', PUSH],
    ]);
  });

  it('the Settings action enters at the landing section, and is pressed only in Settings (FR-031a)', () => {
    const { controller, calls } = rig({ route: '/ops', offer: ['appearance', 'tools'] });
    expect(settingsOf(controller)?.actionPressed).toBe(false);
    toggleSettings(controller);
    expect(controller.snapshot().destination).toEqual(settings('appearance'));
    expect(settingsOf(controller)?.actionPressed).toBe(true);
    expect(calls).toEqual([['/settings/appearance', PUSH]]);
  });

  it('section moves inside Settings keep the return point and its token', () => {
    const { controller, calls } = rig({ route: formatRoute(MISSION) });
    controller.navigate(settings('tools'));
    const first = settingsOf(controller)?.returnPoint;
    controller.navigate(settings('appearance'));
    controller.navigate(settings('tools', 'git'));
    expect(settingsOf(controller)?.returnPoint).toEqual(first);
    expect(first?.destination).toEqual(MISSION);
    expect(calls).toEqual([
      ['/settings/tools', PUSH],
      ['/settings/appearance', PUSH],
      ['/settings/tools/git', PUSH],
    ]);
  });
});

describe('closing Settings (US1 AS1, AS4, AS6; FR-005, FR-031)', () => {
  it('close returns to the return destination with a push and clears the return point', () => {
    const { controller, calls } = rig({ route: formatRoute(MISSION) });
    controller.navigate(settings('tools'));
    controller.navigate(settings('appearance'));
    closeSettings(controller);
    expect(controller.snapshot().destination).toEqual(MISSION);
    expect(settingsOf(controller)?.returnPoint).toBeNull();
    expect(settingsOf(controller)?.actionPressed).toBe(false);
    expect(calls.at(-1)).toEqual([formatRoute(MISSION), PUSH]);
    expect(calls).toHaveLength(3);
  });

  it('the Settings action while pressed closes like the back item', () => {
    const { controller, calls } = rig({ route: '/ops' });
    controller.navigate(settings('general'));
    toggleSettings(controller);
    expect(shown(controller)).toBe('/ops');
    expect(settingsOf(controller)?.returnPoint).toBeNull();
    expect(calls).toEqual([
      ['/settings/general', PUSH],
      ['/ops', PUSH],
    ]);
  });

  it('a deep link with no earlier destination closes to the default destination (US1 AS4)', () => {
    const withClient = rig({ route: '/settings/tools' });
    expect(settingsOf(withClient.controller)?.returnPoint).toBeNull();
    expect(settingsOf(withClient.controller)?.closeRoute).toBe('/missions');
    expect(settingsOf(withClient.controller)?.closeLabel).toBe('missions');
    closeSettings(withClient.controller);
    expect(shown(withClient.controller)).toBe('/missions');
    expect(withClient.calls).toEqual([['/missions', PUSH]]);

    const picker = rig({ route: '/settings/tools', client: null });
    expect(settingsOf(picker.controller)?.closeRoute).toBe('/projects');
    expect(settingsOf(picker.controller)?.closeLabel).toBe('projects');
    closeSettings(picker.controller);
    expect(shown(picker.controller)).toBe('/projects');
    expect(picker.calls).toEqual([['/projects', PUSH]]);
  });

  it('close outside Settings does nothing', () => {
    const { controller, calls } = rig({ route: '/ops' });
    closeSettings(controller);
    expect(shown(controller)).toBe('/ops');
    expect(calls).toEqual([]);
  });
});

describe('Back and Forward (US1 AS2, AS7; FR-032)', () => {
  it('host routes step through the same places with no notification; Back clears, Forward sets a new return point', () => {
    const { controller, calls } = rig({ route: formatRoute(MISSION) });
    controller.navigate(settings('tools'));
    controller.navigate(settings('appearance'));
    const entered = settingsOf(controller)?.returnPoint;
    expect(calls).toHaveLength(2);

    controller.setRoute('/settings/tools');
    expect(controller.snapshot().destination).toEqual(settings('tools'));
    expect(settingsOf(controller)?.returnPoint).toEqual(entered);

    controller.setRoute(formatRoute(MISSION));
    expect(controller.snapshot().destination).toEqual(MISSION);
    expect(settingsOf(controller)?.returnPoint).toBeNull();

    controller.setRoute('/settings/tools');
    const again = settingsOf(controller)?.returnPoint;
    expect(again?.destination).toEqual(MISSION);
    expect(again?.token).toBeGreaterThan(entered?.token ?? Number.POSITIVE_INFINITY);
    expect(calls).toHaveLength(2);
  });

  it('an intent arriving outside Settings clears the return point', async () => {
    const { controller, calls } = rig({ route: '/missions' });
    controller.setRoute('/settings/general');
    expect(settingsOf(controller)?.returnPoint?.destination).toEqual({ screen: 'missions' });
    await controller.intent('sk-mission-shell', 'sk-navigate', { href: '#/ops' });
    expect(shown(controller)).toBe('/ops');
    expect(settingsOf(controller)?.returnPoint).toBeNull();
    expect(calls).toEqual([['/ops', PUSH]]);
  });

  it('a navigation intent with a settings href enters Settings', async () => {
    const { controller, calls } = rig({ route: '/ops' });
    await controller.intent('sk-mission-shell', 'sk-navigate', { href: '#/settings/tools/git' });
    expect(controller.snapshot().destination).toEqual(settings('tools', 'git'));
    expect(settingsOf(controller)?.returnPoint?.destination).toEqual({ screen: 'ops' });
    expect(calls).toEqual([['/settings/tools/git', PUSH]]);
  });
});

describe('route notifications (FR-002, FR-003, FR-006)', () => {
  it('a canonical host route is not announced; each coercion is one replace', () => {
    const { controller, calls } = rig({ route: '/missions', offer: ['appearance', 'tools'] });
    controller.setRoute('/settings/tools');
    expect(calls).toEqual([]);
    controller.setRoute('/settings');
    expect(shown(controller)).toBe('/settings/appearance');
    controller.setRoute('/settings/tools/Git');
    expect(shown(controller)).toBe('/settings/tools');
    controller.setRoute('/settings/tools/not-a-tool');
    expect(controller.snapshot().destination).toEqual(settings('tools'));
    controller.setRoute('/settings/general');
    expect(shown(controller)).toBe('/settings/appearance');
    controller.setRoute('/settings/tools/git');
    expect(controller.snapshot().destination).toEqual(settings('tools', 'git'));
    expect(calls).toEqual([
      ['/settings/appearance', REPLACE],
      ['/settings/tools', REPLACE],
      ['/settings/tools', REPLACE],
      ['/settings/appearance', REPLACE],
    ]);
  });

  it('navigate to a section that is not offered lands on the landing section with one push', () => {
    const { controller, calls } = rig({ route: '/ops', offer: ['tools'] });
    controller.navigate(settings('appearance'));
    expect(shown(controller)).toBe('/settings/tools');
    expect(calls).toEqual([['/settings/tools', PUSH]]);
  });

  it('a host callback that sets the route it was told causes no second notification and no loop (US1 AS3)', () => {
    const { controller, calls, shownAtCall } = rig({
      route: formatRoute(MISSION),
      onRoute: (route, c) => c.setRoute(route),
    });
    controller.navigate(settings('tools'));
    controller.setRoute('/settings');
    controller.navigate(settings('appearance'));
    closeSettings(controller);
    expect(calls).toEqual([
      ['/settings/tools', PUSH],
      ['/settings/general', REPLACE],
      ['/settings/appearance', PUSH],
      [formatRoute(MISSION), PUSH],
    ]);
    // Synchronous order: the state is already the new destination when the host hears about it.
    expect(shownAtCall).toEqual(calls.map(([route]) => route));
    expect(controller.snapshot().destination).toEqual(MISSION);
  });
});

describe('null client and project state (FR-007, research R4)', () => {
  it('a settings destination is exempt from the desktop null-client coercion; other routes are not', () => {
    const { controller, calls } = rig({ route: '/projects', client: null });
    controller.setRoute('/settings/tools');
    expect(controller.snapshot().destination).toEqual(settings('tools'));
    expect(controller.snapshot().layout).toBe('settings');
    controller.setRoute('/ops');
    expect(shown(controller)).toBe('/projects');
    expect(calls).toEqual([['/projects', REPLACE]]);
  });

  it('a project section without a project falls back to the landing section with one replace', () => {
    for (const mode of ['desktop', 'dashboard'] as const) {
      const { controller, calls, port } = rig({ route: mode === 'desktop' ? '/projects' : '/missions', client: null, mode });
      controller.setRoute('/settings/project');
      expect(shown(controller), mode).toBe('/settings/general');
      controller.setRoute('/settings/dashboard-layout');
      expect(shown(controller), mode).toBe('/settings/general');
      expect(calls, mode).toEqual([
        ['/settings/general', REPLACE],
        ['/settings/general', REPLACE],
      ]);
      expect(port.states.at(-1), mode).toEqual({ projectOpen: false, inDevelopment: true });
    }
  });

  it('with a project open, the project sections are kept', () => {
    const { controller, calls, port } = rig({ route: '/missions' });
    controller.setRoute('/settings/project');
    expect(shown(controller)).toBe('/settings/project');
    expect(calls).toEqual([]);
    expect(port.states.at(-1)).toEqual({ projectOpen: true, inDevelopment: true });
  });
});

describe('the capability wait (FR-033, US2 AS7)', () => {
  it('a settings route waits: settings layout, loading, no action, no notification', () => {
    const { controller, calls } = rig({ route: '/settings/tools/git', offer: null });
    const snapshot = controller.snapshot();
    expect(snapshot.layout).toBe('settings');
    expect(snapshot.destination.screen).toBe('settings');
    expect(settingsOf(controller)?.pendingRoute).toBe('/settings/tools/git');
    expect(settingsOf(controller)?.offer).toBeNull();
    expect(settingsOf(controller)?.actionMounted).toBe(false);
    expect((snapshot.screen as { status?: string }).status).toBe('loading');
    expect(calls).toEqual([]);
  });

  it('once resolved with the section offered, the route is shown with no notification, resolved once', async () => {
    const { controller, calls, port } = rig({ route: '/settings/tools/git', offer: null });
    expect(port.offerListeners()).toBe(1);
    port.resolve(ALL_SECTIONS);
    await flushMicrotasks();
    expect(controller.snapshot().destination).toEqual(settings('tools', 'git'));
    expect(settingsOf(controller)?.pendingRoute).toBeNull();
    expect(settingsOf(controller)?.actionMounted).toBe(true);
    expect((controller.snapshot().screen as { status?: string }).status).toBe('ready');
    port.resolve(ALL_SECTIONS);
    await flushMicrotasks();
    expect(calls).toEqual([]);
  });

  it('once resolved to an empty offer, the default destination is shown with one replace', async () => {
    const { controller, calls, port } = rig({ route: '/settings/tools', offer: null });
    port.resolve([]);
    await flushMicrotasks();
    expect(shown(controller)).toBe('/missions');
    expect(settingsOf(controller)?.pendingRoute).toBeNull();
    expect(calls).toEqual([['/missions', REPLACE]]);
  });

  it('once resolved without the section, the landing section is shown with one replace', async () => {
    const { controller, calls, port } = rig({ route: '/settings/tools', offer: null });
    controller.setRoute('/settings/diagnostics');
    expect(settingsOf(controller)?.pendingRoute).toBe('/settings/diagnostics');
    port.resolve(['appearance', 'tools']);
    await flushMicrotasks();
    expect(shown(controller)).toBe('/settings/appearance');
    expect(calls).toEqual([['/settings/appearance', REPLACE]]);
  });

  it('routes outside Settings never wait, and leaving drops the pending route', async () => {
    const { controller, calls, port } = rig({ route: '/ops', offer: null });
    expect(shown(controller)).toBe('/ops');
    expect(settingsOf(controller)?.pendingRoute).toBeNull();
    controller.setRoute('/settings/tools');
    expect(settingsOf(controller)?.pendingRoute).toBe('/settings/tools');
    controller.setRoute('/missions');
    expect(settingsOf(controller)?.pendingRoute).toBeNull();
    port.resolve(ALL_SECTIONS);
    await flushMicrotasks();
    expect(shown(controller)).toBe('/missions');
    expect(calls).toEqual([]);
  });
});
