// What the tests of questions about decision records share: the data, and the screen beside a model that is made from the
// text of data-model.md alone.
import assert from 'node:assert/strict';
import { read, refused, view } from './data.mjs';
import { ACTIONS, dice, isStillOpen, screen } from './session.mjs';

/** What a question holds; all of it is made up. */
export const question = (over = {}) => ({
  id: 'q-12',
  seen: 'q-12-first',
  number: 12,
  title: 'Prices are stored in cents',
  file: 'docs/decisions/0012-prices-in-cents.md',
  revision: '7d41c0e',
  decisions: [1, 2],
  reasons: [
    { decision: 1, words: 'should probably', sentence: 'We should probably keep prices in cents.' },
    { decision: null, words: 'draft', sentence: null },
  ],
  since: '2026-12-29T14:10:00Z',
  text: '# Prices are stored in cents\n\n1. We should probably keep prices in cents.\n2. Discounts are rounded down.',
  earlierText: null,
  hiddenCharacters: [],
  ...over,
});

/** The tile's data of a question. */
export const summary = ({ id, number, title, file, hiddenCharacters } = question()) => ({ id, number, title, file, hiddenCharacters });

/** What was read after a question was opened; `content` can also be 'reading', 'unread' or 'gone'. */
export const questionDetail = (of, order, content = of) => ({ kind: 'question', id: of.id, order, content });

/** The result of an answer to a question. */
export const questionResult = ({ id }, order, outcome) => ({ subject: { kind: 'question', id }, action: 'answer', order, outcome });

/** Someone else answered it. */
export const answeredElsewhere = (yes = true) => refused('question-answered', { yes, by: 'Eve', at: '2026-12-30T09:40:00Z' });

/** The event of an answer. */
export const ANSWER = ({ id, seen }, yes) => ({ name: 'studio-question-answer', detail: { question: id, seen, yes } });

/** Every action that a person could press. */
export const EVERY_ACTION = [...ACTIONS, 'answer-yes', 'answer-no', 'save', 'save-anyway', 'save-without', 'check-save'];

// ---- the model: what data-model.md says of a question, without any code of the screen ----

/** It knows contents by name: 'a' and 'b' are two states of the record. `is` of a detail can also be one of these. */
const NONE = ['reading', 'unread', 'gone'];
const has = (part) => part != null && !NONE.includes(part.is);
const isThere = (part) => has(part) || part?.is === 'gone';
/** The outcomes that end when the modal that showed them is closed. */
const FOR_NOW = ['no-proof', 'not-stored', 'wait', 'something-else'];

export function questionModel() {
  const world = { status: 'ready', details: {}, lists: new Set() };
  /** By question: `{ is, order, mind, wasOut, isIn, wasShown }`; `is` null: nothing was heard. */
  const answers = {};
  /** By question: the greatest number that was read when it left its list. */
  const left = {};
  /** By question: whether it can still be answered, and the number of what said so last. */
  const known = {};
  /** By number: the question of each message that something went wrong. */
  const messages = {};
  let open = null;
  let eyes = null;
  let mind = null;

  const word = () => answers[open]?.is;
  const isOut = (each) => each !== undefined && [null, 'sent', 'proof'].includes(each.is);
  const isOther = () => has(eyes) && has(mind) && eyes.is !== mind.is;
  const learn = (id, order, isOpen) => {
    const fact = (known[id] ??= { isOpen: true, order: 0 });
    if (order > fact.order || (order === fact.order && !isOpen)) Object.assign(fact, { order, isOpen });
  };
  const forget = (id) => {
    for (const [order, each] of Object.entries(messages)) if (each === id) delete messages[order];
  };

  function look() {
    if (open === null || (isOut(answers[open]) && eyes !== null)) return;
    const supplied = world.details[open];
    if (eyes?.isAsked && !(supplied?.order > eyes.order)) return;
    if (supplied !== undefined && !(eyes !== null && supplied.order < eyes.order)) eyes = supplied;
    if (word() !== 'record-changed' && !has(mind) && has(eyes)) mind = eyes;
  }
  function rowOf() {
    const each = answers[open];
    const is = word();
    const again = eyes?.is === 'reading' ? [] : ['read-again'];
    if (isOut(each)) return [1];
    if (world.status === 'signed-out' || (is === 'signed-out' && !each.isIn)) return [2, 'sign-in'];
    if (world.status === 'offline') return [3];
    if (is === 'lost') return [4, ...again];
    if (is === 'record-changed' && !(isThere(eyes) && (eyes.order > each.order || (has(eyes) && (!has(mind) || isOther()))))) return [5, ...again];
    if (is === 'question-answered') return [7];
    if (is === 'stored' || eyes?.is === 'gone' || (open in left && (eyes?.order ?? 0) <= left[open])) return [8];
    if (eyes === null || eyes.is === 'reading') return [9];
    if (eyes.is === 'unread') return [10, 'read-again'];
    if (isOther() || (is === 'record-changed' && !has(mind))) return [11, 'go-on'];
    return [15, 'answer-yes', 'answer-no'];
  }
  function settle() {
    if (open === null) return;
    const [row] = rowOf();
    if (answers[open] !== undefined && row !== 1 && row !== 3 && (row !== 2 || word() === 'signed-out')) answers[open].wasShown = true;
  }
  /** The details that end a result, also while no modal is open. */
  function end() {
    for (const [id, each] of Object.entries(answers)) {
      const detail = world.details[id];
      if (!isThere(detail) || !(detail.order > each.order)) continue;
      // It can still be answered, so the lost answer was not stored: the message says that now.
      if (each.is === 'lost' && has(detail)) Object.assign(each, { is: 'not-stored', wasShown: false });
      else if (['lost', 'question-answered'].includes(each.is) || (each.is === 'record-changed' && detail.is === 'gone') || (each.is === 'stored' && has(detail))) {
        delete answers[id];
        forget(id);
      }
    }
  }
  const start = (id) => {
    open = id;
    eyes = null;
    mind = answers[id]?.mind ?? null;
    look();
    settle();
    return { is: 'open', id };
  };
  const shut = () => {
    open = null;
    eyes = null;
    mind = null;
  };

  return {
    get open() {
      return open;
    },
    /** The questions whose answer is on its way. */
    get awaited() {
      return Object.keys(answers).filter((id) => isOut(answers[id]));
    },
    get messages() {
      return Object.entries(messages).map(([order, id]) => `${order}: ${id}`).sort();
    },
    isStillOpen: (id) => known[id]?.isOpen !== false,
    offer: () => {
      const [row, ...actions] = rowOf();
      return { row, actions };
    },
    supply({ status, details = {}, results = [], leaves = [], enters = [] }) {
      if (status) world.status = status;
      Object.assign(world.details, details);
      for (const id of enters) {
        world.lists.add(id);
        delete left[id];
      }
      const gone = leaves.filter((id) => world.lists.delete(id));
      for (const id of gone) left[id] = Math.max(open === id ? (eyes?.order ?? 0) : 0, world.details[id]?.order ?? 0);
      for (const { id, order, is } of results) {
        const isOpen = open === id;
        answers[id] = { ...answers[id], is, order, wasShown: false };
        forget(id);
        if (is === 'stored' || is === 'question-answered') learn(id, order, false);
        if (is === 'stored' && isOpen) shut();
        else if (!isOpen && is !== 'sent' && is !== 'stored') messages[order] = id;
      }
      end();
      for (const each of Object.values(answers)) {
        if (world.status === 'signed-out') each.wasOut = true;
        if (world.status === 'ready' && each.wasOut) each.isIn = true;
      }
      for (const [id, detail] of Object.entries(world.details)) if (isThere(detail)) learn(id, detail.order, has(detail));
      for (const id of gone) learn(id, Math.max(left[id], known[id]?.order ?? 0), false);
      look();
      settle();
    },
    openTile: start,
    openMessage(order) {
      const id = messages[order];
      delete messages[order];
      return start(id);
    },
    close() {
      const each = answers[open];
      if (each !== undefined && !isOut(each) && each.is !== 'stored') {
        if (!each.wasShown) messages[each.order] = open;
        else if (FOR_NOW.includes(each.is) || (each.is === 'signed-out' && each.isIn)) {
          delete answers[open];
          delete messages[each.order];
        }
      }
      shut();
    },
    press(action) {
      const id = open;
      let intent = null;
      if (action === 'sign-in') intent = { is: 'sign-in' };
      else if (action === 'read-again') {
        eyes = { order: eyes?.order ?? 0, is: 'reading', isAsked: true };
        intent = { is: 'open', id };
      } else if (action === 'go-on') {
        mind = eyes;
        if (word() === 'record-changed') {
          delete answers[id];
          forget(id);
        }
      } else {
        intent = { is: 'answer', id, record: eyes.is, yes: action === 'answer-yes' };
        forget(id);
        answers[id] = { is: null, order: 0, mind, wasOut: false, isIn: false, wasShown: false };
      }
      settle();
      return intent;
    },
  };
}

// ---- the screen beside the model ----

const IDS = ['1', '2', '3'];
/** The question with this state of its record. */
const recordOf = (id, is = 'a') => question({ id: `q-${id}`, number: Number(id), seen: `q-${id}-${is}`, title: `Question ${id}`, text: `Record ${id}, text ${is}.` });
const OUTCOMES = ['sent', 'proof', 'no-proof', 'lost', 'lost', 'lost', 'signed-out', 'stored', 'stored', 'question-answered', 'record-changed', 'record-changed', 'wait', 'something-else'];
const PLAIN = ['sent', 'proof', 'no-proof', 'lost', 'signed-out'];

function outcomeOf(is) {
  if (PLAIN.includes(is)) return { is };
  if (is === 'stored') return { is, version: null };
  return is === 'question-answered' ? answeredElsewhere() : refused(is, is === 'wait' ? { seconds: 30 } : {});
}

/** One sequence. It counts the rows, the intents and the outcomes that came up. */
export function runQuestions(seed, turns, counts) {
  const roll = dice(seed);
  const one = (list) => list[roll(list.length)];
  const count = (name) => {
    counts[name] = (counts[name] ?? 0) + 1;
  };
  const log = [];
  const where = () => `seed ${seed}\n${log.slice(-14).join('\n')}`;
  const model = questionModel();
  const it = screen(view());
  const [details, results, lists] = [new Map(), new Map(), new Set()];
  /** By question: the answer that may be stored. Kept beside the model: another one is right only after a word that it is not. */
  const out = new Map();
  let order = 10;

  function supply({ status, news = [], heard = [], leaves = [], enters = [] }) {
    log.push(JSON.stringify({ status, news, heard, leaves, enters }));
    for (const each of heard) {
      results.set(each.id, each);
      if (['lost', 'stored'].includes(each.is)) out.set(each.id, each.order);
      else if (!['sent', 'proof'].includes(each.is)) out.delete(each.id);
    }
    for (const each of news) {
      details.set(each.id, each);
      // That it is gone ends a loss too. If older details come after that, they decide, and Kiblet refuses a second answer.
      if (isThere(each) && each.order > (out.get(each.id) ?? Infinity)) out.delete(each.id);
    }
    for (const id of leaves) lists.delete(id);
    for (const id of enters) lists.add(id);
    model.supply({ status, details: Object.fromEntries(news.map((each) => [each.id, each])), results: heard, leaves, enters });
    it.supply({
      ...(status ? { status } : {}),
      questions: read([...lists].map((id) => summary(recordOf(id)))),
      details: [...details.values()].map(({ id, order: number, is }) => questionDetail(recordOf(id, is), number, NONE.includes(is) ? is : undefined)),
      results: [...results.values()].map(({ id, order: number, is }) => questionResult({ id: `q-${id}` }, number, outcomeOf(is))),
    });
  }
  const eventOf = ({ is, id, record, yes }) => {
    if (is === 'sign-in') return { name: 'studio-rules-sign-in', detail: {} };
    if (is === 'open') return { name: 'studio-rules-open-item', detail: { kind: 'question', id: `q-${id}` } };
    return ANSWER(recordOf(id, record), yes);
  };
  function compare(expected = null) {
    const sent = it.taken();
    for (const { name, detail } of sent) {
      if (name !== 'studio-question-answer') continue;
      const id = detail.question.slice(2);
      assert.equal(out.has(id), false, `a second answer while the first may be stored, ${where()}`);
      out.set(id, Infinity);
    }
    assert.deepEqual(sent, expected === null ? [] : [eventOf(expected)], `what is sent, ${where()}`);
    if (expected !== null) count(expected.is);
    const spoken = [...it.session.messages, ...it.session.later].filter(({ result }) => result.outcome.is !== 'stored');
    assert.deepEqual(spoken.map(({ opens, result }) => `${result.order}: ${opens.id.slice(2)}`).sort(), model.messages, `the messages, ${where()}`);
    for (const id of IDS) assert.equal(isStillOpen(it.session, 'question', `q-${id}`), model.isStillOpen(id), `whether question ${id} is known to be over, ${where()}`);
    assert.equal(it.session.modal?.id ?? null, model.open === null ? null : `q-${model.open}`, `which modal is open, ${where()}`);
    if (model.open === null) return;
    const { row, actions } = model.offer();
    const offered = [row, [...actions].sort()];
    assert.deepEqual([it.row(), it.actions()], offered, `what is offered, ${where()}`);
    count(`Q${row}`);
    for (const action of EVERY_ACTION.filter((each) => !actions.includes(each))) {
      it.press(action);
      assert.deepEqual([it.taken(), it.row(), it.actions()], [[], ...offered], `"${action}" is not offered, ${where()}`);
    }
  }

  it.tab('questions');
  supply({ enters: ['1', '2'], news: [{ id: '1', order: (order += 1), is: 'a' }] });
  compare();
  for (let turn = 0; turn < turns; turn += 1) {
    const what = roll(18);
    let expected = null;
    if (what === 0) supply({ status: one(['ready', 'ready', 'ready', 'offline', 'signed-out']) });
    else if (what <= 4) {
      const id = model.open !== null && roll(4) > 0 ? model.open : one(IDS);
      // One in four is a read that began long ago.
      const late = Math.max(1, order - 1 - roll(12));
      const isLate = roll(4) === 0 && ![...details.values(), ...results.values()].some((each) => each.order === late);
      supply({ news: [{ id, order: isLate ? late : (order += 1), is: one(['a', 'a', 'a', 'b', 'b', 'reading', 'unread', 'gone']) }] });
    } else if (what === 5) {
      const id = one(IDS);
      supply(lists.has(id) ? { leaves: [id] } : { enters: [id] });
    } else if (what <= 10 && model.awaited.length > 0) {
      const id = one(model.awaited);
      const is = one(OUTCOMES);
      // The new record was read before the refusal, or is not there yet.
      const news = is === 'record-changed' && roll(2) ? [{ id, order: (order += 1), is: one(['a', 'b']) }] : [];
      count(`heard ${is}`);
      supply({ ...(is === 'signed-out' && roll(2) ? { status: 'signed-out' } : {}), news, heard: [{ id, is, order: (order += 1) }] });
    } else if (model.open === null) {
      if (it.session.status !== 'ready') continue;
      const numbers = model.messages.map((each) => each.split(': ')).filter(([, id]) => results.get(id).is !== 'proof');
      if (numbers.length > 0 && roll(2) === 0) {
        const number = Number(one(numbers)[0]);
        log.push(`open message ${number}`);
        it.press('open-message', { message: number });
        expected = model.openMessage(number);
        count('from a message');
      } else if (lists.size > 0) {
        const id = one([...lists]);
        log.push(`open ${id}`);
        it.open({ id: `q-${id}` }, 'question');
        expected = model.openTile(id);
      }
    } else if (what === 11) {
      log.push('close');
      it.close();
      model.close();
    } else {
      const { actions } = model.offer();
      if (actions.length === 0) continue;
      const action = one(actions);
      log.push(`press ${action}`);
      it.press(action);
      expected = model.press(action);
    }
    compare(expected);
  }
}
