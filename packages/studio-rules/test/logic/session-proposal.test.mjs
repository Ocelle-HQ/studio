// The step function for a waiting rule and for the whole screen (plan D2, data-model.md "Session"): the intents, the rows
// of "Which answers a modal offers" without a result (1, 2, 3, 8 to 15), changes, and where the focus goes. The rules
// that protect a yes are also held in long and in random sequences, and so is the rule for messages.
import assert from 'node:assert/strict';
import test from 'node:test';
import { ACTIONS, dice, screen } from '../support/session.mjs';
import {
  DOCS_SITE,
  STARTER_KIT,
  WEBSHOP,
  approved,
  detail,
  five,
  preview,
  projects,
  proposal,
  publicVersion,
  read,
  result,
  variant,
  version,
  view,
} from '../support/data.mjs';

const OPEN = (of) => ({ name: 'studio-rules-open-item', detail: { kind: 'proposal', id: of.id } });
const APPROVE = (of, order, previewOrder = null) => ({
  name: 'studio-rule-approve',
  detail: { version: of.id, publicStatement: previewOrder !== null, shown: { detail: order, preview: previewOrder } },
});
const REJECT = (of) => ({ name: 'studio-rule-reject', detail: { version: of.id } });
const START = { is: 'start-line' };
const TAB = { is: 'selected-tab' };
const TILE = (of) => ({ is: 'tile', subject: { kind: 'proposal', id: of.id } });

const plain = version();
const own = publicVersion();
const other = approved();
const waiting = (...items) => ({ proposals: read(items.map((each) => proposal(each))) });

/** The open modal of a rule for a private project, with its details under the number 5. */
function opened(content = {}, of = plain) {
  const it = screen(view(waiting(of)));
  it.open(of);
  it.supply({ details: [detail(of, 5, content)] });
  assert.deepEqual(it.taken(), [OPEN(of)]);
  return it;
}
/** The open modal of a rule for one public project, with details 5 and preview 6: its yes carries the statement. */
function openedPublic() {
  const it = screen(view(waiting(own)));
  it.open(own);
  it.supply({ details: [detail(own, 5)], previews: [preview(own, 6)] });
  assert.deepEqual(it.taken(), [OPEN(own)]);
  return it;
}

const assertAnswers = (it, message) => {
  assert.equal(it.row(), 15, message);
  assert.ok(it.actions().includes('approve') && it.actions().includes('reject'), `${message ?? ''} offered: ${it.actions()}`);
};
/** No yes: it is not offered, and pressing it all the same sends nothing. */
const assertNoYes = (it, message) => {
  assert.ok(it.offer() !== null, 'a modal is open');
  assert.ok(!it.actions().includes('approve'), `${message ?? 'no yes'}; offered: ${it.actions()}`);
  it.press('approve');
  assert.deepEqual(it.taken(), [], message);
};

// ---- opening and closing ----

test('opening a tile sends one intent; the modal takes the focus and offers no answer before the details are there', () => {
  const it = screen(view({ proposals: read(five()) }));
  it.open(own);
  assert.deepEqual(it.taken(), [OPEN(own)]);
  assert.deepEqual([it.focus, it.row(), it.actions()], [START, 9, []]);
});

test('only a tile that is there opens, and only while no modal is open', () => {
  const it = screen(view(waiting(plain)));
  it.open(own);
  assert.deepEqual(it.taken(), []);
  it.open(plain);
  it.open(plain);
  assert.deepEqual(it.taken(), [OPEN(plain)]);
});

test('closing sends nothing, and the focus goes back to the tile', () => {
  const it = opened();
  it.close();
  assert.deepEqual([it.taken(), it.focus, it.offer()], [[], TILE(plain), null]);
  it.open(plain);
  assert.deepEqual(it.taken(), [OPEN(plain)], 'it can be opened again');
});

test('closing when the tile is gone: the tile that took its place, else the last one, else the tab', () => {
  const [, first, second, third] = five();
  for (const [opens, left, target] of [
    [second, [first, third], TILE(third)],
    [third, [first, second], TILE(second)],
    [first, [second, third], TILE(second)],
    [third, [], TAB],
  ]) {
    const it = screen(view({ proposals: read([first, second, third]) }));
    it.open(opens);
    it.supply({ proposals: read(left) });
    it.close();
    assert.deepEqual(it.focus, target);
  }
});

// ---- approve ----

test('approving sends one intent with the version and the number of the details', () => {
  const it = opened();
  assertAnswers(it);
  it.press('approve');
  assert.deepEqual(it.taken(), [APPROVE(plain, 5)]);
  assert.deepEqual([it.row(), it.actions(), it.focus], [1, [], START]);
});

test('approving for a public project carries the statement and the number of the preview', () => {
  const it = openedPublic();
  it.press('approve');
  assert.deepEqual(it.taken(), [APPROVE(own, 5, 6)]);
});

test('a yes that does not carry the statement names no preview, also if the host supplied one', () => {
  const it = screen(view(waiting(own)));
  it.open(own);
  it.supply({ details: [detail(own, 5, { inForce: approved({ rule: own.rule }) })], previews: [preview(own, 6)] });
  assertAnswers(it);
  it.press('approve');
  assert.deepEqual(it.taken(), [OPEN(own), APPROVE(own, 5)]);
});

test('the same content under a new number is no change, and the yes names the new number', () => {
  const it = openedPublic();
  it.supply({ details: [detail(publicVersion(), 11)], previews: [preview(own, 12)] });
  assertAnswers(it);
  it.press('approve');
  assert.deepEqual(it.taken(), [APPROVE(own, 11, 12)]);
});

test('two quick presses send one intent', () => {
  for (const presses of [['approve', 'approve'], ['approve', 'reject', 'confirm-reject'], ['reject', 'confirm-reject', 'confirm-reject', 'approve']]) {
    const it = opened();
    for (const action of presses) it.press(action);
    assert.equal(it.taken().length, 1, presses.join());
  }
});

test('a press in the moment of a change names what was on the screen', () => {
  const changed = publicVersion({ text: 'Dates are written as numbers.' });
  const it = openedPublic();
  it.change({ details: [detail(changed, 21)], previews: [preview(changed, 22, [])], projects: projects({ [DOCS_SITE.id]: false }) });
  it.press('approve');
  assert.deepEqual(it.taken(), [APPROVE(own, 5, 6)]);
  it.supply({});
  assert.equal(it.row(), 1, 'the change does not end the wait');
});

test('a press in the moment in which a newer state is withheld sends nothing: it was not offered on the screen', () => {
  const it = opened();
  it.supply({ details: [detail(version({ text: 'Another text.' }), 9)] });
  it.change({ details: [detail(plain, 10)] });
  it.press('approve');
  assert.deepEqual(it.taken(), []);
});

test('after an answer new data changes nothing until the result is there; then it is a change', () => {
  const it = opened();
  it.press('approve');
  it.taken();
  const changed = version({ text: 'Another text.' });
  it.supply({ details: [detail(changed, 8)] });
  assert.deepEqual([it.row(), it.session.shown?.detail.order], [1, 5]);
  for (const outcome of [{ is: 'sent' }, { is: 'proof' }, { is: 'sent' }]) {
    it.supply({ results: [result(plain, 'approve', 20 + it.view.results.length, outcome)] });
    assertNoYes(it, outcome.is);
    assert.equal(it.row(), 1);
  }
  it.supply({ status: 'signed-out', results: [result(plain, 'approve', 30, { is: 'signed-out' })] });
  it.supply({ status: 'ready' });
  assert.deepEqual([it.row(), it.actions()], [11, ['go-on']]);
  it.press('go-on');
  it.press('approve');
  assert.deepEqual(it.taken(), [APPROVE(changed, 8)]);
});

// ---- reject ----

test('Reject asks first; only the confirmation sends', () => {
  const it = opened();
  it.press('reject');
  assert.deepEqual([it.taken(), it.focus, it.actions()], [[], START, ['back', 'confirm-reject']]);
  assertNoYes(it, 'in the confirmation');
  it.press('confirm-reject');
  assert.deepEqual([it.taken(), it.row(), it.focus], [[REJECT(plain)], 1, START]);
});

for (const [how, leave] of [['Back', (it) => it.press('back')], ['Escape or the close button', (it) => it.close()]]) {
  test(`${how} goes from the confirmation to the rule, with the focus on "Reject"`, () => {
    const it = opened();
    it.press('reject');
    leave(it);
    assertAnswers(it);
    assert.deepEqual([it.taken(), it.focus], [[], { is: 'action', action: 'reject' }]);
    it.press('confirm-reject');
    assert.deepEqual(it.taken(), [], 'the confirmation is not open any more');
  });
}

test('a change during the confirmation ends it: the new state comes first', () => {
  const it = opened();
  it.press('reject');
  it.supply({ details: [detail(version({ text: 'Another text.' }), 9)] });
  assert.deepEqual([it.row(), it.actions(), it.focus], [11, ['go-on'], START]);
  it.press('confirm-reject');
  assert.deepEqual(it.taken(), []);
  it.press('go-on');
  assert.equal(it.session.modal?.step, 'read');
  assertAnswers(it);
});

test('a missing preview does not stop a rejection, before or during the confirmation', () => {
  const it = openedPublic();
  it.press('reject');
  it.supply({ previews: [preview(own, 9, 'unread')] });
  assert.deepEqual(it.actions(), ['back', 'confirm-reject']);
  it.press('confirm-reject');
  assert.deepEqual(it.taken(), [REJECT(own)]);
});

// ---- the result "stored" ----

for (const [action, presses] of [['approve', ['approve']], ['reject', ['reject', 'confirm-reject']]]) {
  test(`"stored" after ${action} closes the open modal, with a short message`, () => {
    const [, first, second, third] = five();
    const it = screen(view({ proposals: read([first, second, third]) }));
    it.open(second);
    it.supply({ details: [detail(second, 5)] });
    presses.forEach((each) => it.press(each));
    it.taken();
    it.supply({ proposals: read([first, third]), results: [result(second, action, 9, { is: 'stored', version: null })] });
    assert.deepEqual([it.offer(), it.taken(), it.focus], [null, [], TILE(third)]);
    assert.deepEqual(
      it.session.messages.map(({ subject, about, result: of }) => [subject.id, about, of.action]),
      [[second.id, second.text, action]],
    );
  });
}

test('"stored" when the tile is still there: the focus goes to it, and when it goes away to the one in its place', () => {
  const [, first, second, third] = five();
  const it = screen(view({ proposals: read([first, second, third]) }));
  it.open(second);
  it.supply({ details: [detail(second, 5)] });
  it.press('approve');
  it.supply({ results: [result(second, 'approve', 9, { is: 'stored', version: null })] });
  assert.deepEqual(it.focus, TILE(second));
  it.supply({ proposals: read([first, third]) }, { focused: { kind: 'proposal', id: second.id } });
  assert.deepEqual(it.focus, TILE(third));
});

test('"stored" and a newer version of the same rule waits: the focus goes to its tile', () => {
  const [, first, second, third] = five();
  const next = { ...second, id: 'v-dependency-2', number: 2 };
  const it = screen(view({ proposals: read([first, second, third]) }));
  it.open(second);
  it.supply({ details: [detail(second, 5)] });
  it.press('reject');
  it.press('confirm-reject');
  it.supply({ proposals: read([first, third, next]), results: [result(second, 'reject', 9, { is: 'stored', version: null })] });
  assert.deepEqual(it.focus, TILE(next));
});

test('"stored" after closing: a message, no modal, and the focus stays if its tile is there', () => {
  const [, first, second, third] = five();
  const it = screen(view({ proposals: read([first, second, third]) }));
  it.open(second);
  it.supply({ details: [detail(second, 5)] });
  it.press('approve');
  it.close();
  it.taken();
  it.supply(
    { proposals: read([first, third]), results: [result(second, 'approve', 9, { is: 'stored', version: null })] },
    { focused: { kind: 'proposal', id: first.id } },
  );
  assert.deepEqual([it.offer(), it.taken(), it.focus], [null, [], null]);
  assert.deepEqual(it.session.messages.map(({ about }) => about), [second.text]);
  it.press('close-message', { message: 9 });
  assert.deepEqual([it.session.messages, it.focus], [[], TAB]);
});

const STORED = { is: 'stored', version: null };
/** Three waiting rules with their details. */
function three() {
  const [, first, second, third] = five();
  const it = screen(view({ proposals: read([first, second, third]), details: [detail(first, 5), detail(second, 6), detail(third, 7)] }));
  return { it, first, second, third };
}
function answer(it, of, action) {
  it.open(of);
  for (const each of action === 'approve' ? ['approve'] : ['reject', 'confirm-reject']) it.press(each);
}

test('a result that closes its modal keeps the message that was held back: both are there', () => {
  const { it, first, second } = three();
  answer(it, first, 'approve');
  it.close();
  it.open(second);
  it.supply({ results: [result(first, 'approve', 10, STORED)] });
  it.press('reject');
  it.press('confirm-reject');
  it.supply({ results: [result(first, 'approve', 10, STORED), result(second, 'reject', 12, STORED)] });
  assert.equal(it.offer(), null);
  assert.deepEqual(it.messages(), [`10: ${first.text}`, `12: ${second.text}`]);
});

test('two results in one update have a message each, in the order of their numbers', () => {
  const { it, first, second } = three();
  for (const of of [first, second]) {
    answer(it, of, 'approve');
    it.close();
  }
  it.supply({ results: [result(first, 'approve', 12, STORED), result(second, 'approve', 10, STORED)] });
  assert.deepEqual(it.messages(), [`10: ${second.text}`, `12: ${first.text}`]);
});

test('two results of one item in one update are taken in the order of their numbers, not of the list', () => {
  const { it, first } = three();
  answer(it, first, 'approve');
  it.supply({ results: [result(first, 'approve', 12, STORED), result(first, 'approve', 10, { is: 'sent' })] });
  assert.deepEqual([it.offer(), it.messages()], [null, [`12: ${first.text}`]]);
});

for (const status of ['offline', 'signed-out', 'error']) {
  test(`results one after the other while the screen is "${status}": when the tabs are back, each has its message`, () => {
    const { it, first, second } = three();
    for (const of of [first, second]) {
      answer(it, of, 'approve');
      it.close();
    }
    it.supply({ status });
    it.supply({ results: [result(first, 'approve', 10, STORED)] });
    it.supply({ results: [result(first, 'approve', 10, STORED), result(second, 'approve', 12, STORED)] });
    it.supply({ status: 'ready' });
    assert.deepEqual(it.messages(), [`10: ${first.text}`, `12: ${second.text}`]);
  });
}

test('messages that were held back while another modal was open are there when it closes, and the older one goes', () => {
  const { it, first, second, third } = three();
  for (const of of [first, second, third]) {
    answer(it, of, 'approve');
    it.close();
  }
  it.supply({ results: [result(first, 'approve', 10, STORED)] });
  assert.deepEqual(it.messages(), [`10: ${first.text}`]);
  it.open(first);
  it.supply({ results: [result(second, 'approve', 11, STORED)] });
  it.supply({ results: [result(second, 'approve', 11, STORED), result(third, 'approve', 12, STORED)] });
  it.close();
  assert.deepEqual(it.messages(), [`11: ${second.text}`, `12: ${third.text}`], 'the one that was on the screen is replaced');
});

test('results one after the other: a message goes only for a newer one after the person did something', () => {
  const answered = () => {
    const made = three();
    for (const of of [made.first, made.second]) {
      answer(made.it, of, 'approve');
      made.it.close();
    }
    return made;
  };
  const one = (of) => result(of, 'approve', 10, STORED);
  const two = (of) => result(of, 'approve', 11, STORED);
  for (const [what, act, isKept] of [
    ['nothing', () => {}, true],
    ['the same data again', (it) => it.supply({}), true],
    ['Kiblet away and back', (it) => ['offline', 'ready'].forEach((status) => it.supply({ status })), true],
    ['a tab', (it) => it.tab('proposals'), false],
    ['opened and closed a tile', (it, { third }) => [it.open(third), it.close()], false],
  ]) {
    const made = answered();
    const { it, first, second } = made;
    it.supply({ results: [one(first)] });
    act(it, made);
    it.supply({ results: [one(first), two(second)] });
    assert.deepEqual(it.messages(), [...(isKept ? [`10: ${first.text}`] : []), `11: ${second.text}`], `in between: ${what}`);
  }
});

test('"Try again" while Kiblet is away does not count for a message that is not on the screen then', () => {
  const { it, first, second } = three();
  for (const of of [first, second]) {
    answer(it, of, 'approve');
    it.close();
  }
  it.supply({ results: [result(first, 'approve', 10, STORED)] });
  it.supply({ status: 'offline' });
  it.press('retry');
  it.supply({ status: 'ready', results: [result(first, 'approve', 10, STORED), result(second, 'approve', 11, STORED)] });
  assert.deepEqual(it.messages(), [`10: ${first.text}`, `11: ${second.text}`]);
});

test('an answer that closes its modal, and the result of another one right after it: both messages are there', () => {
  const { it, first, second } = three();
  answer(it, first, 'approve');
  it.close();
  answer(it, second, 'approve');
  it.supply({ results: [result(second, 'approve', 10, STORED)] });
  it.supply({ results: [result(second, 'approve', 10, STORED), result(first, 'approve', 11, STORED)] });
  assert.deepEqual(it.messages(), [`10: ${second.text}`, `11: ${first.text}`]);
});

test('messages that waited behind a modal stay beside a result right after closing', () => {
  const { it, first, second, third } = three();
  for (const of of [first, second]) {
    answer(it, of, 'approve');
    it.close();
  }
  it.open(third);
  it.supply({ results: [result(first, 'approve', 10, STORED)] });
  it.close();
  it.supply({ results: [result(first, 'approve', 10, STORED), result(second, 'approve', 11, STORED)] });
  assert.deepEqual(it.messages(), [`10: ${first.text}`, `11: ${second.text}`]);
});

test('the message has the text that the modal showed, not an older one of the tile', () => {
  const it = screen(view(waiting(plain)));
  it.open(plain);
  it.supply({ details: [detail(version({ text: 'The text in the modal.' }), 5)] });
  it.supply({ results: [result(plain, 'approve', 12, STORED)] });
  assert.deepEqual(it.messages(), ['12: The text in the modal.']);
});

test('"Close this message" closes the message it belongs to and no other', () => {
  for (const [closed, stays] of [[10, 12], [12, 10]]) {
    const { it, first, second, third } = three();
    for (const of of [first, second]) {
      answer(it, of, 'approve');
      it.close();
    }
    it.open(third);
    it.supply({ results: [result(first, 'approve', 10, STORED), result(second, 'approve', 12, STORED)] });
    it.close();
    assert.equal(it.messages().length, 2);
    it.press('close-message', { message: closed });
    assert.deepEqual([it.messages(), it.focus], [[`${stays}: ${(stays === 10 ? first : second).text}`], TAB]);
    it.press('close-message', { message: stays });
    assert.deepEqual([it.messages(), it.focus], [[], TAB]);
  }
});

// The screen did not send these answers, so it has no text of its own for them.
for (const [what, arrange] of [
  ['its answer was on its way when the screen appeared', (of) => screen(view({ proposals: read([of]), results: [result(of, 'approve', 9, { is: 'sent' })] }))],
  ['the same, and its details are there', (of) => screen(view({ proposals: read([of]), details: [detail(of, 5)], results: [result(of, 'approve', 9, { is: 'sent' })] }))],
  ['it is open and was not answered here, and its details are there', (of) => {
    const it = screen(view({ proposals: read([of]), details: [detail(of, 5)] }));
    it.open(of);
    return it;
  }],
  ['it is open and was not answered here, and its details are being read', (of) => {
    const it = screen(view({ proposals: read([of]) }));
    it.open(of);
    return it;
  }],
]) {
  test(`the message names the rule when ${what}`, () => {
    for (const goes of [true, false]) {
      const it = arrange(plain);
      it.supply({ ...(goes ? { proposals: read([]), details: [] } : {}), results: [result(plain, 'approve', 12, STORED)] });
      assert.deepEqual(it.messages(), [`12: ${plain.text}`], goes ? 'the tile is gone with the result' : 'the tile is still there');
    }
  });
}

test('a stored answer leaves no second yes, also if the tile and the old details are still there', () => {
  const it = opened();
  it.press('approve');
  it.supply({ results: [result(plain, 'approve', 9, { is: 'stored', version: null })] });
  it.taken();
  it.open(plain);
  assert.deepEqual(it.taken(), [OPEN(plain)]);
  assertNoYes(it, 'the answer is stored');
  it.supply({ details: [detail(plain, 7)] });
  assertNoYes(it, 'details that were read before the answer');
});

test('an older result, and one from before the answer, are ignored', () => {
  const it = opened();
  it.supply({ results: [result(plain, 'approve', 7, { is: 'signed-out' })] });
  assert.equal(it.row(), 15, 'it was there before this screen, and the sign-in is there again');
  it.press('approve');
  it.supply({ results: [result(plain, 'approve', 6, { is: 'stored', version: null })] });
  assert.equal(it.row(), 1);
  it.supply({ results: [result(plain, 'approve', 7, { is: 'signed-out' })] });
  assert.equal(it.row(), 1, 'its number is not greater than the greatest one when the answer was sent');
});

test('a result with a lower number than anything in the data when the answer was sent is ignored, also if that was not shown yet', () => {
  for (const [ready, late, counts] of [[20, 12, 21], [null, 25, 31]]) {
    const it = opened();
    if (ready !== null) it.supply({ details: [detail(plain, ready)] });
    else it.change({ details: [detail(plain, 30)] });
    it.press('approve');
    it.supply({ results: [result(plain, 'approve', late, { is: 'stored', version: null })] });
    assert.equal(it.row(), 1, `number ${late}`);
    it.supply({ results: [result(plain, 'approve', counts, { is: 'stored', version: null })] });
    assert.equal(it.offer(), null, `number ${counts}`);
  }
});

// ---- the rows ----

const ending = (of, next = null) => ({ id: 'v-x-1', version: of, waiting: next });
const link = { kind: 'against', rule: other.rule, version: other.id, part: null };

for (const [what, row, actions, arrange] of [
  ['1: the answer is on its way', 1, [], (it) => it.press('approve')],
  ['2: the sign-in has ended', 2, ['sign-in'], (it) => it.supply({ status: 'signed-out' })],
  ['2: also when the item is gone', 2, ['sign-in'], (it) => it.supply({ status: 'signed-out', proposals: read([]) })],
  ['3: Kiblet does not answer', 3, [], (it) => it.supply({ status: 'offline' })],
  ['3: also when the details changed', 3, [], (it) => it.supply({ status: 'offline', details: [detail(version({ text: 'New.' }), 9)] })],
  ['8: read, and not there any more', 8, [], (it) => it.supply({ details: [detail(plain, 9, 'gone')] })],
  ['8: not in its list any more', 8, [], (it) => it.supply({ proposals: read([]) })],
  ['8: also when the details could not be read', 8, [], (it) => it.supply({ proposals: read([]), details: [detail(plain, 9, 'unread')] })],
  ['9: the details are read again', 9, [], (it) => it.supply({ details: [detail(plain, 9, 'reading')] })],
  ['9: the details are not there', 9, [], (it) => it.supply({ details: [] })],
  ['10: the details could not be read', 10, ['read-again'], (it) => it.supply({ details: [detail(plain, 9, 'unread')] })],
  ['11: the text changed', 11, ['go-on'], (it) => it.supply({ details: [detail(version({ text: 'New.' }), 9)] })],
  ['11: before an unknown state', 11, ['go-on'], (it) => it.supply({ details: [detail(version({ state: 'paused' }), 9)] })],
]) {
  test(`row ${what}`, () => {
    const it = opened();
    arrange(it);
    it.taken();
    assert.deepEqual([it.row(), it.actions(), it.focus], [row, actions, START]);
    for (const action of ACTIONS.filter((each) => !actions.includes(each))) it.press(action);
    assert.deepEqual([it.taken(), it.row()], [[], row], 'what is not offered does nothing');
  });
}

for (const [what, row, actions, of, content] of [
  ['12: an unknown state', 12, [], version({ state: 'paused' }), {}],
  ['12: before a missing text', 12, [], version({ state: 'paused' }), { ends: [ending(null)] }],
  ['13: the text of a rule that the yes ends', 13, ['reject'], plain, { ends: [ending(other), ending(null)] }],
  ['13: the text of a version that goes away', 13, ['reject'], plain, { ends: [ending(other, { id: 'v-y-2', version: null })] }],
  ['13: the text of the rule it goes against', 13, ['reject'], plain, { clashes: [{ link, other: null }] }],
  ['13: the text of a rule of which it replaces a part', 13, ['reject'], plain, { partly: [{ part: 'one', other: null }] }],
  ['13: before a missing preview', 13, ['reject'], own, { clashes: [{ link, other: null }] }],
  ['14: the preview is missing', 14, ['read-again', 'reject'], own, {}],
]) {
  test(`row ${what}`, () => {
    const it = opened(content, of);
    assert.deepEqual([it.row(), it.actions()], [row, actions]);
    for (const action of ACTIONS.filter((each) => !actions.includes(each))) it.press(action);
    assert.deepEqual(it.taken(), [], 'what is not offered sends nothing');
  });
}

for (const [what, over] of [
  ['Kiblet stops answering', { status: 'offline' }],
  ['the sign-in ends for another reason', { status: 'signed-out' }],
  ['the item is not in its list any more', { proposals: read([]) }],
  ['the details are gone', { details: [detail(plain, 9, 'gone')] }],
]) {
  test(`row 1 stays when ${what}`, () => {
    const it = opened();
    it.press('approve');
    it.supply(over);
    assert.deepEqual([it.taken(), it.row(), it.actions()], [[APPROVE(plain, 5)], 1, []]);
    ACTIONS.forEach((action) => it.press(action));
    assert.deepEqual([it.taken(), it.row()], [[], 1]);
  });
}

test('row 13: the rejection of a rule with a missing text is sent', () => {
  const it = opened({ clashes: [{ link, other: null }] });
  it.press('reject');
  it.press('confirm-reject');
  assert.deepEqual(it.taken(), [REJECT(plain)]);
});

test('row 15 with everything that a yes can touch', () => {
  const it = opened({
    inForce: approved({ rule: plain.rule }),
    ends: [ending(other, { id: 'v-y-2', version: version({ id: 'v-y-2' }) })],
    clashes: [{ link, other }],
    partly: [{ part: 'one', other }],
  });
  assertAnswers(it);
});

test('row 8: a list that could not be read again says nothing about the item', () => {
  for (const proposals of [{ state: 'out-of-date', items: [] }, { state: 'unread' }]) {
    const it = opened();
    it.supply({ proposals });
    assertAnswers(it, proposals.state);
  }
});

test('row 8 ends with details that were read after the item left its list, not with older ones', () => {
  const it = opened();
  it.supply({ proposals: read([]), details: [detail(plain, 7)] });
  assert.equal(it.row(), 8, 'read before it was seen that the item is gone');
  it.supply({ details: [detail(plain, 7)] });
  assert.equal(it.row(), 8);
  it.supply({ details: [detail(plain, 12)] });
  assertAnswers(it);
  it.supply({});
  assertAnswers(it, 'the same data again');
});

test('rows 9 and 10: the first details are no change, also after a failure', () => {
  const it = screen(view(waiting(plain)));
  it.open(plain);
  it.supply({ details: [detail(plain, 3, 'reading')] });
  assert.equal(it.row(), 9);
  it.supply({ details: [detail(plain, 3, 'unread')] });
  assert.equal(it.row(), 10);
  it.supply({ details: [detail(plain, 4)] });
  assertAnswers(it);
});

test('details that are read again and are the same are no change; other ones are', () => {
  const it = opened();
  it.supply({ details: [detail(plain, 9, 'reading')] });
  it.supply({ details: [detail(plain, 9)] });
  assertAnswers(it);
  it.supply({ details: [detail(plain, 12, 'unread')] });
  it.supply({ details: [detail(version({ reason: 'Another one.' }), 13)] });
  assert.equal(it.row(), 11);
});

test('"Read it again" asks for the item, once for two quick presses', () => {
  const it = opened();
  it.supply({ details: [detail(plain, 9, 'unread')] });
  it.press('read-again');
  assert.deepEqual(it.focus, START);
  it.press('read-again');
  assert.deepEqual(it.taken(), [OPEN(plain)]);
  it.supply({ details: [detail(plain, 14, 'unread')] });
  it.press('read-again');
  assert.deepEqual(it.taken(), [OPEN(plain)], 'after another failure it can be asked again');
});

test('late details with a lower number bring nothing back', () => {
  const it = opened();
  const changed = version({ text: 'Another text.' });
  it.supply({ details: [detail(changed, 9)] });
  it.supply({ details: [detail(plain, 7)] });
  assert.equal(it.row(), 11);
  it.press('go-on');
  it.press('approve');
  assert.deepEqual(it.taken(), [APPROVE(changed, 9)]);
});

test('details that are missing for a moment do not let older ones in', () => {
  const it = opened();
  it.supply({ details: [detail(version({ text: 'Another text.' }), 9)] });
  it.supply({ details: [] });
  assertNoYes(it);
  it.supply({ details: [detail(plain, 7)] });
  assertNoYes(it, 'number 9 was on the screen already');
});

// ---- a change withholds every answer (FR-017) ----

test('a change withholds every answer until the person goes on; the yes then names the new state', () => {
  const it = opened();
  const changed = version({ text: 'Another text.' });
  it.supply({ details: [detail(changed, 9)] });
  assertNoYes(it);
  assert.deepEqual(it.actions(), ['go-on']);
  it.press('go-on');
  assert.deepEqual([it.taken(), it.focus], [[], START]);
  assertAnswers(it);
  it.press('approve');
  assert.deepEqual(it.taken(), [APPROVE(changed, 9)]);
});

test('"Go on" is for the state on the screen: a further change in that moment is a new one', () => {
  const it = opened();
  it.supply({ details: [detail(version({ text: 'Second.' }), 9)] });
  it.change({ details: [detail(version({ text: 'Third.' }), 10)] });
  it.press('go-on');
  it.supply({});
  assert.equal(it.row(), 11);
  assertNoYes(it);
});

test('it changes back before the person goes on: nothing is left', () => {
  const it = opened();
  it.supply({ details: [detail(version({ text: 'Second.' }), 9)] });
  it.supply({ details: [detail(plain, 10)] });
  assertAnswers(it);
});

test('a change that came while the modal was closed: opened again, the new state is simply read', () => {
  const it = opened();
  it.close();
  const changed = version({ text: 'Another text.' });
  it.supply({ details: [detail(changed, 9)] });
  it.open(plain);
  assertAnswers(it, 'no answer was sent, so nothing is compared');
});

test('a change that came while an answer was on its way and the modal was closed is shown as a change', () => {
  const it = opened();
  it.press('approve');
  it.close();
  it.supply({ details: [detail(version({ text: 'Another text.' }), 9)] });
  it.open(plain);
  assert.equal(it.row(), 1);
  it.taken();
  it.supply({ status: 'signed-out', results: [result(plain, 'approve', 12, { is: 'signed-out' })] });
  assert.equal(it.row(), 2);
  it.supply({ status: 'ready' });
  assert.equal(it.row(), 11);
  assertNoYes(it);
});

// ---- the preview and the public flags ----

test('row 10: "Read it again" asks for the preview too, so an old failure of it does not count as the present one', () => {
  for (const [what, previews] of [['a failure', [preview(own, 3, 'unread')]], ['none', []]]) {
    const it = screen(view({ ...waiting(own), details: [detail(own, 4, 'unread')], previews }));
    it.open(own);
    assert.deepEqual([it.row(), it.actions()], [10, ['read-again']], what);
    it.press('read-again');
    it.taken();
    it.supply({ details: [detail(own, 8)] });
    assert.deepEqual([it.row(), it.actions()], [14, ['reject']], `${what}: the preview is being read`);
    it.supply({ previews: [preview(own, 9, 'unread')] });
    assert.deepEqual([it.row(), it.actions()], [14, ['read-again', 'reject']], `${what}: this read failed too`);
    it.supply({ previews: [preview(own, 10)] });
    assertAnswers(it, what);
  }
});

test('row 10: a preview that is being read when "Read it again" is pressed ends under its own number', () => {
  for (const content of [undefined, 'unread']) {
    const it = screen(view({ ...waiting(own), details: [detail(own, 4, 'unread')], previews: [preview(own, 5, 'reading')] }));
    it.open(own);
    it.press('read-again');
    it.taken();
    it.supply({ details: [detail(own, 8)], previews: [preview(own, 5, content)] });
    if (content === undefined) assertAnswers(it, 'with content');
    else assert.deepEqual([it.row(), it.actions()], [14, ['read-again', 'reject']], 'with a failure');
  }
});

test('row 14: no yes without the preview; "Read it again" is not offered while it is read', () => {
  const it = screen(view(waiting(own)));
  it.open(own);
  it.supply({ details: [detail(own, 5)], previews: [preview(own, 6, 'reading')] });
  assert.deepEqual([it.row(), it.actions()], [14, ['reject']]);
  it.taken();
  assertNoYes(it);
  it.supply({ previews: [preview(own, 6, 'unread')] });
  assert.deepEqual([it.row(), it.actions()], [14, ['read-again', 'reject']]);
  assertNoYes(it);
  it.press('read-again');
  assert.deepEqual(it.focus, START);
  it.press('read-again');
  assert.deepEqual(it.taken(), [OPEN(own)]);
  it.supply({ previews: [preview(own, 9)] });
  assertAnswers(it, 'the first arrival is no change');
  it.press('approve');
  assert.deepEqual(it.taken(), [APPROVE(own, 5, 9)]);
});

test('a preview that was there: read again, not read, then the same', () => {
  const it = openedPublic();
  it.supply({ previews: [preview(own, 9, 'reading')] });
  assert.deepEqual([it.row(), it.actions()], [14, ['reject']]);
  it.supply({ previews: [preview(own, 9, 'unread')] });
  assert.deepEqual([it.row(), it.actions()], [14, ['read-again', 'reject']]);
  it.supply({ previews: [] });
  assert.deepEqual([it.row(), it.actions()], [14, ['read-again', 'reject']], 'missing is like not read');
  it.supply({ previews: [preview(own, 12)] });
  assertAnswers(it);
});

test('a preview that was there and goes away is missing, not unread, whatever it was; an older one does not come back', () => {
  for (const content of [undefined, 'reading', 'unread']) {
    const it = openedPublic();
    if (content !== undefined) it.supply({ previews: [preview(own, 9, content)] });
    it.supply({ previews: [] });
    assert.deepEqual([it.row(), it.actions()], [14, ['read-again', 'reject']], `after ${content ?? 'content'}`);
    assert.notEqual(it.session.shown.preview?.content, 'unread', `after ${content ?? 'content'}`);
    assertNoYes(it);
    it.supply({ previews: [preview(own, 3, [])] });
    assert.equal(it.row(), 14, 'an older one');
    it.supply({ previews: [preview(own, 12)] });
    assertAnswers(it, 'the same content is no change');
  }
});

test('a preview that was there: read again, not read, then another one', () => {
  const it = openedPublic();
  it.supply({ previews: [preview(own, 9, 'reading')] });
  it.supply({ previews: [preview(own, 9, 'unread')] });
  it.supply({ previews: [preview(own, 12, [])] });
  assert.deepEqual([it.row(), it.actions()], [11, ['go-on']]);
  assertNoYes(it);
  it.press('go-on');
  it.press('approve');
  assert.deepEqual(it.taken(), [APPROVE(own, 5, 12)]);
});

test('the details change while the preview is unread: first the change, then the missing preview, which is still compared', () => {
  const it = openedPublic();
  const changed = publicVersion({ reason: 'Another one.' });
  it.supply({ previews: [preview(own, 9, 'unread')] });
  it.supply({ details: [detail(changed, 10)] });
  assert.equal(it.row(), 11);
  it.press('go-on');
  assert.equal(it.row(), 14);
  assertNoYes(it);
  it.supply({ previews: [preview(own, 12, [])] });
  assert.equal(it.row(), 11, 'other than the preview that the person saw before');
  it.supply({ previews: [preview(own, 13)] });
  assertAnswers(it);
});

test('a preview that came and changed while the details were being read was never on the screen: it is not what counts', () => {
  const it = screen(view(waiting(own)));
  it.open(own);
  it.supply({ details: [detail(own, 5)], previews: [preview(own, 6, 'unread')] });
  it.supply({ details: [detail(own, 7, 'reading')], previews: [preview(own, 8, [])] });
  it.supply({ details: [detail(own, 7)], previews: [preview(own, 9)] });
  assertAnswers(it, 'the first preview that the person sees');
  it.supply({ previews: [preview(own, 10, [])] });
  assert.equal(it.row(), 11, 'other than the one that was on the screen');
  it.taken();
  assertNoYes(it);
});

test('only the preview changes: no yes until the person goes on', () => {
  const it = openedPublic();
  it.supply({ previews: [preview(own, 9, [variant(own, { leftOut: [{ link, canAppear: true }] })])] });
  assert.equal(it.row(), 11);
  assertNoYes(it);
  it.press('go-on');
  it.press('approve');
  assert.deepEqual(it.taken(), [APPROVE(own, 5, 9)]);
});

/** A preview that also names a private project, one that would get the rule if it became public. */
const withPrivate = [variant(own, { projects: [DOCS_SITE, WEBSHOP] })];
const flags = (value) => ({ projects: projects({ [WEBSHOP.id]: value }) });
function openedWithPrivate() {
  const it = screen(view(waiting(own)));
  it.open(own);
  it.supply({ details: [detail(own, 5)], previews: [preview(own, 6, withPrivate)] });
  it.taken();
  assertAnswers(it);
  return it;
}

// Each with the old number of the preview, and with a new number and the same content.
for (const [how, renew] of [['its old number', () => ({})], ['a new number', (order) => ({ previews: [preview(own, order, withPrivate)] })]]) {
  test(`a private project of the preview becomes public, the preview stays the same with ${how}: no yes until "Go on"`, () => {
    const it = openedWithPrivate();
    it.supply({ ...flags(true), ...renew(20) });
    assert.deepEqual([it.row(), it.actions()], [11, ['go-on']]);
    assertNoYes(it, 'webshop would get the rule now');
    it.press('go-on');
    assertAnswers(it);
    it.press('approve');
    assert.deepEqual(it.taken(), [APPROVE(own, 5, renew(20).previews ? 20 : 6)]);
  });

  test(`it is private again before the person goes on, with ${how}: no change is left`, () => {
    const it = openedWithPrivate();
    it.supply({ ...flags(true), ...renew(20) });
    it.supply({ ...flags(false), ...renew(21) });
    assertAnswers(it);
    it.press('approve');
    assert.deepEqual(it.taken(), [APPROVE(own, 5, renew(21).previews ? 21 : 6)]);
  });

  test(`it is private again after the person went on, with ${how}: a new change`, () => {
    const it = openedWithPrivate();
    it.supply({ ...flags(true), ...renew(20) });
    it.press('go-on');
    it.supply({ ...flags(false), ...renew(21) });
    assert.equal(it.row(), 11);
    assertNoYes(it);
    it.press('go-on');
    assertAnswers(it);
  });

  test(`the flag changes while the preview is unread, with ${how}: a change when it is back`, () => {
    const it = openedWithPrivate();
    it.supply({ previews: [preview(own, 15, 'unread')] });
    it.supply(flags(true));
    assert.equal(it.row(), 14, 'the missing preview decides');
    assertNoYes(it);
    it.supply({ previews: [preview(own, 22, withPrivate)] });
    assert.equal(it.row(), 11);
    assertNoYes(it);
  });
}

test('a project of the preview that is not in the list any more is a change; one that is not in the preview is none', () => {
  const it = openedWithPrivate();
  it.supply({ projects: projects({ [STARTER_KIT.id]: false }) });
  assertAnswers(it, 'starter-kit is not in this preview');
  it.supply(flags(null));
  assert.equal(it.row(), 11);
  assertNoYes(it);
});

// ---- the project of the rule is not public any more (FR-014) ----

const ownFlag = (value) => ({ projects: projects({ [DOCS_SITE.id]: value }) });
/** The person went on with the state in which the own project has this flag. */
function wentOnWith(flag) {
  const it = openedPublic();
  it.supply(ownFlag(flag));
  assert.deepEqual([it.row(), it.actions()], [11, ['go-on']]);
  assertNoYes(it, 'the change comes first');
  it.press('go-on');
  return it;
}
for (const [what, flag] of [['is private now', false], ['is not in the list any more', null]]) {
  test(`the project of the rule ${what}: after "Go on" the yes has no statement and names no preview`, () => {
    const it = wentOnWith(flag);
    assertAnswers(it);
    it.press('approve');
    assert.deepEqual(it.taken(), [APPROVE(own, 5)]);
  });

  test(`the project of the rule ${what}: the yes needs no preview`, () => {
    for (const previews of [[preview(own, 9, 'reading')], [preview(own, 9, 'unread')], []]) {
      const it = wentOnWith(flag);
      it.supply({ previews });
      assertAnswers(it, JSON.stringify(previews));
      it.press('approve');
      assert.deepEqual(it.taken(), [APPROVE(own, 5)]);
    }
  });

  test(`the project of the rule ${what}, and then it is public again: a new change, and the statement only after "Go on"`, () => {
    const it = wentOnWith(flag);
    it.supply(ownFlag(true));
    assert.equal(it.row(), 11);
    assertNoYes(it);
    it.press('go-on');
    assertAnswers(it);
    it.press('approve');
    assert.deepEqual(it.taken(), [APPROVE(own, 5, 6)]);
  });

  test(`the project of the rule ${what} from the start: the yes has no statement`, () => {
    const it = screen(view({ ...waiting(own), ...ownFlag(flag), details: [detail(own, 5)], previews: [preview(own, 6)] }));
    it.open(own);
    assertAnswers(it);
    it.press('approve');
    assert.deepEqual(it.taken(), [OPEN(own), APPROVE(own, 5)]);
  });
}

test('public again while the preview is unread: the yes stays without the statement until the change can be shown', () => {
  const it = wentOnWith(false);
  it.supply({ ...ownFlag(true), previews: [preview(own, 9, 'unread')] });
  assertAnswers(it);
  it.supply({ previews: [preview(own, 12)] });
  assert.equal(it.row(), 11);
  assertNoYes(it);
});

test('private while the preview is unread: no yes until the preview is there and the person went on', () => {
  const it = openedPublic();
  it.supply({ ...ownFlag(false), previews: [preview(own, 9, 'unread')] });
  assert.equal(it.row(), 14, 'the person went on with a public project, so the preview is missing');
  it.supply({ previews: [preview(own, 12)] });
  assert.equal(it.row(), 11);
  assertNoYes(it);
  it.press('go-on');
  it.press('approve');
  assert.deepEqual(it.taken(), [APPROVE(own, 5)]);
});

test('the preview does not name the project of the rule: its flag counts all the same', () => {
  const unnamed = [preview(own, 6, [variant(own, { projects: [] })])];
  for (const [flag, order] of [[true, 6], [false, null], [null, null]]) {
    const it = screen(view({ ...waiting(own), ...ownFlag(flag), details: [detail(own, 5)], previews: unnamed }));
    it.open(own);
    it.press('approve');
    assert.deepEqual(it.taken(), [OPEN(own), APPROVE(own, 5, order)], String(flag));
  }
});

test('the details say private and the list says public: no statement, that yes covers less', () => {
  const of = publicVersion({ project: { ...DOCS_SITE, public: false } });
  const it = screen(view({ ...waiting(of), details: [detail(of, 5)], previews: [preview(of, 6)] }));
  it.open(of);
  assertAnswers(it);
  it.press('approve');
  assert.deepEqual(it.taken(), [OPEN(of), APPROVE(of, 5)]);
});

// ---- the sign-in ----

/** An answer that came back with "signed-out", from the open modal. */
function signedOut(status = 'signed-out') {
  const it = opened();
  it.press('approve');
  it.supply({ status, results: [result(plain, 'approve', 9, { is: 'signed-out' })] });
  assert.deepEqual([it.row(), it.actions()], [2, ['sign-in']]);
  it.taken();
  return it;
}

for (const [what, statuses] of [
  ['signed-out, ready', ['signed-out', 'ready']],
  ['with "offline" between', ['signed-out', 'offline', 'ready']],
  ['with "offline" before and after', ['offline', 'signed-out', 'offline', 'ready']],
]) {
  test(`the result "signed-out" stops deciding with the new sign-in: ${what}`, () => {
    const it = signedOut('ready');
    for (const status of statuses) {
      assertNoYes(it, `before ${status}`);
      it.supply({ status });
    }
    assertAnswers(it);
    it.press('approve');
    assert.deepEqual(it.taken(), [APPROVE(plain, 5)]);
  });
}

test('the result "signed-out" decides while no sign-in ended: "ready" or "offline" alone does not end it', () => {
  const it = signedOut('ready');
  it.supply({ status: 'offline' });
  it.supply({ status: 'ready' });
  assert.equal(it.row(), 2);
  assertNoYes(it);
});

test('after the new sign-in "offline" is only offline', () => {
  const it = signedOut();
  it.supply({ status: 'ready' });
  it.supply({ status: 'offline' });
  assert.deepEqual([it.row(), it.actions()], [3, []]);
  it.supply({ status: 'ready' });
  assertAnswers(it);
});

test('the result "signed-out" that arrives only after the new sign-in decides nothing', () => {
  const it = opened();
  it.press('approve');
  it.supply({ status: 'signed-out' });
  it.supply({ status: 'ready' });
  assert.equal(it.row(), 1, 'the answer has no result yet');
  it.supply({ results: [result(plain, 'approve', 9, { is: 'signed-out' })] });
  assertAnswers(it);
});

test('the same with the modal closed in between', () => {
  const it = opened();
  it.press('approve');
  it.close();
  it.supply({ status: 'signed-out', results: [result(plain, 'approve', 9, { is: 'signed-out' })] });
  it.supply({ status: 'offline' });
  it.supply({ status: 'ready' });
  it.open(plain);
  assertAnswers(it);
});

test('"Sign in again" in the modal sends its own intent', () => {
  const it = signedOut();
  it.press('sign-in');
  assert.deepEqual(it.taken(), [{ name: 'studio-rules-sign-in', detail: {} }]);
});

// ---- the whole screen ----

test('"Try again", "Check the address" and "Sign in again" are one intent each, without content', () => {
  for (const [status, action, name] of [
    ['offline', 'retry', 'studio-rules-retry'],
    ['error', 'retry', 'studio-rules-retry'],
    ['ready', 'retry', 'studio-rules-retry'],
    ['offline', 'check-address', 'studio-rules-check-address'],
    ['signed-out', 'sign-in', 'studio-rules-sign-in'],
  ]) {
    const it = screen(view({ proposals: { state: 'out-of-date', items: [] } }), status);
    it.press(action);
    assert.deepEqual(it.taken(), [{ name, detail: {} }]);
  }
});

test('tabs and "See approved rules" stay in the screen', () => {
  const it = screen();
  it.tab('questions');
  assert.equal(it.session.tab, 'questions');
  it.press('see-rules');
  assert.deepEqual([it.session.tab, it.focus, it.taken()], ['rules', TAB, []]);
});

test('no result changes the tab', () => {
  const it = opened();
  it.press('approve');
  it.close();
  it.tab('questions');
  it.supply({ results: [result(plain, 'approve', 9, { is: 'stored', version: null })] });
  assert.deepEqual([it.session.tab, it.session.messages.length], ['questions', 1]);
});

test('a new state of the whole screen has the focus on its start line; back to "ready" on the selected tab', () => {
  const it = screen();
  for (const status of ['offline', 'signed-out']) {
    it.supply({ status });
    assert.deepEqual(it.focus, START, status);
    it.supply({ status: 'ready' });
    assert.deepEqual(it.focus, TAB);
  }
});

test('nothing opens while the screen shows no tiles', () => {
  const it = screen(view(waiting(plain)));
  it.supply({ status: 'offline' });
  it.open(plain);
  assert.deepEqual([it.taken(), it.offer()], [[], null]);
  it.supply({ status: 'ready' });
  it.open(plain);
  assert.deepEqual(it.taken(), [OPEN(plain)]);
});

test('a modal that is closed while Kiblet does not answer: the start line of that state', () => {
  const it = opened();
  it.supply({ status: 'offline' });
  it.close();
  assert.deepEqual(it.focus, START);
});

// ---- results that this phase does not present yet ----

const REFUSED = (why, more = {}) => ({ is: 'refused', refusal: { why, ...more } });
/** These withhold the yes in every phase, as long as the details stay as they are. */
const NEVER_A_YES = [
  { is: 'lost' },
  { is: 'not-checked' },
  { is: 'something-new' },
  REFUSED('answered', { answer: { yes: true, by: 'Ada', at: '2026-12-30T09:00:00Z' } }),
  REFUSED('newer-version', { next: { kind: 'proposal', id: 'v-tests-2' } }),
  REFUSED('rule-ended'),
  REFUSED('replaced-not-in-force'),
  REFUSED('reach'),
  REFUSED('separate-yes'),
];
/** After these the answers are back, with a sentence. The rows that they add to are in session-answers.test.mjs. */
const GIVES_BACK = [{ is: 'no-proof' }, { is: 'not-stored' }, REFUSED('wait', { seconds: 30 }), REFUSED('something-else'), REFUSED('something-new')];

/** After an answer comes `outcome`; then everything that ends other states. No step may offer a yes. */
function assertStaysShut(outcome, closedBefore) {
  const it = opened();
  it.press('approve');
  it.taken();
  if (closedBefore) it.close();
  it.supply({ results: [result(plain, 'approve', 9, outcome)] });
  if (closedBefore) it.open(plain);
  // After the refusal of a newer version the tile of the old one opens the newer one.
  const opens = OPEN(outcome.refusal?.next ?? plain);
  assert.deepEqual(it.taken(), closedBefore ? [opens] : [], 'the result itself sends nothing');
  assertNoYes(it, 'when the result is there');
  it.supply({});
  assertNoYes(it, 'after the same data again');
  it.supply({ details: [detail(plain, 7)] });
  assertNoYes(it, 'after details from before the result');
  for (const status of ['signed-out', 'offline', 'ready']) {
    it.supply({ status });
    assertNoYes(it, `after ${status}`);
  }
  it.close();
  it.open(plain);
  assert.deepEqual(it.taken(), [opens]);
  assertNoYes(it, 'after closing and opening');
}
for (const outcome of NEVER_A_YES) {
  const name = outcome.refusal?.why ?? outcome.is;
  test(`the result "${name}" leaves no yes open, in the open and in the closed modal`, () => {
    assertStaysShut(outcome, false);
    assertStaysShut(outcome, true);
  });
}
for (const outcome of GIVES_BACK) {
  const name = `${outcome.is}${outcome.refusal ? `, ${outcome.refusal.why}` : ''}`;
  test(`after the result "${name}" the answers are back: one yes, for what is on the screen, and never for a change`, () => {
    const it = opened();
    it.press('approve');
    it.taken();
    it.supply({ results: [result(plain, 'approve', 9, outcome)] });
    assertAnswers(it);
    it.supply({ details: [detail(version({ text: 'Another text.' }), 11)] });
    assert.equal(it.row(), 11);
    assertNoYes(it, 'the change comes first');
    it.supply({ details: [detail(plain, 12)] });
    it.press('approve');
    it.press('approve');
    assert.deepEqual(it.taken(), [APPROVE(plain, 12)]);
  });
}

test('details with an answer offer no yes, whoever gave it', () => {
  const answered = version({ answer: { yes: false, by: 'Ada', at: '2026-12-30T09:00:00Z' } });
  const it = opened({}, answered);
  assert.equal(it.row(), 7);
  assertNoYes(it);
});

test('results that were there before the screen: no yes while one is on its way or lost, and no message for a stored one', () => {
  for (const [outcome, row] of [[{ is: 'sent' }, 1], [{ is: 'proof' }, 1], [{ is: 'lost' }, 4]]) {
    const it = screen(view({ ...waiting(plain), details: [detail(plain, 5)], results: [result(plain, 'approve', 9, outcome)] }));
    it.open(plain);
    assert.equal(it.row(), row, outcome.is);
    it.taken();
    assertNoYes(it, outcome.is);
  }
  const it = screen(view({ ...waiting(plain), results: [result(own, 'approve', 9, { is: 'stored', version: null })] }));
  assert.deepEqual(it.session.messages, []);
  it.open(plain);
  assert.deepEqual(it.taken(), [OPEN(plain)]);
});

// ---- long sequences ----

test('one long way: read, changed, preview lost, flag changed, confirmation, offline, signed out, and one yes at the end', () => {
  const it = openedWithPrivate();
  it.supply({ details: [detail(own, 10, 'reading')] });
  assertNoYes(it, 'the details are read again');
  const changed = publicVersion({ text: 'Dates are written out.' });
  it.supply({ details: [detail(changed, 10)], previews: [preview(own, 11, 'reading')] });
  assertNoYes(it, 'the text changed');
  it.press('go-on');
  assertNoYes(it, 'the preview is being read');
  it.press('reject');
  it.supply(flags(true));
  it.press('back');
  assertNoYes(it, 'the preview is still being read');
  it.supply({ previews: [preview(own, 12, withPrivate)] });
  assertNoYes(it, 'webshop became public in between');
  it.supply({ status: 'offline' });
  assertNoYes(it, 'offline');
  it.press('go-on');
  it.supply({ status: 'signed-out' });
  it.press('go-on');
  it.supply({ status: 'ready' });
  assertNoYes(it, 'the change was not confirmed while it could not be');
  it.press('go-on');
  it.supply({ ...flags(false) });
  assertNoYes(it, 'webshop is private again');
  it.supply({ ...flags(true) });
  assertAnswers(it, 'this is what the person went on with');
  assert.deepEqual(it.taken(), []);
  it.press('approve');
  it.press('approve');
  assert.deepEqual(it.taken(), [APPROVE(changed, 10, 12)]);
});

test('in random sequences a yes is sent only for what the person saw last and went on with, and only once', () => {
  let yes = 0;
  for (let seed = 1; seed <= 3000; seed += 1) {
    const roll = dice(seed);
    const it = screen(view(waiting(own)));
    let order = 10;
    // What a person has in mind, kept here without any code of the screen: the content they saw first or went on with.
    let seen = { details: null, preview: null };
    let onScreen = null;
    let isOpen = false;
    let isOut = false;
    const log = [];
    const look = () => {
      const [details] = it.view.details;
      const [shown] = it.view.previews;
      // Only the flag of a project that this preview names belongs to it.
      const isNamed = JSON.stringify(shown?.content ?? null).includes(WEBSHOP.id);
      const flag = isNamed && it.view.projects.find(({ id }) => id === WEBSHOP.id).public;
      onScreen = {
        details: details !== undefined && typeof details.content === 'object' ? JSON.stringify(details.content) : null,
        preview: shown !== undefined && typeof shown.content === 'object' ? JSON.stringify([shown.content, flag]) : null,
        orders: { detail: details?.order, preview: shown?.order },
      };
      if (!isOpen || isOut) return;
      // The preview is on the screen only together with details.
      const newPreview = onScreen.details === null ? null : onScreen.preview;
      seen = { details: seen.details ?? onScreen.details, preview: seen.preview ?? newPreview };
    };
    look();
    for (let turn = 0; turn < 40; turn += 1) {
      const what = roll(12);
      log.push(what);
      if (what <= 1) {
        const content = [{}, {}, 'reading', 'unread'][roll(4)];
        it.supply({ details: [detail(publicVersion({ text: `Text ${roll(2)}.` }), (order += 1), content)] });
      } else if (what <= 3) {
        const content = [withPrivate, [variant(own)], 'reading', 'unread'][roll(4)];
        it.supply({ previews: [preview(own, (order += 1), content)] });
      } else if (what === 4) it.supply(flags(roll(2) === 1));
      else if (what === 5) it.supply({ status: ['ready', 'ready', 'offline', 'signed-out'][roll(4)] });
      else if (what === 6 && !isOpen) {
        it.open(own);
        isOpen = it.offer() !== null;
        if (isOpen) seen = { details: null, preview: null };
      } else if (what === 7 && isOpen && it.actions().includes('go-on')) {
        it.press('go-on');
        seen = { details: onScreen.details, preview: onScreen.preview ?? seen.preview };
      } else if (what === 8 && isOut) {
        it.supply({ status: 'signed-out', results: [result(own, 'approve', (order += 1), { is: 'signed-out' })] });
        it.supply({ status: 'ready' });
        isOut = false;
      } else if (what === 9) {
        // The data changes in the moment of the press.
        it.change({ details: [detail(publicVersion({ text: 'Text 2.' }), (order += 1))] });
      }
      const isChange = what === 9;
      if (!isChange) look();
      if (!isOpen) continue;
      it.taken();
      it.press('approve');
      const intents = it.taken();
      if (isChange) it.supply({});
      if (intents.length > 0) {
        yes += 1;
        const message = `seed ${seed}, turns ${log.join()}`;
        assert.equal(isOut, false, `a second yes: ${message}`);
        assert.deepEqual(intents, [APPROVE(own, onScreen.orders.detail, onScreen.orders.preview)], message);
        assert.deepEqual([onScreen.details, onScreen.preview], [seen.details, seen.preview], `a yes to something else: ${message}`);
        assert.ok(onScreen.details !== null && onScreen.preview !== null, message);
        isOut = true;
      }
      if (isChange) look();
    }
  }
  assert.ok(yes > 300, `the sequences reach a yes often enough to show something; they did ${yes} times`);
});

test('in random sequences the statement goes out only for a project that was public when the person went on', () => {
  const sent = { with: 0, without: 0 };
  for (let seed = 1; seed <= 1500; seed += 1) {
    const roll = dice(seed);
    const it = openedPublic();
    let order = 10;
    // The flag that the person went on with. It can be seen only while the preview is there.
    let agreed = true;
    const isThere = () => typeof it.view.previews[0].content === 'object';
    const flagNow = () => it.view.projects.find(({ id }) => id === DOCS_SITE.id)?.public ?? null;
    const log = [];
    for (let turn = 0; turn < 12; turn += 1) {
      const what = roll(6);
      log.push(what);
      if (what <= 1) it.supply(ownFlag([true, false, null][roll(3)]));
      else if (what === 2) it.supply({ previews: [preview(own, (order += 1), [[variant(own)], 'reading', 'unread'][roll(3)])] });
      else if (what === 3 && it.actions().includes('go-on')) {
        it.press('go-on');
        agreed = flagNow();
      }
    }
    it.press('approve');
    const [intent] = it.taken();
    if (intent === undefined) continue;
    const message = `seed ${seed}, turns ${log.join()}`;
    const carries = agreed === true;
    assert.deepEqual(intent, APPROVE(own, 5, carries ? it.view.previews[0].order : null), message);
    assert.ok(!isThere() || flagNow() === agreed, `a yes to something else: ${message}`);
    assert.ok(!carries || isThere(), message);
    sent[carries ? 'with' : 'without'] += 1;
  }
  assert.ok(sent.with > 100 && sent.without > 100, JSON.stringify(sent));
});

// A loss has a message too, which none of these replaces. More about it is in session-messages.test.mjs.
test('in random sequences each stored answer has its message once: it goes by its own button or for a newer one after an action', () => {
  let seenTogether = 0;
  for (let seed = 1; seed <= 2000; seed += 1) {
    const roll = dice(seed);
    const items = Array.from({ length: 7 }, (_, index) => proposal(version({ id: `v-${index}`, rule: `r-${index}`, text: `Text ${index}.` })));
    const it = screen(view({ proposals: read(items), details: items.map((of, index) => detail(of, index + 1)) }));
    // The rule for messages, kept here without any code of the screen.
    let order = 100;
    let openId = null;
    let status = 'ready';
    let messages = [];
    const pending = new Map();
    const answered = new Set();
    const results = [];
    const stored = [];
    const seen = new Set();
    /** Messages that wait for the tabs, and losses that the open modal could not show yet. */
    const held = [];
    const unshown = new Map();
    /** The messages that were on the screen when the person last did something: only these can be replaced. */
    let there = new Set();
    const acts = (what) => {
      log.push(what);
      if (openId === null && status === 'ready') there = new Set(messages.filter(({ isLost }) => !isLost).map(({ number }) => number));
    };
    const log = [];
    const look = () => {
      const isVisible = openId === null && status === 'ready';
      if (openId !== null && status === 'ready') unshown.delete(openId);
      if (isVisible && held.length > 0) messages = [...messages.filter((each) => !there.has(each.number)), ...held.splice(0)];
      assert.equal(it.offer() === null, openId === null, `the modal, seed ${seed}: ${log.join()}`);
      if (!isVisible) return;
      assert.deepEqual(it.messages(), messages.map(({ number, text }) => `${number}: ${text}`), `seed ${seed}: ${log.join()}`);
      for (const { number } of messages) seen.add(number);
      if (messages.length > 1) seenTogether += 1;
    };
    const turn = (what) => {
      if (what <= 3 && openId === null && status === 'ready') {
        const of = items[roll(items.length)];
        acts(`open ${of.id}`);
        it.open(of);
        openId = of.id;
      } else if (what <= 5 && openId !== null && status === 'ready' && !answered.has(openId)) {
        const action = roll(2) === 0 ? 'approve' : 'reject';
        acts(action);
        it.press(action);
        if (action === 'reject') it.press('confirm-reject');
        answered.add(openId);
        pending.set(openId, action);
      } else if (what <= 7 && openId !== null) {
        acts('close');
        it.close();
        if (unshown.has(openId)) held.push({ number: unshown.get(openId), text: items.find(({ id }) => id === openId).text, isLost: true });
        unshown.delete(openId);
        openId = null;
      } else if (what <= 10 && pending.size > 0) {
        const some = [...pending].filter(() => roll(2) === 0);
        const added = [];
        for (const [id, action] of some) {
          const of = items.find((each) => each.id === id);
          const isStored = roll(5) > 0;
          order += 1;
          added.push(result(of, action, order, isStored ? STORED : { is: 'lost' }));
          pending.delete(id);
          // The open modal shows the loss itself. While Kiblet is away it cannot; the loss has its message after closing then.
          if (!isStored && openId === id && status === 'ready') continue;
          if (!isStored && openId === id) {
            unshown.set(id, order);
            continue;
          }
          held.push({ number: order, text: of.text, isLost: !isStored });
          if (!isStored) continue;
          stored.push(order);
          if (openId === id) openId = null;
        }
        // The list of the host has no order of its own.
        results.push(...added.reverse());
        log.push(`results ${added.map((each) => each.order).join('+')}`);
        it.supply({ results: [...results] });
      } else if (what === 11) {
        status = ['ready', 'ready', 'offline', 'signed-out'][roll(4)];
        log.push(status);
        it.supply({ status });
      } else if (what === 12 && openId === null && status === 'ready' && messages.some(({ isLost }) => !isLost)) {
        const short = messages.filter(({ isLost }) => !isLost);
        const { number } = short[roll(short.length)];
        acts(`close message ${number}`);
        it.press('close-message', { message: number });
        messages = messages.filter((each) => each.number !== number);
      } else if (what === 13) {
        log.push('the same data');
        it.supply({});
      } else if (what === 14 && openId === null && status === 'ready') {
        acts('choose a tab');
        it.tab('proposals');
      }
      look();
    };
    for (let count = 0; count < 50; count += 1) turn(roll(15));
    if (openId !== null) turn(6);
    status = 'ready';
    it.supply({ status });
    look();
    assert.deepEqual(stored.filter((number) => !seen.has(number)), [], `no message goes unseen, seed ${seed}: ${log.join()}`);
  }
  assert.ok(seenTogether > 100, `two messages at once came up ${seenTogether} times`);
});
