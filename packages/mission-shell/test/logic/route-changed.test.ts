// US4 / FR-009: every `routeChanged` call carries `{ replace }`, with the value of spec US4 scenario 1 for its call site.
// A fake ShellHost records `(route, change)`; each row of the table is one case, so flipping any call site's `replace`
// (including `navigate` re-selecting the current destination) fails this file (quickstart step 3, SC-002).
import { describe, expect, expectTypeOf, it, vi } from 'vitest';
import { createFixtureClient } from '../../src/client/fixture';
import { createShellController, type ShellController } from '../../src/controller/shell-controller';
import type { ShellHost } from '../../src/core/host';
import type { ShellMode } from '../../src/core/routes';
import { M } from '../support/expected-recording';
import { createFakeScheduler, flushMicrotasks, type FakeScheduler } from '../support/fake-scheduler';

type Recorded = readonly [route: string, change: unknown];

interface Rig {
  fake: FakeScheduler;
  controller: ShellController;
  client: ReturnType<typeof createFixtureClient>;
  calls: Recorded[];
}

function rig(route: string, mode: ShellMode = 'desktop'): Rig {
  const fake = createFakeScheduler();
  const client = createFixtureClient({ scheduler: fake });
  const calls: Recorded[] = [];
  const host: ShellHost = { routeChanged: (r, change) => void calls.push([r, change]) };
  const controller = createShellController({ client, mode, route, scheduler: fake, host });
  return { fake, controller, client, calls };
}

const settle = async (fake: FakeScheduler): Promise<void> => {
  await fake.advance(2000);
  await flushMicrotasks();
};

const PUSH = { replace: false } as const;
const REPLACE = { replace: true } as const;

describe('routeChanged replace (US4 scenario 1)', () => {
  it('navigate to another destination is a push: { replace: false }', async () => {
    const { controller, fake, calls } = rig('/missions');
    await settle(fake);
    controller.navigate({ screen: 'ops' });
    expect(calls).toEqual([['/ops', PUSH]]);
    controller.destroy();
  });

  it('a navigation intent to another destination is a push: { replace: false }', async () => {
    const { controller, fake, calls } = rig('/missions');
    await settle(fake);
    await controller.intent('sk-mission-shell', 'sk-navigate', { href: '#/ops' });
    expect(calls).toEqual([['/ops', PUSH]]);
    controller.destroy();
  });

  it('navigate re-selecting the current destination is a replace with the same route: { replace: true }', async () => {
    const { controller, fake, calls } = rig('/ops');
    await settle(fake);
    controller.navigate({ screen: 'ops' });
    expect(calls).toEqual([['/ops', REPLACE]]);
    controller.destroy();
  });

  it('setRoute with a non-canonical route announces the canonical form as a replace', async () => {
    const { controller, fake, calls } = rig('/missions');
    await settle(fake);
    controller.setRoute('/nonsense');
    controller.setRoute(`/missions/${M}/artifacts/docs%2fa.md`);
    expect(calls).toEqual([
      ['/missions', REPLACE],
      [`/missions/${M}/artifacts/docs%2Fa.md`, REPLACE],
    ]);
    controller.destroy();
  });

  it('setRoute coerced by the dashboard (/projects) is a replace', async () => {
    const { controller, fake, calls } = rig('/ops', 'dashboard');
    await settle(fake);
    controller.setRoute('/projects');
    expect(calls).toEqual([['/missions', REPLACE]]);
    controller.destroy();
  });

  it('setClient with a non-canonical route is a replace', async () => {
    const { controller, fake, client, calls } = rig('/missions');
    await settle(fake);
    controller.setClient(client, '/also-nonsense');
    expect(calls).toEqual([['/missions', REPLACE]]);
    controller.destroy();
  });

  it('setClient without a route, moving the host screen to the default, is a replace', async () => {
    const { controller, fake, client, calls } = rig('/ops');
    await settle(fake);
    controller.setClient(client);
    expect(calls).toEqual([['/missions', REPLACE]]);
    controller.destroy();
  });

  it.each([
    ['artifacts', `/missions/${M}/artifacts`],
    ['ops', '/ops'],
  ])('Refresh on %s is a replace (US4 scenario 2: never anything but true)', async (_screen, route) => {
    const { controller, fake, calls } = rig(route);
    await settle(fake);
    controller.refresh();
    await settle(fake);
    controller.refresh();
    expect(calls).toEqual([
      [route, REPLACE],
      [route, REPLACE],
    ]);
    controller.destroy();
  });

  it('initial mount with a non-canonical route option is a replace', () => {
    const { controller, calls } = rig('/nonsense');
    expect(calls).toEqual([['/missions', REPLACE]]);
    controller.destroy();
  });
});

describe('a host that ignores the second argument stays correct (US4 scenario 1, research R9)', () => {
  it('a one-parameter routeChanged is a valid ShellHost member and still receives the canonical route', async () => {
    const seen: string[] = [];
    const routeChanged = vi.fn((route: string): void => void seen.push(route));
    const host: ShellHost = { routeChanged };
    const fake = createFakeScheduler();
    const controller = createShellController({ client: createFixtureClient({ scheduler: fake }), mode: 'desktop', route: '/missions', scheduler: fake, host });
    await settle(fake);
    controller.navigate({ screen: 'ops' });
    expect(seen).toEqual(['/ops']);
    // The shell passes the change all the same; a host may ignore it.
    expect(routeChanged.mock.calls).toEqual([['/ops', PUSH]]);
    controller.destroy();
  });

  it('types: routeChanged takes an optional readonly { replace } second argument; one parameter still fits', () => {
    // Checked by `typecheck` (it covers test/**); at run time the matchers are inert.
    expectTypeOf<{ routeChanged(route: string): void }>().toExtend<ShellHost>();
    expectTypeOf<{ routeChanged(route: string, change?: { readonly replace: boolean }): void }>().toExtend<ShellHost>();
    expectTypeOf<NonNullable<ShellHost['routeChanged']>>().parameter(1).toEqualTypeOf<{ readonly replace: boolean } | undefined>();
  });
});
