// What the question about public projects says in each row (specs/030 data-model.md): its first line, its title, its words and
// its closing button; row 8 of an approved rule too, and a lost approval that was stored. The sentences are written here from the text of data-model.md, not taken from the code.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { sentEvents, startGallery } from '../support/gallery.mjs';
import * as dataHelpers from '../support/data.mjs';
import { DOCS_SITE, WEBSHOP, approved, detail, preview, projects, proposal, publicVersion, read, result, variant, view } from '../support/data.mjs';
import * as screenHelpers from '../support/screen.mjs';
import { atRest, focused, hears, modal, openScreen } from '../support/screen.mjs';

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

const assertSays = (text, where, ...parts) => {
  for (const part of parts) assert.ok(text.includes(part), `${where}: "${part}" is not there; there is: ${text}`);
};
const assertSilent = (text, where, ...parts) => {
  for (const part of parts) assert.ok(!text.includes(part), `${where}: "${part}" is there: ${text}`);
};
/** The words of the open modal, with its first line, title and actions. */
const look = async (page) => {
  const open = await modal(page);
  assert.ok(open !== null, 'a modal is open');
  const line = await page.locator('studio-rules-screen ocelle-dialog [data-start]').first().textContent();
  return { ...open, line: line.replace(/\s+/g, ' ').trim() };
};

const mine = approved({ id: 'v-dates-2', rule: 'r-dates', number: 2, text: publicVersion().text, project: { ...DOCS_SITE }, appliesToPublicProject: true });
const forAll = approved({ appliesToPublicProject: true });
const rulesView = (of, more = {}) => view({ rules: read([of]), details: [ruleDetail(of, 5)], previews: [preview(of, 6)], ...more });

// ---- row 8 of an approved rule and of the question ----

const newerRule = { ...mine, id: 'v-dates-3', number: 3, text: 'Dates are written out.' };
const GONE = {
  newer: ['A newer version of this rule counts now', 'It is in the tab "Approved".'],
  rule: ['This rule does not count any more'],
  version: ['This version does not count any more'],
};
const STOPPED_BY = 'Studio cannot tell if it was your answer that stopped it.';
const ARRIVED = 'Studio cannot tell if your answer arrived.';
const HOW = 'Studio cannot tell how it was answered.';

test('an approved rule that is gone: a newer version, a stopped rule, and a list that says nothing', async () => {
  for (const presses of [[], ['Stop this rule', 'Stop this rule'], ['Give it to public projects', 'Give it to public projects']]) {
    const isPublic = presses[0] === 'Give it to public projects';
    await openRule(gallery, rulesView(mine), mine, async (page) => {
      for (const each of presses) await press(page, each);
      const results = presses.length === 0 ? [] : [result(mine, isPublic ? 'give-to-public' : 'stop', 9, { is: 'lost' })];
      await supply(page, { view: rulesView(mine, { results }) });
      for (const [which, rules] of [['rule', read([forAll])], ['newer', read([newerRule])], ['rule', read([])], ['version', { state: 'unread' }], ['version', { state: 'reading' }]]) {
        await supply(page, { view: rulesView(mine, { rules, results, details: [ruleDetail(mine, 12, 'gone')] }) });
        const { text, actions } = await look(page);
        const where = `${JSON.stringify(rules).slice(0, 40)} after ${presses}`;
        for (const [other, sentences] of Object.entries(GONE)) {
          if (other === which) assertSays(text, where, ...sentences);
          else assertSilent(text, where, ...sentences);
        }
        assert.equal(text.includes(STOPPED_BY), !isPublic && presses.length > 0 && which !== 'newer', `${where}: ${text}`);
        assert.equal(text.includes(ARRIVED), isPublic, `${where}: ${text}`);
        assertSilent(text, where, HOW, 'no longer waits', 'Studio does not know if your answer arrived');
        assert.deepEqual(actions, []);
      }
    });
  }
});

test('an approved rule that is gone, and the list is from before that: only this version is said not to count, or a newer one to count', async () => {
  await openRule(gallery, rulesView(mine), mine, async (page) => {
    for (const [which, items] of [['version', [forAll]], ['version', []], ['newer', [newerRule]]]) {
      await supply(page, { view: rulesView(mine, { rules: { state: 'out-of-date', items }, details: [ruleDetail(mine, 12, 'gone')] }) });
      const { text } = await look(page);
      for (const [other, sentences] of Object.entries(GONE)) {
        if (other === which) assertSays(text, which, ...sentences);
        else assertSilent(text, which, ...sentences);
      }
    }
  });
});

// ---- the preview is asked for ----

test('"Give it to public projects" before the host says anything: one event, and no word about a failure', async () => {
  for (const previews of [[], [preview(mine, 3, 'unread')]]) {
    await openRule(gallery, rulesView(mine, { previews }), mine, async (page) => {
      const before = (await sentEvents(page)).length;
      await press(page, 'Give it to public projects');
      const now = await look(page);
      assertSays(now.text, 'row 14', 'What public projects get is being read');
      assertSilent(now.text, 'row 14', 'could not be read', 'is not here yet');
      assert.deepEqual(now.actions, ['Not now']);
      assert.deepEqual((await sentEvents(page)).slice(before).map(({ name }) => name), ['studio-rule-read-public-preview']);
    });
  }
});

// ---- the question about public projects: its first line, its title and its words ----

/** What "no-proof" says at the question, where the yes is offered again. */
const NO_PROOF = ['Nothing was sent to your agents', 'Your answer did not count. You can answer again.'];

const QUESTION = { one: 'Give this rule to the public project?', all: 'Give this rule to public projects too?' };
const WHO = { one: 'No project gets the rule yet.', all: 'Your private projects follow it already.' };
const NAMES = { one: 'Rule for docs-site', all: 'Rule for all projects' };
const TITLE = 'Public projects';
const YOU = 'You approved it.';
const CLOSES = { one: 'Not now', all: 'Private projects only' };
/** Who has the rule, in all words that the first line has for it. */
const HAS = [...Object.values(WHO), 'gets it already', 'get it already', 'needs a yes for it'];

/** The question about `mine` or `forAll`, from the approved rule or right after an approval, with preview 6. */
async function asks(which, isAfter, use, { flags = {}, content } = {}) {
  const of = which === 'one' ? mine : forAll;
  const base = rulesView(of, { projects: projects(flags), previews: [preview(of, 6, content)] });
  if (!isAfter) {
    return openRule(gallery, base, of, async (page) => {
      await press(page, 'Give it to public projects');
      return use(page, of, base);
    });
  }
  // The version in force was for another reach, so the approval did not cover public projects.
  const waits = { ...of, state: 'waiting', answer: null };
  const inForce = approved({ id: 'v-old', rule: of.rule, text: 'The text before.' });
  const data = view({ proposals: read([proposal(waits, true)]), details: [detail(waits, 5, { inForce })] });
  return openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, of.text);
    await press(page, 'Approve');
    const next = { ...base, details: [], results: [result(waits, 'approve', 9, { is: 'stored', version: of })] };
    await supply(page, { view: next });
    return use(page, of, next);
  });
}

for (const which of ['one', 'all']) {
  for (const isAfter of [false, true]) {
    test(`the question about public projects for ${which === 'one' ? 'one project' : 'all projects'}${isAfter ? ' after an approval' : ''}: the first line, the title and the closing button of each row`, async () => {
      const check = async (page, row, line, title, isAsked) => {
        const now = await look(page);
        assert.equal(now.line, `${isAfter ? `${YOU} ` : ''}${line}`, `row ${row}: the first line`);
        assert.equal(now.title, title, `row ${row}: the title`);
        assert.equal(now.actions.includes(CLOSES[which]), isAsked, `row ${row}: "${CLOSES[which]}"`);
        if (!isAsked && row !== '10a') assertSilent(now.line, `row ${row}`, ...HAS);
        return now;
      };
      const asked = (page, row) => check(page, row, WHO[which], QUESTION[which], true);
      const named = (page, row) => check(page, row, NAMES[which], TITLE, false);
      await asks(which, isAfter, async (page, of, data) => {
        let now = await asked(page, 15);
        assertSilent(now.text, 'row 15', 'gets it already', 'get this rule already');
        for (const content of ['reading', 'unread']) {
          await supply(page, { view: { ...data, previews: [preview(of, 10, content)] } });
          await asked(page, `14, ${content}`);
        }
        const news = (order, content) => supply(page, { view: { ...data, details: [ruleDetail(of, order, content)] } });
        await news(12, 'reading');
        await asked(page, 9);
        await news(12, 'unread');
        await asked(page, 10);
        await news(13, { version: { ...of, publicApproval: PUBLIC_YES } });
        now = await check(page, '10a', which === 'one' ? 'The public project gets it already.' : 'Public projects get it already.', TITLE, false);
        assertSays(now.text, 'row 10a', 'Public projects get this rule already', 'Approved for them by Ada, 4 December, 10:00.', of.text);
        assertSilent(now.text, 'row 10a', 'What public projects get', 'These projects get this', 'Anyone can read');
        assert.deepEqual(now.actions, []);
        await news(14, { version: { ...of, reason: 'Another one.' } });
        if ((await look(page)).text.includes('This rule has changed')) {
          await asked(page, 11);
          await press(page, 'Go on with the new state');
        }
        // It is not in force: nobody can say who has it, and no yes can come.
        await news(15, { version: { ...of, state: 'paused' } });
        now = await check(page, 11, NAMES[which], TITLE, true);
        assertSilent(now.text, 'row 11, not in force', 'What public projects get', ...HAS);
        await press(page, 'Go on with the new state');
        now = await named(page, 12);
        assertSays(now.text, 'row 12', 'Studio does not know the state of this rule', 'paused');
        await news(16, 'gone');
        await named(page, 8);
        await supply(page, { status: 'offline' });
        await named(page, 3);
        await supply(page, { status: 'signed-out' });
        await named(page, 2);
      });
      await asks(which, isAfter, async (page, of, data) => {
        await press(page, 'Give it to public projects');
        await named(page, 1);
        // One result after the other, each with a greater number.
        for (const [index, [row, outcome]] of [
          [1, { is: 'proof' }],
          [4, { is: 'lost' }],
          [5, refused('record-changed')],
          [6, refused('rule-ended')],
          [7, refused('answered', { answer: EVE })],
        ].entries()) {
          await supply(page, { view: { ...data, results: [...data.results, result(of, 'give-to-public', 12 + index, outcome)] } });
          await named(page, row);
        }
        await supply(page, { view: { ...data, results: [...data.results, result(of, 'give-to-public', 20, { is: 'no-proof' })] } });
        assertSays((await asked(page, 15)).text, 'row 15', ...NO_PROOF);
      });
    });
  }
}

test('the question for one project whose flag is private or not known: what is said, and no yes', async () => {
  const PRIVATE = 'The project gets it already.';
  for (const isAfter of [false, true]) {
    const line = (words) => `${isAfter ? `${YOU} ` : ''}${words}`;
    const isPrivate = async (page) => {
      const now = await look(page);
      assert.deepEqual([now.line, now.title, now.actions], [line(PRIVATE), TITLE, []]);
      assertSays(now.text, 'row 10a', 'The project is private', mine.text);
      assertSilent(now.text, 'row 10a', 'These would get this', 'a public project', 'What public projects get', 'This rule has changed');
    };
    const isUnknown = async (page) => {
      const now = await look(page);
      assert.deepEqual([now.line, now.title, now.actions], [line(NAMES.one), TITLE, []]);
      assertSays(now.text, 'row 11a', 'Studio does not know this project any more', mine.text);
      assertSilent(now.text, 'row 11a', 'What public projects get', ...HAS);
    };
    await asks('one', isAfter, async (page, of, data) => {
      const flag = (value) => supply(page, { view: { ...data, projects: projects({ [DOCS_SITE.id]: value }) } });
      await flag(false);
      await isPrivate(page);
      await flag(true);
      assert.equal((await look(page)).title, QUESTION.one, 'the question is back');
      await flag(null);
      const now = await look(page);
      assertSays(now.text, 'row 11', 'This rule has changed', 'docs-site is not in the list of projects any more.', mine.text);
      assertSilent(now.text, 'row 11', 'What public projects get', 'These projects get this', 'Anyone can read', ...HAS);
      assert.deepEqual([now.line, now.title, now.actions], [line(NAMES.one), TITLE, ['Go on with the new state', 'Not now']]);
      await press(page, 'Go on with the new state');
      await isUnknown(page);
    });
    await asks('one', isAfter, isPrivate, { flags: { [DOCS_SITE.id]: false } });
    await asks('one', isAfter, isUnknown, { flags: { [DOCS_SITE.id]: null } });
  }
});

test('the question for all projects, and the version applies to no public project now: nobody needs this yes', async () => {
  for (const isAfter of [false, true]) {
    await asks('all', isAfter, async (page, of, data) => {
      await supply(page, { view: { ...data, details: [ruleDetail({ ...of, appliesToPublicProject: false }, 12)] } });
      const now = await look(page);
      assert.deepEqual([now.line, now.title, now.actions], [`${isAfter ? `${YOU} ` : ''}No public project needs a yes for it.`, TITLE, []]);
      assertSays(now.text, 'row 10a', 'No public project needs this yes', of.text);
      assertSilent(now.text, 'row 10a', 'get this rule already', 'The project is private');
    });
  }
});

test('row 10a, and the version is not in force: no public project needs this yes, and nothing says that a project has the rule', async () => {
  const NOBODY = 'No public project needs a yes for it.';
  const none = { appliesToPublicProject: false };
  for (const which of ['one', 'all']) {
    await asks(which, true, async (page, of, data) => {
      const ended = [
        ['applies to none', { state: 'ended', ...none }],
        ['applies to none, with the approval for public projects', { state: 'ended', ...none, publicApproval: PUBLIC_YES }],
        ...(which === 'one' ? [['private', { state: 'ended' }, false], ['private, with the approval for public projects', { state: 'ended', publicApproval: PUBLIC_YES }, false]] : []),
      ];
      for (const [index, [where, over, flag = true]] of ended.entries()) {
        await supply(page, { view: { ...data, projects: projects({ [DOCS_SITE.id]: flag }), details: [ruleDetail({ ...of, ...over }, 12 + index)] } });
        const now = await look(page);
        assert.deepEqual([now.line, now.title, now.actions], [`${YOU} ${NOBODY}`, TITLE, []], `${which}, ${where}`);
        assertSays(now.text, `${which}, ${where}`, 'No public project needs this yes', of.text);
        assertSilent(now.text, `${which}, ${where}`, 'gets it already', 'get it already', 'get this rule already', 'gets this rule', 'Approved for them by', 'The project is private');
      }
      // In force again: for one project it is said that this one has it.
      await supply(page, { view: { ...data, details: [ruleDetail({ ...of, ...none }, 20)] } });
      assertSays((await look(page)).text, `${which}, in force`, which === 'one' ? 'It gets this rule without a yes of its own.' : 'No public project needs this yes');
    });
  }
});

test('the preview after an approval that is not there yet, or that goes away: no word about a failure', async () => {
  await asks('all', true, async (page, of, data) => {
    await supply(page, { view: { ...data, previews: [preview(of, 12, 'unread')] } });
    assertSays((await look(page)).text, 'unread', 'What public projects get could not be read');
    await supply(page, { view: { ...data, previews: [] } });
    const now = await look(page);
    assertSays(now.text, 'gone away', 'What public projects get is not here yet');
    assertSilent(now.text, 'gone away', 'could not be read', 'is being read');
    assert.deepEqual(now.actions, ['Read it again', 'Private projects only']);
  });
  const waits = { ...forAll, state: 'waiting', answer: null };
  const data = view({ proposals: read([proposal(waits)]), details: [detail(waits, 5)] });
  await openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, waits.text);
    await press(page, 'Approve');
    await supply(page, { view: { ...data, proposals: read([]), rules: read([forAll]), results: [result(waits, 'approve', 9, { is: 'stored', version: forAll })] } });
    const now = await look(page);
    assertSays(now.text, 'missing', 'What public projects get is not here yet');
    assertSilent(now.text, 'missing', 'could not be read', 'is being read');
    assert.deepEqual(now.actions, ['Read it again', 'Private projects only']);
  });
});

test('a hidden character in what the question names: its mark, and a warning before the text (FR-009)', async () => {
  const WARNING = 'This rule has a character you cannot see';
  const of = { ...mine, project: { ...DOCS_SITE, name: 'docs\u200B-site' } };
  await openRule(gallery, rulesView(of), of, async (page) => {
    await press(page, 'Give it to public projects');
    await press(page, 'Give it to public projects');
    assertSays((await look(page)).text, 'row 1', WARNING, 'the project');
  });
  // In row 11a nothing else on the screen has the name.
  await openRule(gallery, rulesView(of, { projects: projects({ [DOCS_SITE.id]: null }) }), of, async (page) => {
    await press(page, 'Give it to public projects');
    assertSays((await look(page)).text, 'row 11a', 'Studio does not know this project any more', WARNING, 'the project');
  });
  await openRule(gallery, rulesView(mine), mine, async (page) => {
    await press(page, 'Give it to public projects');
    await supply(page, { view: rulesView(mine, { details: [ruleDetail({ ...mine, publicApproval: { ...PUBLIC_YES, by: 'A\u202Eda' } }, 12)] }) });
    const { text } = await look(page);
    assertSays(text, 'row 10a', WARNING, 'who approved it for public projects');
    assert.ok(text.indexOf(WARNING) < text.indexOf('Approved for them by'), text);
  });
});

// ---- what public projects lost with the approval before (US4-4) ----

const STAY = {
  all: 'If you do not give it to them, public projects stay without the rule they lost.',
  one: 'If you do not give it to the project, it stays without the rule. Your yes gives it only to this project: other public projects that lost a rule stay without it either way.',
  over: 'Public projects stay without the rule they lost.',
  others: 'Other public projects that lost a rule stay without it.',
};
test('public projects lost a rule with the approval: what is said at the closing button, and when the question is over', async () => {
  for (const which of ['one', 'all']) {
    const of = which === 'one' ? mine : forAll;
    const waits = { ...of, state: 'waiting', answer: null };
    const inForce = approved({ id: 'v-old', rule: of.rule, text: 'The text before.', appliesToPublicProject: true, publicApproval: PUBLIC_YES });
    const data = view({ proposals: read([proposal(waits, true)]), details: [detail(waits, 5, { inForce })] });
    await openScreen(gallery, { view: data }, async (page) => {
      await openTile(page, of.text);
      await press(page, 'Approve');
      const next = rulesView(of, { details: [], results: [result(waits, 'approve', 9, { is: 'stored', version: of })] });
      const only = async (name, where) => {
        const { text } = await look(page);
        for (const [each, sentence] of Object.entries(STAY)) assert.equal(text.includes(sentence), each === name, `${where}: "${sentence}": ${text}`);
        assert.equal(text.includes('stay without'), name !== null, `${where}: ${text}`);
      };
      await supply(page, { view: next });
      await only(which, 'row 15');
      await supply(page, { view: { ...next, details: [ruleDetail({ ...of, publicApproval: PUBLIC_YES }, 12)] } });
      await only(which === 'one' ? 'others' : null, 'row 10a, given');
      await supply(page, { view: { ...next, details: [ruleDetail({ ...of, appliesToPublicProject: false }, 13)] } });
      await only(which === 'one' ? 'others' : 'over', 'row 10a, no public project');
      await supply(page, { view: { ...next, details: [ruleDetail({ ...of, publicApproval: PUBLIC_YES }, 14)] } });
      if (which === 'one') {
        // The project is private now and can have the new rule: only the others are left without one.
        await supply(page, { view: { ...next, details: [ruleDetail(of, 15)], projects: projects({ [DOCS_SITE.id]: false }) } });
        await only('others', 'row 10a, private');
      }
      await supply(page, { view: { ...next, details: [ruleDetail(of, 15)] } });
      if ((await look(page)).text.includes('This rule has changed')) await press(page, 'Go on with the new state');
      if (which === 'one') {
        await supply(page, { view: { ...next, details: [ruleDetail(of, 15)], projects: projects({ [DOCS_SITE.id]: null }) } });
        // Row 11a follows, so no yes can come.
        await only('others', 'row 11');
        await press(page, 'Go on with the new state');
        await only('others', 'row 11a');
        return;
      }
      await press(page, 'Give it to public projects');
      await only(null, 'row 1: the yes is out');
      await supply(page, { view: { ...next, results: [...next.results, result(of, 'give-to-public', 20, { is: 'no-proof' })], details: [ruleDetail({ ...of, state: 'ended' }, 21)] } });
      assertSilent((await look(page)).text, 'row 11, not in force', STAY.all, STAY.one);
    });
  }
});

// ---- a lost approval that was stored (US3-4, FR-037) ----

const SAVED = {
  one: `${BY_EVE} No project gets it yet, because the project is public. It can be given to it in the tab "Approved".`,
  all: `${BY_EVE} Public projects do not get it yet. It can be given to them in the tab "Approved".`,
};
const above = (page) => page.locator('studio-rules-screen ocelle-notice:visible').allTextContents().then((all) => all.map((each) => each.replace(/\s+/g, ' ').trim()));
/** An approval was lost. `isClosed`: after its modal was closed. Then the details show that Eve approved it. */
const lostAndStored = (which, isClosed, use) => {
  const of = which === 'one' ? mine : forAll;
  const waits = { ...of, state: 'waiting', answer: null };
  const inForce = approved({ id: 'v-old', rule: of.rule, text: 'The text before.' });
  const data = view({ proposals: read([proposal(waits, true)]), details: [detail(waits, 5, { inForce })] });
  return openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, of.text);
    await press(page, 'Approve');
    if (isClosed) await page.keyboard.press('Escape');
    await atRest(page);
    const lost = { ...data, results: [result(waits, 'approve', 9, { is: 'lost' })] };
    await supply(page, { view: lost });
    if (!isClosed) await press(page, 'Read it again');
    const now = { ...of, answer: EVE };
    const next = { ...lost, proposals: read([]), rules: read([now]), details: [detail(now, 12)] };
    const before = (await sentEvents(page)).length;
    await supply(page, { view: next });
    assert.equal((await sentEvents(page)).length, before, 'nothing is sent by itself');
    return use(page, now, next);
  });
};

test('a lost approval was stored: the question follows, names who approved it, has the focus, and its message comes when it closes', async () => {
  for (const which of ['one', 'all']) {
    await lostAndStored(which, false, async (page) => {
      const now = await look(page);
      assert.deepEqual([now.title, now.line], [QUESTION[which], `${BY_EVE} ${WHO[which]}`]);
      assertSilent(now.text, 'the question', YOU, 'was already answered', 'Studio does not know if your answer arrived');
      assert.deepEqual(now.actions, ['Read it again', CLOSES[which]]);
      const { start, inDialog } = await focused(page);
      assert.deepEqual([start, inDialog], [true, true]);
      await hears(page, 'What public projects get is not here yet');
      await press(page, CLOSES[which]);
      const [message = 'no message', ...rest] = await above(page);
      // The question has said the rest.
      assertSays(message, 'the short message', BY_EVE, 'Close this message');
      assertSilent(message, 'the short message', 'yet', 'the tab');
      assert.deepEqual(rest, []);
    });
  }
});

test('the same after closing: a short message takes the place of the one about the loss, and it is announced', async () => {
  for (const which of ['one', 'all']) {
    await lostAndStored(which, true, async (page) => {
      assert.equal(await modal(page), null, 'no modal opens');
      const [message = 'no message', ...rest] = await above(page);
      assertSays(message, 'the short message', SAVED[which], 'Close this message');
      assertSilent(message, 'the short message', 'Studio does not know', 'Open this rule');
      assert.deepEqual(rest, []);
      await hears(page, SAVED[which]);
    });
  }
});

test('a lost approval was stored, and then public projects get it: no message says any more that they do not', async () => {
  await lostAndStored('all', false, async (page, now, next) => {
    await supply(page, { view: { ...next, previews: [preview(now, 13)] } });
    await press(page, 'Give it to public projects');
    const given = { ...now, publicApproval: PUBLIC_YES };
    await supply(page, { view: { ...next, rules: read([given]), results: [...next.results, result(now, 'give-to-public', 15, { is: 'stored', version: given })] } });
    const words = (await above(page)).join(' | ');
    assertSays(words, 'the messages', BY_EVE, 'Approved for public projects.');
    assertSilent(words, 'the messages', 'do not get it yet', 'from now on');
  });
});

test('two rules with the same text, one approved and the other given to public projects: the first still says who does not have it', async () => {
  const waits = { ...forAll, id: 'v-twin', rule: 'r-twin', state: 'waiting', answer: null };
  const stored = { ...waits, state: 'in-force', answer: EVE };
  const data = view({ proposals: read([proposal(waits)]), rules: read([forAll]), details: [detail(waits, 5), ruleDetail(forAll, 6)], previews: [preview(forAll, 7)] });
  await openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, waits.text);
    await press(page, 'Approve');
    await page.keyboard.press('Escape');
    await atRest(page);
    await screenHelpers.showApproved(page);
    await openTile(page, forAll.text);
    await press(page, 'Give it to public projects');
    await press(page, 'Give it to public projects');
    const given = { ...forAll, publicApproval: PUBLIC_YES };
    const results = [result(waits, 'approve', 9, { is: 'stored', version: stored }), result(forAll, 'give-to-public', 10, { is: 'stored', version: given })];
    await supply(page, { view: { ...data, proposals: read([]), rules: read([given, stored]), results } });
    const words = (await above(page)).join(' | ');
    assertSays(words, 'the messages', 'Approved for public projects.', 'Approved. Public projects do not get it yet.');
  });
});

test('a preview with a private project, and the own one becomes private: the question is over, whoever else is in it', async () => {
  const content = [variant(mine, { projects: [DOCS_SITE, WEBSHOP].map(({ id, name }) => ({ id, name })) })];
  await asks('one', false, async (page, of, data) => {
    await supply(page, { view: { ...data, projects: projects({ [DOCS_SITE.id]: false, [WEBSHOP.id]: true }) } });
    const now = await look(page);
    assertSays(now.text, 'row 10a', 'The project is private');
    assert.deepEqual(now.actions, []);
  }, { content });
});
