// The degraded banner latch (spec US2 scenarios 3 and 4, FR-006, research R5): the with-data or without-data body is
// chosen when the degraded episode starts and kept for the episode. Each case compares the whole
// `snapshot().connection.copy` (title and body). Every case runs with the snapshot read unsubscribed and again with a
// subscriber attached, so a latch that changed state in the snapshot builder would depend on call order and fail.
import { describe, expect, it } from 'vitest';
import { createShellController, type ShellController, type ShellControllerOptions } from '../../src/controller/shell-controller';
import { SHELL_COPY, type BannerText } from '../../src/core/connection';
import { formatRoute } from '../../src/core/routes';
import { createDeferredClient, type DeferredClient } from '../support/deferred-client';
import { M } from '../support/expected-recording';
import { createFakeScheduler, flushMicrotasks } from '../support/fake-scheduler';
import { ok } from '../support/results';

const PIPELINE = formatRoute({ screen: 'pipeline', missionId: M });

const WITH_DATA = SHELL_COPY.banners;
const WITHOUT_DATA = SHELL_COPY.degradedWithoutData;

type Mode = 'unsubscribed' | 'subscribed';

interface Rig {
  deferred: DeferredClient;
  controller: ShellController;
  /** The copy of `controller.snapshot()` and the copy last delivered to the subscriber (the snapshot's again when unsubscribed). */
  copies(): [BannerText | null, BannerText | null | undefined];
}

function rig(mode: Mode, route: string, extra: Partial<ShellControllerOptions> = {}): Rig {
  const fake = createFakeScheduler();
  const deferred = createDeferredClient('connected');
  const controller = createShellController({ client: deferred, mode: 'desktop', route, scheduler: fake, ...extra });
  let delivered: BannerText | null | undefined;
  if (mode === 'subscribed') controller.subscribe((snapshot) => (delivered = snapshot.connection.copy));
  return {
    deferred,
    controller,
    copies() {
      const read = controller.snapshot().connection.copy;
      return [read, mode === 'subscribed' ? delivered : read];
    },
  };
}

/** Both reads of the copy equal `expected`. */
function expectCopy(copies: Rig['copies'], expected: BannerText | null): void {
  expect(copies()).toEqual([expected, expected]);
}

/** Navigates to /missions and loads its project, so the destination shows data. */
async function loadMissions(deferred: DeferredClient, controller: ShellController): Promise<void> {
  controller.navigate({ screen: 'missions' });
  deferred.resolveNext('getProject', ok('getProject', { name: 'p' }));
  await flushMicrotasks();
}

describe.each<Mode>(['unsubscribed', 'subscribed'])('the degraded banner body is latched per episode (%s)', (mode) => {
  it('degraded with nothing loaded, then navigation to a destination with data: the copy is unchanged', async () => {
    const { deferred, controller, copies } = rig(mode, PIPELINE);
    deferred.setState('degraded: service-missing');
    expectCopy(copies, WITHOUT_DATA['service-missing']);
    await loadMissions(deferred, controller);
    expect(controller.snapshot().chrome.project?.name).toBe('p'); // the destination does show data
    expectCopy(copies, WITHOUT_DATA['service-missing']);
    controller.navigate({ screen: 'pipeline', missionId: M });
    expectCopy(copies, WITHOUT_DATA['service-missing']);
  });

  it('recovery ends the episode: degraded again with data shows the loaded variant (US2 scenario 4)', async () => {
    const { deferred, controller, copies } = rig(mode, PIPELINE);
    deferred.setState('degraded: service-missing');
    expectCopy(copies, WITHOUT_DATA['service-missing']);
    deferred.setState('connected');
    expectCopy(copies, null);
    await loadMissions(deferred, controller);
    deferred.setState('degraded: service-missing');
    expectCopy(copies, WITH_DATA['service-missing']);
  });

  it('a switch between the two degraded conditions keeps the without-data choice, even after data was loaded', async () => {
    const { deferred, controller, copies } = rig(mode, PIPELINE);
    deferred.setState('degraded: service-missing');
    expectCopy(copies, WITHOUT_DATA['service-missing']);
    await loadMissions(deferred, controller);
    deferred.setState('degraded: contract-mismatch');
    expectCopy(copies, WITHOUT_DATA['contract-mismatch']);
    deferred.setState('degraded: service-missing');
    expectCopy(copies, WITHOUT_DATA['service-missing']);
  });

  it('setClient ends the episode: client A degraded with data, client B degraded with nothing loaded, the without-data variant', async () => {
    const { deferred, controller, copies } = rig(mode, '/missions');
    deferred.resolveNext('getProject', ok('getProject', { name: 'a' }));
    await flushMicrotasks();
    deferred.setState('degraded: service-missing');
    expectCopy(copies, WITH_DATA['service-missing']);
    const b = createDeferredClient('degraded: service-missing');
    controller.setClient(b);
    expectCopy(copies, WITHOUT_DATA['service-missing']);
  });

  it('a host override is shown as given, before and after data loads in the episode', async () => {
    const override = { serviceMissing: { title: 'T', body: 'B' }, contractMismatch: { title: 'T2', body: 'B2' } };
    const { deferred, controller, copies } = rig(mode, PIPELINE, { copy: override });
    deferred.setState('degraded: service-missing');
    expectCopy(copies, override.serviceMissing);
    await loadMissions(deferred, controller);
    expectCopy(copies, override.serviceMissing);
    deferred.setState('degraded: contract-mismatch');
    expectCopy(copies, override.contractMismatch);
  });
});
