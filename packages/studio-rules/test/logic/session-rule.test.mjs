// The step function for approved rules and for the question about public projects (US4; data-model.md, the columns R and
// U): stopping, giving a rule to public projects, the rows, changes and public flags. At the end the screen runs beside a
// model that is made from the text of data-model.md.
import assert from 'node:assert/strict';
import test from 'node:test';
import { runAnswers } from '../support/answers-run.mjs';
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
    if (start === asked) it.press('ask-public');
    it.taken();
    assertOffer(it, 14, ['read-again'], 'missing');
    it.supply({ previews: [preview(of, 8, 'reading')] });
    assertOffer(it, 14, [], 'being read');
    it.supply({ previews: [preview(of, 8, 'unread')] });
    assertOffer(it, 14, ['read-again'], 'unread');
    it.press('read-again');
    it.press('read-again');
    assert.deepEqual(it.taken(), [READ(of)], 'one intent for the preview, not for the item');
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
    test(`the preview ${what}, and the project of the rule is ${value === null ? 'not in the list any more' : 'private now'}: a change`, () => {
      for (const it of [asked(content), askedForOne(content)]) {
        assertOffer(it, 15, ['give-to-public']);
        it.supply(flag(DOCS_SITE, value));
        assertOffer(it, 11, ['go-on']);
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

// ---- random sequences beside the model ----

test('in random sequences the screen offers and sends exactly what data-model.md says, for approved rules and the question', () => {
  const counts = {};
  for (let seed = 1; seed <= 600; seed += 1) runAnswers(seed, ['rule'], 40, counts);
  for (let seed = 1; seed <= 400; seed += 1) runAnswers(seed, ['proposal', 'rule'], 60, counts);
  for (const row of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15]) assert.ok(counts[`R${row}`] > 50, `row ${row} of an approved rule came up: ${JSON.stringify(counts)}`);
  for (const row of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 15]) assert.ok(counts[`U${row}`] > 50, `row ${row} of the question came up: ${JSON.stringify(counts)}`);
  assert.ok(counts.stop > 300 && counts['give-to-public'] > 500, JSON.stringify(counts));
});
