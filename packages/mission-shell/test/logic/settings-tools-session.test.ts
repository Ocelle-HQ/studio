// The External tools session (029 T027; data-model "ExternalToolsView", "Session transitions"; FR-035, FR-036, FR-041,
// FR-022 as data; US3, US5 AS2): the real settings session over 030's fixture host and the controllable host. Entry and
// re-entry read the inventory and the snapshot through the guarded entry points; the view state follows the first
// inventory answer of the visit; entry resets the visit's values; a project change clears project-bound state and reads
// again; the newest issued inventory is the one shown; the route's tool is applied on the first accepted inventory and
// on each route change within the section; announcements are data, capped at 16 and emptied on entry.
import {
  CAPABILITIES,
  SCHEMA_VERSION,
  TOOL_IDS,
  type Capability,
  type RequestEnvelope,
  type ToolId,
} from '@moes-media/mission-ui/src/contract/settings/index';
import { describe, expect, it } from 'vitest';
import type { ExternalToolsView, RowState } from '../../../mission-ui/src/logic/external-tools-types';
import { createControllableSettingsHost, type ControllableSettingsHost, type SettingsMember } from '../../src/client/settings-controllable';
import { createSettingsFixtureHost, settingsFixtures } from '../../src/client/settings-fixture';
import type { SettingsPort } from '../../src/controller/settings-port';
import type { ShellHost } from '../../src/core/host';
import { createSettingsSession, type SettingsSessionOptions } from '../../src/settings/session';
import { flushMicrotasks } from '../support/fake-scheduler';

const [SETTINGS_READ, , TOOLS_OBSERVE, , TOOLS_TEST, , TOOLS_EDIT_PATH, DIAGNOSTICS_READ] = CAPABILITIES;
const [GIT, SPEC_KITTY, MISSION_STATUS, SPECIFY] = TOOL_IDS;

type HostMember = 'readPreferences' | 'applyPreferencesPatch' | 'readToolInventory' | 'rescanTools' | 'testTool' | 'browseExecutable';
const HOST_MEMBERS: readonly HostMember[] = ['readPreferences', 'applyPreferencesPatch', 'readToolInventory', 'rescanTools', 'testTool', 'browseExecutable'];

interface Call {
  readonly member: HostMember;
  readonly envelope: RequestEnvelope;
  readonly request: unknown;
}

interface Recorded {
  readonly host: ShellHost;
  readonly calls: Call[];
  count(member: HostMember): number;
  of(member: HostMember): Call[];
}

/** `base` with every settings call recorded (member, envelope, request); presence follows `base` at call time. */
function recorded(base: ShellHost): Recorded {
  const calls: Call[] = [];
  const host: ShellHost = {};
  Object.defineProperty(host, 'capabilities', { enumerable: true, get: () => base.capabilities });
  for (const member of HOST_MEMBERS) {
    Object.defineProperty(host, member, {
      enumerable: true,
      get: () => {
        const call = base[member] as ((...args: unknown[]) => unknown) | undefined;
        if (call === undefined) return undefined;
        return (...args: unknown[]) => {
          calls.push({ member, envelope: args[0] as RequestEnvelope, request: args[1] });
          return call(...args);
        };
      },
    });
  }
  const of = (member: HostMember): Call[] => calls.filter((call) => call.member === member);
  return { host, calls, count: (member) => of(member).length, of };
}

interface Started {
  readonly session: SettingsPort;
  readonly rec: Recorded;
}

/** The real session over `base`, with its capability read settled. */
async function start(base: ShellHost, options: SettingsSessionOptions = {}): Promise<Started> {
  const rec = recorded(base);
  const session = createSettingsSession(rec.host, options);
  await flushMicrotasks();
  return { session, rec };
}

function view(session: SettingsPort): ExternalToolsView {
  const current = session.toolsView?.();
  if (current === undefined) throw new Error('the session has no toolsView');
  return current;
}

const EMPTY_ROW: RowState = { pending: null, pendingCandidate: null, test: null, browsed: null, failure: null, applied: 0, resetToAutomatic: 0 };
const EMPTY_ROWS = Object.fromEntries(TOOL_IDS.map((tool) => [tool, EMPTY_ROW])) as Record<ToolId, RowState>;

const testDetail = (tool: string, location?: string): unknown => ({
  schemaVersion: SCHEMA_VERSION,
  tool,
  candidate: location === undefined ? { kind: 'automatic' } : { kind: 'custom', location },
});
const RESCAN = { schemaVersion: SCHEMA_VERSION };
const applyDetail = (tool: string, location: string): unknown => ({ schemaVersion: SCHEMA_VERSION, scope: 'device', set: { [`tools.${tool}.customLocation`]: location } });

/**
 * The failure codes a host can cause on every request kind (SC-009): `not-permitted` and `host-failed` (030's
 * `hostMayAnswer`), `not-available` (the member is absent) and `malformed-answer` (the answer does not decode).
 */
const HOST_CODES = ['not-permitted', 'not-available', 'host-failed', 'malformed-answer'] as const;

/** The saved locations of snapshot-desktop's device scope. */
const DESKTOP_SAVED = { [GIT]: '/usr/bin/git', [SPEC_KITTY]: 'C:\\Program Files\\Git\\bin\\git.exe', [MISSION_STATUS]: null, [SPECIFY]: null };

/** A fixture host whose inventory answers are `inventory` (a fixture document). */
function withInventory(base: ShellHost, inventory: unknown): ShellHost {
  return {
    ...base,
    readToolInventory: (envelope) =>
      Promise.resolve(
        (envelope.projectId === undefined
          ? { schemaVersion: SCHEMA_VERSION, requestId: envelope.requestId, outcome: { ok: true, value: structuredClone(inventory) } }
          : {
              schemaVersion: SCHEMA_VERSION,
              requestId: envelope.requestId,
              projectId: envelope.projectId,
              outcome: { ok: true, value: structuredClone(inventory) },
            }) as never,
      ),
  };
}


/** Releases a held call, asserting first that the session made it (so a missing call fails on an assertion). */
async function released(controllable: ControllableSettingsHost, member: SettingsMember, index = 0): Promise<void> {
  expect(controllable.held(member), `held ${member} calls`).toBeGreaterThan(index);
  await controllable.release(member, index);
}

describe('entry reads (FR-035)', () => {
  it('enterTools reads the inventory and the snapshot once each, under the binding, and shows loading until they answer', async () => {
    const { session, rec } = await start(createSettingsFixtureHost());
    expect(rec.calls).toEqual([]);
    session.enterTools?.('project-1');
    expect(view(session).status).toBe('loading');
    expect(rec.count('readToolInventory')).toBe(1);
    expect(rec.count('readPreferences')).toBe(1);
    expect(rec.of('readToolInventory')[0]?.envelope.projectId).toBe('project-1');
    expect(rec.of('readPreferences')[0]?.envelope.projectId).toBe('project-1');
    await flushMicrotasks();
    const shown = view(session);
    expect(shown.status).toBe('ready');
    expect(shown.inventory?.tools.map((row) => row.tool)).toEqual([GIT, SPEC_KITTY, MISSION_STATUS, SPECIFY]);
    expect(shown.saved).toEqual(DESKTOP_SAVED);
    expect([...shown.capabilities].sort()).toEqual([...CAPABILITIES].sort());
    expect(shown.notice).toBeNull();
    expect(rec.calls.map((call) => call.member).sort()).toEqual(['readPreferences', 'readToolInventory']);
  });

  it('with no binding the reads carry no project identity', async () => {
    const { session, rec } = await start(createSettingsFixtureHost());
    session.enterTools?.(null);
    expect(rec.count('readToolInventory')).toBe(1);
    expect(rec.count('readPreferences')).toBe(1);
    expect(rec.of('readToolInventory')[0]?.envelope).not.toHaveProperty('projectId');
    expect(rec.of('readPreferences')[0]?.envelope).not.toHaveProperty('projectId');
  });

  it('an entry before the capabilities resolve reads once they resolve', async () => {
    const controllable = createControllableSettingsHost(createSettingsFixtureHost());
    controllable.hold('capabilities');
    const rec = recorded(controllable.host);
    const session = createSettingsSession(rec.host);
    session.enterTools?.('project-1');
    await flushMicrotasks();
    expect(rec.calls).toEqual([]);
    expect(view(session).status).toBe('loading');
    await controllable.release('capabilities');
    await flushMicrotasks();
    expect(rec.count('readToolInventory')).toBe(1);
    expect(rec.count('readPreferences')).toBe(1);
    expect(view(session).status).toBe('ready');
  });

  it('without settings.read no snapshot is read and the saved value is unknown', async () => {
    const granted: readonly Capability[] = [TOOLS_OBSERVE, TOOLS_TEST, TOOLS_EDIT_PATH];
    const { session, rec } = await start(createSettingsFixtureHost({ capabilities: granted }));
    session.enterTools?.(null);
    await flushMicrotasks();
    expect(rec.count('readPreferences')).toBe(0);
    expect(rec.count('readToolInventory')).toBe(1);
    expect(view(session).saved).toBe('unknown');
    expect(view(session).status).toBe('ready');
  });

  it('the dashboard capability set: no device scope, so the saved value is unknown (US3 AS8)', async () => {
    const { session } = await start(createSettingsFixtureHost({ capabilities: 'dashboard' }));
    session.enterTools?.('project-1');
    await flushMicrotasks();
    expect(view(session).saved).toBe('unknown');
    expect(view(session).inventory?.tools.every((row) => row.location === undefined)).toBe(true);
  });

  it('re-entry reads both again', async () => {
    const { session, rec } = await start(createSettingsFixtureHost());
    session.enterTools?.('project-1');
    await flushMicrotasks();
    session.leaveTools?.();
    session.enterTools?.('project-1');
    expect(view(session).status).toBe('loading');
    await flushMicrotasks();
    expect(rec.count('readToolInventory')).toBe(2);
    expect(rec.count('readPreferences')).toBe(2);
    expect(view(session).status).toBe('ready');
  });
});

describe('the view state (FR-035, FR-015)', () => {
  it('loading while the first inventory answer is held, then ready', async () => {
    const controllable = createControllableSettingsHost(createSettingsFixtureHost());
    const { session } = await start(controllable.host);
    controllable.hold('inventory');
    session.enterTools?.(null);
    await flushMicrotasks();
    expect(view(session).status).toBe('loading');
    expect(view(session).inventory).toBeNull();
    await released(controllable, 'inventory');
    await flushMicrotasks();
    expect(view(session).status).toBe('ready');
  });

  it('empty for an accepted inventory with scan state never', async () => {
    const { session } = await start(withInventory(createSettingsFixtureHost(), settingsFixtures['inventory-empty']));
    session.enterTools?.(null);
    await flushMicrotasks();
    expect(view(session).status).toBe('empty');
    expect(view(session).inventory?.tools).toEqual([]);
  });

  it.each(HOST_CODES)(
    'error with the read-inventory notice when the first inventory read fails with %s (FR-038)',
    async (code) => {
      const controllable = createControllableSettingsHost(createSettingsFixtureHost());
      controllable.failWith('inventory', code);
      const { session } = await start(controllable.host);
      session.enterTools?.(null);
      await flushMicrotasks();
      expect(view(session).status).toBe('error');
      expect(view(session).inventory).toBeNull();
      expect(view(session).notice).toEqual({ kind: 'read-inventory', code });
      expect(view(session).announcements).toEqual([]);
    },
  );

  it.each(HOST_CODES)('a later inventory read that fails with %s keeps the inventory shown and adds a notice, not announced', async (code) => {
    const controllable = createControllableSettingsHost(createSettingsFixtureHost());
    const { session } = await start(controllable.host);
    session.enterTools?.('project-1');
    await flushMicrotasks();
    const before = view(session).inventory;
    expect(before).not.toBeNull();
    controllable.failWith('inventory', code);
    session.projectChanged?.('project-2');
    await flushMicrotasks();
    expect(view(session).status).toBe('ready');
    expect(view(session).inventory).toEqual(before);
    expect(view(session).notice).toEqual({ kind: 'read-inventory', code });
    expect(view(session).rows).toEqual(EMPTY_ROWS);
    expect(view(session).announcements).toEqual([]);
  });

  it.each(HOST_CODES)('a snapshot read failure %s is a read-snapshot notice, not announced; the saved value stays unknown', async (code) => {
    const controllable = createControllableSettingsHost(createSettingsFixtureHost());
    controllable.failWith('snapshot', code);
    const { session } = await start(controllable.host);
    session.enterTools?.(null);
    await flushMicrotasks();
    expect(view(session).status).toBe('ready');
    expect(view(session).saved).toBe('unknown');
    expect(view(session).notice).toEqual({ kind: 'read-snapshot', code });
    expect(view(session).rows).toEqual(EMPTY_ROWS);
    expect(view(session).announcements).toEqual([]);
  });

  it.each(HOST_CODES)(
    'with view state error the notice stays the inventory error when the snapshot read then fails with %s (data-model "Session transitions")',
    async (code) => {
      // The inventory read is refused at once (its member is absent) and was issued first, so its error is shown before
      // the snapshot failure arrives; a snapshot answer the host makes is also held until then.
      const controllable = createControllableSettingsHost(createSettingsFixtureHost());
      controllable.failWith('inventory', 'not-available');
      controllable.failWith('snapshot', code);
      const holdable = code !== 'not-available';
      if (holdable) controllable.hold('snapshot');
      const { session, rec } = await start(controllable.host);
      session.enterTools?.(null);
      if (holdable) {
        await flushMicrotasks();
        expect(view(session).status).toBe('error');
        expect(view(session).notice).toEqual({ kind: 'read-inventory', code: 'not-available' });
        await released(controllable, 'snapshot');
      }
      await flushMicrotasks();
      expect(rec.count('readToolInventory')).toBe(0);
      expect(view(session).status).toBe('error');
      expect(view(session).notice).toEqual({ kind: 'read-inventory', code: 'not-available' });
      expect(view(session).saved).toBe('unknown');
      expect(view(session).announcements).toEqual([]);
    },
  );
});

describe('visit reset on enterTools (data-model "Session transitions")', () => {
  it('entry empties the announcements, every row and the notice, and restarts expandSeq; patchPending is kept', async () => {
    const controllable = createControllableSettingsHost(createSettingsFixtureHost());
    const { session } = await start(controllable.host);
    session.enterTools?.('project-1');
    session.toolsRoute?.(GIT);
    await flushMicrotasks();
    session.intent?.('studio-tools-rescan', RESCAN);
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    controllable.failWith('snapshot', 'host-failed');
    session.projectChanged?.('project-1b');
    await flushMicrotasks();
    controllable.failWith('snapshot', null);
    controllable.hold('apply');
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    const busy = view(session);
    expect(busy.announcements.length).toBeGreaterThan(0);
    expect(busy.rows[GIT].test).not.toBeNull();
    expect(busy.notice).not.toBeNull();
    expect(busy.expandSeq).toBeGreaterThan(0);
    expect(busy.patchPending).toBe(true);

    session.leaveTools?.();
    session.enterTools?.('project-1b');
    const entered = view(session);
    expect(entered.announcements).toEqual([]);
    expect(entered.rows).toEqual(EMPTY_ROWS);
    expect(entered.notice).toBeNull();
    expect(entered.expandSeq).toBe(0);
    expect(entered.status).toBe('loading');
    expect(entered.rescanPending).toBe(false);
    expect(entered.patchPending).toBe(true);
  });
});

describe('a project change while External tools is shown (FR-035, FR-036; edge case "the open project changes")', () => {
  it('clears accepted tests, pending tests and the pending rescan, and reads again under the new binding', async () => {
    const controllable = createControllableSettingsHost(createSettingsFixtureHost());
    const { session, rec } = await start(controllable.host);
    session.enterTools?.('project-1');
    await flushMicrotasks();
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    expect(view(session).rows[GIT].test).not.toBeNull();
    controllable.hold('test');
    controllable.hold('rescan');
    session.intent?.('studio-tool-test', testDetail(SPEC_KITTY, '/opt/spec-kitty'));
    session.intent?.('studio-tools-rescan', RESCAN);
    expect(view(session).rows[SPEC_KITTY].pending).toBe('test');
    expect(view(session).rescanPending).toBe(true);

    controllable.hold('inventory');
    const shownBefore = view(session).inventory;
    session.projectChanged?.('project-2');
    const changed = view(session);
    expect(changed.rows[GIT].test).toBeNull();
    expect(changed.rows[SPEC_KITTY].pending).toBeNull();
    expect(changed.rows[SPEC_KITTY].pendingCandidate).toBeNull();
    expect(changed.rescanPending).toBe(false);
    // The shown values stay until the new answers are accepted.
    expect(changed.inventory).toEqual(shownBefore);
    expect(changed.saved).toEqual(DESKTOP_SAVED);
    expect(rec.of('readToolInventory').at(-1)?.envelope.projectId).toBe('project-2');
    expect(rec.of('readPreferences').at(-1)?.envelope.projectId).toBe('project-2');
    expect(rec.count('readToolInventory')).toBe(2);
    expect(rec.count('readPreferences')).toBe(2);
  });

  it("an Apply of a location tested under the old project is refused; a new available test under the new project allows it (FR-018)", async () => {
    const { session, rec } = await start(createSettingsFixtureHost());
    session.enterTools?.('project-1');
    await flushMicrotasks();
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    expect(view(session).rows[GIT].test?.outcome).toEqual({ ok: true, observation: expect.objectContaining({ tool: GIT, availability: 'available' }) });
    session.projectChanged?.('project-2');
    await flushMicrotasks();
    const before = view(session);
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    expect(rec.count('applyPreferencesPatch')).toBe(0);
    expect(view(session)).toEqual(before);
    // Control: after a new available test of the same location under project-2, the same Apply is sent.
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    expect(rec.of('testTool').at(-1)?.envelope.projectId).toBe('project-2');
    expect(view(session).rows[GIT].test?.outcome).toEqual({ ok: true, observation: expect.objectContaining({ tool: GIT, availability: 'available' }) });
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    expect(rec.count('applyPreferencesPatch')).toBe(1);
    expect(view(session).rows[GIT].applied).toBe(1);
  });

  it('a pending browse continues across the change', async () => {
    const controllable = createControllableSettingsHost(createSettingsFixtureHost());
    const { session } = await start(controllable.host);
    session.enterTools?.('project-1');
    await flushMicrotasks();
    controllable.hold('browse');
    session.intent?.('studio-tool-browse', { schemaVersion: SCHEMA_VERSION, tool: GIT });
    session.projectChanged?.('project-2');
    expect(view(session).rows[GIT].pending).toBe('browse');
    await released(controllable, 'browse');
    await flushMicrotasks();
    expect(view(session).rows[GIT].pending).toBeNull();
    expect(view(session).rows[GIT].browsed?.location).toBe('/usr/local/bin/spec-kitty');
  });
});

describe('the newest issued inventory is shown (FR-036, US4 AS7)', () => {
  it('a rescan answer shows its inventory and announces rescan-done', async () => {
    const controllable = createControllableSettingsHost(createSettingsFixtureHost());
    const { session } = await start(controllable.host);
    session.enterTools?.(null);
    await flushMicrotasks();
    controllable.inventoryRows([GIT, SPEC_KITTY, MISSION_STATUS]);
    controllable.hold('rescan');
    session.intent?.('studio-tools-rescan', RESCAN);
    expect(view(session).rescanPending).toBe(true);
    await released(controllable, 'rescan');
    await flushMicrotasks();
    expect(view(session).rescanPending).toBe(false);
    expect(view(session).inventory?.tools.map((row) => row.tool)).toEqual([GIT, SPEC_KITTY, MISSION_STATUS]);
    expect(view(session).announcements.map((entry) => entry.key)).toEqual(['rescan-done']);
  });

  it('a rescan issued before the inventory now shown is ignored and not announced, though it ends its pending state', async () => {
    const controllable = createControllableSettingsHost(createSettingsFixtureHost());
    const { session } = await start(controllable.host);
    session.enterTools?.(null);
    await flushMicrotasks();
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    controllable.hold('rescan');
    session.intent?.('studio-tools-rescan', RESCAN);
    // An apply leads to the reads of FR-035: an inventory read issued after the rescan, answered first.
    controllable.inventoryRows([GIT, SPEC_KITTY, MISSION_STATUS]);
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    expect(view(session).inventory?.tools).toHaveLength(3);
    const announced = view(session).announcements.map((entry) => entry.key);
    controllable.inventoryRows(null);
    await released(controllable, 'rescan');
    await flushMicrotasks();
    expect(view(session).rescanPending).toBe(false);
    expect(view(session).inventory?.tools).toHaveLength(3);
    expect(view(session).announcements.map((entry) => entry.key)).toEqual(announced);
  });
});

describe('the route tool (FR-041)', () => {
  it('is applied on the first accepted inventory, then on each route change; later inventories change nothing', async () => {
    const controllable = createControllableSettingsHost(createSettingsFixtureHost());
    const { session } = await start(controllable.host);
    controllable.hold('inventory');
    session.enterTools?.(null);
    session.toolsRoute?.(SPECIFY);
    expect(view(session).expandTool).toBe(SPECIFY);
    expect(view(session).expandSeq).toBe(0);
    await released(controllable, 'inventory');
    await flushMicrotasks();
    expect(view(session).expandSeq).toBe(1);
    session.toolsRoute?.(GIT);
    expect(view(session).expandTool).toBe(GIT);
    expect(view(session).expandSeq).toBe(2);
    session.toolsRoute?.(null);
    expect(view(session).expandTool).toBeNull();
    expect(view(session).expandSeq).toBe(3);
    controllable.pass('rescan');
    session.intent?.('studio-tools-rescan', RESCAN);
    await flushMicrotasks();
    expect(view(session).expandSeq).toBe(3);
  });

  it('a route change before the first inventory moves the tool without applying it early', async () => {
    const controllable = createControllableSettingsHost(createSettingsFixtureHost());
    const { session } = await start(controllable.host);
    controllable.hold('inventory');
    session.enterTools?.(null);
    session.toolsRoute?.(SPECIFY);
    session.toolsRoute?.(GIT);
    expect(view(session).expandSeq).toBe(0);
    await released(controllable, 'inventory');
    await flushMicrotasks();
    expect(view(session).expandTool).toBe(GIT);
    expect(view(session).expandSeq).toBe(1);
  });

  it('a tool that is not a known tool expands nothing; re-entry starts again at 0', async () => {
    const { session } = await start(createSettingsFixtureHost());
    session.enterTools?.(null);
    session.toolsRoute?.('not-a-tool');
    await flushMicrotasks();
    expect(view(session).expandTool).toBeNull();
    expect(view(session).expandSeq).toBe(1);
    session.leaveTools?.();
    session.enterTools?.(null);
    session.toolsRoute?.(SPEC_KITTY);
    expect(view(session).expandSeq).toBe(0);
    await flushMicrotasks();
    expect(view(session).expandTool).toBe(SPEC_KITTY);
    expect(view(session).expandSeq).toBe(1);
  });
});

describe('announcements as data (FR-022)', () => {
  it('at most 16, oldest dropped, seq increasing across the mount; emptied on entry', async () => {
    const { session } = await start(createSettingsFixtureHost());
    session.enterTools?.(null);
    await flushMicrotasks();
    for (let i = 0; i < 20; i += 1) {
      session.intent?.('studio-tools-rescan', RESCAN);
      await flushMicrotasks();
    }
    const list = view(session).announcements;
    expect(list).toHaveLength(16);
    const seqs = list.map((entry) => entry.seq);
    expect(seqs).toEqual([...seqs].sort((a, b) => a - b));
    expect(new Set(seqs).size).toBe(16);
    expect((seqs.at(-1) ?? 0) - (seqs[0] ?? 0)).toBe(15);
    const last = seqs.at(-1) ?? 0;
    session.leaveTools?.();
    session.enterTools?.(null);
    expect(view(session).announcements).toEqual([]);
    await flushMicrotasks();
    session.intent?.('studio-tools-rescan', RESCAN);
    await flushMicrotasks();
    expect(view(session).announcements[0]?.seq).toBeGreaterThan(last);
  });

  it('test-not-available and test-automatic carry the test answer observation and no label; test-available names the tool', async () => {
    const { session } = await start(createSettingsFixtureHost());
    session.enterTools?.(null);
    await flushMicrotasks();
    session.intent?.('studio-tool-test', testDetail(SPECIFY, '/opt/specify'));
    await flushMicrotasks();
    session.intent?.('studio-tool-test', testDetail(GIT));
    await flushMicrotasks();
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    const specifyRow = view(session).inventory?.tools.find((row) => row.tool === SPECIFY);
    const gitRow = view(session).inventory?.tools.find((row) => row.tool === GIT);
    const [notAvailable, automatic, available] = view(session).announcements;
    expect(notAvailable).toEqual({ seq: expect.any(Number), key: 'test-not-available', tool: SPECIFY, observation: specifyRow });
    expect(automatic).toEqual({ seq: expect.any(Number), key: 'test-automatic', tool: GIT, observation: gitRow });
    expect(available).toEqual({ seq: expect.any(Number), key: 'test-available', tool: GIT });
  });
});

describe('the Diagnostics link (FR-016)', () => {
  it('true only with diagnostics.read and in-development sections', async () => {
    const cases: readonly [readonly Capability[] | 'desktop', boolean, boolean][] = [
      ['desktop', true, true],
      ['desktop', false, false],
      [[SETTINGS_READ, TOOLS_OBSERVE], true, false],
      [[TOOLS_OBSERVE, DIAGNOSTICS_READ], true, true],
    ];
    for (const [capabilities, inDevelopment, expected] of cases) {
      const { session } = await start(createSettingsFixtureHost({ capabilities }), { inDevelopment });
      session.enterTools?.(null);
      await flushMicrotasks();
      expect(view(session).diagnosticsLink, `${String(capabilities)} ${String(inDevelopment)}`).toBe(expected);
    }
  });
});
