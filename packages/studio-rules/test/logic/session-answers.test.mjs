// The states of an answer to a waiting rule (data-model.md): rows 1 to 8 of "Which answers a modal offers", what a refusal
// takes away and adds in rows 11 to 15, when each result stops deciding, numbers, a newer version, and results that are
// there when the screen appears. At the end the screen runs beside a model that is made from the text of data-model.md.
import assert from 'node:assert/strict';
import test from 'node:test';
import { runAnswers } from '../support/answers-run.mjs';
import { ACTIONS, screen } from '../support/session.mjs';
import { DOCS_SITE, WEBSHOP, detail, preview, projects, proposal, publicVersion, read, refused, result, variant, version, view } from '../support/data.mjs';

const plain = version();
const own = publicVersion();
const next = version({ id: 'v-tests-2', number: 2, text: 'Write the failing test first.' });
const waiting = (...items) => ({ proposals: read(items.map((each) => proposal(each))) });
const ANSWER = { yes: false, by: 'Ada', at: '2026-12-30T09:00:00Z' };

const OPEN = (of) => ({ name: 'studio-rules-open-item', detail: { kind: 'proposal', id: of.id } });
const APPROVE = (of, order, previewOrder = null) => ({
  name: 'studio-rule-approve',
  detail: { version: of.id, publicStatement: previewOrder !== null, shown: { detail: order, preview: previewOrder } },
});
const START = { is: 'start-line' };

/** The open modal of a rule for a private project, with details 5. */
function opened(content = {}, of = plain) {
  const it = screen(view(waiting(of)));
  it.open(of);
  it.supply({ details: [detail(of, 5, content)] });
  it.taken();
  return it;
}
/** The same for a rule for one public project, with preview 6. */
function openedPublic(content = {}) {
  const it = screen(view(waiting(own)));
  it.open(own);
  it.supply({ details: [detail(own, 5, content)], previews: [preview(own, 6)] });
  it.taken();
  return it;
}
/** A yes went out, and this came back under the number 9. */
function answered(outcome, { it = opened(), of = plain, more = {}, isClosed = false } = {}) {
  it.press('approve');
  assert.equal(it.taken().length, 1, 'one yes went out');
  if (isClosed) it.close();
  it.supply({ results: [result(of, 'approve', 9, outcome)], ...more });
  assert.deepEqual(it.taken(), [], 'the result itself sends nothing');
  return it;
}
/** The row and exactly these actions; every other action does nothing. */
function assertOffer(it, row, actions, message = '') {
  assert.deepEqual({ row: it.row(), actions: it.actions() }, { row, actions: [...actions].sort() }, message);
  for (const action of ACTIONS) {
    if (actions.includes(action)) continue;
    it.press(action);
    assert.deepEqual([it.taken(), it.row(), it.actions()], [[], row, [...actions].sort()], `${message} "${action}" does nothing`);
  }
}
const ALL = ['approve', 'reject'];

// ---- the rows ----

const NEWER = refused('newer-version', { next: { kind: 'proposal', id: next.id } });
for (const [what, outcome, row, actions] of [
  ['it is on its way', { is: 'sent' }, 1, []],
  ['it needs a proof', { is: 'proof' }, 1, []],
  ['the sign-in has ended', { is: 'signed-out' }, 2, ['sign-in']],
  ['it was lost', { is: 'lost' }, 4, ['read-again']],
  ['the check failed', { is: 'not-checked' }, 4, ['read-again']],
  ['an outcome that the screen does not know', { is: 'something-new' }, 4, ['read-again']],
  ['a newer version, without its details', NEWER, 5, ['read-again']],
  ['the record changed, without new details', refused('record-changed'), 5, ['read-again']],
  ['the rule was stopped or replaced', refused('rule-ended'), 6, ['write-new']],
  ['it was answered already', refused('answered', { answer: ANSWER }), 7, []],
  ['the question was answered already', refused('question-answered', ANSWER), 7, []],
  ['the proof was not given', { is: 'no-proof' }, 15, ALL],
  ['it was not stored', { is: 'not-stored' }, 15, ALL],
  ['it has to wait', refused('wait', { seconds: 30 }), 15, ALL],
  ['another refusal', refused('something-else'), 15, ALL],
  ['a refusal that the screen does not know', refused('something-new'), 15, ALL],
]) {
  test(`the answer comes back, ${what}: row ${row}, in the open modal and after closing`, () => {
    const it = answered(outcome);
    assert.equal(it.session.modal?.is, 'item', 'the modal stays');
    assertOffer(it, row, actions);
    const closed = answered(outcome, { isClosed: true });
    assert.equal(closed.offer(), null, 'no modal opens');
    closed.open(plain);
    closed.taken();
    assertOffer(closed, row, actions, 'opened again');
  });
}

test('each result in the open modal moves the focus to its start line', () => {
  for (const outcome of [{ is: 'lost' }, { is: 'no-proof' }, NEWER, refused('rule-ended'), refused('reach'), refused('wait', { seconds: 30 })]) {
    assert.deepEqual(answered(outcome).focus, START, JSON.stringify(outcome));
  }
});

test('a proof is needed, then it was given: the answer goes on, and the screen sends no second one', () => {
  const it = answered({ is: 'proof' });
  it.supply({ details: [detail(version({ text: 'Another text.' }), 10)] });
  assertOffer(it, 1, [], 'new data does not change this');
  it.supply({ results: [result(plain, 'approve', 11, { is: 'sent' })] });
  assertOffer(it, 1, []);
  it.supply({ results: [result(plain, 'approve', 12, { is: 'no-proof' })] });
  assertOffer(it, 11, ['go-on'], 'the change that came in between is shown now');
});

test('answered while it was open, by the details: row 7, and they need no result', () => {
  const it = opened();
  it.supply({ details: [detail(version({ answer: ANSWER }), 8)] });
  assertOffer(it, 7, []);
});

// ---- what a refusal adds, in rows 11 to 15 ----

const KEEPS_ALL = [{ is: 'no-proof' }, { is: 'not-stored' }, refused('wait', { seconds: 30 }), refused('something-else')];
const NO_TEXT = { ends: [{ id: 'v-x', version: null, waiting: null }] };
/** By result: what is offered in row 13, row 14 with an unread preview, and row 15. */
const ADDS = [
  ...KEEPS_ALL.map((outcome) => [outcome, ['reject'], ['read-again', 'reject'], ALL]),
  [refused('replaced-not-in-force'), ['reject', 'write-new'], ['read-again', 'reject', 'write-new'], ['reject', 'write-new']],
  [refused('reach'), ['reject'], ['read-again', 'reject'], ['reject']],
  [refused('separate-yes'), ['reject'], ['approve-without', 'read-again', 'reject'], ['approve-without', 'reject']],
];
/** A rejection went out from the row that this content gives, and `outcome` came back. */
function rejected(outcome, content, previews) {
  const it = screen(view(waiting(own)));
  it.open(own);
  it.supply({ details: [detail(own, 5, content)], previews });
  it.press('reject');
  it.press('confirm-reject');
  assert.deepEqual(it.taken().map(({ name }) => name), ['studio-rules-open-item', 'studio-rule-reject']);
  it.supply({ results: [result(own, 'reject', 9, outcome)] });
  return it;
}
for (const [outcome, in13, in14, in15] of ADDS) {
  const name = outcome.refusal?.why ?? outcome.is;
  test(`"${name}" in rows 13, 14 and 15: it takes away what its table says and never brings a yes back`, () => {
    assertOffer(rejected(outcome, NO_TEXT, [preview(own, 6)]), 13, in13);
    assertOffer(rejected(outcome, {}, [preview(own, 6, 'unread')]), 14, in14);
    assertOffer(rejected(outcome, {}, []), 14, in14, 'the preview is missing');
    assertOffer(rejected(outcome, {}, [preview(own, 6, 'reading')]), 14, in14.filter((each) => each !== 'read-again'), 'the preview is being read');
    assertOffer(rejected(outcome, {}, [preview(own, 6)]), 15, in15);
  });

  test(`"${name}" in rows 9 to 12: only what the row offers`, () => {
    const it = answered(outcome, { it: openedPublic(), of: own });
    it.supply({ details: [detail(own, 10, 'reading')] });
    assertOffer(it, 9, []);
    it.supply({ details: [detail(own, 10, 'unread')] });
    assertOffer(it, 10, ['read-again']);
    it.supply({ details: [detail(publicVersion({ state: 'paused' }), 11)] });
    assertOffer(it, 11, ['go-on']);
    it.press('go-on');
    assertOffer(it, 12, []);
  });
}

test('"Approve without the public project" sends the yes without the statement and without a preview', () => {
  for (const previews of [[preview(own, 6)], [preview(own, 6, 'unread')]]) {
    const it = rejected(refused('separate-yes'), {}, previews);
    it.press('approve-without');
    it.press('approve-without');
    assert.deepEqual(it.taken(), [APPROVE(own, 5)]);
    assertOffer(it, 1, []);
  }
});

test('a separate yes is needed, and that answer is refused too: only the last refusal counts', () => {
  const it = answered(refused('separate-yes'), { it: openedPublic(), of: own });
  it.press('approve-without');
  assert.deepEqual(it.taken(), [APPROVE(own, 5)]);
  it.supply({ results: [result(own, 'approve', 12, { is: 'no-proof' })] });
  assertOffer(it, 15, ALL);
});

// ---- when a result stops deciding ----

const changed = version({ text: 'Another text.' });

test('lost: only details with a greater number bring the answers back, not a late one from before the loss', () => {
  const it = answered({ is: 'lost' });
  for (const [content, order] of [[{}, 5], [{}, 8], ['reading', 12], ['unread', 13], [{}, 8]]) {
    it.supply({ details: [detail(plain, order, content)] });
    assert.equal(it.row(), 4, `details ${order}, ${JSON.stringify(content)}`);
    assert.ok(!it.actions().includes('approve'));
  }
  it.supply({ details: [detail(plain, 14)] });
  assertOffer(it, 15, ALL);
});

test('lost: "Read it again" asks for the item once, and not again while it is read', () => {
  const it = answered({ is: 'lost' });
  it.press('read-again');
  it.press('read-again');
  assert.deepEqual([it.taken(), it.focus], [[OPEN(plain)], null]);
  assertOffer(it, 4, []);
  it.supply({ details: [detail(changed, 12)] });
  assertOffer(it, 11, ['go-on'], 'a change is still a change');
});

for (const [what, start, row, of] of [
  ['a loss', () => answered({ is: 'lost' }), 4, plain],
  ['a newer version', () => answered(NEWER), 5, next],
  ['details that could not be read', () => {
    const it = opened();
    it.supply({ details: [detail(plain, 8, 'unread')] });
    return it;
  }, 10, plain],
]) {
  test(`"Read it again" after ${what}: it is being read until a greater number is there; if that fails too, the action comes back`, () => {
    const it = start();
    assertOffer(it, row, ['read-again']);
    for (const order of [20, 21]) {
      it.press('read-again');
      assert.deepEqual(it.taken(), [OPEN(of)]);
      const during = row === 10 ? 9 : row;
      assertOffer(it, during, []);
      it.supply({});
      assertOffer(it, during, [], 'the host supplies the same again');
      it.supply({ details: [detail(of, order, 'unread')] });
      assertOffer(it, row, ['read-again']);
    }
  });
}

test('lost, and the new details show the answer: it counts as done', () => {
  const it = answered({ is: 'lost' });
  it.supply({ details: [detail(version({ state: 'in-force', answer: { ...ANSWER, yes: true } }), 12)] });
  assertOffer(it, 7, []);
});

test('lost, and the item is gone: it no longer waits', () => {
  const it = answered({ is: 'lost' });
  it.supply({ details: [detail(plain, 8, 'gone')] });
  assertOffer(it, 4, ['read-again'], 'read before the loss');
  it.supply({ details: [detail(plain, 12, 'gone')] });
  assertOffer(it, 8, []);
});

for (const [what, statuses] of [
  ['signed-out, ready', ['signed-out', 'ready']],
  ['signed-out, offline, ready', ['signed-out', 'offline', 'ready']],
]) {
  test(`the sign-in had ended, and the status goes ${what}: the answers are back, in the open modal and after closing`, () => {
    for (const isClosed of [false, true]) {
      const it = answered({ is: 'signed-out' }, { isClosed });
      for (const status of statuses) it.supply({ status });
      if (isClosed) it.open(plain);
      it.taken();
      assertOffer(it, 15, ALL);
      const late = opened();
      late.press('approve');
      if (isClosed) late.close();
      for (const status of statuses) late.supply({ status });
      late.supply({ results: [result(plain, 'approve', 9, { is: 'signed-out' })] });
      if (isClosed) late.open(plain);
      late.taken();
      assertOffer(late, 15, ALL, 'the result came after the new sign-in');
    }
  });
}

for (const isClosed of [false, true]) {
  const how = isClosed ? 'after closing' : 'in the open modal';
  for (const [what, before, after] of [
    ['details from before the refusal', [detail(changed, 8)], []],
    ['details that were read after it', [], [detail(changed, 12)]],
  ]) {
    test(`the record changed, with ${what}, ${how}: first the change, then the answers`, () => {
      const it = answered(refused('record-changed'), { isClosed, more: before.length > 0 ? { details: before } : {} });
      if (after.length > 0) it.supply({ details: after });
      if (isClosed) it.open(plain);
      it.taken();
      assertOffer(it, 11, ['go-on']);
      it.press('go-on');
      assertOffer(it, 15, ALL);
      it.press('approve');
      assert.deepEqual(it.taken(), [APPROVE(plain, before.length > 0 ? 8 : 12)]);
    });
  }
}

test('the record changed: the same details from before are no answer to it; read again they are', () => {
  const it = answered(refused('record-changed'));
  it.supply({ details: [detail(plain, 8)] });
  assertOffer(it, 5, ['read-again']);
  it.supply({ details: [detail(plain, 8, 'gone')] });
  assertOffer(it, 5, ['read-again'], 'an old "gone" says nothing');
  it.press('read-again');
  assert.deepEqual(it.taken(), [OPEN(plain)]);
  it.supply({ details: [detail(plain, 12)] });
  assertOffer(it, 15, ALL, 'nothing differs from what the person saw');
});

test('the record changed, and it is gone: row 8', () => {
  const it = answered(refused('record-changed'));
  it.supply({ details: [detail(plain, 12, 'gone')] });
  assertOffer(it, 8, []);
});

test('answered already: it decides until newer details are there, also after closing', () => {
  const it = answered(refused('answered', { answer: ANSWER }));
  it.supply({ details: [detail(plain, 8)] });
  assertOffer(it, 7, []);
  it.close();
  it.open(plain);
  it.taken();
  assertOffer(it, 7, []);
  it.supply({ details: [detail(plain, 12)] });
  assertOffer(it, 15, ALL);
});

for (const why of ['replaced-not-in-force', 'reach', 'separate-yes']) {
  test(`"${why}": it stays after closing, and going on with a changed state ends it`, () => {
    const it = answered(refused(why));
    it.close();
    it.open(plain);
    it.taken();
    assert.ok(!it.actions().includes('approve'), 'opened again');
    it.supply({ details: [detail(plain, 12)] });
    assert.ok(!it.actions().includes('approve'), 'the same details under a new number change nothing');
    it.supply({ details: [detail(changed, 13)] });
    assertOffer(it, 11, ['go-on']);
    it.press('go-on');
    assertOffer(it, 15, ALL);
  });
}

for (const outcome of KEEPS_ALL) {
  const name = outcome.refusal?.why ?? outcome.is;
  test(`"${name}": the next answer is one yes for what is shown, and its own result counts`, () => {
    const it = answered(outcome);
    it.press('approve');
    it.press('approve');
    assert.deepEqual(it.taken(), [APPROVE(plain, 5)]);
    it.supply({});
    assertOffer(it, 1, [], 'the old result is not taken again');
    it.supply({ results: [result(plain, 'approve', 12, { is: 'lost' })] });
    assertOffer(it, 4, ['read-again']);
  });
}

// ---- numbers ----

test('a result from before the answer, or an older one than the last, is ignored', () => {
  const it = opened();
  it.supply({ details: [detail(plain, 20)] });
  it.press('approve');
  it.taken();
  it.supply({ results: [result(plain, 'approve', 19, { is: 'no-proof' })] });
  assertOffer(it, 1, []);
  it.supply({ results: [result(plain, 'approve', 22, { is: 'lost' })] });
  it.supply({ results: [result(plain, 'approve', 21, { is: 'no-proof' })] });
  assertOffer(it, 4, ['read-again']);
});

// ---- a newer version ----

for (const [what, extra] of [
  ['the old version is gone', { ...waiting(next), details: [detail(plain, 7, 'gone'), detail(next, 8)] }],
  ['the old version was answered', { ...waiting(plain), details: [detail(version({ answer: ANSWER }), 7), detail(next, 8)] }],
  ['the old version is still in the list', { ...waiting(plain), details: [detail(plain, 5), detail(next, 8)] }],
  ['both are in the list', { ...waiting(plain, next), details: [detail(plain, 5), detail(next, 8)] }],
]) {
  test(`a newer version, ${what}: the change first, then one yes to the new one; the old one is never answered`, () => {
    const it = answered(NEWER, { more: extra });
    assert.equal(it.session.modal.id, next.id, 'the modal is about the newer version');
    assertOffer(it, 11, ['go-on']);
    it.press('go-on');
    assertOffer(it, 15, ALL);
    it.press('approve');
    assert.deepEqual(it.taken(), [APPROVE(next, 8)]);
  });

  test(`the same after closing: the message opens the newer version, and the change comes first`, () => {
    const it = answered(NEWER, { more: extra, isClosed: true });
    assert.deepEqual(it.messages(), [`9: ${plain.text}`]);
    it.press('open-message', { message: 9 });
    assert.deepEqual([it.taken(), it.focus], [[OPEN(next)], START]);
    assertOffer(it, 11, ['go-on']);
    it.press('go-on');
    it.press('approve');
    assert.deepEqual(it.taken(), [APPROVE(next, 8)]);
  });
}

test('a tile of the old version that is still there opens the newer one, as long as the refusal decides', () => {
  const it = answered(NEWER, { isClosed: true, more: { details: [detail(plain, 5), detail(next, 8)] } });
  it.open(plain);
  assert.deepEqual(it.taken(), [OPEN(next)]);
  it.press('go-on');
  it.close();
  it.open(plain);
  assert.deepEqual(it.taken(), [OPEN(plain)]);
});

test('a newer version without its details: "Read it again" asks for it, and what was read of the old one says nothing', () => {
  const it = answered(NEWER);
  it.supply({ details: [detail(changed, 12)] });
  assertOffer(it, 5, ['read-again']);
  it.press('read-again');
  assert.deepEqual(it.taken(), [OPEN(next)]);
  it.supply({ details: [detail(next, 14)] });
  assertOffer(it, 11, ['go-on']);
});

test('a newer version of a newer version: each goes through the change', () => {
  const third = version({ id: 'v-tests-3', number: 3, text: 'A third text.' });
  const it = answered(NEWER, { more: { details: [detail(next, 8)] } });
  it.press('go-on');
  it.press('approve');
  it.taken();
  it.supply({ details: [detail(third, 11)], results: [result(next, 'approve', 12, refused('newer-version', { next: { kind: 'proposal', id: third.id } }))] });
  assertOffer(it, 11, ['go-on']);
  it.press('go-on');
  it.press('approve');
  assert.deepEqual(it.taken(), [APPROVE(third, 11)]);
});

test('an answer to the newer version was lost before the refusal of the old one arrives: the loss stays', () => {
  const it = screen(view({ ...waiting(plain, next), details: [detail(plain, 5), detail(next, 6)] }));
  for (const of of [plain, next]) {
    it.open(of);
    it.press('approve');
    it.close();
  }
  it.supply({ results: [result(next, 'approve', 9, { is: 'lost' })] });
  it.supply({ results: [result(next, 'approve', 9, { is: 'lost' }), result(plain, 'approve', 10, NEWER)] });
  it.open(next);
  it.taken();
  assertOffer(it, 4, ['read-again']);
});

test('the newer version has an old result of its own that is over: the refusal counts', () => {
  const it = screen(view({ ...waiting(plain, next), details: [detail(plain, 5), detail(next, 6)] }));
  it.open(next);
  it.press('approve');
  it.supply({ results: [result(next, 'approve', 9, refused('rule-ended'))] });
  it.close();
  it.open(plain);
  it.press('approve');
  it.close();
  it.supply({ results: [result(next, 'approve', 9, refused('rule-ended')), result(plain, 'approve', 10, NEWER)] });
  it.press('open-message', { message: 10 });
  it.taken();
  assertOffer(it, 11, ['go-on']);
});

test('the modal of an item never moves to another version by data alone', () => {
  const it = opened();
  it.supply({ ...waiting(next), details: [detail(plain, 5), detail(next, 8)] });
  assert.equal(it.session.modal.id, plain.id);
  assertOffer(it, 8, []);
});

test('the refusal of a newer version ends when that version is gone', () => {
  const it = answered(NEWER, { more: { details: [detail(next, 12, 'gone')] } });
  assertOffer(it, 8, []);
});

// ---- a public project ----

test('a newer version for a public project: its preview is compared with nothing, and the yes names it', () => {
  const newer = publicVersion({ id: 'v-dates-3', number: 3, text: 'Dates are written out.' });
  const outcome = refused('newer-version', { next: { kind: 'proposal', id: newer.id } });
  const it = answered(outcome, { it: openedPublic(), of: own, more: { details: [detail(newer, 7)], previews: [preview(newer, 8)] } });
  assertOffer(it, 11, ['go-on']);
  it.press('go-on');
  it.press('approve');
  assert.deepEqual(it.taken(), [APPROVE(newer, 7, 8)]);
});

// ---- the own flag, when the preview does not name the project of the rule ----

for (const [what, content] of [
  ['is empty', []],
  ['has only a part for later projects', [variant(own, { projects: [] })]],
]) {
  for (const flag of [false, null]) {
    test(`the preview ${what}, and the project of the rule becomes ${flag === null ? 'one that is not in the list' : 'private'}: a change, then a yes without the statement`, () => {
      const it = screen(view({ ...waiting(own), details: [detail(own, 5)], previews: [preview(own, 6, content)] }));
      it.open(own);
      it.taken();
      assertOffer(it, 15, ALL);
      it.supply({ projects: projects({ [DOCS_SITE.id]: flag }) });
      assertOffer(it, 11, ['go-on']);
      it.press('go-on');
      assertOffer(it, 15, ALL);
      it.press('approve');
      assert.deepEqual(it.taken(), [APPROVE(own, 5)]);
    });
  }

  test(`the person went on with a private project, then a preview follows that ${what}: no statement comes back`, () => {
    const it = openedPublic();
    it.supply({ projects: projects({ [DOCS_SITE.id]: false }) });
    it.press('go-on');
    it.supply({ previews: [preview(own, 9, content)] });
    assertOffer(it, 11, ['go-on']);
    it.press('go-on');
    it.press('approve');
    assert.deepEqual(it.taken(), [APPROVE(own, 5)]);
  });
}

test('a preview that is empty, and another project changes: no difference', () => {
  const it = screen(view({ ...waiting(own), details: [detail(own, 5)], previews: [preview(own, 6, [])] }));
  it.open(own);
  it.taken();
  it.supply({ projects: projects({ [WEBSHOP.id]: true }) });
  assertOffer(it, 15, ALL);
});

// ---- the preview while the details are read again ----

test('the details are read again: the preview that was there stays the one that is compared', () => {
  const it = openedPublic();
  it.supply({ details: [detail(own, 10, 'reading')] });
  assertOffer(it, 9, []);
  it.supply({ previews: [preview(own, 11, [])] });
  assertOffer(it, 9, []);
  it.supply({ details: [detail(own, 10)] });
  assertOffer(it, 11, ['go-on'], 'the other preview came while nothing of it could be seen');
  const same = openedPublic();
  same.supply({ details: [detail(own, 10, 'reading')] });
  same.supply({ details: [detail(own, 10)] });
  assertOffer(same, 15, ALL);
  same.press('approve');
  assert.deepEqual(same.taken(), [APPROVE(own, 10, 6)]);
});

// ---- results that are there when the screen appears ----

for (const [what, outcome, row, actions] of [
  ['sent', { is: 'sent' }, 1, []],
  ['proof', { is: 'proof' }, 1, []],
  ['lost', { is: 'lost' }, 4, ['read-again']],
  ['not-checked', { is: 'not-checked' }, 4, ['read-again']],
  ['signed-out: "ready" alone is enough', { is: 'signed-out' }, 15, ALL],
  ['no-proof', { is: 'no-proof' }, 15, ALL],
  ['rule-ended', refused('rule-ended'), 6, ['write-new']],
  ['reach', refused('reach'), 15, ['reject']],
  ['record-changed, with details from before', refused('record-changed'), 11, ['go-on']],
]) {
  test(`the screen appears later, and a result is there: ${what}`, () => {
    const it = screen(view({ ...waiting(plain), details: [detail(plain, 5)], results: [result(plain, 'approve', 9, outcome)] }));
    assert.deepEqual(it.messages(), row === 1 ? [] : [`9: ${plain.text}`]);
    it.open(plain);
    it.taken();
    assertOffer(it, row, actions);
  });
}

test('the screen appears later, and a newer version was named: it opens and is a change, though nothing was agreed to', () => {
  const it = screen(view({ ...waiting(plain), details: [detail(next, 8)], results: [result(plain, 'approve', 9, NEWER)] }));
  it.press('open-message', { message: 9 });
  assert.deepEqual(it.taken(), [OPEN(next)]);
  assertOffer(it, 11, ['go-on']);
});

test('the screen appears later, and an answer was stored: no message, and the tile that is still there offers nothing', () => {
  const it = screen(view({ ...waiting(plain), details: [detail(plain, 5)], results: [result(plain, 'approve', 9, { is: 'stored', version: null })] }));
  assert.deepEqual(it.session.messages, []);
  it.open(plain);
  it.taken();
  assertOffer(it, 8, []);
});

// ---- random sequences beside the model ----

test('in random sequences the screen offers and sends exactly what data-model.md says', () => {
  const counts = {};
  for (let seed = 1; seed <= 1000; seed += 1) runAnswers(seed, ['proposal'], 40, counts, { saysNotStored: true });
  for (const row of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]) assert.ok(counts[`P${row}`] > 100, `row ${row} came up: ${JSON.stringify(counts)}`);
  assert.ok(counts.approve > 500 && counts.reject > 300 && counts['U by a loss'] > 50, JSON.stringify(counts));
});
