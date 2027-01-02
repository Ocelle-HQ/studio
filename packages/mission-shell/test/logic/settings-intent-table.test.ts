// The External tools intents in the intent table (029 T039; data-model "Intent commands"; research R12; FR-019,
// FR-039). The four External tools intents of `studio-external-tools-screen` forward to `settingsIntent`, which hands
// the undecoded detail to the settings port; `studio-open-diagnostics` goes to `openDiagnostics`, which pushes
// `settings/diagnostics[/<tool>]` only when the port decodes the detail and Diagnostics is offered; there is no entry
// for `studio-open-setup-guidance`; the table's keys are 030 intent names.
import { INTENT_NAMES, TOOL_IDS, type IntentName } from '@moes-media/mission-ui/src/contract/settings/index';
import { describe, expect, it } from 'vitest';
import { createFixtureClient } from '../../src/client/fixture';
import { createShellController, type IntentCommands, type ShellController } from '../../src/controller/shell-controller';
import type { SectionOffer, SettingsPort } from '../../src/controller/settings-port';
import type { ShellHost } from '../../src/core/host';
import { formatRoute } from '../../src/core/routes';
import { INTENT_TABLE } from '../../src/intents/table';
import { createFakeScheduler, flushMicrotasks } from '../support/fake-scheduler';

const TAG = 'studio-external-tools-screen';
const FORWARDED = ['studio-tool-test', 'studio-tool-browse', 'studio-settings-patch', 'studio-tools-rescan'] as const satisfies readonly IntentName[];
const ALL: SectionOffer = ['general', 'appearance', 'tools', 'diagnostics', 'project', 'dashboard-layout'];

// The table's keys for the element are 030 intent names (`satisfies`, research R12): a key that is not one is a type
// error here as well as in the table.
type ToolEvents = keyof (typeof INTENT_TABLE)[typeof TAG];
const keysAreIntentNames: [Exclude<ToolEvents, IntentName>] extends [never] ? true : false = true;

/** The element's entries, read as plain data. */
function entries(): Readonly<Record<string, unknown>> {
  const table: Readonly<Record<string, Readonly<Record<string, unknown>> | undefined>> = INTENT_TABLE;
  return table[TAG] ?? {};
}

/** Commands that record every call they receive. */
function recordingCommands(): { commands: IntentCommands; calls: unknown[][] } {
  const calls: unknown[][] = [];
  const commands = new Proxy({ mode: 'desktop' } as unknown as IntentCommands, {
    get(_target, name) {
      if (name === 'mode') return 'desktop';
      return (...args: unknown[]) => void calls.push([name, ...args]);
    },
  });
  return { commands, calls };
}

describe('the table entries of studio-external-tools-screen', () => {
  it('keys: exactly the four forwarded intents and studio-open-diagnostics, each a 030 intent name', () => {
    expect(keysAreIntentNames).toBe(true);
    expect(Object.keys(entries()).sort()).toEqual([...FORWARDED, 'studio-open-diagnostics'].sort());
    for (const key of Object.keys(entries())) expect(INTENT_NAMES as readonly string[]).toContain(key);
  });

  it('no entry for studio-open-setup-guidance (FR-039)', () => {
    expect(Object.keys(entries())).not.toContain('studio-open-setup-guidance');
  });

  it.each(FORWARDED)('%s forwards its name and undecoded detail to settingsIntent', async (name) => {
    const handler = entries()[name];
    expect(typeof handler).toBe('function');
    const { commands, calls } = recordingCommands();
    const detail = { schemaVersion: 1, anything: ['as', 'given'] };
    await (handler as (c: IntentCommands, d: unknown) => unknown)(commands, detail);
    expect(calls).toEqual([['settingsIntent', name, detail]]);
  });

  it('studio-open-diagnostics goes to openDiagnostics with its detail', async () => {
    const handler = entries()['studio-open-diagnostics'];
    expect(typeof handler).toBe('function');
    const { commands, calls } = recordingCommands();
    const detail = { schemaVersion: 1, tool: 'git' };
    await (handler as (c: IntentCommands, d: unknown) => unknown)(commands, detail);
    expect(calls).toEqual([['openDiagnostics', detail]]);
  });
});

// ---- Through the controller: the commands themselves ----

interface Rig {
  readonly controller: ShellController;
  readonly intents: (readonly [string, unknown])[];
  readonly decoded: unknown[];
  readonly routes: (readonly [string, boolean])[];
}

function rig(options: { offer?: SectionOffer; decode?: (detail: unknown) => { readonly tool?: string } | null; port?: boolean } = {}): Rig {
  const scheduler = createFakeScheduler();
  const intents: (readonly [string, unknown])[] = [];
  const decoded: unknown[] = [];
  const routes: (readonly [string, boolean])[] = [];
  const offer = options.offer ?? ALL;
  const port: SettingsPort = {
    isKnownTool: (id) => (TOOL_IDS as readonly string[]).includes(id),
    offer: () => offer,
    onOfferChange: () => () => undefined,
    intent: (name, detail) => void intents.push([name, detail]),
    decodeDiagnostics: (detail) => {
      decoded.push(detail);
      return (options.decode ?? (() => ({ tool: 'git' })))(detail);
    },
    subscribe: () => () => undefined,
    destroy: () => undefined,
  };
  const host: ShellHost = { routeChanged: (route, change) => void routes.push([route, change?.replace === true]) };
  const controller = createShellController({
    client: createFixtureClient({ scheduler }),
    mode: 'desktop',
    route: '/settings/tools/git',
    scheduler,
    host,
    settings: { inDevelopment: true },
    ...(options.port === false ? {} : { settingsPort: port }),
  });
  return { controller, intents, decoded, routes };
}

describe('settingsIntent (data-model "Intent commands")', () => {
  it.each(FORWARDED)('%s reaches the port once, with its name and the detail as dispatched', async (name) => {
    const { controller, intents, routes } = rig();
    const detail = { schemaVersion: 1, tool: 'git', candidate: { kind: 'automatic' } };
    await controller.intent(TAG, name, detail);
    expect(intents).toEqual([[name, detail]]);
    expect(routes).toEqual([]);
    expect(formatRoute(controller.snapshot().destination)).toBe('/settings/tools/git');
  });

  it('without a port nothing is forwarded and nothing throws', async () => {
    const { controller } = rig({ port: false });
    await expect(controller.intent(TAG, 'studio-tool-test', { schemaVersion: 1 })).resolves.toBeUndefined();
  });
});

describe('openDiagnostics (FR-039)', () => {
  it('a detail that decodes with a tool: a push to settings/diagnostics/<tool>, overlays closed', async () => {
    const { controller, decoded, routes, intents } = rig();
    await controller.intent('sk-mission-shell', 'sk-toggle-drawer', { open: true, reason: 'hamburger' });
    const detail = { schemaVersion: 1, tool: 'git' };
    await controller.intent(TAG, 'studio-open-diagnostics', detail);
    expect(decoded).toEqual([detail]);
    expect(controller.snapshot().destination).toEqual({ screen: 'settings', section: 'diagnostics', tool: 'git' });
    expect(routes).toEqual([['/settings/diagnostics/git', false]]);
    expect(controller.snapshot().session.drawerOpen).toBe(false);
    expect(intents).toEqual([]);
  });

  it('a detail that decodes without a tool: a push to settings/diagnostics', async () => {
    const { controller, routes } = rig({ decode: () => ({}) });
    await controller.intent(TAG, 'studio-open-diagnostics', { schemaVersion: 1 });
    expect(controller.snapshot().destination).toEqual({ screen: 'settings', section: 'diagnostics' });
    expect(routes).toEqual([['/settings/diagnostics', false]]);
  });

  it('a detail that does not decode (an unknown tool included): nothing changes, no route notification', async () => {
    const { controller, routes, decoded } = rig({ decode: () => null });
    await controller.intent(TAG, 'studio-open-diagnostics', { schemaVersion: 1, tool: 'nope' });
    expect(decoded).toHaveLength(1);
    expect(formatRoute(controller.snapshot().destination)).toBe('/settings/tools/git');
    expect(routes).toEqual([]);
  });

  it('Diagnostics not offered (the live default): nothing changes, no route notification', async () => {
    const { controller, routes } = rig({ offer: ['tools'] });
    await controller.intent(TAG, 'studio-open-diagnostics', { schemaVersion: 1, tool: 'git' });
    expect(formatRoute(controller.snapshot().destination)).toBe('/settings/tools/git');
    expect(routes).toEqual([]);
  });

  it('studio-open-setup-guidance changes nothing and reaches no port member', async () => {
    const { controller, routes, intents, decoded } = rig();
    await flushMicrotasks();
    const before = JSON.stringify(controller.snapshot());
    await controller.intent(TAG, 'studio-open-setup-guidance', { schemaVersion: 1, tool: 'git' });
    await flushMicrotasks();
    expect(JSON.stringify(controller.snapshot())).toBe(before);
    expect([routes, intents, decoded]).toEqual([[], [], []]);
  });
});
