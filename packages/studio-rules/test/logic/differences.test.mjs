// Differences between what was shown and what the person goes on with (plan D4, data-model.md "What is compared").
import assert from 'node:assert/strict';
import test from 'node:test';
import { goOn, sameItem, snapshotOf, takeOver } from '../../src/logic/differences.ts';
import { DOCS_SITE, WEBSHOP, approved, detail, preview, projects, publicVersion, variant, version, view } from '../support/data.mjs';

const own = publicVersion();
const ITEM = { kind: 'proposal', id: own.id };

/** A snapshot with details and preview; each part can be given. */
const snapshot = (over = {}) => ({
  detail: detail(own, 5),
  preview: preview(own, 6),
  project: null,
  publicNow: { [DOCS_SITE.id]: true },
  ...over,
});
const same = (a, b) => [sameItem(a, b), sameItem(b, a)];
const assertDiffers = (a, b, what) => assert.deepEqual(same(a, b), [false, false], what);
const assertSame = (a, b, what) => assert.deepEqual(same(a, b), [true, true], what);

test('a changed text is a difference', () => {
  const shown = snapshot({ detail: detail(publicVersion({ text: 'Dates are written as numbers.' }), 9) });
  // This text is the token of the gate's plant (contracts/ci-gate.md).
  assert.equal(sameItem(shown, snapshot()), false, 'plant check: an answer was offered for a changed state');
});

// The scaffold says "the same" for everything, so the cases of "no difference" are guards.
test('no difference: the same data under other numbers', () => {
  assertSame(snapshot(), snapshot({ detail: detail(publicVersion(), 50), preview: preview(publicVersion(), 60) }));
});

test('another order of kinds, files and named fields is no difference, also in a rule beside it and in the preview', () => {
  const [one, other] = [
    { kinds: ['code', 'text'], paths: ['a/', 'b/'], hiddenCharacters: ['text', 'reason'] },
    { kinds: ['text', 'code'], paths: ['b/', 'a/'], hiddenCharacters: ['reason', 'text'] },
  ].map((lists) => {
    const of = publicVersion(lists);
    return snapshot({ detail: detail(of, 5, { inForce: approved(lists) }), preview: preview(of, 6) });
  });
  assertSame(one, other);
});

test('another number of the same kind is a difference', () => {
  const [one, other] = [['code', 'code', 'text'], ['code', 'text', 'text']].map((kinds) => snapshot({ detail: detail(publicVersion({ kinds }), 5) }));
  assertDiffers(one, other);
});

test('the order of links is a difference: only the order of kinds, files and named fields says nothing', () => {
  const links = ['one', 'two'].map((part) => ({ kind: 'part', rule: 'r-x', version: null, part }));
  assertDiffers(snapshot({ detail: detail(publicVersion({ links }), 5) }), snapshot({ detail: detail(publicVersion({ links: [...links].reverse() }), 5) }));
});

const other = approved();
const link = { kind: 'against', rule: other.rule, version: other.id, part: null };
const ending = (of, waiting = null) => ({ id: 'v-x-1', version: of, waiting });
/** Each part of the details that a yes covers: the first content, the second one. */
const PARTS = {
  'the version': [{ version: own }, { version: publicVersion({ id: 'v-dates-3' }) }],
  'the state of the version': [{ version: own }, { version: publicVersion({ state: 'paused' }) }],
  'the reason': [{}, { version: publicVersion({ reason: 'Another one.' }) }],
  'the priority': [{}, { version: publicVersion({ priority: 'P0' }) }],
  'where it counts': [{}, { version: publicVersion({ project: null }) }],
  'the name of the project': [{}, { version: publicVersion({ project: { ...DOCS_SITE, name: 'docs' } }) }],
  'whether that project is public': [{}, { version: publicVersion({ project: { ...DOCS_SITE, public: false } }) }],
  'whether it applies to a public project': [{}, { version: publicVersion({ appliesToPublicProject: false }) }],
  'the kinds of work': [{}, { version: publicVersion({ kinds: [] }) }],
  'the files': [{}, { version: publicVersion({ paths: ['docs/'] }) }],
  'the source': [{}, { version: publicVersion({ source: null }) }],
  'the links': [{}, { version: publicVersion({ links: [link] }) }],
  'who proposed it': [{}, { version: publicVersion({ proposedBy: { name: 'Codex on docs-site', agent: false } }) }],
  'the answer': [{}, { version: publicVersion({ answer: { yes: false, by: 'Ada', at: '2026-12-30T09:00:00Z' } }) }],
  'the fields that Kiblet names': [{}, { version: publicVersion({ hiddenCharacters: ['text'] }) }],
  'a field that this screen does not know': [{}, { version: publicVersion({ newField: 1 }) }],
  'a version in force that is there now': [{ inForce: null }, { inForce: other }],
  'the text of the version in force': [{ inForce: other }, { inForce: approved({ text: 'Another text.' }) }],
  'a rule that the yes ends': [{ ends: [] }, { ends: [ending(other)] }],
  'the text of a rule that the yes ends': [{ ends: [ending(other)] }, { ends: [ending(approved({ text: 'Another text.' }))] }],
  'the text of an ending rule that is missing now': [{ ends: [ending(other)] }, { ends: [ending(null)] }],
  'a version that goes away': [{ ends: [ending(other)] }, { ends: [ending(other, { id: 'v-y-2', version: version() })] }],
  'a clash': [{ clashes: [] }, { clashes: [{ link, other }] }],
  'the state of the rule it goes against': [{ clashes: [{ link, other }] }, { clashes: [{ link, other: approved({ state: 'ended' }) }] }],
  'a replaced part': [{ partly: [{ part: 'one', other }] }, { partly: [{ part: 'two', other }] }],
};
for (const [what, [before, after]] of Object.entries(PARTS)) {
  test(`a difference: ${what}`, () => {
    assertDiffers(snapshot({ detail: detail(own, 5, before) }), snapshot({ detail: detail(own, 5, after) }));
  });
}

// ---- only the preview, only a public flag ----

const leftOut = [{ link, canAppear: false }];
for (const [what, content] of [
  ['another text', [variant(own, { rule: { ...variant(own).rule, text: 'Another text.' } })]],
  ['another project', [variant(own, { projects: [{ id: 'p-new', name: 'new' }] })]],
  ['one more group', [variant(own), variant(own, { projects: [] })]],
  ['no group', []],
  ['the source is not left out any more', [variant(own, { sourceLeftOut: false })]],
  ['a link that is left out', [variant(own, { leftOut })]],
]) {
  test(`a difference: only the preview changes, ${what}`, () => {
    assertDiffers(snapshot(), snapshot({ preview: preview(own, 6, content) }));
  });
}

test('a difference: whether a link can appear later', () => {
  const later = [{ link, canAppear: true }];
  assertDiffers(snapshot({ preview: preview(own, 6, [variant(own, { leftOut })]) }), snapshot({ preview: preview(own, 6, [variant(own, { leftOut: later })]) }));
});

for (const [from, to] of [[false, true], [true, false], [null, true], [null, false], [true, null], [false, null]]) {
  test(`a difference: only the public flag of a project in the preview goes from ${from} to ${to}`, () => {
    const [before, after] = [from, to].map((flag) => snapshot({ publicNow: { [DOCS_SITE.id]: true, [WEBSHOP.id]: flag } }));
    assertDiffers(after, before);
    assertSame(after, { ...after, preview: preview(own, 99) }, 'a new number alone is none');
  });
}

for (const [what, absent] of [
  ['missing', null],
  ['being read', preview(own, 8, 'reading')],
  ['not read', preview(own, 8, 'unread')],
]) {
  test(`a preview that is ${what} is no difference, whatever its projects are; other details still are one`, () => {
    const shown = snapshot({ preview: absent, publicNow: {} });
    assertSame(shown, snapshot());
    assertDiffers({ ...shown, detail: detail(publicVersion({ text: 'Another text.' }), 9) }, snapshot());
  });
}

for (const absent of [null, detail(own, 9, 'reading'), detail(own, 9, 'unread'), detail(own, 9, 'gone')]) {
  test(`details without content are no difference: ${absent?.content ?? 'missing'}`, () => {
    assertSame(snapshot({ detail: absent }), snapshot());
  });
}

// ---- the snapshot of what is shown ----

test('a snapshot holds the details, the preview that the yes needs, and the public flag of each project in it', () => {
  const content = [variant(own, { projects: [DOCS_SITE, WEBSHOP, { id: 'p-new', name: 'new' }] }), variant(own, { projects: [] })];
  const shown = snapshotOf(ITEM, view({ details: [detail(version(), 3), detail(own, 5)], previews: [preview(version(), 4), preview(own, 6, content)] }), null);
  assert.deepEqual(shown, {
    detail: detail(own, 5),
    preview: preview(own, 6, content),
    project: null,
    publicNow: { [DOCS_SITE.id]: true, [WEBSHOP.id]: false, 'p-new': null },
  });
});

test('a project is found by its id: one with the same name does not count', () => {
  const list = [{ ...DOCS_SITE, id: 'p-other', public: false, kinds: [] }, ...projects()];
  const shown = snapshotOf(ITEM, view({ projects: list, details: [detail(own, 5)], previews: [preview(own, 6)] }), null);
  assert.deepEqual(shown.publicNow, { [DOCS_SITE.id]: true });
});

for (const [what, content] of [['an empty preview', []], ['one with only a part for later projects', [variant(own, { projects: [] })]]]) {
  test(`the project of the rule is always in the snapshot, also with ${what}`, () => {
    for (const [flag, expected] of [[true, true], [false, false], [null, null]]) {
      const supplied = view({ projects: projects({ [DOCS_SITE.id]: flag }), details: [detail(own, 5)], previews: [preview(own, 6, content)] });
      assert.deepEqual(snapshotOf(ITEM, supplied, null).publicNow, { [DOCS_SITE.id]: expected });
    }
  });
}

test('the project of the rule stays in the snapshot while the details are read again, with the preview that was there', () => {
  const before = snapshotOf(ITEM, view({ details: [detail(own, 5)], previews: [preview(own, 6, [])] }), null);
  const shown = snapshotOf(ITEM, view({ details: [detail(own, 9, 'reading')], previews: [preview(own, 6, [])] }), before);
  assert.deepEqual([shown.preview, shown.publicNow], [preview(own, 6, []), { [DOCS_SITE.id]: true }]);
});

test('a yes that needs no preview has none in its snapshot, also if the host supplies one', () => {
  const plain = version();
  const shown = snapshotOf({ kind: 'proposal', id: plain.id }, view({ details: [detail(plain, 5)], previews: [preview(plain, 6)] }), null);
  assert.deepEqual(shown, { detail: detail(plain, 5), preview: null, project: null, publicNow: {} });
});

for (const content of ['reading', 'unread']) {
  test(`a preview that is "${content}" has no projects`, () => {
    const shown = snapshotOf(ITEM, view({ details: [detail(own, 5)], previews: [preview(own, 6, content)] }), null);
    assert.deepEqual([shown.preview, shown.publicNow], [preview(own, 6, content), {}]);
  });
}

test('details and previews with a lower number than the shown ones are ignored; an equal or a higher one counts', () => {
  const before = snapshotOf(ITEM, view({ details: [detail(own, 5)], previews: [preview(own, 6)] }), null);
  const after = (number, previewNumber) => {
    const changed = publicVersion({ text: 'Another text.' });
    const shown = snapshotOf(ITEM, view({ details: [detail(changed, number)], previews: [preview(changed, previewNumber)] }), before);
    return [shown.detail?.order, shown.detail?.content?.version?.text, shown.preview?.order];
  };
  assert.deepEqual(after(4, 5), [5, own.text, 6]);
  assert.deepEqual(after(5, 6), [5, 'Another text.', 6]);
  assert.deepEqual(after(8, 9), [8, 'Another text.', 9]);
});

test('a public flag that changed counts also if the preview with it is an old one', () => {
  const before = snapshotOf(ITEM, view({ details: [detail(own, 5)], previews: [preview(own, 6)] }), null);
  const now = view({ projects: projects({ [DOCS_SITE.id]: false }), details: [detail(own, 5)], previews: [preview(own, 6)] });
  assert.deepEqual(snapshotOf(ITEM, now, before).publicNow, { [DOCS_SITE.id]: false });
});

// ---- what the person goes on with ----

const EMPTY = { detail: null, preview: null, project: null, publicNow: {} };

test('the first details and the first preview are taken over, each when it arrives', () => {
  const reading = snapshot({ detail: detail(own, 4, 'reading'), preview: null, publicNow: {} });
  assert.deepEqual(takeOver(null, reading), EMPTY, '"reading" is not taken over');
  const first = snapshot({ preview: preview(own, 6, 'reading'), publicNow: {} });
  assert.deepEqual(takeOver(EMPTY, first), { ...EMPTY, detail: detail(own, 5) });
  assert.deepEqual(takeOver(takeOver(EMPTY, first), snapshot()), snapshot());
});

test('what is there already is kept: changed, unread and missing parts replace nothing', () => {
  const agreed = snapshot();
  const changed = snapshot({
    detail: detail(publicVersion({ text: 'Another text.' }), 9),
    preview: preview(own, 10, []),
    publicNow: { [DOCS_SITE.id]: false },
  });
  assert.deepEqual(takeOver(agreed, changed), agreed);
  assert.deepEqual(takeOver(agreed, snapshot({ detail: detail(own, 9, 'unread'), preview: preview(own, 10, 'unread'), publicNow: {} })), agreed);
  assert.deepEqual(takeOver(agreed, EMPTY), agreed);
});

test('the public flags go with their preview: a kept preview keeps its own', () => {
  const kept = takeOver(snapshot(), snapshot({ publicNow: { [DOCS_SITE.id]: false } }));
  assert.deepEqual(kept.publicNow, { [DOCS_SITE.id]: true });
  assertDiffers(snapshot({ publicNow: { [DOCS_SITE.id]: false } }), kept);
});

test('going on takes everything that is shown', () => {
  const shown = snapshot({ detail: detail(publicVersion({ text: 'Another text.' }), 9), preview: preview(own, 10, []), publicNow: {} });
  assert.deepEqual(goOn(snapshot(), shown), shown);
  assert.deepEqual(goOn(null, shown), shown);
});

for (const absent of [null, preview(own, 10, 'reading'), preview(own, 10, 'unread')]) {
  test(`going on while the preview is ${absent?.content ?? 'missing'} keeps the old one, with its flags, but only of the same version`, () => {
    const agreed = snapshot();
    const shown = snapshot({ detail: detail(publicVersion({ text: 'Another text.' }), 9), preview: absent, publicNow: {} });
    assert.deepEqual(goOn(agreed, shown), { ...agreed, detail: shown.detail });
    const next = publicVersion({ id: 'v-dates-3' });
    const other = { ...shown, detail: detail(next, 9), preview: absent && { ...absent, version: next.id } };
    assert.deepEqual(goOn(agreed, other), { ...EMPTY, detail: other.detail });
  });
}

test('a change while the modal was closed is a change when it is opened again with the answered state', () => {
  const answered = snapshot();
  const now = snapshotOf(ITEM, view({ details: [detail(publicVersion({ paths: [] }), 9)], previews: [preview(own, 6)] }), null);
  assertDiffers(now, takeOver(answered, now));
  assertSame(now, takeOver(null, now), 'without an answered state the first details are no change');
});
