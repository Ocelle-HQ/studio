// The chrome rule of spec US2 scenario 1 (FR-005, research R4): the snapshot's `chrome.status` and `chrome.errorMessage`
// for every connection condition crossed with the chrome status the destination's data gives. Read through the
// controller snapshot (`chromeOf` stays unexported). The rows run on one project-layout and one mission-layout
// destination each, so a rule placed in only one `case` of `chromeOf` fails a row.
import { describe, expect, it } from 'vitest';
import type { Change } from '../../src/client/port';
import { createShellController } from '../../src/controller/shell-controller';
import { SHELL_COPY, type ConnectionCondition } from '../../src/core/connection';
import { formatRoute } from '../../src/core/routes';
import { createDeferredClient } from '../support/deferred-client';
import { M } from '../support/expected-recording';
import { createFakeScheduler, flushMicrotasks } from '../support/fake-scheduler';
import { ok, unavailable } from '../support/results';

type Data = 'error' | 'ready';
type Condition = ConnectionCondition | null;

interface LayoutCase {
  readonly layout: 'project' | 'mission';
  readonly route: string;
}

const LAYOUTS: readonly LayoutCase[] = [
  { layout: 'project', route: '/missions' },
  { layout: 'mission', route: formatRoute({ screen: 'pipeline', missionId: M }) },
];

const REFUSED: Change = { kind: 'refused', cursor: null, refusal: { status: 400, body: {} } as never };

/** The chrome of `route` once its chrome read gave `data` and the connection shows `condition`. */
async function chromeUnder(
  { layout, route }: LayoutCase,
  data: Data,
  condition: Condition,
): Promise<{ status: string; errorMessage: string; condition: Condition }> {
  const fake = createFakeScheduler();
  const deferred = createDeferredClient('connected');
  const controller = createShellController({ client: deferred, mode: 'desktop', route, scheduler: fake });
  if (layout === 'project') {
    deferred.resolveNext('getProject', data === 'ready' ? ok('getProject', { name: 'p' }) : unavailable('getProject'));
  } else {
    deferred.resolveNext(
      'getMission',
      data === 'ready' ? ok('getMission', { missionId: M, slug: 'slug-m', friendlyName: 'Name m', missionType: 'software-dev' }) : unavailable('getMission'),
    );
  }
  await flushMicrotasks();
  switch (condition) {
    case null:
      break;
    case 'service-missing':
      deferred.setState('degraded: service-missing');
      break;
    case 'contract-mismatch':
      deferred.setState('degraded: contract-mismatch');
      break;
    case 'connecting':
      deferred.setState('connecting');
      break;
    case 'reconnecting':
      deferred.setState('reconnecting');
      await fake.advance(1000);
      break;
    case 'live-updates-off':
      deferred.emit(REFUSED);
      break;
  }
  const snapshot = controller.snapshot();
  return { status: snapshot.chrome.status, errorMessage: snapshot.chrome.errorMessage, condition: snapshot.connection.condition };
}

interface Row {
  readonly name: string;
  readonly conditions: readonly Condition[];
  readonly data: Data;
  readonly status: string;
  readonly errorMessage: string;
}

// Spec US2 scenario 1, one entry per table row. Rows 5 to 8 name the conditions they cover; each runs separately.
const ROWS: readonly Row[] = [
  { name: 'service-missing, data error', conditions: ['service-missing'], data: 'error', status: 'ready', errorMessage: '' },
  { name: 'service-missing, data not error', conditions: ['service-missing'], data: 'ready', status: 'ready', errorMessage: '' },
  { name: 'contract-mismatch, data error', conditions: ['contract-mismatch'], data: 'error', status: 'ready', errorMessage: '' },
  { name: 'contract-mismatch, data not error', conditions: ['contract-mismatch'], data: 'ready', status: 'ready', errorMessage: '' },
  {
    name: 'connecting / reconnecting / live-updates-off, data error',
    conditions: ['connecting', 'reconnecting', 'live-updates-off'],
    data: 'error',
    status: 'error',
    errorMessage: SHELL_COPY.chromeError,
  },
  {
    name: 'connecting / reconnecting / live-updates-off, data not error',
    conditions: ['connecting', 'reconnecting', 'live-updates-off'],
    data: 'ready',
    status: 'ready',
    errorMessage: '',
  },
  { name: 'no banner, data error', conditions: [null], data: 'error', status: 'error', errorMessage: SHELL_COPY.chromeError },
  { name: 'no banner, data not error', conditions: [null], data: 'ready', status: 'ready', errorMessage: '' },
];

const CASES = ROWS.flatMap((row) =>
  LAYOUTS.flatMap((layout) => row.conditions.map((condition) => ({ row, layout, condition, label: `${row.name} [${String(condition)}, ${layout.layout} layout]` }))),
);

describe('chrome status and error in the snapshot (spec US2 scenario 1, FR-005)', () => {
  for (const { row, layout, condition, label } of CASES) {
    it(label, async () => {
      const chrome = await chromeUnder(layout, row.data, condition);
      expect(chrome).toEqual({ status: row.status, errorMessage: row.errorMessage, condition });
    });
  }

  it('no project open (dashboard, null client, no banner): error with "No project is open.", unchanged', () => {
    const controller = createShellController({ client: null, mode: 'dashboard', route: '/missions', scheduler: createFakeScheduler() });
    const snapshot = controller.snapshot();
    expect(snapshot.connection.condition).toBeNull();
    expect(snapshot.chrome.status).toBe('error');
    expect(snapshot.chrome.errorMessage).toBe(SHELL_COPY.noProjectOpen);
  });
});
