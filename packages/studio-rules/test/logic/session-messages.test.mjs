// Results that arrive after closing (US3-7 to US3-10; data-model.md "Messages"): which message is there and for how long,
// opening an item from its message, another open modal, no tabs, and the focus.
import assert from 'node:assert/strict';
import test from 'node:test';
import { dice, screen } from '../support/session.mjs';
import { detail, five, forDocs, preview, proposal, publicVersion, read, refused, result, version, view } from '../support/data.mjs';

const [, first, second, third, fourth] = five();
const OPEN = (of) => ({ name: 'studio-rules-open-item', detail: { kind: 'proposal', id: of.id } });
const START = { is: 'start-line' };
const TAB = { is: 'selected-tab' };
const TILE = (of) => ({ is: 'tile', subject: { kind: 'proposal', id: of.id } });
const STORED = { is: 'stored', version: null };
const LOST = { is: 'lost' };

/** Four waiting rules that have been read, under the numbers 1 to 4. */
const items = [first, second, third, fourth];
const start = (more = {}) => screen(view({ proposals: read(items), details: items.map((of, index) => detail(of, index + 1)), ...more }));
/** A yes to each of them went out, and its modal was closed. */
function closed(...answered) {
  const it = start();
  for (const of of answered) {
    it.open(of);
    it.press('approve');
    it.close();
  }
  it.taken();
  return it;
}
const heard = (of, order, outcome, action = 'approve') => result(of, action, order, outcome);

for (const [what, outcome] of [
  ['a refusal', refused('reach')],
  ['a loss', LOST],
  ['a proof that was not given', { is: 'no-proof' }],
  ['a refusal that nobody knows', refused('something-new')],
  ['an outcome that nobody knows', { is: 'something-new' }],
  ['an answer that was not stored', { is: 'not-stored' }],
]) {
  test(`after closing, ${what}: one message that names the item, no modal, no intent, and the focus stays`, () => {
    const it = closed(first);
    it.supply({ results: [heard(first, 9, outcome)] }, { focused: { kind: 'proposal', id: first.id } });
    assert.deepEqual([it.messages(), it.offer(), it.taken(), it.focus], [[`9: ${first.text}`], null, [], null]);
    it.supply({});
    assert.deepEqual(it.messages(), [`9: ${first.text}`], 'once');
  });
}

test('an ended sign-in after closing: the message waits until the tabs are back', () => {
  const it = closed(first);
  it.supply({ status: 'signed-out', results: [heard(first, 9, { is: 'signed-out' })] });
  assert.deepEqual(it.messages(), []);
  it.supply({ status: 'offline' });
  assert.deepEqual(it.messages(), []);
  it.supply({ status: 'ready' });
  assert.deepEqual(it.messages(), [`9: ${first.text}`]);
});

test('a proof is needed after closing: a message until the next result arrives', () => {
  for (const [next, messages] of [
    [{ is: 'sent' }, []],
    [STORED, [`10: ${first.text}`]],
    [{ is: 'no-proof' }, [`10: ${first.text}`]],
  ]) {
    const it = closed(first);
    it.supply({ results: [heard(first, 9, { is: 'proof' })] });
    assert.deepEqual(it.messages(), [`9: ${first.text}`]);
    it.supply({ details: [detail(first, 20)] });
    assert.deepEqual(it.messages(), [`9: ${first.text}`], 'newer data does not end it');
    it.supply({ results: [heard(first, 10 + 20, next)] });
    assert.deepEqual(it.messages(), messages.map((each) => each.replace('10:', '30:')), next.is);
  }
});

test('a proof is needed: its message is closed or opened by nothing', () => {
  const it = closed(first);
  it.supply({ results: [heard(first, 9, { is: 'proof' })] });
  for (const action of ['close-message', 'open-message']) it.press(action, { message: 9 });
  assert.deepEqual([it.messages(), it.taken(), it.offer()], [[`9: ${first.text}`], [], null]);
});

test('"Open" in the message opens its item with the state of the answer; the message is gone then', () => {
  const it = closed(first, second);
  it.supply({ results: [heard(first, 9, LOST), heard(second, 10, refused('reach'))] });
  assert.deepEqual(it.messages(), [`9: ${first.text}`, `10: ${second.text}`]);
  it.press('open-message', { message: 10 });
  assert.deepEqual([it.taken(), it.focus, it.row(), it.actions()], [[OPEN(second)], START, 15, ['reject']]);
  it.close();
  assert.deepEqual([it.messages(), it.focus], [[`9: ${first.text}`], TILE(second)]);
});

test('an item that has no tile any more is opened from its message; then the focus goes to the tab', () => {
  const it = closed(first);
  it.supply({ proposals: read([second, third]), results: [heard(first, 9, LOST)] });
  it.press('open-message', { message: 9 });
  assert.deepEqual([it.taken(), it.row(), it.actions()], [[OPEN(first)], 4, ['read-again']]);
  it.supply({ details: [detail(first, 12, 'gone')] });
  assert.equal(it.row(), 8);
  it.close();
  assert.deepEqual([it.focus, it.messages()], [TAB, []]);
});

test('only a message that is there opens, and only while no modal is open and the tabs are there', () => {
  const it = closed(first, second);
  it.supply({ results: [heard(first, 9, LOST), heard(second, 10, STORED)] });
  for (const message of [10, 11, undefined]) it.press('open-message', { message });
  assert.deepEqual([it.taken(), it.offer()], [[], null], 'a short message, no message');
  it.supply({ status: 'offline' });
  it.press('open-message', { message: 9 });
  assert.deepEqual([it.taken(), it.offer()], [[], null], 'offline');
  it.supply({ status: 'ready' });
  it.open(third);
  it.taken();
  it.press('open-message', { message: 9 });
  assert.deepEqual([it.taken(), it.session.modal.id], [[], third.id], 'a modal is open');
});

test('the button of a short message does not close one that says that something went wrong', () => {
  const it = closed(first);
  it.supply({ results: [heard(first, 9, LOST)] });
  it.press('close-message', { message: 9 });
  assert.deepEqual(it.messages(), [`9: ${first.text}`]);
});

// ---- until newer data settles it ----

test('a loss: the message goes with details that were read after it, not with older ones or with "reading"', () => {
  const it = closed(first);
  it.supply({ results: [heard(first, 9, LOST)] });
  for (const [order, content] of [[8, {}], [10, 'reading'], [11, 'unread']]) {
    it.supply({ details: [detail(first, order, content)] });
    assert.deepEqual(it.messages(), [`9: ${first.text}`], `${order}`);
  }
  it.supply({ details: [detail(first, 12)] });
  assert.deepEqual(it.messages(), []);
});

test('a loss that is settled while another modal is open, or in the same update: it has no message any more', () => {
  const it = closed(first);
  it.open(second);
  it.supply({ results: [heard(first, 9, LOST)] });
  it.supply({ details: [detail(first, 12)] });
  it.close();
  assert.deepEqual(it.messages(), []);
  const once = closed(first);
  once.supply({ results: [heard(first, 9, LOST)], details: [detail(first, 12)] });
  assert.deepEqual(once.messages(), []);
});

test('a proof that was not given: newer details of the item change nothing about it, the next answer does', () => {
  const it = closed(first);
  it.supply({ results: [heard(first, 9, { is: 'no-proof' })] });
  it.supply({ details: [detail(first, 12)] });
  assert.deepEqual(it.messages(), [`9: ${first.text}`]);
  it.open(first);
  it.press('approve');
  it.close();
  assert.deepEqual(it.messages(), []);
});

test('opened by its tile: the message stays as long as its result decides', () => {
  const it = closed(first, second);
  it.supply({ results: [heard(first, 9, LOST), heard(second, 10, { is: 'no-proof' })] });
  it.open(first);
  it.close();
  assert.deepEqual(it.messages(), [`9: ${first.text}`, `10: ${second.text}`]);
  it.open(second);
  it.close();
  assert.deepEqual(it.messages(), [`9: ${first.text}`], 'the modal said it, and it ends with that modal');
});

test('a newer result for the same item takes the place of its message', () => {
  const it = closed(first);
  it.supply({ results: [heard(first, 9, { is: 'no-proof' })] });
  it.open(first);
  it.press('approve');
  it.close();
  it.supply({ results: [heard(first, 12, refused('wait', { seconds: 30 }))] });
  assert.deepEqual(it.messages(), [`12: ${first.text}`]);
});

// ---- beside short messages ----

test('a message that something went wrong stays when a short one comes after an action; the older short one goes', () => {
  const it = closed(first, second, third);
  it.supply({ results: [heard(first, 9, LOST), heard(second, 10, STORED)] });
  assert.deepEqual(it.messages(), [`9: ${first.text}`, `10: ${second.text}`]);
  it.tab('proposals');
  it.supply({ results: [heard(third, 11, STORED)] });
  assert.deepEqual(it.messages(), [`9: ${first.text}`, `11: ${third.text}`]);
});

test('a second message that something went wrong stands beside the first, with and without an action between them', () => {
  for (const acts of [false, true]) {
    const it = closed(first, second);
    it.supply({ results: [heard(first, 9, refused('reach'))] });
    if (acts) it.tab('proposals');
    it.supply({ results: [heard(second, 10, refused('reach'))] });
    assert.deepEqual(it.messages(), [`9: ${first.text}`, `10: ${second.text}`]);
  }
});

test('two results while a modal is open: the modal stays as it is, and both messages come when it closes', () => {
  const it = closed(first, second);
  it.open(third);
  it.taken();
  const before = [it.row(), it.actions(), it.session.modal];
  it.supply({ results: [heard(first, 9, STORED), heard(second, 10, LOST)] });
  assert.deepEqual([[it.row(), it.actions(), it.session.modal], it.messages(), it.taken(), it.focus], [before, [], [], null]);
  it.close();
  assert.deepEqual([it.messages(), it.focus], [[`9: ${first.text}`, `10: ${second.text}`], TILE(third)]);
});

test('closing the first of two short messages leaves the second, and the other way round', () => {
  for (const [closes, stays] of [[9, `10: ${second.text}`], [10, `9: ${first.text}`]]) {
    const it = closed(first, second);
    it.supply({ results: [heard(first, 9, STORED), heard(second, 10, STORED)] });
    it.press('close-message', { message: closes });
    assert.deepEqual(it.messages(), [stays]);
  }
});

test('a loss that the open modal could not show, because Kiblet did not answer, has its message after closing', () => {
  const it = start();
  it.open(first);
  it.press('approve');
  it.supply({ status: 'offline', results: [heard(first, 9, LOST)] });
  assert.equal(it.row(), 3);
  it.close();
  it.supply({ status: 'ready' });
  assert.deepEqual(it.messages(), [`9: ${first.text}`]);
});

test('the open modal showed the loss: closing it gives no message', () => {
  const it = start();
  it.open(first);
  it.press('approve');
  it.supply({ results: [heard(first, 9, LOST)] });
  it.close();
  assert.deepEqual(it.messages(), []);
});

test('an approval after closing that public projects do not have yet: the message holds the version that was stored', () => {
  const of = publicVersion({ project: null });
  const it = screen(view({ proposals: read([proposal(of)]), details: [detail(of, 1)] }));
  it.open(of);
  it.press('approve');
  it.close();
  it.supply({ results: [heard(of, 9, { is: 'stored', version: forDocs({ project: null }) })] });
  assert.deepEqual([it.offer(), it.messages()], [null, [`9: ${of.text}`]]);
  assert.equal(it.session.messages[0].result.outcome.version.publicApproval, null);
});

test('a loss that the open modal could not show, because the sign-in had ended, has its message after closing', () => {
  const it = start();
  it.open(first);
  it.press('approve');
  it.supply({ status: 'signed-out', results: [heard(first, 9, LOST)] });
  assert.equal(it.row(), 2);
  it.close();
  it.supply({ status: 'ready' });
  assert.deepEqual(it.messages(), [`9: ${first.text}`]);
});

// ---- a lost approval that is settled after closing ----

const forEveryone = publicVersion({ project: null });
const EVE = { yes: true, by: 'Eve', at: '2026-12-30T09:40:00Z' };
/** Two waiting rules; the approval of the first was lost after closing, and that of the second is on its way. */
function lostAfterClosing(of = forEveryone) {
  const it = screen(view({ proposals: read([proposal(of), second]), details: [detail(of, 1), detail(second, 2)], previews: [preview(of, 3)] }));
  for (const each of [of, second]) {
    it.open(each);
    it.press('approve');
    it.close();
  }
  it.taken();
  it.supply({ results: [heard(of, 9, LOST)] });
  assert.deepEqual(it.messages(), [`9: ${of.text}`]);
  return it;
}
const settled = (of, over = {}) => ({ details: [detail({ ...of, state: 'in-force', answer: EVE, ...over }, 12)] });

test('lost, then approved after all, and public projects still need a yes: a short message takes the place of the loss', () => {
  for (const of of [forEveryone, publicVersion()]) {
    const it = lostAfterClosing(of);
    it.tab('proposals');
    it.supply(settled(of));
    assert.deepEqual([it.messages(), it.offer(), it.taken()], [[`9: ${of.text}`], null, []]);
    it.supply({ results: [heard(second, 14, STORED)] });
    assert.deepEqual(it.messages(), [`9: ${of.text}`, `14: ${second.text}`], 'it is new: the next one does not take its place without an action');
    it.press('open-message', { message: 9 });
    assert.deepEqual([it.offer(), it.taken()], [null, []], 'it says nothing that went wrong');
    it.press('close-message', { message: 9 });
    assert.deepEqual(it.messages(), [`14: ${second.text}`]);
  }
});

test('the same while another modal is open: the short message waits for it', () => {
  const it = lostAfterClosing();
  it.open(second);
  it.supply(settled(forEveryone));
  assert.deepEqual(it.messages(), []);
  assert.equal(it.session.modal.is, 'item', 'the question does not take the place of another rule');
  it.close();
  assert.deepEqual(it.messages(), [`9: ${forEveryone.text}`]);
});

test('lost, and nothing is left to do: the message goes, and no short one comes', () => {
  for (const [what, over] of [
    ['public projects have it', { publicApproval: { by: 'Eve', at: EVE.at } }],
    ['a no', { state: 'rejected', answer: { ...EVE, yes: false } }],
    ['not in force', { state: 'ended' }],
    ['it applies to none', { appliesToPublicProject: false }],
  ]) {
    const it = lostAfterClosing();
    it.supply(settled(forEveryone, over));
    assert.deepEqual(it.messages(), [], what);
  }
});

// ---- the focus ----

test('a result after closing moves the focus only if its tile had it and is gone', () => {
  for (const outcome of [STORED, LOST]) {
    const it = closed(second);
    const rest = read([first, third, fourth]);
    it.supply({ proposals: rest, results: [heard(second, 9, outcome)] }, { focused: { kind: 'proposal', id: second.id } });
    assert.deepEqual(it.focus, TILE(third), outcome.is);
    const elsewhere = closed(second);
    elsewhere.supply({ proposals: rest, results: [heard(second, 9, outcome)] }, { focused: { kind: 'proposal', id: first.id } });
    assert.equal(elsewhere.focus, null, outcome.is);
  }
});

test('the list changes twice while a modal is open: the focus goes to the tile that took the place in the end', () => {
  const it = start();
  it.open(second);
  it.supply({ proposals: read([first, third, fourth]) });
  it.supply({ proposals: read([first, fourth]) });
  it.close();
  assert.deepEqual(it.focus, TILE(fourth));
  const last = start();
  last.open(fourth);
  last.supply({ proposals: read([first, second, third]) });
  last.supply({ proposals: read([first, second]) });
  last.close();
  assert.deepEqual(last.focus, TILE(second));
});

test('the order of the tiles changes while a modal is open, then its tile goes: the focus follows the new order', () => {
  const it = start();
  it.open(second);
  it.supply({ proposals: read([first, fourth, second, third]) });
  it.supply({ proposals: read([first, fourth, third]) });
  it.close();
  assert.deepEqual(it.focus, TILE(third));
});

// ---- random sequences ----

/** The rule for messages as data-model.md and US3-7 to US3-10 have it, kept without any code of the screen. */
function messagesModel() {
  let onScreen = [];
  let held = [];
  /** The last word about each item, and whether its modal has shown it. */
  const words = new Map();
  let openId = null;
  let status = 'ready';
  let there = [];
  const isShort = ({ is }) => is === 'stored';
  const drop = (test_) => {
    onScreen = onScreen.filter((each) => !test_(each));
    held = held.filter((each) => !test_(each));
  };
  const isMasked = (is, isIn) => status === 'offline' || (status === 'signed-out' && !(is === 'signed-out' && !isIn));
  const appear = () => {
    const word = words.get(openId);
    if (word && !isMasked(word.is, word.isIn)) word.isShown = true;
    if (openId !== null || status !== 'ready' || held.length === 0) return;
    onScreen = [...onScreen.filter((each) => !isShort(each) || !there.includes(each.order)), ...held];
    held = [];
  };
  return {
    get visible() {
      return openId === null && status === 'ready' ? onScreen : null;
    },
    get openId() {
      return openId;
    },
    /** Something that the person does. */
    acts() {
      if (openId === null && status === 'ready') there = onScreen.map(({ order }) => order);
    },
    opens(id, from = null) {
      if (from !== null) onScreen = onScreen.filter(({ order }) => order !== from);
      openId = id;
      appear();
    },
    answers(id) {
      words.delete(id);
      drop((each) => each.id === id && !isShort(each));
    },
    closes() {
      const word = words.get(openId);
      if (word) {
        const ends = ['no-proof', 'wait'].includes(word.is) || (word.is === 'signed-out' && word.isIn);
        const isThere = [...onScreen, ...held].some(({ order }) => order === word.order);
        if (!word.isShown && !isThere) held.push({ id: openId, is: word.is, order: word.order });
        if (word.isShown && ends) {
          words.delete(openId);
          drop(({ order }) => order === word.order);
        }
      }
      openId = null;
      appear();
    },
    /** `heard`: results by their number; `read`: the numbers of new details by id. */
    supplies({ status: next = status, heard: all = [], read: details = {} }) {
      status = next;
      for (const { id, order, is } of all) {
        drop((each) => each.id === id && !isShort(each));
        words.delete(id);
        if (is === 'sent') continue;
        if (is === 'stored') {
          held.push({ id, is, order });
          if (openId === id) openId = null;
          continue;
        }
        if (is !== 'proof') words.set(id, { is, order, isShown: false, isIn: false });
        if (openId !== id) held.push({ id, is, order });
      }
      for (const [id, order] of Object.entries(details)) {
        const word = words.get(id);
        if (!word || order <= word.order || !['lost', 'answered'].includes(word.is)) continue;
        words.delete(id);
        drop((each) => each.order === word.order);
      }
      for (const word of words.values()) if (status === 'ready' && word.is === 'signed-out') word.isIn = true;
      appear();
    },
  };
}

test('in random sequences each message is there exactly as long as its scenario says, and none goes unseen', () => {
  const reached = {};
  for (let seed = 1; seed <= 1500; seed += 1) {
    const roll = dice(seed);
    const all = Array.from({ length: 6 }, (_, index) => proposal(version({ id: `v-${index}`, rule: `r-${index}`, text: `Text ${index}.` })));
    const it = screen(view({ proposals: read(all), details: all.map((of, index) => detail(of, index + 1)) }));
    const model = messagesModel();
    let order = 100;
    let status = 'ready';
    const pending = new Map();
    const details = new Map(all.map((of, index) => [of.id, detail(of, index + 1)]));
    const results = new Map();
    const log = [];
    const promised = new Map();
    const seen = new Set();
    const look = () => {
      const where = `seed ${seed}: ${log.join()}`;
      assert.equal(it.offer() === null, model.openId === null, `the modal, ${where}`);
      const { visible } = model;
      if (visible === null) return;
      assert.deepEqual(it.messages(), visible.map(({ order: number, id }) => `${number}: Text ${id.slice(2)}.`), where);
      for (const { order: number, is } of visible) {
        seen.add(number);
        reached[is] = (reached[is] ?? 0) + 1;
      }
    };
    const one = (list) => list[roll(list.length)];
    for (let turn = 0; turn < 50; turn += 1) {
      const what = roll(16);
      const isFree = model.openId === null && status === 'ready';
      if (what <= 2 && isFree) {
        const of = one(all);
        log.push(`open ${of.id}`);
        model.acts();
        it.open(of);
        model.opens(of.id);
      } else if (what <= 4 && it.actions().includes('approve')) {
        const id = model.openId;
        log.push('approve');
        it.press('approve');
        pending.set(id, true);
        model.answers(id);
      } else if (what <= 7 && model.openId !== null) {
        log.push('close');
        it.close();
        model.closes();
      } else if (what <= 11 && pending.size > 0) {
        const heardNow = [];
        for (const id of [...pending.keys()].filter(() => roll(2) === 0)) {
          order += 1;
          const is = one(['stored', 'stored', 'lost', 'no-proof', 'wait', 'proof', 'sent', 'answered', 'signed-out']);
          const outcome = is === 'wait' ? refused('wait', { seconds: 5 }) : is === 'answered' ? refused('answered', { answer: { yes: true, by: 'Ada', at: '2026-12-30T09:00:00Z' } }) : is === 'stored' ? STORED : { is };
          results.set(id, result({ id }, 'approve', order, outcome));
          heardNow.push({ id, order, is });
          if (is !== 'proof' && is !== 'sent') pending.delete(id);
        }
        // A new sign-in is needed after each of these: the host says so in the same update.
        if (heardNow.some(({ is }) => is === 'signed-out')) status = 'signed-out';
        log.push(`${heardNow.map((each) => `${each.id} ${each.is} ${each.order}`).join('+')} ${status}`);
        for (const { id, order: number, is } of heardNow) if (is === 'stored') promised.set(number, id);
        it.supply({ status, results: [...results.values()].reverse() });
        model.supplies({ status, heard: heardNow });
      } else if (what === 12) {
        status = one(['ready', 'ready', 'offline', 'signed-out']);
        log.push(status);
        it.supply({ status });
        model.supplies({ status });
      } else if (what === 13) {
        const of = one(all);
        order += 1;
        log.push(`read ${of.id} ${order}`);
        details.set(of.id, detail(of, order));
        it.supply({ details: [...details.values()] });
        model.supplies({ read: { [of.id]: order } });
      } else if (what === 14 && isFree) {
        log.push('tab');
        model.acts();
        it.tab('proposals');
      } else if (what === 15 && isFree) {
        const open = model.visible.filter(({ is }) => is !== 'stored' && is !== 'proof');
        if (open.length === 0) continue;
        const { id, order: number } = one(open);
        log.push(`open message ${number}`);
        model.acts();
        it.press('open-message', { message: number });
        model.opens(id, number);
      }
      look();
    }
    if (model.openId !== null) {
      it.close();
      model.closes();
    }
    it.supply({ status: 'ready' });
    model.supplies({ status: 'ready' });
    look();
    assert.deepEqual([...promised.keys()].filter((number) => !seen.has(number)), [], `a stored answer went unseen, seed ${seed}: ${log.join()}`);
  }
  for (const is of ['stored', 'lost', 'no-proof', 'wait', 'proof', 'answered', 'signed-out']) assert.ok(reached[is] > 200, `${is}: ${JSON.stringify(reached)}`);
});
