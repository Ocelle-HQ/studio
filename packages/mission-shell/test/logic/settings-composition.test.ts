// The real settings session composed with the controller (029 T005; research R2, R9, R10; US2 AS3, AS5, AS6, AS7;
// FR-008, FR-026, FR-033): createSettingsSession over 030's fixture host and over the controllable host. Capabilities
// absent, throwing or malformed give an empty offer; a held capability answer keeps a settings route waiting, then
// grants it or empties it; the offer follows setClient; the controllable host holds, releases, rejects and reorders
// every settings answer, answers each FR-038 failure code and delivers an inventory of three rows; and with the
// mission service offline the application sections still render.
import {
  CAPABILITIES,
  DECODE_CODES,
  SCHEMA_VERSION,
  TOOL_IDS,
  capabilitySet,
  decodeCapabilities,
  decodeInventory,
  type CapabilitySet,
  type PatchDetail,
  type RequestEnvelope,
  type SettingsResult,
} from '@moes-media/mission-ui/src/contract/settings/index';
import { describe, expect, it } from 'vitest';
import type { ExternalToolsView } from '../../../mission-ui/src/logic/external-tools-types';
import { createFixtureClient, setConnectionState } from '../../src/client/fixture';
import { createSettingsFixtureHost } from '../../src/client/settings-fixture';
import {
  createControllableSettingsHost,
  type ControllableSettingsHost,
  type HostFailure,
  type SettingsMember,
} from '../../src/client/settings-controllable';
import type { MissionStatusClient } from '../../src/client/port';
import { createShellController, type ShellController } from '../../src/controller/shell-controller';
import type { ShellHost } from '../../src/core/host';
import { formatRoute, type Destination, type SettingsSection } from '../../src/core/routes';
import {
  safeApplyPreferencesPatch,
  safeBrowseExecutable,
  safeCapabilities,
  safeReadPreferences,
  safeReadToolInventory,
  safeRescanTools,
  safeTestTool,
} from '../../src/settings/host-settings';
import { createSettingsSession } from '../../src/settings/session';
import { createFakeScheduler, flushMicrotasks, type FakeScheduler } from '../support/fake-scheduler';

const [, , TOOLS_OBSERVE] = CAPABILITIES;
const [GIT, SPEC_KITTY, MISSION_STATUS] = TOOL_IDS;
const PUSH = { replace: false } as const;
const REPLACE = { replace: true } as const;
/** Every section, in sidebar order: the offer when every capability is granted in development with a project open. */
const ALL_SECTIONS: readonly SettingsSection[] = ['general', 'appearance', 'tools', 'diagnostics', 'project', 'dashboard-layout'];
const settings = (section: SettingsSection, tool?: string): Destination =>
  (tool === undefined ? { screen: 'settings', section } : { screen: 'settings', section, tool }) as Destination;

type Recorded = readonly [route: string, change: unknown];

interface Composed {
  readonly controller: ShellController;
  readonly calls: Recorded[];
  readonly client: MissionStatusClient | null;
  readonly fake: FakeScheduler;
}

/** The real session and the controller on one host, as MissionShell.svelte composes them. */
function compose(
  host: ShellHost,
  options: { route?: string; client?: 'fixture' | null; inDevelopment?: boolean; calls?: Recorded[] } = {},
): Composed {
  const fake = createFakeScheduler();
  const client = options.client === null ? null : createFixtureClient({ scheduler: fake });
  const calls = options.calls ?? [];
  const controller = createShellController({
    client,
    mode: 'desktop',
    ...(options.route === undefined ? {} : { route: options.route }),
    scheduler: fake,
    host,
    settings: { inDevelopment: options.inDevelopment ?? true },
    settingsPort: createSettingsSession(host),
  });
  return { controller, calls, client, fake };
}

/** A host that records routeChanged into `calls`, on top of `base`. */
function recording(base: ShellHost, calls: Recorded[]): ShellHost {
  return { ...base, routeChanged: (route, change) => void calls.push([route, change]) };
}

function settingsOf(controller: ShellController) {
  const state = controller.snapshot().settings;
  expect(state, 'the snapshot carries the settings state').toBeDefined();
  return state;
}

const shown = (controller: ShellController): string => formatRoute(controller.snapshot().destination);

describe('the real session on the fixture host: the offer (FR-008, FR-011)', () => {
  it('desktop capabilities with in-development sections: every section once capabilities resolve', async () => {
    const calls: Recorded[] = [];
    const { controller } = compose(recording(createSettingsFixtureHost(), calls), { calls });
    expect(settingsOf(controller)?.offer).toBeNull();
    await flushMicrotasks();
    expect(settingsOf(controller)?.offer).toEqual(ALL_SECTIONS);
    expect(settingsOf(controller)?.actionMounted).toBe(true);
  });

  it('the live default offers External tools only, on the desktop and the dashboard capability sets', async () => {
    for (const capabilities of ['desktop', 'dashboard'] as const) {
      const { controller } = compose(createSettingsFixtureHost({ capabilities }), { inDevelopment: false });
      await flushMicrotasks();
      expect(settingsOf(controller)?.offer, capabilities).toEqual(['tools']);
    }
  });

  it('known tool ids are kept, unknown ones dropped with one replace (FR-003, US2 AS3)', async () => {
    const calls: Recorded[] = [];
    const { controller } = compose(recording(createSettingsFixtureHost(), calls), { calls, route: '/missions' });
    await flushMicrotasks();
    controller.setRoute('/settings/tools/specify');
    expect(controller.snapshot().destination).toEqual(settings('tools', 'specify'));
    controller.setRoute('/settings/tools/not-a-tool');
    expect(controller.snapshot().destination).toEqual(settings('tools'));
    expect(calls).toEqual([['/settings/tools', REPLACE]]);
  });
});

describe('capabilities absent, throwing or malformed (US2 AS5)', () => {
  const cases: readonly [string, (calls: Recorded[]) => ShellHost][] = [
    ['absent', (calls) => recording({}, calls)],
    [
      'throwing',
      (calls) => {
        const controllable = createControllableSettingsHost(recording(createSettingsFixtureHost(), calls));
        controllable.setCapabilities({ kind: 'throwing' });
        return controllable.host;
      },
    ],
    [
      'malformed',
      (calls) => {
        const controllable = createControllableSettingsHost(recording(createSettingsFixtureHost(), calls));
        controllable.setCapabilities({ kind: 'malformed' });
        return controllable.host;
      },
    ],
  ];

  it.each(cases)('%s: empty offer, no action, a settings route falls back to the default destination once', async (_name, make) => {
    const calls: Recorded[] = [];
    const { controller } = compose(make(calls), { calls, route: '/settings/tools' });
    await flushMicrotasks();
    expect(settingsOf(controller)?.offer).toEqual([]);
    expect(settingsOf(controller)?.actionMounted).toBe(false);
    expect(shown(controller)).toBe('/missions');
    expect(calls).toEqual([['/missions', REPLACE]]);
    // Every existing route behaves as before.
    controller.navigate({ screen: 'ops' });
    expect(calls.at(-1)).toEqual(['/ops', PUSH]);
  });
});

describe('a held capability answer (US2 AS7, FR-033)', () => {
  it('waits in Settings with no action and no notification, then shows External tools with no notification', async () => {
    const calls: Recorded[] = [];
    const controllable = createControllableSettingsHost(recording(createSettingsFixtureHost(), calls));
    controllable.hold('capabilities');
    const { controller } = compose(controllable.host, { calls, route: '/settings/tools' });
    await flushMicrotasks();
    expect(controllable.held('capabilities')).toBe(1);
    expect(controller.snapshot().layout).toBe('settings');
    expect(settingsOf(controller)?.pendingRoute).toBe('/settings/tools');
    expect(settingsOf(controller)?.actionMounted).toBe(false);
    await controllable.release('capabilities');
    await flushMicrotasks();
    expect(controller.snapshot().destination).toEqual(settings('tools'));
    expect(settingsOf(controller)?.pendingRoute).toBeNull();
    expect(settingsOf(controller)?.actionMounted).toBe(true);
    expect(calls).toEqual([]);
  });

  it('then resolving to the empty set shows the default destination with one replace', async () => {
    const calls: Recorded[] = [];
    const controllable = createControllableSettingsHost(recording(createSettingsFixtureHost(), calls));
    controllable.setCapabilities({ kind: 'empty' });
    controllable.hold('capabilities');
    const { controller } = compose(controllable.host, { calls, route: '/settings/tools/git' });
    await flushMicrotasks();
    expect(settingsOf(controller)?.pendingRoute).toBe('/settings/tools/git');
    await controllable.release('capabilities');
    await flushMicrotasks();
    expect(shown(controller)).toBe('/missions');
    expect(calls).toEqual([['/missions', REPLACE]]);
  });

  it('capabilities are read once per mount, whatever the navigation and client changes', async () => {
    let reads = 0;
    const base = createSettingsFixtureHost();
    const counted: ShellHost = {
      ...base,
      capabilities: () => {
        reads += 1;
        return base.capabilities?.() ?? null;
      },
    };
    const { controller, fake } = compose(counted, { route: '/missions' });
    await flushMicrotasks();
    expect(settingsOf(controller)?.offer).toEqual(ALL_SECTIONS);
    controller.navigate(settings('tools'));
    controller.navigate({ screen: 'ops' });
    controller.setClient(createFixtureClient({ scheduler: fake }), '/settings/general');
    controller.setClient(null);
    await flushMicrotasks();
    expect(reads).toBe(1);
    expect(settingsOf(controller)?.offer).toEqual(['general', 'appearance', 'tools', 'diagnostics']);
  });
});

describe('the offer follows setClient (FR-008, FR-007)', () => {
  it('closing the project on a project section falls back to the landing section with one replace', async () => {
    const calls: Recorded[] = [];
    const { controller } = compose(recording(createSettingsFixtureHost(), calls), { calls, route: '/settings/dashboard-layout' });
    await flushMicrotasks();
    expect(shown(controller)).toBe('/settings/dashboard-layout');
    controller.setClient(null);
    expect(settingsOf(controller)?.offer).toEqual(['general', 'appearance', 'tools', 'diagnostics']);
    expect(shown(controller)).toBe('/settings/general');
    expect(calls).toEqual([['/settings/general', REPLACE]]);
  });
});

describe('the mission service offline (US2 AS6)', () => {
  it.each(['reconnecting', 'degraded: service-missing'] as const)('%s: the connection banner shows and Settings still renders', async (state) => {
    const calls: Recorded[] = [];
    const { controller, client, fake } = compose(recording(createSettingsFixtureHost(), calls), { calls, route: '/missions' });
    await flushMicrotasks();
    if (client === null) throw new Error('the rig has a client');
    setConnectionState(client, state);
    await fake.advance(10_000);
    expect(controller.snapshot().connection.condition).not.toBeNull();
    expect(settingsOf(controller)?.offer).toEqual(ALL_SECTIONS);
    controller.navigate(settings('general'));
    expect(controller.snapshot().layout).toBe('settings');
    expect(controller.snapshot().destination).toEqual(settings('general'));
    expect(settingsOf(controller)?.offer).toEqual(ALL_SECTIONS);
    expect(calls).toEqual([['/settings/general', PUSH]]);
  });
});

// ---- The controllable host (FR-026, research R10) ----------------------------------------------------------------

type Member = Exclude<SettingsMember, 'capabilities'>;
const MEMBERS: readonly Member[] = ['snapshot', 'inventory', 'test', 'browse', 'apply', 'reset', 'rescan'];
const ALL_CAPABILITIES: CapabilitySet = capabilitySet(CAPABILITIES);
const LOCATION_FIELD = `tools.${GIT}.customLocation`;
const APPLY: PatchDetail = { schemaVersion: SCHEMA_VERSION, scope: 'device', set: { [LOCATION_FIELD]: '/usr/local/bin/git' }, reset: [] };
const RESET: PatchDetail = { schemaVersion: SCHEMA_VERSION, scope: 'device', set: {}, reset: [LOCATION_FIELD] };

/** The guarded entry point of each member, as the session calls it. */
const CALL: Record<Member, (host: ShellHost, envelope: RequestEnvelope) => Promise<SettingsResult<unknown>>> = {
  snapshot: (host, envelope) => safeReadPreferences(host, ALL_CAPABILITIES, envelope),
  inventory: (host, envelope) => safeReadToolInventory(host, ALL_CAPABILITIES, envelope),
  test: (host, envelope) => safeTestTool(host, ALL_CAPABILITIES, envelope, { tool: GIT, candidate: { kind: 'automatic' } }),
  browse: (host, envelope) => safeBrowseExecutable(host, ALL_CAPABILITIES, envelope, { tool: GIT }),
  apply: (host, envelope) => safeApplyPreferencesPatch(host, ALL_CAPABILITIES, envelope, APPLY),
  reset: (host, envelope) => safeApplyPreferencesPatch(host, ALL_CAPABILITIES, envelope, RESET),
  rescan: (host, envelope) => safeRescanTools(host, ALL_CAPABILITIES, envelope),
};

const controllable = (): ControllableSettingsHost => createControllableSettingsHost(createSettingsFixtureHost());

describe('the controllable host: held answers', () => {
  it.each(MEMBERS)('%s: held calls wait, and release answers them in the order the test chooses', async (member) => {
    const host = controllable();
    host.hold(member);
    const order: [string, boolean][] = [];
    void CALL[member](host.host, { requestId: 'a' }).then((result) => order.push([result.requestId, result.outcome.ok]));
    void CALL[member](host.host, { requestId: 'b' }).then((result) => order.push([result.requestId, result.outcome.ok]));
    await flushMicrotasks();
    expect(order).toEqual([]);
    expect(host.held(member)).toBe(2);
    await host.release(member, 1);
    await flushMicrotasks();
    expect(order).toEqual([['b', true]]);
    await host.release(member);
    await flushMicrotasks();
    expect(order).toEqual([
      ['b', true],
      ['a', true],
    ]);
    expect(host.held(member)).toBe(0);
  });

  it.each(MEMBERS)('%s: a rejected held call is host-failed', async (member) => {
    const host = controllable();
    host.hold(member);
    let answer: SettingsResult<unknown> | undefined;
    void CALL[member](host.host, { requestId: 'r' }).then((result) => (answer = result));
    await flushMicrotasks();
    expect(host.held(member)).toBe(1);
    await host.reject(member);
    await flushMicrotasks();
    expect(answer?.outcome).toEqual({ ok: false, code: 'host-failed' });
  });

  it('capabilities: held, released out of order and rejected (rejected is the empty set)', async () => {
    const host = controllable();
    host.hold('capabilities');
    const sizes: number[] = [];
    void safeCapabilities(host.host).then((set) => sizes.push(set.size));
    void safeCapabilities(host.host).then((set) => sizes.push(-set.size));
    await flushMicrotasks();
    expect(host.held('capabilities')).toBe(2);
    await host.release('capabilities', 1);
    await flushMicrotasks();
    expect(sizes).toEqual([-CAPABILITIES.length]);
    await host.reject('capabilities');
    await flushMicrotasks();
    expect(sizes).toEqual([-CAPABILITIES.length, 0]);
  });

  it('holding one member holds no other, and pass stops holding new calls only', async () => {
    const host = controllable();
    host.hold('reset');
    const applied = await CALL.apply(host.host, { requestId: 'p' });
    expect(applied.outcome).toEqual({ ok: true });
    void CALL.reset(host.host, { requestId: 'q' });
    await flushMicrotasks();
    expect(host.held('reset')).toBe(1);
    host.pass('reset');
    const passed = await CALL.reset(host.host, { requestId: 's' });
    expect(passed.outcome).toEqual({ ok: true });
    expect(host.held('reset')).toBe(1);
  });
});

describe('the controllable host: capability answers', () => {
  it('granted, empty, throwing and malformed', async () => {
    const host = controllable();
    host.setCapabilities({ kind: 'granted', capabilities: [TOOLS_OBSERVE] });
    expect([...(await safeCapabilities(host.host))]).toEqual([TOOLS_OBSERVE]);
    host.setCapabilities({ kind: 'empty' });
    const empty = decodeCapabilities(await host.host.capabilities?.());
    expect(empty.ok && empty.value.capabilities.size).toBe(0);
    host.setCapabilities({ kind: 'throwing' });
    await expect(Promise.resolve().then(() => host.host.capabilities?.())).rejects.toThrow();
    host.setCapabilities({ kind: 'malformed' });
    expect(decodeCapabilities(await host.host.capabilities?.()).ok).toBe(false);
    host.setCapabilities(null);
    expect((await safeCapabilities(host.host)).size).toBe(CAPABILITIES.length);
  });
});

describe('the controllable host: each FR-038 failure code', () => {
  const everywhere: readonly HostFailure[] = ['not-permitted', 'host-failed', 'not-available', 'malformed-answer'];

  it.each(MEMBERS)('%s answers not-permitted, host-failed, not-available and malformed-answer', async (member) => {
    for (const code of everywhere) {
      const host = controllable();
      host.failWith(member, code);
      expect((await CALL[member](host.host, { requestId: 'f' })).outcome, code).toEqual({ ok: false, code });
      host.failWith(member, null);
      expect((await CALL[member](host.host, { requestId: 'g' })).outcome.ok, `${code} cleared`).toBe(true);
    }
  });

  it('browse answers cancelled; apply and reset answer every patch validation code', async () => {
    const host = controllable();
    host.failWith('browse', 'cancelled');
    expect((await CALL.browse(host.host, { requestId: 'c' })).outcome).toEqual({ ok: false, code: 'cancelled' });
    for (const member of ['apply', 'reset'] as const) {
      for (const code of DECODE_CODES) {
        host.failWith(member, code);
        expect((await CALL[member](host.host, { requestId: 'v' })).outcome, `${member} ${code}`).toEqual({ ok: false, code });
      }
    }
  });

  it('capability-missing follows from a capability answer without the capability', async () => {
    const host = controllable();
    host.setCapabilities({ kind: 'granted', capabilities: CAPABILITIES.filter((name) => name !== TOOLS_OBSERVE) });
    const capabilities = await safeCapabilities(host.host);
    expect((await safeReadToolInventory(host.host, capabilities, { requestId: 'm' })).outcome).toEqual({ ok: false, code: 'capability-missing' });
  });
});

describe('the controllable host: an inventory of fewer than four rows (FR-026)', () => {
  it('inventory and rescan answer three rows that 030 decodes, and null restores every row', async () => {
    const host = controllable();
    host.inventoryRows([GIT, SPEC_KITTY, MISSION_STATUS]);
    for (const member of ['inventory', 'rescan'] as const) {
      const result = await CALL[member](host.host, { requestId: member });
      if (!result.outcome.ok) throw new Error(`${member} failed: ${result.outcome.code}`);
      const decoded = decodeInventory(result.outcome.value);
      expect(decoded.ok, member).toBe(true);
      expect(decoded.ok && decoded.value.tools.map((row) => row.tool), member).toEqual([GIT, SPEC_KITTY, MISSION_STATUS]);
    }
    host.inventoryRows(null);
    const full = await CALL.inventory(host.host, { requestId: 'all' });
    expect(full.outcome.ok && decodeInventory(full.outcome.value).ok && (full.outcome.value as { tools: unknown[] }).tools).toHaveLength(4);
  });
});

// ---- External tools composed with the controller (029 T030; FR-035, FR-041; data-model "Controller settings state"
// `tools`, "Client change while External tools is shown") ----

type ReadMember = 'readToolInventory' | 'readPreferences';

/** `base` with the envelopes of its two External tools reads recorded. */
function countingReads(base: ShellHost): { host: ShellHost; reads: Record<ReadMember, RequestEnvelope[]> } {
  const reads: Record<ReadMember, RequestEnvelope[]> = { readToolInventory: [], readPreferences: [] };
  const host: ShellHost = {
    ...base,
    readToolInventory: (envelope) => {
      reads.readToolInventory.push(envelope);
      return base.readToolInventory?.(envelope) ?? Promise.reject(new Error('no inventory member'));
    },
    readPreferences: (envelope) => {
      reads.readPreferences.push(envelope);
      return base.readPreferences?.(envelope) ?? Promise.reject(new Error('no snapshot member'));
    },
  };
  return { host, reads };
}

/** The controller's `settings.tools`, read through a structural view of the settings state. */
function toolsOf(controller: ShellController): ExternalToolsView | null | undefined {
  const state: { readonly offer: unknown; readonly tools?: ExternalToolsView | null } = controller.snapshot().settings;
  return state.tools;
}

/** The real session and the controller with a project identity, as MissionShell.svelte composes them. */
function composeWithProject(host: ShellHost, route: string, projectId: string | undefined): { controller: ShellController; fake: FakeScheduler } {
  const fake = createFakeScheduler();
  const controller = createShellController({
    client: createFixtureClient({ scheduler: fake }),
    mode: 'desktop',
    route,
    scheduler: fake,
    host,
    settings: { inDevelopment: true },
    ...(projectId === undefined ? {} : { projectId }),
    settingsPort: createSettingsSession(host, { inDevelopment: true }),
  });
  return { controller, fake };
}

describe('External tools on the fixture host: one entry read (FR-035)', () => {
  it('entering reads the inventory and the snapshot once, under the project identity, and the snapshot carries the view', async () => {
    const { host, reads } = countingReads(createSettingsFixtureHost());
    const { controller } = composeWithProject(host, '/missions', 'project-1');
    await flushMicrotasks();
    expect(toolsOf(controller)).toBeNull();
    expect(reads.readToolInventory).toEqual([]);
    controller.navigate(settings('tools'));
    expect(reads.readToolInventory).toHaveLength(1);
    expect(reads.readPreferences).toHaveLength(1);
    expect(reads.readToolInventory[0]?.projectId).toBe('project-1');
    expect(toolsOf(controller)?.status).toBe('loading');
    await flushMicrotasks();
    expect(toolsOf(controller)?.status).toBe('ready');
    expect(toolsOf(controller)?.inventory?.tools).toHaveLength(4);
    expect(toolsOf(controller)?.diagnosticsLink).toBe(true);
  });

  it('a route change within External tools reads nothing and moves the expanded row; leaving clears the view; re-entry reads again', async () => {
    const { host, reads } = countingReads(createSettingsFixtureHost());
    const { controller } = composeWithProject(host, '/settings/tools/git', 'project-1');
    await flushMicrotasks();
    expect(reads.readToolInventory).toHaveLength(1);
    expect(toolsOf(controller)?.expandTool).toBe(GIT);
    expect(toolsOf(controller)?.expandSeq).toBe(1);
    controller.setRoute('/settings/tools/mission-status');
    controller.navigate(settings('tools'));
    expect(reads.readToolInventory).toHaveLength(1);
    expect(toolsOf(controller)?.expandTool).toBeNull();
    expect(toolsOf(controller)?.expandSeq).toBe(3);
    controller.navigate(settings('general'));
    expect(toolsOf(controller)).toBeNull();
    controller.navigate(settings('tools', SPEC_KITTY));
    expect(reads.readToolInventory).toHaveLength(2);
    expect(toolsOf(controller)?.expandSeq).toBe(0);
    await flushMicrotasks();
    expect(toolsOf(controller)?.expandTool).toBe(SPEC_KITTY);
    expect(toolsOf(controller)?.expandSeq).toBe(1);
  });

  it('a route waiting for the capabilities reads once they resolve', async () => {
    const controllable = createControllableSettingsHost(createSettingsFixtureHost());
    controllable.hold('capabilities');
    const { host, reads } = countingReads(controllable.host);
    const { controller } = composeWithProject(host, '/settings/tools', undefined);
    await flushMicrotasks();
    expect(reads.readToolInventory).toEqual([]);
    await controllable.release('capabilities');
    await flushMicrotasks();
    expect(reads.readToolInventory).toHaveLength(1);
    expect(reads.readToolInventory[0]?.projectId).toBeUndefined();
    expect(toolsOf(controller)?.status).toBe('ready');
  });
});

describe('External tools on the fixture host: a project change (FR-035)', () => {
  it('setClient with a new project identity reads both again under it; a null client reads with none', async () => {
    const { host, reads } = countingReads(createSettingsFixtureHost());
    const { controller, fake } = composeWithProject(host, '/settings/tools', 'project-1');
    await flushMicrotasks();
    expect(reads.readToolInventory.map((envelope) => envelope.projectId)).toEqual(['project-1']);
    controller.setClient(createFixtureClient({ scheduler: fake }), undefined, 'project-2');
    expect(shown(controller)).toBe('/settings/tools');
    expect(reads.readToolInventory.map((envelope) => envelope.projectId)).toEqual(['project-1', 'project-2']);
    expect(reads.readPreferences.map((envelope) => envelope.projectId)).toEqual(['project-1', 'project-2']);
    await flushMicrotasks();
    expect(toolsOf(controller)?.status).toBe('ready');
    controller.setClient(null);
    expect(shown(controller)).toBe('/settings/tools');
    expect(reads.readToolInventory).toHaveLength(3);
    expect(reads.readToolInventory[2]?.projectId).toBeUndefined();
  });

  it('setClient with a route outside External tools ends the visit', async () => {
    const { host, reads } = countingReads(createSettingsFixtureHost());
    const { controller, fake } = composeWithProject(host, '/settings/tools', 'project-1');
    await flushMicrotasks();
    controller.setClient(createFixtureClient({ scheduler: fake }), '/missions', 'project-2');
    expect(toolsOf(controller)).toBeNull();
    expect(reads.readToolInventory).toHaveLength(1);
  });
});
