// External tools intents in the settings session (029 T028; FR-018 shell check, FR-020, FR-021, FR-024, FR-040, FR-038
// placement; data-model RowState and ExternalToolsView.patchPending): every detail is decoded first with 030's decoder; a
// relative test candidate is refused as `invalid-value` (test) on the row with no host call, any other undecodable
// detail silently; capability and `offerAction` refusals (OQ-1 included) call no host and show nothing; a repeat of a
// pending request sends nothing; one device patch at a time; Apply only for the accepted available test of the exact
// candidate; row results are placed on the row and announced once.
import {
  CAPABILITIES,
  DECODE_CODES,
  SCHEMA_VERSION,
  TOOL_IDS,
  type Capability,
  type RequestEnvelope,
  type ToolObservation,
} from '@moes-media/mission-ui/src/contract/settings/index';
import { describe, expect, it } from 'vitest';
import type { ExternalToolsView } from '../../../mission-ui/src/logic/external-tools-types';
import { createControllableSettingsHost, type ControllableSettingsHost, type SettingsMember } from '../../src/client/settings-controllable';
import { createSettingsFixtureHost, settingsFixtures } from '../../src/client/settings-fixture';
import type { SettingsPort } from '../../src/controller/settings-port';
import type { ShellHost } from '../../src/core/host';
import { createSettingsSession } from '../../src/settings/session';
import { flushMicrotasks } from '../support/fake-scheduler';

const [, , , , , , TOOLS_EDIT_PATH] = CAPABILITIES;
const [GIT, SPEC_KITTY, MISSION_STATUS, SPECIFY] = TOOL_IDS;

type HostMember = 'readPreferences' | 'applyPreferencesPatch' | 'readToolInventory' | 'rescanTools' | 'testTool' | 'browseExecutable';
const HOST_MEMBERS: readonly HostMember[] = ['readPreferences', 'applyPreferencesPatch', 'readToolInventory', 'rescanTools', 'testTool', 'browseExecutable'];
/** The host members an intent can call (the reads are the visit's). */
const INTENT_MEMBERS: readonly HostMember[] = ['applyPreferencesPatch', 'rescanTools', 'testTool', 'browseExecutable'];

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
  /** The calls an intent made: everything but the reads. */
  intentCalls(): Call[];
}

/** `base` with every settings call recorded; presence follows `base` at call time. */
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
  return { host, calls, count: (member) => of(member).length, of, intentCalls: () => calls.filter((call) => INTENT_MEMBERS.includes(call.member)) };
}

interface Visit {
  readonly session: SettingsPort;
  readonly rec: Recorded;
  readonly controllable: ControllableSettingsHost;
}

/** The real session over a controllable fixture host (`capabilities` declared), in a visit whose reads are answered. */
async function visit(capabilities: 'desktop' | 'dashboard' | readonly Capability[] = 'desktop'): Promise<Visit> {
  const controllable = createControllableSettingsHost(createSettingsFixtureHost({ capabilities }));
  const rec = recorded(controllable.host);
  const session = createSettingsSession(rec.host);
  await flushMicrotasks();
  session.enterTools?.('project-1');
  await flushMicrotasks();
  return { session, rec, controllable };
}

function view(session: SettingsPort): ExternalToolsView {
  const current = session.toolsView?.();
  if (current === undefined) throw new Error('the session has no toolsView');
  return current;
}

const testDetail = (tool: string, location?: string): unknown => ({
  schemaVersion: SCHEMA_VERSION,
  tool,
  candidate: location === undefined ? { kind: 'automatic' } : { kind: 'custom', location },
});
const browseDetail = (tool: string): unknown => ({ schemaVersion: SCHEMA_VERSION, tool });
const applyDetail = (tool: string, location: string): unknown => ({ schemaVersion: SCHEMA_VERSION, scope: 'device', set: { [`tools.${tool}.customLocation`]: location } });
const resetDetail = (tool: string): unknown => ({ schemaVersion: SCHEMA_VERSION, scope: 'device', reset: [`tools.${tool}.customLocation`] });
const RESCAN = { schemaVersion: SCHEMA_VERSION };

/**
 * The failure codes a host can cause on every request kind (SC-009): `not-permitted` and `host-failed` (030's
 * `hostMayAnswer`), `not-available` (the member is absent) and `malformed-answer` (the answer does not decode). A patch
 * can also be answered with the validation codes; `cancelled` is browse's alone.
 */
const HOST_CODES = ['not-permitted', 'not-available', 'host-failed', 'malformed-answer'] as const;
const PATCH_CODES = [...HOST_CODES, ...DECODE_CODES] as const;

/** Runs `intent` and lets every answer arrive. */
async function fire(session: SettingsPort, name: Parameters<NonNullable<SettingsPort['intent']>>[0], detail: unknown): Promise<void> {
  session.intent?.(name, detail);
  await flushMicrotasks();
}

const rowOf = (session: SettingsPort, tool: string): ToolObservation | undefined => view(session).inventory?.tools.find((row) => row.tool === tool);


/** Releases a held call, asserting first that the session made it (so a missing call fails on an assertion). */
async function released(controllable: ControllableSettingsHost, member: SettingsMember, index = 0): Promise<void> {
  expect(controllable.held(member), `held ${member} calls`).toBeGreaterThan(index);
  await controllable.release(member, index);
}

describe('decode first (FR-020)', () => {
  it.each(['bin/git', './bin/git', 'git'])('a relative test candidate %s is invalid-value (test) on the row, with no host call', async (location) => {
    const { session, rec } = await visit();
    await fire(session, 'studio-tool-test', testDetail(GIT, location));
    expect(rec.intentCalls()).toEqual([]);
    const row = view(session).rows[GIT];
    expect(row.test).toEqual({ candidate: { kind: 'custom', location }, outcome: { ok: false, code: 'invalid-value' } });
    expect(row.failure).toEqual({ kind: 'test', code: 'invalid-value' });
    expect(row.pending).toBeNull();
    expect(view(session).announcements).toEqual([{ seq: expect.any(Number), key: 'test-failed', tool: GIT, code: 'invalid-value' }]);
  });

  it('any other undecodable detail is refused with no host call and nothing shown', async () => {
    const { session, rec } = await visit();
    const before = view(session);
    const refused: readonly [Parameters<NonNullable<SettingsPort['intent']>>[0], unknown][] = [
      ['studio-tool-test', { schemaVersion: SCHEMA_VERSION, tool: 'not-a-tool', candidate: { kind: 'automatic' } }],
      ['studio-tool-test', { tool: GIT, candidate: { kind: 'automatic' } }],
      ['studio-tool-test', { schemaVersion: SCHEMA_VERSION, tool: GIT, candidate: { kind: 'other' } }],
      ['studio-tool-test', { schemaVersion: SCHEMA_VERSION, tool: GIT, candidate: { kind: 'custom', location: 42 } }],
      ['studio-tool-test', { schemaVersion: SCHEMA_VERSION, tool: GIT, candidate: { kind: 'automatic' }, extra: true }],
      ['studio-tool-test', null],
      ['studio-tool-browse', { schemaVersion: SCHEMA_VERSION, tool: 'not-a-tool' }],
      ['studio-tool-browse', 'git'],
      ['studio-settings-patch', { schemaVersion: SCHEMA_VERSION, scope: 'device', projectId: 'p', set: { [`tools.${GIT}.customLocation`]: '/opt/git' } }],
      ['studio-settings-patch', { schemaVersion: SCHEMA_VERSION, scope: 'device', set: { [`tools.${GIT}.customLocation`]: 'relative/git' } }],
      ['studio-settings-patch', { schemaVersion: SCHEMA_VERSION, scope: 'device', set: { 'tools.nope.customLocation': '/opt/git' } }],
      ['studio-settings-patch', { schemaVersion: SCHEMA_VERSION, scope: 'device' }],
      ['studio-tools-rescan', { schemaVersion: SCHEMA_VERSION, extra: 1 }],
      ['studio-tools-rescan', undefined],
    ];
    expect(before.status).toBe('ready');
    for (const [name, detail] of refused) await fire(session, name, detail);
    expect(rec.intentCalls()).toEqual([]);
    expect(view(session)).toEqual(before);
    // Control: a detail that decodes is sent.
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    expect(rec.count('testTool')).toBe(1);
  });
});

describe('refusals without a host call (FR-024)', () => {
  it('the dashboard capability set refuses every mutating or probing intent and shows nothing', async () => {
    const { session, rec } = await visit('dashboard');
    const before = view(session);
    // The visit is loaded with the dashboard's capabilities: the refusals below are the session's.
    expect(before.status).toBe('ready');
    expect(before.inventory?.tools).toHaveLength(4);
    expect([...before.capabilities].sort()).toEqual(['diagnostics.read', 'settings.read', 'tools.observe']);
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    await fire(session, 'studio-tool-test', testDetail(GIT));
    await fire(session, 'studio-tool-browse', browseDetail(GIT));
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    await fire(session, 'studio-settings-patch', resetDetail(SPEC_KITTY));
    await fire(session, 'studio-tools-rescan', RESCAN);
    expect(rec.intentCalls()).toEqual([]);
    expect(view(session)).toEqual(before);
  });

  it("a row's permitted actions refuse what the row does not list", async () => {
    const { session, rec } = await visit();
    const before = view(session);
    // mission-status lists only open-diagnostics; git lists no reset-to-automatic; specify neither.
    await fire(session, 'studio-tool-test', testDetail(MISSION_STATUS, '/opt/mission-status'));
    await fire(session, 'studio-tool-browse', browseDetail(MISSION_STATUS));
    await fire(session, 'studio-settings-patch', resetDetail(GIT));
    await fire(session, 'studio-settings-patch', resetDetail(SPECIFY));
    expect(rec.intentCalls()).toEqual([]);
    expect(view(session)).toEqual(before);
    // Control: what a row lists is sent.
    await fire(session, 'studio-settings-patch', resetDetail(SPEC_KITTY));
    await fire(session, 'studio-tool-browse', browseDetail(GIT));
    expect(rec.count('applyPreferencesPatch')).toBe(1);
    expect(rec.count('browseExecutable')).toBe(1);
  });

  it('a tool the shown inventory has no row for is refused', async () => {
    const controllable = createControllableSettingsHost(createSettingsFixtureHost());
    controllable.inventoryRows([GIT, SPEC_KITTY, MISSION_STATUS]);
    const rec = recorded(controllable.host);
    const session = createSettingsSession(rec.host);
    await flushMicrotasks();
    session.enterTools?.(null);
    await flushMicrotasks();
    await fire(session, 'studio-tool-test', testDetail(SPECIFY, '/opt/specify'));
    await fire(session, 'studio-tool-browse', browseDetail(SPECIFY));
    expect(rec.intentCalls()).toEqual([]);
    // Control: a tool the inventory shows is sent.
    await fire(session, 'studio-tool-browse', browseDetail(GIT));
    expect(rec.count('browseExecutable')).toBe(1);
  });

  it('OQ-1: without tools.edit-path a location patch is refused, while Test still calls the host', async () => {
    // Every capability but tools.edit-path, and the desktop inventory's rows (their actions list set-custom-path and
    // reset-to-automatic) without locations, as a host without tools.edit-path must send them: so the refusal below is
    // the capability's, not the row's.
    const base = createSettingsFixtureHost({ capabilities: CAPABILITIES.filter((name) => name !== TOOLS_EDIT_PATH) });
    const desktopRows = structuredClone(settingsFixtures['inventory-desktop']) as { tools: Record<string, unknown>[] };
    for (const row of desktopRows.tools) delete row['location'];
    const rec = recorded({
      ...base,
      readToolInventory: (envelope) =>
        Promise.resolve({ schemaVersion: SCHEMA_VERSION, requestId: envelope.requestId, ...(envelope.projectId === undefined ? {} : { projectId: envelope.projectId }), outcome: { ok: true, value: desktopRows } } as never),
    });
    const session = createSettingsSession(rec.host);
    await flushMicrotasks();
    session.enterTools?.('project-1');
    await flushMicrotasks();
    expect(rowOf(session, SPEC_KITTY)?.actions).toContain('reset-to-automatic');
    expect(rowOf(session, GIT)?.actions).toContain('set-custom-path');
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    expect(rec.count('testTool')).toBe(1);
    const before = view(session);
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    await fire(session, 'studio-settings-patch', resetDetail(SPEC_KITTY));
    expect(rec.count('applyPreferencesPatch')).toBe(0);
    expect(view(session)).toEqual(before);
  });

  it('a patch that is not one location field of a known row is refused', async () => {
    const { session, rec } = await visit();
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    await fire(session, 'studio-settings-patch', { schemaVersion: SCHEMA_VERSION, scope: 'application', set: { 'appearance.theme': 'dark' } });
    await fire(session, 'studio-settings-patch', {
      schemaVersion: SCHEMA_VERSION,
      scope: 'device',
      set: { [`tools.${GIT}.customLocation`]: '/opt/git', [`tools.${SPEC_KITTY}.customLocation`]: '/opt/git' },
    });
    expect(rec.count('applyPreferencesPatch')).toBe(0);
    // Control: the one location field of the tested row is sent.
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    expect(rec.count('applyPreferencesPatch')).toBe(1);
  });

  it('nothing is sent outside a visit', async () => {
    const { session, rec } = await visit();
    await fire(session, 'studio-tools-rescan', RESCAN);
    expect(rec.count('rescanTools')).toBe(1);
    session.leaveTools?.();
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    await fire(session, 'studio-tools-rescan', RESCAN);
    expect(rec.intentCalls().map((call) => call.member)).toEqual(['rescanTools']);
  });
});

describe('repeats of a pending request (FR-021)', () => {
  it('Test of the same candidate sends one request; a new candidate supersedes it and its answer alone is applied', async () => {
    const { session, rec, controllable } = await visit();
    controllable.hold('test');
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/a'));
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/a'));
    expect(rec.count('testTool')).toBe(1);
    expect(rec.of('testTool')[0]?.request).toEqual({ tool: GIT, candidate: { kind: 'custom', location: '/opt/a' } });
    expect(view(session).rows[GIT].pending).toBe('test');
    expect(view(session).rows[GIT].pendingCandidate).toEqual({ kind: 'custom', location: '/opt/a' });
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/b'));
    expect(rec.count('testTool')).toBe(2);
    expect(view(session).rows[GIT].pendingCandidate).toEqual({ kind: 'custom', location: '/opt/b' });
    await released(controllable, 'test', 0);
    await flushMicrotasks();
    expect(view(session).rows[GIT].test).toBeNull();
    expect(view(session).rows[GIT].pending).toBe('test');
    expect(view(session).announcements).toEqual([]);
    await released(controllable, 'test', 0);
    await flushMicrotasks();
    expect(view(session).rows[GIT].pending).toBeNull();
    expect(view(session).rows[GIT].pendingCandidate).toBeNull();
    expect(view(session).rows[GIT].test?.candidate).toEqual({ kind: 'custom', location: '/opt/b' });
    expect(view(session).announcements).toHaveLength(1);
  });

  it('Browse and Rescan send one request while pending', async () => {
    const { session, rec, controllable } = await visit();
    controllable.hold('browse');
    controllable.hold('rescan');
    session.intent?.('studio-tool-browse', browseDetail(GIT));
    session.intent?.('studio-tool-browse', browseDetail(GIT));
    session.intent?.('studio-tools-rescan', RESCAN);
    session.intent?.('studio-tools-rescan', RESCAN);
    expect(rec.count('browseExecutable')).toBe(1);
    expect(rec.count('rescanTools')).toBe(1);
    expect(view(session).rows[GIT].pending).toBe('browse');
    expect(view(session).rescanPending).toBe(true);
  });
});

describe('one device patch at a time (FR-040)', () => {
  it('while a patch is pending no Apply or Reset on any row is sent; its success is placed and the reads follow', async () => {
    const { session, rec, controllable } = await visit();
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    controllable.hold('apply');
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/git'));
    expect(rec.count('applyPreferencesPatch')).toBe(1);
    expect(view(session).patchPending).toBe(true);
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/git'));
    session.intent?.('studio-settings-patch', resetDetail(SPEC_KITTY));
    expect(rec.count('applyPreferencesPatch')).toBe(1);
    const reads = rec.count('readToolInventory');
    await released(controllable, 'apply');
    await flushMicrotasks();
    expect(view(session).patchPending).toBe(false);
    expect(view(session).rows[GIT].applied).toBe(1);
    expect(view(session).announcements.at(-1)).toEqual({ seq: expect.any(Number), key: 'apply-done', tool: GIT });
    expect(rec.count('readToolInventory')).toBe(reads + 1);
    expect(rec.of('readPreferences').length).toBe(2);
    // The patch carries no project identity and is the detail as decoded.
    expect(rec.of('applyPreferencesPatch')[0]?.envelope).not.toHaveProperty('projectId');
    expect(rec.of('applyPreferencesPatch')[0]?.request).toEqual({ schemaVersion: SCHEMA_VERSION, scope: 'device', set: { [`tools.${GIT}.customLocation`]: '/opt/git' }, reset: [] });

    await fire(session, 'studio-settings-patch', resetDetail(SPEC_KITTY));
    expect(rec.count('applyPreferencesPatch')).toBe(2);
    expect(view(session).rows[SPEC_KITTY].resetToAutomatic).toBe(1);
    expect(view(session).announcements.at(-1)).toEqual({ seq: expect.any(Number), key: 'reset-done', tool: SPEC_KITTY });
  });
});

describe("the shell's Apply check (FR-018)", () => {
  it('no accepted test: refused, nothing shown', async () => {
    const { session, rec } = await visit();
    const before = view(session);
    expect(before.status).toBe('ready');
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    expect(rec.count('applyPreferencesPatch')).toBe(0);
    expect(view(session)).toEqual(before);
    // Control: after a successful test of the candidate it is sent.
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    expect(rec.count('applyPreferencesPatch')).toBe(1);
  });

  it('only the exact candidate of the accepted test', async () => {
    const { session, rec } = await visit();
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/other'));
    await fire(session, 'studio-settings-patch', applyDetail(SPEC_KITTY, '/opt/git'));
    expect(rec.count('applyPreferencesPatch')).toBe(0);
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    expect(rec.count('applyPreferencesPatch')).toBe(1);
  });

  it('a test answered with an observation that is not available, a failed test and an automatic test do not allow it', async () => {
    const { session, rec, controllable } = await visit();
    // specify answers its untested row.
    await fire(session, 'studio-tool-test', testDetail(SPECIFY, '/opt/specify'));
    await fire(session, 'studio-settings-patch', applyDetail(SPECIFY, '/opt/specify'));
    controllable.failWith('test', 'host-failed');
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    controllable.failWith('test', null);
    await fire(session, 'studio-tool-test', testDetail(SPEC_KITTY));
    await fire(session, 'studio-settings-patch', applyDetail(SPEC_KITTY, '/usr/local/bin/spec-kitty'));
    expect(rec.count('applyPreferencesPatch')).toBe(0);
    expect(rec.count('testTool')).toBe(3);
    // Control: a custom test answered available allows it.
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    expect(rec.count('applyPreferencesPatch')).toBe(1);
  });

  it('a newer test of the tool issued since the accepted one refuses it', async () => {
    const { session, rec, controllable } = await visit();
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    controllable.hold('test');
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/git2'));
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    expect(rec.count('applyPreferencesPatch')).toBe(0);
    // Control: once the newer test is answered available, its candidate is sent.
    await released(controllable, 'test');
    await flushMicrotasks();
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git2'));
    expect(rec.count('applyPreferencesPatch')).toBe(1);
  });

  it('a relative candidate refused by the decode is a newer failed test: the earlier accepted test no longer allows it', async () => {
    const { session, rec } = await visit();
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    await fire(session, 'studio-tool-test', testDetail(GIT, 'bin/git'));
    expect(rec.count('testTool')).toBe(1);
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    expect(rec.count('applyPreferencesPatch')).toBe(0);
    // Control: a new available test of the location allows it again.
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    expect(rec.count('applyPreferencesPatch')).toBe(1);
  });

  it('a successful apply uses up the accepted test: applying the same location again needs a new test', async () => {
    const { session, rec } = await visit();
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    expect(rec.count('applyPreferencesPatch')).toBe(1);
    expect(view(session).rows[GIT].applied).toBe(1);
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    expect(rec.count('applyPreferencesPatch')).toBe(1);
    // Control: after a new available test it is sent again.
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    expect(rec.count('applyPreferencesPatch')).toBe(2);
    expect(view(session).rows[GIT].applied).toBe(2);
  });

  it('a failed apply keeps the accepted test: the failure is on the row, announced once, and Apply can be sent again', async () => {
    const { session, rec, controllable } = await visit();
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    controllable.failWith('apply', 'host-failed');
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    expect(view(session).rows[GIT].failure).toEqual({ kind: 'apply', code: 'host-failed' });
    expect(view(session).rows[GIT].applied).toBe(0);
    expect(view(session).announcements.at(-1)).toEqual({ seq: expect.any(Number), key: 'apply-failed', tool: GIT, code: 'host-failed' });
    expect(view(session).announcements.filter((entry) => entry.key === 'apply-failed')).toHaveLength(1);
    controllable.failWith('apply', null);
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    expect(rec.count('applyPreferencesPatch')).toBe(2);
    expect(view(session).rows[GIT].applied).toBe(1);
  });
});

describe('row results placed on the row (FR-038 placement, SC-009)', () => {
  it.each(['not-permitted', 'not-available', 'host-failed', 'malformed-answer'] as const)('a test answered %s', async (code) => {
    const { session, controllable } = await visit();
    controllable.failWith('test', code);
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    const row = view(session).rows[GIT];
    expect(row.test).toEqual({ candidate: { kind: 'custom', location: '/opt/git' }, outcome: { ok: false, code } });
    expect(row.failure).toEqual({ kind: 'test', code });
    expect(row.pending).toBeNull();
    expect(view(session).notice).toBeNull();
    expect(view(session).announcements).toEqual([{ seq: expect.any(Number), key: 'test-failed', tool: GIT, code }]);
  });

  it('a successful test with an available observation', async () => {
    const { session } = await visit();
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    const row = view(session).rows[GIT];
    expect(row.test).toEqual({ candidate: { kind: 'custom', location: '/opt/git' }, outcome: { ok: true, observation: rowOf(session, GIT) } });
    expect(row.failure).toBeNull();
  });

  it('a browse: success becomes browsed with a new seq; cancelled shows and announces nothing; a failure is on the row', async () => {
    const { session, controllable } = await visit();
    await fire(session, 'studio-tool-browse', browseDetail(GIT));
    const first = view(session).rows[GIT].browsed;
    expect(first).toEqual({ seq: expect.any(Number), location: '/usr/local/bin/spec-kitty' });
    expect(view(session).announcements).toEqual([]);
    await fire(session, 'studio-tool-browse', browseDetail(GIT));
    expect(view(session).rows[GIT].browsed?.seq).toBeGreaterThan(first?.seq ?? Number.POSITIVE_INFINITY);
    const before = view(session);
    controllable.failWith('browse', 'cancelled');
    await fire(session, 'studio-tool-browse', browseDetail(GIT));
    expect(view(session)).toEqual(before);
    controllable.failWith('browse', 'not-permitted');
    await fire(session, 'studio-tool-browse', browseDetail(GIT));
    expect(view(session).rows[GIT].failure).toEqual({ kind: 'browse', code: 'not-permitted' });
    expect(view(session).rows[GIT].browsed).toEqual(before.rows[GIT].browsed);
    expect(view(session).announcements).toEqual([{ seq: expect.any(Number), key: 'browse-failed', tool: GIT, code: 'not-permitted' }]);
  });

  it('apply invalid-value and other patch codes; a reset failure', async () => {
    const { session, controllable } = await visit();
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    for (const code of DECODE_CODES) {
      controllable.failWith('apply', code);
      await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
      expect(view(session).rows[GIT].failure, code).toEqual({ kind: 'apply', code });
    }
    controllable.failWith('reset', 'not-available');
    await fire(session, 'studio-settings-patch', resetDetail(SPEC_KITTY));
    expect(view(session).rows[SPEC_KITTY].failure).toEqual({ kind: 'reset', code: 'not-available' });
    expect(view(session).announcements.at(-1)).toEqual({ seq: expect.any(Number), key: 'reset-failed', tool: SPEC_KITTY, code: 'not-available' });
  });

  it('a rescan failure is a screen notice and announced', async () => {
    const { session, controllable } = await visit();
    const inventory = view(session).inventory;
    controllable.failWith('rescan', 'host-failed');
    await fire(session, 'studio-tools-rescan', RESCAN);
    expect(view(session).notice).toEqual({ kind: 'rescan', code: 'host-failed' });
    expect(view(session).inventory).toEqual(inventory);
    expect(view(session).rescanPending).toBe(false);
    expect(view(session).announcements).toEqual([{ seq: expect.any(Number), key: 'rescan-failed', code: 'host-failed' }]);
  });
});

describe('every code a host can cause, per request kind (FR-038 placement, FR-022, SC-009)', () => {
  it.each(HOST_CODES)('a browse answered %s: on the row, announced once, browsed unchanged, no notice', async (code) => {
    const { session, controllable } = await visit();
    controllable.failWith('browse', code);
    await fire(session, 'studio-tool-browse', browseDetail(GIT));
    const row = view(session).rows[GIT];
    expect(row.failure).toEqual({ kind: 'browse', code });
    expect(row.pending).toBeNull();
    expect(row.browsed).toBeNull();
    expect(row.test).toBeNull();
    expect(view(session).notice).toBeNull();
    expect(view(session).announcements).toEqual([{ seq: expect.any(Number), key: 'browse-failed', tool: GIT, code }]);
  });

  it.each(PATCH_CODES)('an apply answered %s: on the row, announced once, not applied, no reads, no notice', async (code) => {
    const { session, rec, controllable } = await visit();
    await fire(session, 'studio-tool-test', testDetail(GIT, '/opt/git'));
    const tested = view(session).rows[GIT].test;
    const reads = rec.count('readToolInventory');
    controllable.failWith('apply', code);
    await fire(session, 'studio-settings-patch', applyDetail(GIT, '/opt/git'));
    const row = view(session).rows[GIT];
    expect(row.failure).toEqual({ kind: 'apply', code });
    expect(row.applied).toBe(0);
    expect(row.test).toEqual(tested);
    expect(view(session).patchPending).toBe(false);
    expect(view(session).notice).toBeNull();
    expect(rec.count('readToolInventory')).toBe(reads);
    expect(view(session).announcements.slice(1)).toEqual([{ seq: expect.any(Number), key: 'apply-failed', tool: GIT, code }]);
  });

  it.each(PATCH_CODES)('a reset answered %s: on the row, announced once, not reset, no reads, no notice', async (code) => {
    const { session, rec, controllable } = await visit();
    const reads = rec.count('readToolInventory');
    controllable.failWith('reset', code);
    await fire(session, 'studio-settings-patch', resetDetail(SPEC_KITTY));
    const row = view(session).rows[SPEC_KITTY];
    expect(row.failure).toEqual({ kind: 'reset', code });
    expect(row.resetToAutomatic).toBe(0);
    expect(view(session).patchPending).toBe(false);
    expect(view(session).notice).toBeNull();
    expect(rec.count('readToolInventory')).toBe(reads);
    expect(view(session).announcements).toEqual([{ seq: expect.any(Number), key: 'reset-failed', tool: SPEC_KITTY, code }]);
  });

  it.each(HOST_CODES)('a rescan answered %s: a rescan notice, announced once, the inventory kept, no row failure', async (code) => {
    const { session, controllable } = await visit();
    const before = view(session);
    controllable.failWith('rescan', code);
    await fire(session, 'studio-tools-rescan', RESCAN);
    expect(view(session).notice).toEqual({ kind: 'rescan', code });
    expect(view(session).status).toBe('ready');
    expect(view(session).inventory).toEqual(before.inventory);
    expect(view(session).rows).toEqual(before.rows);
    expect(view(session).rescanPending).toBe(false);
    expect(view(session).announcements).toEqual([{ seq: expect.any(Number), key: 'rescan-failed', code }]);
  });
});

describe('decodeDiagnostics (FR-039)', () => {
  it("decodes with 030's decoder: a tool, no tool, or null", async () => {
    const { session } = await visit();
    expect(session.decodeDiagnostics?.({ schemaVersion: SCHEMA_VERSION, tool: GIT })).toEqual({ tool: GIT });
    expect(session.decodeDiagnostics?.({ schemaVersion: SCHEMA_VERSION })).toEqual({});
    expect(session.decodeDiagnostics?.({ schemaVersion: SCHEMA_VERSION, tool: 'not-a-tool' })).toBeNull();
    expect(session.decodeDiagnostics?.({ schemaVersion: SCHEMA_VERSION, tool: GIT, extra: 1 })).toBeNull();
    expect(session.decodeDiagnostics?.('git')).toBeNull();
  });
});
