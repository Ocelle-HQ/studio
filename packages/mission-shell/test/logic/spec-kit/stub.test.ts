// The Spec Kit stub (018 contracts/client-port.md § Stub and § Tests; FR-012, FR-012a; US2 scenarios 1, 2 and 6 to 8).
// The oracles are the generated JSON of contracts/fixtures and literals written here, never the stub's own data.
import { describe, expect, it } from 'vitest';
import { createSeqTracker, type SpecKitChange, type SpecKitReadOp } from '../../../src/client/spec-kit/port';
import { createSpecKitStub, type SpecKitSituation, type SpecKitStub, type SpecKitStubOptions } from '../../../src/client/spec-kit/stub';
import { SPEC_KIT_DOCUMENT_TEXT_CAP } from '../../../src/contract/spec-kit.generated';
import { flushMicrotasks } from '../../support/fake-scheduler';
import { createValidator, loadChanges, loadFixtures, loadRoutes, read, valueOf, type FixtureRead, type FlatParams } from './support';

const fixtures = loadFixtures();
const changes = loadChanges();
const routes = loadRoutes();
const validate = createValidator();

/** The situations, from the fixtures JSON. */
const SITUATIONS = Object.keys(fixtures.situations) as SpecKitSituation[];
/** The reads and the 404 reads, from the routes JSON (the oracle, not the port's lists). */
const READS = routes.routes.filter((r) => r.kind === 'read').map((r) => r.operationId as SpecKitReadOp);
const NOT_FOUND_READS = routes.routes.filter((r) => r.refusals.NotFound?.includes(404)).map((r) => r.operationId as SpecKitReadOp);
const responseSchema = (op: SpecKitReadOp): string => routes.routes.find((r) => r.operationId === op)?.responseSchema ?? `no route ${op}`;

// The base situation of the change script and its features (literals of contracts/client-port.md § Scripted sequence).
const BASE = 'tasks-in-progress';
const F = '002-backup-report';
const OTHER = '001-log-rotation';
const G = '003-pantry-stock';
const F_RESEARCH = 'specs/002-backup-report/research.md';
const G_SPEC = 'specs/003-pantry-stock/spec.md';

/** The first read of `op` in the base situation: its flat params. */
const baseParams = (op: SpecKitReadOp): FlatParams => {
  const found = fixtures.situations[BASE]?.find((r) => r.op === op);
  if (!found) throw new Error(`the base situation has no ${op} read`);
  return found.params;
};

const failOn = (op: SpecKitReadOp, failure: unknown): SpecKitStubOptions => ({ fail: { [op]: failure } as NonNullable<SpecKitStubOptions['fail']> });

const seqOf = (c: SpecKitChange): number | undefined => ('seq' in c ? c.seq : undefined);

/** The checked tasks of a Tasks document. */
function checkedTasks(doc: unknown): number {
  const groups = (doc as { groups?: { tasks: { checked: boolean }[] }[] }).groups ?? [];
  return groups.flatMap((g) => g.tasks).filter((t) => t.checked).length;
}

/** The summary of feature `id` in a FeatureList document. */
function summaryOf(doc: unknown, id: string): unknown {
  return (doc as { features: { id: string }[] }).features.find((f) => f.id === id);
}

const subscribed = (stub: SpecKitStub): SpecKitChange[] => {
  const events: SpecKitChange[] = [];
  stub.subscribe((c) => events.push(c));
  return events;
};

describe('every read validates against its schema, over every situation (US2 scenario 1, SC-002)', () => {
  it('has situations to serve', () => {
    expect(SITUATIONS).toContain(BASE);
    expect(SITUATIONS.length).toBeGreaterThanOrEqual(6);
  });

  it.each(SITUATIONS)('situation %s: each fixture read answers its document, valid against the response schema', async (situation) => {
    const reads: FixtureRead[] = fixtures.situations[situation] ?? [];
    expect(reads.length).toBeGreaterThan(0);
    const stub = createSpecKitStub({ fixture: situation });
    const problems: string[] = [];
    for (const r of reads) {
      const result = await read(stub, r.op, r.params);
      if (!result.ok) {
        problems.push(`${r.op} ${JSON.stringify(r.params)}: ${JSON.stringify(result)}`);
        continue;
      }
      problems.push(...validate(responseSchema(r.op), result.value));
      expect(result.value).toEqual(r.document);
    }
    expect(problems, problems.join('\n')).toEqual([]);
  });

  it('the base situation serves every read operation of the routes: no resource is missing', async () => {
    expect(READS).toHaveLength(7);
    const stub = createSpecKitStub();
    const served: string[] = [];
    for (const op of READS) {
      const result = await read(stub, op, baseParams(op));
      if (result.ok && validate(responseSchema(op), result.value).length === 0) served.push(op);
    }
    expect(served).toEqual(READS);
  });

  it('the default situation is the change script base', async () => {
    expect(changes.base).toBe(BASE);
    const result = await read(createSpecKitStub(), 'getFeature', { featureId: F });
    expect(valueOf(result)).toMatchObject({ id: F });
  });
});

describe('the base situation before any advance (US2 scenario 2)', () => {
  it('reads its literal values: the tasked feature, its 0 checked tasks, 2 features and 0 runs', async () => {
    const stub = createSpecKitStub();
    expect(valueOf(await read(stub, 'getFeature', { featureId: F }))).toMatchObject({ stage: { state: 'known', value: 'tasked' }, taskCount: { total: 12, checked: 0 } });
    const tasks = valueOf(await read(stub, 'getTasks', { featureId: F }));
    expect(tasks).toMatchObject({ state: 'present' });
    expect(checkedTasks(tasks)).toBe(0);
    expect((valueOf(await read(stub, 'listFeatures')) as { features: unknown[] }).features).toHaveLength(2);
    expect((valueOf(await read(stub, 'listWorkflowRuns')) as { runs: unknown[] }).runs).toHaveLength(0);
  });
});

describe('the scripted sequence (US2 scenario 2, research R5)', () => {
  it('arrives in order with seq 1 to 6, every event valid, and the reads of each step reflect it', async () => {
    const stub = createSpecKitStub();
    const events = subscribed(stub);

    // Step 1: the opening reset.
    const first = stub.advance();
    expect(events).toHaveLength(1);
    expect(events[0]).toEqual({ schemaVersion: '0.1', kind: 'reset', seq: 1, reason: 'opened' });
    expect(first).toEqual(events[0]);

    // Step 2: one task of F becomes checked; F moves to implementing.
    stub.advance();
    expect(events[1]).toMatchObject({ kind: 'changed', seq: 2, resource: { type: 'tasks', featureId: F } });
    expect(checkedTasks(valueOf(await read(stub, 'getTasks', { featureId: F })))).toBe(1);
    expect(valueOf(await read(stub, 'getFeature', { featureId: F }))).toMatchObject({ taskCount: { checked: 1 }, stage: { value: 'implementing' } });
    expect(summaryOf(valueOf(await read(stub, 'listFeatures')), F)).toMatchObject({ taskCount: { checked: 1 }, stage: { value: 'implementing' } });

    // Step 3: research.md is added to F.
    stub.advance();
    expect(events[2]).toMatchObject({ kind: 'changed', seq: 3, resource: { type: 'documents', featureId: F } });
    const documents = (valueOf(await read(stub, 'listDocuments', { featureId: F })) as { documents: unknown[] }).documents;
    expect(documents).toContainEqual({ kind: 'research', path: F_RESEARCH, size: 972 });
    expect(valueOf(await read(stub, 'getFeature', { featureId: F }))).toMatchObject({ documentCount: 7 });
    expect(summaryOf(valueOf(await read(stub, 'listFeatures')), F)).toMatchObject({ documentCount: 7 });
    const research = valueOf(await read(stub, 'getDocumentContent', { featureId: F, path: F_RESEARCH }));
    expect(research).toMatchObject({ encoding: 'utf-8', path: F_RESEARCH, size: 972, truncated: false });
    expect((research as { text: string }).text.startsWith('# Research: Weekly Backup Failure Report\n')).toBe(true);

    // Step 4: a new spec-only feature G appears.
    stub.advance();
    expect(events[3]).toMatchObject({ kind: 'changed', seq: 4, resource: { type: 'feature-list' } });
    const list = valueOf(await read(stub, 'listFeatures')) as { features: { id: string }[] };
    expect(list.features.map((f) => f.id)).toEqual([OTHER, F, G]);
    expect(valueOf(await read(stub, 'getProject'))).toMatchObject({ featureCount: 3 });
    expect(valueOf(await read(stub, 'getFeature', { featureId: G }))).toMatchObject({ id: G, stage: { value: 'specified' } });
    expect(valueOf(await read(stub, 'listDocuments', { featureId: G }))).toEqual({ schemaVersion: '0.1', documents: [{ kind: 'spec', path: G_SPEC, size: 4556 }] });
    expect(valueOf(await read(stub, 'getDocumentContent', { featureId: G, path: G_SPEC }))).toMatchObject({ path: G_SPEC, size: 4556 });
    expect(valueOf(await read(stub, 'getTasks', { featureId: G }))).toEqual({ schemaVersion: '0.1', state: 'absent' });

    // Step 5: an overflow reset; no read changes.
    const before = await Promise.all(READS.map((op) => read(stub, op, baseParams(op))));
    stub.advance();
    expect(events[4]).toEqual({ schemaVersion: '0.1', kind: 'reset', seq: 5, reason: 'overflow' });
    expect(await Promise.all(READS.map((op) => read(stub, op, baseParams(op))))).toEqual(before);

    // Step 6: one run that names no feature.
    stub.advance();
    expect(events[5]).toMatchObject({ kind: 'changed', seq: 6, resource: { type: 'workflow-runs' } });
    const runs = (valueOf(await read(stub, 'listWorkflowRuns')) as { runs: Record<string, unknown>[] }).runs;
    expect(runs).toHaveLength(1);
    expect(runs[0]).not.toHaveProperty('featureId');

    expect(stub.advance()).toBeUndefined();
    expect(events.map(seqOf)).toEqual([1, 2, 3, 4, 5, 6]);
    const invalid = events.flatMap((e) => validate('ChangeEvent', e));
    expect(invalid, invalid.join('\n')).toEqual([]);
  });

  it('drain emits every remaining change and returns them', () => {
    const stub = createSpecKitStub();
    const events = subscribed(stub);
    stub.advance();
    const rest = stub.drain();
    expect(rest.map((e) => e.seq)).toEqual([2, 3, 4, 5, 6]);
    expect(events.map(seqOf)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(stub.drain()).toEqual([]);
  });

  it('a second subscribe opens with its own reset at seq 1', () => {
    const stub = createSpecKitStub();
    const early = subscribed(stub);
    stub.advance();
    stub.advance();
    stub.advance();
    const late = subscribed(stub);
    stub.advance();
    expect(early.map(seqOf)).toEqual([1, 2, 3, 4]);
    expect(late.map(seqOf)).toEqual([1, 2]);
    expect(late[0]).toEqual({ schemaVersion: '0.1', kind: 'reset', seq: 1, reason: 'opened' });
    expect(late[1]).toMatchObject({ kind: 'changed', resource: { type: 'feature-list' } });
  });

  it('an unsubscribed listener receives nothing more', () => {
    const stub = createSpecKitStub();
    const events: SpecKitChange[] = [];
    const stop = stub.subscribe((c) => events.push(c));
    stub.advance();
    stop();
    stub.drain();
    expect(events.map(seqOf)).toEqual([1]);
  });
});

describe('the truncated document (research R7, spec edge case "Large documents")', () => {
  it('answers truncated: true, text at DOCUMENT_TEXT_CAP and the original size', async () => {
    const stub = createSpecKitStub({ fixture: 'unknown-content' });
    const value = valueOf(await read(stub, 'getDocumentContent', { featureId: '001-starter-log', path: 'specs/001-starter-log/research.md' }));
    expect(value).toMatchObject({ encoding: 'utf-8', truncated: true, size: 300854 });
    expect(new TextEncoder().encode((value as { text: string }).text).length).toBe(SPEC_KIT_DOCUMENT_TEXT_CAP);
  });
});

describe('fail: unavailable (US2 scenario 6)', () => {
  it.each([
    ['service-missing', 'degraded: service-missing'],
    ['transport', 'reconnecting'],
  ] as const)('%s returns the typed unavailable failure for every read, and the connection becomes %s', async (reason, state) => {
    expect(READS).toHaveLength(7);
    for (const op of READS) {
      const stub = createSpecKitStub(failOn(op, reason));
      expect(stub.connection.state).toBe('connected');
      expect(await read(stub, op, baseParams(op)), op).toEqual({ ok: false, unavailable: reason });
      expect(stub.connection.state, op).toBe(state);
    }
  });
});

describe('fail: not-found (US2 scenario 6)', () => {
  it('returns the declared refusal on each of the 4 reads that declare a 404', async () => {
    expect(NOT_FOUND_READS).toHaveLength(4);
    for (const op of NOT_FOUND_READS) {
      const stub = createSpecKitStub(failOn(op, 'not-found'));
      const params = baseParams(op);
      const result = await read(stub, op, params);
      expect(result, op).toMatchObject({ ok: false, refusal: { status: 404, body: { schemaVersion: '0.1', type: 'not-found' } } });
      const body = (result as { refusal: { body: { resource: unknown } } }).refusal.body;
      expect(validate('NotFound', body), op).toEqual([]);
      const resource = op === 'getDocumentContent' ? { type: 'document', featureId: params.featureId, path: params.path } : { type: 'feature', featureId: params.featureId };
      expect(body.resource, op).toEqual(resource);
      expect(stub.connection.state).toBe('connected');
    }
  });

  it("is a type error on the 3 reads that declare no 404", () => {
    const allowed = [
      createSpecKitStub({ fail: { getFeature: 'not-found' } }),
      createSpecKitStub({ fail: { listDocuments: 'not-found' } }),
      createSpecKitStub({ fail: { getDocumentContent: 'not-found' } }),
      createSpecKitStub({ fail: { getTasks: 'not-found' } }),
    ];
    const rejected = [
      // @ts-expect-error getProject declares no 404
      createSpecKitStub({ fail: { getProject: 'not-found' } }),
      // @ts-expect-error listFeatures declares no 404
      createSpecKitStub({ fail: { listFeatures: 'not-found' } }),
      // @ts-expect-error listWorkflowRuns declares no 404
      createSpecKitStub({ fail: { listWorkflowRuns: 'not-found' } }),
    ];
    expect([...allowed, ...rejected]).toHaveLength(7);
  });
});

describe('unknown ids and paths answer the declared 404 (US2 scenario 6)', () => {
  const refusalBody = (result: unknown): { resource: unknown } => {
    expect(result).toMatchObject({ ok: false, refusal: { status: 404 } });
    const body = (result as { refusal: { body: { resource: unknown } } }).refusal.body;
    expect(validate('NotFound', body)).toEqual([]);
    return body;
  };

  it('an unknown feature answers with a feature resource, on every read that takes one', async () => {
    const stub = createSpecKitStub();
    const unknown = '999-not-here';
    for (const op of ['getFeature', 'listDocuments', 'getTasks'] as const) {
      expect(refusalBody(await read(stub, op, { featureId: unknown })).resource, op).toEqual({ type: 'feature', featureId: unknown });
    }
    expect(refusalBody(await read(stub, 'getDocumentContent', { featureId: unknown, path: 'specs/999-not-here/spec.md' })).resource).toEqual({
      type: 'feature',
      featureId: unknown,
    });
    expect(stub.connection.state).toBe('connected');
  });

  it('an unknown path of a known feature answers with a document resource', async () => {
    const stub = createSpecKitStub();
    const path = 'specs/002-backup-report/missing.md';
    expect(refusalBody(await read(stub, 'getDocumentContent', { featureId: F, path })).resource).toEqual({ type: 'document', featureId: F, path });
  });

  it('every listed feature and document answers its read, in the base situation and after each step (coherence rule 6)', async () => {
    const stub = createSpecKitStub();
    const problems: string[] = [];
    let checked = 0;
    const sweep = async (label: string): Promise<void> => {
      const list = valueOf(await read(stub, 'listFeatures')) as { features: { id: string }[] };
      for (const { id } of list.features) {
        for (const op of ['getFeature', 'listDocuments', 'getTasks'] as const) {
          const result = await read(stub, op, { featureId: id });
          checked += 1;
          if (!result.ok) problems.push(`${label}: ${op} ${id} answered ${JSON.stringify(result)}`);
        }
        const docs = await read(stub, 'listDocuments', { featureId: id });
        for (const doc of docs.ok ? (docs.value as { documents: { path: string }[] }).documents : []) {
          const result = await read(stub, 'getDocumentContent', { featureId: id, path: doc.path });
          checked += 1;
          if (!result.ok) problems.push(`${label}: getDocumentContent ${doc.path} answered ${JSON.stringify(result)}`);
        }
      }
    };
    await sweep('base');
    for (let step = 1; step <= changes.steps.length; step += 1) {
      expect(stub.advance()).toBeDefined();
      await sweep(`after step ${step}`);
    }
    expect(problems, problems.join('\n')).toEqual([]);
    expect(checked).toBeGreaterThan(100);
  });
});

describe('fail per request and per operation (FR-012a, a mixed-outcome row)', () => {
  it('fails getFeature for one feature while another loads, in the same stub, beside a failing read of another operation', async () => {
    const stub = createSpecKitStub({
      fail: {
        getFeature: (p) => (p.path.featureId === F ? 'transport' : undefined),
        listWorkflowRuns: 'service-missing',
      },
    });
    expect(await read(stub, 'getFeature', { featureId: F })).toEqual({ ok: false, unavailable: 'transport' });
    expect(valueOf(await read(stub, 'getFeature', { featureId: OTHER }))).toMatchObject({ id: OTHER });
    expect(await read(stub, 'listWorkflowRuns')).toEqual({ ok: false, unavailable: 'service-missing' });
    expect(valueOf(await read(stub, 'getProject'))).toMatchObject({ featureCount: 2 });
  });
});

describe('hold (US2 scenario 7)', () => {
  it('keeps a held read pending until release, with no timer, while other reads answer', async () => {
    const stub = createSpecKitStub({ hold: ['getProject'] });
    let settled = false;
    const pending = read(stub, 'getProject').then((result) => {
      settled = true;
      return result;
    });
    expect(valueOf(await read(stub, 'listFeatures'))).toMatchObject({ schemaVersion: '0.1' });
    await flushMicrotasks();
    expect(settled).toBe(false);
    stub.release('getProject');
    const result = await pending;
    expect(settled).toBe(true);
    expect(valueOf(result)).toMatchObject({ featureCount: 2 });
  });

  it('release settles every held request of that operation only', async () => {
    const stub = createSpecKitStub({ hold: new Set<SpecKitReadOp>(['getFeature', 'getTasks']) });
    const done: string[] = [];
    const a = read(stub, 'getFeature', { featureId: F }).then(() => done.push('getFeature F'));
    const b = read(stub, 'getFeature', { featureId: OTHER }).then(() => done.push('getFeature OTHER'));
    void read(stub, 'getTasks', { featureId: F }).then(() => done.push('getTasks'));
    await flushMicrotasks();
    expect(done).toEqual([]);
    stub.release('getFeature');
    await Promise.all([a, b]);
    await flushMicrotasks();
    expect([...done].sort()).toEqual(['getFeature F', 'getFeature OTHER']);
  });
});

describe('a broken stream (US2 scenario 8)', () => {
  it("stream: 'break' delivers failed and then nothing", () => {
    const stub = createSpecKitStub({ stream: 'break' });
    const events = subscribed(stub);
    stub.drain();
    expect(events).toEqual([{ kind: 'failed', reason: 'unavailable' }]);
  });

  it('breakStream delivers one failed to an open subscription, and nothing after it', () => {
    const stub = createSpecKitStub();
    const events = subscribed(stub);
    stub.advance();
    stub.breakStream('malformed');
    stub.drain();
    expect(events).toEqual([
      { schemaVersion: '0.1', kind: 'reset', seq: 1, reason: 'opened' },
      { kind: 'failed', reason: 'malformed' },
    ]);
    expect(stub.connection.state).toBe('degraded: contract-mismatch');
  });
});

describe('skipSeq and the sequence tracker (research R5)', () => {
  it('skipSeq leaves out one seq, and createSeqTracker asks for a reread after it and on every reset', () => {
    const stub = createSpecKitStub({ skipSeq: 3 });
    const events = subscribed(stub);
    stub.drain();
    expect(events.map(seqOf)).toEqual([1, 2, 4, 5, 6, 7]);
    const tracker = createSeqTracker();
    const rereads = events.map((e) => (e.kind === 'failed' ? null : tracker.accept(e).reread));
    expect(rereads).toEqual([true, false, true, false, true, false]);
  });

  it('a tracker answers reread false only for the next seq of a changed event', () => {
    const [opened, changed] = changes.steps.map((s) => s.event) as unknown as Parameters<ReturnType<typeof createSeqTracker>['accept']>[0][];
    if (!opened || !changed) throw new Error('the change script has fewer than two steps');
    const tracker = createSeqTracker();
    expect(tracker.accept(opened)).toEqual({ reread: true });
    expect(tracker.accept({ ...changed, seq: 2 })).toEqual({ reread: false });
    expect(tracker.accept({ ...changed, seq: 3 })).toEqual({ reread: false });
    expect(tracker.accept({ ...changed, seq: 5 })).toEqual({ reread: true });
    expect(tracker.accept({ ...changed, seq: 6 })).toEqual({ reread: false });
    expect(tracker.accept({ ...opened, seq: 7 })).toEqual({ reread: true });
    expect(createSeqTracker().accept({ ...changed, seq: 4 })).toEqual({ reread: true });
  });
});
