// How an answer went, in the browser (US3, FR-015, FR-018 to FR-020): the sentence and the actions of each result, in the
// modal and in the message after closing, the tag "Not answered", and no password field anywhere.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { sentEvents, startGallery, supply } from '../support/gallery.mjs';
import * as dataHelpers from '../support/data.mjs';
import { DOCS_SITE, STARTER_KIT, approved, detail, five, preview, proposal, publicVersion, read, result, version, view } from '../support/data.mjs';
import * as screenHelpers from '../support/screen.mjs';
import { atRest, count, modal, modalText, openScreen, openTile, press, tiles } from '../support/screen.mjs';

// The base of this phase does not have all helpers. So the new ones are looked up when a test uses them, not while the file
// loads: there each test runs, and fails for what the screen does not do.
const { PUBLIC_YES } = dataHelpers;
const refused = (...of) => dataHelpers.refused(...of);
const forDocs = (...of) => dataHelpers.forDocs(...of);
const ruleDetail = (...of) => dataHelpers.ruleDetail(...of);
const openRule = (...of) => screenHelpers.openRule(...of);
const showApproved = (...of) => screenHelpers.showApproved(...of);
// Many states of one modal: the page is used in the page itself (`screen.mjs`).
const playHere = async (...of) => (await import('../support/screen.mjs')).playHere(...of);

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

const [, first, second, third] = five();
const DATA = view({ proposals: read([first, second, third]), details: [detail(first, 5), detail(second, 6)] });
const includes = (text, ...parts) => {
  for (const part of parts) assert.ok(text.includes(part), `"${part}" is not there; there is: ${text}`);
};
const lacks = (text, ...parts) => {
  for (const part of parts) assert.ok(!text.includes(part), `"${part}" is there: ${text}`);
};
const WARNING = 'This rule has a character you cannot see';
const next = version({ id: 'v-tests-2', number: 2, text: 'A newer text.' });
const NEWER = () => refused('newer-version', { next: { kind: 'proposal', id: next.id } });
const NOBODY_SAID = () => refused('something-new');

/** A yes went out for the first rule, and `outcome()` came back while its modal was open, or after closing. */
const answered = (outcome, use, { isClosed = false, more = {} } = {}) =>
  openScreen(gallery, { view: DATA }, async (page) => {
    await openTile(page, first.text);
    await press(page, 'Approve');
    if (isClosed) await page.keyboard.press('Escape');
    await atRest(page);
    const data = { ...DATA, results: [result(first, 'approve', 9, outcome())], ...more };
    await supply(page, { view: data });
    return use(page, data);
  });
const above = (page) => page.locator('studio-rules-screen ocelle-notice:visible').allTextContents().then((all) => all.map((each) => each.replace(/\s+/g, ' ').trim()));

/** By result: the words that must be there, and the actions of the modal. */
const BOTH = ['Approve', 'Change the text', 'Reject'];
const RESULTS = [
  ['a proof is needed', () => ({ is: 'proof' }), ['Studio asks for your password in its own window'], []],
  ['the proof was not given', () => ({ is: 'no-proof' }), ['Nothing was sent to your agents', 'Your answer did not count.', 'You can answer again.'], BOTH],
  ['lost', () => ({ is: 'lost' }), ['Studio does not know if your answer arrived'], ['Read it again']],
  ['the check failed', () => ({ is: 'not-checked' }), ['Studio does not know if your answer arrived', 'Checking it did not work.'], ['Read it again']],
  ['a newer version', NEWER, ['There is a newer version of this rule'], ['Read it again']],
  ['the record changed', () => refused('record-changed'), ['The decision record changed'], ['Read it again']],
  ['stopped or replaced', () => refused('rule-ended'), ['This rule was stopped or replaced'], ['Write it as a new rule']],
  ['answered already, yes', () => refused('answered', { answer: { yes: true, by: 'Eve', at: '2026-12-30T09:40:00Z' } }), ['This rule was already answered', 'Approved by Eve, Today, 10:40.'], []],
  ['answered already, no', () => refused('answered', { answer: { yes: false, by: 'Eve', at: '2026-12-29T09:40:00Z' } }), ['This rule was already answered', 'Rejected by Eve, 29 December, 10:40.'], []],
  ['the question was answered', () => refused('question-answered', { yes: true, by: 'Eve', at: '2026-12-29T09:40:00Z' }), ['This question was already answered', 'Eve'], []],
  ['a replaced rule does not count any more', () => refused('replaced-not-in-force'), ['A rule that this one replaces does not count any more'], ['Write it as a new rule', 'Reject']],
  ['it counts in fewer places', () => refused('reach'), ['This rule counts in fewer places than the rule it replaces'], ['Change the text', 'Reject']],
  ['wait, in seconds', () => refused('wait', { seconds: 30 }), ['Kiblet needs a short break', 'Your answer was not stored.', 'Try again in 30 seconds.'], BOTH],
  ['wait, in minutes', () => refused('wait', { seconds: 200 }), ['Try again in 4 minutes.'], BOTH],
  ['another refusal', () => refused('something-else'), ['Kiblet did not take your answer', 'Your answer was not stored.'], BOTH],
  ['a refusal that nobody knows', NOBODY_SAID, ['Kiblet did not take your answer'], BOTH],
  ['an outcome that nobody knows', () => ({ is: 'something-new' }), ['Studio does not know if your answer arrived'], ['Read it again']],
];
for (const [what, outcome, words, actions] of RESULTS) {
  test(`${what}: its sentence and its actions, in the modal and above the tabs`, async () => {
    await answered(outcome, async (page) => {
      const open = await modal(page);
      assert.deepEqual(open?.actions, actions);
      includes(open.text, ...words);
      lacks(open.text, 'something-new', 'undefined', 'null');
      assert.equal((await sentEvents(page)).filter(({ name }) => name === 'studio-rule-approve').length, 1, 'one yes, and no second one by itself');
    });
    await answered(outcome, async (page) => {
      assert.equal(await modal(page), null, 'no modal opens');
      const notices = await above(page);
      assert.equal(notices.length, 1, JSON.stringify(notices));
      includes(notices[0], ...words, first.text);
      const isProof = outcome().is === 'proof';
      assert.equal(await count(page, 'button', 'Open this rule'), isProof ? 0 : 1);
      const marked = (await tiles(page)).filter(({ text }) => text.includes('Not answered'));
      assert.deepEqual(marked.map(({ id }) => id), isProof ? [] : [first.id], 'the tag is on this tile and on no other');
    }, { isClosed: true });
  });
}

test('the sign-in ended with the answer: sign in again; then it says that nothing was stored, and the answers are back', async () => {
  await answered(() => ({ is: 'signed-out' }), async (page) => {
    await supply(page, { status: 'signed-out' });
    assert.deepEqual((await modal(page)).actions, ['Sign in again']);
    await supply(page, { status: 'ready' });
    const open = await modal(page);
    includes(open.text, 'Your answer was not stored.');
    lacks(open.text, 'has ended');
    assert.deepEqual(open.actions, BOTH);
    await page.keyboard.press('Escape');
    await atRest(page);
    await openTile(page, first.text);
    lacks(await modalText(page), 'Your answer was not stored.');
  });
});

test('a proof was needed and was given: the answer is on its way again, and nothing is sent', async () => {
  await answered(() => ({ is: 'proof' }), async (page, data) => {
    const before = (await sentEvents(page)).length;
    await supply(page, { view: { ...data, results: [result(first, 'approve', 12, { is: 'sent' })] } });
    const open = await modal(page);
    includes(open.text, 'Your answer is on its way');
    lacks(open.text, 'password');
    assert.deepEqual([open.actions, (await sentEvents(page)).length], [[], before]);
  });
});

test('lost: "Read it again" sends its event; if the rule is gone then, the modal says that nobody can tell how it was answered', async () => {
  await answered(() => ({ is: 'lost' }), async (page, data) => {
    await press(page, 'Read it again');
    const { name, detail: sent } = (await sentEvents(page)).at(-1);
    assert.deepEqual([name, sent], ['studio-rules-open-item', { kind: 'proposal', id: first.id }]);
    await supply(page, { view: { ...data, details: [detail(first, 12, 'gone')] } });
    const open = await modal(page);
    includes(open.text, 'This rule no longer waits for you', 'Studio cannot tell how it was answered.');
    assert.deepEqual(open.actions, []);
  });
});

test('gone without a loss: nothing is said about an answer', async () => {
  await openScreen(gallery, { view: DATA }, async (page) => {
    await openTile(page, first.text);
    await supply(page, { view: { ...DATA, details: [detail(first, 12, 'gone')] } });
    lacks(await modalText(page), 'Studio cannot tell');
  });
});

test('a newer version: the modal shows it and what happened, and its yes is for the new one', async () => {
  for (const isClosed of [false, true]) {
    await answered(NEWER, async (page) => {
      if (isClosed) await press(page, 'Open this rule');
      const open = await modal(page);
      includes(open.text, next.text, 'There is a newer version of this rule', 'This rule has changed');
      lacks(open.text, first.text);
      assert.deepEqual(open.actions, ['Go on with the new state']);
      await press(page, 'Go on with the new state');
      lacks(await modalText(page), 'There is a newer version');
      await press(page, 'Approve');
      assert.deepEqual((await sentEvents(page)).at(-1).detail, { version: next.id, publicStatement: false, shown: { detail: 8, preview: null } });
    }, { isClosed, more: { details: [detail(first, 5), detail(next, 8)] } });
  }
});

test('answered elsewhere, by the details: who, when and how, and no answer', async () => {
  await openScreen(gallery, { view: DATA }, async (page) => {
    await openTile(page, first.text);
    await supply(page, { view: { ...DATA, details: [detail({ ...first, answer: { yes: true, by: 'Eve', at: '2026-12-30T09:40:00Z' } }, 12)] } });
    const open = await modal(page);
    includes(open.text, 'This rule was already answered', 'Approved by Eve, Today, 10:40.');
    assert.deepEqual(open.actions, []);
  });
});

test('the name of who answered has a hidden character: its mark, and the warning before it (FR-009)', async () => {
  const by = 'E\u202Eve';
  const answer = { yes: true, by, at: '2026-12-30T09:40:00Z' };
  const check = async (page) => {
    const words = await modalText(page);
    includes(words, WARNING, 'who answered it', 'right-to-left override');
    assert.ok(words.indexOf(WARNING) < words.indexOf('Approved by'), words);
  };
  await answered(() => refused('answered', { answer }), check);
  await answered(() => refused('question-answered', answer), async (page) => {
    const words = await modalText(page);
    assert.ok(words.includes(WARNING) && words.indexOf(WARNING) < words.indexOf('Answered with yes by'), words);
  });
});

test('"Open this rule" sends its event, and the message is gone after closing', async () => {
  await answered(() => refused('reach'), async (page) => {
    const before = (await sentEvents(page)).length;
    await press(page, 'Open this rule');
    const sent = (await sentEvents(page)).slice(before);
    assert.deepEqual(sent.map(({ name, detail: of }) => [name, of]), [['studio-rules-open-item', { kind: 'proposal', id: first.id }]]);
    includes(await modalText(page), 'This rule counts in fewer places than the rule it replaces');
    await page.keyboard.press('Escape');
    await atRest(page);
    assert.deepEqual(await above(page), []);
  }, { isClosed: true });
});

test('a message waits for the open modal, which stays as it is', async () => {
  await openScreen(gallery, { view: DATA }, async (page) => {
    await openTile(page, first.text);
    await press(page, 'Approve');
    await page.keyboard.press('Escape');
    await atRest(page);
    await openTile(page, second.text);
    const before = await modal(page);
    await supply(page, { view: { ...DATA, results: [result(first, 'approve', 9, refused('reach'))] } });
    assert.deepEqual(await modal(page), before);
    await page.keyboard.press('Escape');
    await atRest(page);
    includes((await above(page)).join(), first.text);
  });
});

test('a stored answer beside a message that something went wrong: each has its own button', async () => {
  const data = { ...DATA, proposals: read([first, third]), results: [result(first, 'approve', 9, { is: 'lost' }), result(second, 'approve', 10, { is: 'stored', version: null })] };
  await openScreen(gallery, { view: DATA }, async (page) => {
    for (const of of [first, second]) {
      await openTile(page, of.text);
      await press(page, 'Approve');
      await page.keyboard.press('Escape');
      await atRest(page);
    }
    await supply(page, { view: data });
    assert.equal((await above(page)).length, 2);
    await press(page, 'Close this message');
    includes((await above(page)).join(), 'Studio does not know if your answer arrived');
  });
});

// ---- a separate yes (FR-015) ----

test('it needs a separate yes: what public projects lose without it is said, and the yes has no statement', async () => {
  const own = publicVersion();
  const gets = (id, project) => approved({ id, rule: id, text: `Rule ${id}.`, project, appliesToPublicProject: true, publicApproval: PUBLIC_YES });
  const ends = [gets('v-same', { ...DOCS_SITE }), gets('v-starter', { ...STARTER_KIT })].map((of) => ({ id: of.id, version: of, waiting: null }));
  const data = view({ proposals: read([proposal(own)]), details: [detail(own, 5, { ends })], previews: [preview(own, 6)] });
  const lost = async (page) => (await modalText(page)).split('Public projects lose a rule with your yes')[1] ?? '';
  await openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, own.text);
    lacks(await lost(page), 'Rule v-same.');
    await press(page, 'Approve');
    await supply(page, { view: { ...data, results: [result(own, 'approve', 9, refused('separate-yes'))] } });
    const open = await modal(page);
    includes(open.text, 'Public projects need a yes of their own for this rule', 'The project is public. Studio asks you about it next.');
    lacks(open.text, 'everyone can read the rule there');
    includes(await lost(page), 'Rule v-same.', 'Rule v-starter.', 'Only the project of this rule gets the new one, after a separate yes. The others lose the old one.');
    assert.deepEqual(open.actions, ['Approve without the public project', 'Change the text', 'Reject']);
    await press(page, 'Approve without the public project');
    assert.deepEqual((await sentEvents(page)).at(-1).detail, { version: own.id, publicStatement: false, shown: { detail: 5, preview: null } });
  });
});

// ---- the message after success ----

test('approved after closing: it says who does not have the rule yet, and where it can be given (US3-7)', async () => {
  const own = publicVersion({ project: null });
  const data = view({ proposals: read([proposal(own)]), details: [detail(own, 5)] });
  for (const [stored, words, not] of [
    [forDocs({ project: null }), ['Approved. Public projects do not get it yet.', 'the tab "Approved"'], 'from now on'],
    [forDocs(), ['Approved. No project gets it yet, because the project is public.', 'the tab "Approved"'], 'from now on'],
    [forDocs({ publicApproval: PUBLIC_YES }), ['Approved. Your agents get it from now on.'], 'yet'],
  ]) {
    await openScreen(gallery, { view: data }, async (page) => {
      await openTile(page, own.text);
      await press(page, 'Approve');
      await page.keyboard.press('Escape');
      await atRest(page);
      await supply(page, { view: { ...data, proposals: read([]), results: [result(own, 'approve', 9, { is: 'stored', version: stored })] } });
      const [message] = await above(page);
      includes(message, ...words, own.text);
      lacks(message, not);
    });
  }
});

test('approved, and then given to public projects: no message says that they do not have it', async () => {
  const own = publicVersion({ project: null });
  const stored = forDocs({ project: null });
  const data = view({ proposals: read([proposal(own)]), details: [detail(own, 5)] });
  await openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, own.text);
    await press(page, 'Approve');
    const approvedNow = { ...data, proposals: read([]), rules: read([stored]), previews: [preview(own, 10)], results: [result(own, 'approve', 9, { is: 'stored', version: stored })] };
    await supply(page, { view: approvedNow });
    await press(page, 'Give it to public projects');
    const given = { ...stored, publicApproval: PUBLIC_YES };
    await supply(page, { view: { ...approvedNow, rules: read([given]), results: [...approvedNow.results, result(own, 'give-to-public', 12, { is: 'stored', version: given })] } });
    const words = (await above(page)).join(' | ');
    includes(words, 'Approved for public projects.', 'Approved.');
    lacks(words, 'do not get it yet', 'from now on');
  });
});

// ---- no password field (FR-019) ----

test('no state of an answer has a field to fill in or asks to type a password, in the modal and above the tabs', async () => {
  const check = async (page, what) => {
    assert.equal(await page.locator('input, textarea, select, [contenteditable]').count(), 0, what);
    const words = await page.evaluate(() => globalThis.rulesGallery.words());
    assert.doesNotMatch(words, /(type|enter|give|fill in|write) (your|the|a) password/i, what);
  };
  for (const [what, outcome] of [...RESULTS, ['signed-out', () => ({ is: 'signed-out' })], ['separate-yes', () => refused('separate-yes')]]) {
    for (const isClosed of [false, true]) {
      await openScreen(gallery, { view: DATA }, async (page) => {
        const data = { ...DATA, results: [result(first, 'approve', 9, outcome())] };
        await playHere(page, { words: first.text }, { press: 'Approve' }, ...(isClosed ? [{ close: true }] : []), { data: { view: data } });
        await check(page, `${what}${isClosed ? ', closed' : ''}`);
      });
    }
  }
  const mine = forDocs();
  const data = view({ rules: read([mine]), details: [ruleDetail(mine, 5)], previews: [preview(mine, 6)] });
  await openRule(gallery, data, mine, async (page) => {
    await press(page, 'Give it to public projects');
    await press(page, 'Give it to public projects');
    await supply(page, { view: { ...data, results: [result(mine, 'give-to-public', 9, { is: 'proof' })] } });
    includes(await modalText(page), 'Studio asks for your password in its own window');
    await check(page, 'public projects');
  });
});

test('the tag "Not answered" is on the tile of an approved rule too, and goes when newer details show that the rule does not count any more', async () => {
  const mine = forDocs();
  const data = view({ rules: read([mine, approved()]), details: [ruleDetail(mine, 5)] });
  await openRule(gallery, data, mine, async (page) => {
    await press(page, 'Stop this rule');
    await press(page, 'Stop this rule');
    await page.keyboard.press('Escape');
    await atRest(page);
    const lost = { ...data, results: [result(mine, 'stop', 9, { is: 'lost' })] };
    await supply(page, { view: lost });
    await showApproved(page);
    const marked = async () => (await tiles(page)).filter(({ text }) => text.includes('Not answered')).map(({ id }) => id);
    assert.deepEqual(await marked(), [mine.id]);
    // It still counts: the lost answer was not stored, so it is still not answered, and the message says so now.
    await supply(page, { view: { ...lost, details: [ruleDetail(mine, 12)] } });
    assert.deepEqual(await marked(), [mine.id]);
    includes((await above(page)).join(' '), 'Your answer was not stored.', 'You can answer again.', mine.text);
    await supply(page, { view: { ...lost, details: [ruleDetail({ ...mine, state: 'ended' }, 14)] } });
    assert.equal((await above(page)).join(' ').includes('You can answer again.'), false);
  });
});
