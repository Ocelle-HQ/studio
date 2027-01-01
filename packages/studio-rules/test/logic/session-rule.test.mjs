// The step function for approved rules and for the question about public projects (US4; data-model.md, the columns R and
// U): stopping, giving a rule to public projects, the rows, changes and public flags. At the end the screen runs beside a
// model that is made from the text of data-model.md.
import assert from 'node:assert/strict';
import test from 'node:test';
import { runAnswers } from '../support/answers-run.mjs';
import * as sessionHelpers from '../support/session.mjs';
import { ACTIONS, screen } from '../support/session.mjs';
import {
  DOCS_SITE,
  PUBLIC_YES,
  STARTER_KIT,
  WEBSHOP,
  approved,
  detail,
  forDocs,
  preview,
  projects,
  proposal,
  publicVersion,
  read,
  refused,
  result,
  ruleDetail,
  variant,
  version,
  view,
} from '../support/data.mjs';

// The scaffold of this phase does not have this helper. It is looked up when a test uses it, not while the file loads.
const saysYet = (...of) => sessionHelpers.saysYet(...of);
const isStillOpen = (...of) => sessionHelpers.isStillOpen(...of);

const plain = approved();
const own = forDocs();
const given = forDocs({ publicApproval: PUBLIC_YES });
const OPEN = (of, kind = 'rule') => ({ name: 'studio-rules-open-item', detail: { kind, id: of.id } });
const STOP = (of) => ({ name: 'studio-rule-stop', detail: { version: of.id } });
const READ = (of) => ({ name: 'studio-rule-read-public-preview', detail: { version: of.id } });
const GIVE = (of, order, previewOrder) => ({ name: 'studio-rule-give-to-public', detail: { version: of.id, shown: { detail: order, preview: previewOrder } } });
const START = { is: 'start-line' };
const TAB = { is: 'selected-tab' };
const TILE = (of) => ({ is: 'tile', subject: { kind: 'rule', id: of.id } });

/** Exactly this row and these actions; every other action does nothing. */
function assertOffer(it, row, actions, message = '') {
  assert.deepEqual({ row: it.row(), actions: it.actions() }, { row, actions: [...actions].sort() }, message);
  for (const action of ACTIONS) {
    if (actions.includes(action)) continue;
    it.press(action);
    assert.deepEqual([it.taken(), it.row(), it.actions()], [[], row, [...actions].sort()], `${message} "${action}" does nothing`);
  }
}

/** The open modal of an approved rule, with details 5. */
function openedRule(of = own, content = {}, more = {}) {
  const it = screen(view({ rules: read([of]), ...more }));
  it.tab('rules');
  it.open(of, 'rule');
  it.supply({ details: [ruleDetail(of, 5, content)] });
  assert.deepEqual(it.taken(), [OPEN(of)]);
  return it;
}
/** The question about public projects from an approved rule, with details 5 and preview 6. */
function asked(content = [variant(own)]) {
  const it = openedRule();
  it.press('ask-public');
  it.supply({ previews: [preview(own, 6, content)] });
  assert.deepEqual(it.taken(), [READ(own)]);
  return it;
}
const waits = publicVersion({ project: null });
const stored = forDocs({ project: null });
/** The same question right after an approval; it has no details. */
function askedAfter({ content = [variant(waits)], details = {}, isRead = true } = {}) {
  const it = screen(view({ proposals: read([proposal(waits)]), details: [detail(waits, 5, details)] }));
  it.open(waits);
  it.press('approve');
  it.taken();
  it.supply({ proposals: read([]), rules: read([stored]), results: [result(waits, 'approve', 7, { is: 'stored', version: stored })] });
  if (isRead) it.supply({ previews: [preview(waits, 8, content)] });
  return it;
}

// ---- an approved rule ----

test('an approved rule opens from the tab "Approved", and its answer is no reason to offer nothing', () => {
  const it = screen(view({ rules: read([own]) }));
  it.open(own, 'rule');
  assert.deepEqual([it.taken(), it.offer()], [[], null], 'its tile is in another tab');
  it.tab('rules');
  it.open(own, 'rule');
  assert.deepEqual([it.taken(), it.focus], [[OPEN(own)], START]);
  assertOffer(it, 9, []);
  it.supply({ details: [ruleDetail(own, 5)] });
  assertOffer(it, 15, ['ask-public', 'stop']);
});

for (const [what, of, actions] of [
  ['public projects have it', given, ['stop']],
  ['it applies to no public project', plain, ['stop']],
  ['it is for all projects, and public ones do not have it', approved({ appliesToPublicProject: true }), ['ask-public', 'stop']],
]) {
  test(`what an approved rule offers when ${what}`, () => assertOffer(openedRule(of), 15, actions));
}

test('stopping asks first; only the confirmation sends, once', () => {
  const it = openedRule();
  it.press('stop');
  assert.deepEqual([it.taken(), it.session.modal.step, it.focus, it.actions()], [[], 'confirm-stop', START, ['back', 'confirm-stop']]);
  it.press('confirm-stop');
  it.press('confirm-stop');
  assert.deepEqual(it.taken(), [STOP(own)]);
  assertOffer(it, 1, []);
});

for (const [how, leave] of [['Back', (it) => it.press('back')], ['Escape or the close button', (it) => it.close()]]) {
  test(`${how} goes from the confirmation to the rule, with the focus on "Stop this rule"`, () => {
    const it = openedRule();
    it.press('stop');
    leave(it);
    assert.deepEqual([it.taken(), it.session.modal.step, it.focus], [[], 'read', { is: 'action', action: 'stop' }]);
    assertOffer(it, 15, ['ask-public', 'stop']);
  });
}

test('a version begins to wait during the confirmation: the change comes first', () => {
  const it = openedRule();
  it.press('stop');
  it.supply({ details: [ruleDetail(own, 8, { waiting: { id: 'v-dates-3', version: publicVersion({ id: 'v-dates-3' }) } })] });
  assert.equal(it.session.modal.step, 'read');
  assertOffer(it, 11, ['go-on']);
  it.press('go-on');
  assertOffer(it, 15, ['ask-public', 'stop']);
});

test('stopped: the modal closes, a short message follows, and the focus goes to the tile that took its place', () => {
  const it = openedRule(own, {}, { rules: read([own, plain]) });
  it.press('stop');
  it.press('confirm-stop');
  it.taken();
  it.supply({ rules: read([plain]), results: [result(own, 'stop', 9, { is: 'stored', version: forDocs({ state: 'ended' }) })] });
  assert.deepEqual([it.offer(), it.taken(), it.messages(), it.focus], [null, [], [`9: ${own.text}`], TILE(plain)]);
});

test('stopped, and it was the last one: the focus goes to the tab, which stays', () => {
  const it = openedRule();
  it.press('stop');
  it.press('confirm-stop');
  it.supply({ rules: read([]), results: [result(own, 'stop', 9, { is: 'stored', version: null })] });
  assert.deepEqual([it.focus, it.session.tab], [TAB, 'rules']);
});

test('stopping came back lost, after closing: a message, and nothing is offered before newer details', () => {
  const it = openedRule();
  it.press('stop');
  it.press('confirm-stop');
  it.close();
  it.taken();
  it.supply({ results: [result(own, 'stop', 9, { is: 'lost' })] });
  assert.deepEqual(it.messages(), [`9: ${own.text}`]);
  it.press('open-message', { message: 9 });
  assert.deepEqual(it.taken(), [OPEN(own)]);
  assertOffer(it, 4, ['read-again']);
  it.supply({ details: [ruleDetail(own, 8)] });
  assertOffer(it, 4, ['read-again']);
  it.supply({ details: [ruleDetail(own, 12)] });
  assertOffer(it, 15, ['ask-public', 'stop']);
});

// ---- the rows of an approved rule and of the question ----

/** By result: the row and the actions of an approved rule, and of the question about public projects. */
const next = forDocs({ id: 'v-dates-3', number: 3, text: 'Dates are written out.' });
const NEWER = refused('newer-version', { next: { kind: 'rule', id: next.id } });
const RESULTS = [
  ['sent', { is: 'sent' }, [1, []], [1, []]],
  ['proof', { is: 'proof' }, [1, []], [1, []]],
  ['signed-out', { is: 'signed-out' }, [2, ['sign-in']], [2, ['sign-in']]],
  ['lost', { is: 'lost' }, [4, ['read-again']], [4, ['read-again']]],
  ['newer-version', NEWER, [5, ['read-again']], [5, ['read-again']]],
  ['record-changed', refused('record-changed'), [5, ['read-again']], [5, ['read-again']]],
  ['rule-ended', refused('rule-ended'), [6, ['write-new']], [6, ['write-new']]],
  ['answered', refused('answered', { answer: own.answer }), [7, []], [7, []]],
  ['no-proof', { is: 'no-proof' }, [15, ['ask-public', 'stop']], [15, ['give-to-public']]],
  ['wait', refused('wait', { seconds: 9 }), [15, ['ask-public', 'stop']], [15, ['give-to-public']]],
  ['something-new', refused('something-new'), [15, ['ask-public', 'stop']], [15, ['give-to-public']]],
];
for (const [name, outcome, inRule, inQuestion] of RESULTS) {
  test(`stopping came back "${name}": row ${inRule[0]}`, () => {
    const it = openedRule();
    it.press('stop');
    it.press('confirm-stop');
    it.supply({ results: [result(own, 'stop', 9, outcome)] });
    it.taken();
    assertOffer(it, ...inRule);
  });

  test(`giving it to public projects came back "${name}": row ${inQuestion[0]}, from an approved rule and after an approval`, () => {
    for (const [it, of] of [[asked(), own], [askedAfter(), waits]]) {
      it.press('give-to-public');
      it.supply({ results: [result(of, 'give-to-public', 11, outcome)] });
      it.taken();
      assertOffer(it, ...inQuestion);
    }
  });
}

for (const [what, row, actions, of, content] of [
  ['8: it is gone', 8, [], own, 'gone'],
  ['9: the details are being read', 9, [], own, 'reading'],
  ['10: they could not be read', 10, ['read-again'], own, 'unread'],
  ['12: a state that the screen does not know', 12, [], forDocs({ state: 'paused' }), {}],
  ['13: the text of the waiting version is missing', 13, ['ask-public'], own, { waiting: { id: 'v-x', version: null } }],
  ['13: the same when public projects have the rule', 13, [], given, { waiting: { id: 'v-x', version: null } }],
  ['15: a version waits, with its text', 15, ['ask-public', 'stop'], own, { waiting: { id: 'v-x', version: version() } }],
]) {
  test(`an approved rule, row ${what}`, () => assertOffer(openedRule(of, content), row, actions));
}

test('an approved rule, rows 2, 3 and 11', () => {
  const it = openedRule();
  it.supply({ status: 'offline' });
  assertOffer(it, 3, []);
  it.supply({ status: 'signed-out' });
  assertOffer(it, 2, ['sign-in']);
  it.supply({ status: 'ready', details: [ruleDetail(given, 8)] });
  assertOffer(it, 11, ['go-on']);
});

test('an approved rule that left its list no longer counts, until newer details are there', () => {
  const it = openedRule();
  it.supply({ rules: read([plain]) });
  assertOffer(it, 8, []);
});

for (const [what, start, of] of [['from an approved rule', asked, own], ['after an approval', askedAfter, waits]]) {
  test(`the question about public projects ${what}, row 14: missing, being read, unread`, () => {
    const it = start === asked ? openedRule() : askedAfter({ isRead: false });
    if (start === asked) {
      it.press('ask-public');
      it.press('ask-public');
      assert.deepEqual(it.taken(), [READ(of)], 'one press asks once');
      assertOffer(it, 14, [], 'asked for: it is being read before the host says anything');
      it.supply({});
      assertOffer(it, 14, [], 'an update without a preview changes nothing');
    } else assertOffer(it, 14, ['read-again'], 'missing');
    it.supply({ previews: [preview(of, 8, 'reading')] });
    assertOffer(it, 14, [], 'being read');
    it.supply({ previews: [preview(of, 8, 'unread')] });
    assertOffer(it, 14, ['read-again'], 'unread');
    it.press('read-again');
    it.press('read-again');
    assert.deepEqual(it.taken(), [READ(of)], 'one intent for the preview, not for the item');
    it.supply({ previews: [preview(of, 8, 'unread')] });
    assertOffer(it, 14, [], 'the failure from before does not end the new read');
    it.supply({ previews: [preview(of, 9)] });
    assertOffer(it, 15, ['give-to-public'], 'the first preview is no change');
  });

  test(`the question about public projects ${what}: a preview that was there is read again, unread, then the same or another one`, () => {
    for (const [content, row] of [[[variant(of)], 15], [[], 11]]) {
      const it = start();
      it.taken();
      it.supply({ previews: [preview(of, 12, 'reading')] });
      assertOffer(it, 14, []);
      it.supply({ previews: [preview(of, 12, 'unread')] });
      assertOffer(it, 14, ['read-again']);
      it.supply({ previews: [preview(of, 13, content)] });
      assertOffer(it, row, row === 15 ? ['give-to-public'] : ['go-on']);
      if (row === 11) it.press('go-on');
      assertOffer(it, 15, ['give-to-public']);
    }
  });

  test(`the question about public projects ${what}: a preview that was there and goes away is missing, not unread; an older one does not come back`, () => {
    const it = start();
    it.taken();
    it.supply({ previews: [] });
    assertOffer(it, 14, ['read-again']);
    assert.notEqual(it.session.shown.preview?.content, 'unread');
    it.supply({ previews: [preview(of, 3, [])] });
    assertOffer(it, 14, ['read-again'], 'an older one');
    it.press('read-again');
    assert.deepEqual(it.taken(), [READ(of)]);
    it.supply({ previews: [] });
    assertOffer(it, 14, [], 'asked for again: it is being read, not missing');
    it.supply({ previews: [preview(of, 12, [])] });
    assertOffer(it, 11, ['go-on'], 'another one is still a change');
  });

  test(`the question about public projects ${what}, rows 2 and 3`, () => {
    const it = start();
    it.taken();
    it.supply({ status: 'offline' });
    assertOffer(it, 3, []);
    it.supply({ status: 'signed-out' });
    assertOffer(it, 2, ['sign-in']);
    it.supply({ status: 'ready' });
    assertOffer(it, 15, ['give-to-public']);
  });
}

test('the question from an approved rule: its details count in rows 8 to 11', () => {
  for (const [content, row, actions] of [['gone', 8, []], ['reading', 9, []], ['unread', 10, ['read-again']], [{ waiting: { id: 'v-x', version: null } }, 11, ['go-on']]]) {
    const it = asked();
    it.supply({ details: [ruleDetail(own, 9, content)] });
    assertOffer(it, row, actions, JSON.stringify(content));
    if (row !== 10) continue;
    it.press('read-again');
    assert.deepEqual(it.taken(), [OPEN(own)], 'row 10 asks for the rule, not for the preview');
    assertOffer(it, 9, []);
    it.supply({});
    assertOffer(it, 9, [], 'the failure from before does not end the new read');
    it.supply({ details: [ruleDetail(own, 10, content)] });
    assertOffer(it, 10, ['read-again'], 'it failed again');
  }
});

// ---- giving a rule to public projects ----

test('from an approved rule: one intent asks for the preview, one is the yes, with both numbers', () => {
  const it = asked();
  assert.deepEqual([it.session.modal.is, it.session.modal?.after, it.session.modal?.takenAway], ['public', null, false]);
  assertOffer(it, 15, ['give-to-public']);
  it.press('give-to-public');
  it.press('give-to-public');
  assert.deepEqual(it.taken(), [GIVE(own, 5, 6)]);
  it.supply({ rules: read([given]), results: [result(own, 'give-to-public', 9, { is: 'stored', version: given })] });
  assert.deepEqual([it.offer(), it.taken(), it.messages(), it.focus], [null, [], [`9: ${own.text}`], TILE(own)]);
});

test('the question opens only from the rule on the screen, with the focus on its start line', () => {
  const it = openedRule();
  it.press('ask-public');
  assert.deepEqual([it.focus, it.session.modal.is], [START, 'public']);
});

test('after an approval the question takes the place of the modal; the yes names no details', () => {
  const it = screen(view({ proposals: read([proposal(waits)]), details: [detail(waits, 5)] }));
  it.open(waits);
  it.press('approve');
  it.taken();
  it.supply({ proposals: read([]), rules: read([stored]), results: [result(waits, 'approve', 7, { is: 'stored', version: stored })] });
  assert.deepEqual([it.session.modal?.is, it.session.modal?.version, it.session.modal?.after], ['public', waits.id, 'approve']);
  assert.deepEqual([it.focus, it.taken(), it.messages()], [START, [], []], 'the screen asks for nothing by itself; the message waits');
  it.supply({ previews: [preview(waits, 8)] });
  assertOffer(it, 15, ['give-to-public']);
  it.press('give-to-public');
  assert.deepEqual(it.taken(), [GIVE(waits, null, 8)]);
  it.supply({ results: [result(waits, 'give-to-public', 11, { is: 'stored', version: { ...stored, publicApproval: PUBLIC_YES } })] });
  assert.deepEqual([it.offer(), it.messages(), it.focus, it.session.tab], [null, [`7: ${waits.text}`, `11: ${waits.text}`], TAB, 'proposals']);
});

test('no question follows: public projects have it, it applies to none, the modal was closed, or it was a rejection', () => {
  for (const [what, outcomeVersion, action, isClosed] of [
    ['they have it', { ...stored, publicApproval: PUBLIC_YES }, 'approve', false],
    ['it applies to none', { ...stored, appliesToPublicProject: false }, 'approve', false],
    ['closed before', stored, 'approve', true],
    ['rejected', { ...waits, state: 'rejected' }, 'reject', false],
  ]) {
    const it = screen(view({ proposals: read([proposal(waits)]), details: [detail(waits, 5)] }));
    it.open(waits);
    it.press(action);
    if (action === 'reject') it.press('confirm-reject');
    if (isClosed) it.close();
    it.supply({ results: [result(waits, action, 7, { is: 'stored', version: outcomeVersion })] });
    assert.deepEqual([it.offer(), it.messages()], [null, [`7: ${waits.text}`]], what);
  }
});

test('"Private projects only", "Not now" and Escape send nothing and close; then the message of the approval is there', () => {
  const it = askedAfter();
  it.close();
  assert.deepEqual([it.taken(), it.offer(), it.messages(), it.focus], [[], null, [`7: ${waits.text}`], TAB]);
  const from = asked();
  from.close();
  assert.deepEqual([from.taken(), from.offer(), from.focus], [[], null, TILE(own)]);
});

test('giving it to public projects came back lost: "Read it again" asks for the rule; its yes in the new details is the end', () => {
  for (const [it, of] of [[asked(), own], [askedAfter(), waits]]) {
    it.press('give-to-public');
    it.supply({ results: [result(of, 'give-to-public', 11, { is: 'lost' })] });
    it.taken();
    it.supply({ previews: [preview(of, 12)] });
    assertOffer(it, 4, ['read-again'], 'a new preview is not enough');
    it.press('read-again');
    assert.deepEqual(it.taken(), [OPEN(of)]);
    it.supply({ details: [ruleDetail({ ...of, state: 'in-force', publicApproval: PUBLIC_YES }, 13)] });
    assert.deepEqual([it.offer(), it.taken()], [null, []]);
    assert.ok(it.messages().includes(`11: ${of.text}`), `it says what was done: ${it.messages()}`);
  }
});

test('the same, and the version with that yes is not in force: nobody can tell if it counts, so the modal stays and no message comes', () => {
  const ended = (of) => ({ ...of, state: 'ended', publicApproval: PUBLIC_YES });
  const lost = (it, of) => {
    it.press('give-to-public');
    it.supply({ results: [result(of, 'give-to-public', 11, { is: 'lost' })] });
    it.press('read-again');
    it.taken();
    it.supply({ details: [ruleDetail(ended(of), 13)] });
    assert.ok(it.offer() !== null, 'the modal stays');
  };
  // After an approval these are the first details; an approved rule had others, so the change comes first.
  const after = askedAfter();
  lost(after, waits);
  assertOffer(after, 12, []);
  after.close();
  assert.deepEqual(after.messages(), [`7: ${waits.text}`], 'only the message about the approval');
  const from = asked();
  lost(from, own);
  assertOffer(from, 11, ['go-on']);
  from.press('go-on');
  assertOffer(from, 12, []);
  from.close();
  assert.deepEqual(from.messages(), []);
});

test('the same, and the new details have no yes for public projects: one more try is possible', () => {
  const it = asked();
  it.press('give-to-public');
  it.supply({ results: [result(own, 'give-to-public', 11, { is: 'lost' })] });
  it.taken();
  it.supply({ details: [ruleDetail(own, 13)] });
  assertOffer(it, 15, ['give-to-public']);
  it.press('give-to-public');
  assert.deepEqual(it.taken(), [GIVE(own, 13, 6)]);
});

test('a newer version instead of the yes for public projects: the modal of that rule takes its place, and the change comes first', () => {
  for (const [it, of] of [[asked(), own], [askedAfter(), waits]]) {
    it.press('give-to-public');
    it.supply({ details: [ruleDetail(next, 10)], results: [result(of, 'give-to-public', 11, NEWER)] });
    it.taken();
    assert.deepEqual([it.session.modal.is, it.session.modal.kind, it.session.modal.id], ['item', 'rule', next.id]);
    assertOffer(it, 11, ['go-on'], 'also if nothing was agreed to');
    it.press('go-on');
    assertOffer(it, 15, ['ask-public', 'stop']);
  }
});

// ---- when the question is over (rows 10a, 11a and 12) ----

const yesFor = (of) => ({ ...of, state: 'in-force', publicApproval: PUBLIC_YES });
for (const [what, start, of] of [['from an approved rule', asked, own], ['after an approval', askedAfter, waits]]) {
  test(`${what}: the details say that public projects have the rule already, before and after "Go on": no yes is offered or sent`, () => {
    const it = start();
    it.taken();
    it.supply({ details: [ruleDetail(yesFor(of), 12)] });
    assertOffer(it, '10a', []);
    const later = start();
    later.taken();
    later.supply({ details: [ruleDetail({ ...of, state: 'in-force', reason: 'Another one.' }, 12)] });
    if (later.row() === 11) later.press('go-on');
    assertOffer(later, 15, ['give-to-public']);
    later.supply({ details: [ruleDetail(yesFor(of), 13)] });
    assertOffer(later, '10a', [], 'also when details were there before');
    later.supply({ details: [ruleDetail({ ...of, state: 'in-force', reason: 'Another one.' }, 14)] });
    assertOffer(later, 15, ['give-to-public'], 'what was agreed is back: the question too');
    later.supply({ details: [ruleDetail({ ...of, state: 'in-force', reason: 'A third one.' }, 15)] });
    assertOffer(later, 11, ['go-on'], 'something else is a change');
  });

  test(`${what}: the version applies to no public project: the question is over`, () => {
    const it = start();
    it.taken();
    it.supply({ details: [ruleDetail({ ...of, state: 'in-force', appliesToPublicProject: false }, 12)] });
    assertOffer(it, '10a', []);
  });

  test(`${what}: the rule is not in force: its state, also with an approval for public projects`, () => {
    for (const publicApproval of [null, PUBLIC_YES]) {
      const it = start();
      it.taken();
      it.supply({ details: [ruleDetail({ ...of, state: 'ended', publicApproval }, 12)] });
      if (it.row() === 11) it.press('go-on');
      assertOffer(it, 12, []);
    }
  });

  test(`${what}: the rule was stopped: row 8, also while its tile is still there`, () => {
    for (const rules of [[], [{ ...of, state: 'in-force' }]]) {
      const it = start();
      it.taken();
      it.supply({ rules: read(rules), details: [ruleDetail(of, 12, 'gone')] });
      assertOffer(it, 8, []);
    }
  });
}

test('the own project is private or not known from the start: the question is over at once', () => {
  for (const [value, row] of [[false, '10a'], [null, '11a']]) {
    const it = openedRule(own, {}, flag(DOCS_SITE, value));
    it.press('ask-public');
    it.supply({ previews: [preview(own, 6)] });
    it.taken();
    assertOffer(it, row, []);
    it.supply(flag(DOCS_SITE, true));
    assertOffer(it, 11, ['go-on'], 'public now: a change, then the question');
    it.press('go-on');
    assertOffer(it, 15, ['give-to-public']);
  }
});

test('"Give it to public projects": a preview that is there is shown at once, and an old failure does not end the read', () => {
  const there = openedRule(own, {}, { previews: [preview(own, 3)] });
  there.press('ask-public');
  assert.deepEqual(there.taken(), [READ(own)]);
  assertOffer(there, 15, ['give-to-public']);
  const failed = openedRule(own, {}, { previews: [preview(own, 3, 'unread')] });
  failed.press('ask-public');
  assert.deepEqual(failed.taken(), [READ(own)]);
  assertOffer(failed, 14, []);
  failed.supply({});
  assertOffer(failed, 14, [], 'the same failure again');
  failed.supply({ previews: [preview(own, 8, 'unread')] });
  assertOffer(failed, 14, ['read-again'], 'this read failed too');
});

test('"Give it to public projects" while the preview is being read: what comes under its own number ends that read', () => {
  for (const [what, content, row, actions] of [['content', undefined, 15, ['give-to-public']], ['a failure', 'unread', 14, ['read-again']]]) {
    const it = openedRule(own, {}, { previews: [preview(own, 6, 'reading')] });
    it.press('ask-public');
    assert.deepEqual(it.taken(), [READ(own)]);
    assertOffer(it, 14, [], 'it is being read');
    it.supply({ previews: [preview(own, 6, content)] });
    assertOffer(it, row, actions, `the first press, ${what}`);

    // The question is closed while read 9 is under way, and asked again.
    const again = openedRule(own, {}, { previews: [preview(own, 3, 'unread')] });
    again.press('ask-public');
    again.supply({ previews: [preview(own, 9, 'reading')] });
    again.close();
    again.open(own, 'rule');
    again.press('ask-public');
    again.taken();
    assertOffer(again, 14, [], 'it is still being read');
    again.supply({ previews: [preview(own, 9, content)] });
    assertOffer(again, row, actions, `closed and asked again, ${what}`);
  }
});

test('"Read it again" in the question: the read that follows ends under its own number, with content and with a failure', () => {
  for (const [content, row, actions] of [[undefined, 15, ['give-to-public']], ['unread', 14, ['read-again']]]) {
    const it = asked('unread');
    it.press('read-again');
    it.taken();
    it.supply({ previews: [preview(own, 9, 'reading')] });
    assertOffer(it, 14, []);
    it.supply({ previews: [preview(own, 9, content)] });
    assertOffer(it, row, actions, content);
  }
});

// ---- a lost approval that was stored ----

const EVE = { yes: true, by: 'Eve', at: '2026-12-30T09:40:00Z' };
const byEve = (of, over = {}) => ({ ...of, state: 'in-force', answer: EVE, ...over });
/** The approval of a waiting rule was lost; `isClosed`: its modal was closed and opened again before the details came. */
function lostApproval(of = waits, { details = {}, isClosed = false } = {}) {
  const it = screen(view({ proposals: read([proposal(of)]), details: [detail(of, 5, details)] }));
  it.open(of);
  it.press('approve');
  it.supply({ results: [result(of, 'approve', 9, { is: 'lost' })] });
  if (isClosed) {
    it.close();
    it.open(of);
  } else it.press('read-again');
  it.taken();
  return it;
}

for (const isClosed of [false, true]) {
  test(`a lost approval was stored: the question takes the place of the modal${isClosed ? ', which was opened again' : ''}; it names who approved it`, () => {
    const it = lostApproval(waits, { isClosed });
    const now = byEve(waits, { reason: 'As it was read.' });
    it.supply({ proposals: read([]), rules: read([now]), details: [detail(now, 12)] });
    assert.deepEqual([it.session.modal?.is, it.session.modal?.version, it.session.modal?.answer, it.session.modal?.takenAway], ['public', waits.id, EVE, false]);
    assert.deepEqual([it.focus, it.taken(), it.messages()], [START, [], []], 'nothing is sent by itself, and the message waits');
    assertOffer(it, 14, ['read-again']);
    it.supply({ previews: [preview(waits, 13)] });
    assertOffer(it, 15, ['give-to-public']);
    it.close();
    assert.deepEqual(it.messages(), [`9: ${waits.text}`]);
    it.press('close-message', { message: 9 });
    assert.deepEqual(it.messages(), [], 'it is a short message');
  });
}

test('a lost approval was stored: whether public projects lost a rule is as it was when the approval was sent', () => {
  const inForce = approved({ rule: waits.rule, appliesToPublicProject: true, publicApproval: PUBLIC_YES });
  for (const [details, takenAway] of [[{ inForce }, true], [{ inForce: { ...inForce, publicApproval: null } }, false]]) {
    const it = lostApproval(waits, { details });
    it.supply({ details: [detail(byEve(waits), 12)] });
    assert.deepEqual([it.session.modal?.is, it.session.modal?.takenAway], ['public', takenAway]);
  }
});

for (const [what, of, now] of [
  ['a no', waits, byEve(waits, { state: 'rejected', answer: { ...EVE, yes: false } })],
  ['public projects have their yes', waits, byEve(waits, { publicApproval: PUBLIC_YES })],
  ['it applies to no public project', version(), byEve(version())],
  ['it is not in force', waits, byEve(waits, { state: 'ended' })],
]) {
  test(`no question after a lost approval: ${what}`, () => {
    const it = lostApproval(of);
    it.supply({ details: [detail(now, 12)] });
    assertOffer(it, 7, []);
    it.close();
    assert.deepEqual(it.messages(), []);
  });
}

test('no question: nothing was lost, a rejection was lost, or the loss was there before the screen', () => {
  const start = () => screen(view({ proposals: read([proposal(waits)]), details: [detail(waits, 5)] }));
  const quiet = start();
  quiet.open(waits);
  const refusedOnce = start();
  refusedOnce.open(waits);
  refusedOnce.press('approve');
  refusedOnce.supply({ results: [result(waits, 'approve', 9, { is: 'no-proof' })] });
  const rejected = start();
  rejected.open(waits);
  rejected.press('reject');
  rejected.press('confirm-reject');
  rejected.supply({ results: [result(waits, 'reject', 9, { is: 'lost' })] });
  const before = screen(view({ proposals: read([proposal(waits)]), details: [detail(waits, 5)], results: [result(waits, 'approve', 9, { is: 'lost' })] }));
  before.open(waits);
  for (const [name, it] of Object.entries({ quiet, refusedOnce, rejected, before })) {
    it.taken();
    it.supply({ details: [detail(byEve(waits), 12)] });
    assertOffer(it, 7, [], name);
  }
});

test('a loss that was there before the screen, and the rule was approved: row 7, and no message, with the modal open and closed', () => {
  for (const isClosed of [false, true]) {
    const it = screen(view({ proposals: read([proposal(waits)]), details: [detail(waits, 5)], results: [result(waits, 'approve', 9, { is: 'lost' })] }));
    assert.deepEqual(it.messages(), [`9: ${waits.text}`], 'the loss is said');
    if (!isClosed) it.open(waits);
    it.supply({ details: [detail(byEve(waits), 12)] });
    if (isClosed) {
      assert.deepEqual(it.messages(), []);
      it.open(waits);
    }
    it.taken();
    assertOffer(it, 7, [], isClosed ? 'closed' : 'open');
    it.close();
    assert.deepEqual(it.messages(), [], isClosed ? 'closed' : 'open');
  }
});

test('a refusal for a new state has ended: it does not make the next details of the question a change', () => {
  for (const [start, of] of [[asked, own], [askedAfter, waits]]) {
    const it = start();
    it.press('give-to-public');
    it.taken();
    it.supply({ results: [result({ ...of, state: 'in-force' }, 'give-to-public', 20, refused('record-changed'))] });
    assertOffer(it, 5, ['read-again']);
    const now = { ...(of === own ? own : stored), reason: 'Another one.' };
    it.supply({ details: [ruleDetail(now, 21)] });
    assertOffer(it, 11, ['go-on']);
    it.press('go-on');
    assertOffer(it, 15, ['give-to-public']);
    it.supply({ details: [ruleDetail(now, 22, 'reading')] });
    it.supply({ details: [ruleDetail(now, 23)] });
    assertOffer(it, 15, ['give-to-public'], 'the same details again');
  }
});

test('"Approve without the public project": what public projects lose with it is remembered for the question', () => {
  const ends = [{ id: 'v-same', version: approved({ id: 'v-same', rule: 'r-same', project: { ...DOCS_SITE }, appliesToPublicProject: true, publicApproval: PUBLIC_YES }), waiting: null }];
  const it = screen(view({ proposals: read([proposal(ownAfter)]), details: [detail(ownAfter, 5, { ends })], previews: [preview(ownAfter, 6)] }));
  it.open(ownAfter);
  it.press('approve');
  it.supply({ results: [result(ownAfter, 'approve', 9, refused('separate-yes'))] });
  it.press('approve-without');
  it.supply({ results: [result(ownAfter, 'approve', 12, { is: 'stored', version: ownStored })] });
  assert.deepEqual([it.session.modal?.is, it.session.modal?.takenAway], ['public', true]);
});

// ---- the public flags belong to the preview ----

const withPrivate = [variant(own, { projects: [DOCS_SITE, WEBSHOP] })];
const flag = (project, value) => ({ projects: projects({ [project.id]: value }) });
for (const [what, start, of] of [
  ['from an approved rule', asked, own],
  ['after an approval', (content) => askedAfter({ content }), waits],
]) {
  for (const [how, renew] of [['its old number', () => ({})], ['a new number', (order) => ({ previews: [preview(of, order, withPrivate)] })]]) {
    test(`${what}, a private project of the preview becomes public, with ${how}: no yes until "Go on"; it goes back before and after that`, () => {
      const it = start(withPrivate);
      it.taken();
      it.supply({ ...flag(WEBSHOP, true), ...renew(20) });
      assertOffer(it, 11, ['go-on']);
      it.supply({ ...flag(WEBSHOP, false), ...renew(21) });
      assertOffer(it, 15, ['give-to-public'], 'no change is left');
      it.supply({ ...flag(WEBSHOP, true), ...renew(22) });
      it.press('go-on');
      assertOffer(it, 15, ['give-to-public']);
      it.supply({ ...flag(WEBSHOP, false), ...renew(23) });
      assertOffer(it, 11, ['go-on'], 'a new change');
      it.press('go-on');
      it.press('give-to-public');
      assert.equal(it.taken()[0].detail.shown.preview, renew(23).previews ? 23 : it.view.previews[0].order);
    });

    test(`${what}, the flag changes while the preview is unread, with ${how}: a change when it is back`, () => {
      const it = start(withPrivate);
      it.taken();
      it.supply({ previews: [preview(of, 15, 'unread')] });
      it.supply({ ...flag(WEBSHOP, true) });
      assertOffer(it, 14, ['read-again']);
      it.supply({ previews: [preview(of, 22, withPrivate)] });
      assertOffer(it, 11, ['go-on']);
    });
  }
}

const ownAfter = publicVersion({ id: 'v-own-2' });
const ownStored = forDocs({ id: ownAfter.id });
/** The question after an approval that did not carry the statement: the version in force was for all projects. */
function askedForOne(content) {
  const it = screen(view({ proposals: read([proposal(ownAfter, true)]), details: [detail(ownAfter, 5, { inForce: approved({ rule: ownAfter.rule }) })] }));
  it.open(ownAfter);
  it.press('approve');
  it.supply({ proposals: read([]), results: [result(ownAfter, 'approve', 7, { is: 'stored', version: ownStored })], previews: [preview(ownAfter, 8, content)] });
  it.taken();
  return it;
}
for (const [what, content] of [
  ['is empty', []],
  ['has only a part for later projects', [variant(own, { projects: [] })]],
]) {
  for (const value of [false, null]) {
    test(`the preview ${what}, and the project of the rule is ${value === null ? 'not in the list any more: a change, then nothing to give' : 'private now: the question is over'}; back again: it is asked`, () => {
      for (const it of [asked(content), askedForOne(content)]) {
        assertOffer(it, 15, ['give-to-public']);
        it.supply(flag(DOCS_SITE, value));
        if (value === null) {
          assertOffer(it, 11, ['go-on']);
          it.press('go-on');
          assertOffer(it, '11a', []);
          it.supply(flag(DOCS_SITE, true));
          assertOffer(it, 11, ['go-on'], 'another change');
          it.press('go-on');
        } else assertOffer(it, '10a', []);
        it.supply(flag(DOCS_SITE, true));
        assertOffer(it, 15, ['give-to-public']);
        it.supply(flag(STARTER_KIT, false));
        assertOffer(it, 15, ['give-to-public'], 'a project that is not in it says nothing');
      }
    });
  }
}

// ---- what public projects lost with the approval before (FR-040) ----

test('the question remembers whether public projects lost a rule with the approval, as it was when that was sent', () => {
  const inForce = approved({ rule: waits.rule, appliesToPublicProject: true, publicApproval: PUBLIC_YES });
  assert.equal(askedAfter({ details: { inForce } }).session.modal?.takenAway, true);
  assert.equal(askedAfter({ details: { inForce: { ...inForce, publicApproval: null } } }).session.modal?.takenAway, false);
  const it = askedAfter({ details: { inForce } });
  it.supply({ projects: projects({ [DOCS_SITE.id]: false, [STARTER_KIT.id]: false }) });
  assert.equal(it.session.modal?.takenAway, true, 'a flag that changes later does not change it');
});

// ---- a reading that fails after an answer ----

test('details and preview, in each state and for each modal: a failure is a row with "Read it again", never one that waits for nothing', () => {
  const waiting = () => {
    const it = screen(view({ proposals: read([proposal(waits)]) }));
    it.open(waits);
    return it;
  };
  const of = (it, item, make, kind) => ({ it, item, make, kind });
  const P = () => of(waiting(), waits, detail, 'proposal');
  const R = () => {
    const it = screen(view({ rules: read([own]) }));
    it.tab('rules');
    it.open(own, 'rule');
    return of(it, own, ruleDetail, 'rule');
  };
  /** An answer came back under number 9, its modal closed, and the rule is opened again. */
  const again = (outcome, action) => () => {
    const isRule = action !== 'approve';
    const it = isRule ? openedRule() : waiting();
    if (!isRule) it.supply({ details: [detail(waits, 5)] });
    const presses = { stop: ['stop', 'confirm-stop'], 'give-to-public': ['ask-public', 'give-to-public'], approve: ['approve'] }[action];
    if (action === 'give-to-public') it.supply({ previews: [preview(own, 6)] });
    const item = isRule ? own : waits;
    for (const each of presses) it.press(each);
    it.supply({ results: [result(item, action, 9, outcome)] });
    if (it.offer() !== null) it.close();
    it.open(item, isRule ? 'rule' : 'proposal');
    return of(it, item, isRule ? ruleDetail : detail, isRule ? 'rule' : 'proposal');
  };
  const U = () => of(asked(), own, ruleDetail, 'rule');
  const UNREAD = ['read-again'];
  const ended = refused('rule-ended');
  const given = { is: 'stored', version: null };
  for (const [what, start, content, order, row, actions] of [
    ['P, nothing', P, null, 0, 9, []],
    ['P, being read', P, 'reading', 10, 9, []],
    ['P, unread', P, 'unread', 10, 10, UNREAD],
    ['P, gone', P, 'gone', 10, 8, []],
    ['R, nothing', R, null, 0, 9, []],
    ['R, being read', R, 'reading', 10, 9, []],
    ['R, unread', R, 'unread', 10, 10, UNREAD],
    ['R, gone', R, 'gone', 10, 8, []],
    ['U, being read', U, 'reading', 10, 9, []],
    ['U, unread', U, 'unread', 10, 10, UNREAD],
    ['P after "rule-ended", unread', again(ended, 'approve'), 'unread', 10, 10, UNREAD],
    ['P after "rule-ended", unread before it', again(ended, 'approve'), 'unread', 8, 9, []],
    ['R after "rule-ended", unread', again(ended, 'stop'), 'unread', 10, 10, UNREAD],
    ['R after "rule-ended", unread before it', again(ended, 'stop'), 'unread', 8, 9, []],
    ['R after a stop that was stored, unread', again(given, 'stop'), 'unread', 10, 8, []],
    ['P after an approval that was stored, unread', again(given, 'approve'), 'unread', 10, 8, []],
    ['R after the yes for public projects, nothing new', again(given, 'give-to-public'), null, 0, 9, []],
    ['R after the yes for public projects, being read', again(given, 'give-to-public'), 'reading', 10, 9, []],
    ['R after the yes for public projects, unread', again(given, 'give-to-public'), 'unread', 10, 10, UNREAD],
    ['R after the yes for public projects, unread before it', again(given, 'give-to-public'), 'unread', 8, 9, []],
    ['R after the yes for public projects, content from before it', again(given, 'give-to-public'), {}, 8, 9, []],
    ['R after the yes for public projects, gone', again(given, 'give-to-public'), 'gone', 10, 8, []],
  ]) {
    const { it, item, make } = start();
    it.taken();
    if (content !== null) it.supply({ details: [make(item, order, content)] });
    assertOffer(it, row, actions, what);
  }
});

test('after the yes for public projects reading the rule fails: "Read it again" asks for it, as often as it fails, and the change comes first', () => {
  const it = asked();
  it.press('give-to-public');
  it.supply({ results: [result(own, 'give-to-public', 11, { is: 'stored', version: given })] });
  it.open(own, 'rule');
  it.taken();
  for (const order of [20, 30]) {
    it.supply({ details: [ruleDetail(own, order, 'reading')] });
    assertOffer(it, 9, []);
    it.supply({ details: [ruleDetail(own, order, 'unread')] });
    assertOffer(it, 10, ['read-again']);
    it.press('read-again');
    assert.deepEqual(it.taken(), [OPEN(own)]);
    assertOffer(it, 9, []);
  }
  it.supply({ details: [ruleDetail(given, 40)] });
  assertOffer(it, 11, ['go-on']);
  it.press('go-on');
  assertOffer(it, 15, ['stop']);
});

// ---- who does not get it yet ----

for (const [what, of] of [['for one project', own], ['for all projects', forDocs({ project: null })]]) {
  const yes = { ...of, publicApproval: PUBLIC_YES };
  const base = () => {
    const it = screen(view({ rules: read([of]), details: [ruleDetail(of, 5)], previews: [preview(of, 6)] }));
    it.tab('rules');
    return it;
  };
  const PRESSES = { stop: ['stop', 'confirm-stop'], 'give-to-public': ['ask-public', 'give-to-public'] };
  /** What the tile says, with the version of the list, and what the modal says when it is opened. */
  const says = (it) => [saysYet(it.view.rules.items[0], it.session, it.view), saysYet(it.view.details.find(({ content }) => content.version)?.content.version ?? of, it.session, it.view)];

  test(`an approved rule ${what}: from an answer until its result decides no longer, nothing says who does not get it yet`, () => {
    assert.deepEqual(says(base()), [true, true], 'before any answer');
    for (const action of ['stop', 'give-to-public']) {
      for (const [name, outcome, isBackAfterClosing] of [
        ['on its way', null, false],
        ['sent', { is: 'sent' }, false],
        ['proof', { is: 'proof' }, false],
        ['lost', { is: 'lost' }, false],
        ['signed-out', { is: 'signed-out' }, false],
        ['stored', { is: 'stored', version: null }, false],
        ['rule-ended', refused('rule-ended'), false],
        ['answered', refused('answered', { answer: own.answer }), false],
        ['newer-version', NEWER, false],
        ['record-changed', refused('record-changed'), false],
        ['no-proof', { is: 'no-proof' }, true],
        ['wait', refused('wait', { seconds: 9 }), true],
        ['something-else', refused('something-else'), true],
      ]) {
        for (const isClosed of [false, true]) {
          const it = base();
          it.open(of, 'rule');
          for (const each of PRESSES[action]) it.press(each);
          if (isClosed) it.close();
          const where = `${action}, ${name}, ${isClosed ? 'closed before it' : 'open'}`;
          assert.deepEqual(says(it), [false, false], `${where}: on its way`);
          if (outcome !== null) it.supply({ results: [result(of, action, 9, outcome)] });
          assert.deepEqual(says(it), [false, false], where);
          if (it.offer() !== null) it.close();
          assert.equal(says(it)[0], isBackAfterClosing && !isClosed, `${where}, then closed`);
          for (const content of ['reading', 'unread']) {
            it.supply({ details: [ruleDetail(of, content === 'reading' ? 20 : 21, content)] });
            assert.equal(says(it)[0], isBackAfterClosing && !isClosed, `${where}, then ${content}`);
          }
        }
      }
    }
  });

  test(`an approved rule ${what}, and a refusal names a newer version: while it decides, neither of the two says who does not get it yet`, () => {
    const newer = { ...of, id: next.id, number: 3, text: next.text };
    for (const isClosed of [false, true]) {
      const it = base();
      it.supply({ rules: read([of, newer]), details: [ruleDetail(of, 5), ruleDetail(newer, 6)] });
      const both = () => [of, newer].map((each) => saysYet(each, it.session, it.view));
      it.open(of, 'rule');
      for (const each of PRESSES.stop) it.press(each);
      if (isClosed) it.close();
      assert.deepEqual(both(), [false, true], 'nothing was said of the newer one yet');
      it.supply({ results: [result(of, 'stop', 9, NEWER)] });
      assert.deepEqual(both(), [false, false], `${isClosed ? 'closed' : 'open'}: the refusal decides`);
      if (isClosed) it.open(of, 'rule');
      it.taken();
      assertOffer(it, 11, ['go-on']);
      it.press('go-on');
      assert.deepEqual(both(), [false, true], 'the person went on, and the newer one counts');
    }
  });

  test(`an approved rule ${what}, and the newer version that a refusal named: the old one is over only when the newer one is known to count`, () => {
    const newer = { ...of, id: next.id, number: 3, text: next.text };
    const waits = { ...newer, state: 'waiting', answer: null };
    for (const [name, more, isYet] of [
      ['it waits', { details: [ruleDetail(of, 5), detail(waits, 12)] }, true],
      ['it is gone', { details: [ruleDetail(of, 5), ruleDetail(newer, 12, 'gone')] }, true],
      ['it is not in force', { details: [ruleDetail(of, 5), ruleDetail({ ...newer, state: 'ended' }, 12)] }, true],
      ['it counts, and that was read after the refusal', { details: [ruleDetail(of, 5), ruleDetail(newer, 12)] }, false],
      ['it counts, and that was read before the refusal', { details: [ruleDetail(of, 5), ruleDetail(newer, 7)] }, false],
      ['it counts, in the details of another rule', { details: [ruleDetail(of, 5), detail(publicVersion({ id: 'v-waits', number: 4 }), 12, { inForce: newer })] }, false],
      ['it counts, in the list', { rules: read([of, newer]) }, false],
    ]) {
      const it = base();
      it.open(of, 'rule');
      for (const each of PRESSES.stop) it.press(each);
      it.supply({ results: [result(of, 'stop', 9, NEWER)] });
      it.supply(more);
      it.supply({ results: [] });
      // Nothing decides any more: only what was read of the two counts.
      const { standing } = it.session;
      const old = (session) => saysYet(of, { ...session, standing: {} }, it.view);
      assert.ok(Object.keys(standing).length > 0 || it.offer() !== null, name);
      assert.equal(old(it.session), isYet, name);
      it.supply({ details: [ruleDetail(newer, 13, 'unread'), ruleDetail(of, 14, 'reading')] });
      assert.equal(old(it.session), isYet, `${name}, then nothing`);
      it.supply({ details: [ruleDetail(of, 20)] });
      assert.equal(old(it.session), true, `${name}, then newer details of the old one`);
    }
  });

  test(`an approved rule ${what}: a list that shows only its yes says nothing of whether it counts, so details from before that list still end it`, () => {
    const it = base();
    it.supply({ rules: read([yes]), details: [ruleDetail(of, 30, 'reading')] });
    assert.equal(isStillOpen(it.session, 'rule', of.id), true, 'the list');
    it.supply({ details: [ruleDetail({ ...yes, state: 'ended' }, 30)] });
    assert.equal(isStillOpen(it.session, 'rule', of.id), false, 'the reading that was under way');
  });

  test(`an approved rule ${what}, after a stored yes for public projects: the list first and the details first; an older one of the two brings nothing back`, () => {
    const answered = () => {
      const it = base();
      it.open(of, 'rule');
      for (const each of PRESSES['give-to-public']) it.press(each);
      it.supply({ results: [result(of, 'give-to-public', 9, { is: 'stored', version: yes })] });
      return it;
    };
    const wrong = [];
    for (const [order, ...steps] of [
      ['the list first', { rules: read([yes]) }, { details: [ruleDetail(of, 20, 'reading')] }, { details: [ruleDetail(yes, 20)] }],
      ['the details first', { details: [ruleDetail(yes, 20)] }, { rules: { ...read([of]), state: 'out-of-date' } }, { details: [ruleDetail(of, 8)] }, { details: [ruleDetail(of, 30, 'reading')] }, { details: [ruleDetail(of, 30, 'unread')] }, { details: [] }, { rules: read([yes]) }],
    ]) {
      const it = answered();
      steps.forEach((step, index) => {
        it.supply(step);
        if (says(it).includes(true)) wrong.push(`${order}, step ${index + 1}: ${says(it)}`);
      });
    }
    assert.deepEqual(wrong, []);
    // Somebody else gave it, and only one of the two shows that.
    for (const more of [{ rules: read([yes]) }, { details: [ruleDetail(yes, 20)] }]) {
      const other = base();
      other.supply(more);
      assert.deepEqual(says(other), [false, false], `without an answer of this screen: ${Object.keys(more)}`);
    }
    // Newer details with content count, also those of the same version as a waiting rule.
    const as = answered();
    as.supply({ details: [ruleDetail(yes, 12), detail(yes, 20)] });
    assert.deepEqual(says(as), [false, false]);
    const it = answered();
    it.supply({ details: [ruleDetail(of, 20)] });
    assert.deepEqual(says(it), [true, true], 'newer details say that public projects do not have it');
  });

  test(`an approved rule ${what}: once it is known that no yes for public projects can come, no later reading without content and no list brings "yet" back; newer details do`, () => {
    const eve = { ...of, publicApproval: { ...PUBLIC_YES, by: 'Eve' } };
    const ended = { ...of, state: 'ended' };
    const answers = (action, outcome) => (it, isClosed) => {
      if (it.offer() === null) it.open(of, 'rule');
      for (const each of PRESSES[action]) it.press(each);
      if (isClosed) it.close();
      it.supply({ results: [result(of, action, 9, outcome)] });
    };
    const reads = (version, content) => (it) => it.supply({ details: [ruleDetail(version, 20, content)] });
    const lists = (version) => (it) => it.supply({ rules: read([version]) });
    const WAYS = {
      'a stored yes': [answers('give-to-public', { is: 'stored', version: yes })],
      'a stored yes, then details with it': [answers('give-to-public', { is: 'stored', version: yes }), reads(yes)],
      'a stored yes, then a word about a stop that did not count': [
        answers('give-to-public', { is: 'stored', version: yes }),
        (it) => it.supply({ results: [result(of, 'stop', 10, { is: 'no-proof' })] }),
        (it) => it.open(of, 'rule'),
        (it) => it.close(),
      ],
      'a yes that was lost, and details with it': [answers('give-to-public', { is: 'lost' }), reads(yes)],
      '"answered", then details with a yes': [answers('give-to-public', refused('answered', { answer: { yes: true, by: 'Eve', at: PUBLIC_YES.at } })), reads(eve)],
      'details with the yes of Eve': [reads(eve)],
      'the same details as a waiting rule': [(it) => it.supply({ details: [detail(eve, 20)] })],
      'details that are not in force': [reads(ended)],
      'details that are gone': [reads(of, 'gone')],
      'a list with the yes of Eve': [lists(eve)],
      'a list in which it is not in force': [lists(ended)],
      'a stop that was lost, and details that are not in force': [answers('stop', { is: 'lost' }), reads(ended)],
      'a stop that was lost, and details that are gone': [answers('stop', { is: 'lost' }), reads(of, 'gone')],
      'a stored stop, and details with another state': [answers('stop', { is: 'stored', version: null }), reads(ended)],
      '"rule-ended", and details that are gone': [answers('stop', refused('rule-ended')), reads(of, 'gone')],
    };
    const LATER = [
      ['reading', { details: [ruleDetail(of, 40, 'reading')] }],
      ['unread', { details: [ruleDetail(of, 40, 'unread')] }],
      ['no details', { details: [] }],
      ['older details', { details: [ruleDetail(of, 4)] }],
      ['an old list', { rules: { ...read([of]), state: 'out-of-date' } }],
      ['a list that is unread', { rules: { state: 'unread' } }],
      ['a new list like the old one', { rules: read([of]) }],
    ];
    const wrong = new Set();
    for (const [way, steps] of Object.entries(WAYS)) {
      for (const how of ['open', 'closed', 'never opened']) {
        // Each later reading by itself, and all of them one after the other.
        for (const later of [...LATER.map((each) => [each]), LATER]) {
          const it = base();
          if (how === 'open') it.open(of, 'rule');
          for (const each of steps) each(it, how !== 'open');
          const both = () => [saysYet(of, it.session, it.view), it.session.modal === null && saysYet(it.view.rules.items?.[0] ?? of, it.session, it.view)];
          for (const [name, data] of [['at once', {}], ...later]) {
            it.supply(data);
            if (both().includes(true)) wrong.add(`${way}, ${how}, ${name}`);
          }
          if (it.offer() !== null) it.close();
          if (both().includes(true)) wrong.add(`${way}, ${how}, closed again`);
          it.supply({ rules: read([of]) });
          // A result that came after closing decides until its modal has shown it.
          it.open(of, 'rule');
          it.close();
          it.supply({ details: [ruleDetail(of, 50)] });
          assert.equal(saysYet(of, it.session, it.view), true, `${way}, ${how}: newer details show that it still needs the yes`);
          // The list that is there is not read again by that.
          it.supply({});
          assert.equal(saysYet(of, it.session, it.view), true, `${way}, ${how}: it stays so`);
        }
      }
    }
    assert.deepEqual([...wrong], []);
  });

  test(`an approved rule ${what}, in the details of another rule that a yes would touch: what they show of it is known too`, () => {
    const waits = publicVersion({ id: 'v-waits', number: 3, text: 'The next one.' });
    const other = approved({ id: 'v-other', rule: 'r-other', text: 'Another rule.' });
    for (const [where, inside] of [
      ['the version in force', (each) => ({ inForce: each })],
      ['a rule that ends', (each) => ({ inForce: other, ends: [{ id: each.id, version: each, waiting: null }] })],
      ['a rule that it goes against', (each) => ({ clashes: [{ other: each }] })],
      ['a rule of which it replaces a part', (each) => ({ partly: [{ part: 'a part', other: each }] })],
    ]) {
      for (const [name, over] of [['with the yes', { publicApproval: PUBLIC_YES }], ['not in force', { state: 'ended' }]]) {
        const it = base();
        it.supply({ details: [ruleDetail(of, 5), detail(waits, 20, inside({ ...of, ...over }))] });
        assert.equal(saysYet(of, it.session, it.view), false, `${where}, ${name}`);
        it.supply({ details: [ruleDetail(of, 21, 'unread'), detail(waits, 22, 'reading')] });
        assert.equal(saysYet(of, it.session, it.view), false, `${where}, ${name}, then nothing`);
        it.supply({ details: [detail(waits, 23, inside(of))] });
        assert.equal(saysYet(of, it.session, it.view), true, `${where}, ${name}, then without it`);
      }
    }
  });

  test(`an approved rule ${what}: a list that shows the yes counts from the moment it came, and details that are read after that count more`, () => {
    const it = base();
    it.supply({ rules: read([yes]) });
    it.supply({ details: [ruleDetail(of, 20)] });
    assert.equal(saysYet(of, it.session, it.view), true, 'details that were read after the list');
    it.supply({ rules: read([yes]) });
    assert.equal(saysYet(of, it.session, it.view), false, 'a new list with it');
    it.supply({ rules: read([yes]), details: [ruleDetail(of, 30)] });
    assert.equal(saysYet(of, it.session, it.view), false, 'both in one update');
    it.supply({ details: [ruleDetail(of, 29)] });
    assert.equal(saysYet(of, it.session, it.view), false, 'details with a lower number than what was known then');
  });

  test(`an approved rule ${what}: what was read of it as a waiting rule, before its approval, says nothing about public projects`, () => {
    const waits = { ...of, state: 'waiting', answer: null };
    const it = screen(view({ proposals: read([proposal(waits)]), details: [detail(waits, 5)] }));
    it.supply({ proposals: read([]), rules: read([of]) });
    assert.equal(saysYet(of, it.session, it.view), true, 'in the list');
    it.supply({ details: [detail(waits, 12, 'gone')] });
    assert.equal(saysYet(of, it.session, it.view), true, 'it does not wait any more');
  });
}

// ---- a project becomes public, or private ----

for (const [what, isOne] of [['for one project', true], ['for all projects', false]]) {
  const needs = isOne ? own : forDocs({ project: null });
  const none = { ...needs, appliesToPublicProject: false, project: isOne ? { ...DOCS_SITE, public: false } : null };
  /** The projects, and what the host reads while no public project is there for the rule, or one is. */
  const flags = (isPublic) => ({ projects: projects({ [DOCS_SITE.id]: isPublic, [STARTER_KIT.id]: isOne }) });
  const asRead = (isPublic) => (isPublic ? needs : none);
  const list = (isPublic) => ({ rules: read([asRead(isPublic)]) });
  const details = (isPublic, order, content) => ({ details: [ruleDetail(asRead(isPublic), order, content)] });
  const start = (isPublic, order = null) => {
    const it = screen(view({ ...flags(isPublic), ...list(isPublic), ...(order === null ? {} : details(isPublic, order)) }));
    it.tab('rules');
    return it;
  };
  const tile = (it) => saysYet(it.view.rules.items[0], it.session, it.view);
  /** What R says: by its details, and before any were read by the list. */
  const modal = (it) => saysYet(it.view.details.find(({ content }) => content.version)?.content.version ?? it.view.rules.items[0], it.session, it.view);

  test(`an approved rule ${what}: its project becomes public, and with the new list the tile says who does not get it yet, whatever the details of before said`, () => {
    const NEWS = { ...flags(true), ...list(true) };
    const wrong = [];
    for (const [name, order, steps, isInModal] of [
      ['never opened', null, [NEWS], true],
      ['never opened, the projects first', null, [flags(true), list(true)], true],
      ['never opened, the list first', null, [list(true), flags(true)], true],
      ['read before, and read again', 5, [{ ...NEWS, ...details(true, 20) }], true],
      ['read before, being read', 5, [NEWS, details(true, 20, 'reading')]],
      ['read before, and the new read fails', 5, [NEWS, details(true, 20, 'unread')]],
      ['read before, and the details are taken away', 5, [{ ...NEWS, details: [] }]],
      ['the old list as a new object while the details are being read', 5, [{ ...details(false, 20, 'reading'), ...list(false) }, { ...NEWS, ...details(true, 20) }], true],
      ['the same, never opened', null, [{ ...details(false, 20, 'reading'), ...list(false) }, { ...NEWS, ...details(true, 20) }], true],
      ['the new list first, then the details of before', null, [NEWS, details(false, 20)]],
      ['the details of before first, then the new list', null, [flags(true), details(false, 20), list(true)]],
      ['the details of before, of the same version as a waiting rule', null, [NEWS, { details: [detail(none, 20)] }]],
      ['the details of before, in those of another rule', null, [NEWS, { details: [detail(publicVersion({ id: 'v-later', number: 9 }), 20, { inForce: none })] }]],
      ['public, private and public again', null, [NEWS, { ...flags(false), ...list(false) }, details(false, 20), NEWS]],
    ]) {
      const it = start(false, order);
      assert.deepEqual([tile(it), modal(it)], [false, false], `${name}: before`);
      for (const each of steps) it.supply(each);
      it.open(needs, 'rule');
      it.close();
      if (!tile(it)) wrong.push(`${name}, the tile`);
      if (isInModal && !modal(it)) wrong.push(`${name}, the modal`);
      it.supply({ rules: { state: 'unread' } });
      it.supply(list(true));
      if (!tile(it)) wrong.push(`${name}, the list once more`);
    }
    assert.deepEqual(wrong, []);
  });

  test(`an approved rule ${what}: its project becomes private, and from then on nothing says who does not get it yet, also not by a list or details of before`, () => {
    const wrong = [];
    for (const [name, order, steps] of [
      ['the projects alone', 5, [flags(false)]],
      ['the list is new', 5, [{ ...flags(false), ...list(false) }]],
      ['the details are new', 5, [{ ...flags(false), ...details(false, 20) }]],
      ['the details of before come after the list', null, [{ ...flags(false), ...list(false) }, details(true, 20)]],
      ['the list of before comes after the details', null, [{ ...flags(false), ...details(false, 20) }, list(true)]],
    ]) {
      const it = start(true, order);
      assert.deepEqual([tile(it), modal(it)], [true, true], `${name}: before`);
      for (const each of steps) it.supply(each);
      if (tile(it) || modal(it)) wrong.push(`${name}: ${tile(it)}, ${modal(it)}`);
      it.supply({ ...flags(true), ...list(true), ...details(true, 30) });
      if (!tile(it) || !modal(it)) wrong.push(`${name}, and public again: ${tile(it)}, ${modal(it)}`);
    }
    assert.deepEqual(wrong, []);
  });

  test(`an approved rule ${what}: that it needs no yes for public projects does not take back a yes that is known`, () => {
    const it = start(true, 5);
    it.supply({ rules: read([{ ...needs, publicApproval: PUBLIC_YES }]) });
    it.supply({ ...flags(false), ...list(false), ...details(false, 20) });
    it.supply({ ...flags(true), ...list(true), ...details(true, 20, 'unread') });
    assert.equal(tile(it), false, 'content without that yes does not show that it is still needed');
    it.supply(details(true, 21));
    assert.equal(tile(it), true, 'this does');
  });
}

test('an approved rule for one project that is not in the list of projects: that hides nothing', () => {
  const it = screen(view({ projects: projects({ [DOCS_SITE.id]: null }), rules: read([own]), details: [ruleDetail(own, 5)] }));
  assert.equal(saysYet(own, it.session, it.view), true);
});

// ---- what was read of a version stays known ----

for (const [what, project] of [['for one project', DOCS_SITE], ['for all projects', null]]) {
  const waits = publicVersion({ project });
  const now = forDocs({ project });
  const later = forDocs({ id: 'v-dates-3', number: 3, text: 'The next one.', project });
  const answers = (action, outcome) => (it) => {
    it.open(now, 'rule');
    for (const each of { stop: ['stop', 'confirm-stop'], 'give-to-public': ['ask-public', 'give-to-public'] }[action]) it.press(each);
    it.close();
    it.supply({ results: [result(now, action, 9, outcome)] });
  };
  const rejects = (outcome) => (it) => {
    it.open(waits);
    for (const each of ['reject', 'confirm-reject']) it.press(each);
    it.close();
    it.supply({ results: [result(waits, 'reject', 9, outcome)] });
  };
  const supplies = (over) => (it) => it.supply(over);
  const KINDS = {
    proposal: {
      of: waits,
      read_: detail,
      list: { proposals: read([proposal(waits)]) },
      ways: {
        'gone': supplies({ details: [detail(waits, 20, 'gone')] }),
        'it left its list': supplies({ proposals: read([]) }),
        'it left its list, after it was read in the details of another rule': (it) => {
          it.supply({ details: [ruleDetail(now, 20, { waiting: { id: waits.id, version: waits } })] });
          it.supply({ proposals: read([]) });
        },
        'a stored answer': rejects({ is: 'stored', version: null }),
        '"answered"': rejects(refused('answered', { answer: now.answer })),
        'a no in its details': supplies({ details: [detail({ ...waits, state: 'rejected', answer: { ...now.answer, yes: false } }, 20)] }),
        'an answer in its details, and the old state': supplies({ details: [detail({ ...waits, answer: now.answer }, 20)] }),
        'another state in its details': supplies({ details: [detail({ ...waits, state: 'ended' }, 20)] }),
        'the list of approved rules': supplies({ rules: read([now]) }),
        'approved, in the details of another rule': supplies({ details: [detail(publicVersion({ id: 'v-other', number: 9 }), 20, { inForce: now })] }),
      },
      no: {
        'a newer one waits': supplies({ proposals: read([proposal(waits), proposal({ ...waits, id: later.id, number: 3 })]) }),
        'an answer that did not count': rejects({ is: 'no-proof' }),
      },
    },
    rule: {
      of: now,
      read_: ruleDetail,
      list: { rules: read([now]) },
      ways: {
        'gone': supplies({ details: [ruleDetail(now, 20, 'gone')] }),
        'it left its list': supplies({ rules: read([]) }),
        'a stored stop': answers('stop', { is: 'stored', version: null }),
        '"rule-ended"': answers('stop', refused('rule-ended')),
        'another state in its details': supplies({ details: [ruleDetail({ ...now, state: 'ended' }, 20)] }),
        'another state in the list': supplies({ rules: read([{ ...now, state: 'ended' }]) }),
        'a newer one beside it in the list': supplies({ rules: read([now, later]) }),
        'a newer one in its place in the list': supplies({ rules: read([later]) }),
      },
      no: {
        'a stored yes for public projects': answers('give-to-public', { is: 'stored', version: { ...now, publicApproval: PUBLIC_YES } }),
        'the list with that yes': supplies({ rules: read([{ ...now, publicApproval: PUBLIC_YES }]) }),
        'it does not wait any more': supplies({ details: [detail(waits, 20, 'gone')] }),
        'an older one in the list': supplies({ rules: read([now, { ...later, number: 1 }]) }),
        'a newer one of another rule in the list': supplies({ rules: read([now, { ...later, rule: 'r-other' }]) }),
        'a newer one that waits': supplies({ proposals: read([proposal({ ...waits, id: later.id, number: 3 })]) }),
        'an answer that did not count': answers('stop', { is: 'no-proof' }),
      },
    },
  };
  for (const [kind, { of, read_, list, ways, no }] of Object.entries(KINDS)) {
    test(`what was read of ${kind === 'rule' ? 'an approved' : 'a waiting'} version stays known, ${what}: each way in which it is over, until newer details with content take it back`, () => {
      const start = () => {
        const it = screen(view({ ...list, details: [read_(of, 5)], previews: [preview(of, 6)] }));
        it.tab(kind === 'rule' ? 'rules' : 'proposals');
        return it;
      };
      const wrong = [];
      for (const [way, happens] of Object.entries(ways)) {
        const it = start();
        const isOpen = () => isStillOpen(it.session, kind, of.id);
        assert.equal(isOpen(), true, `${way}: before`);
        happens(it);
        if (isOpen()) wrong.push(way);
        for (const [name, data] of [
          ['reading', { details: [read_(of, 40, 'reading')] }],
          ['unread', { details: [read_(of, 40, 'unread')] }],
          ['no details', { details: [] }],
          ['older details', { details: [read_(of, 4)] }],
          ['lists that are unread', { rules: { state: 'unread' }, proposals: { state: 'unread' } }],
          ['a new list like the old one', { rules: read([]), proposals: read([]), ...list }],
        ]) {
          it.supply(data);
          if (isOpen()) wrong.push(`${way}, then ${name}`);
        }
        it.supply({ details: [read_(of, 50)] });
        assert.equal(isOpen(), true, `${way}: newer details`);
        it.supply({});
        assert.equal(isOpen(), true, `${way}: it stays so`);
      }
      for (const [way, happens] of Object.entries(no)) {
        const it = start();
        happens(it);
        if (!isStillOpen(it.session, kind, of.id)) wrong.push(`${way} ends nothing`);
      }
      assert.deepEqual(wrong, []);
    });
  }
}

// ---- random sequences beside the model ----

test('in random sequences the screen offers and sends exactly what data-model.md says, for approved rules and the question', () => {
  const counts = {};
  for (let seed = 1; seed <= 1000; seed += 1) runAnswers(seed, ['rule'], 40, counts, { saysNotStored: true });
  for (let seed = 1; seed <= 400; seed += 1) runAnswers(seed, ['proposal', 'rule'], 60, counts, { saysNotStored: true });
  // Approvals whose modal is closed, and then news about the rule: the messages stay for longer.
  for (let seed = 1; seed <= 800; seed += 1) runAnswers(seed, ['proposal', 'rule'], 60, counts, { isClosing: true, saysNotStored: true });
  for (const row of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15]) assert.ok(counts[`R${row}`] > 50, `row ${row} of an approved rule came up: ${JSON.stringify(counts)}`);
  for (const row of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, '10a', 11, '11a', 12, 14, 15]) assert.ok(counts[`U${row}`] > 50, `row ${row} of the question came up: ${JSON.stringify(counts)}`);
  assert.ok(counts.stop > 300 && counts['give-to-public'] > 500, JSON.stringify(counts));
  for (const each of ['a message, short', 'a message, with more', 'a message, cut', 'yet true', 'yet false']) assert.ok(counts[each] > 50, `"${each}" came up: ${JSON.stringify(counts)}`);
  for (const each of ['became public', 'became private', 'a message without a public project, true', 'a message without a public project, false']) assert.ok(counts[each] > 50, `"${each}" came up: ${JSON.stringify(counts)}`);
  for (const each of ['another message, short', 'another message, with more', 'rule open true', 'rule open false', 'proposal open true', 'proposal open false']) assert.ok(counts[each] > 50, `"${each}" came up: ${JSON.stringify(counts)}`);
  assert.ok(counts['joined, then ended'] > 20, `a read that was under way at the press ended: ${JSON.stringify(counts)}`);
});
