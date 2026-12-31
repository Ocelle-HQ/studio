// Red cases of data-model.md § Coherence over in-test situations (research R10): rule 5 per document, and one mutation
// per rule over a view. Each failure names the rule, the file and the feature. Every case first asserts that the
// valid view passes, so a check that reports nothing, or everything, fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { coherenceProblems, reasonProblems } from './coherence.mjs';

const FILE = 'contracts/spec-kit/fixtures/model/test-situation';
const A = '001-photo-albums';
const B = '002-trip-planner';

const docPresent = (id, document) => ({ kind: 'document-present', document, path: `specs/${id}/${document}.md` });

function summaryA() {
  return {
    id: A,
    title: { state: 'known', value: 'Photo albums' },
    path: `specs/${A}`,
    stage: {
      state: 'known',
      value: 'implementing',
      evidence: [docPresent(A, 'spec'), docPresent(A, 'plan'), docPresent(A, 'tasks'), { kind: 'task-count', path: `specs/${A}/tasks.md`, total: 3, checked: 1, unknownLines: 0 }],
    },
    documentCount: 3,
    taskCount: { total: 3, checked: 1 },
  };
}

function summaryB() {
  return {
    id: B,
    title: { state: 'unknown', reason: 'not-recorded' },
    path: `specs/${B}`,
    stage: { state: 'known', value: 'specified', evidence: [docPresent(B, 'spec')] },
    documentCount: 1,
    taskCount: { total: 0, checked: 0 },
  };
}

const documentsA = () => [
  { kind: 'spec', path: `specs/${A}/spec.md`, size: 2048 },
  { kind: 'plan', path: `specs/${A}/plan.md`, size: 4096 },
  { kind: 'tasks', path: `specs/${A}/tasks.md`, size: 1024 },
];
const documentsB = () => [{ kind: 'spec', path: `specs/${B}/spec.md`, size: 512 }];

const detail = (summary, documents) => ({ schemaVersion: '0.1', ...summary, documents, unknown: [], checklists: [] });
const content = (path, text) => ({ schemaVersion: '0.1', encoding: 'utf-8', path, size: Buffer.byteLength(text), truncated: false, text });

/** A complete, coherent view of two features: A with tasks (1 of 3 checked), B spec-only. */
function view() {
  return {
    file: FILE,
    reads: [
      {
        op: 'getProject',
        params: {},
        document: {
          schemaVersion: '0.1',
          kind: 'spec-kit',
          specKitVersion: { state: 'known', value: '1.4.8' },
          integration: { state: 'known', value: 'generic' },
          constitution: { state: 'present', path: '.specify/memory/constitution.md' },
          featureDirectory: 'specs',
          featureCount: 2,
        },
      },
      { op: 'listFeatures', params: {}, document: { schemaVersion: '0.1', features: [summaryA(), summaryB()] } },
      { op: 'getFeature', params: { featureId: A }, document: detail(summaryA(), documentsA()) },
      { op: 'getFeature', params: { featureId: B }, document: detail(summaryB(), documentsB()) },
      { op: 'listDocuments', params: { featureId: A }, document: { schemaVersion: '0.1', documents: documentsA() } },
      { op: 'listDocuments', params: { featureId: B }, document: { schemaVersion: '0.1', documents: documentsB() } },
      {
        op: 'getTasks',
        params: { featureId: A },
        document: {
          schemaVersion: '0.1',
          state: 'present',
          path: `specs/${A}/tasks.md`,
          groups: [
            { title: '', line: 1, tasks: [] },
            {
              title: 'Phase 1: Setup',
              line: 3,
              tasks: [
                { line: 5, checked: true, text: 'Create the album model', id: 'T001' },
                { line: 6, checked: false, text: 'Add the upload form', id: 'T002', parallel: true, story: 'US1' },
                { line: 7, checked: false, text: 'Show the album grid', id: 'T003' },
              ],
            },
          ],
          unknown: [],
        },
      },
      { op: 'getTasks', params: { featureId: B }, document: { schemaVersion: '0.1', state: 'absent' } },
      { op: 'getDocumentContent', params: { featureId: A, path: `specs/${A}/spec.md` }, document: content(`specs/${A}/spec.md`, '# Photo albums\n') },
      { op: 'getDocumentContent', params: { featureId: A, path: `specs/${A}/plan.md` }, document: content(`specs/${A}/plan.md`, '# Plan\n') },
      { op: 'getDocumentContent', params: { featureId: A, path: `specs/${A}/tasks.md` }, document: content(`specs/${A}/tasks.md`, '# Tasks\n') },
      { op: 'getDocumentContent', params: { featureId: B, path: `specs/${B}/spec.md` }, document: content(`specs/${B}/spec.md`, 'no heading\n') },
      { op: 'listWorkflowRuns', params: {}, document: { schemaVersion: '0.1', runs: [] } },
    ],
  };
}

const read = (v, op, featureId, path) =>
  v.reads.find((r) => r.op === op && (featureId === undefined || r.params.featureId === featureId) && (path === undefined || r.params.path === path));

/** The valid view passes; the mutated one fails `rule`, and each failure names the rule, the file and (if given) the feature. */
function assertRule(mutate, rule, featureId) {
  assert.deepEqual(coherenceProblems(view()), [], 'the valid view passes');
  const v = view();
  mutate(v);
  const problems = coherenceProblems(v);
  const hits = problems.filter((p) => p.rule === `rule ${rule}`);
  assert.ok(hits.length > 0, `expected coherence rule ${rule}; got ${problems.map((p) => p.rule).join(', ') || 'nothing'}`);
  for (const p of hits) {
    assert.equal(p.file, FILE);
    assert.ok(p.message.includes(`rule ${rule}`) && p.message.includes(FILE), p.message);
    if (featureId !== undefined) {
      assert.equal(p.featureId, featureId);
      assert.ok(p.message.includes(featureId), p.message);
    }
  }
  return hits;
}

test('rule 5: a reason outside its field set fails on each of the three fields; the allowed reasons pass', () => {
  const project = read(view(), 'getProject').document;
  assert.deepEqual(reasonProblems(project, { file: FILE }), []);
  const ok = { ...project, specKitVersion: { state: 'unknown', reason: 'unreadable' }, integration: { state: 'unknown', reason: 'not-recorded' } };
  assert.deepEqual(reasonProblems(ok, { file: FILE }), []);

  const version = reasonProblems({ ...project, specKitVersion: { state: 'unknown', reason: 'not-recorded' } }, { file: FILE });
  assert.equal(version.length, 1);
  assert.equal(version[0].rule, 'rule 5');
  assert.ok(version[0].message.includes('specKitVersion') && version[0].message.includes('not-recorded') && version[0].message.includes(FILE), version[0].message);

  const integration = reasonProblems({ ...project, integration: { state: 'unknown', reason: 'no-marker' } }, { file: FILE });
  assert.equal(integration.length, 1);
  assert.ok(integration[0].message.includes('integration') && integration[0].message.includes('no-marker'), integration[0].message);

  const list = { schemaVersion: '0.1', features: [summaryA(), { ...summaryB(), title: { state: 'unknown', reason: 'no-marker' } }] };
  const title = reasonProblems(list, { file: FILE });
  assert.equal(title.length, 1);
  assert.equal(title[0].featureId, B);
  assert.ok(title[0].message.includes('title') && title[0].message.includes(B), title[0].message);
});

test('rule 5 runs over the whole view', () => {
  assertRule((v) => (read(v, 'getFeature', B).document.title = { state: 'unknown', reason: 'no-marker' }), 5, B);
});

test('rule 1: a list summary that differs from its detail fails, naming the field', () => {
  const [hit] = assertRule((v) => (read(v, 'listFeatures').document.features[0].title = { state: 'known', value: 'Albums' }), 1, A);
  assert.ok(hit.message.includes('title') && hit.message.includes('listFeatures') && hit.message.includes('getFeature'), hit.message);
});

test('rule 2: featureCount off by one fails', () => {
  const [hit] = assertRule((v) => (read(v, 'getProject').document.featureCount = 3), 2);
  assert.ok(hit.message.includes('featureCount'), hit.message);
});

test('rule 3: documentCount off by one fails', () => {
  assertRule((v) => {
    read(v, 'getFeature', A).document.documentCount = 4;
    read(v, 'listFeatures').document.features[0].documentCount = 4;
  }, 3, A);
});

test('rule 3: listDocuments not equal to the detail documents fails', () => {
  assertRule((v) => (read(v, 'listDocuments', A).document.documents[1].size = 4097), 3, A);
});

test('rule 4: FeatureSummary.taskCount disagreeing with the getTasks recount fails', () => {
  const [hit] = assertRule((v) => (read(v, 'getTasks', A).document.groups[1].tasks[1].checked = true), 4, A);
  assert.ok(hit.message.includes('getTasks'), hit.message);
});

test('rule 4: taskCount disagreeing with the task-count evidence item fails', () => {
  assertRule((v) => {
    for (const f of [read(v, 'getFeature', A).document, read(v, 'listFeatures').document.features[0]]) f.taskCount = { total: 3, checked: 2 };
  }, 4, A);
});

test('rule 4: getTasks absent with a non-zero taskCount fails', () => {
  assertRule((v) => {
    for (const f of [read(v, 'getFeature', B).document, read(v, 'listFeatures').document.features[1]]) f.taskCount = { total: 1, checked: 0 };
  }, 4, B);
});

test('rule 6: a listed feature with no getTasks read fails, naming the missing read', () => {
  const [hit] = assertRule((v) => v.reads.splice(v.reads.indexOf(read(v, 'getTasks', B)), 1), 6, B);
  assert.ok(hit.message.includes('getTasks') && hit.message.includes('missing'), hit.message);
});

test('rule 6: a listed feature with no getFeature read fails', () => {
  assertRule((v) => v.reads.splice(v.reads.indexOf(read(v, 'getFeature', A)), 1), 6, A);
});

test('rule 6: a listed document with no getDocumentContent read fails, naming the path', () => {
  const path = `specs/${A}/plan.md`;
  const [hit] = assertRule((v) => v.reads.splice(v.reads.indexOf(read(v, 'getDocumentContent', A, path)), 1), 6, A);
  assert.ok(hit.message.includes(path) && hit.message.includes('getDocumentContent'), hit.message);
});

test('rule 6: a getTasks read for a feature id not in listFeatures fails as an extra read', () => {
  const [hit] = assertRule((v) => v.reads.push({ op: 'getTasks', params: { featureId: '009-ghost' }, document: { schemaVersion: '0.1', state: 'absent' } }), 6, '009-ghost');
  assert.ok(hit.message.includes('extra'), hit.message);
});

test('rule 6: a getDocumentContent read for a path its feature does not list fails as an extra read', () => {
  const path = `specs/${A}/research.md`;
  const [hit] = assertRule((v) => v.reads.push({ op: 'getDocumentContent', params: { featureId: A, path }, document: content(path, 'x\n') }), 6, A);
  assert.ok(hit.message.includes(path) && hit.message.includes('extra'), hit.message);
});

test('the rules option limits the check to the rules it names', () => {
  const v = view();
  read(v, 'getProject').document.featureCount = 3;
  assert.deepEqual(coherenceProblems(v, { rules: [5] }), []);
  assert.ok(coherenceProblems(v, { rules: [2] }).some((p) => p.rule === 'rule 2'));
});
