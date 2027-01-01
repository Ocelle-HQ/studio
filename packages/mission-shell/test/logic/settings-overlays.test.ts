// Settings navigation closes the drawer and the flyout (029 T018; research R5 "Settings navigation closes the overlay",
// data-model "Transitions"; US1 AS5, US6; FR-031). The frame closes its overlays only on `sk-navigate`, which the
// settings sidebar never emits, so the controller closes them on every settings navigation: entering Settings, a
// section change, closing it (the Settings action, the back item) and Back out of it. Escape keeps the existing
// overlay behaviour: it closes only the drawer or flyout, and Settings stays open. Closing goes to the close target.
import { TOOL_IDS } from '@moes-media/mission-ui/src/contract/settings/index';
import { describe, expect, it } from 'vitest';
import { createFixtureClient } from '../../src/client/fixture';
import { createShellController, type ShellController } from '../../src/controller/shell-controller';
import type { SectionOffer, SettingsPort } from '../../src/controller/settings-port';
import type { ShellHost } from '../../src/core/host';
import { formatRoute, type Destination, type SettingsSection, type ShellMode } from '../../src/core/routes';
import { M } from '../support/expected-recording';
import { createFakeScheduler } from '../support/fake-scheduler';

const ALL: SectionOffer = ['general', 'appearance', 'tools', 'diagnostics', 'project', 'dashboard-layout'];
const PROJECT: readonly SettingsSection[] = ['project', 'dashboard-layout'];
const settings = (section: SettingsSection): Destination => ({ screen: 'settings', section }) as Destination;

// A SettingsPort stand-in (research R2), local to this file: the offer is set by the test (`null` while pending) and
// project sections drop out while no project is open.
function fakePort(initial: SectionOffer | null): { port: SettingsPort; resolve(offer: SectionOffer): void } {
  let offer = initial;
  const listeners = new Set<() => void>();
  return {
    port: {
      isKnownTool: (id) => (TOOL_IDS as readonly string[]).includes(id),
      offer: (state) => (offer === null ? null : offer.filter((section) => state.projectOpen || !PROJECT.includes(section))),
      onOfferChange(listener) {
        listeners.add(listener);
        return () => void listeners.delete(listener);
      },
      subscribe: () => () => undefined,
      destroy: () => undefined,
    },
    resolve(next) {
      offer = next;
      for (const listener of [...listeners]) listener();
    },
  };
}

interface Rig {
  readonly controller: ShellController;
  readonly routes: string[];
  resolve(offer: SectionOffer): void;
}

function rig(options: { route?: string; client?: null; mode?: ShellMode; offer?: SectionOffer | null } = {}): Rig {
  const scheduler = createFakeScheduler();
  const fake = fakePort(options.offer === undefined ? ALL : options.offer);
  const routes: string[] = [];
  const host: ShellHost = { routeChanged: (route) => void routes.push(route) };
  const controller = createShellController({
    client: options.client === null ? null : createFixtureClient({ scheduler }),
    mode: options.mode ?? 'desktop',
    route: options.route ?? '/missions',
    scheduler,
    host,
    settings: { inDevelopment: true },
    settingsPort: fake.port,
  });
  return { controller, routes, resolve: fake.resolve };
}

/** Opens both overlays the way the frame asks for them: its toggle events, through the intent table. */
async function openOverlays(controller: ShellController): Promise<void> {
  await controller.intent('sk-mission-shell', 'sk-toggle-drawer', { open: true, reason: 'hamburger' });
  await controller.intent('sk-mission-shell', 'sk-toggle-flyout', { open: true, reason: 'activate' });
  expect(overlays(controller), 'both overlays are open before the step').toEqual({ drawerOpen: true, flyoutOpen: true });
}

const overlays = (controller: ShellController): { drawerOpen: boolean; flyoutOpen: boolean } => {
  const { drawerOpen, flyoutOpen } = controller.snapshot().session;
  return { drawerOpen, flyoutOpen };
};

const shown = (controller: ShellController): string => formatRoute(controller.snapshot().destination);

const CLOSED = { drawerOpen: false, flyoutOpen: false };

describe('entering Settings closes the drawer and the flyout', () => {
  it('by the Settings action', async () => {
    const { controller } = rig();
    await openOverlays(controller);
    controller.toggleSettings();
    expect(shown(controller)).toBe('/settings/general');
    expect(overlays(controller)).toEqual(CLOSED);
  });

  it('by a navigation of the shell', async () => {
    const { controller } = rig();
    await openOverlays(controller);
    controller.navigate(settings('tools'));
    expect(shown(controller)).toBe('/settings/tools');
    expect(overlays(controller)).toEqual(CLOSED);
  });

  it('by a host route (Forward into Settings)', async () => {
    const { controller } = rig();
    await openOverlays(controller);
    controller.setRoute('/settings/appearance');
    expect(shown(controller)).toBe('/settings/appearance');
    expect(overlays(controller)).toEqual(CLOSED);
  });

  it('while the offer is still pending (FR-033)', async () => {
    const { controller, resolve } = rig({ offer: null });
    await openOverlays(controller);
    controller.navigate(settings('tools'));
    expect(overlays(controller)).toEqual(CLOSED);
    resolve(ALL);
    expect(shown(controller)).toBe('/settings/tools');
    expect(overlays(controller)).toEqual(CLOSED);
  });
});

describe('a section change closes the drawer and the flyout', () => {
  it('to another section', async () => {
    const { controller } = rig({ route: '/settings/tools' });
    await openOverlays(controller);
    controller.navigate(settings('appearance'));
    expect(shown(controller)).toBe('/settings/appearance');
    expect(overlays(controller)).toEqual(CLOSED);
  });

  it('to the section already shown (an item chosen in the flyout)', async () => {
    const { controller } = rig({ route: '/settings/tools' });
    await openOverlays(controller);
    controller.navigate(settings('tools'));
    expect(shown(controller)).toBe('/settings/tools');
    expect(overlays(controller)).toEqual(CLOSED);
  });
});

describe('closing Settings closes the drawer and the flyout and goes to the close target', () => {
  it('the back item: to the return destination, the route the snapshot named', async () => {
    const mission = formatRoute({ screen: 'pipeline', missionId: M });
    const { controller, routes } = rig({ route: mission });
    controller.toggleSettings();
    await openOverlays(controller);
    const target = controller.snapshot().settings.closeRoute;
    expect(target).toBe(mission);
    controller.closeSettings();
    expect(shown(controller)).toBe(target);
    expect(routes.at(-1)).toBe(target);
    expect(overlays(controller)).toEqual(CLOSED);
  });

  it('the Settings action while pressed', async () => {
    const { controller } = rig({ route: '/drift' });
    controller.toggleSettings();
    await openOverlays(controller);
    controller.toggleSettings();
    expect(shown(controller)).toBe('/drift');
    expect(overlays(controller)).toEqual(CLOSED);
  });

  it('entered from the picker on the desktop: back to /projects', async () => {
    const { controller } = rig({ route: '/projects', client: null });
    controller.toggleSettings();
    await openOverlays(controller);
    expect(controller.snapshot().settings.closeRoute).toBe('/projects');
    controller.closeSettings();
    expect(shown(controller)).toBe('/projects');
    expect(overlays(controller)).toEqual(CLOSED);
  });

  it('entered by a deep link: to the default destination', async () => {
    const { controller } = rig({ route: '/settings/appearance' });
    await openOverlays(controller);
    expect(controller.snapshot().settings.closeRoute).toBe('/missions');
    controller.closeSettings();
    expect(shown(controller)).toBe('/missions');
    expect(overlays(controller)).toEqual(CLOSED);
  });
});

describe('Back out of Settings closes the drawer and the flyout', () => {
  it('a host route outside Settings (browser or host Back)', async () => {
    const { controller } = rig({ route: '/ops' });
    controller.toggleSettings();
    await openOverlays(controller);
    controller.setRoute('/ops');
    expect(shown(controller)).toBe('/ops');
    expect(controller.snapshot().settings.returnPoint).toBeNull();
    expect(overlays(controller)).toEqual(CLOSED);
  });
});

describe('Escape keeps the existing overlay behaviour (US1 AS5, FR-031)', () => {
  it('closes only the drawer: Settings stays open, no route is announced, the return point stays', async () => {
    const { controller, routes } = rig({ route: '/drift' });
    await openOverlays(controller);
    controller.toggleSettings();
    expect(overlays(controller)).toEqual(CLOSED);
    await controller.intent('sk-mission-shell', 'sk-toggle-drawer', { open: true, reason: 'hamburger' });
    const before = { routes: routes.length, returnPoint: controller.snapshot().settings.returnPoint };
    await controller.intent('sk-mission-shell', 'sk-toggle-drawer', { open: false, reason: 'escape' });
    expect(overlays(controller).drawerOpen).toBe(false);
    expect(shown(controller)).toBe('/settings/general');
    expect(routes).toHaveLength(before.routes);
    expect(controller.snapshot().settings.returnPoint).toEqual(before.returnPoint);
  });

  it('closes only the flyout: Settings stays open, no route is announced', async () => {
    const { controller, routes } = rig({ route: '/drift' });
    await openOverlays(controller);
    controller.toggleSettings();
    expect(overlays(controller)).toEqual(CLOSED);
    await controller.intent('sk-mission-shell', 'sk-toggle-flyout', { open: true, reason: 'activate' });
    const count = routes.length;
    await controller.intent('sk-mission-shell', 'sk-toggle-flyout', { open: false, reason: 'escape' });
    expect(overlays(controller).flyoutOpen).toBe(false);
    expect(shown(controller)).toBe('/settings/general');
    expect(routes).toHaveLength(count);
  });
});

describe('only settings navigation closes the overlays in the controller', () => {
  it('a navigation between two other destinations leaves them to the frame; the next settings entry closes them', async () => {
    const { controller } = rig({ route: '/missions' });
    await openOverlays(controller);
    controller.navigate({ screen: 'drift' });
    expect(overlays(controller), 'the frame closes its overlays on sk-navigate, not the controller').toEqual({ drawerOpen: true, flyoutOpen: true });
    controller.navigate(settings('tools'));
    expect(overlays(controller)).toEqual(CLOSED);
  });

  it('a client swap in Settings is no settings navigation (the overlays are shell-wide); the next section change closes them', async () => {
    const scheduler = createFakeScheduler();
    const { controller } = rig({ route: '/settings/tools' });
    await openOverlays(controller);
    controller.setClient(createFixtureClient({ scheduler }));
    expect(shown(controller)).toBe('/settings/tools');
    expect(overlays(controller)).toEqual({ drawerOpen: true, flyoutOpen: true });
    controller.navigate(settings('general'));
    expect(overlays(controller)).toEqual(CLOSED);
  });
});
