// Results that arrive after closing (US3-7 to US3-10; data-model.md "Messages"): which message is there and for how long,
// opening an item from its message, another open modal, no tabs, and the focus.
import assert from 'node:assert/strict';
import test from 'node:test';
import { dice, screen } from '../support/session.mjs';
import { DOCS_SITE, PUBLIC_YES, STARTER_KIT, approved, detail, five, forDocs, preview, projects, proposal, publicVersion, read, refused, result, ruleDetail, variant, version, view } from '../support/data.mjs';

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

test('a loss: with details that were read after it, and still wait, the message says that nothing was stored; not with older ones or with "reading"', () => {
  const it = closed(first);
  it.supply({ results: [heard(first, 9, LOST)] });
  for (const [order, content] of [[8, {}], [10, 'reading'], [11, 'unread']]) {
    it.supply({ details: [detail(first, order, content)] });
    assert.deepEqual([it.messages(), it.session.messages[0].result.outcome.is], [[`9: ${first.text}`], 'lost'], `${order}`);
  }
  it.supply({ details: [detail(first, 12)] });
  assert.deepEqual([it.messages(), it.session.messages[0]?.result.outcome.is], [[`9: ${first.text}`], 'not-stored']);
});

test('a loss: the message goes with details that were read after it and show that the rule does not wait any more', () => {
  const it = closed(first);
  it.supply({ results: [heard(first, 9, LOST)] });
  it.supply({ details: [detail(first, 12, 'gone')] });
  assert.deepEqual(it.messages(), []);
});

test('a loss that ends without an answer while another modal is open, or in the same update: one message, that nothing was stored', () => {
  const it = closed(first);
  it.open(second);
  it.supply({ results: [heard(first, 9, LOST)] });
  it.supply({ details: [detail(first, 12)] });
  it.close();
  const once = closed(first);
  once.supply({ results: [heard(first, 9, LOST)], details: [detail(first, 12)] });
  for (const each of [it, once]) assert.deepEqual([each.messages(), each.session.messages[0]?.result.outcome.is], [[`9: ${first.text}`], 'not-stored']);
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

// ---- what a message says, and what cuts it for good ----

/** The two waiting rules that the tests below approve: for one public project, and for all projects. */
const FOR = { one: publicVersion(), all: publicVersion({ project: null }) };
/** The same version when it is approved. */
const nowOf = (of, over = {}) => ({ ...of, state: 'in-force', answer: { yes: true, by: 'Ada', at: '2026-12-30T09:50:00Z' }, ...over });
/** The message about this result: whether it says only what happened, and whether it was cut after it appeared. */
function messageAt(it, order, where) {
  const found = it.session.messages.filter(({ result: each }) => each.order === order);
  assert.equal(found.length, 1, `${where}: one message about the result ${order}; there are ${it.messages()}`);
  return { isCut: found[0].isCut === true, isOld: found[0].isOld === true };
}
const NEXT = forDocs({ id: 'v-dates-3', number: 3, text: 'Dates are written out.' });
const NEWER = (kind = 'rule') => refused('newer-version', { next: { kind, id: NEXT.id } });

/** By end of the question about public projects: the row that it ends in (null: it closes by itself), and how it comes to that. */
const GIVES = (outcome, more = () => ({})) => (it, of) => {
  it.press('give-to-public');
  if (outcome !== null) it.supply({ results: [result(of, 'give-to-public', 21, outcome)], ...more(of) });
};
const READS = (content, over = {}) => (it, of) => it.supply({ details: [ruleDetail(nowOf(of, over), 22, content)] });
const both = (...steps) => (it, of) => steps.forEach((each) => each(it, of));
const ENDS = [
  ['nothing is pressed', 15, () => {}],
  ['the yes is on its way', 1, GIVES(null)],
  ['the yes needs the password', 1, GIVES({ is: 'proof' })],
  ['the sign-in ended without an answer', 2, (it) => it.supply({ status: 'signed-out' })],
  ['the sign-in ended with the answer', 2, GIVES({ is: 'signed-out' })],
  ['Kiblet does not answer', 3, (it) => it.supply({ status: 'offline' })],
  ['lost', 4, GIVES({ is: 'lost' })],
  ['lost, and reading it again fails', 4, both(GIVES({ is: 'lost' }), (it) => it.press('read-again'), READS('unread'))],
  ['lost, then details without this yes', 15, both(GIVES({ is: 'lost' }), READS({}))],
  ['lost, then details with it', null, both(GIVES({ is: 'lost' }), READS({}, { publicApproval: PUBLIC_YES }))],
  ['lost, then gone', 8, both(GIVES({ is: 'lost' }), READS('gone'))],
  ['a newer version, which is there', 11, GIVES(NEWER(), () => ({ details: [ruleDetail(NEXT, 20)] }))],
  ['a newer version, which is not there', 5, GIVES(NEWER())],
  ['a newer version, which waits', 11, GIVES(NEWER('proposal'), () => ({ details: [detail({ ...NEXT, state: 'waiting', answer: null }, 20)] }))],
  ['stopped or replaced', 6, GIVES(refused('rule-ended'))],
  ['answered with a yes', 7, GIVES(refused('answered', { answer: EVE }))],
  ['answered with a no', 7, GIVES(refused('answered', { answer: { ...EVE, yes: false } }))],
  ['gone, and a newer one is in the list', 8, both((it) => it.supply({ rules: read([NEXT]) }), READS('gone'))],
  ['the details are being read', 9, READS('reading')],
  ['the details could not be read', 10, READS('unread')],
  ['given by Eve', '10a', READS({}, { publicApproval: { ...PUBLIC_YES, by: 'Eve' } })],
  ['for no public project', '10a', READS({}, { appliesToPublicProject: false })],
  ['its project is private', '10a', (it) => it.supply({ projects: projects({ [DOCS_SITE.id]: false }) }), 'one'],
  ['another reason', 11, both(READS({}), (it, of) => it.supply({ details: [ruleDetail(nowOf(of, { reason: 'Another one.' }), 23)] }))],
  ['not in force', 12, READS({}, { state: 'ended' })],
  ['its project is not in the list', 11, (it) => it.supply({ projects: projects({ [DOCS_SITE.id]: null }) }), 'one'],
  ['the same, and the person went on', '11a', both((it) => it.supply({ projects: projects({ [DOCS_SITE.id]: null }) }), (it) => it.press('go-on')), 'one'],
  ['the flag of another project changed', 11, (it) => it.supply({ projects: projects({ [STARTER_KIT.id]: false }) }), 'all'],
  ['the preview is being read', 14, (it, of) => it.supply({ previews: [preview(of, 23, 'reading')] })],
  ['the preview could not be read', 14, (it, of) => it.supply({ previews: [preview(of, 23, 'unread')] })],
  ['the preview is missing', 14, (it) => it.supply({ previews: [] })],
  ...['no-proof', 'not-stored'].map((is) => [is, 15, GIVES({ is })]),
  ...['something-else', 'something-new', 'wait', 'separate-yes', 'reach', 'replaced-not-in-force'].map((why) => [why, 15, GIVES(refused(why, { seconds: 9 }))]),
  ['stored', null, GIVES({ is: 'stored', version: null })],
];

/** The question about public projects after an approval that was stored, or after a loss that was; its preview is there. */
function askedAfter(which, isLost) {
  const of = FOR[which];
  const it = screen(view({ proposals: read([proposal(of)]), details: [detail(of, 5, { inForce: approved({ id: 'v-old', rule: of.rule }) })], previews: [preview(of, 6, [variant(of, { projects: [DOCS_SITE, STARTER_KIT] })])] }));
  it.open(of);
  it.press('approve');
  it.supply({ results: [result(of, 'approve', 9, isLost ? { is: 'lost' } : { is: 'stored', version: nowOf(of) })] });
  if (isLost) it.supply({ details: [detail(nowOf(of, { answer: EVE }), 10)] });
  it.supply({ proposals: read([]), previews: [preview(of, 11, [variant(of, { projects: [DOCS_SITE, STARTER_KIT] })])] });
  assert.deepEqual([it.session.modal?.is, it.row()], ['public', 15]);
  return { it, of };
}
/** Data that would allow every sentence. */
const ALLOWS = (of) => ({ status: 'ready', projects: projects(), rules: read([nowOf(of)]), details: [ruleDetail(nowOf(of), 90)] });

for (const which of ['one', 'all']) {
  for (const isLost of [false, true]) {
    const after = `${isLost ? 'a lost approval that was stored' : 'an approval'}, for ${which === 'one' ? 'one project' : 'all projects'}`;
    test(`after ${after}: however the question about public projects ends, the message is short, and stays so`, () => {
      const wrong = [];
      for (const [name, row, end, only = which] of ENDS) {
        if (only !== which) continue;
        const { it, of } = askedAfter(which, isLost);
        end(it, of);
        assert.equal(it.row() ?? null, row, `${name}: the row`);
        if (row !== null) it.close();
        it.supply({ status: 'ready' });
        for (const [when, data] of [['closed', {}], ['newer data', ALLOWS(of)]]) {
          it.supply(data);
          const { isCut, isOld } = messageAt(it, 9, name);
          if (!isCut || isOld) wrong.push(`${name}, ${when}: ${isCut ? 'it changed after it appeared' : 'it says more'}`);
        }
      }
      assert.deepEqual(wrong, []);
    });

    test(`after ${after}: the question is closed while its yes is on its way, and the message is short with each result that comes later`, () => {
      const wrong = [];
      for (const outcome of [null, { is: 'sent' }, { is: 'proof' }, { is: 'no-proof' }, { is: 'signed-out' }, { is: 'lost' }, { is: 'stored', version: null }, refused('rule-ended'), refused('answered', { answer: EVE }), NEWER(), NEWER('proposal'), refused('record-changed'), refused('something-else')]) {
        const { it, of } = askedAfter(which, isLost);
        it.press('give-to-public');
        it.close();
        const name = JSON.stringify(outcome);
        if (outcome !== null) it.supply({ results: [result(of, 'give-to-public', 21, outcome)] });
        if (!messageAt(it, 9, name).isCut) wrong.push(name);
        it.supply(ALLOWS(of));
        if (!messageAt(it, 9, name).isCut) wrong.push(`${name}, with newer data`);
      }
      assert.deepEqual(wrong, []);
    });
  }
}

/** What cuts the message of a modal that was closed. `yet`: only one that says that public projects do not get it yet. */
const about = (of, order, outcome, action = 'stop') => ({ results: [result(of, action, order, outcome)] });
const CUTS = [
  ['details: gone', (now) => ({ details: [ruleDetail(now, 30, 'gone')] })],
  ['details: not in force', (now) => ({ details: [ruleDetail({ ...now, state: 'ended' }, 30)] })],
  ['details: given to public projects', (now) => ({ details: [ruleDetail({ ...now, publicApproval: PUBLIC_YES }, 30)] }), 'yet'],
  ['details: for no public project', (now) => ({ details: [ruleDetail({ ...now, appliesToPublicProject: false }, 30)] }), 'yet'],
  ['details as a waiting rule: not in force', (now) => ({ details: [detail({ ...now, state: 'ended' }, 30)] })],
  ['details as a waiting rule: given to public projects', (now) => ({ details: [detail({ ...now, publicApproval: PUBLIC_YES }, 30)] }), 'yet'],
  ['details of another rule that it goes against: given to public projects', (now) => ({ details: [detail(second, 30, { clashes: [{ other: { ...now, publicApproval: PUBLIC_YES } }] })] }), 'yet'],
  ['list: not in force', (now) => ({ rules: read([{ ...now, state: 'ended' }]) })],
  ['list: given to public projects', (now) => ({ rules: read([{ ...now, publicApproval: PUBLIC_YES }]) }), 'yet'],
  ['list: for no public project', (now) => ({ rules: read([{ ...now, appliesToPublicProject: false }]) }), 'yet'],
  ['it left its list', () => ({ rules: read([]) })],
  ['its project is private', () => ({ projects: projects({ [DOCS_SITE.id]: false }) }), 'yet', 'one'],
  ['its project is not in the list', () => ({ projects: projects({ [DOCS_SITE.id]: null }) }), 'yet', 'one'],
  ['a stop on its way', (now) => about(now, 30, { is: 'sent' })],
  ['a stop that was stored', (now) => about(now, 30, { is: 'stored', version: null })],
  ['a stop that was lost', (now) => about(now, 30, { is: 'lost' })],
  ['a stop that did not count', (now) => about(now, 30, { is: 'no-proof' })],
  ['stopped or replaced', (now) => about(now, 30, refused('rule-ended'))],
  ['a newer version', (now) => about(now, 30, NEWER())],
  ['a yes for public projects', (now) => about(now, 30, { is: 'stored', version: null }, 'give-to-public')],
  ['a second word about the approval', (now) => about(now, 30, refused('answered', { answer: EVE }), 'approve')],
];
/** These say nothing against it. */
const LEAVES = [
  ['details that are being read', (now) => ({ details: [ruleDetail(now, 30, 'reading')] })],
  ['details that could not be read', (now) => ({ details: [ruleDetail(now, 30, 'unread')] })],
  ['the same in newer details', (now) => ({ details: [ruleDetail(now, 30)] })],
  ['older details: gone', (now) => ({ details: [ruleDetail(now, 8, 'gone')] })],
  ['older details: not in force', (now) => ({ details: [ruleDetail({ ...now, state: 'ended' }, 8)] })],
  ['it does not wait any more', (now) => ({ details: [detail(now, 30, 'gone')] })],
  ['the same in newer details as a waiting rule', (now) => ({ details: [detail(now, 30)] })],
  ['older details as a waiting rule: not in force', (now) => ({ details: [detail({ ...now, state: 'ended' }, 8)] })],
  ['older details of another rule: given to public projects', (now) => ({ details: [detail(second, 8, { clashes: [{ other: { ...now, publicApproval: PUBLIC_YES } }] })] })],
  ['no list and no details', () => ({ rules: { state: 'unread' }, details: [], previews: [] })],
  ['the flag of another project', () => ({ projects: projects({ [STARTER_KIT.id]: false }) })],
  ['another rule with the same text was stopped', (now) => about({ ...now, id: 'v-twin' }, 30, { is: 'stored', version: null })],
];
/** By form: whether public projects still need a yes for the version that was stored. */
const FORMS = [
  ['yet', {}],
  ['agents get it', { publicApproval: PUBLIC_YES }],
];
/** An approval is on its way, its modal is closed, and the version is in the list already. */
function approvedAfterClosing(which) {
  const of = FOR[which];
  const it = screen(view({ proposals: read([proposal(of), second]), details: [detail(of, 1, { inForce: approved({ id: 'v-old', rule: of.rule }) }), detail(second, 2)], previews: [preview(of, 3)] }));
  it.open(of);
  it.press('approve');
  it.close();
  return { it, of };
}
const storedNow = (of, now) => result(of, 'approve', 9, { is: 'stored', version: now });

for (const which of ['one', 'all']) {
  for (const [form, over] of FORMS) {
    test(`the message of a closed modal, "${form}", ${which}: each thing that says otherwise cuts it, alone, in the same update and behind another modal; nothing brings it back`, () => {
      const wrong = [];
      for (const [name, news, only, where = which] of CUTS) {
        if (where !== which) continue;
        const isCutting = only === undefined || form === only;
        for (const when of ['alone', 'in the same update', 'behind another modal']) {
          const { it, of } = approvedAfterClosing(which);
          const now = nowOf(of, over);
          it.supply({ rules: read([now]) });
          const more = news(now);
          const first_ = [storedNow(of, now)];
          if (when === 'behind another modal') it.open(second);
          if (when !== 'in the same update') it.supply({ results: first_ });
          if (when === 'alone') assert.deepEqual(messageAt(it, 9, name), { isCut: false, isOld: false }, `${name}: before`);
          it.supply({ ...more, results: [...first_, ...(more.results ?? [])] });
          const allows = { ...ALLOWS(of), ...(over.publicApproval ? { rules: read([now]), details: [ruleDetail(now, 90)] } : {}) };
          // It was cut before anybody saw it, and that stays so too.
          if (when === 'behind another modal') {
            it.supply(allows);
            it.close();
          }
          const expected = { isCut: isCutting, isOld: isCutting && when === 'alone' };
          for (const [what, data] of [['', {}], [', then data that would allow it', allows]]) {
            it.supply(data);
            const actual = messageAt(it, 9, name);
            if (JSON.stringify(actual) !== JSON.stringify(expected)) wrong.push(`${name}, ${when}${what}: ${JSON.stringify(actual)}`);
          }
        }
      }
      assert.deepEqual(wrong, []);
    });

    test(`the message of a closed modal, "${form}", ${which}: what does not speak of this version, or says nothing, leaves it as it is`, () => {
      for (const [name, news] of LEAVES) {
        const { it, of } = approvedAfterClosing(which);
        const now = nowOf(of, over);
        it.supply({ rules: read([now]) });
        const more = news(now);
        it.supply({ ...more, results: [storedNow(of, now), ...(more.results ?? [])] });
        assert.deepEqual(messageAt(it, 9, name), { isCut: false, isOld: false }, `${name}, in the same update`);
        it.supply({ projects: projects() });
        it.supply(more);
        assert.deepEqual(messageAt(it, 9, name), { isCut: false, isOld: false }, name);
      }
    });
  }

  test(`an answer that was sent after the approval cuts its message, ${which}: while it is on its way, and with both results in one update`, () => {
    for (const [action, ...presses] of [['stop', 'stop', 'confirm-stop'], ['give-to-public', 'ask-public', 'give-to-public']]) {
      for (const isTogether of [false, true]) {
        const { it, of } = approvedAfterClosing(which);
        const now = nowOf(of);
        const first_ = storedNow(of, now);
        it.supply({ rules: read([now]), details: [ruleDetail(now, 7)], previews: [preview(of, 8)], ...(isTogether ? {} : { results: [first_] }) });
        it.tab('rules');
        it.open(now, 'rule');
        for (const each of presses) it.press(each);
        it.close();
        const where = `${action}, ${isTogether ? 'together' : 'one after the other'}`;
        if (isTogether) it.supply({ results: [first_, result(of, action, 31, refused('rule-ended'))] });
        // The next message takes the place of one that was there before the person did something.
        assert.deepEqual(messageAt(it, 9, where), { isCut: true, isOld: !isTogether }, where);
      }
    }
  });
}

for (const which of ['one', 'all']) {
  test(`the message "agents get it" about a rule without a public project, ${which}: a list or newer details that show that it needs a yes for public projects now cut it for good`, () => {
    const isOne = which === 'one';
    const flags = (isPublic) => ({ projects: projects({ [DOCS_SITE.id]: isPublic, [STARTER_KIT.id]: isOne }) });
    const needs = nowOf(FOR[which]);
    const none = { ...needs, appliesToPublicProject: false, project: isOne ? { ...DOCS_SITE, public: false } : null };
    const wrong = [];
    for (const [name, news, isCutting = true] of [
      ['the list', { rules: read([needs]) }],
      ['newer details', { details: [ruleDetail(needs, 30)] }],
      ['newer details as a waiting rule', { details: [detail(needs, 30)] }],
      ['newer details of another rule', { details: [detail(second, 30, { clashes: [{ other: needs }] })] }],
      ['older details', { details: [ruleDetail(needs, 8)] }, false],
      ['newer details that are the same', { details: [ruleDetail(none, 30)] }, false],
      ['newer details that could not be read', { details: [ruleDetail(needs, 30, 'unread')] }, false],
      ['newer details of another rule with the same text', { details: [ruleDetail({ ...needs, id: 'v-twin' }, 30)] }, false],
      ['only the projects', {}, false],
    ]) {
      for (const isTogether of [false, true]) {
        const { it, of } = approvedAfterClosing(which);
        const [stored, where] = [{ results: [storedNow(of, none)] }, `${name}, ${isTogether ? 'together with the result' : 'later'}`];
        it.supply({ ...flags(false), rules: read([none]), ...(isTogether ? {} : stored) });
        if (!isTogether) assert.deepEqual(messageAt(it, 9, where), { isCut: false, isOld: false }, `${where}: before`);
        it.supply({ ...stored, ...flags(true), ...news });
        const expected = JSON.stringify({ isCut: isCutting, isOld: isCutting && !isTogether });
        for (const [when, data] of [['', {}], [', then private again', { ...flags(false), rules: read([none]), details: [ruleDetail(none, 90)] }]]) {
          it.supply(data);
          const actual = JSON.stringify(messageAt(it, 9, where));
          if (actual !== expected) wrong.push(`${where}${when}: ${actual}`);
        }
      }
    }
    assert.deepEqual(wrong, []);
  });
}

test('the message "not yet" of a rule for all projects: with no public project left it is cut for good, before the list is new', () => {
  const { it, of } = approvedAfterClosing('all');
  const now = nowOf(of);
  it.supply({ rules: read([now]), results: [storedNow(of, now)] });
  it.supply({ projects: projects({ [DOCS_SITE.id]: false }) });
  assert.equal(messageAt(it, 9, 'one is left').isCut, false);
  it.supply({ projects: projects({ [DOCS_SITE.id]: false, [STARTER_KIT.id]: false }) });
  assert.deepEqual(messageAt(it, 9, 'none is left'), { isCut: true, isOld: true });
  it.supply(ALLOWS(of));
  assert.equal(messageAt(it, 9, 'public again').isCut, true);
});

test('the first list after an approval has another version of the rule in its place: a newer one cuts the message for good, an older one, a waiting one and another rule do not', () => {
  for (const [form, over] of FORMS) {
    for (const which of ['one', 'all']) {
      const other = (now, more) => approved({ id: 'v-other', rule: now.rule, number: now.number + 1, text: now.text, ...more });
      for (const [name, isCutting, news] of [
        ['a newer one', true, (now) => ({ rules: read([other(now)]) })],
        ['a newer one, and the list may be out of date', true, (now) => ({ rules: { ...read([other(now)]), state: 'out-of-date' } })],
        ['the one before it', false, (now) => ({ rules: read([other(now, { number: now.number - 1 })]) })],
        ['a newer one that waits', false, (now) => ({ proposals: read([proposal(other(now, { state: 'waiting', answer: null }), true)]) })],
        ['another rule', false, (now) => ({ rules: read([other(now, { rule: 'r-other' })]) })],
      ]) {
        for (const isTogether of [false, true]) {
          const { it, of } = approvedAfterClosing(which);
          const now = nowOf(of, over);
          const results = [storedNow(of, now)];
          const where = `${form}, ${which}, ${name}, ${isTogether ? 'in the same update' : 'later'}`;
          if (!isTogether) it.supply({ results });
          it.supply({ ...news(now), results });
          const expected = { isCut: isCutting, isOld: isCutting && !isTogether };
          assert.deepEqual(messageAt(it, 9, where), expected, where);
          it.supply({ rules: { state: 'unread' }, proposals: read([]) });
          assert.deepEqual(messageAt(it, 9, where), expected, `${where}, then no list`);
        }
      }
    }
  }
});

test('a loss that is settled after closing: its message is long only while the own project is public, and is cut like the others', () => {
  for (const [flag, isCut] of [[true, false], [false, true], [null, true]]) {
    const it = lostAfterClosing(publicVersion());
    it.supply({ ...settled(publicVersion()), projects: projects({ [DOCS_SITE.id]: flag }) });
    assert.deepEqual(messageAt(it, 9, `flag ${flag}`), { isCut, isOld: false }, `flag ${flag}`);
    it.supply({ projects: projects() });
    assert.equal(messageAt(it, 9, `flag ${flag}, then public`).isCut, isCut, `flag ${flag}, then public`);
    it.supply({ details: [ruleDetail(nowOf(publicVersion()), 30, 'gone')] });
    assert.equal(messageAt(it, 9, 'gone').isCut, true, 'gone');
  }
});

test('an answer that did not count, about a rule for one project: the own flag ends what the person can do after a yes for public projects, not after a stop', () => {
  const rule = nowOf(FOR.one);
  for (const [action, ...presses] of [['give-to-public', 'ask-public', 'give-to-public'], ['stop', 'stop', 'confirm-stop']]) {
    for (const [what, news, isOff] of [
      ['private', { projects: projects({ [DOCS_SITE.id]: false }) }, true],
      ['not in the list', { projects: projects({ [DOCS_SITE.id]: null }) }, true],
      ['private, and the list and the details are not there', { projects: projects({ [DOCS_SITE.id]: false }), rules: { state: 'unread' }, details: [] }, true],
      ['another project is private', { projects: projects({ [STARTER_KIT.id]: false }) }, false],
    ]) {
      for (const isTogether of [false, true]) {
        const it = screen(view({ rules: read([rule]), details: [ruleDetail(rule, 5)], previews: [preview(rule, 6)] }));
        it.tab('rules');
        it.open(rule, 'rule');
        for (const each of presses) it.press(each);
        it.close();
        const heard_ = { results: [result(rule, action, 9, { is: 'no-proof' })] };
        const where = `${action}, ${what}, ${isTogether ? 'in the same update' : 'later'}`;
        if (!isTogether) {
          it.supply(heard_);
          assert.equal(messageAt(it, 9, where).isCut, false, `${where}: before`);
        }
        it.supply({ ...news, ...heard_ });
        const isCut = isOff && action === 'give-to-public';
        assert.deepEqual(messageAt(it, 9, where), { isCut, isOld: isCut && !isTogether }, where);
        it.supply({ projects: projects() });
        assert.equal(messageAt(it, 9, where).isCut, isCut, `${where}, then public again`);
      }
    }
  }
});

/** What the person can do, in a message about an answer that did not count: what ends it for good, and what does not. */
test('an answer that did not count: what the person can do goes for good when newer details show that it is gone or answered, or when it left its list', () => {
  const wrong = [];
  const waits = FOR.all;
  const rule = nowOf(waits);
  const old = detail(waits, 1);
  const cases = [
    ['gone', { kind: 'proposal' }, { details: [detail(waits, 30, 'gone')] }, true],
    ['approved', { kind: 'proposal' }, { details: [detail(rule, 30)] }, true],
    ['rejected', { kind: 'proposal' }, { details: [detail({ ...waits, state: 'rejected', answer: { ...EVE, yes: false } }, 30)] }, true],
    ['not in force', { kind: 'proposal' }, { details: [detail({ ...waits, state: 'ended' }, 30)] }, true],
    ['not in force', { kind: 'rule' }, { details: [ruleDetail({ ...rule, state: 'ended' }, 30)] }, true],
    ['answered, and its state is the old one', { kind: 'proposal' }, { details: [detail({ ...waits, answer: EVE }, 30)] }, true],
    ['it left its list', { kind: 'proposal' }, { proposals: read([]) }, true],
    ['older details: gone', { kind: 'proposal' }, { details: [detail(waits, 8, 'gone')] }, false],
    ['being read', { kind: 'proposal' }, { details: [detail(waits, 30, 'reading')] }, false],
    ['could not be read', { kind: 'proposal' }, { details: [detail(waits, 30, 'unread')] }, false],
    ['the host takes the list and the details away', { kind: 'proposal' }, { proposals: { state: 'unread' }, details: [] }, false],
    ['it is in the list of approved rules', { kind: 'proposal' }, { rules: read([rule]) }, true],
    ['approved, in the details of another rule', { kind: 'proposal' }, { details: [old, detail(publicVersion({ id: 'v-later', number: 9 }), 30, { inForce: rule })] }, true],
    ['a newer version of it waits', { kind: 'proposal' }, { proposals: read([proposal(waits), proposal({ ...waits, id: NEXT.id, number: 3 })]) }, false],
    ['a newer version of it is in the list', { kind: 'rule' }, { rules: read([rule, { ...NEXT, project: null }]) }, true],
    ['not in force, in the details of another rule', { kind: 'rule' }, { details: [detail(publicVersion({ id: 'v-later', number: 9 }), 30, { inForce: { ...rule, state: 'ended' } })] }, true],
    ['a newer version of it waits', { kind: 'rule' }, { proposals: read([proposal({ ...waits, id: NEXT.id, number: 3 })]) }, false],
    ['gone', { kind: 'rule' }, { details: [ruleDetail(rule, 30, 'gone')] }, true],
    ['given to public projects', { kind: 'rule' }, { details: [ruleDetail({ ...rule, publicApproval: PUBLIC_YES }, 30)] }, true],
    ['it left its list', { kind: 'rule' }, { rules: read([]) }, true],
    ['old details of the waiting rule', { kind: 'rule' }, { details: [old] }, false],
    ['newer ones as a waiting rule, not in force', { kind: 'rule' }, { details: [detail({ ...rule, state: 'ended' }, 30)] }, true],
    ['newer ones as a waiting rule, given to public projects', { kind: 'rule' }, { details: [detail({ ...rule, publicApproval: PUBLIC_YES }, 30)] }, true],
    ['newer ones as a waiting rule, the same', { kind: 'rule' }, { details: [detail(rule, 30)] }, false],
    ['newer ones of the waiting rule: gone', { kind: 'rule' }, { details: [detail(waits, 30, 'gone')] }, false],
    ['the host takes the list and the details away', { kind: 'rule' }, { rules: { state: 'unread' }, details: [] }, false],
  ];
  for (const outcome of [{ is: 'no-proof' }, refused('something-else'), refused('reach'), refused('separate-yes')]) {
    for (const [name, { kind }, news, isCut] of cases) {
      const isRule = kind === 'rule';
      const it = screen(view({ proposals: read(isRule ? [] : [proposal(waits)]), rules: read(isRule ? [rule] : []), details: isRule ? [old, ruleDetail(rule, 5)] : [old], previews: [preview(waits, 6)] }));
      it.tab(isRule ? 'rules' : 'proposals');
      it.open(waits, kind);
      for (const each of isRule ? ['ask-public', 'give-to-public'] : ['approve']) it.press(each);
      it.close();
      it.supply({ details: isRule ? [old] : [old], results: [result(waits, isRule ? 'give-to-public' : 'approve', 9, outcome)] });
      const where = `${kind}, ${outcome.refusal?.why ?? outcome.is}, ${name}`;
      assert.deepEqual(messageAt(it, 9, where), { isCut: false, isOld: false }, `${where}: before`);
      it.supply(news);
      if (messageAt(it, 9, where).isCut !== isCut) wrong.push(where);
      it.supply({ proposals: read([proposal(waits)]), rules: read(isRule ? [rule] : []), details: [isRule ? ruleDetail(rule, 90) : detail(waits, 90)] });
      if (messageAt(it, 9, where).isCut !== isCut) wrong.push(`${where}, then data that would allow it`);
    }
  }
  assert.deepEqual(wrong, []);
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
        const ends = ['no-proof', 'wait', 'not-stored'].includes(word.is) || (word.is === 'signed-out' && word.isIn);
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
        if (word.is === 'lost') {
          // The details show that it still waits: from now on it is said that nothing was stored, in the modal and in the message.
          Object.assign(word, { is: 'not-stored', isShown: false });
          for (const each of [...onScreen, ...held]) if (each.order === word.order) each.is = 'not-stored';
          continue;
        }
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
      const says = (is) => is === 'not-stored';
      assert.deepEqual(it.session.messages.map(({ result: { outcome } }) => says(outcome.is)), visible.map(({ is }) => says(is)), `which messages say that nothing was stored, ${where}`);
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
  for (const is of ['stored', 'lost', 'not-stored', 'no-proof', 'wait', 'proof', 'answered', 'signed-out']) assert.ok(reached[is] > 200, `${is}: ${JSON.stringify(reached)}`);
});
