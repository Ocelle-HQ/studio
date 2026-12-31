// The guarded settings entry points (contracts/studio/settings/README.md § Entry points and failures; mission 030 plan
// D8, D12; FR-009, FR-010, FR-028 to FR-030; US2 scenarios 1 to 4, US5 scenarios 3, 4, 6, 8, 10 to 13) and the fixture
// host of the testing entry (FR-011). Fixture inputs are read from contracts/studio/settings/fixtures (found from
// import.meta.url; tests may read files, the no-I/O gate covers src only). No process, network or clock.
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import {
  CAPABILITIES,
  decodeInventory,
  decodeObservation,
  decodeSnapshot,
} from '@moes-media/mission-ui/src/contract/settings/index';
import type {
  Capability,
  CapabilitySet,
  PatchDetail,
  RequestEnvelope,
  SettingsResult,
  ToolInventory,
  ToolObservation,
} from '@moes-media/mission-ui/src/contract/settings/index';
import type { ShellHost } from '../../src/core/host';
import {
  safeApplyPreferencesPatch,
  safeBrowseExecutable,
  safeCapabilities,
  safeReadPreferences,
  safeReadToolInventory,
  safeRescanTools,
  safeTestTool,
} from '../../src/settings/host-settings';
import { createSettingsFixtureHost, settingsFixtures } from '../../src/client/settings-fixture';

const FIXTURES = new URL('../../../../contracts/studio/settings/fixtures/', import.meta.url);

/** The `input` of a fixture file. */
function fixtureInput(name: string): unknown {
  const fixture = JSON.parse(readFileSync(new URL(`${name}.json`, FIXTURES), 'utf8')) as { input: unknown };
  return fixture.input;
}

const DESKTOP: readonly Capability[] = CAPABILITIES;
const DASHBOARD: readonly Capability[] = ['settings.read', 'tools.observe', 'diagnostics.read'];
const caps = (names: readonly Capability[]): CapabilitySet => new Set(names);
const without = (name: Capability, names: readonly Capability[] = DESKTOP): CapabilitySet => caps(names.filter((n) => n !== name));

const P1 = 'project-example-1';
const P2 = 'project-example-2';
const PROJECT_ENVELOPE: RequestEnvelope = { requestId: 'r1', projectId: P1 };
const NONE_ENVELOPE: RequestEnvelope = { requestId: 'r1' };

/** A host answer: the echoed envelope and an outcome. */
function result(envelope: RequestEnvelope, outcome: unknown): unknown {
  return { schemaVersion: 1, ...envelope, outcome };
}

/** A host member's spy type: any arguments (recorded in `mock.calls`), any answer. */
type MemberSpy = (...args: unknown[]) => Promise<never>;

/** The member returns `value` whatever its type (the host is untrusted). */
const answering = (value: unknown) => vi.fn<MemberSpy>(() => Promise.resolve(value as never));
const throwing = () =>
  vi.fn<MemberSpy>(() => {
    throw new Error('host throws');
  });
const rejecting = () => vi.fn<MemberSpy>(() => Promise.reject(new Error('host rejects')));

// ---- Silence: no console method is called and no unhandled rejection reaches the Node setup file -----------------

let unhandled: unknown[] = [];
const onUnhandled = (reason: unknown): void => {
  unhandled.push(reason);
};
const consoleSpies: [string, MockInstance][] = [];

beforeEach(() => {
  unhandled = [];
  process.on('unhandledRejection', onUnhandled);
  for (const name of Object.keys(console) as (keyof Console)[]) {
    // Every console method; `Console` is the constructor, not a method.
    if (typeof console[name] === 'function' && name !== 'Console') consoleSpies.push([name, vi.spyOn(console, name as 'log')]);
  }
  expect(consoleSpies.map(([name]) => name)).toEqual(expect.arrayContaining(['log', 'info', 'warn', 'error', 'debug', 'trace']));
});

afterEach(async () => {
  // Let any stray rejection reach the process before the check.
  await new Promise((resolve) => setImmediate(resolve));
  await new Promise((resolve) => setImmediate(resolve));
  process.off('unhandledRejection', onUnhandled);
  const called = consoleSpies.filter(([, spy]) => spy.mock.calls.length > 0).map(([name]) => name);
  consoleSpies.splice(0).forEach(([, spy]) => spy.mockRestore());
  expect(called, 'no console method was called').toEqual([]);
  expect(unhandled, 'no unhandled rejection').toEqual([]);
});

const sorted = (set: CapabilitySet): string[] => [...set].sort();

// ---- T026: capabilities (US2 scenarios 1 to 4; FR-009, FR-010) --------------------------------------------------

describe('host settings › capabilities', () => {
  it('US2-1: an absent member resolves to the empty set', async () => {
    const set = await safeCapabilities({});
    expect(set).toBeInstanceOf(Set);
    expect(sorted(set)).toEqual([]);
  });

  it('US2-2: a member that throws synchronously resolves to the empty set', async () => {
    const capabilities = throwing();
    expect(sorted(await safeCapabilities({ capabilities }))).toEqual([]);
    expect(capabilities).toHaveBeenCalledTimes(1);
  });

  it('US2-2: a member that rejects resolves to the empty set', async () => {
    const capabilities = rejecting();
    expect(sorted(await safeCapabilities({ capabilities }))).toEqual([]);
    expect(capabilities).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['null', null],
    ['an array', ['settings.read']],
    ['a string', 'settings.read'],
    ['schemaVersion 2', fixtureInput('capabilities-schema-version-2')],
    ['an unknown key', fixtureInput('capabilities-unknown-key')],
    ['a non-string label', fixtureInput('capabilities-host-label-not-string')],
    ['undefined', undefined],
  ])('US2-2: a value that does not decode (%s) resolves to the empty set', async (_name, value) => {
    expect(sorted(await safeCapabilities({ capabilities: answering(value) }))).toEqual([]);
    expect(sorted(await safeCapabilities({ capabilities: () => value as never }))).toEqual([]);
  });

  it.each([
    ['desktop', [...DESKTOP]],
    ['dashboard', [...DASHBOARD]],
    ['no-capabilities', []],
  ])('each fixture set: %s resolves to its decoded set (sync and async)', async (name, expected) => {
    const document = fixtureInput(name);
    expect(sorted(await safeCapabilities({ capabilities: () => document as never }))).toEqual([...expected].sort());
    expect(sorted(await safeCapabilities({ capabilities: answering(document) }))).toEqual([...expected].sort());
  });

  it('US2-4: the dashboard set grants reading only', async () => {
    const set = await safeCapabilities({ capabilities: answering(fixtureInput('dashboard')) });
    for (const name of ['settings.write', 'tools.test', 'tools.browse', 'tools.edit-path', 'tools.scan'] as const) {
      expect(set.has(name), name).toBe(false);
    }
  });

  it('US2-3: unknown names are dropped and known names kept', async () => {
    const set = await safeCapabilities({ capabilities: answering(fixtureInput('capabilities-unknown-name')) });
    expect(sorted(set).length).toBeGreaterThan(0);
    expect(sorted(set).every((name) => (CAPABILITIES as readonly string[]).includes(name))).toBe(true);
  });

  it('FR-009: capabilities-host-label resolves to its names, with no hostLabel key', async () => {
    const set = await safeCapabilities({ capabilities: answering(fixtureInput('capabilities-host-label')) });
    expect(sorted(set)).toEqual(['settings.read', 'tools.observe', 'tools.test']);
    expect(set).toBeInstanceOf(Set);
    expect('hostLabel' in set).toBe(false);
    expect(Object.keys(set)).toEqual([]);
  });
});

// ---- T027: entry-point order (contract § Entry points and failures) --------------------------------------------

type Member = 'readPreferences' | 'applyPreferencesPatch' | 'readToolInventory' | 'testTool' | 'browseExecutable' | 'rescanTools';

interface EntryCase {
  readonly name: string;
  readonly member: Member;
  readonly capability: Capability;
  readonly envelope: RequestEnvelope;
  /** The extra argument the entry point takes, and the one the host receives. */
  readonly argument?: unknown;
  readonly hostArgument?: unknown;
  /** A valid success answer's outcome value (absent for apply), and the outcome the entry point answers. */
  readonly value?: unknown;
  readonly outcome: unknown;
  readonly call: (host: ShellHost, capabilities: CapabilitySet) => Promise<SettingsResult<unknown>>;
}

const SNAPSHOT = fixtureInput('snapshot-desktop');
const INVENTORY = fixtureInput('inventory-desktop');
const decodedInventory = decodeInventory(INVENTORY);
if (!decodedInventory.ok) throw new Error('inventory-desktop must decode');
const GIT_ROW: ToolObservation | undefined = decodedInventory.value.tools.find((row) => row.tool === 'git');
const decodedSnapshot = decodeSnapshot(SNAPSHOT);
if (!decodedSnapshot.ok) throw new Error('snapshot-desktop must decode');
const THEME_DETAIL = fixtureInput('intent-patch-theme') as PatchDetail;
const TEST_REQUEST = { tool: 'git', candidate: { kind: 'automatic' } } as const;
const BROWSE_REQUEST = { tool: 'spec-kitty' } as const;
const BROWSE_VALUE = { location: '/usr/local/bin/spec-kitty' };

const ENTRY_CASES: EntryCase[] = [
  {
    name: 'safeReadPreferences',
    member: 'readPreferences',
    capability: 'settings.read',
    envelope: PROJECT_ENVELOPE,
    value: SNAPSHOT,
    outcome: { ok: true, value: decodedSnapshot.value },
    call: (host, capabilities) => safeReadPreferences(host, capabilities, PROJECT_ENVELOPE),
  },
  {
    name: 'safeApplyPreferencesPatch',
    member: 'applyPreferencesPatch',
    capability: 'settings.write',
    envelope: PROJECT_ENVELOPE,
    argument: THEME_DETAIL,
    hostArgument: { schemaVersion: 1, scope: 'application', set: { 'appearance.theme': 'light' }, reset: [] },
    outcome: { ok: true },
    call: (host, capabilities) => safeApplyPreferencesPatch(host, capabilities, PROJECT_ENVELOPE, THEME_DETAIL),
  },
  {
    name: 'safeReadToolInventory',
    member: 'readToolInventory',
    capability: 'tools.observe',
    envelope: PROJECT_ENVELOPE,
    value: INVENTORY,
    outcome: { ok: true, value: decodedInventory.value },
    call: (host, capabilities) => safeReadToolInventory(host, capabilities, PROJECT_ENVELOPE),
  },
  {
    name: 'safeTestTool',
    member: 'testTool',
    capability: 'tools.test',
    envelope: PROJECT_ENVELOPE,
    argument: TEST_REQUEST,
    hostArgument: TEST_REQUEST,
    value: GIT_ROW,
    outcome: { ok: true, value: GIT_ROW },
    call: (host, capabilities) => safeTestTool(host, capabilities, PROJECT_ENVELOPE, TEST_REQUEST),
  },
  {
    name: 'safeBrowseExecutable',
    member: 'browseExecutable',
    capability: 'tools.browse',
    envelope: NONE_ENVELOPE,
    argument: BROWSE_REQUEST,
    hostArgument: BROWSE_REQUEST,
    value: BROWSE_VALUE,
    outcome: { ok: true, value: BROWSE_VALUE },
    call: (host, capabilities) => safeBrowseExecutable(host, capabilities, NONE_ENVELOPE, BROWSE_REQUEST),
  },
  {
    name: 'safeRescanTools',
    member: 'rescanTools',
    capability: 'tools.scan',
    envelope: PROJECT_ENVELOPE,
    value: INVENTORY,
    outcome: { ok: true, value: decodedInventory.value },
    call: (host, capabilities) => safeRescanTools(host, capabilities, PROJECT_ENVELOPE),
  },
];

const ALL_MEMBERS: Member[] = ['readPreferences', 'applyPreferencesPatch', 'readToolInventory', 'testTool', 'browseExecutable', 'rescanTools'];

/** A host whose every settings member is a spy answering a malformed value, with `member` replaced. */
function hostWith(member: Member | undefined, implementation: ReturnType<typeof vi.fn> | undefined) {
  const spies = Object.fromEntries(ALL_MEMBERS.map((name) => [name, answering({})])) as Record<Member, ReturnType<typeof vi.fn>>;
  const capabilities = answering(fixtureInput('desktop'));
  const host: Record<string, unknown> = { ...spies, capabilities };
  if (member !== undefined) {
    if (implementation === undefined) delete host[member];
    else host[member] = implementation;
  }
  const others = [...ALL_MEMBERS.filter((name) => name !== member).map((name) => spies[name]), capabilities];
  return { host: host as ShellHost, others };
}

/** The successful answer of an entry case, echoing its envelope. */
const successAnswer = (entry: EntryCase): unknown =>
  result(entry.envelope, entry.value === undefined ? { ok: true } : { ok: true, value: entry.value });

/** What the entry point answers for `outcome`: the issued envelope and the outcome. */
const expected = (entry: EntryCase, outcome: unknown): unknown => ({ schemaVersion: 1, ...entry.envelope, outcome });

describe.each(ENTRY_CASES)('host settings › entry-point order: $name', (entry) => {
  it('1: without its capability → capability-missing, and the host is not called', async () => {
    const member = answering(successAnswer(entry));
    const { host, others } = hostWith(entry.member, member);
    const answer = await entry.call(host, without(entry.capability));
    expect(answer).toStrictEqual(expected(entry, { ok: false, code: 'capability-missing' }));
    expect(member).not.toHaveBeenCalled();
    for (const other of others) expect(other).not.toHaveBeenCalled();
  });

  it('1 before 2: without its capability and without the member → capability-missing', async () => {
    const { host } = hostWith(entry.member, undefined);
    expect(await entry.call(host, caps([]))).toStrictEqual(expected(entry, { ok: false, code: 'capability-missing' }));
  });

  it('2: an absent member → not-available, and nothing is called', async () => {
    const { host, others } = hostWith(entry.member, undefined);
    expect(await entry.call(host, caps(DESKTOP))).toStrictEqual(expected(entry, { ok: false, code: 'not-available' }));
    for (const other of others) expect(other).not.toHaveBeenCalled();
  });

  it('5: a member that throws → host-failed', async () => {
    const member = throwing();
    const { host } = hostWith(entry.member, member);
    expect(await entry.call(host, caps(DESKTOP))).toStrictEqual(expected(entry, { ok: false, code: 'host-failed' }));
    expect(member).toHaveBeenCalledTimes(1);
  });

  it('5: a member that rejects → host-failed', async () => {
    const member = rejecting();
    const { host } = hostWith(entry.member, member);
    expect(await entry.call(host, caps(DESKTOP))).toStrictEqual(expected(entry, { ok: false, code: 'host-failed' }));
    expect(member).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['an answer that does not decode', () => ({})],
    ['null', () => null],
    ['an echo mismatch', (e: EntryCase) => result({ ...e.envelope, requestId: 'r-other' }, { ok: true })],
    ['a shell code from the host', (e: EntryCase) => result(e.envelope, { ok: false, code: 'stale' })],
  ])('6: %s → malformed-answer (the validator)', async (_name, make) => {
    const member = answering(make(entry));
    const { host } = hostWith(entry.member, member);
    expect(await entry.call(host, caps(DESKTOP))).toStrictEqual(expected(entry, { ok: false, code: 'malformed-answer' }));
    expect(member).toHaveBeenCalledTimes(1);
  });

  it('6: a success with the wrong value presence → malformed-answer', async () => {
    const wrong = entry.value === undefined ? { ok: true, value: {} } : { ok: true };
    const { host } = hostWith(entry.member, answering(result(entry.envelope, wrong)));
    expect(await entry.call(host, caps(DESKTOP))).toStrictEqual(expected(entry, { ok: false, code: 'malformed-answer' }));
  });

  it('7: otherwise the host outcome: a success, with the envelope (and request) passed to the host', async () => {
    const member = answering(successAnswer(entry));
    const { host } = hostWith(entry.member, member);
    const answer = await entry.call(host, caps(DESKTOP));
    expect(answer).toEqual(expected(entry, entry.outcome));
    expect(member).toHaveBeenCalledTimes(1);
    const args = member.mock.calls[0] ?? [];
    expect(args[0]).toEqual(entry.envelope);
    if (entry.hostArgument === undefined) expect(args).toHaveLength(1);
    else expect(args[1]).toEqual(entry.hostArgument);
  });

  it('7: otherwise the host outcome: a host code it may send (not-permitted) passes through', async () => {
    const { host } = hostWith(entry.member, answering(result(entry.envelope, { ok: false, code: 'not-permitted' })));
    expect(await entry.call(host, caps(DESKTOP))).toStrictEqual(expected(entry, { ok: false, code: 'not-permitted' }));
  });

  it('the answer echoes the issued envelope, never the host’s projectId', async () => {
    const { host } = hostWith(entry.member, answering(successAnswer(entry)));
    const answer = await entry.call(host, caps(DESKTOP));
    expect(answer.requestId).toBe(entry.envelope.requestId);
    expect('projectId' in answer).toBe(entry.envelope.projectId !== undefined);
  });
});

describe('host settings › entry-point order: specific host codes', () => {
  it('browse may answer cancelled; read may not', async () => {
    const browse = { browseExecutable: answering(result(NONE_ENVELOPE, { ok: false, code: 'cancelled' })) };
    expect((await safeBrowseExecutable(browse, caps(DESKTOP), NONE_ENVELOPE, BROWSE_REQUEST)).outcome).toEqual({ ok: false, code: 'cancelled' });
    const read = { readPreferences: answering(result(PROJECT_ENVELOPE, { ok: false, code: 'cancelled' })) };
    expect((await safeReadPreferences(read, caps(DESKTOP), PROJECT_ENVELOPE)).outcome).toEqual({ ok: false, code: 'malformed-answer' });
  });

  it('testTool: an observation of another tool → malformed-answer (the request reaches the validator)', async () => {
    const other = decodedInventory.ok ? decodedInventory.value.tools.find((row) => row.tool === 'spec-kitty') : undefined;
    const host = { testTool: answering(result(PROJECT_ENVELOPE, { ok: true, value: other })) };
    expect((await safeTestTool(host, caps(DESKTOP), PROJECT_ENVELOPE, TEST_REQUEST)).outcome).toEqual({ ok: false, code: 'malformed-answer' });
  });

  it('US5-11: without tools.edit-path, a snapshot with device or an inventory row with location → malformed-answer', async () => {
    const noEditPath = without('tools.edit-path');
    const read = { readPreferences: answering(result(PROJECT_ENVELOPE, { ok: true, value: SNAPSHOT })) };
    expect((await safeReadPreferences(read, noEditPath, PROJECT_ENVELOPE)).outcome).toEqual({ ok: false, code: 'malformed-answer' });
    const inventory = { readToolInventory: answering(result(PROJECT_ENVELOPE, { ok: true, value: INVENTORY })) };
    expect((await safeReadToolInventory(inventory, noEditPath, PROJECT_ENVELOPE)).outcome).toEqual({ ok: false, code: 'malformed-answer' });
  });

  it('US5-4: a sync throw, a rejection and a non-decoding answer each answer, never throw', async () => {
    await expect(safeReadToolInventory({ readToolInventory: throwing() }, caps(DESKTOP), PROJECT_ENVELOPE)).resolves.toBeDefined();
    await expect(safeReadToolInventory({ readToolInventory: rejecting() }, caps(DESKTOP), PROJECT_ENVELOPE)).resolves.toBeDefined();
    await expect(safeReadToolInventory({ readToolInventory: answering(42) }, caps(DESKTOP), PROJECT_ENVELOPE)).resolves.toBeDefined();
  });
});

// ---- T027: apply (plan D8 steps 3 and 4; US5 scenarios 8, 12, 13) -----------------------------------------------

const ok = (envelope: RequestEnvelope): unknown => result(envelope, { ok: true });

/** Apply `detail` with a spy host answering success; returns the answer and the spy. */
async function apply(detail: unknown, envelope: RequestEnvelope, capabilities: CapabilitySet = caps(DESKTOP)) {
  const member = answering(ok(envelope));
  const answer = await safeApplyPreferencesPatch({ applyPreferencesPatch: member }, capabilities, envelope, detail as PatchDetail);
  return { answer, member, patch: member.mock.calls[0]?.[1] };
}

describe('host settings › apply', () => {
  it('US5-12: a project-scope detail gets projectId from the envelope (P2), and the host receives the filled patch', async () => {
    const envelope = { requestId: 'r7', projectId: P2 };
    const { answer, member, patch } = await apply({ schemaVersion: 1, scope: 'project', set: { provider: 'spec-kitty' } }, envelope);
    expect(answer).toStrictEqual({ schemaVersion: 1, requestId: 'r7', projectId: P2, outcome: { ok: true } });
    expect(member).toHaveBeenCalledTimes(1);
    expect(member.mock.calls[0]?.[0]).toEqual(envelope);
    expect(patch).toStrictEqual({ schemaVersion: 1, scope: 'project', projectId: P2, set: { provider: 'spec-kitty' }, reset: [] });
  });

  it('a detail with projectId → malformed-patch, and the host is not called', async () => {
    const { answer, member } = await apply(fixtureInput('intent-patch-with-project-id'), PROJECT_ENVELOPE);
    expect(answer.outcome).toEqual({ ok: false, code: 'malformed-patch' });
    expect(member).not.toHaveBeenCalled();
    const stamped = await apply({ schemaVersion: 1, scope: 'project', projectId: P1, set: { provider: 'spec-kitty' } }, { requestId: 'r2', projectId: P2 });
    expect(stamped.answer.outcome).toEqual({ ok: false, code: 'malformed-patch' });
    expect(stamped.member).not.toHaveBeenCalled();
  });

  it.each([
    ['a project-scope patch with no project open', { schemaVersion: 1, scope: 'project', set: { provider: 'spec-kitty' } }, NONE_ENVELOPE, 'invalid-scope'],
    ['a device field under project', { schemaVersion: 1, scope: 'project', set: { 'tools.git.customLocation': '/usr/bin/git' } }, PROJECT_ENVELOPE, 'invalid-scope'],
    ['an unknown scope', { schemaVersion: 1, scope: 'workspace', set: { 'appearance.theme': 'dark' } }, NONE_ENVELOPE, 'invalid-scope'],
    ['an unknown tool', { schemaVersion: 1, scope: 'device', set: { 'tools.svn.customLocation': '/usr/bin/svn' } }, NONE_ENVELOPE, 'unknown-tool'],
    ['an unknown field', { schemaVersion: 1, scope: 'device', set: { 'tools.git.arguments': '--version' } }, NONE_ENVELOPE, 'unknown-field'],
    ['a relative location', { schemaVersion: 1, scope: 'device', set: { 'tools.git.customLocation': 'bin/git' } }, NONE_ENVELOPE, 'invalid-value'],
    ['an empty patch', { schemaVersion: 1, scope: 'application' }, NONE_ENVELOPE, 'malformed-patch'],
    ['not an object', 'appearance.theme=dark', NONE_ENVELOPE, 'malformed-patch'],
  ])('an invalid patch (%s) answers its FR-024 code without calling the host', async (_name, detail, envelope, code) => {
    const { answer, member } = await apply(detail, envelope);
    expect(answer).toStrictEqual({ schemaVersion: 1, ...envelope, outcome: { ok: false, code } });
    expect(member).not.toHaveBeenCalled();
  });

  it('US5-8: with a project open, an application-scope detail reaches the host without projectId and is not invalid-scope', async () => {
    const { answer, member, patch } = await apply(THEME_DETAIL, PROJECT_ENVELOPE);
    expect(answer.outcome).toEqual({ ok: true });
    expect(member).toHaveBeenCalledTimes(1);
    expect(patch).toStrictEqual({ schemaVersion: 1, scope: 'application', set: { 'appearance.theme': 'light' }, reset: [] });
  });

  it('a device-scope detail reaches the host without projectId while a project is open', async () => {
    const { answer, patch } = await apply(fixtureInput('patch-location-posix'), PROJECT_ENVELOPE);
    expect(answer.outcome).toEqual({ ok: true });
    expect(patch).not.toHaveProperty('projectId');
  });
});

describe('host settings › apply location capability (operator OQ-1, plan D8 step 4)', () => {
  const writeOnly = caps(['settings.read', 'settings.write']);
  const SET_LOCATION = { schemaVersion: 1, scope: 'device', set: { 'tools.git.customLocation': '/usr/bin/git' } };
  const RESET_LOCATION = { schemaVersion: 1, scope: 'device', reset: ['tools.spec-kitty.customLocation'] };

  it('US5-13: settings.write without tools.edit-path: a patch that sets a customLocation → capability-missing, not called', async () => {
    const { answer, member } = await apply(SET_LOCATION, NONE_ENVELOPE, writeOnly);
    expect(answer).toStrictEqual({ schemaVersion: 1, requestId: 'r1', outcome: { ok: false, code: 'capability-missing' } });
    expect(member).not.toHaveBeenCalled();
  });

  it('US5-13: settings.write without tools.edit-path: a patch that resets a customLocation → capability-missing, not called', async () => {
    const { answer, member } = await apply(RESET_LOCATION, NONE_ENVELOPE, writeOnly);
    expect(answer.outcome).toEqual({ ok: false, code: 'capability-missing' });
    expect(member).not.toHaveBeenCalled();
  });

  it('control: with the same capabilities a theme patch reaches the host', async () => {
    const { answer, member } = await apply(THEME_DETAIL, NONE_ENVELOPE, writeOnly);
    expect(answer.outcome).toEqual({ ok: true });
    expect(member).toHaveBeenCalledTimes(1);
  });

  it('control: with tools.edit-path added the location patches reach the host', async () => {
    const withEditPath = caps(['settings.read', 'settings.write', 'tools.edit-path']);
    for (const detail of [SET_LOCATION, RESET_LOCATION]) {
      const { answer, member } = await apply(detail, NONE_ENVELOPE, withEditPath);
      expect(answer.outcome).toEqual({ ok: true });
      expect(member).toHaveBeenCalledTimes(1);
    }
  });

  it('step 3 before step 4: an invalid location patch without tools.edit-path answers its FR-024 code', async () => {
    const { answer, member } = await apply({ schemaVersion: 1, scope: 'device', set: { 'tools.git.customLocation': 'git' } }, NONE_ENVELOPE, writeOnly);
    expect(answer.outcome).toEqual({ ok: false, code: 'invalid-value' });
    expect(member).not.toHaveBeenCalled();
  });

  it('step 4 before the host: no member is not-available only after the location check passes', async () => {
    // Step 2 (member presence) comes before step 4: an absent member is not-available even for a location patch.
    const answer = await safeApplyPreferencesPatch({}, writeOnly, NONE_ENVELOPE, SET_LOCATION as unknown as PatchDetail);
    expect(answer.outcome).toEqual({ ok: false, code: 'not-available' });
  });
});

// ---- T027: createSettingsFixtureHost with each capability set (FR-011; US5 scenario 10) -------------------------

/** Runs every entry point through the guarded path against `host`, with `capabilities` as the shell's resolved set. */
async function runAll(host: ShellHost, capabilities: CapabilitySet, envelope: RequestEnvelope = PROJECT_ENVELOPE) {
  const browseEnvelope = { requestId: `${envelope.requestId}-browse` };
  return {
    readPreferences: await safeReadPreferences(host, capabilities, envelope),
    applyPreferencesPatch: await safeApplyPreferencesPatch(host, capabilities, envelope, THEME_DETAIL),
    applyLocation: await safeApplyPreferencesPatch(host, capabilities, envelope, fixtureInput('patch-location-posix') as PatchDetail),
    readToolInventory: await safeReadToolInventory(host, capabilities, envelope),
    testTool: await safeTestTool(host, capabilities, envelope, TEST_REQUEST),
    browseExecutable: await safeBrowseExecutable(host, capabilities, browseEnvelope, BROWSE_REQUEST),
    rescanTools: await safeRescanTools(host, capabilities, envelope),
  };
}

const codes = (answers: Record<string, SettingsResult<unknown>>): Record<string, string> =>
  Object.fromEntries(Object.entries(answers).map(([name, answer]) => [name, answer.outcome.ok ? 'ok' : answer.outcome.code]));

describe('host settings › createSettingsFixtureHost', () => {
  it('desktop (the default): every entry point succeeds with fixture values', async () => {
    for (const host of [createSettingsFixtureHost(), createSettingsFixtureHost({ capabilities: 'desktop' })]) {
      const set = await safeCapabilities(host);
      expect(sorted(set)).toEqual([...DESKTOP].sort());
      const answers = await runAll(host, set);
      expect(codes(answers)).toEqual({
        readPreferences: 'ok',
        applyPreferencesPatch: 'ok',
        applyLocation: 'ok',
        readToolInventory: 'ok',
        testTool: 'ok',
        browseExecutable: 'ok',
        rescanTools: 'ok',
      });
      const snapshot = answers.readPreferences.outcome.ok ? answers.readPreferences.outcome.value : undefined;
      expect(snapshot?.project?.projectId).toBe(P1);
      expect(snapshot?.device).toBeDefined();
      const inventory = answers.readToolInventory.outcome.ok ? answers.readToolInventory.outcome.value : undefined;
      expect(inventory).toEqual(decodedInventory.ok ? decodedInventory.value : undefined);
      const observation = answers.testTool.outcome.ok ? answers.testTool.outcome.value : undefined;
      expect(observation?.tool).toBe('git');
      const browse = answers.browseExecutable.outcome.ok ? answers.browseExecutable.outcome.value : undefined;
      expect(browse).toEqual(BROWSE_VALUE);
    }
  });

  it('desktop: the snapshot follows the envelope binding (none: no project)', async () => {
    const host = createSettingsFixtureHost({ capabilities: 'desktop' });
    const answer = await safeReadPreferences(host, caps(DESKTOP), NONE_ENVELOPE);
    expect(answer.outcome.ok).toBe(true);
    expect(answer.outcome.ok ? answer.outcome.value?.project : 'failed').toBeUndefined();
    const other = await safeReadPreferences(host, caps(DESKTOP), { requestId: 'r9', projectId: P2 });
    expect(other.outcome.ok ? other.outcome.value?.project?.projectId : 'failed').toBe(P2);
  });

  it('dashboard: reads succeed without device or locations; everything else is capability-missing', async () => {
    const host = createSettingsFixtureHost({ capabilities: 'dashboard' });
    const set = await safeCapabilities(host);
    expect(sorted(set)).toEqual([...DASHBOARD].sort());
    const answers = await runAll(host, set);
    expect(codes(answers)).toEqual({
      readPreferences: 'ok',
      applyPreferencesPatch: 'capability-missing',
      applyLocation: 'capability-missing',
      readToolInventory: 'ok',
      testTool: 'capability-missing',
      browseExecutable: 'capability-missing',
      rescanTools: 'capability-missing',
    });
    const snapshot = answers.readPreferences.outcome.ok ? answers.readPreferences.outcome.value : undefined;
    expect(snapshot?.device).toBeUndefined();
    const inventory = answers.readToolInventory.outcome.ok ? (answers.readToolInventory.outcome.value as ToolInventory) : undefined;
    expect(inventory?.tools.length).toBeGreaterThan(0);
    expect(inventory?.tools.every((row) => row.location === undefined)).toBe(true);
  });

  it('no-capabilities: the empty set, and every entry point is capability-missing', async () => {
    const host = createSettingsFixtureHost({ capabilities: 'no-capabilities' });
    const set = await safeCapabilities(host);
    expect(sorted(set)).toEqual([]);
    const answers = await runAll(host, set);
    expect(Object.values(codes(answers))).toEqual(Array(7).fill('capability-missing'));
  });

  it('capabilities-host-label: the names only, with no hostLabel in the resolved set', async () => {
    const host = createSettingsFixtureHost({ capabilities: 'capabilities-host-label' });
    const set = await safeCapabilities(host);
    expect(sorted(set)).toEqual(['settings.read', 'tools.observe', 'tools.test']);
    expect('hostLabel' in set).toBe(false);
  });

  it('any list of names (FR-011)', async () => {
    const host = createSettingsFixtureHost({ capabilities: ['tools.observe', 'tools.scan'] });
    const set = await safeCapabilities(host);
    expect(sorted(set)).toEqual(['tools.observe', 'tools.scan']);
    const answers = await runAll(host, set);
    expect(codes(answers)).toEqual({
      readPreferences: 'capability-missing',
      applyPreferencesPatch: 'capability-missing',
      applyLocation: 'capability-missing',
      readToolInventory: 'ok',
      testTool: 'capability-missing',
      browseExecutable: 'capability-missing',
      rescanTools: 'ok',
    });
  });

  it('US5-10: the fixture host itself refuses what its declared capabilities do not grant (not-permitted)', async () => {
    // The shell's check is advisory: called with the desktop set, the dashboard host still refuses (FR-030).
    const host = createSettingsFixtureHost({ capabilities: 'dashboard' });
    const answers = await runAll(host, caps(DESKTOP));
    expect(codes(answers)).toEqual({
      readPreferences: 'ok',
      applyPreferencesPatch: 'not-permitted',
      applyLocation: 'not-permitted',
      readToolInventory: 'ok',
      testTool: 'not-permitted',
      browseExecutable: 'not-permitted',
      rescanTools: 'not-permitted',
    });
  });

  it('FR-030: a host with settings.write but not tools.edit-path refuses a location patch and stores a theme patch', async () => {
    const host = createSettingsFixtureHost({ capabilities: ['settings.read', 'settings.write'] });
    const answers = await runAll(host, caps(DESKTOP));
    expect(answers.applyPreferencesPatch.outcome).toEqual({ ok: true });
    expect(answers.applyLocation.outcome).toEqual({ ok: false, code: 'not-permitted' });
    // Without tools.edit-path the host omits the device member, so the snapshot passes the validator.
    expect(answers.readPreferences.outcome.ok).toBe(true);
  });

  it('settingsFixtures publishes the named examples by their input documents', () => {
    for (const name of ['desktop', 'dashboard', 'no-capabilities', 'inventory-desktop', 'degraded', 'optional-only', 'totals', 'snapshot-desktop'] as const) {
      expect(settingsFixtures[name], name).toEqual(fixtureInput(name));
    }
    const observation = decodeObservation(settingsFixtures['observation-untested']);
    expect(observation.ok).toBe(true);
  });
});
