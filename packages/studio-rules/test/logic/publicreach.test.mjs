// The public statement and what public projects lose (data-model.md, FR-014, FR-040), with both cases of SPEC-3-01. The
// last argument of `publicLoss` is the public flag of the rule's own project.
import assert from 'node:assert/strict';
import test from 'node:test';
import { carriesStatement, publicLoss, wantsStatement } from '../../src/logic/publicreach.ts';
import * as dataHelpers from '../support/data.mjs';
import { DOCS_SITE, STARTER_KIT, WEBSHOP, approved, preview, publicVersion, version } from '../support/data.mjs';

// The base of this phase does not have it yet; there the tests still run, and fail for what the screen does not do.
const { PUBLIC_YES } = dataHelpers;

const own = publicVersion();
const there = preview(own, 7);
const forDocs = approved({ rule: 'r-dates', project: { ...DOCS_SITE }, appliesToPublicProject: true });
const ending = (of) => ({ id: of?.id ?? 'v-lost-1', version: of, waiting: null });

test('a new rule for one public project carries the statement, once the preview is there', () => {
  assert.equal(carriesStatement(own, null, there), true);
});

test('the version in force is for the same project, also under another name: the statement is carried', () => {
  assert.equal(carriesStatement(own, { ...forDocs, project: { ...DOCS_SITE, name: 'docs' } }, there), true);
});

test('a preview that names no project is there too', () => {
  assert.equal(carriesStatement(own, null, preview(own, 7, [])), true);
});

// On the scaffold no yes carries the statement, so the next cases are guards.
for (const [what, of, inForce, shown] of [
  ['the rule is for all projects', publicVersion({ project: null }), null, there],
  ['the project is private', publicVersion({ project: { ...WEBSHOP } }), null, there],
  ['the version in force is for another project', own, { ...forDocs, project: { ...STARTER_KIT } }, there],
  ['the version in force is for another project with the same name', own, { ...forDocs, project: { ...DOCS_SITE, id: 'p-other' } }, there],
  ['the version in force is for all projects', own, { ...forDocs, project: null }, there],
  ['there is no preview', own, null, null],
  ['the preview is being read', own, null, preview(own, 7, 'reading')],
  ['the preview could not be read', own, null, preview(own, 7, 'unread')],
]) {
  test(`no statement: ${what}`, () => assert.equal(carriesStatement(of, inForce, shown), false));
}

test('a yes wants the preview if only the preview is missing for the statement', () => {
  assert.equal(wantsStatement(own, null), true);
  assert.equal(wantsStatement(own, forDocs), true);
  assert.equal(wantsStatement(publicVersion({ project: null }), null), false);
  assert.equal(wantsStatement(version(), null), false);
  assert.equal(wantsStatement(own, { ...forDocs, project: null }), false);
});

// ---- what public projects lose ----

const ids = (list) => list.map(({ id }) => id);

test('SPEC-3-01: a version for a public project whose yes does not cover it: public projects lose the version in force', () => {
  const inForce = approved({ rule: 'r-dates', project: null, appliesToPublicProject: true, publicApproval: PUBLIC_YES });
  assert.deepEqual(ids(publicLoss(own, inForce, [], false, true)), [inForce.id]);
});

test('SPEC-3-01: a rule for all projects that is changed to one private project: they lose it, and no later yes follows', () => {
  const inForce = approved({ project: null, appliesToPublicProject: true, publicApproval: PUBLIC_YES });
  const next = version({ rule: inForce.rule, project: { ...WEBSHOP }, appliesToPublicProject: false });
  assert.deepEqual(ids(publicLoss(next, inForce, [], false, undefined)), [inForce.id]);
});

test('each ending rule that public projects get is named too, after the version in force', () => {
  const [first, second, third] = ['v-a-1', 'v-b-1', 'v-c-1'].map((id) =>
    approved({ id, rule: id, appliesToPublicProject: true, publicApproval: PUBLIC_YES }),
  );
  assert.deepEqual(ids(publicLoss(own, first, [ending(second), ending({ ...third, publicApproval: null }), ending(third)], false, true)), [
    'v-a-1',
    'v-b-1',
    'v-c-1',
  ]);
});

/** What public projects get today: the version in force for the same project, and three rules that the yes ends. */
const today = { ...forDocs, id: 'v-in-force', publicApproval: PUBLIC_YES };
const gets = (id, project) => approved({ id, rule: id, project, appliesToPublicProject: true, publicApproval: PUBLIC_YES });
const forAll = gets('v-for-all', null);
const forStarter = gets('v-for-starter', { ...STARTER_KIT });
const forSame = gets('v-for-same', { ...DOCS_SITE, name: 'docs' });
const ends = [forAll, forStarter, forSame].map(ending);

for (const [what, carries, flag, lost] of [
  ['the yes carries the statement: what is only for the project of the rule is covered', true, true, ['v-for-all', 'v-for-starter']],
  ['the yes does not carry it: all of them', false, true, ['v-in-force', 'v-for-all', 'v-for-starter', 'v-for-same']],
  ['the preview was not there yet: all of them', false, undefined, ['v-in-force', 'v-for-all', 'v-for-starter', 'v-for-same']],
  ['the project of the rule is private now: no public project gets what is only for it', false, false, ['v-for-all', 'v-for-starter']],
  ['the project of the rule is not in the list any more: nobody knows, so it is named', false, null, ['v-in-force', 'v-for-all', 'v-for-starter', 'v-for-same']],
]) {
  test(`what is lost, ${what}`, () => assert.deepEqual(ids(publicLoss(own, today, ends, carries, flag)), lost));
}

test('a rule for all projects: nothing is only for its project, whatever the flag is', () => {
  const next = publicVersion({ project: null });
  for (const flag of [undefined, false]) assert.deepEqual(ids(publicLoss(next, today, ends, false, flag)), ['v-in-force', 'v-for-all', 'v-for-starter', 'v-for-same']);
});

test('nothing is lost that public projects do not get today', () => {
  for (const carries of [true, false]) {
    assert.deepEqual(publicLoss(own, { ...forAll, publicApproval: null }, [], carries, true), []);
    assert.deepEqual(publicLoss(own, { ...forAll, appliesToPublicProject: false }, [], carries, true), []);
    assert.deepEqual(publicLoss(own, null, [ending(null)], carries, true), [], 'an ending rule without a text is not named here');
  }
});
