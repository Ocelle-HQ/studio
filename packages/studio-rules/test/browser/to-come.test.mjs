// What the newest data allow (specs/030 data-model.md): a sentence, a heading or a label speaks of a yes, or of something that
// is still to come, only while that can come. Each modal is taken through its rows with content that would bring up all of
// these sentences, and each message is compared with what the question about public projects said before it. The sentences
// are written here from the text of data-model.md, not taken from the code; the first test finds one that is new.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import * as words from '../../src/defaults/words.ts';
import { startGallery } from '../support/gallery.mjs';
import * as dataHelpers from '../support/data.mjs';
import { DOCS_SITE, STARTER_KIT, approved, detail, preview, projects, proposal, publicVersion, read, result, variant, version, view } from '../support/data.mjs';
import * as screenHelpers from '../support/screen.mjs';
import { modal, openScreen } from '../support/screen.mjs';

// The base of this phase does not have these helpers. They are looked up when a test uses them, not while the file loads.
const refused = (...of) => dataHelpers.refused(...of);
const ruleDetail = (...of) => dataHelpers.ruleDetail(...of);

// These sequences are long, and what they look at are words. So the page is used in the page itself (`screen.mjs`): real keys
// and the pointer have their tests in `focus.test.mjs` and the files of each modal.
const playHere = async (...of) => (await import('../support/screen.mjs')).playHere(...of);
const supply = (page, data) => playHere(page, { data });
const press = (page, name) => playHere(page, { press: name });
const openTile = (page, words_) => playHere(page, { words: words_ });
const closeModal = (page) => playHere(page, { close: true });
const showTab = (page, tab) => playHere(page, { tab });
const openRule = (_, data, of, use) =>
  openScreen(gallery, { view: data }, async (page) => {
    await playHere(page, { tab: 'rules' }, { words: of.text });
    return use(page, data);
  });

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

// ---- the sentences ----

/** Every sentence with one of these words is in one of the two lists below. */
const SPEAKS = /\b(yes|yet|next|later|waits)\b/i;

/** These speak of a yes or of something that is still to come. Where it cannot come, none of them is there. */
const TO_COME = {
  TITLE_WAITING: 'Rule that waits for you',
  AFTER_HEADING: 'After your yes',
  BOTH_COUNT: 'That rule stays when you say yes, so both would count.',
  ENDS_HEADING: 'Your yes ends these rules',
  WAITS_THERE: 'This version waits there. It goes away too:',
  LATER_ONES_GET: 'Public projects you make later get this:',
  CAN_APPEAR: 'It can appear there later without another yes.',
  PUBLIC_LATER: 'Public projects do not get this rule with your yes. Studio asks you about them next.',
  PUBLIC_LATER_ONE: 'The project is public. Studio asks you about it next. Until then no project gets the rule.',
  ONLY_OWN_GETS: 'Only the project of this rule gets the new one with your yes. The others lose the old one.',
  LOSES_HEADING: 'Public projects lose a rule with your yes',
  NEW_ONE_LATER: 'They get the new one only after a separate yes.',
  NEW_ONE_LATER_ONE: 'Only the project of this rule gets the new one, after a separate yes.',
  CAN_APPROVE_WITHOUT: 'You can approve it without the public project. Studio asks you about public projects next.',
  PUBLIC_NOT_YET: 'Do not get it yet',
  ONE_PUBLIC_NOT_YET: 'The project is public, so it does not get this rule yet.',
  WAITS_AND_GOES: 'A newer version waits. It goes away too.',
  WAITS_FOR_IT: 'A new version waits for you',
  NO_PROJECT_YET: 'No project gets the rule yet.',
  NO_PROJECT_YET_TAG: 'No project gets it yet',
  STAY_WITHOUT_ONE: 'If you do not give it to the project, it stays without the rule. Your yes gives it only to this project: other public projects that lost a rule stay without it either way.',
  NOT_PUBLIC_YET: 'Public projects do not get it yet. It can be given to them in the tab "Approved".',
  NOT_YET_ONE: 'No project gets it yet, because the project is public. It can be given to it in the tab "Approved".',
  APPROVED_NOT_PUBLIC: 'Approved. Public projects do not get it yet. It can be given to them in the tab "Approved".',
  APPROVED_NOT_YET: 'Approved. No project gets it yet, because the project is public. It can be given to it in the tab "Approved".',
  PROOF_MORE: 'Your answer waits until you are done there.',
  REJECT_MORE: 'Agents do not get it. You cannot take a rejection back, but you can always write the rule yourself later.',
  'OF_WAITING.TEXT_MISSING': 'Studio cannot show a rule that your yes touches, so you cannot approve this one',
  'OF_WAITING.PREVIEW_UNREAD': 'What the public project gets could not be read, so you cannot approve this rule yet',
  'OF_WAITING.PREVIEW_MISSING': 'What the public project gets is not here yet',
  'OF_APPROVED.TEXT_MISSING': 'Studio cannot show the version that waits for you, so you cannot stop this rule now',
  'OF_APPROVED.PREVIEW_UNREAD': 'What the public project gets could not be read, so you cannot approve this rule yet',
  'OF_APPROVED.PREVIEW_MISSING': 'What the public project gets is not here yet',
  'OF_PUBLIC.TEXT_MISSING': 'Studio cannot show the version that waits for you, so you cannot stop this rule now',
  'OF_PUBLIC.PREVIEW_UNREAD': 'What public projects get could not be read, so you cannot give it to them yet',
  'OF_PUBLIC.PREVIEW_MISSING': 'What public projects get is not here yet',
  // Of the form and of a question.
  'OF_QUESTION.TEXT_MISSING': 'Studio cannot show a rule that your yes touches, so you cannot approve this one',
  'OF_QUESTION.PREVIEW_UNREAD': 'What the public project gets could not be read, so you cannot approve this rule yet',
  'OF_QUESTION.PREVIEW_MISSING': 'What the public project gets is not here yet',
  CAN_SAVE_WITHOUT: 'You can save it without the public project. Studio asks you about public projects next.',
  SAVE_PROOF_MORE: 'Your rule waits until you are done there.',
  YES_MEANS: 'If you say yes, agents can look it up as a decision. It does not become a rule.',
  EARLIER_TEXT: 'If you say yes, agents get this earlier text',
  IS_DECIDED: 'Yes, it is decided',
};
/** These have such a word too, but say what is so now, or are not in a modal of a rule or in a message about one. */
const NOW = {
  'OF_WAITING.GONE': 'This rule no longer waits for you',
  'OF_QUESTION.GONE': 'This question no longer waits for you',
  NOBODY_NEEDS_IT: 'No public project needs this yes',
  NOBODY_NEEDS_IT_SHORT: 'No public project needs a yes for it.',
  NOW_PRIVATE_MORE: 'It gets this rule without a yes of its own.',
  NEEDS_OWN_YES: 'Public projects need a yes of their own for this rule',
  YES_BY: 'Answered with yes by',
  NOTHING_WAITS: 'Nothing waits for you',
  NO_APPROVED_RULES: 'No approved rules yet',
};
/** The same as the first list, without one of these words. */
const PROMISES = [
  'That rule stays.',
  'Public projects get this rule now:',
  'The others lose the old one.',
  'everyone can read the rule there',
  'These projects get this:',
  'These would get this if they became public:',
  'Anyone can read this text once an agent uses it',
  'If you do not give it to them',
  'Give this rule to',
  'Read it before you answer.',
  'You can answer again.',
  'You can reject it',
  'You can approve it',
  'Try again in',
];

test('every sentence with "yes", "yet", "next", "later" or "waits" is in one of the lists here, with these words', () => {
  const textsOf = (name, value) => {
    if (typeof value === 'string') return [[name, value]];
    const inside = value instanceof Map ? [...value] : typeof value === 'object' && value !== null ? Object.entries(value) : [];
    return inside.flatMap(([key, each]) => textsOf(`${name}.${key}`, each));
  };
  const found = Object.entries(words).flatMap(([name, value]) => textsOf(name, value)).filter(([, text]) => SPEAKS.test(text));
  assert.deepEqual(Object.fromEntries(found.sort()), Object.fromEntries(Object.entries({ ...TO_COME, ...NOW }).sort()));
});

const assertSays = (text, where, ...parts) => {
  for (const part of parts) assert.ok(text.includes(part), `${where}: "${part}" is not there; there is: ${text}`);
};
const assertSilent = (text, where, ...parts) => {
  for (const part of parts) assert.ok(!text.includes(part), `${where}: "${part}" is there: ${text}`);
};
/** Nothing in `text` speaks of a yes or of something to come; a sentence that nobody wrote down here is found by its words. */
function assertNothingToCome(text, where) {
  assertSilent(text, where, ...Object.values(TO_COME), ...PROMISES);
  const rest = Object.values(NOW).reduce((all, each) => all.replaceAll(each, ''), text);
  assert.doesNotMatch(rest, SPEAKS, where);
}

/** The open modal: its title, its first line, all its words with the names of its facts, its facts, its actions and its rows. */
async function look(page) {
  const open = await modal(page);
  assert.ok(open !== null, 'a modal is open');
  const more = await page.evaluate(() => {
    const dialog = globalThis.document.querySelector('studio-rules-screen').shadowRoot.querySelector('ocelle-dialog');
    return { line: dialog.querySelector('[data-start]').textContent.replace(/\s+/g, ' ').trim(), rows: [...dialog.querySelectorAll('[data-row]')].map((each) => each.dataset.row) };
  });
  return { ...open, ...more, all: [open.title, open.text, ...Object.keys(open.facts)].join(' | ') };
}
/** The modal is in this row, and nothing in it speaks of something to come. */
async function assertOver(page, row, where, ...says) {
  const now = await look(page);
  assert.ok(now.rows.includes(String(row)), `${where}: row ${row}; there is ${now.rows}: ${now.all}`);
  assertSays(now.all, `${where}, row ${row}`, ...says);
  assertNothingToCome(now.all, `${where}, row ${row}`);
  return now;
}

const EVE = { yes: true, by: 'Eve', at: '2026-12-30T09:40:00Z' };
const PUBLIC_YES = { by: 'Ada', at: '2026-12-04T09:00:00Z' };
const own = publicVersion();
const forEveryone = publicVersion({ project: null });
const everyone = approved({ id: 'v-everyone', rule: 'r-everyone', text: 'Rule for everyone.', appliesToPublicProject: true, publicApproval: PUBLIC_YES });
/** It ends other rules, goes against one that stays, and replaces a part of one. */
const touches = {
  ends: [{ id: everyone.id, version: everyone, waiting: { id: 'v-everyone-2', version: approved({ id: 'v-everyone-2', state: 'waiting', text: 'The newer one of those.' }) } }],
  clashes: [{ other: approved({ id: 'v-clash', rule: 'r-clash', text: 'Dates are numbers only.' }) }],
  partly: [{ part: 'a part', other: approved({ id: 'v-part', rule: 'r-part', text: 'Dates and times.' }) }],
};
const leavesOut = (of) => [variant(of, { leftOut: [{ link: { kind: 'needs', rule: 'r-language', version: 'v-language-1', part: null }, canAppear: true }] })];

// Three pages at a time (plan D10).
describe('where nothing can come', { concurrency: 3 }, () => {
  // ---- a waiting rule ----

  for (const [what, of, inForce, before] of [
    ['with the public statement', own, approved({ id: 'v-old', rule: own.rule, project: { ...DOCS_SITE }, appliesToPublicProject: true, text: 'The text before.', priority: 'P0' }), [TO_COME.CAN_APPEAR, TO_COME.ONLY_OWN_GETS, 'everyone can read the rule there']],
    ['for one public project with a separate yes', own, approved({ id: 'v-old', rule: own.rule, text: 'The text before.' }), [TO_COME.PUBLIC_LATER_ONE, TO_COME.NEW_ONE_LATER_ONE]],
    ['for all projects', forEveryone, null, [TO_COME.PUBLIC_LATER, TO_COME.NEW_ONE_LATER]],
  ]) {
    test(`a waiting rule ${what}: where no yes can come, the modal shows this version alone`, async () => {
      const content = { ...touches, inForce };
      const base = view({ proposals: read([proposal(of)]), details: [detail(of, 5, content)], previews: [preview(of, 6, leavesOut(of))] });
      const alone = async (page, row, where, ...says) => {
        const now = await assertOver(page, row, where, of.text, ...says);
        assertSilent(now.all, `${where}, row ${row}`, 'The text before.', 'The newer one of those.', 'Rule for everyone.');
        return now;
      };
      await openScreen(gallery, { view: base }, async (page) => {
        await openTile(page, of.text);
        const open = (await look(page)).all;
        assertSays(open, 'row 15', TO_COME.BOTH_COUNT, TO_COME.ENDS_HEADING, TO_COME.WAITS_THERE, 'That rule stays.', TO_COME.LOSES_HEADING, ...before, ...(inForce === null ? [] : [TO_COME.AFTER_HEADING, 'The text before.']));
        const news = (order, over) => supply(page, { view: { ...base, details: [detail(typeof over === 'string' ? of : { ...of, ...over }, order, typeof over === 'string' ? over : content)] } });
        await news(10, 'gone');
        await alone(page, 8, 'gone while it waited', NOW['OF_WAITING.GONE']);
        await news(11, {});
        await news(12, { state: 'ended' });
        assert.deepEqual((await alone(page, 11, 'a state that does not wait', 'This rule has changed')).actions, ['Go on with the new state']);
        await press(page, 'Go on with the new state');
        await alone(page, 12, 'a state that does not wait', 'Studio does not know the state of this rule');
        await news(13, { state: 'rejected', answer: { ...EVE, yes: false } });
        await alone(page, 7, 'a no', 'This rule was already answered');
        await news(14, { state: 'replaced', answer: EVE });
        await alone(page, 7, 'a yes, and not in force', 'This rule was already answered');
        await news(15, 'gone');
        await alone(page, 8, 'gone', NOW['OF_WAITING.GONE']);
      });
      await openScreen(gallery, { view: base }, async (page) => {
        await openTile(page, of.text);
        await press(page, 'Approve');
        const hears = (order, outcome) => supply(page, { view: { ...base, results: [result(of, 'approve', order, outcome)] } });
        await hears(9, refused('rule-ended'));
        await alone(page, 6, 'stopped or replaced', 'This rule was stopped or replaced', 'write it as a new one');
        await hears(10, refused('answered', { answer: EVE }));
        await alone(page, 7, 'a refusal', 'This rule was already answered');
      });
    });
  }

  test('a waiting rule of which nothing more was read: once it is gone, its title does not say that it waits', async () => {
    const base = view({ proposals: read([proposal(own, null)]) });
    await openScreen(gallery, { view: base }, async (page) => {
      await openTile(page, own.text);
      assert.equal((await look(page)).title, TO_COME.TITLE_WAITING, 'while it is being read');
      await supply(page, { view: { ...base, details: [detail(own, 5, 'gone')] } });
      await assertOver(page, 8, 'gone', NOW['OF_WAITING.GONE']);
      await supply(page, { view: { ...base, proposals: read([]), details: [detail(own, 5, 'gone')] } });
      await assertOver(page, 8, 'gone, without its tile', NOW['OF_WAITING.GONE']);
    });
  });

  // ---- an approved rule ----

  const mine = approved({ id: 'v-dates-2', rule: 'r-dates', number: 2, text: own.text, project: { ...DOCS_SITE }, appliesToPublicProject: true });
  const forAll = approved({ appliesToPublicProject: true });
  const HAVE = 'Get it too, approved by Ada';

  for (const [what, of] of [['one project', mine], ['all projects', forAll]]) {
    const waiting = { id: 'v-newer', version: publicVersion({ id: 'v-newer', rule: of.rule, text: 'The newer text.' }) };
    const rulesView = (over = {}, more = {}) => view({ rules: read([of]), details: [ruleDetail({ ...of, ...over }, 5, { waiting })], previews: [preview(of, 6, leavesOut(of))], ...more });

    test(`an approved rule for ${what}: where nothing can come, no word about "yet", about the version that waits or about giving it to public projects`, async () => {
      for (const [isGiven, over] of [[false, {}], [true, { publicApproval: PUBLIC_YES }]]) {
        const alone = async (page, row, where, ...says) => {
          const now = await assertOver(page, row, where, of.text, ...says);
          assertSilent(now.all, `${where}, row ${row}`, 'The newer text.');
          assert.ok(!now.actions.includes('Give it to public projects'), `${where}, row ${row}: ${now.actions}`);
          assertSays(now.facts['Approved by'] ?? 'nothing', `${where}, row ${row}: who approved it`, 'Ada, 3 December');
          // What public projects have is said only of a version that counts; an answer of somebody else changes nothing of it.
          const fact = now.facts['Public projects'] ?? '';
          assert.equal(fact.includes(HAVE), isGiven && row === 7, `${where}, row ${row}: ${fact}`);
        };
        const base = rulesView(over);
        await openRule(gallery, base, of, async (page) => {
          const open = await look(page);
          assertSays(open.all, 'row 15', TO_COME.WAITS_FOR_IT, 'The newer text.');
          assertSays(open.facts['Public projects'], 'row 15', isGiven ? HAVE : TO_COME.PUBLIC_NOT_YET);
          assert.equal(open.all.includes(TO_COME.ONE_PUBLIC_NOT_YET), !isGiven && of === mine, open.all);
          await supply(page, { view: { ...base, details: [ruleDetail(of, 10, 'gone')] } });
          await alone(page, 8, 'gone while it counted', 'This rule does not count any more');
          await supply(page, { view: { ...base, details: [ruleDetail({ ...of, ...over }, 11, { waiting })] } });
          await supply(page, { view: { ...base, details: [ruleDetail({ ...of, ...over, state: 'ended' }, 12, { waiting })] } });
          await alone(page, 11, 'not in force', 'This rule has changed');
          await press(page, 'Go on with the new state');
          await alone(page, 12, 'not in force', 'Studio does not know the state of this rule');
          await supply(page, { view: { ...base, details: [ruleDetail(of, 13, 'gone')] } });
          await alone(page, 8, 'gone', 'This rule does not count any more');
        });
        await openRule(gallery, base, of, async (page) => {
          await press(page, 'Stop this rule');
          assertSays((await look(page)).all, 'the confirmation', TO_COME.WAITS_AND_GOES);
          await press(page, 'Stop this rule');
          const hears = (order, outcome) => supply(page, { view: { ...base, results: [result(of, 'stop', order, outcome)] } });
          await hears(9, refused('rule-ended'));
          await alone(page, 6, 'stopped or replaced', 'This rule was stopped or replaced');
          await hears(10, refused('answered', { answer: EVE }));
          await alone(page, 7, 'a refusal', 'This rule was already answered');
        });
      }
    });

    test(`the question about public projects for ${what}: where no yes can come, the text of the rule, and not what public projects would get`, async () => {
      const GETS = 'What public projects get';
      const line = of === mine ? 'Rule for docs-site' : 'Rule for all projects';
      const alone = async (page, row, where, ...says) => {
        const now = await assertOver(page, row, where, of.text, ...says);
        assertSilent(now.all, `${where}, row ${row}`, GETS, 'r-language');
        assert.deepEqual([now.title, now.line], ['Public projects', line], `${where}, row ${row}`);
      };
      const ask = (use) =>
        openRule(gallery, rulesView(), of, async (page) => {
          await press(page, 'Give it to public projects');
          assertSays((await look(page)).all, 'row 15', GETS, 'Anyone can read this text', 'These projects get this:', TO_COME.CAN_APPEAR);
          return use(page);
        });
      await ask(async (page) => {
        await supply(page, { view: rulesView({}, { details: [ruleDetail(of, 10, 'gone')] }) });
        await alone(page, 8, 'gone while it counted', 'This rule does not count any more');
        await supply(page, { view: rulesView({}, { details: [ruleDetail(of, 11, { waiting })] }) });
        await supply(page, { view: rulesView({ state: 'ended' }, { details: [ruleDetail({ ...of, state: 'ended' }, 12)] }) });
        await alone(page, 11, 'not in force', 'This rule has changed');
        await press(page, 'Go on with the new state');
        await alone(page, 12, 'not in force', 'Studio does not know the state of this rule');
        await supply(page, { view: rulesView({}, { details: [ruleDetail(of, 13, 'gone')] }) });
        await alone(page, 8, 'gone', 'This rule does not count any more');
      });
      await ask(async (page) => {
        await press(page, 'Give it to public projects');
        const hears = (order, outcome) => supply(page, { view: rulesView({}, { results: [result(of, 'give-to-public', order, outcome)] }) });
        await hears(9, refused('rule-ended'));
        await alone(page, 6, 'stopped or replaced', 'This rule was stopped or replaced');
        await hears(10, refused('answered', { answer: EVE }));
        await alone(page, 7, 'a refusal', 'This rule was already answered');
      });
    });
  }

  // ---- row 11: the state, if it is why nothing can come ----

  const CANNOT = { P: 'Studio does not know the state of this rule, so you cannot answer it here:', R: 'Studio does not know the state of this rule, so you cannot change anything here:' };
  const NOT_SHOWN = 'The change is in details that are not shown here.';
  for (const [what, name, of, sentence] of [
    ['a waiting rule for one project', 'P', own, CANNOT.P],
    ['a waiting rule for all projects', 'P', forEveryone, CANNOT.P],
    ['an approved rule for one project', 'R', mine, CANNOT.R],
    ['an approved rule for all projects', 'R', forAll, CANNOT.R],
    ['the question for one project', 'U', mine, CANNOT.R],
    ['the question for all projects', 'U', forAll, CANNOT.R],
  ]) {
    test(`row 11 of ${what}: the box says the new state if nothing can come because of it, in the words of row 12`, async () => {
      const read_ = name === 'P' ? detail : ruleDetail;
      const base = view({ ...(name === 'P' ? { proposals: read([proposal(of)]) } : { rules: read([of]) }), details: [read_(of, 5)], previews: [preview(of, 6)] });
      const use = async (page) => {
        if (name === 'U') await press(page, 'Give it to public projects');
        const box = async (row) => {
          const found = page.locator(`studio-rules-screen ocelle-dialog ocelle-notice[data-row="${row}"]`);
          assert.equal(await found.count(), 1, `the box of row ${row}`);
          return (await found.textContent()).replace(/\s+/g, ' ').trim();
        };
        const news = (order, over) => supply(page, { view: { ...base, details: [read_({ ...of, ...over }, order)] } });
        // It still waits or counts: nothing is said of its state.
        await news(10, { reason: 'Another one.' });
        assertSilent(await box(11), 'still open', 'the state of this rule');
        for (const [order, state] of [[11, 'ended'], [12, 'paused']]) {
          await news(order, { state });
          const now = await box(11);
          assertSays(now, state, 'This rule has changed', `${sentence} ${state}`);
          assertSilent(now, state, NOT_SHOWN);
        }
        await press(page, 'Go on with the new state');
        const [said, ...rest] = (await box(12)).split(sentence);
        assert.deepEqual([said, rest.map((each) => each.trim())], ['', ['paused']], 'row 12 has the same words');
      };
      if (name !== 'P') return openRule(gallery, base, of, use);
      return openScreen(gallery, { view: base }, async (page) => {
        await openTile(page, of.text);
        await use(page);
      });
    });
  }

  test('a state with a hidden character in the question: its mark and the warning, in rows 11 and 12 (FR-009)', async () => {
    const base = view({ rules: read([forAll]), details: [ruleDetail(forAll, 5)], previews: [preview(forAll, 6)] });
    await openRule(gallery, base, forAll, async (page) => {
      await press(page, 'Give it to public projects');
      await supply(page, { view: { ...base, details: [ruleDetail({ ...forAll, state: 'pau\u200Bsed' }, 12)] } });
      for (const row of [11, 12]) {
        assertSays((await look(page)).text, `row ${row}`, 'zero-width space', 'This rule has a character you cannot see', 'its state');
        if (row === 11) await press(page, 'Go on with the new state');
      }
    });
  });

  // ---- row 7 of a waiting rule, and the public flag of its project ----

  test('row 7 of a rule for one project: that no project gets it yet is said only while that project is known to be public', async () => {
    const base = view({ proposals: read([proposal(own)]), details: [detail(own, 5)], previews: [preview(own, 6)] });
    await openScreen(gallery, { view: base }, async (page) => {
      await openTile(page, own.text);
      const answered = { ...base, details: [detail({ ...own, state: 'in-force', answer: EVE }, 12)] };
      for (const flag of [true, false, null, true]) {
        await supply(page, { view: { ...answered, projects: projects({ [DOCS_SITE.id]: flag }) } });
        if (flag !== true) await assertOver(page, 7, `flag ${flag}`, 'Approved by Eve, Today, 10:40.');
        else assertSays((await look(page)).all, `flag ${flag}`, 'Approved by Eve, Today, 10:40.', TO_COME.NOT_YET_ONE);
      }
    });
  });

  test('row 7 of a rule for one project, and no preview gave its flag: the one of the list of projects counts', async () => {
    const answered = view({ proposals: read([proposal(own)]), details: [detail({ ...own, state: 'in-force', answer: EVE }, 12)] });
    for (const previews of [[], [preview(own, 6, 'unread')]]) {
      for (const flag of [true, false, null]) {
        await openScreen(gallery, { view: { ...answered, previews, projects: projects({ [DOCS_SITE.id]: flag }) } }, async (page) => {
          await openTile(page, own.text);
          const where = `flag ${flag}, ${previews.length === 0 ? 'no preview' : 'an unread one'}`;
          if (flag !== true) await assertOver(page, 7, where, 'Approved by Eve, Today, 10:40.');
          else assertSays((await look(page)).all, where, 'Approved by Eve, Today, 10:40.', TO_COME.NOT_YET_ONE);
        });
      }
    }
  });

  test('row 7 of a waiting rule that was approved: after an answer about the approved rule it does not say who does not get it yet', async () => {
    for (const [which, of] of [['one', mine], ['all', forAll]]) {
      const YET_ = which === 'one' ? TO_COME.NOT_YET_ONE : TO_COME.NOT_PUBLIC_YET;
      const now = { ...of, answer: EVE };
      const given = { ...now, publicApproval: PUBLIC_YES };
      const waits = { ...of, state: 'waiting', answer: null };
      const base = view({ proposals: read([proposal(waits)]), rules: read([now]), details: [detail(now, 5), ruleDetail(now, 6)], previews: [preview(of, 7)] });
      const stored = { ...base, results: [result(of, 'give-to-public', 9, { is: 'stored', version: given })] };
      await openScreen(gallery, { view: base }, async (page) => {
        const says = async (where, isYet, data) => {
          await supply(page, { view: data });
          await showTab(page, 'proposals');
          await openTile(page, of.text);
          const { rows, text } = await look(page);
          assert.ok(rows.includes('7'), `${where}: row 7; there is ${rows}`);
          assertSays(text, where, 'Approved by Eve, Today, 10:40.');
          (isYet ? assertSays : assertSilent)(text, where, YET_);
          await closeModal(page);
        };
        await says(`${which}, before`, true, base);
        await showTab(page, 'rules');
        await openTile(page, of.text);
        for (const name of ['Give it to public projects', 'Give it to public projects']) await press(page, name);
        await closeModal(page);
        await says(`${which}, on its way`, false, base);
        await says(`${which}, stored`, false, stored);
        await says(`${which}, only the list shows it`, false, { ...stored, rules: read([given]) });
        await says(`${which}, newer details without it`, true, { ...stored, details: [detail(now, 20), ruleDetail(now, 21)] });
      });
    }
  });

  // ---- the tiles ----

  test('the tile of an approved rule: its tags name who does not have it only while the version is in force', async () => {
    const TAGS = { one: TO_COME.NO_PROJECT_YET_TAG, all: 'Private projects only' };
    await openScreen(gallery, { view: view({ rules: read([mine, forAll]) }) }, async (page) => {
      await showTab(page, 'rules');
      const tile = async (of) => (await screenHelpers.tiles(page)).find(({ id }) => id === of.id)?.text ?? 'no tile';
      assertSays(await tile(mine), 'in force', mine.text, TAGS.one);
      assertSays(await tile(forAll), 'in force', forAll.text, TAGS.all);
      await supply(page, { view: view({ rules: read([mine, forAll].map((of) => ({ ...of, state: 'ended' }))) }) });
      for (const of of [mine, forAll]) {
        const text = await tile(of);
        assertSays(text, 'not in force', of.text);
        assertSilent(text, 'not in force', ...Object.values(TAGS));
      }
    });
  });

  // ---- the messages ----

  const messages = (page) => page.locator('studio-rules-screen ocelle-notice:visible').allTextContents().then((all) => all.map((each) => each.replace(/\s+/g, ' ').trim()));
  /** The one message about this rule. */
  async function messageOf(page, of) {
    const all = await messages(page);
    const own_ = all.filter((each) => each.includes(of.text));
    assert.equal(own_.length, 1, `one message about "${of.text}"; there are: ${JSON.stringify(all)}`);
    return own_[0];
  }
  const YET = { one: TO_COME.NOT_YET_ONE, all: TO_COME.NOT_PUBLIC_YET };
  const NOW_ON = 'from now on';
  const GIVEN = 'Approved for public projects.';
  /** A message that says only that it was approved: nothing that is still to come, and not that somebody gets it. */
  function assertOnlyApproved(text, where) {
    assertSays(text, where, 'Approved');
    assertNothingToCome(text.replace('Close this message', ''), where);
    assertSilent(text, where, 'the tab', 'can be given', NOW_ON);
  }
  /** Waiting rules for one public project or for all; the version in force was for private projects, so each asks about public ones after its yes. */
  const several = (which, names) =>
    names.map((name, index) => {
      const of = publicVersion({ id: `v-${index}`, rule: `r-${index}`, text: `The rule ${name}.`, project: which === 'one' ? { ...DOCS_SITE } : null });
      return { name, of, now: { ...of, state: 'in-force', answer: { yes: true, by: 'Ada', at: '2026-12-30T09:50:00Z' } }, content: { inForce: approved({ id: `v-old-${index}`, rule: of.rule, text: 'The text before.' }) } };
    });

  for (const which of ['one', 'all']) {
    for (const isLost of [false, true]) {
      test(`the message after ${isLost ? 'a lost approval that was stored' : 'an approval'} for ${which === 'one' ? 'one project' : 'all projects'} says only that, however the question about public projects ended`, async () => {
        // What the question learns or hears, the row it ends in, and the flag.
        const ENDS = {
          'still open': [{}, null],
          gone: ['gone', '8'],
          'given by Eve': [{ publicApproval: { ...PUBLIC_YES, by: 'Eve' } }, '10a'],
          'for no public project': [{ appliesToPublicProject: false }, '10a'],
          ended: [{ state: 'ended' }, '12'],
          lost: [{ is: 'lost' }, '4'],
          'stopped or replaced': [refused('rule-ended'), '6'],
          'answered by Eve': [refused('answered', { answer: EVE }), '7'],
          'a newer one': [refused('newer-version', { next: { kind: 'rule', id: 'v-next' } }), '5'],
          ...(which === 'one' ? { private: [{}, '10a', false], 'not in the list': [{}, '11a', null] } : {}),
        };
        const rules = several(which, Object.keys(ENDS));
        const base = view({ proposals: read(rules.map(({ of }) => proposal(of, true))), details: rules.map(({ of, content }, index) => detail(of, index + 1, content)) });
        await openScreen(gallery, { view: base }, async (page) => {
          let order = 20;
          for (const { name, of, now } of rules) {
            const [learns, row, flag = true] = ENDS[name];
            await openTile(page, of.text);
            await press(page, 'Approve');
            let next = { ...base, results: [result(of, 'approve', (order += 1), isLost ? { is: 'lost' } : { is: 'stored', version: now })] };
            await supply(page, { view: next });
            const yes = isLost ? { ...now, answer: EVE } : now;
            if (isLost) {
              next = { ...next, details: [detail(yes, (order += 1))] };
              await supply(page, { view: next });
            }
            const isWord = typeof learns === 'string' || 'is' in learns;
            if (row !== null) next = { ...next, projects: projects({ [DOCS_SITE.id]: flag }), previews: [preview(of, (order += 1))], details: [ruleDetail(isWord ? yes : { ...yes, ...learns }, (order += 1), typeof learns === 'string' ? learns : {})] };
            await supply(page, { view: next });
            if (typeof learns !== 'string' && 'is' in learns) {
              await press(page, 'Give it to public projects');
              next = { ...next, results: [...next.results, result(of, 'give-to-public', (order += 1), learns)] };
              await supply(page, { view: next });
            }
            let open = await look(page);
            if (open.actions.includes('Go on with the new state')) {
              await press(page, 'Go on with the new state');
              open = await look(page);
            }
            if (row !== null) assert.ok(open.rows.includes(row), `${name}: row ${row}; there is ${open.rows}: ${open.all}`);
            await closeModal(page);
            const check = async (where) => {
              const text = await messageOf(page, of);
              if (isLost) assertSays(text, where, 'Approved by Eve, Today, 10:40.');
              assertOnlyApproved(text, where);
            };
            await check(`${name}, after closing`);
            if (row !== null) {
              // The host can take away what it read for the modal; it was learned all the same.
              await supply(page, { view: { ...next, details: [], previews: [] } });
              await check(`${name}, without the details`);
            }
            await press(page, 'Close this message');
            await supply(page, { view: { ...base, details: base.details } });
          }
        });
      });
    }
  }

  /** Answers each of these rules and closes its modal while the answer is on its way. */
  async function answerAll(page, rules, ...presses) {
    for (const { of, by = presses } of rules) {
      await openTile(page, of.text);
      for (const each of by) await press(page, each);
      await closeModal(page);
    }
  }
  /** Waits until the message about each rule was announced; then the times that it was. */
  async function heardAll(page, rules) {
    const texts = rules.map(({ of }) => of.text);
    await page.waitForFunction((all) => all.every((text) => globalThis.rulesSaid.some((each) => each.includes(text))), texts, { timeout: 4000 }).catch(() => {});
    const said = await screenHelpers.announced(page);
    return texts.map((text) => said.filter((each) => each.includes(text)).length);
  }
  /** Longer than the library waits before it announces something. */
  const wouldBeHeard = (page) => page.waitForTimeout(600);

  test('messages about approvals that stand while newer data come: it becomes short when it is not true any more, stays so, and nothing is announced again', async () => {
    for (const which of ['one', 'all']) {
      const rules = several(which, ['that stays', 'of Eve', 'that is gone', 'that ended', 'of the list', 'for nobody', 'that left', ...(which === 'one' ? ['that is private'] : [])]);
      // One of them is for another project, so that only its flag changes.
      const elsewhere = rules[7];
      if (elsewhere !== undefined) for (const of of [elsewhere.of, elsewhere.now]) of.project = { ...STARTER_KIT };
      const base = view({ proposals: read(rules.map(({ of }) => proposal(of, true))), details: rules.map(({ of, content }, index) => detail(of, index + 1, content)), previews: rules.map(({ of }, index) => preview(of, index + 10)) });
      await openScreen(gallery, { view: base }, async (page) => {
        await answerAll(page, rules, 'Approve');
        const results = rules.map(({ of, now }, index) => result(of, 'approve', index + 20, { is: 'stored', version: now }));
        const listed = rules.map(({ now }) => now);
        const next = { ...base, proposals: read([]), rules: read(listed), results };
        await supply(page, { view: next });
        for (const { of } of rules) assertSays(await messageOf(page, of), of.text, YET[which]);
        assert.deepEqual(await heardAll(page, rules), rules.map(() => 1));
        const [stays, given, gone, ended, inList, nobody, left] = rules;
        const news = {
          ...next,
          // As a waiting rule the first one is gone, which says nothing of the approved one.
          rules: read(listed.filter((each) => each !== gone.now && each !== left.now).map((each) => (each === inList.now ? { ...each, publicApproval: PUBLIC_YES } : each))),
          details: [ruleDetail({ ...given.now, publicApproval: PUBLIC_YES }, 40), ruleDetail(gone.now, 41, 'gone'), ruleDetail({ ...ended.now, state: 'ended' }, 42), ruleDetail({ ...nobody.now, appliesToPublicProject: false }, 43), detail(stays.of, 44, 'gone')],
          projects: projects({ [STARTER_KIT.id]: false }),
        };
        await supply(page, { view: news });
        const check = async () => {
          assertSays(await messageOf(page, rules[0].of), rules[0].of.text, YET[which]);
          for (const { of } of rules.slice(1)) assertOnlyApproved(await messageOf(page, of), of.text);
        };
        await check();
        // What the list said stays known when it cannot be read any more.
        await supply(page, { view: { ...news, rules: { state: 'unread' } } });
        await check();
        // Data that would allow each sentence again brings none of them back.
        await supply(page, { view: { ...next, details: listed.map((each, index) => ruleDetail(each, index + 60)) } });
        await check();
        await wouldBeHeard(page);
        assert.deepEqual(await heardAll(page, rules), rules.map(() => 1), 'no message is announced again');
      });
    }
  });

  test('a loss that is settled after closing, and its project is private or not known: the message says only who approved it and when', async () => {
    const [{ of, now, content }] = several('one', ['of Eve']);
    for (const flag of [true, false, null]) {
      const base = view({ proposals: read([proposal(of, true)]), details: [detail(of, 1, content)] });
      await openScreen(gallery, { view: base }, async (page) => {
        await answerAll(page, [{ of }], 'Approve');
        const lost = { ...base, results: [result(of, 'approve', 9, { is: 'lost' })] };
        await supply(page, { view: lost });
        await supply(page, { view: { ...lost, proposals: read([]), projects: projects({ [DOCS_SITE.id]: flag }), details: [detail({ ...now, answer: EVE }, 12)] } });
        const text = await messageOf(page, of);
        assertSays(text, `flag ${flag}`, 'Approved by Eve, Today, 10:40.', 'Close this message');
        if (flag === true) assertSays(text, `flag ${flag}`, YET.one);
        else assertOnlyApproved(text, `flag ${flag}`);
      });
    }
  });

  test('approved and given to public projects, and the message about the second is closed: the first does not say again that they do not get it', async () => {
    for (const which of ['one', 'all']) {
      const [{ of, now, content }] = several(which, ['of both']);
      const base = view({ proposals: read([proposal(of, true)]), details: [detail(of, 1, content)] });
      await openScreen(gallery, { view: base }, async (page) => {
        await openTile(page, of.text);
        await press(page, 'Approve');
        const next = { ...base, proposals: read([]), rules: read([now]), previews: [preview(of, 10)], results: [result(of, 'approve', 9, { is: 'stored', version: now })] };
        await supply(page, { view: next });
        await press(page, 'Give it to public projects');
        // The list and the details are still those from before this yes.
        await supply(page, { view: { ...next, results: [...next.results, result(of, 'give-to-public', 12, { is: 'stored', version: { ...now, publicApproval: PUBLIC_YES } })] } });
        const given = page.locator('studio-rules-screen ocelle-notice:visible').filter({ hasText: GIVEN });
        assert.equal(await given.count(), 1, `the message about the second yes: ${JSON.stringify(await messages(page))}`);
        await given.locator('ocelle-button').click();
        await playHere(page);
        assertOnlyApproved(await messageOf(page, of), which);
      });
    }
  });

  test('the message about a yes for public projects says only that, for one project and for all, whatever is known of the rule', async () => {
    for (const of of [mine, forAll]) {
      const given = { ...of, publicApproval: PUBLIC_YES };
      const base = view({ rules: read([of]), details: [ruleDetail(of, 5)], previews: [preview(of, 6)] });
      await openRule(gallery, base, of, async (page) => {
        await press(page, 'Give it to public projects');
        await press(page, 'Give it to public projects');
        const next = { ...base, results: [result(of, 'give-to-public', 9, { is: 'stored', version: given })] };
        for (const [what, more] of [['stored', {}], ['private', { projects: projects({ [DOCS_SITE.id]: false }) }], ['ended', { details: [ruleDetail({ ...given, state: 'ended' }, 12)] }], ['gone', { details: [ruleDetail(of, 13, 'gone')] }]]) {
          await supply(page, { view: { ...next, ...more } });
          const text = await messageOf(page, of);
          assertSays(text, what, GIVEN);
          assertOnlyApproved(text, what);
        }
      });
    }
  });

  // ---- an approved rule after an answer about it ----

  /** The words in the form of "yet" on the tile and in the modal of an approved rule. */
  const YET_TAGS = [TO_COME.NO_PROJECT_YET_TAG, 'Private projects only'];
  const YET_WORDS = [TO_COME.PUBLIC_NOT_YET, TO_COME.ONE_PUBLIC_NOT_YET];
  const tileOf = async (page, of) => (await screenHelpers.tiles(page)).find(({ id }) => id === of.id)?.text ?? 'no tile';
  /** The words of the modal of this rule, which is closed again. */
  async function readRule(page, of) {
    await openTile(page, of.text);
    const { all } = await look(page);
    await closeModal(page);
    return all;
  }

  for (const which of ['one', 'all']) {
    const project = which === 'one' ? { ...DOCS_SITE } : null;
    test(`an approved rule for ${which === 'one' ? 'one project' : 'all projects'}, after each result: its tile and its modal do not say who does not get it yet, until the result decides no longer`, async () => {
      const newer = approved({ id: 'v-next', rule: 'r-next', text: 'The next version.', project, appliesToPublicProject: true });
      const NEXT = { kind: 'rule', id: newer.id };
      const rules = [
        ['on its way', null],
        ['with a proof', { is: 'proof' }],
        ['lost', { is: 'lost' }],
        ['stored', { is: 'stored', version: null }],
        ['ended', refused('rule-ended')],
        ['answered', refused('answered', { answer: EVE })],
        ['with a newer one', refused('newer-version', { next: NEXT })],
        ['without proof', { is: 'no-proof' }],
      ].flatMap(([name, outcome], index) =>
        (name === 'on its way' || name === 'lost' ? ['give-to-public', 'stop'] : ['give-to-public']).map((action) => {
          const isStop = action === 'stop';
          const of = approved({ id: `v-${index}${isStop ? 's' : ''}`, rule: `r-${index}${isStop ? 's' : ''}`, text: `The rule ${name}, ${isStop ? 'a stop' : 'a gift'}.`, project, appliesToPublicProject: true });
          return { of, outcome, action, by: isStop ? ['Stop this rule', 'Stop this rule'] : ['Give it to public projects', 'Give it to public projects'] };
        }),
      );
      const base = view({ rules: read([...rules.map(({ of }) => of), newer]), details: [...rules.map(({ of }, index) => ruleDetail(of, index + 1)), ruleDetail(newer, 19)], previews: rules.map(({ of }, index) => preview(of, index + 20)) });
      await openScreen(gallery, { view: base }, async (page) => {
        await showTab(page, 'rules');
        const [first] = rules;
        const [tag, words_] = [which === 'one' ? YET_TAGS[0] : YET_TAGS[1], which === 'one' ? YET_WORDS : YET_WORDS.slice(0, 1)];
        for (const { of } of rules) assertSays(await tileOf(page, of), 'before', of.text, tag);
        assertSays(await readRule(page, first.of), 'before', ...words_);
        await answerAll(page, rules);
        const wrong = [];
        const check = async (when) => {
          for (const { of } of rules) {
            const tile = await tileOf(page, of);
            wrong.push(...YET_TAGS.filter((each) => tile.includes(each)).map((each) => `${of.text} ${when}, the tile: ${each}`));
          }
        };
        await check('on its way');
        const heard = { ...base, results: rules.flatMap(({ of, action, outcome }, index) => (outcome === null ? [] : [result(of, action, index + 40, outcome)])) };
        await supply(page, { view: heard });
        await check('after the result');
        assertSilent(await tileOf(page, newer), 'the version that a refusal names', ...YET_TAGS);
        assertSilent(await readRule(page, newer), 'the version that a refusal names', ...YET_WORDS);
        for (const { of } of rules) {
          // The one that did not count decides until its modal has shown it.
          const all = await readRule(page, of);
          wrong.push(...YET_WORDS.filter((each) => all.includes(each)).map((each) => `${of.text} the modal: ${each}`));
        }
        assert.deepEqual(wrong, []);
        const back = rules.at(-1).of;
        assertSays(await tileOf(page, back), 'the result decides no longer', tag);
        assertSays(await readRule(page, back), 'the result decides no longer', ...words_);
      });
    });

    test(`after a stored yes for public projects, ${which}: the list first and the details first, and a reading that fails; never "yet", and the failure is said`, async () => {
      const of = which === 'one' ? mine : forAll;
      const given = { ...of, publicApproval: PUBLIC_YES };
      const base = view({ rules: read([of]), details: [ruleDetail(of, 5)], previews: [preview(of, 6)] });
      const stored = { ...base, results: [result(of, 'give-to-public', 9, { is: 'stored', version: given })] };
      const [LIST, DETAILS] = [{ rules: read([given]) }, { details: [ruleDetail(given, 12)] }];
      await openRule(gallery, base, of, async (page) => {
        await press(page, 'Give it to public projects');
        await press(page, 'Give it to public projects');
        const silent = async (where, more) => {
          await supply(page, { view: { ...stored, ...more } });
          assertSilent(await tileOf(page, of), `the tile, ${where}`, ...YET_TAGS);
          await openTile(page, of.text);
          assertSilent((await look(page)).all, `the modal, ${where}`, ...YET_WORDS);
        };
        const close = () => closeModal(page);
        await silent('before new data', {});
        await supply(page, { view: { ...stored, details: [ruleDetail(of, 10, 'reading')] } });
        assertSays((await look(page)).text, 'row 9', 'The rest is being read');
        await supply(page, { view: { ...stored, details: [ruleDetail(of, 10, 'unread')] } });
        const failed = await look(page);
        assertSays(failed.text, 'row 10', 'The details could not be read');
        assert.deepEqual(failed.actions, ['Read it again']);
        assertSilent(failed.all, 'row 10', ...YET_WORDS);
        await close();
        await silent('the list first', LIST);
        await close();
        await silent('then the details', { ...LIST, ...DETAILS });
        await close();
        await silent('the details without the list', DETAILS);
        assertSays((await look(page)).facts['Public projects'], 'the details', HAVE);
        await close();
        await silent('they are read again, and the list is old', { details: [ruleDetail(of, 30, 'reading')] });
      });
    });
  }

  // ---- what was read about public projects stays known ----

  const EVES = { ...PUBLIC_YES, by: 'Eve' };
  /** By how it becomes known: what the host supplies after the first data, with the number that it has then. */
  const KNOWN = {
    'the yes of Eve': (of, order) => ({ details: [ruleDetail({ ...of, publicApproval: EVES }, order)] }),
    'the yes of Eve, in the list': (of) => ({ rules: read([{ ...of, publicApproval: EVES }]) }),
    'not in force': (of, order) => ({ details: [ruleDetail({ ...of, state: 'ended' }, order)] }),
    gone: (of, order) => ({ details: [ruleDetail(of, order, 'gone')] }),
    'for no public project': (of, order) => ({ details: [ruleDetail({ ...of, appliesToPublicProject: false }, order)] }),
  };
  /** It is so only while no public project is there, so it is over for the question that read it, and nothing keeps it. */
  const NEEDS_NONE = 'for no public project';
  const later = (of, order) => ({
    'being read': { details: [ruleDetail(of, order, 'reading')] },
    'could not be read': { details: [ruleDetail(of, order, 'unread')] },
    'taken away, and the list is unread': { details: [], rules: { state: 'unread' } },
  });

  for (const which of ['one', 'all']) {
    const of = which === 'one' ? mine : forAll;
    const waits = { ...of, state: 'waiting', answer: null };
    const now = { ...of, answer: EVE };
    // The waiting tile is still there, and its details show the approval: row 7.
    const base = view({ proposals: read([proposal(waits)]), rules: read([now]), details: [ruleDetail(now, 5)], previews: [preview(of, 6)] });
    const asWaiting = detail(now, 4);
    const loses = async (page, order) => {
      await openTile(page, of.text);
      for (const name of ['Give it to public projects', 'Give it to public projects']) await press(page, name);
      await supply(page, { view: { ...base, results: [result(of, 'give-to-public', order, { is: 'lost' })] } });
    };

    test(`what was read about public projects stays known, ${which}: the tile, the modal and row 7 of the waiting rule never say "yet" again until newer details do`, async () => {
      const [tag, words_, seven] = which === 'one' ? [YET_TAGS[0], YET_WORDS, YET.one] : [YET_TAGS[1], YET_WORDS.slice(0, 1), YET.all];
      const wrong = [];
      await openScreen(gallery, { view: { ...base, details: [asWaiting, ...base.details] } }, async (page) => {
        let order = 10;
        const next = () => (order += 1);
        const look_ = async (where, data, isYet) => {
          const all = { ...base, ...data, details: [asWaiting, ...(data.details ?? base.details)] };
          await supply(page, { view: all });
          await showTab(page, 'rules');
          const said = [];
          if ('items' in all.rules) {
            said.push(['the tile', [tag], await tileOf(page, of)], ['the modal', words_, await readRule(page, of)]);
          }
          await showTab(page, 'proposals');
          const row7 = await readRule(page, of);
          assertSays(row7, `${where}, row 7`, 'Approved by Eve, Today, 10:40.');
          said.push(['row 7', [seven], row7]);
          for (const [place, texts, all_] of said) for (const each of texts) if (all_.includes(each) !== isYet) wrong.push(`${where}, ${place}: "${each}" is ${isYet ? 'not ' : ''}there`);
        };
        await look_('at the start', {}, true);
        for (const [way, news] of [['a lost yes that was stored', null], ...Object.entries(KNOWN).filter(([name]) => name !== NEEDS_NONE)]) {
          for (const isOpen of news === null ? [true, false] : [way === 'the yes of Eve']) {
            const where = `${way}${isOpen ? ', with the modal open' : ''}`;
            await showTab(page, 'rules');
            if (news === null) await loses(page, next());
            else if (isOpen) await openTile(page, of.text);
            if (news === null && !isOpen) await closeModal(page);
            const data = news === null ? { details: [ruleDetail({ ...now, publicApproval: PUBLIC_YES }, next())] } : news(now, next());
            await supply(page, { view: { ...base, ...data } });
            if ((await modal(page)) !== null) await closeModal(page);
            await look_(where, data, false);
            const isShort = news !== null && way !== 'the yes of Eve';
            for (const [what, more] of Object.entries(later(now, next()))) {
              // The logic tests have each of the others.
              if (isShort && what !== 'could not be read') continue;
              // Opened, read again and closed; the list is still the old one.
              await look_(`${where}, then ${what}`, more, false);
            }
            await look_(`${where}, then newer details`, { details: [ruleDetail(now, next())] }, true);
          }
        }
      });
      assert.deepEqual(wrong, []);
    });

    test(`a project becomes public, ${which}: the tile, the modal, row 7 of the waiting rule and the message about the approval follow, and nothing is announced again`, async () => {
      const isOne = which === 'one';
      const [tag, words_, seven] = isOne ? [YET_TAGS[0], YET_WORDS, YET.one] : [YET_TAGS[1], YET_WORDS.slice(0, 1), YET.all];
      const flags = (isPublic) => projects({ [DOCS_SITE.id]: isPublic, [STARTER_KIT.id]: isOne });
      const privately = (each) => ({ ...each, appliesToPublicProject: false, project: isOne ? { ...DOCS_SITE, public: false } : null });
      const none = privately(now);
      const NONE = 'Public projects None';
      // Another one is approved here, while no public project is there.
      const other = publicVersion({ id: 'v-other', rule: 'r-other', text: 'Another rule.', project: of.project });
      const [asked, stored] = [privately(other), privately({ ...other, state: 'in-force', answer: { ...EVE, by: 'Ada' } })];
      const before_ = view({ projects: flags(false), proposals: read([proposal(waits), proposal(asked)]), rules: read([none]), details: [detail(none, 4), ruleDetail(none, 5), detail(asked, 6)] });
      const wrong = [];
      const has = (where, text, each, isThere) => {
        if (text.includes(each) !== isThere) wrong.push(`${where}: "${each}" is ${isThere ? 'not ' : ''}there`);
      };
      await openScreen(gallery, { view: before_ }, async (page) => {
        await answerAll(page, [{ of: other }], 'Approve');
        const all = { ...before_, proposals: read([proposal(waits)]), rules: read([none, stored]), results: [result(other, 'approve', 9, { is: 'stored', version: stored })] };
        await supply(page, { view: all });
        const AGENTS = 'Approved. Your agents get it from now on.';
        assertSays(await messageOf(page, other), 'before', AGENTS);
        const heard = await heardAll(page, [{ of: other }]);
        const modalOf = async () => {
          await openTile(page, of.text);
          const open = await look(page);
          await closeModal(page);
          return `${open.all} ${Object.entries(open.facts).map((each) => each.join(' ')).join(' | ')}`;
        };
        const look_ = async (where, data, { onTile, inModal, isNone = false, inSeven }) => {
          await supply(page, { view: { ...all, ...data } });
          await showTab(page, 'rules');
          has(`${where}, the tile`, await tileOf(page, of), tag, onTile);
          const text = await modalOf();
          for (const each of words_) has(`${where}, the modal`, text, each, inModal);
          has(`${where}, the modal`, text, NONE, isNone);
          await showTab(page, 'proposals');
          has(`${where}, row 7`, await modalOf(), seven, inSeven);
        };
        await look_('private', {}, { onTile: false, inModal: false, isNone: true, inSeven: false });
        const isPublic = { projects: flags(true), rules: read([now, { ...stored, project: of.project, appliesToPublicProject: true }]) };
        // The details are those of before the change: the list says it, and the modal does not say "None" any more.
        await look_('the list is new', isPublic, { onTile: true, inModal: false, inSeven: false });
        has('the list is new, the message', await messageOf(page, other), AGENTS, false);
        await look_('being read', { ...isPublic, details: [detail(now, 24), ruleDetail(none, 25, 'reading')] }, { onTile: true, inModal: true, inSeven: true });
        await look_('unread', { ...isPublic, details: [detail(now, 24), ruleDetail(none, 25, 'unread')] }, { onTile: true, inModal: true, inSeven: true });
        await look_('a read of before the change', { ...isPublic, details: [detail(now, 24), ruleDetail(none, 26)] }, { onTile: true, inModal: false, inSeven: true });
        await look_('the details are new', { ...isPublic, details: [detail(now, 24), ruleDetail(now, 27)] }, { onTile: true, inModal: true, inSeven: true });
        // Private again; the list and the details are still those of before.
        await look_('private again', { ...isPublic, projects: flags(false), details: [detail(now, 24), ruleDetail(now, 27)] }, { onTile: false, inModal: false, inSeven: false });
        // The modal stays open while the details are read again.
        await showTab(page, 'rules');
        await supply(page, { view: { ...all, details: [ruleDetail(none, 30)] } });
        await openTile(page, of.text);
        for (const [content, order] of [['reading', 31], ['unread', 31]]) {
          await supply(page, { view: { ...all, ...isPublic, details: [ruleDetail(none, order, content)] } });
          const { facts } = await look(page);
          has(`open, ${content}`, Object.keys(facts).join(), 'Public projects', false);
        }
        await closeModal(page);
        assertOnlyApproved(await messageOf(page, other), 'the message, at the end');
        await wouldBeHeard(page);
        assert.deepEqual(await heardAll(page, [{ of: other }]), heard, 'no message is announced again');
      });
      assert.deepEqual(wrong, []);
    });

    test(`the question about public projects, ${which}: once it is over, a second reading does not ask it again, and says nothing of who has the rule`, async () => {
      const LINE = { one: TO_COME.NO_PROJECT_YET, all: 'Your private projects follow it already.' }[which];
      const ASKS = { one: 'Give this rule to the public project?', all: 'Give this rule to public projects too?' }[which];
      const NAMES = { one: 'Rule for docs-site', all: 'Rule for all projects' }[which];
      const wrong = [];
      await openScreen(gallery, { view: base }, async (page) => {
        await showTab(page, 'rules');
        let order = 10;
        const next = () => (order += 1);
        const ways = {
          ...KNOWN,
          // The flag is known before the details are read again (host duty 10).
          ...(which === 'one' ? { 'a private project': () => ({ projects: projects({ [DOCS_SITE.id]: false }) }), 'a project that is not in the list': () => ({ projects: projects({ [DOCS_SITE.id]: null }) }) } : { 'no public project': () => ({ projects: projects({ [DOCS_SITE.id]: false, [STARTER_KIT.id]: false }) }) }),
        };
        for (const [way, news] of Object.entries(ways)) {
          await supply(page, { view: { ...base, details: [ruleDetail(now, next())] } });
          await openTile(page, of.text);
          await press(page, 'Give it to public projects');
          const asked = await look(page);
          assert.equal(asked.title, ASKS, `${way}: before`);
          assertSays(asked.line, `${way}: before`, LINE);
          const known = { ...base, details: [ruleDetail(now, order)], ...news(now, next()) };
          await supply(page, { view: known });
          const { projects: flags } = known;
          if (way === 'the yes of Eve, in the list') {
            // The rows with content go by the details; the host reads them again (host duty 11).
            const { title, rows } = await look(page);
            assert.deepEqual([title, rows], [ASKS, []], 'row 15');
          }
          for (const [what, content, row] of [['being read', 'reading', '9'], ['could not be read', 'unread', '10']]) {
            // The preview is there, and it is not shown.
            await supply(page, { view: { ...base, projects: flags, details: [ruleDetail(now, next(), content)] } });
            const { title, line, rows, text, all } = await look(page);
            assert.ok(rows.includes(row), `${way}, ${what}: row ${row}; there is ${rows}`);
            const where = `${way}, ${what}`;
            if (title !== 'Public projects') wrong.push(`${where}: the title is "${title}"`);
            if (!line.includes(NAMES) || line.includes(LINE)) wrong.push(`${where}: the line is "${line}"`);
            for (const each of [TO_COME.NO_PROJECT_YET, 'Anyone can read this text once an agent uses it']) if (all.includes(each)) wrong.push(`${where}: "${each}"`);
            assertSays(text, where, of.text);
          }
          // Newer details show that the yes is still needed, and the project is public: it is asked again.
          await supply(page, { view: { ...base, details: [ruleDetail(now, next())] } });
          const back = await look(page);
          if (back.title !== ASKS || !back.line.includes(LINE)) wrong.push(`${way}, newer details: "${back.title}", "${back.line}"`);
          await closeModal(page);
        }
        // Nothing is known against it: a second reading asks on.
        await openTile(page, of.text);
        await press(page, 'Give it to public projects');
        for (const content of ['reading', 'unread']) {
          await supply(page, { view: { ...base, details: [ruleDetail(now, next(), content)] } });
          const { title, line } = await look(page);
          assert.equal(title, ASKS, content);
          assertSays(line, content, LINE);
        }
      });
      assert.deepEqual(wrong, []);
    });
  }

  // ---- what was read of a version stays known ----

  /** By the name of the row, where the details do not decide: what the host supplies, with the number of the details. */
  const UNREAD_ROWS = {
    'row 9, being read': (read_, of, order) => ({ details: [read_(of, order, 'reading')] }),
    'row 10, unread': (read_, of, order) => ({ details: [read_(of, order, 'unread')] }),
    'row 9, no details': () => ({ details: [] }),
  };
  /** What `check` throws goes to `wrong`, so that one page tells of all of them. */
  const collects = (wrong) => (check) => {
    try {
      check();
    } catch (error) {
      if (error.code !== 'ERR_ASSERTION') throw error;
      wrong.push(error.message.split('\n')[0].slice(0, 300));
    }
  };

  for (const which of ['one', 'all']) {
    test(`what was read of a version stays known, ${which}: a waiting rule that was answered elsewhere shows this version alone while its details do not decide`, async () => {
      const of = which === 'one' ? own : forEveryone;
      const inForce = approved({ id: 'v-old', rule: of.rule, project: of.project, appliesToPublicProject: true, text: 'The text before.' });
      const content = { ...touches, inForce };
      const now = { ...of, state: 'in-force', answer: EVE };
      const tile = proposal(of, true);
      const base = view({ proposals: read([tile]), rules: read([inForce]), details: [detail(of, 5, content)], previews: [preview(of, 6, leavesOut(of))] });
      const ways = {
        'in the list of approved rules': () => ({ rules: read([now]) }),
        'it left its list': () => ({ proposals: read([]) }),
        'approved, in the details of another rule': (order) => ({ more: [detail(publicVersion({ id: 'v-later', rule: of.rule, number: 9 }), order, { inForce: now })] }),
      };
      const wrong = [];
      const check = collects(wrong);
      await openScreen(gallery, { view: base }, async (page) => {
        await openTile(page, of.text);
        let order = 10;
        const next = () => (order += 1);
        const isAlone = async (where, sentence) => {
          const now_ = await look(page);
          assertSays(now_.all, where, of.text, sentence);
          check(() => assertNothingToCome(now_.all, where));
          check(() => assertSilent(now_.all, where, 'The text before.', 'The newer one of those.'));
        };
        const isOpen = async (where) => assertSays((await look(page)).all, where, TO_COME.AFTER_HEADING, 'The text before.', TO_COME.ENDS_HEADING);
        await isOpen('at the start');
        for (const [way, news] of Object.entries(ways)) {
          const { more = [], ...lists } = news(next());
          // First this, then the details are read again.
          await supply(page, { view: { ...base, ...lists, details: [...base.details, ...more] } });
          // Details that are there decide, whatever the list of approved rules says (host duty 11).
          if (lists.rules) await isOpen(`${way}, row 15`);
          for (const [row, unread] of Object.entries(UNREAD_ROWS)) {
            const { details } = unread(detail, of, next());
            await supply(page, { view: { ...base, ...lists, details: [...details, ...more] } });
            await isAlone(`${way}, ${row}`, row.includes('unread') ? 'The details could not be read' : 'being read');
          }
          await supply(page, { view: { ...base, details: [detail(of, next(), content)] } });
          await isOpen(`${way}, then newer details`);
        }
        const approvedNow = { ...base, rules: read([now]) };
        await press(page, 'Approve');
        await supply(page, { view: approvedNow });
        await isAlone('row 1, on its way', of.text);
        await supply(page, { view: { ...approvedNow, results: [result(of, 'approve', 90, { is: 'lost' })] } });
        await isAlone('row 4, lost', 'Studio does not know if your answer arrived');
        for (const [row, status] of [[3, 'offline'], [2, 'signed-out']]) {
          await supply(page, { status });
          assert.deepEqual((await look(page)).rows, [String(row)], status);
          await isAlone(`row ${row}, ${status}`, of.text);
        }
        await supply(page, { status: 'ready', view: { ...approvedNow, results: [result(of, 'approve', 91, refused('record-changed'))] } });
        assert.deepEqual((await look(page)).rows, ['5'], 'a refusal, and nothing was read since');
        await isAlone('row 5, the rule changed', of.text);
      });
      assert.deepEqual(wrong, []);
    });

    test(`what was read of a version stays known, ${which}: an approved rule that does not count any more says nothing of public projects or of the version that waits while its details do not decide`, async () => {
      const of = { ...(which === 'one' ? mine : forAll), publicApproval: PUBLIC_YES };
      const newer = { ...of, id: 'v-newer', number: of.number + 1, text: 'The newer text.' };
      const waits = publicVersion({ id: newer.id, rule: of.rule, number: newer.number, project: of.project, text: newer.text });
      const content = { waiting: { id: waits.id, version: waits } };
      const base = view({ rules: read([of]), details: [ruleDetail(of, 5, content)], previews: [preview(of, 6)] });
      const ways = {
        'a newer one in the list': () => ({ rules: read([newer]) }),
        'it left its list': () => ({ rules: read([]) }),
        'not in force, in the list': () => ({ rules: read([{ ...of, state: 'ended' }]) }),
      };
      const wrong = [];
      const check = collects(wrong);
      const texts = [HAVE, TO_COME.WAITS_FOR_IT, newer.text];
      await openRule(gallery, base, of, async (page) => {
        let order = 10;
        const next = () => (order += 1);
        const facts = async () => {
          const now = await look(page);
          return `${now.all} ${JSON.stringify(now.facts)}`;
        };
        const isAlone = async (where, sentence) => {
          const all = await facts();
          assertSays(all, where, of.text, sentence);
          for (const each of texts) check(() => assertSilent(all, where, each));
        };
        const isOpen = async (where) => assertSays(await facts(), where, ...texts);
        await isOpen('at the start');
        for (const [way, lists] of Object.entries(ways)) {
          await supply(page, { view: { ...base, ...lists() } });
          for (const [row, unread] of Object.entries(UNREAD_ROWS)) {
            await supply(page, { view: { ...base, ...lists(), ...unread(ruleDetail, of, next()) } });
            await isAlone(`${way}, ${row}`, row.includes('unread') ? 'The details could not be read' : 'being read');
          }
          await supply(page, { view: { ...base, details: [ruleDetail(of, next(), content)] } });
          await isOpen(`${way}, then newer details`);
        }
        // The version that waits was answered: only that part goes, also where the details decide.
        const answered = { ...base, details: [ruleDetail(of, order, content), detail(waits, next(), 'gone')] };
        await supply(page, { view: answered });
        const open = await facts();
        assertSays(open, 'row 15', HAVE);
        check(() => assertSilent(open, 'row 15, the version that waited is gone', TO_COME.WAITS_FOR_IT, newer.text));
        await press(page, 'Stop this rule');
        const confirming = await facts();
        assertSays(confirming, 'the confirmation', of.text);
        check(() => assertSilent(confirming, 'the confirmation', TO_COME.WAITS_AND_GOES, newer.text));
        await press(page, 'Stop this rule');
        const stopping = { ...base, rules: read([newer]) };
        await supply(page, { view: stopping });
        await isAlone('row 1, on its way', of.text);
        await supply(page, { view: { ...stopping, results: [result(of, 'stop', 90, { is: 'lost' })] } });
        await isAlone('row 4, lost', 'Studio does not know if your answer arrived');
        for (const [row, status] of [[3, 'offline'], [2, 'signed-out']]) {
          await supply(page, { status });
          assert.deepEqual((await look(page)).rows, [String(row)], status);
          await isAlone(`row ${row}, ${status}`, of.text);
        }
        await supply(page, { status: 'ready', view: { ...stopping, results: [result(of, 'stop', 91, refused('record-changed'))] } });
        assert.deepEqual((await look(page)).rows, ['5'], 'a refusal, and nothing was read since');
        await isAlone('row 5, the rule changed', of.text);
      });
      assert.deepEqual(wrong, []);
    });
  }

  test('after "newer-version" the modal never shows the text of the old version as that of the newer one, for a waiting and an approved rule', async () => {
    const wrong = [];
    const check = collects(wrong);
    for (const [what, of, read_, lists, action, buttons] of [
      ['a waiting rule', own, detail, (...all) => ({ proposals: read(all.map((each) => proposal(each))) }), 'approve', ['Approve']],
      ['an approved rule', mine, ruleDetail, (...all) => ({ rules: read(all) }), 'stop', ['Stop this rule', 'Stop this rule']],
    ]) {
      const newer = { ...of, id: 'v-dates-3', number: 3, text: 'The newer text.' };
      const base = view({ ...lists(of), details: [read_(of, 5)], previews: [preview(of, 6), preview(newer, 7)] });
      await openScreen(gallery, { view: base }, async (page) => {
        if (read_ === ruleDetail) await showTab(page, 'rules');
        await openTile(page, of.text);
        for (const each of buttons) await press(page, each);
        const heard = { ...base, results: [result(of, action, 9, refused('newer-version', { next: { kind: read_(of, 1).kind, id: newer.id } }))] };
        const reads = async (where, content, order, more = {}) => {
          await supply(page, { view: { ...heard, ...more, details: content === null ? heard.details : [read_(newer, order, content)] } });
          const { all } = await look(page);
          check(() => assertSilent(all, `${what}, ${where}`, of.text));
          return all;
        };
        await reads('nothing was read of it', null);
        await reads('it is being read', 'reading', 12);
        const boxes = await page.locator('studio-rules-screen ocelle-dialog ocelle-notice:visible').evaluateAll((all) => all.map((each) => each.getBoundingClientRect()).map(({ top, bottom }) => ({ top, bottom })));
        check(() => assert.ok(boxes.length === 2 && boxes[1].top - boxes[0].bottom >= 4, `${what}: two boxes that do not touch: ${JSON.stringify(boxes)}`));
        await reads('it could not be read', 'unread', 12);
        await reads('gone', 'gone', 13);
        await reads('gone, and read again', 'reading', 14);
        assertSays(await reads('with a new list', 'reading', 14, lists(newer)), `${what}, with a new list`, newer.text);
        assertSays(await reads('its details', {}, 15, lists(newer)), `${what}, its details`, newer.text);
        assertSays(await reads('read once more', 'reading', 16, lists()), `${what}, read once more`, newer.text);
      });
    }
    assert.deepEqual(wrong, []);
  });

  test('a rule that was stopped, and its details then show another state: its tile and its modal do not say that public projects do not get it yet', async () => {
    for (const of of [mine, forAll]) {
      const base = view({ rules: read([of]), details: [ruleDetail(of, 5)] });
      await openRule(gallery, base, of, async (page) => {
        for (const name of ['Stop this rule', 'Stop this rule']) await press(page, name);
        const stored = { ...base, results: [result(of, 'stop', 9, { is: 'stored', version: null })] };
        for (const [what, content] of [['another state', ruleDetail({ ...of, state: 'ended' }, 12)], ['being read', ruleDetail(of, 13, 'reading')], ['could not be read', ruleDetail(of, 13, 'unread')]]) {
          await supply(page, { view: { ...stored, details: [content] } });
          assertSilent(await tileOf(page, of), `the tile, ${what}`, ...YET_TAGS);
          assertSilent(await readRule(page, of), `the modal, ${what}`, ...YET_WORDS);
        }
      });
    }
  });

  test('the yes for public projects did not count, and the host still has the details of the waiting rule: "You can answer again", also when it takes the list and the details away', async () => {
    const [{ of, now, content }] = several('one', ['of both']);
    const base = view({ proposals: read([proposal(of, true)]), details: [detail(of, 1, content)] });
    await openScreen(gallery, { view: base }, async (page) => {
      await openTile(page, of.text);
      await press(page, 'Approve');
      const next = { ...base, proposals: read([]), rules: read([now]), previews: [preview(of, 10)], results: [result(of, 'approve', 9, { is: 'stored', version: now })] };
      await supply(page, { view: next });
      await press(page, 'Give it to public projects');
      await closeModal(page);
      const heard = { ...next, results: [...next.results, result(of, 'give-to-public', 12, { is: 'no-proof' })] };
      for (const [what, more] of [['with the old details', {}], ['without the list and the details', { rules: { state: 'unread' }, details: [] }]]) {
        await supply(page, { view: { ...heard, ...more } });
        const all = await messages(page);
        assertSays(all.find((each) => each.includes('did not count')) ?? 'no message', what, of.text, 'You can answer again.');
      }
    });
  });

  test('messages about answers that did not count: what the person can do is there only while the rule can still be answered', async () => {
    const waits = (name, outcome, happened, can, news) => ({ name, outcome, happened, can, news });
    const wrong = [
      waits('no proof, open', () => ({ is: 'no-proof' }), 'Your answer did not count.', 'You can answer again.', null),
      waits('no proof, gone', () => ({ is: 'no-proof' }), 'Your answer did not count.', 'You can answer again.', 'gone'),
      waits('no proof, approved', () => ({ is: 'no-proof' }), 'Your answer did not count.', 'You can answer again.', { state: 'in-force', answer: EVE }),
      waits('no proof, rejected', () => ({ is: 'no-proof' }), 'Your answer did not count.', 'You can answer again.', { state: 'rejected', answer: { ...EVE, yes: false } }),
      waits('no proof, answered, and its state is the old one', () => ({ is: 'no-proof' }), 'Your answer did not count.', 'You can answer again.', { answer: EVE }),
      waits('no proof, not in the list any more', () => ({ is: 'no-proof' }), 'Your answer did not count.', 'You can answer again.', 'left'),
      waits('no proof, ended', () => ({ is: 'no-proof' }), 'Your answer did not count.', 'You can answer again.', { state: 'ended' }),
      waits('not taken, gone', () => refused('something-else'), 'Kiblet did not take your answer', 'You can answer again.', 'gone'),
      waits('not stored, gone', () => ({ is: 'not-stored' }), 'Your answer was not stored.', 'You can answer again.', 'gone'),
      waits('wait, gone', () => refused('wait', { seconds: 30 }), 'Kiblet needs a short break', 'Try again in 30 seconds.', 'gone'),
      waits('reach, gone', () => refused('reach'), 'So you cannot approve it like this.', 'You can reject it.', 'gone'),
      waits('own answer, gone', () => refused('separate-yes'), 'Public projects need a yes of their own for this rule', 'You can approve it without the public project.', 'gone'),
      waits('own answer, approved', () => refused('separate-yes'), 'Public projects need a yes of their own for this rule', 'You can approve it without the public project.', { state: 'in-force', answer: EVE }),
      waits('replaced, gone', () => refused('replaced-not-in-force'), 'So you cannot approve this one.', 'You can reject it and write it as a new rule.', 'gone'),
    ].map((each, index) => ({ ...each, of: version({ id: `v-w${index}`, rule: `r-w${index}`, text: `Waiting: ${each.name}.` }) }));
    const stops = approved({ id: 'v-stops', rule: 'r-stops', text: 'Approved: a stop.' });
    const gives = approved({ id: 'v-gives', rule: 'r-gives', text: 'Approved: a gift.', appliesToPublicProject: true });
    const rules = [
      { of: stops, action: 'stop', by: ['Stop this rule', 'Stop this rule'], news: 'gone' },
      { of: gives, action: 'give-to-public', by: ['Give it to public projects', 'Give it to public projects'], news: { publicApproval: PUBLIC_YES } },
    ].map((each) => ({ ...each, outcome: () => ({ is: 'no-proof' }), happened: 'Your answer did not count.', can: 'You can answer again.' }));
    const all = [...wrong, ...rules];
    const base = view({ proposals: read(wrong.map(({ of }) => proposal(of))), rules: read([stops, gives]), details: [...wrong.map(({ of }, index) => detail(of, index + 1)), ruleDetail(stops, 20), ruleDetail(gives, 21)], previews: [preview(gives, 22)] });
    await openScreen(gallery, { view: base }, async (page) => {
      await answerAll(page, wrong, 'Approve');
      await showTab(page, 'rules');
      await answerAll(page, rules);
      const results = all.map(({ of, action = 'approve', outcome }, index) => result(of, action, index + 40, outcome()));
      await supply(page, { view: { ...base, results } });
      for (const { of, happened, can } of all) assertSays(await messageOf(page, of), of.text, happened, can);
      const heard = await heardAll(page, all);
      const newer = ({ of, news, action }, index) => (action === undefined ? detail : ruleDetail)(typeof news === 'string' ? of : { ...of, ...news }, index + 60, typeof news === 'string' ? news : {});
      const [left] = all.filter(({ news }) => news === 'left');
      const details = all.map((each, index) => (each === left ? base.details[index] : newer(each, index))).filter((_, index) => all[index].news !== null);
      await supply(page, { view: { ...base, results, details, proposals: read(base.proposals.items.filter(({ id }) => id !== left.of.id)) } });
      for (const { of, happened, can, news } of all) {
        const text = await messageOf(page, of);
        assertSays(text, of.text, happened);
        if (news === null) assertSays(text, of.text, can);
        else assertNothingToCome(text, of.text);
      }
      await wouldBeHeard(page);
      assert.deepEqual(await heardAll(page, all), heard, 'no message is announced again');
    });
  });
});
