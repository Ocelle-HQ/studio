// The step function for a question about a decision record (US6, FR-020; data-model.md, the column Q): both answers, each
// with the state of the record that was shown, everything that can come back, and what is known of a question. Then a loss
// that ends without an answer, for every modal. At the end the screen runs beside a model made from data-model.md.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { PUBLIC_YES, approved, detail, forDocs, preview, proposal, read, refused, result, ruleDetail, version, view } from '../support/data.mjs';
import { isStillOpen, screen } from '../support/session.mjs';

// The base of this phase does not have these helpers. They are looked up when a test uses them, not while the file loads.
const QUESTIONS = new URL('../support/questions.mjs', import.meta.url);
const questions = existsSync(QUESTIONS) ? await import(QUESTIONS.href) : {};
const the = (name) => (...of) => {
  assert.equal(typeof questions[name], 'function', `test/support/questions.mjs has ${name}()`);
  return questions[name](...of);
};
const [question, summary, questionDetail, questionResult, answeredElsewhere, ANSWER, runQuestions] = ['question', 'summary', 'questionDetail', 'questionResult', 'answeredElsewhere', 'ANSWER', 'runQuestions'].map(the);

const START = { is: 'start-line' };
const TAB = { is: 'selected-tab' };
const TILE = ({ id }, kind = 'question') => ({ is: 'tile', subject: { kind, id } });
const OPEN = ({ id }, kind = 'question') => ({ name: 'studio-rules-open-item', detail: { kind, id } });
const STORED = { is: 'stored', version: null };
const BOTH = ['answer-no', 'answer-yes'];
/** The same record in another state. */
const changed = (of) => ({ ...of, seen: `${of.id}-second`, text: 'Another text.' });

/** The tab "Questions" with two questions. */
function start(more = {}) {
  const [own, other] = [question(), question({ id: 'q-13', number: 13, seen: 'q-13-first', title: 'Search without a server' })];
  const it = screen(view({ questions: read([summary(own), summary(other)]), ...more }));
  it.tab('questions');
  return { it, own, other };
}
/** The open question, with details 5. */
function reading(content) {
  const all = start();
  const { it, own } = all;
  it.open(own, 'question');
  assert.deepEqual([it.taken(), it.focus], [[OPEN(own)], START], 'opening asks for its details');
  it.supply({ details: [questionDetail(own, 5, content)] });
  return all;
}
/** After "yes", with this result 9; `isClosed`: the modal was closed before it came. */
function answered(outcome, { isClosed = false } = {}) {
  const all = reading();
  const { it, own } = all;
  it.press('answer-yes');
  assert.deepEqual(it.taken(), [ANSWER(own, true)]);
  if (isClosed) it.close();
  if (outcome !== null) it.supply({ results: [questionResult(own, 9, outcome)] });
  return all;
}
const assertOffer = (it, row, actions, message = '') => assert.deepEqual([it.row(), it.actions()], [row, actions], message);

test('a question is opened from its tile: its details are asked for, and it offers nothing before they are there', () => {
  const { it, own } = start();
  it.open(own, 'question');
  assert.deepEqual([it.taken(), it.focus], [[OPEN(own)], START]);
  assertOffer(it, 9, []);
  it.supply({ details: [questionDetail(own, 5, 'reading')] });
  assertOffer(it, 9, []);
  it.supply({ details: [questionDetail(own, 5, 'unread')] });
  assertOffer(it, 10, ['read-again']);
  it.press('read-again');
  it.press('read-again');
  assert.deepEqual([it.taken(), it.row()], [[OPEN(own)], 9]);
  it.supply({ details: [questionDetail(own, 7)] });
  assertOffer(it, 15, BOTH);
});

for (const [action, yes] of [['answer-yes', true], ['answer-no', false]]) {
  test(`${action}: exactly one intent, with the question and the state of the record that was shown (US6-2)`, () => {
    const { it, own } = reading();
    assertOffer(it, 15, BOTH);
    it.press(action);
    assert.deepEqual(it.focus, START);
    for (const each of BOTH) it.press(each);
    assert.deepEqual(it.taken(), [ANSWER(own, yes)]);
    assertOffer(it, 1, []);
  });
}

test('an answer in the same moment as a change names the state that was on the screen', () => {
  const { it, own } = reading();
  it.change({ details: [questionDetail(changed(own), 8)] });
  it.press('answer-no');
  assert.deepEqual(it.taken(), [ANSWER(own, false)]);
});

test('the record changes while the question is open: no answer before the person goes on, then with the new state (US6-4)', () => {
  const { it, own } = reading();
  it.supply({ details: [questionDetail(changed(own), 8)] });
  assertOffer(it, 11, ['go-on']);
  for (const action of BOTH) it.press(action);
  assert.deepEqual(it.taken(), []);
  it.press('go-on');
  assertOffer(it, 15, BOTH);
  it.press('answer-yes');
  assert.deepEqual(it.taken(), [ANSWER(changed(own), true)]);
});

test('each part of a question that changes is a change; the same data with another number is none', () => {
  for (const over of [{ title: 'x' }, { file: 'x' }, { revision: 'x' }, { decisions: [1] }, { reasons: [] }, { earlierText: 'x' }, { hiddenCharacters: ['text'] }, { seen: 'x' }]) {
    const { it, own } = reading();
    it.supply({ details: [questionDetail({ ...own, ...over }, 8)] });
    assertOffer(it, 11, ['go-on'], JSON.stringify(over));
  }
  const { it, own } = reading();
  it.supply({ details: [questionDetail({ ...own }, 8)] });
  assertOffer(it, 15, BOTH);
});

// ---- the answer comes back ----

for (const [what, outcome, row, actions] of [
  ['it is on its way', { is: 'sent' }, 1, []],
  ['a proof is needed', { is: 'proof' }, 1, []],
  ['the proof was not given', { is: 'no-proof' }, 15, BOTH],
  ['the sign-in has ended', { is: 'signed-out' }, 2, ['sign-in']],
  ['it was lost', { is: 'lost' }, 4, ['read-again']],
  ['nobody knows this outcome', { is: 'something-new' }, 4, ['read-again']],
  ['the record changed', refused('record-changed'), 5, ['read-again']],
  ['someone else answered it', refused('question-answered', { yes: true, by: 'Eve', at: '2026-12-30T09:40:00Z' }), 7, []],
  ['wait', refused('wait', { seconds: 30 }), 15, BOTH],
  ['another refusal', refused('something-else'), 15, BOTH],
  ['a refusal that nobody knows', refused('something-new'), 15, BOTH],
]) {
  test(`the answer comes back, ${what}: row ${row}, in the open modal and from its message (FR-020)`, () => {
    for (const isClosed of [false, true]) {
      const { it, own } = answered(outcome, { isClosed });
      if (isClosed) {
        assert.equal(it.offer(), null, 'the modal does not open by itself');
        if (outcome.is === 'sent' || outcome.is === 'proof') continue;
        assert.deepEqual(it.messages(), [`9: ${own.title}`]);
        it.press('open-message', { message: 9 });
        assert.deepEqual([it.taken(), it.messages()], [[OPEN(own)], []], 'the message opens the question, and names it as one');
        assert.deepEqual([it.session.modal.kind, it.session.modal.id], ['question', own.id]);
      }
      assertOffer(it, row, actions, isClosed ? 'from the message' : 'open');
    }
  });
}

test('stored: the modal closes, a short message names the title, and the focus is where the tile was', () => {
  const { it, own, other } = answered(null);
  it.supply({ questions: read([summary(other)]), results: [questionResult(own, 9, STORED)] });
  assert.deepEqual([it.offer(), it.messages(), it.taken(), it.focus], [null, [`9: ${own.title}`], [], TILE(other)]);
  const last = answered(null);
  last.it.supply({ questions: read([]), results: [questionResult(last.own, 9, STORED)] });
  assert.deepEqual(last.it.focus, TAB);
});

test('stored, and the tile is still there: it opens without an answer until the details are newer', () => {
  const { it, own } = answered(STORED);
  it.open(own, 'question');
  assertOffer(it, 8, []);
  it.supply({ details: [questionDetail(own, 12)] });
  assertOffer(it, 15, BOTH);
});

test('the sign-in ended with the answer: after the new one both answers are back', () => {
  const { it } = answered({ is: 'signed-out' });
  it.supply({ status: 'signed-out' });
  it.supply({ status: 'offline' });
  assertOffer(it, 2, ['sign-in']);
  it.supply({ status: 'ready' });
  assertOffer(it, 15, BOTH);
});

for (const [what, order] of [['before the refusal', 8], ['after it', 12]]) {
  test(`the record changed: its new state, read ${what}, goes through "Go on with the new state"`, () => {
    for (const isClosed of [false, true]) {
      const { it, own } = answered(null, { isClosed });
      it.supply({ results: [questionResult(own, 9, refused('record-changed'))], details: [questionDetail(changed(own), order)] });
      if (isClosed) it.press('open-message', { message: 9 });
      it.taken();
      assertOffer(it, 11, ['go-on']);
      it.press('go-on');
      assertOffer(it, 15, BOTH);
      it.press('answer-no');
      assert.deepEqual(it.taken(), [ANSWER(changed(own), false)]);
    }
  });
}

test('the record changed, and the same state is read again after the refusal: both answers are back', () => {
  const { it, own } = answered(refused('record-changed'));
  it.press('read-again');
  assert.deepEqual(it.taken(), [OPEN(own)]);
  it.supply({ details: [questionDetail(own, 12)] });
  assertOffer(it, 15, BOTH);
});

test('answered elsewhere decides until newer details are there', () => {
  const { it, own } = answered(answeredElsewhere(false));
  assertOffer(it, 7, []);
  it.supply({ details: [questionDetail(own, 8)] });
  assertOffer(it, 7, []);
  it.supply({ details: [questionDetail(own, 12, 'gone')] });
  assertOffer(it, 8, []);
});

test('lost: only "Read it again", once; then the question is gone, and no answer is offered', () => {
  const { it, own } = answered({ is: 'lost' });
  it.press('read-again');
  it.press('read-again');
  assert.deepEqual(it.taken(), [OPEN(own)]);
  assertOffer(it, 4, []);
  it.supply({ details: [questionDetail(own, 12, 'gone')] });
  assertOffer(it, 8, []);
  assert.equal(it.session.unsure[`question:${own.id}`], 'answer', 'nobody can tell how it was answered');
  it.close();
  assert.deepEqual(it.messages(), []);
});

test('the question left its list, or is gone: no answer', () => {
  const left = reading();
  left.it.supply({ questions: read([summary(left.other)]) });
  assertOffer(left.it, 8, []);
  const gone = reading();
  gone.it.supply({ details: [questionDetail(gone.own, 8, 'gone')] });
  assertOffer(gone.it, 8, []);
});

test('Kiblet does not answer, or the sign-in ended, while a question is open: it stays, without an answer', () => {
  for (const [status, row, actions] of [['offline', 3, []], ['signed-out', 2, ['sign-in']]]) {
    const { it } = reading();
    it.supply({ status });
    assertOffer(it, row, actions);
    it.supply({ status: 'ready' });
    assertOffer(it, 15, BOTH);
  }
});

test('a question is changed or written by nobody: no form opens from it', () => {
  const { it } = reading();
  assert.notEqual(it.offer().canChange, true);
});

// ---- what is known of a question ----

test('a question can still be answered until something says that it is over; missing, unread and old data change nothing', () => {
  const isOpen = ({ it, own }) => isStillOpen(it.session, 'question', own.id);
  assert.equal(isOpen(reading()), true);
  for (const [what, end] of [
    ['a stored answer', () => answered(STORED)],
    ['answered elsewhere', () => answered(answeredElsewhere())],
    ['details that are gone', () => {
      const all = reading();
      all.it.supply({ details: [questionDetail(all.own, 9, 'gone')] });
      return all;
    }],
    ['it left its list', () => {
      const all = reading();
      all.it.supply({ questions: read([summary(all.other)]) });
      return all;
    }],
  ]) {
    const all = end();
    const { it, own } = all;
    assert.equal(isOpen(all), false, what);
    for (const details of [[], [questionDetail(own, 10, 'reading')], [questionDetail(own, 10, 'unread')], [questionDetail(own, 4)]]) {
      it.supply({ details });
      assert.equal(isOpen(all), false, `${what}, then ${JSON.stringify(details[0]?.content ?? 'missing').slice(0, 20)}`);
    }
    it.supply({ details: [questionDetail(own, 12)] });
    assert.equal(isOpen(all), true, `${what}, then newer details that show it`);
  }
});

test('a lost answer, a proof or a changed record do not end a question', () => {
  for (const outcome of [{ is: 'lost' }, { is: 'proof' }, refused('record-changed'), refused('wait', { seconds: 30 })]) {
    const { it, own } = answered(outcome);
    assert.equal(isStillOpen(it.session, 'question', own.id), true, JSON.stringify(outcome));
  }
});

// ---- a loss that ends without an answer ----

const plain = version();
const rule = approved();
const forPublic = forDocs();
/** Each modal with its answer: how it is opened and pressed, what shows that nothing was stored, and what shows that it was. */
const MODALS = {
  P: {
    first: () => view({ proposals: read([proposal(plain)]), details: [detail(plain, 5)] }),
    open: (it) => it.open(plain),
    act: ['approve'],
    kind: 'proposal',
    id: plain.id,
    about: plain.text,
    actions: ['approve', 'reject'],
    lost: () => result(plain, 'approve', 9, { is: 'lost' }),
    same: () => [detail(plain, 12)],
    other: () => [detail({ ...plain, text: 'Another text.' }, 12)],
    over: () => [detail({ ...plain, state: 'rejected', answer: { yes: false, by: 'Eve', at: '2026-12-30T09:40:00Z' } }, 12)],
  },
  R: {
    first: () => view({ rules: read([rule]), details: [ruleDetail(rule, 5)] }),
    open: (it) => {
      it.tab('rules');
      it.open(rule, 'rule');
    },
    act: ['stop', 'confirm-stop'],
    kind: 'rule',
    id: rule.id,
    about: rule.text,
    actions: ['stop'],
    lost: () => result(rule, 'stop', 9, { is: 'lost' }),
    same: () => [ruleDetail(rule, 12)],
    other: () => [ruleDetail({ ...rule, reason: 'Another reason.' }, 12)],
    over: () => [ruleDetail({ ...rule, state: 'ended' }, 12)],
  },
  U: {
    first: () => view({ rules: read([forPublic]), details: [ruleDetail(forPublic, 5)], previews: [preview(forPublic, 6)] }),
    open: (it) => {
      it.tab('rules');
      it.open(forPublic, 'rule');
      it.press('ask-public');
    },
    act: ['give-to-public'],
    kind: 'rule',
    id: forPublic.id,
    about: forPublic.text,
    actions: ['give-to-public'],
    lost: () => result(forPublic, 'give-to-public', 9, { is: 'lost' }),
    same: () => [ruleDetail(forPublic, 12)],
    other: () => [ruleDetail({ ...forPublic, reason: 'Another reason.' }, 12)],
    over: () => [ruleDetail({ ...forPublic, publicApproval: PUBLIC_YES }, 12)],
  },
  Q: {
    first: () => view({ questions: read([summary(question())]), details: [questionDetail(question(), 5)] }),
    open: (it) => {
      it.tab('questions');
      it.open(question(), 'question');
    },
    act: ['answer-yes'],
    kind: 'question',
    id: 'q-12',
    about: 'Prices are stored in cents',
    actions: BOTH,
    lost: () => questionResult(question(), 9, { is: 'lost' }),
    same: () => [questionDetail(question(), 12)],
    other: () => [questionDetail(changed(question()), 12)],
    over: () => [questionDetail(question(), 12, 'gone')],
  },
};

for (const [name, of] of Object.entries(MODALS)) {
  const key = `${of.kind}:${of.id}`;
  /** What the modal and the message say of the last answer. */
  const says = (it) => it.session.standing[key]?.result.outcome.is;
  const lost = (isClosed) => {
    const it = screen(of.first());
    of.open(it);
    for (const action of of.act) it.press(action);
    assert.equal(it.row(), 1, 'the answer is on its way');
    if (isClosed) it.close();
    it.supply({ results: [of.lost()] });
    it.taken();
    return it;
  };

  test(`${name}: a loss that ends without an answer says that it was not stored, until the modal is closed or the next answer goes out`, () => {
    for (const next of ['close', 'answer']) {
      const it = lost(false);
      it.supply({ details: of.same() });
      assert.deepEqual([it.row(), says(it), it.focus], [15, 'not-stored', START]);
      for (const action of of.actions) assert.ok(it.actions().includes(action), action);
      if (next === 'close') it.close();
      else for (const action of of.act) it.press(action);
      assert.equal(says(it), undefined, next);
      assert.deepEqual(it.messages(), []);
    }
  });

  test(`${name}: the same with details that differ: the change comes first, and says it too`, () => {
    const it = lost(false);
    it.supply({ details: of.other() });
    assert.deepEqual([it.row(), it.actions(), says(it)], [11, ['go-on'], 'not-stored']);
    it.press('go-on');
    assert.deepEqual([it.row(), says(it)], [15, 'not-stored']);
  });

  test(`${name}: the same after closing: the message stays, says that it was not stored, and opens the item`, () => {
    const it = lost(true);
    assert.deepEqual(it.messages(), [`9: ${of.about}`]);
    it.supply({ details: of.same() });
    assert.deepEqual([it.messages(), it.session.messages[0]?.result.outcome.is, says(it)], [[`9: ${of.about}`], 'not-stored', 'not-stored']);
    it.press('open-message', { message: 9 });
    assert.deepEqual([it.row(), it.messages(), says(it)], [15, [], 'not-stored']);
    it.close();
    assert.deepEqual([it.messages(), says(it)], [[], undefined]);
  });

  test(`${name}: details that show an answer, an end or a yes: nothing says that it was not stored`, () => {
    for (const isClosed of [false, true]) {
      const it = lost(isClosed);
      it.supply({ details: of.over() });
      assert.notEqual(says(it), 'not-stored');
      assert.ok([...it.session.messages, ...it.session.later].every(({ result: { outcome } }) => outcome.is !== 'not-stored' && outcome.is !== 'lost'));
    }
  });
}

test('a loss that ends while the open modal cannot say it, because Kiblet does not answer: a message after closing says it', () => {
  const { it, own } = answered({ is: 'lost' });
  it.supply({ status: 'offline', details: [questionDetail(own, 12)] });
  assert.equal(it.row(), 3);
  it.close();
  it.supply({ status: 'ready' });
  assert.deepEqual([it.messages(), it.session.messages[0]?.result.outcome.is], [[`9: ${own.title}`], 'not-stored']);
});

// ---- the model ----

test('in random sequences a question offers, keeps and sends exactly what data-model.md says, and no answer goes out twice', () => {
  const counts = {};
  for (let seed = 1; seed <= 500; seed += 1) runQuestions(seed, 60, counts);
  const rows = [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 15].map((row) => `Q${row}`);
  const heard = ['stored', 'lost', 'question-answered', 'record-changed', 'signed-out', 'proof', 'wait'].map((is) => `heard ${is}`);
  for (const name of [...rows, ...heard, 'open', 'answer', 'sign-in', 'from a message']) assert.ok(counts[name] >= 20, `${name}: ${JSON.stringify(counts)}`);
});
