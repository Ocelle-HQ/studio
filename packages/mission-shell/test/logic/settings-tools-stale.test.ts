// Late, superseded and after-visit answers in the External tools session (029 T029; research R8; FR-020, FR-022, FR-035,
// SPEC-3-05; SC-005 session cases; data-model RowState.browsed): every request is issued and accepted through the mount's
// late-result helper (030's createLateResults) under the subjects of src/settings/subjects.ts. A superseded answer or one
// for a project no longer open is dropped and changes nothing; an answer whose visit ended is settled by the helper but
// changes nothing shown and adds no announcement, except that a settled device patch clears patchPending.
import {
  SCHEMA_VERSION,
  SCOPES,
  SUBJECT_NAMES,
  TOOL_IDS,
  type RequestEnvelope,
} from '@moes-media/mission-ui/src/contract/settings/index';
import { describe, expect, it } from 'vitest';
import type { ExternalToolsView } from '../../../mission-ui/src/logic/external-tools-types';
import { createControllableSettingsHost, type ControllableSettingsHost, type SettingsMember } from '../../src/client/settings-controllable';
import { createSettingsFixtureHost } from '../../src/client/settings-fixture';
import type { SettingsPort } from '../../src/controller/settings-port';
import type { ShellHost } from '../../src/core/host';
import { createLateResults, type LateResults, type ProjectBinding } from '../../src/core/late-results';
import { createSettingsSession } from '../../src/settings/session';
import {
  DEVICE_PATCH_SUBJECT,
  INVENTORY_SUBJECT,
  RESCAN_SUBJECT,
  SNAPSHOT_SUBJECT,
  browseSubject,
  testSubject,
} from '../../src/settings/subjects';
import { flushMicrotasks } from '../support/fake-scheduler';

const [GIT, SPEC_KITTY, , SPECIFY] = TOOL_IDS;
const [, DEVICE] = SCOPES;

interface Issued {
  readonly subject: string;
  readonly binding: ProjectBinding;
}

interface Accepted {
  readonly subject: string;
  readonly accepted: boolean;
}

/** 030's late-result helper with every issue and accept recorded. */
function spiedLate(): { readonly late: LateResults; readonly issued: Issued[]; readonly accepted: Accepted[] } {
  const inner = createLateResults();
  const issued: Issued[] = [];
  const accepted: Accepted[] = [];
  return {
    issued,
    accepted,
    late: {
      issue(subject, binding) {
        issued.push({ subject, binding });
        return inner.issue(subject, binding);
      },
      accept(subject, result, currentProject) {
        const answer = inner.accept(subject, result, currentProject);
        accepted.push({ subject, accepted: answer });
        return answer;
      },
    },
  };
}

interface Visit {
  readonly session: SettingsPort;
  readonly controllable: ControllableSettingsHost;
  readonly issued: Issued[];
  readonly accepted: Accepted[];
  readonly calls: { member: string; envelope: RequestEnvelope }[];
}

/** The real session on a controllable fixture host, with the spied helper, in a visit whose reads are answered. */
async function visit(): Promise<Visit> {
  const controllable = createControllableSettingsHost(createSettingsFixtureHost());
  const calls: { member: string; envelope: RequestEnvelope }[] = [];
  const host: ShellHost = {};
  Object.defineProperty(host, 'capabilities', { enumerable: true, get: () => controllable.host.capabilities });
  for (const member of ['readPreferences', 'applyPreferencesPatch', 'readToolInventory', 'rescanTools', 'testTool', 'browseExecutable'] as const) {
    Object.defineProperty(host, member, {
      enumerable: true,
      get: () => {
        const call = controllable.host[member] as ((...args: unknown[]) => unknown) | undefined;
        if (call === undefined) return undefined;
        return (...args: unknown[]) => {
          calls.push({ member, envelope: args[0] as RequestEnvelope });
          return call(...args);
        };
      },
    });
  }
  const spy = spiedLate();
  const session = createSettingsSession(host, { late: spy.late });
  await flushMicrotasks();
  session.enterTools?.('project-1');
  await flushMicrotasks();
  return { session, controllable, issued: spy.issued, accepted: spy.accepted, calls };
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
const RESCAN = { schemaVersion: SCHEMA_VERSION };
const count = (calls: Visit['calls'], member: string): number => calls.filter((call) => call.member === member).length;


/** Releases a held call, asserting first that the session made it (so a missing call fails on an assertion). */
async function released(controllable: ControllableSettingsHost, member: SettingsMember, index = 0): Promise<void> {
  expect(controllable.held(member), `held ${member} calls`).toBeGreaterThan(index);
  await controllable.release(member, index);
}

describe('the subjects (research R8)', () => {
  it("are 030's subject names with their target, from the constants", () => {
    const [SETTINGS_READ, TOOLS_OBSERVE, PATCH, TEST, BROWSE, RESCAN_NAME] = SUBJECT_NAMES;
    expect(SNAPSHOT_SUBJECT).toBe(SETTINGS_READ);
    expect(INVENTORY_SUBJECT).toBe(TOOLS_OBSERVE);
    expect(RESCAN_SUBJECT).toBe(RESCAN_NAME);
    expect(DEVICE_PATCH_SUBJECT).toBe(`${PATCH}:${DEVICE}`);
    expect(testSubject(GIT)).toBe(`${TEST}:${GIT}`);
    expect(browseSubject(SPECIFY)).toBe(`${BROWSE}:${SPECIFY}`);
    expect([SNAPSHOT_SUBJECT, INVENTORY_SUBJECT, RESCAN_SUBJECT, DEVICE_PATCH_SUBJECT]).toEqual(['settings.read', 'tools.observe', 'studio-tools-rescan', 'studio-settings-patch:device']);
    expect(testSubject(SPEC_KITTY)).toBe('studio-tool-test:spec-kitty');
  });

  it('every request is issued under its subject; project-bound ones with the binding, browse and patch with none', async () => {
    const { session, issued } = await visit();
    expect(issued).toEqual([
      { subject: INVENTORY_SUBJECT, binding: { projectBound: true, projectId: 'project-1' } },
      { subject: SNAPSHOT_SUBJECT, binding: { projectBound: true, projectId: 'project-1' } },
    ]);
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    session.intent?.('studio-tool-browse', browseDetail(GIT));
    session.intent?.('studio-tools-rescan', RESCAN);
    await flushMicrotasks();
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    expect(issued.slice(2, 6)).toEqual([
      { subject: testSubject(GIT), binding: { projectBound: true, projectId: 'project-1' } },
      { subject: browseSubject(GIT), binding: { projectBound: false } },
      { subject: RESCAN_SUBJECT, binding: { projectBound: true, projectId: 'project-1' } },
      { subject: DEVICE_PATCH_SUBJECT, binding: { projectBound: false } },
    ]);
  });
});

describe('superseded answers (SC-005: stale A answer)', () => {
  it("A's late answer after a test of B is dropped by the helper and changes nothing; B's answer is applied", async () => {
    const { session, controllable, accepted } = await visit();
    controllable.hold('test');
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/a'));
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/b'));
    const before = view(session);
    await released(controllable, 'test', 0);
    await flushMicrotasks();
    expect(accepted.at(-1)).toEqual({ subject: testSubject(GIT), accepted: false });
    expect(view(session)).toEqual(before);
    await released(controllable, 'test', 0);
    await flushMicrotasks();
    expect(accepted.at(-1)).toEqual({ subject: testSubject(GIT), accepted: true });
    expect(view(session).rows[GIT].test?.candidate).toEqual({ kind: 'custom', location: '/opt/b' });
    expect(view(session).announcements).toHaveLength(1);
  });
});

describe('Apply in the SC-005 session cases (FR-018)', () => {
  it('test pending: no patch', async () => {
    const { session, controllable, calls } = await visit();
    controllable.hold('test');
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/a'));
    expect(count(calls, 'testTool')).toBe(1);
    expect(view(session).rows[GIT].pending).toBe('test');
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/a'));
    await flushMicrotasks();
    expect(count(calls, 'applyPreferencesPatch')).toBe(0);
  });

  it('test failed, or answered with an observation that is not available: no patch', async () => {
    const { session, controllable, calls } = await visit();
    controllable.failWith('test', 'not-permitted');
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/a'));
    await flushMicrotasks();
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/a'));
    controllable.failWith('test', null);
    session.intent?.('studio-tool-test', testDetail(SPECIFY, '/opt/s'));
    await flushMicrotasks();
    session.intent?.('studio-settings-patch', applyDetail(SPECIFY, '/opt/s'));
    await flushMicrotasks();
    expect(count(calls, 'applyPreferencesPatch')).toBe(0);
    expect(view(session).rows[GIT].failure).toEqual({ kind: 'test', code: 'not-permitted' });
    expect(view(session).rows[SPECIFY].test?.outcome).toEqual({ ok: true, observation: view(session).inventory?.tools.find((row) => row.tool === SPECIFY) });
  });

  it('patch pending: no second patch', async () => {
    const { session, controllable, calls } = await visit();
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/a'));
    await flushMicrotasks();
    controllable.hold('apply');
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/a'));
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/a'));
    await flushMicrotasks();
    expect(count(calls, 'applyPreferencesPatch')).toBe(1);
  });

  it('A to B with a newer test issued: A refused; once B is answered available, B alone is sent', async () => {
    const { session, controllable, calls } = await visit();
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/a'));
    await flushMicrotasks();
    controllable.hold('test');
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/b'));
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/a'));
    await flushMicrotasks();
    expect(count(calls, 'applyPreferencesPatch')).toBe(0);
    await released(controllable, 'test');
    await flushMicrotasks();
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/a'));
    await flushMicrotasks();
    expect(count(calls, 'applyPreferencesPatch')).toBe(0);
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/b'));
    await flushMicrotasks();
    expect(count(calls, 'applyPreferencesPatch')).toBe(1);
  });
});

describe('answers after their visit ended (SPEC-3-05, FR-022)', () => {
  it('a test answer is settled but changes nothing shown and is not announced', async () => {
    const { session, controllable, accepted } = await visit();
    controllable.hold('test');
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/git'));
    session.leaveTools?.();
    const before = view(session);
    await released(controllable, 'test');
    await flushMicrotasks();
    expect(accepted.at(-1)).toEqual({ subject: testSubject(GIT), accepted: true });
    expect(view(session)).toEqual(before);
  });

  it('an inventory answer is settled but shows nothing', async () => {
    const { session, controllable, accepted } = await visit();
    session.leaveTools?.();
    controllable.hold('inventory');
    session.enterTools?.('project-1');
    session.leaveTools?.();
    const before = view(session);
    await released(controllable, 'inventory');
    await flushMicrotasks();
    expect(accepted.filter((entry) => entry.subject === INVENTORY_SUBJECT).at(-1)).toEqual({ subject: INVENTORY_SUBJECT, accepted: true });
    expect(view(session)).toEqual(before);
    expect(view(session).inventory).toBeNull();
  });

  it("a device patch answer clears patchPending only: no counter, no announcement, no reads", async () => {
    const { session, controllable, calls } = await visit();
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    controllable.hold('apply');
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/git'));
    session.leaveTools?.();
    const before = view(session);
    const reads = count(calls, 'readToolInventory');
    await released(controllable, 'apply');
    await flushMicrotasks();
    expect(view(session)).toEqual({ ...before, patchPending: false });
    expect(count(calls, 'readToolInventory')).toBe(reads);
  });

  it('a patch pending across visits blocks the next visit until it settles, which then changes no row', async () => {
    const { session, controllable, calls } = await visit();
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    controllable.hold('apply');
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/git'));
    session.leaveTools?.();
    session.enterTools?.('project-1');
    await flushMicrotasks();
    expect(view(session).patchPending).toBe(true);
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    session.intent?.('studio-settings-patch', applyDetail(GIT, '/opt/git'));
    await flushMicrotasks();
    expect(count(calls, 'applyPreferencesPatch')).toBe(1);
    const announced = view(session).announcements;
    await released(controllable, 'apply');
    await flushMicrotasks();
    expect(view(session).patchPending).toBe(false);
    expect(view(session).rows[GIT].applied).toBe(0);
    expect(view(session).announcements).toEqual(announced);
  });

  it("a previous visit's test answer arriving in the next visit changes nothing", async () => {
    const { session, controllable } = await visit();
    controllable.hold('test');
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/git'));
    session.leaveTools?.();
    session.enterTools?.('project-1');
    await flushMicrotasks();
    const before = view(session);
    await released(controllable, 'test');
    await flushMicrotasks();
    expect(view(session)).toEqual(before);
    expect(view(session).rows[GIT].test).toBeNull();
  });
});

describe('answers for a project no longer open', () => {
  it('a test issued under the old binding is dropped after projectChanged', async () => {
    const { session, controllable, accepted } = await visit();
    controllable.hold('test');
    session.intent?.('studio-tool-test', testDetail(GIT, '/opt/git'));
    session.projectChanged?.('project-2');
    await flushMicrotasks();
    const before = view(session);
    await released(controllable, 'test');
    await flushMicrotasks();
    expect(accepted.filter((entry) => entry.subject === testSubject(GIT)).at(-1)).toEqual({ subject: testSubject(GIT), accepted: false });
    expect(view(session)).toEqual(before);
  });
});

describe('browsed sequencing (data-model RowState.browsed)', () => {
  it('each accepted browse has a greater seq, across rows and visits; a cancelled browse keeps the last one', async () => {
    const { session, controllable } = await visit();
    session.intent?.('studio-tool-browse', browseDetail(GIT));
    await flushMicrotasks();
    const first = view(session).rows[GIT].browsed?.seq ?? 0;
    expect(first).toBeGreaterThan(0);
    session.intent?.('studio-tool-browse', browseDetail(SPEC_KITTY));
    await flushMicrotasks();
    const second = view(session).rows[SPEC_KITTY].browsed?.seq ?? 0;
    expect(second).toBeGreaterThan(first);
    controllable.failWith('browse', 'cancelled');
    session.intent?.('studio-tool-browse', browseDetail(GIT));
    await flushMicrotasks();
    expect(view(session).rows[GIT].browsed?.seq).toBe(first);
    controllable.failWith('browse', null);
    session.leaveTools?.();
    session.enterTools?.('project-1');
    await flushMicrotasks();
    expect(view(session).rows[GIT].browsed).toBeNull();
    session.intent?.('studio-tool-browse', browseDetail(GIT));
    await flushMicrotasks();
    expect(view(session).rows[GIT].browsed?.seq).toBeGreaterThan(second);
  });

  it('a browse answer after its visit is not shown', async () => {
    const { session, controllable } = await visit();
    controllable.hold('browse');
    session.intent?.('studio-tool-browse', browseDetail(GIT));
    session.leaveTools?.();
    session.enterTools?.('project-1');
    await flushMicrotasks();
    await released(controllable, 'browse');
    await flushMicrotasks();
    expect(view(session).rows[GIT].browsed).toBeNull();
    expect(view(session).rows[GIT].pending).toBeNull();
  });
});
