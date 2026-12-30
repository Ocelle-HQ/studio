// The public statement and what public projects lose (data-model.md, FR-014, FR-040), with both cases of SPEC-3-01.
import assert from 'node:assert/strict';
import test from 'node:test';
import { carriesStatement, publicLoss, wantsStatement } from '../../src/logic/publicreach.ts';
import { DOCS_SITE, STARTER_KIT, WEBSHOP, approved, preview, publicVersion, version } from '../support/data.mjs';

const own = publicVersion();
const there = preview(own, 7);
const forDocs = approved({ rule: 'r-dates', project: { ...DOCS_SITE }, appliesToPublicProject: true });
const ending = (of) => ({ id: of?.id ?? 'v-lost-1', version: of, waiting: null });
const PUBLIC_YES = { by: 'Ada', at: '2026-12-04T09:00:00Z' };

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
  assert.deepEqual(ids(publicLoss(own, inForce, [], false)), [inForce.id]);
});

test('SPEC-3-01: a rule for all projects that is changed to one private project: they lose it, and no later yes follows', () => {
  const inForce = approved({ project: null, appliesToPublicProject: true, publicApproval: PUBLIC_YES });
  const next = version({ rule: inForce.rule, project: { ...WEBSHOP }, appliesToPublicProject: false });
  assert.deepEqual(ids(publicLoss(next, inForce, [], false)), [inForce.id]);
});

test('each ending rule that public projects get is named too, after the version in force', () => {
  const [first, second, third] = ['v-a-1', 'v-b-1', 'v-c-1'].map((id) =>
    approved({ id, rule: id, appliesToPublicProject: true, publicApproval: PUBLIC_YES }),
  );
  assert.deepEqual(ids(publicLoss(own, first, [ending(second), ending({ ...third, publicApproval: null }), ending(third)], false)), [
    'v-a-1',
    'v-b-1',
    'v-c-1',
  ]);
});

test('nothing is lost if the yes carries the statement, or if public projects do not get the version', () => {
  const inForce = { ...forDocs, publicApproval: PUBLIC_YES };
  assert.deepEqual(ids(publicLoss(own, inForce, [], false)), [inForce.id], 'the same version is lost without the statement');
  assert.deepEqual(publicLoss(own, inForce, [ending(inForce)], true), []);
  assert.deepEqual(publicLoss(own, { ...inForce, publicApproval: null }, [], false), []);
  assert.deepEqual(publicLoss(own, { ...inForce, appliesToPublicProject: false }, [], false), []);
  assert.deepEqual(publicLoss(own, null, [ending(null)], false), [], 'an ending rule without a text is not named here');
});
