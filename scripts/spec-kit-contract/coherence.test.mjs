// Red cases of data-model.md § Coherence over in-test situations (research R10): rule 5 per document, and one mutation
// per rule over a view. Each failure names the rule, the file and the feature. Every case first asserts that the
// valid view passes, so a check that reports nothing, or everything, fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as coherence from './coherence.mjs';

const { coherenceProblems, reasonProblems } = coherence;
/** An export the phase-3 step checks add, called through its module so that its absence fails as an assertion. */
const exported = (name) => (...args) => {
  assert.equal(typeof coherence[name], 'function', `coherence.mjs exports ${name}`);
  return coherence[name](...args);
};
const scriptProblems = exported('scriptProblems');
const situationProblems = exported('situationProblems');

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

// ---- the change script's steps (data-model.md § Coherence, The change script's steps; research R10) ----------------
// A valid script over the situation above: one that mirrors contracts/client-port.md § Scripted sequence. Each red case
// mutates one step, and each failure names the step's seq. The valid script passes first, so a check that reports
// nothing, or everything, fails here.
const SCRIPT_FILE = 'contracts/spec-kit/read-model/changes.yaml';
const C = '003-pantry-stock';

const clone = (v) => structuredClone(v);
const situationReads = () => view().reads;
const readOf = (reads, op, featureId, path) => clone(reads.find((r) => r.op === op && (featureId === undefined || r.params.featureId === featureId) && (path === undefined || r.params.path === path)));

/** A summary and detail of A with `checked` of its three tasks checked. */
function aWithChecked(checked) {
  const summary = summaryA();
  summary.taskCount = { total: 3, checked };
  summary.stage.evidence = summary.stage.evidence.map((e) => (e.kind === 'task-count' ? { ...e, checked } : e));
  return summary;
}
const listWith = (...summaries) => ({ schemaVersion: '0.1', features: summaries });

function replacementsOf() {
  const base = situationReads();
  const a2 = aWithChecked(2);
  const tasks2 = readOf(base, 'getTasks', A).document;
  tasks2.groups[1].tasks[1].checked = true;
  const researchPath = `specs/${A}/research.md`;
  const docs3 = [...documentsA(), { kind: 'research', path: researchPath, size: 11 }];
  const a3 = { ...clone(a2), documentCount: 4 };
  const summaryC = { id: C, title: { state: 'known', value: 'Feature Specification: [FEATURE NAME]' }, path: `specs/${C}`, stage: { state: 'known', value: 'specified', evidence: [docPresent(C, 'spec')] }, documentCount: 1, taskCount: { total: 0, checked: 0 } };
  const docsC = [{ kind: 'spec', path: `specs/${C}/spec.md`, size: 12 }];
  const project4 = readOf(base, 'getProject').document;
  project4.featureCount = 3;
  const entries = {
    'tasks-a-getTasks': { op: 'getTasks', params: { featureId: A }, document: tasks2 },
    'tasks-a-getFeature': { op: 'getFeature', params: { featureId: A }, document: detail(a2, documentsA()) },
    'tasks-a-listFeatures': { op: 'listFeatures', params: {}, document: listWith(a2, summaryB()) },
    'docs-a-listDocuments': { op: 'listDocuments', params: { featureId: A }, document: { schemaVersion: '0.1', documents: docs3 } },
    'docs-a-getFeature': { op: 'getFeature', params: { featureId: A }, document: detail(a3, docs3) },
    'docs-a-listFeatures': { op: 'listFeatures', params: {}, document: listWith(a3, summaryB()) },
    'docs-a-content': { op: 'getDocumentContent', params: { featureId: A, path: researchPath }, document: content(researchPath, '# Research\n') },
    'list-c-listFeatures': { op: 'listFeatures', params: {}, document: listWith(a3, summaryB(), summaryC) },
    'list-c-getProject': { op: 'getProject', params: {}, document: project4 },
    'list-c-getFeature': { op: 'getFeature', params: { featureId: C }, document: detail(summaryC, docsC) },
    'list-c-listDocuments': { op: 'listDocuments', params: { featureId: C }, document: { schemaVersion: '0.1', documents: docsC } },
    'list-c-getTasks': { op: 'getTasks', params: { featureId: C }, document: { schemaVersion: '0.1', state: 'absent' } },
    'list-c-content': { op: 'getDocumentContent', params: { featureId: C, path: `specs/${C}/spec.md` }, document: content(`specs/${C}/spec.md`, '# Spec [X]\n\n') },
    'runs-list': {
      op: 'listWorkflowRuns',
      params: {},
      document: { schemaVersion: '0.1', runs: [{ id: '9bed762e', workflow: 'speckit', state: 'failed', steps: [{ id: 'specify', state: 'failed' }] }] },
    },
  };
  // Every document its own copy: a mutation of one replacement never reaches another.
  return Object.fromEntries(Object.entries(entries).map(([id, r]) => [id, { ...r, document: clone(r.document) }]));
}

const changed = (seq, resource) => ({ schemaVersion: '0.1', kind: 'changed', seq, resource });
const reset = (seq, reason) => ({ schemaVersion: '0.1', kind: 'reset', seq, reason });

function script() {
  return {
    base: 'test-situation',
    steps: [
      { event: reset(1, 'opened'), replace: [] },
      { event: changed(2, { type: 'tasks', featureId: A }), replace: ['tasks-a-getTasks', 'tasks-a-getFeature', 'tasks-a-listFeatures'] },
      { event: changed(3, { type: 'documents', featureId: A }), replace: ['docs-a-listDocuments', 'docs-a-getFeature', 'docs-a-listFeatures', 'docs-a-content'] },
      { event: changed(4, { type: 'feature-list' }), replace: ['list-c-listFeatures', 'list-c-getProject', 'list-c-getFeature', 'list-c-listDocuments', 'list-c-getTasks', 'list-c-content'] },
      { event: reset(5, 'overflow'), replace: [] },
      { event: changed(6, { type: 'workflow-runs' }), replace: ['runs-list'] },
    ],
  };
}

const fixtures = () => ({ situations: { 'test-situation': situationReads() }, replacements: replacementsOf() });

/** The valid script passes; the mutated one yields problems of `check`/`rule`, each naming the step's seq. */
function assertStep({ mutate, seq, check = 'coherence', rule }) {
  assert.deepEqual(scriptProblems(script(), fixtures(), { file: SCRIPT_FILE }), [], 'the valid script passes');
  const s = script();
  const f = fixtures();
  mutate(s, f);
  const problems = scriptProblems(s, f, { file: SCRIPT_FILE });
  const all = problems.filter((p) => p.check === check && p.rule === rule);
  const hits = seq === undefined ? all : all.filter((p) => p.seq === seq);
  assert.ok(hits.length > 0, `expected ${check} ${rule} at seq ${seq}; got ${JSON.stringify(problems.map((p) => [p.check, p.rule, p.seq]))}`);
  // A problem the step leaves in the view may persist into the views after it; none shows up before it.
  for (const p of all) {
    assert.ok(seq === undefined || p.seq >= seq, `a problem before the mutated step: ${p.message}`);
    if (p.seq !== undefined) assert.ok(p.message.includes(`step seq ${p.seq}`), p.message);
    assert.ok(p.message.includes(SCRIPT_FILE), p.message);
  }
  return hits;
}

const dropReplacement = (s, seq, id) => {
  const step = s.steps.find((x) => x.event.seq === seq);
  step.replace = step.replace.filter((r) => r !== id);
};

test('script: a changed tasks step that replaces only getTasks breaks rule 4 in the view after it', () => {
  assertStep({
    mutate: (s) => {
      dropReplacement(s, 2, 'tasks-a-getFeature');
      dropReplacement(s, 2, 'tasks-a-listFeatures');
    },
    seq: 2,
    rule: 'rule 4',
  });
});

test('script: a changed documents step that replaces listDocuments and getFeature but not listFeatures breaks rule 1', () => {
  const [hit] = assertStep({ mutate: (s) => dropReplacement(s, 3, 'docs-a-listFeatures'), seq: 3, rule: 'rule 1' });
  assert.ok(hit.message.includes('tasks-in-progress') || hit.message.includes('test-situation'), hit.message);
  assert.ok(hit.message.includes(A), hit.message);
});

test('script: a changed feature-list step that replaces only listFeatures breaks rule 2', () => {
  assertStep({
    mutate: (s) => {
      const step = s.steps.find((x) => x.event.seq === 4);
      step.replace = ['list-c-listFeatures'];
    },
    seq: 4,
    rule: 'rule 2',
  });
});

test("script: a feature-list step that adds a feature's getFeature and listDocuments but not its getTasks breaks rule 6", () => {
  const [hit] = assertStep({ mutate: (s) => dropReplacement(s, 4, 'list-c-getTasks'), seq: 4, rule: 'rule 6' });
  assert.ok(hit.message.includes('getTasks') && hit.message.includes(C) && hit.message.includes('missing'), hit.message);
});

test('script: a documents step that lists a new document without its getDocumentContent breaks rule 6', () => {
  const [hit] = assertStep({ mutate: (s) => dropReplacement(s, 3, 'docs-a-content'), seq: 3, rule: 'rule 6' });
  assert.ok(hit.message.includes(`specs/${A}/research.md`), hit.message);
});

test('script rule 3: a documents step whose listDocuments differs from the getFeature documents fails', () => {
  assertStep({ mutate: (_s, f) => (f.replacements['docs-a-listDocuments'].document.documents[3].size = 12), seq: 3, rule: 'rule 3' });
});

test('script rule 3: a documents step whose documentCount differs from its documents fails', () => {
  assertStep({
    mutate: (_s, f) => {
      f.replacements['docs-a-getFeature'].document.documentCount = 3;
      f.replacements['docs-a-listFeatures'].document.features[0].documentCount = 3;
    },
    seq: 3,
    rule: 'rule 3',
  });
});

test("script: a replacement whose read the step's event does not cover fails (workflow-runs replacing getTasks)", () => {
  const [hit] = assertStep({ mutate: (s) => s.steps.find((x) => x.event.seq === 6).replace.push('tasks-a-getTasks'), seq: 6, rule: 'coverage' });
  assert.ok(hit.message.includes('getTasks') && hit.message.includes('workflow-runs'), hit.message);
});

test('script: a reset step that carries a replacement fails coverage', () => {
  assertStep({ mutate: (s) => s.steps.find((x) => x.event.seq === 5).replace.push('runs-list'), seq: 5, rule: 'coverage' });
});

test('script: a tasks step replacing the getFeature of another feature fails coverage', () => {
  assertStep({
    mutate: (s, f) => {
      f.replacements['b-getFeature'] = { op: 'getFeature', params: { featureId: B }, document: detail(summaryB(), documentsB()) };
      s.steps.find((x) => x.event.seq === 2).replace.push('b-getFeature');
    },
    seq: 2,
    rule: 'coverage',
  });
});

test('script: a step whose replacements leave a stage that no longer follows from its evidence fails the derivation check', () => {
  const hits = assertStep({
    mutate: (_s, f) => {
      for (const id of ['tasks-a-getFeature']) f.replacements[id].document.stage.value = 'done';
      f.replacements['tasks-a-listFeatures'].document.features[0].stage.value = 'done';
    },
    seq: 2,
    check: 'derivation',
    rule: 'invariant 1',
  });
  assert.ok(hits[0].message.includes('expected implementing') && hits[0].message.includes('found done'), hits[0].message);
});

test('script: a base situation the fixtures do not hold fails, naming it', () => {
  const [hit] = assertStep({ mutate: (s) => (s.base = 'no-such-situation'), rule: 'script-reference' });
  assert.ok(hit.message.includes('no-such-situation'), hit.message);
});

test('script: a step that names an unknown replacement fails, naming the id and the seq', () => {
  const [hit] = assertStep({ mutate: (s) => s.steps.find((x) => x.event.seq === 3).replace.push('no-such-replacement'), seq: 3, rule: 'script-reference' });
  assert.ok(hit.message.includes('no-such-replacement'), hit.message);
});

test('script: the view after a step carries the replacements of every earlier step', () => {
  // Step 3 replaces getFeature A from step 2's view: without step 2's getTasks, A's recount differs at step 3 as well.
  const s = script();
  dropReplacement(s, 2, 'tasks-a-getTasks');
  const problems = scriptProblems(s, fixtures(), { file: SCRIPT_FILE });
  const seqs = new Set(problems.filter((p) => p.rule === 'rule 4').map((p) => p.seq));
  assert.deepEqual([...seqs].sort(), [2, 3, 4, 5, 6]);
});

test('situations (R11): a situation that is not a complete view fails rule 6, naming the situation', () => {
  const dir = 'contracts/spec-kit/fixtures/model';
  assert.deepEqual(situationProblems(fixtures(), { dir }), [], 'the complete situation passes');
  const f = fixtures();
  f.situations['test-situation'] = f.situations['test-situation'].filter((r) => !(r.op === 'getTasks' && r.params.featureId === B));
  const problems = situationProblems(f, { dir });
  const hits = problems.filter((p) => p.rule === 'rule 6');
  assert.equal(hits.length, 1, JSON.stringify(problems));
  assert.equal(hits[0].file, `${dir}/test-situation`);
  assert.ok(hits[0].message.includes(`${dir}/test-situation`) && hits[0].message.includes('getTasks') && hits[0].message.includes(B), hits[0].message);
});

test('situations: a read served twice in one situation fails', () => {
  const f = fixtures();
  f.situations['test-situation'].push(readOf(situationReads(), 'getTasks', B));
  const problems = situationProblems(f, { dir: 'contracts/spec-kit/fixtures/model' });
  assert.ok(problems.some((p) => p.rule === 'duplicate-read' && p.message.includes(`getTasks ${B}`)), JSON.stringify(problems));
});
