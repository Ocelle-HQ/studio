// Red cases of contracts/stage-derivation.md § Red cases (FR-003, FR-003a, SC-004): each case is a mutation of a valid
// feature, and the derivation check must name the file, the feature and the invariant. Every case also asserts that
// the valid feature it mutates passes, so a check that reports nothing, or everything, fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as coherence from './coherence.mjs';
import { deriveStage, derivationProblems, loadDerivationTable, stageProblems } from './derivation.mjs';

const FILE = 'contracts/spec-kit/read-model/examples/FeatureDetail.test.yaml';
const ID = '003-recipe-box';
const DIR = `specs/${ID}`;

const docPresent = (document) => ({ kind: 'document-present', document, path: `${DIR}/${document}.md` });
const taskCount = (total, checked, unknownLines = 0) => ({ kind: 'task-count', path: `${DIR}/tasks.md`, total, checked, unknownLines });
const clarifications = { kind: 'section-present', document: 'spec', section: 'clarifications', path: `${DIR}/spec.md`, line: 42 };
const docRef = (kind, size = 1200) => ({ kind, path: `${DIR}/${kind}.md`, size });

/** A FeatureDetail with the given documents and stage; the evidence list is the caller's. */
function feature({ documents, stage, taskTotals = { total: 0, checked: 0 }, unknown = [], checklists = [] }) {
  return {
    schemaVersion: '0.1',
    id: ID,
    title: { state: 'known', value: 'Recipe box' },
    path: DIR,
    stage,
    documentCount: documents.length,
    taskCount: taskTotals,
    documents,
    unknown,
    checklists,
  };
}

const known = (value, evidence) => ({ state: 'known', value, evidence });
const unknownStage = (evidence) => ({ state: 'unknown', evidence });

/** One valid feature per row of the table, with the evidence item(s) that row requires. */
const ROWS = {
  1: () => feature({ documents: [docRef('plan')], stage: unknownStage([docPresent('plan')]) }),
  2: () =>
    feature({
      documents: [docRef('spec'), docRef('plan'), docRef('tasks')],
      taskTotals: { total: 3, checked: 3 },
      stage: known('done', [docPresent('spec'), docPresent('plan'), docPresent('tasks'), taskCount(3, 3)]),
    }),
  3: () =>
    feature({
      documents: [docRef('spec'), docRef('plan'), docRef('tasks')],
      taskTotals: { total: 3, checked: 1 },
      stage: known('implementing', [docPresent('spec'), docPresent('plan'), docPresent('tasks'), taskCount(3, 1)]),
    }),
  4: () =>
    feature({
      documents: [docRef('spec'), docRef('plan'), docRef('tasks')],
      taskTotals: { total: 3, checked: 0 },
      stage: known('tasked', [docPresent('spec'), docPresent('plan'), docPresent('tasks'), taskCount(3, 0)]),
    }),
  5: () =>
    feature({
      documents: [docRef('spec'), docRef('tasks')],
      taskTotals: { total: 0, checked: 0 },
      stage: unknownStage([docPresent('spec'), docPresent('tasks'), taskCount(0, 0)]),
    }),
  6: () => feature({ documents: [docRef('spec'), docRef('plan')], stage: known('planned', [docPresent('spec'), docPresent('plan')]) }),
  7: () => feature({ documents: [docRef('spec')], stage: known('clarified', [docPresent('spec'), clarifications]) }),
  8: () => feature({ documents: [docRef('spec')], stage: known('specified', [docPresent('spec')]) }),
};

const EXPECTED_STAGE = { 1: 'unknown', 2: 'done', 3: 'implementing', 4: 'tasked', 5: 'unknown', 6: 'planned', 7: 'clarified', 8: 'specified' };

/** A wrong stage for each row: a known stage different from the row's. */
const WRONG = { 1: 'specified', 2: 'implementing', 3: 'done', 4: 'implementing', 5: 'tasked', 6: 'clarified', 7: 'planned', 8: 'clarified' };

/** The evidence item each row requires, removed by the removal case. */
const REQUIRED = {
  2: (e) => e.kind === 'task-count',
  3: (e) => e.kind === 'task-count',
  4: (e) => e.kind === 'document-present' && e.document === 'tasks',
  5: (e) => e.kind === 'task-count',
  6: (e) => e.kind === 'document-present' && e.document === 'plan',
  7: (e) => e.kind === 'section-present',
  8: (e) => e.kind === 'document-present' && e.document === 'spec',
};

const check = (f) => derivationProblems(f, { file: FILE });

/** Every problem names the file and the feature; at least one names `invariant`. */
function assertFails(problems, invariant) {
  assert.ok(problems.length > 0, 'the mutation must fail');
  for (const p of problems) {
    assert.equal(p.file, FILE);
    assert.equal(p.featureId, ID);
    assert.ok(p.message.includes(FILE), `the message names the file: ${p.message}`);
    assert.ok(p.message.includes(ID), `the message names the feature: ${p.message}`);
  }
  if (invariant !== undefined) {
    assert.ok(
      problems.some((p) => p.rule === `invariant ${invariant}`),
      `expected invariant ${invariant} among ${problems.map((p) => p.rule).join(', ')}`,
    );
  }
}

test('the machine form of the table has the eight rows in order, and the first matching row wins', () => {
  const table = loadDerivationTable();
  assert.ok(table, 'stage-derivation.yaml loads');
  assert.deepEqual(table.rows.map((r) => r.row), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(table.rows.map((r) => r.stage), ['unknown', 'done', 'implementing', 'tasked', 'unknown', 'planned', 'clarified', 'specified']);
  for (const [row, make] of Object.entries(ROWS)) {
    const derived = deriveStage(make().stage.evidence, table);
    assert.deepEqual(derived, { row: Number(row), stage: EXPECTED_STAGE[row] }, `row ${row}`);
  }
  // all checked but an unknown line: row 3, never done (invariant 4)
  assert.deepEqual(deriveStage([docPresent('spec'), docPresent('tasks'), taskCount(3, 3, 1)], table), { row: 3, stage: 'implementing' });
  // informational kinds change no stage (invariant 5)
  const run = { kind: 'workflow-run', runId: 'run-1', state: 'completed' };
  const list = { kind: 'checklist-state', path: `${DIR}/checklists/requirements.md`, total: 4, checked: 4 };
  assert.deepEqual(deriveStage([docPresent('spec'), run, list], table), { row: 8, stage: 'specified' });
});

for (const row of Object.keys(ROWS)) {
  test(`row ${row}: the valid feature passes, and a wrong stage fails invariant 1 naming the expected and the found stage`, () => {
    const valid = ROWS[row]();
    assert.deepEqual(check(valid), [], `row ${row} valid feature`);
    const mutated = ROWS[row]();
    mutated.stage = known(WRONG[row], mutated.stage.evidence);
    const problems = check(mutated);
    assertFails(problems, 1);
    const inv1 = problems.find((p) => p.rule === 'invariant 1');
    assert.ok(inv1.message.includes(`found ${WRONG[row]}`), inv1.message);
    assert.match(inv1.message, /expected \S+/);
  });
}

for (const row of Object.keys(REQUIRED)) {
  test(`row ${row}: removing one required evidence item fails`, () => {
    const valid = ROWS[row]();
    assert.deepEqual(check(valid), []);
    const mutated = ROWS[row]();
    const before = mutated.stage.evidence.length;
    mutated.stage.evidence = mutated.stage.evidence.filter((e) => !REQUIRED[row](e));
    assert.equal(mutated.stage.evidence.length, before - 1, 'exactly one item removed');
    assertFails(check(mutated), 2);
  });
}

test('invariant 3: a known stage with an empty evidence list fails', () => {
  assert.deepEqual(check(ROWS[8]()), []);
  const mutated = ROWS[8]();
  mutated.stage = known('specified', []);
  assertFails(check(mutated), 3);
  const alone = stageProblems(known('specified', []), { file: FILE, featureId: ID });
  assert.ok(alone.some((p) => p.rule === 'invariant 3' && p.file === FILE && p.featureId === ID));
});

test('invariant 4: an unknown entry with no unknown-content item fails; with the item it passes', () => {
  const entry = { path: `${DIR}/tasks.md`, rawKind: 'task-line', line: 14 };
  const withItem = ROWS[3]();
  withItem.unknown = [entry];
  withItem.stage.evidence.push({ kind: 'unknown-content', path: entry.path, line: 14, rawKind: 'task-line' });
  assert.deepEqual(check(withItem), []);
  const without = ROWS[3]();
  without.unknown = [entry];
  assertFails(check(without), 4);
});

test('invariant 6: a document-present item with no documents entry fails', () => {
  assert.deepEqual(check(ROWS[2]()), []);
  const mutated = ROWS[2]();
  mutated.documents = mutated.documents.filter((d) => d.kind !== 'plan');
  mutated.documentCount = mutated.documents.length;
  assertFails(check(mutated), 6);
});

test('invariant 6: a plan.md documents entry with no document-present item fails', () => {
  const mutated = ROWS[2]();
  mutated.stage.evidence = mutated.stage.evidence.filter((e) => !(e.kind === 'document-present' && e.document === 'plan'));
  const problems = check(mutated);
  assertFails(problems, 6);
  assert.ok(problems.every((p) => p.rule === 'invariant 6'), 'the stage still derives: only invariant 6 fails');
});

test('invariant 7: the task-count item removed while tasks.md is present fails (it would otherwise derive planned)', () => {
  const mutated = ROWS[4]();
  mutated.stage.evidence = mutated.stage.evidence.filter((e) => e.kind !== 'task-count');
  mutated.stage = known('planned', mutated.stage.evidence);
  const problems = check(mutated);
  assertFails(problems, 7);
});

test('invariant 7: a task-count whose checked differs from taskCount fails', () => {
  const mutated = ROWS[2]();
  mutated.taskCount = { total: 3, checked: 2 };
  assertFails(check(mutated), 7);
});

const checklist = { path: `${DIR}/checklists/requirements.md`, total: 12, checked: 9 };
const checklistItem = { kind: 'checklist-state', path: checklist.path, total: 12, checked: 9 };

test('invariant 8: a checklist with no checklist-state item fails; with it the feature passes', () => {
  const withItem = ROWS[8]();
  withItem.checklists = [checklist];
  withItem.stage.evidence.push(checklistItem);
  assert.deepEqual(check(withItem), []);
  const without = ROWS[8]();
  without.checklists = [checklist];
  assertFails(check(without), 8);
});

test('invariant 8: a checklist-state item with different counts fails', () => {
  const mutated = ROWS[8]();
  mutated.checklists = [checklist];
  mutated.stage.evidence.push({ ...checklistItem, checked: 10 });
  assertFails(check(mutated), 8);
});

test('a feature summary is checked on its stage and its task count', () => {
  const summary = ({ stage, taskTotals }) => ({ id: ID, title: { state: 'known', value: 'Recipe box' }, path: DIR, stage, documentCount: 3, taskCount: taskTotals });
  const valid = summary({ stage: ROWS[4]().stage, taskTotals: { total: 3, checked: 0 } });
  assert.deepEqual(derivationProblems(valid, { file: FILE, summary: true }), []);
  const flipped = summary({ stage: known('done', ROWS[4]().stage.evidence), taskTotals: { total: 3, checked: 0 } });
  assertFails(derivationProblems(flipped, { file: FILE, summary: true }), 1);
});

// The derivation invariants also run on every getFeature document, and every listFeatures summary, of the view after
// each change-script step (data-model.md § Coherence): a step whose replacements leave a stage that no longer follows
// from its evidence fails, naming the view (the base situation and the step's seq) and the feature.
const viewDerivationProblems = (view) => {
  assert.equal(typeof coherence.viewDerivationProblems, 'function', 'coherence.mjs exports viewDerivationProblems');
  return coherence.viewDerivationProblems(view);
};
test('a view after a step whose getFeature stage no longer follows from its evidence fails, naming the view', () => {
  const file = 'contracts/spec-kit/read-model/changes.yaml: base tasks-in-progress, step seq 2';
  const read = (document) => ({ op: 'getFeature', params: { featureId: ID }, document });
  const valid = { file, reads: [read(ROWS[3]()), { op: 'listFeatures', params: {}, document: { schemaVersion: '0.1', features: [] } }] };
  assert.deepEqual(viewDerivationProblems(valid), []);
  // The step checked the last task: the evidence now says done, the stage still says implementing.
  const stale = ROWS[3]();
  stale.taskCount = { total: 3, checked: 3 };
  stale.stage.evidence = stale.stage.evidence.map((e) => (e.kind === 'task-count' ? { ...e, checked: 3 } : e));
  const inViewFails = (problems) => {
    const hit = problems.find((p) => p.rule === 'invariant 1');
    assert.ok(hit, `expected invariant 1 among ${problems.map((p) => p.rule).join(', ') || 'nothing'}`);
    assert.equal(hit.file, file);
    assert.equal(hit.featureId, ID);
    assert.ok(hit.message.includes(file) && hit.message.includes(ID), hit.message);
    assert.ok(hit.message.includes('expected done') && hit.message.includes('found implementing'), hit.message);
  };
  inViewFails(viewDerivationProblems({ file, reads: [read(stale)] }));
  // A listFeatures summary of the same view is checked too.
  const summary = { id: ID, title: stale.title, path: DIR, stage: stale.stage, documentCount: 3, taskCount: stale.taskCount };
  inViewFails(viewDerivationProblems({ file, reads: [{ op: 'listFeatures', params: {}, document: { schemaVersion: '0.1', features: [summary] } }] }));
});
