// What a modal says in each row of "Which answers a modal offers", beside each result that can stand there, and what it must
// not say (specs/030 data-model.md). The sentences are written here from the text of data-model.md, not taken from the code.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { startGallery } from '../support/gallery.mjs';
import * as dataHelpers from '../support/data.mjs';
import { DOCS_SITE, STARTER_KIT, approved, detail, preview, projects, proposal, publicVersion, read, result, variant, version, view } from '../support/data.mjs';
import * as screenHelpers from '../support/screen.mjs';
import { hears, modal, openScreen } from '../support/screen.mjs';

// The base of this phase does not have these helpers. They are looked up when a test uses them, not while the file loads.
const refused = (...of) => dataHelpers.refused(...of);
const ruleDetail = (...of) => dataHelpers.ruleDetail(...of);
const openRule = (...of) => screenHelpers.openRule(...of);

// What these tests look at are words, in many states. So the page is used in the page itself (`screen.mjs`): real keys and the
// pointer have their tests in `focus.test.mjs` and the files of each modal.
const playHere = async (...of) => (await import('../support/screen.mjs')).playHere(...of);
const supply = (page, data) => playHere(page, { data });
const press = (page, name) => playHere(page, { press: name });
const openTile = (page, words) => playHere(page, { words });

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

const EVE = { yes: true, by: 'Eve', at: '2026-12-30T09:40:00Z' };
const BY_EVE = 'Approved by Eve, Today, 10:40.';
const PUBLIC_YES = { by: 'Ada', at: '2026-12-04T09:00:00Z' };
const NO_TEXT = { ends: [{ id: 'v-x', version: null, waiting: null }] };

// ---- the sentences ----

/** By result: what happened. */
const HAPPENED = {
  'no-proof': ['Nothing was sent to your agents', 'Your answer did not count.'],
  'signed-out': ['Your answer was not stored.'],
  'not-stored': ['Your answer was not stored.'],
  'something-else': ['Kiblet did not take your answer', 'Your answer was not stored.'],
  wait: ['Kiblet needs a short break', 'Your answer was not stored.'],
  'newer-version': ['There is a newer version of this rule', 'Your answer to the older one was not stored.'],
  'record-changed': ['The decision record changed', 'Your answer was not stored.'],
  'replaced-not-in-force': ['A rule that this one replaces does not count any more', 'So you cannot approve this one.'],
  reach: ['This rule counts in fewer places than the rule it replaces', 'So you cannot approve it like this.'],
  'separate-yes': ['Public projects need a yes of their own for this rule'],
};
const ANSWERS = ['Approve', 'Approve without the public project', 'Reject', 'Stop this rule', 'Give it to public projects'];
/** What the person can do: for which results, and what must be offered then. `any`: one of these is enough. */
const CAN = [
  { says: 'You can answer again.', of: ['no-proof', 'signed-out', 'not-stored', 'something-else'], any: ANSWERS },
  { says: 'Try again in 30 seconds.', of: ['wait'], any: ANSWERS },
  { says: 'You can reject it and write it as a new rule.', of: ['replaced-not-in-force'], all: ['Reject', 'Write it as a new rule'] },
  { says: 'You can reject it, or change where it counts.', of: ['reach'], all: ['Reject', 'Change the text'] },
  { says: 'You can reject it.', of: ['reach'], all: ['Reject'], without: 'Change the text' },
  { says: 'You can approve it without the public project.', of: ['separate-yes'], all: ['Approve without the public project'] },
];
/** Old words that say something that is not so, in any row. */
const NEVER = ['was not confirmed', 'while it was open', 'before your next try', 'undefined', 'null'];

/**
 * Compares the words about the result `name` with the text and the actions. `isSaid`: this row says what happened. `isAnswer`
 * says whether an action is one more answer; "Give it to public projects" in an approved rule only leads to a question.
 */
function assertResult(name, { text, actions }, isSaid, where, isAnswer = () => true) {
  const own = HAPPENED[name] ?? [];
  for (const [other, sentences] of Object.entries(HAPPENED)) {
    for (const each of sentences) {
      if (own.includes(each)) assert.equal(text.includes(each), isSaid, `${where}: "${each}" ${isSaid ? 'is missing' : 'is there'}: ${text}`);
      else assert.ok(!text.includes(each), `${where}: "${each}", of "${other}", is there: ${text}`);
    }
  }
  for (const { says, of, any, all, without } of CAN) {
    const isOffered = any === undefined ? all.every((each) => actions.includes(each)) : any.some((each) => actions.includes(each) && isAnswer(each));
    const wanted = isSaid && of.includes(name) && isOffered && !actions.includes(without);
    assert.equal(text.includes(says), wanted, `${where}, with ${JSON.stringify(actions)}: "${says}" ${wanted ? 'is missing' : 'is there'}: ${text}`);
  }
  for (const each of NEVER) assert.ok(!text.includes(each), `${where}: "${each}" is there: ${text}`);
}
const assertSays = (text, where, ...parts) => {
  for (const part of parts) assert.ok(text.includes(part), `${where}: "${part}" is not there; there is: ${text}`);
};
const assertSilent = (text, where, ...parts) => {
  for (const part of parts) assert.ok(!text.includes(part), `${where}: "${part}" is there: ${text}`);
};
const outcomeOf = (name) => (['no-proof', 'signed-out', 'not-stored', 'lost'].includes(name) ? { is: name } : refused(name, name === 'wait' ? { seconds: 30 } : {}));
/** Supplies the result; after an ended sign-in the person has signed in again. */
async function hear(page, name, data) {
  await supply(page, { view: data });
  if (name !== 'signed-out') return;
  await supply(page, { status: 'signed-out' });
  await supply(page, { status: 'ready' });
}
/** The words of the open modal, with its first line, title and actions. */
const look = async (page) => {
  const open = await modal(page);
  assert.ok(open !== null, 'a modal is open');
  const line = await page.locator('studio-rules-screen ocelle-dialog [data-start]').first().textContent();
  return { ...open, line: line.replace(/\s+/g, ' ').trim() };
};

// ---- a waiting rule ----

const own = publicVersion();
const waitingView = (content, previews) => view({ proposals: read([proposal(own)]), details: [detail(own, 5, content)], previews });
/** A rejection went out from the state that this content and preview give, and the result `name` came back. */
const rejected = (name, content, previews, use) =>
  openScreen(gallery, { view: waitingView(content, previews) }, async (page) => {
    await openTile(page, own.text);
    await press(page, 'Reject');
    await press(page, 'Reject');
    const data = { ...waitingView(content, previews), results: [result(own, 'reject', 9, outcomeOf(name))] };
    await hear(page, name, data);
    return use(page, data);
  });
const PREVIEWS = {
  'being read': [() => [preview(own, 6, 'reading')], ['What the public project gets is being read'], ['could not be read', 'is not here yet', 'Read it again']],
  unread: [() => [preview(own, 6, 'unread')], ['What the public project gets could not be read', 'Read it again'], ['is not here yet', 'is being read']],
  missing: [() => [], ['What the public project gets is not here yet', 'Read it again'], ['could not be read', 'is being read']],
};
/** These end when the person goes on with a changed state. */
const UNTIL_GOING_ON = ['replaced-not-in-force', 'reach', 'separate-yes'];

// Two pages at a time (plan D10).
describe('a waiting rule after each result', { concurrency: 2 }, () => {
  for (const name of ['no-proof', 'signed-out', 'not-stored', 'something-else', 'wait', ...UNTIL_GOING_ON]) {
    const next = async (page, data, row, content, ...parts) => {
      await supply(page, { view: { ...data, details: [content] } });
      const now = await look(page);
      assertSays(now.text, `row ${row}`, ...parts);
      assertResult(name, now, row !== 7 && row !== 8, `row ${row}`);
      return now;
    };

    test(`a waiting rule after "${name}", rows 7 and 8: who answered it, when and how, or that it no longer waits, and nothing of the result`, async () => {
      await rejected(name, {}, [preview(own, 6)], async (page, data) => {
        const yes = await next(page, data, 7, detail({ ...own, state: 'in-force', answer: EVE, publicApproval: PUBLIC_YES }, 12), 'This rule was already answered', BY_EVE);
        assert.deepEqual(yes.actions, []);
        assertSilent(yes.text, 'row 7', 'do not get it yet', 'gets it yet');
        await next(page, data, 7, detail({ ...own, state: 'rejected', answer: { ...EVE, yes: false } }, 13), 'This rule was already answered', 'Rejected by Eve, Today, 10:40.');
        await next(page, data, 8, detail(own, 14, 'gone'), 'This rule no longer waits for you');
      });
    });

    test(`a waiting rule after "${name}", rows 9 to 12 and 15: what happened, and what the person can do only where it is offered`, async () => {
      await rejected(name, {}, [preview(own, 6)], async (page, data) => {
        assertResult(name, await look(page), true, 'row 15');
        await next(page, data, 9, detail(own, 12, 'reading'), 'The rest is being read');
        await next(page, data, 10, detail(own, 13, 'unread'), 'The details could not be read');
        await next(page, data, 11, detail({ ...own, reason: 'Another one.' }, 14), 'This rule has changed');
        await next(page, data, 11, detail({ ...own, state: 'paused' }, 18), 'This rule has changed');
        await press(page, 'Go on with the new state');
        const unknown = await look(page);
        assertSays(unknown.text, 'row 12', 'Studio does not know the state of this rule', 'paused');
        assertResult(UNTIL_GOING_ON.includes(name) ? 'none' : name, unknown, true, 'row 12');
      });
    });

    test(`a waiting rule after "${name}", rows 13 and 14: a missing text, and the three states of the preview`, async () => {
      await rejected(name, NO_TEXT, [preview(own, 6)], async (page) => {
        const now = await look(page);
        assertSays(now.text, 'row 13', 'so you cannot approve this one');
        assertResult(name, now, true, 'row 13');
      });
      const check = async (page, state) => {
        const [, parts, not] = PREVIEWS[state];
        const now = await look(page);
        assertSays(now.text, `row 14, ${state}`, ...parts);
        assertSilent(now.text, `row 14, ${state}`, ...not);
        assertResult(name, now, true, `row 14, ${state}`);
        const cannot = 'so you cannot approve this rule yet';
        if (state === 'unread') assert.equal(now.text.includes(cannot), name !== 'separate-yes', `row 14, ${state}: ${now.text}`);
        else assertSilent(now.text, `row 14, ${state}`, cannot);
      };
      await rejected(name, {}, [], async (page, data) => {
        await check(page, 'missing');
        await supply(page, { view: { ...data, previews: [preview(own, 12, 'reading')] } });
        await check(page, 'being read');
        await supply(page, { view: { ...data, previews: [preview(own, 12, 'unread')] } });
        await check(page, 'unread');
      });
    });
  }
});

test('a preview that was there and goes away: it is not here yet, no word about a failure, and that is announced', async () => {
  await openScreen(gallery, { view: waitingView({}, [preview(own, 6)]) }, async (page) => {
    await openTile(page, own.text);
    const [, parts, not] = PREVIEWS.missing;
    for (const before of [null, 'unread', 'reading']) {
      if (before !== null) await supply(page, { view: waitingView({}, [preview(own, 9, before)]) });
      await supply(page, { view: waitingView({}, []) });
      const now = await look(page);
      assertSays(now.text, `after ${before ?? 'content'}`, ...parts);
      assertSilent(now.text, `after ${before ?? 'content'}`, ...not, 'so you cannot approve this rule yet');
      assert.deepEqual(now.actions, ['Read it again', 'Reject']);
      if (before === null) await hears(page, parts[0]);
    }
  });
});

test('a waiting rule after "newer-version" and "record-changed": row 11 says what happened, rows 7 and 8 do not', async () => {
  const newer = publicVersion({ id: 'v-dates-3', number: 3, text: 'Dates are written out.' });
  for (const [name, of] of [['newer-version', newer], ['record-changed', { ...own, reason: 'Another one.' }]]) {
    for (const [row, content, parts] of [
      [11, {}, ['This rule has changed']],
      [7, { version: { ...of, state: 'in-force', answer: EVE, publicApproval: PUBLIC_YES } }, ['This rule was already answered', BY_EVE]],
      [8, 'gone', ['This rule no longer waits for you']],
    ]) {
      await openScreen(gallery, { view: waitingView({}, [preview(own, 6)]) }, async (page) => {
        await openTile(page, own.text);
        await press(page, 'Approve');
        const outcome = refused(name, name === 'newer-version' ? { next: { kind: 'proposal', id: newer.id } } : {});
        await supply(page, { view: { ...waitingView({}, [preview(own, 6)]), details: [detail(of, 12, content)], results: [result(own, 'approve', 9, outcome)] } });
        const now = await look(page);
        assertSays(now.text, `row ${row}`, ...parts);
        assertResult(name, now, row === 11, `row ${row}`);
      });
    }
  }
});

test('"no-proof" with new data in the same update: nothing is said that was not so', async () => {
  await openScreen(gallery, { view: waitingView({}, [preview(own, 6)]) }, async (page) => {
    await openTile(page, own.text);
    await press(page, 'Approve');
    await supply(page, { view: { ...waitingView({}, [preview(own, 6)]), details: [detail({ ...own, reason: 'Another one.' }, 8)], results: [result(own, 'approve', 9, { is: 'no-proof' })] } });
    const now = await look(page);
    assertSays(now.text, 'row 11', 'This rule has changed');
    assertSilent(now.text, 'row 11', 'nothing changed');
    assertResult('no-proof', now, true, 'row 11');
  });
});

test('row 7: the details say who answered, also beside a refusal that names somebody else', async () => {
  await openScreen(gallery, { view: waitingView({}, [preview(own, 6)]) }, async (page) => {
    await openTile(page, own.text);
    await press(page, 'Approve');
    const outcome = refused('answered', { answer: { yes: false, by: 'Ada', at: '2026-12-29T09:40:00Z' } });
    const data = { ...waitingView({}, [preview(own, 6)]), results: [result(own, 'approve', 9, outcome)] };
    await supply(page, { view: data });
    assertSays((await look(page)).text, 'without an answer in the details', 'Rejected by Ada, 29 December, 10:40.');
    await supply(page, { view: { ...data, details: [detail({ ...own, state: 'in-force', answer: EVE, publicApproval: PUBLIC_YES }, 8)] } });
    const { text } = await look(page);
    assertSays(text, 'with an answer in the details', BY_EVE);
    assertSilent(text, 'with an answer in the details', 'Ada, 29 December');
  });
});

test('row 7: an approval that public projects still need a yes for says so, and where it can be given', async () => {
  for (const [of, says, not] of [
    [publicVersion({ project: null }), 'Public projects do not get it yet. It can be given to them in the tab "Approved".', 'No project gets it yet'],
    [own, 'No project gets it yet, because the project is public. It can be given to it in the tab "Approved".', 'Public projects do not get it yet'],
    [version(), null, 'yet'],
  ]) {
    const data = view({ proposals: read([proposal(of)]), details: [detail(of, 5)] });
    await openScreen(gallery, { view: data }, async (page) => {
      await openTile(page, of.text);
      await supply(page, { view: { ...data, details: [detail({ ...of, state: 'in-force', answer: EVE }, 12)] } });
      const now = await look(page);
      assertSays(now.text, 'a yes', BY_EVE, ...(says === null ? [] : [says]));
      assertSilent(now.text, 'a yes', not);
      await supply(page, { view: { ...data, details: [detail({ ...of, state: 'rejected', answer: { ...EVE, yes: false } }, 13)] } });
      assertSilent((await look(page)).text, 'a no', 'gets it yet', 'get it yet');
    });
  }
});

test('row 7: an approved version that is not in force any more says nothing about public projects or the tab "Approved"', async () => {
  for (const of of [publicVersion({ project: null }), own]) {
    const data = view({ proposals: read([proposal(of)]), details: [detail({ ...of, state: 'replaced', answer: EVE }, 5)] });
    await openScreen(gallery, { view: data }, async (page) => {
      await openTile(page, of.text);
      const { text, actions } = await look(page);
      assertSays(text, 'not in force', 'This rule was already answered', BY_EVE);
      assertSilent(text, 'not in force', 'get it yet', 'gets it yet', 'the tab', 'Public projects', 'The project is public', 'Studio asks you about');
      assert.deepEqual(actions, []);
    });
  }
});

// ---- an approved rule ----

const mine = approved({ id: 'v-dates-2', rule: 'r-dates', number: 2, text: own.text, project: { ...DOCS_SITE }, appliesToPublicProject: true });
const rulesView = (of, more = {}) => view({ rules: read([of]), details: [ruleDetail(of, 5)], previews: [preview(of, 6)], ...more });

// Two pages at a time (plan D10).
describe('an approved rule after each result', { concurrency: 2 }, () => {
  for (const name of ['no-proof', 'signed-out', 'not-stored', 'something-else', 'wait']) {
    test(`stopping an approved rule came back "${name}": the words of each row`, async () => {
      await openRule(gallery, rulesView(mine), mine, async (page) => {
        await press(page, 'Stop this rule');
        await press(page, 'Stop this rule');
        const data = rulesView(mine, { results: [result(mine, 'stop', 9, outcomeOf(name))] });
        await hear(page, name, data);
        const isAnswer = (action) => action !== 'Give it to public projects';
        const next = async (row, content, ...parts) => {
          await supply(page, { view: { ...data, details: [content] } });
          const now = await look(page);
          assertSays(now.text, `row ${row}`, ...parts);
          assertResult(name, now, row !== 8, `row ${row}`, isAnswer);
        };
        assertResult(name, await look(page), true, 'row 15', isAnswer);
        await next(9, ruleDetail(mine, 12, 'reading'), 'The rest is being read');
        await next(10, ruleDetail(mine, 13, 'unread'), 'The details could not be read');
        await next(11, ruleDetail(mine, 14, { waiting: { id: 'v-x', version: null } }), 'This rule has changed');
        await press(page, 'Go on with the new state');
        const missing = await look(page);
        assertSays(missing.text, 'row 13', 'so you cannot stop this rule now');
        assertResult(name, missing, true, 'row 13', isAnswer);
        await next(11, ruleDetail({ ...mine, state: 'paused' }, 15), 'This rule has changed');
        await press(page, 'Go on with the new state');
        assertResult(name, await look(page), true, 'row 12', isAnswer);
        await next(8, ruleDetail(mine, 16, 'gone'), 'This rule does not count any more');
      });
    });
  }
});

// ---- the question about public projects ----

describe('the question about public projects after each result', { concurrency: 2 }, () => {
  for (const name of ['no-proof', 'signed-out', 'not-stored', 'something-else', 'wait']) {
    test(`the yes for public projects came back "${name}": what happened in each row, and what the person can do only where it is offered`, async () => {
      await openRule(gallery, rulesView(mine), mine, async (page) => {
        await press(page, 'Give it to public projects');
        await press(page, 'Give it to public projects');
        const data = rulesView(mine, { results: [result(mine, 'give-to-public', 9, outcomeOf(name))] });
        await hear(page, name, data);
        assertResult(name, await look(page), true, 'row 15');
        for (const [row, more, isSaid = true] of [
          ['14, being read', { previews: [preview(mine, 12, 'reading')] }],
          ['14, unread', { previews: [preview(mine, 12, 'unread')] }],
          [9, { details: [ruleDetail(mine, 12, 'reading')] }],
          [10, { details: [ruleDetail(mine, 12, 'unread')] }],
          ['10a', { details: [ruleDetail({ ...mine, publicApproval: PUBLIC_YES }, 13)] }],
          [11, { details: [ruleDetail({ ...mine, reason: 'Another one.' }, 14)] }],
          [8, { details: [ruleDetail(mine, 15, 'gone')] }, false],
        ]) {
          await supply(page, { view: { ...data, ...more } });
          assertResult(name, await look(page), isSaid, `row ${row}`);
        }
      });
    });
  }
});

// ---- "Read it again" ----

test('"Read it again" says that it is being read, and it is announced each time: after a loss, a newer version, and unread details', async () => {
  const plain = version();
  const newer = version({ id: 'v-tests-2', number: 2, text: 'A newer text.' });
  const base = view({ proposals: read([proposal(plain)]), details: [detail(plain, 5)] });
  const AGAIN = 'The rule is being read again';
  for (const [of, results, stays, during] of [
    [plain, () => [result(plain, 'approve', 9, { is: 'lost' })], 'Studio does not know if your answer arrived', AGAIN],
    [newer, () => [result(plain, 'approve', 9, refused('newer-version', { next: { kind: 'proposal', id: newer.id } }))], 'There is a newer version of this rule', AGAIN],
    [plain, null, null, 'The rest is being read'],
  ]) {
    await openScreen(gallery, { view: base }, async (page) => {
      await openTile(page, plain.text);
      const heardBefore = async () => (await screenHelpers.announced(page)).filter((each) => each.includes(during)).length;
      const data = { ...base, results: results?.() ?? [] };
      if (results !== null) await press(page, 'Approve');
      await supply(page, { view: { ...data, details: results === null ? [detail(plain, 8, 'unread')] : base.details } });
      for (const order of [20, 21]) {
        const before = await heardBefore();
        assertSilent((await look(page)).text, 'before', during);
        await press(page, 'Read it again');
        const now = await look(page);
        assertSays(now.text, 'after "Read it again"', during, ...(stays === null ? [] : [stays]));
        assert.deepEqual(now.actions, []);
        await page.waitForFunction(([words, number]) => globalThis.rulesSaid.filter((each) => each.includes(words)).length > number, [during, before], { timeout: 4000 }).catch(() => {});
        assert.equal(await heardBefore(), before + 1, `"${during}" is announced`);
        await supply(page, { view: { ...data, details: [...base.details.filter(({ id }) => id !== of.id), detail(of, order, 'unread')] } });
        const failed = await look(page);
        assert.deepEqual(failed.actions, ['Read it again'], 'it failed again: the action is back');
        assertSays(failed.text, 'it failed again', 'The details could not be read', ...(stays === null ? [] : [stays]));
        assertSilent(failed.text, 'it failed again', during);
      }
    });
  }
});

test('"Read it again" fails after a loss, in an approved rule and in the question: the sentence of the result stays, and the failure is said and announced', async () => {
  const LOST = 'Studio does not know if your answer arrived';
  const FAILED = 'The details could not be read';
  for (const [action, name] of [['stop', 'Stop this rule'], ['give-to-public', 'Give it to public projects']]) {
    const data = rulesView(mine, { results: [result(mine, action, 9, { is: 'lost' })] });
    await openRule(gallery, rulesView(mine), mine, async (page) => {
      await press(page, name);
      await press(page, name);
      await supply(page, { view: data });
      assertSilent((await look(page)).text, 'before', FAILED);
      await press(page, 'Read it again');
      await supply(page, { view: { ...data, details: [ruleDetail(mine, 20, 'unread')] } });
      const now = await look(page);
      assertSays(now.text, action, LOST, FAILED);
      assert.deepEqual(now.actions, ['Read it again']);
      await hears(page, FAILED);
    });
  }
});

test('"Read it again" for a preview that is missing or could not be read: it is being read, and it is announced', async () => {
  const words = 'What the public project gets is being read';
  for (const previews of [[], [preview(own, 6, 'unread')]]) {
    await openScreen(gallery, { view: waitingView({}, previews) }, async (page) => {
      await openTile(page, own.text);
      await press(page, 'Read it again');
      const now = await look(page);
      assertSays(now.text, 'row 14', words);
      assertSilent(now.text, 'row 14', 'could not be read', 'is not here yet');
      assert.deepEqual(now.actions, ['Reject']);
      await hears(page, words);
      await supply(page, { view: waitingView({}, previews) });
      assertSays((await look(page)).text, 'the same data again', words);
      await supply(page, { view: waitingView({}, [preview(own, 20, 'unread')]) });
      await press(page, 'Read it again');
      assertSays((await look(page)).text, 'a second press', words);
      await page.waitForFunction((wanted) => globalThis.rulesSaid.filter((each) => each.includes(wanted)).length > 1, words, { timeout: 4000 }).catch(() => {});
      assert.equal((await screenHelpers.announced(page)).filter((each) => each.includes(words)).length, 2, 'the second press is announced too');
    });
  }
});

// ---- what public projects lose with a yes (FR-040) ----

const LOSES = 'Public projects lose a rule with your yes';
const gets = (id, project) => approved({ id, rule: id, text: `Rule ${id}.`, project, appliesToPublicProject: true, publicApproval: PUBLIC_YES });
const ends = (...all) => ({ ends: all.map((of) => ({ id: of.id, version: of, waiting: null })) });
const everyone = gets('v-everyone', null);
const starter = gets('v-starter', { ...STARTER_KIT });
const same = gets('v-same', { ...DOCS_SITE });
const AFTER = {
  covered: 'Only the project of this rule gets the new one with your yes. The others lose the old one.',
  later: 'They get the new one only after a separate yes.',
  laterForOne: 'Only the project of this rule gets the new one, after a separate yes.',
};
const OTHERS = 'The others lose the old one.';
const otherWhere = approved({ id: 'v-old', rule: own.rule, text: 'The text before.' });
for (const [what, of, content, says, others] of [
  ['the yes covers its project, and a rule for all ends', own, ends(everyone), 'covered', true],
  ['for all projects', publicVersion({ project: null }), ends(everyone, starter), 'later', false],
  ['for one public project without the statement, and a rule for all ends', own, { inForce: otherWhere, ...ends(everyone) }, 'laterForOne', true],
  ['the same, and the version in force is for all', own, { inForce: { ...everyone, rule: own.rule } }, 'laterForOne', true],
  ['the same, and a rule for another project ends', own, { inForce: otherWhere, ...ends(starter) }, 'laterForOne', true],
  ['the same, and a rule for this project ends', own, { inForce: otherWhere, ...ends(same) }, 'laterForOne', false],
  ['it applies to no public project', version(), ends(everyone), null, false],
]) {
  test(`what public projects get instead of what they lose: ${what}`, async () => {
    const data = view({ proposals: read([proposal(of)]), details: [detail(of, 5, content)], previews: [preview(of, 6)] });
    await openScreen(gallery, { view: data }, async (page) => {
      await openTile(page, of.text);
      const lost = (await look(page)).text.split(LOSES)[1];
      assert.ok(lost !== undefined, 'something is lost');
      for (const [each, sentence] of Object.entries(AFTER)) assert.equal(lost.includes(sentence), each === says, `"${sentence}": ${lost}`);
      assert.equal(lost.includes(OTHERS), others, `"${OTHERS}": ${lost}`);
    });
  });
}

test('row 7: a rule that was already answered does not say what a yes would take away', async () => {
  const data = view({ proposals: read([proposal(own)]), details: [detail(own, 5, ends(everyone))], previews: [preview(own, 6)] });
  await openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, own.text);
    assertSays((await look(page)).text, 'before the answer', LOSES);
    for (const [order, state, yes] of [[12, 'in-force', true], [13, 'rejected', false]]) {
      await supply(page, { view: { ...data, details: [detail({ ...own, state, answer: { ...EVE, yes } }, order, ends(everyone))] } });
      const { text } = await look(page);
      assertSays(text, state, 'This rule was already answered');
      assertSilent(text, state, 'Your yes', 'with your yes', 'lose the old one', 'Studio asks you about');
    }
  });
});

/** Every sentence and heading of the modal that speaks of a yes that can still come, or of what it does. */
const TO_COME = [
  'After your yes',
  'after your yes',
  'That rule stays when you say yes, so both would count.',
  'Your yes ends these rules',
  'This version waits there. It goes away too',
  'That rule stays.',
  'It can appear there later without another yes.',
  'Public projects do not get this rule with your yes.',
  'Studio asks you about',
  'Until then no project gets the rule.',
  LOSES,
  'Public projects get this rule now:',
  ...Object.values(AFTER),
  OTHERS,
  'a rule that your yes touches',
  'so you cannot approve',
  'You can approve it without the public project.',
];
const others = {
  ends: [{ id: everyone.id, version: everyone, waiting: { id: 'v-everyone-2', version: approved({ id: 'v-everyone-2', state: 'waiting', text: 'The newer one of those.' }) } }],
  clashes: [{ other: approved({ id: 'v-clash', rule: 'r-clash', text: 'Dates are numbers only.' }) }],
  partly: [{ part: 'a part', other: approved({ id: 'v-part', rule: 'r-part', text: 'Dates and times.' }) }],
};
const leavesOut = [variant(own, { leftOut: [{ link: { kind: 'needs', rule: 'r-language', version: 'v-language-1', part: null }, canAppear: true }] })];
for (const [what, of, content, before] of [
  ['with the public statement', own, { ...others, inForce: approved({ id: 'v-old', rule: own.rule, project: { ...DOCS_SITE }, appliesToPublicProject: true, text: 'The text before.', priority: 'P0' }) }, ['After your yes', 'It can appear there later without another yes.', AFTER.covered]],
  ['for one public project with a separate yes', own, { ...others, inForce: otherWhere }, ['After your yes', 'Studio asks you about it next.']],
  ['for all projects', publicVersion({ project: null }), others, ['Studio asks you about them next.', AFTER.later]],
]) {
  test(`rows 7 and 8, ${what}: no word about a yes that can still come, or about what it would do`, async () => {
    const base = view({ proposals: read([proposal(of)]), details: [detail(of, 5, content)], previews: [preview(of, 6, of === own ? leavesOut : [variant(of)])] });
    await openScreen(gallery, { view: base }, async (page) => {
      await openTile(page, of.text);
      const open = (await look(page)).text;
      assertSays(open, 'before the answer', 'That rule stays when you say yes, so both would count.', 'Your yes ends these rules', 'It goes away too', 'That rule stays.', LOSES, ...before);
      // The names of the facts are not in the text.
      const names = page.locator('studio-rules-screen ocelle-dialog ocelle-fact[label*="your yes"]');
      assert.equal((await names.count()) > 0, content.inForce !== undefined, 'before the answer: the facts that are other ones after the yes');
      const answered = (state, yes) => detail({ ...of, state, answer: { ...EVE, yes } }, 12 + Number(yes), content);
      for (const [where, more, said] of [
        ['row 7, a no', { details: [answered('rejected', false)] }, 'This rule was already answered'],
        ['row 7, a yes', { details: [answered('in-force', true)] }, 'This rule was already answered'],
        ['row 8, gone', { details: [detail(of, 14, 'gone')] }, 'This rule no longer waits for you'],
      ]) {
        await supply(page, { view: { ...base, ...more } });
        const { text, actions } = await look(page);
        assertSays(text, where, said, of.text);
        assertSilent(text, where, ...TO_COME);
        assert.doesNotMatch(text, /\byes\b/i, where);
        assert.equal(await names.count(), 0, `${where}: a fact for the time after the yes`);
        assert.deepEqual(actions, [], where);
      }
    });
    // The refusal says that it was answered; the details are still those of a waiting rule.
    await openScreen(gallery, { view: base }, async (page) => {
      await openTile(page, of.text);
      await press(page, 'Approve');
      await supply(page, { view: { ...base, results: [result(of, 'approve', 9, refused('answered', { answer: EVE }))] } });
      const { text } = await look(page);
      assertSays(text, 'row 7, a refusal', BY_EVE);
      assertSilent(text, 'row 7, a refusal', ...TO_COME);
      assert.doesNotMatch(text, /\byes\b/i, 'row 7, a refusal');
    });
  });
}

test('the warning about a hidden character names no answer of a refusal that is not shown', async () => {
  const WARNING = 'This rule has a character you cannot see';
  const plain = version();
  const base = view({ proposals: read([proposal(plain)]), details: [detail(plain, 5)] });
  await openScreen(gallery, { view: base }, async (page) => {
    await openTile(page, plain.text);
    await press(page, 'Approve');
    const data = { ...base, results: [result(plain, 'approve', 9, refused('answered', { answer: { ...EVE, by: 'A\u202Eda' } }))] };
    await supply(page, { view: data });
    assertSays((await look(page)).text, 'the refusal is shown', WARNING);
    for (const [where, next] of [
      ['row 3', { status: 'offline' }],
      ['row 2', { status: 'signed-out' }],
      ['row 7 by the details', { status: 'ready', view: { ...data, details: [detail({ ...plain, state: 'in-force', answer: EVE }, 12)] } }],
    ]) {
      await supply(page, next);
      assertSilent((await look(page)).text, where, WARNING);
    }
    assertSays((await look(page)).text, 'row 7 by the details', BY_EVE);
  });
});

test('the own project is private or not known: nothing says that anybody gets the new one later', async () => {
  for (const flag of [false, null]) {
    const data = view({ projects: projects({ [DOCS_SITE.id]: flag }), proposals: read([proposal(own)]), details: [detail(own, 5, ends(everyone))], previews: [preview(own, 6)] });
    await openScreen(gallery, { view: data }, async (page) => {
      await openTile(page, own.text);
      const { text } = await look(page);
      assertSays(text, `${flag}`, LOSES, 'Rule v-everyone.');
      assertSilent(text, `${flag}`, ...Object.values(AFTER), OTHERS);
    });
  }
});

test('while the preview is not there, the losses are those of the yes that needs it; after "separate-yes" those of the other yes', async () => {
  const own_ = ends(same, starter);
  const lostIn = async (page) => ((await look(page)).text.split(LOSES)[1] ?? '').split('Read it again')[0];
  for (const [state, [previews]] of Object.entries(PREVIEWS)) {
    await openScreen(gallery, { view: waitingView(own_, previews()) }, async (page) => {
      await openTile(page, own.text);
      const lost = await lostIn(page);
      assertSays(lost, state, 'Rule v-starter.', AFTER.covered);
      assertSilent(lost, state, 'Rule v-same.', AFTER.later, AFTER.laterForOne);
    });
    await rejected('separate-yes', own_, previews(), async (page) => {
      const lost = await lostIn(page);
      assertSays(lost, `${state}, after "separate-yes"`, 'Rule v-starter.', 'Rule v-same.', AFTER.laterForOne, OTHERS);
      assertSilent(lost, `${state}, after "separate-yes"`, AFTER.covered, AFTER.later);
      const { text } = await look(page);
      assertSays(text, state, 'Studio asks you about it next.');
      assertSilent(text, state, 'everyone can read the rule there');
    });
    // The version in force is only for this project, which this yes covers.
    await openScreen(gallery, { view: waitingView({ inForce: { ...same, rule: own.rule } }, previews()) }, async (page) => {
      await openTile(page, own.text);
      assertSilent((await look(page)).text, state, LOSES);
    });
  }
});

test('the statement counts the projects that the preview names, not the own one if it is not among them', async () => {
  const content = [variant(own, { projects: [{ id: STARTER_KIT.id, name: STARTER_KIT.name }] })];
  await openScreen(gallery, { view: waitingView({}, [preview(own, 6, content)]) }, async (page) => {
    await openTile(page, own.text);
    const { text } = await look(page);
    assertSays(text, 'one project', 'The project is public, so everyone can read the rule there.', 'starter-kit');
    assertSilent(text, 'one project', 'These projects are public');
  });
});

// ---- a hidden character in a part that is not shown ----

const ELSEWHERE = 'It is in a part that is not shown here.';
const MARKED = 'A mark shows where.';
test('of another rule only the text is shown: a hidden character elsewhere is named without a mark, one in the text with it', async () => {
  const plain = version();
  const other = (over) => approved({ id: 'v-other', rule: 'r-other', text: 'The other rule.', ...over });
  const HIDDEN = [[{ reason: 'Because\u200B of this.' }, 'why', ELSEWHERE, MARKED], [{ text: 'The other\u200B rule.' }, 'the rule', MARKED, ELSEWHERE]];
  const places = {
    'a rule that ends': (of) => ends(of),
    'a version that waits there': (of) => ({ ends: [{ id: 'v-ends', version: approved({ id: 'v-ends', rule: 'r-ends' }), waiting: { id: of.id, version: of } }] }),
    'a rule that clashes': (of) => ({ clashes: [{ other: of }] }),
    'a rule that is replaced in part': (of) => ({ partly: [{ part: 'A part.', other: of }] }),
  };
  const check = (text, where, [, field, says, not]) => {
    assertSays(text, where, `Look at: ${field}. ${says}`);
    assertSilent(text, where, not);
  };
  for (const row of HIDDEN) {
    for (const [where, content] of Object.entries(places)) {
      const data = view({ proposals: read([proposal(plain)]), details: [detail(plain, 5, content(other(row[0])))] });
      await openScreen(gallery, { view: data }, async (page) => {
        await openTile(page, plain.text);
        check((await look(page)).text, where, row);
      });
    }
    const waiting = { id: 'v-dates-3', version: publicVersion({ id: 'v-dates-3', ...row[0] }) };
    await openRule(gallery, rulesView(mine, { details: [ruleDetail(mine, 5, { waiting })] }), mine, async (page) => {
      check((await look(page)).text, 'the approved rule', row);
      await press(page, 'Stop this rule');
      check((await look(page)).text, '"Stop this rule?"', row);
    });
  }
});

