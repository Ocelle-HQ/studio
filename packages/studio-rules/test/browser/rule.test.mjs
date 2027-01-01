// Approved rules and the question about public projects, in the browser (US4, FR-009, FR-013, FR-036): the tiles, the modal,
// stopping, what public projects would get, and that everything a yes covers is visible and has its mark and warning.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { sameItem } from '../../src/logic/differences.ts';
import { sentEvents, startGallery, supply } from '../support/gallery.mjs';
import * as dataHelpers from '../support/data.mjs';
import { DOCS_SITE, STARTER_KIT, WEBSHOP, approved, detail, preview, projects, proposal, publicVersion, read, result, variant, version, view } from '../support/data.mjs';
import * as screenHelpers from '../support/screen.mjs';
import { atRest, count, modal, modalText, openScreen, openTile, press, selectedTab, tiles } from '../support/screen.mjs';

// The base of this phase does not have all helpers. So the new ones are looked up when a test uses them, not while the file
// loads: there each test runs, and fails for what the screen does not do.
const { PUBLIC_YES } = dataHelpers;
const forDocs = (...of) => dataHelpers.forDocs(...of);
const ruleDetail = (...of) => dataHelpers.ruleDetail(...of);
const changesOf = (...of) => dataHelpers.changesOf(...of);
const hiddenIn = (...of) => dataHelpers.hiddenIn(...of);
const marksOf = (...of) => screenHelpers.marksOf(...of);
const openRule = (...of) => screenHelpers.openRule(...of);
const showApproved = (...of) => screenHelpers.showApproved(...of);

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

const includes = (text, ...parts) => {
  for (const part of parts) assert.ok(text.includes(part), `"${part}" is not there; there is: ${text}`);
};
const lacks = (text, ...parts) => {
  for (const part of parts) assert.ok(!text.includes(part), `"${part}" is there: ${text}`);
};
const WARNING = 'This rule has a character you cannot see';
const named = ({ id, name }) => ({ id, name });
const lastSent = async (page) => {
  const { name, detail: sent } = (await sentEvents(page)).at(-1);
  return [name, sent];
};

const own = approved({ id: 'v-dates-2', rule: 'r-dates', number: 2, text: publicVersion().text, project: { ...DOCS_SITE }, appliesToPublicProject: true });
const forAll = approved({ appliesToPublicProject: true });
const open = (of, use, content = {}, more = {}) => openRule(gallery, view({ rules: read([of]), details: [ruleDetail(of, 5, content)], ...more }), of, use);

// ---- the tiles (US4-1) ----

test('a tile shows the text, where the rule counts and since when; its tags say who does not get it', async () => {
  const rules = [
    forAll,
    own,
    approved({ id: 'v-both', rule: 'r-both', text: 'Public projects have this.', appliesToPublicProject: true, publicApproval: PUBLIC_YES }),
    approved({ id: 'v-private', rule: 'r-private', text: 'Only for webshop.', project: { ...WEBSHOP } }),
    approved({ id: 'v-high', rule: 'r-high', text: 'This comes first.', priority: 'P0', answer: { yes: true, by: 'Ada', at: '2026-12-30T08:00:00Z' } }),
    approved({ id: 'v-hidden', rule: 'r-hidden', text: 'Kiblet names a field.', hiddenCharacters: ['reason'] }),
  ];
  await openScreen(gallery, { view: view({ rules: read(rules) }) }, async (page) => {
    await showApproved(page);
    assert.ok((await selectedTab(page)).includes('6'));
    const shown = await tiles(page);
    assert.deepEqual(shown.map(({ id }) => id), ['v-high', forAll.id, own.id, 'v-both', 'v-private', 'v-hidden']);
    const of = (id) => shown.find((each) => each.id === id).text;
    includes(of(forAll.id), forAll.text, 'All projects', 'Approved 3 December', 'Private projects only');
    includes(of(own.id), 'docs-site', 'Approved 3 December', 'Public project', 'No project gets it yet');
    lacks(of(own.id), 'Private projects only');
    for (const id of ['v-both', 'v-private']) lacks(of(id), 'Private projects only', 'No project gets it yet');
    includes(of('v-private'), 'webshop');
    includes(of('v-high'), 'High priority', 'Approved Today, 09:00');
    includes(of('v-hidden'), 'Check the text');
    for (const { text } of shown) lacks(text, 'New', 'Changes a rule', 'Not answered');
  });
});

// ---- the modal (US4-2) ----

test('an approved rule shows the same facts as a waiting one, its version, who approved it and when', async () => {
  const link = { kind: 'needs', rule: 'r-other', version: 'v-other', part: 'one part' };
  const of = approved({ number: 4, project: { ...WEBSHOP }, links: [link], priority: 'P1' });
  await open(of, async (page) => {
    const { title, text, facts, actions } = await modal(page);
    assert.equal(title, 'Approved rule');
    includes(text, 'The rule, word for word', of.text, of.reason, 'needs', 'one part', 'v-other');
    assert.deepEqual(facts, {
      'Counts for': 'webshop, a private project',
      Priority: 'P1',
      'Public projects': 'None',
      'Kind of work': 'code',
      Files: 'src/',
      Version: '4',
      'Proposed by': 'Claude Code on webshop, Today, 09:12',
      'Approved by': 'Ada, 3 December, 10:00',
      'Comes from': 'Review of pull request 41',
    });
    assert.deepEqual(actions, ['Change', 'Stop this rule']);
  });
});

test('whether public projects get it, and what is offered then', async () => {
  for (const [of, fact, actions, says] of [
    [forAll, 'Do not get it yet', ['Change', 'Give it to public projects', 'Stop this rule'], null],
    [own, 'Do not get it yet', ['Change', 'Give it to public projects', 'Stop this rule'], 'The project is public, so it does not get this rule yet.'],
    [forDocs({ publicApproval: PUBLIC_YES }), 'Get it too, approved by Ada, 4 December, 10:00', ['Change', 'Stop this rule'], null],
  ]) {
    await open(of, async (page) => {
      const now = await modal(page);
      assert.deepEqual([now.facts['Public projects'], now.actions], [fact, actions]);
      if (says !== null) includes(now.text, says);
      else lacks(now.text, 'does not get this rule yet');
    });
  }
});

test('a version that waits is shown with its text; without a text the rule cannot be stopped', async () => {
  const waiting = { id: 'v-dates-3', version: publicVersion({ id: 'v-dates-3', text: 'The version that waits.' }) };
  await open(own, async (page) => includes(await modalText(page), 'A new version waits for you', 'The version that waits.'), { waiting });
  await open(own, async (page) => {
    const { text, actions } = await modal(page);
    includes(text, 'Studio cannot show this rule.', 'so you cannot stop this rule now');
    assert.deepEqual(actions, ['Give it to public projects']);
  }, { waiting: { id: 'v-dates-3', version: null } });
});

test('the states of an approved rule speak of an approved rule, not of one that waits', async () => {
  for (const [content, words, actions] of [
    ['gone', 'This rule does not count any more', []],
    ['reading', 'The rest is being read', []],
    ['unread', 'The details could not be read', ['Read it again']],
    [{ version: forDocs({ state: 'paused' }) }, 'Studio does not know the state of this rule', []],
  ]) {
    await open(own, async (page) => {
      const now = await modal(page);
      includes(now.text, words, own.text);
      lacks(now.text, 'no longer waits', 'approve this one', 'you cannot answer');
      assert.deepEqual(now.actions, actions);
    }, content);
  }
  await open(own, async (page) => {
    await supply(page, { status: 'offline' });
    lacks(await modalText(page), 'you cannot answer it');
    includes(await modalText(page), 'Studio cannot reach your Kiblet');
  });
});

test('"Read it again" in an approved rule asks for that rule', async () => {
  await open(own, async (page) => {
    await press(page, 'Read it again');
    assert.deepEqual(await lastSent(page), ['studio-rules-open-item', { kind: 'rule', id: own.id }]);
  }, 'unread');
});

// ---- stopping (US4-6) ----

test('stopping: the confirmation has the text and says what follows; only its button sends', async () => {
  await open(own, async (page) => {
    const before = (await sentEvents(page)).length;
    await press(page, 'Stop this rule');
    const asks = await modal(page);
    assert.equal(asks.title, 'Stop this rule?');
    includes(asks.text, 'No project gets it any more. If you want it back, write it again.', own.text);
    lacks(asks.text, 'goes away too');
    assert.deepEqual(asks.actions, ['Stop this rule', 'Back']);
    await press(page, 'Back');
    assert.equal((await modal(page)).title, 'Approved rule');
    await press(page, 'Stop this rule');
    await page.keyboard.press('Escape');
    await atRest(page);
    assert.equal((await modal(page)).title, 'Approved rule');
    assert.equal((await sentEvents(page)).length, before, 'nothing was sent');
    await press(page, 'Stop this rule');
    await press(page, 'Stop this rule');
    assert.deepEqual((await sentEvents(page)).slice(before).map(({ name, detail: sent }) => [name, sent]), [['studio-rule-stop', { version: own.id }]]);
    includes(await modalText(page), 'Your answer is on its way');
  });
});

test('stopping while a version waits: the confirmation shows its whole text and says that it goes away too (FR-036)', async () => {
  const long = `${'A long text that waits. '.repeat(60)}The last word.`;
  await open(own, async (page) => {
    await press(page, 'Stop this rule');
    includes(await modalText(page), own.text, 'A newer version waits. It goes away too.', 'The last word.');
  }, { waiting: { id: 'v-dates-3', version: publicVersion({ id: 'v-dates-3', text: long }) } });
});

test('the confirmation has the warning before each text with a hidden character', async () => {
  const of = forDocs({ text: 'Dates are\u200B written out.' });
  const data = view({ rules: read([of]), details: [ruleDetail(of, 5, { waiting: { id: 'v-dates-3', version: publicVersion({ id: 'v-dates-3', text: 'It waits\u200B here.' }) } })] });
  await openRule(gallery, data, { text: 'Dates are' }, async (page) => {
    await press(page, 'Stop this rule');
    assert.deepEqual(await marksOf(page), { marks: 2, unwarned: 0 });
    assert.equal((await modalText(page)).split(WARNING).length - 1, 2);
  });
});

// ---- the question about public projects (US4-3 to US4-5, US4-7) ----

/** The question from an approved rule, with this preview. */
const asked = (of, content, use, more = {}) =>
  open(of, async (page) => {
    await press(page, 'Give it to public projects');
    return use(page, view({ rules: read([of]), details: [ruleDetail(of, 5)], previews: [preview(of, 6, content)], ...more }));
  }, {}, { previews: [preview(of, 6, content)], ...more });

test('the question shows what they would get, who gets it and what is left out; its events are exact', async () => {
  const link = { kind: 'needs', rule: 'r-other', version: 'v-other', part: 'one part' };
  const content = [variant(forAll, { projects: [DOCS_SITE, STARTER_KIT].map(named), leftOut: [{ link, canAppear: false }, { link: { ...link, part: 'another part' }, canAppear: true }] })];
  await asked(forAll, content, async (page) => {
    assert.deepEqual(await lastSent(page), ['studio-rule-read-public-preview', { version: forAll.id }]);
    const { title, text, facts, actions } = await modal(page);
    assert.equal(title, 'Give this rule to public projects too?');
    includes(text, 'Your private projects follow it already.', 'What public projects get', forAll.text, 'These projects get this: docs-site, starter-kit');
    includes(text, 'Where it comes from is left out.', 'one part', 'another part, v-other. It can appear there later without another yes.');
    includes(text, 'Anyone can read this text once an agent uses it in a public project. Check that it says nothing private.');
    lacks(text, 'You approved it.', forAll.source, 'stay without');
    assert.deepEqual([facts.Why, facts.Priority, facts['Kind of work'], facts.Files], [forAll.reason, 'Normal (P2)', 'code', 'src/']);
    assert.deepEqual(actions, ['Give it to public projects', 'Private projects only']);
    await press(page, 'Give it to public projects');
    assert.deepEqual(await lastSent(page), ['studio-rule-give-to-public', { version: forAll.id, shown: { detail: 5, preview: 6 } }]);
    const after_ = await modal(page);
    includes(after_.text, 'Your answer is on its way');
    assert.deepEqual(after_.actions, [], 'after the yes nothing says that private projects only get it');
  });
});

test('"Private projects only", "Not now", Escape and the close button send nothing', async () => {
  for (const [of, name] of [[forAll, 'Private projects only'], [own, 'Not now']]) {
    for (const leave of [(page) => press(page, name), (page) => press(page, 'Close'), (page) => page.keyboard.press('Escape').then(() => atRest(page))]) {
      await asked(of, [variant(of)], async (page) => {
        const before = (await sentEvents(page)).length;
        await leave(page);
        assert.deepEqual([await modal(page), (await sentEvents(page)).length], [null, before]);
      });
    }
  }
});

test('for one public project the question says that no project gets the rule yet', async () => {
  await asked(own, [variant(own)], async (page) => {
    const { title, text, actions } = await modal(page);
    assert.equal(title, 'Give this rule to the public project?');
    includes(text, 'No project gets the rule yet.');
    lacks(text, 'Your private projects follow it already.');
    assert.deepEqual(actions, ['Give it to public projects', 'Not now']);
  });
});

test('after an approval the question follows by itself; what public projects lost is said beside the button (US4-4)', async () => {
  const of = version({ project: null, appliesToPublicProject: true });
  const stored = { ...of, state: 'in-force', answer: { yes: true, by: 'Ada', at: '2026-12-30T10:00:00Z' } };
  for (const publicApproval of [null, PUBLIC_YES]) {
    const inForce = approved({ rule: of.rule, appliesToPublicProject: true, publicApproval });
    const data = view({ proposals: read([proposal(of, true)]), details: [detail(of, 5, { inForce })] });
    await openScreen(gallery, { view: data }, async (page) => {
      await openTile(page, of.text);
      await press(page, 'Approve');
      const before = (await sentEvents(page)).length;
      const next = { ...data, proposals: read([]), rules: read([stored]), results: [result(of, 'approve', 9, { is: 'stored', version: stored })] };
      await supply(page, { view: next });
      const first = await modal(page);
      assert.equal(first?.title, 'Give this rule to public projects too?');
      includes(first.text, 'You approved it.', of.text, 'What public projects get is not here yet');
      lacks(first.text, 'could not be read');
      assert.deepEqual(first.actions, ['Read it again', 'Private projects only']);
      await supply(page, { view: { ...next, previews: [preview(of, 10, 'reading')] } });
      const reading = await modal(page);
      includes(reading.text, 'What public projects get is being read');
      assert.deepEqual(reading.actions, ['Private projects only']);
      await supply(page, { view: { ...next, previews: [preview(of, 10)] } });
      const { text, actions } = await modal(page);
      assert.deepEqual(actions, ['Give it to public projects', 'Private projects only']);
      assert.equal(text.includes('If you do not give it to them, public projects stay without the rule they lost.'), publicApproval !== null, text);
      assert.equal((await sentEvents(page)).length, before, 'the screen sends nothing by itself');
      await press(page, 'Give it to public projects');
      assert.deepEqual(await lastSent(page), ['studio-rule-give-to-public', { version: of.id, shown: { detail: null, preview: 10 } }]);
    });
  }
});

test('"Read it again" in the question asks for the preview', async () => {
  await asked(own, 'unread', async (page, data) => {
    await supply(page, { view: { ...data, previews: [preview(own, 8, 'unread')] } });
    const before = (await sentEvents(page)).length;
    await press(page, 'Read it again');
    const sent = (await sentEvents(page)).slice(before);
    assert.deepEqual(sent.map(({ name, detail: of }) => [name, of]), [['studio-rule-read-public-preview', { version: own.id }]]);
  });
});

test('each part of a preview has its projects as its heading, and everything that these would get', async () => {
  const rule = (text, over = {}) => ({ ...variant(forAll).rule, text, ...over });
  const parts = [
    variant(forAll, { projects: [named(DOCS_SITE)], rule: rule('First part.') }),
    variant(forAll, { projects: [named(STARTER_KIT)], rule: rule('Second part.', { reason: 'Another reason.', priority: 'P0', kinds: ['text'], paths: ['docs/'] }) }),
    variant(forAll, { projects: [], rule: rule('Third part.') }),
  ];
  await asked(forAll, parts, async (page) => {
    const headings = await page.locator('studio-rules-screen ocelle-dialog h4').allTextContents();
    assert.deepEqual(headings.map((each) => each.replace(/\s+/g, ' ').trim()), ['These projects get this: docs-site', 'These projects get this: starter-kit', 'Public projects you make later get this:']);
    const words = await modalText(page);
    const places = ['docs-site', 'First part.', 'starter-kit', 'Second part.', 'Another reason.', 'High (P0), given first', 'docs/', 'Public projects you make later', 'Third part.'].map((part) => words.indexOf(part));
    assert.ok(places.every((at) => at >= 0), words);
    assert.deepEqual([...places].sort((a, b) => a - b), places, words);
  });
  await asked(forAll, parts.slice(0, 1), async (page) => assert.equal(await page.locator('studio-rules-screen ocelle-dialog h4').count(), 0, 'a single part needs no heading'));
});

test('a preview without any part says so', async () => {
  await asked(forAll, [], async (page) => includes(await modalText(page), 'No public project gets it now.'));
});

test('a private project is apart, found by its id: a public one with the same name is in the other list, and an unknown one too', async () => {
  const twin = { id: 'p-twin', name: 'webshop', public: true, kinds: [] };
  const content = [variant(forAll, { projects: [named(DOCS_SITE), named(WEBSHOP), named(twin), { id: 'p-unknown', name: 'elsewhere' }] })];
  await asked(forAll, content, async (page) => {
    assert.match(await modalText(page), /These projects get this: docs-site, webshop, elsewhere\s*These would get this if they became public: webshop(?!,)/);
  }, { projects: [...projects(), twin] });
});

test('a private project of the preview becomes public: the modal names it and offers no yes until the person goes on', async () => {
  await asked(forAll, [variant(forAll, { projects: [DOCS_SITE, WEBSHOP].map(named) })], async (page, data) => {
    await supply(page, { view: { ...data, projects: projects({ [WEBSHOP.id]: true }) } });
    const { text, actions } = await modal(page);
    includes(text, 'This rule has changed', 'webshop is public now.');
    lacks(text, 'The change is in details that are not shown here.');
    assert.deepEqual(actions, ['Go on with the new state', 'Private projects only']);
    await press(page, 'Go on with the new state');
    includes(await modalText(page), 'These projects get this: docs-site, webshop');
    assert.equal(await count(page, 'button', 'Give it to public projects'), 1);
  });
});

test('a changed project with a hidden character in its name: the warning is before the sentence that names it', async () => {
  const renamed = { ...WEBSHOP, name: 'web\u200Bshop' };
  for (const content of [[variant(own, { projects: [DOCS_SITE, renamed].map(named) })], [variant(own, { projects: [named(renamed)] })]]) {
    await asked(own, content, async (page, data) => {
      await supply(page, { view: { ...data, projects: projects({ [WEBSHOP.id]: true }) } });
      const words = await modalText(page);
      includes(words, WARNING, 'is public now.');
      assert.ok(words.indexOf(WARNING) < words.indexOf('is public now.'), words);
    });
  }
  const mine = forDocs({ project: { ...DOCS_SITE, name: 'docs\u200B-site' } });
  await asked(mine, [], async (page, data) => {
    await supply(page, { view: { ...data, projects: projects({ [DOCS_SITE.id]: null }) } });
    const words = await modalText(page);
    includes(words, WARNING, 'is not in the list of projects any more.');
    assert.ok(words.indexOf(WARNING) < words.indexOf('is not in the list of projects any more.'), words);
  });
});

// ---- everything that is compared is visible, and each text has its mark and warning ----

/** An approved rule with every text that its modal can show. No text in it has a hidden character. */
const linked = (name) => ({ kind: 'needs', rule: `r-${name}`, version: `v-${name}`, part: `the part ${name}` });
const full = () => forDocs({ links: [linked('own'), { kind: 'follows', rule: 'r-any', version: null, part: null }], publicApproval: PUBLIC_YES });
const waitingFull = { id: 'v-goes', version: version({ id: 'v-goes', text: 'Text of the one that waits.' }) };
/** What the modal of an approved rule does not show, with the reason. Everything else must be visible. */
const NOT_SHOWN = [
  [/\.(id|rule|number)$/, 'the names that Kiblet uses for a version, a rule or a project'],
  [/^version\.state$/, 'an approved rule says "Approved"; another state is shown as it is, in its own row'],
  [/^version\.answer\.yes$/, 'an approved rule was answered with yes'],
  [/^waiting\.version\.(?!text$)/, 'of another version the text is asked for (US4-6)'],
];
const isExcepted = (path) => NOT_SHOWN.some(([which]) => which.test(path.replace(/, .*$/, '')));

test('each part of an approved rule that is compared is visible: the words of the modal are not the same after it', async () => {
  const of = full();
  const base = { version: of, waiting: waitingFull };
  const snapshot = (content) => ({ detail: ruleDetail(of, 1, content), preview: null, project: null, publicNow: {} });
  let order = 10;
  const dataOf = (content) => view({ rules: read([of]), details: [ruleDetail(of, (order += 1), content)] });
  await openRule(gallery, dataOf(base), of, async (page) => {
    const wordsFor = async (content) => {
      await supply(page, { view: dataOf(content) });
      if (await count(page, 'button', 'Go on with the new state')) await press(page, 'Go on with the new state');
      return modalText(page);
    };
    const words = await wordsFor(base);
    lacks(words, 'This rule has changed');
    const unseen = [];
    let compared = 0;
    for (const [path, changed] of changesOf(base)) {
      if (path.includes('version.answer, gone') || sameItem(snapshot(base), snapshot(changed)) || (isExcepted(path) && path !== 'version.number')) continue;
      compared += 1;
      if ((await wordsFor(changed)) === words) unseen.push(path);
    }
    assert.deepEqual(unseen, []);
    assert.ok(compared > 20, `${compared} parts were compared`);
  });
});

/** Puts a hidden character into each text in turn, and collects the texts without a mark or without a warning before it. */
async function checkTexts(page, parts, isShown, dataOf, atLeast) {
  assert.deepEqual(await marksOf(page), { marks: 0, unwarned: 0 });
  const [noMark, noWarning] = [[], []];
  let texts = 0;
  for (const [path, changed] of hiddenIn(parts)) {
    if (!isShown(path)) continue;
    texts += 1;
    await supply(page, { view: dataOf(changed) });
    const { marks, unwarned } = await marksOf(page);
    if (marks === 0) noMark.push(path);
    if (unwarned > 0) noWarning.push(path);
  }
  assert.deepEqual({ noMark, noWarning }, { noMark: [], noWarning: [] });
  assert.ok(texts >= atLeast, `${texts} texts`);
}

test('each text of an approved rule, also who approved it: a hidden character has its mark and a warning before it (FR-009)', async () => {
  const of = full();
  let order = 10;
  const dataOf = (content) => view({ rules: read([of]), details: [ruleDetail(of, (order += 1), content)] });
  const base = { version: of, waiting: waitingFull };
  await openRule(gallery, dataOf(base), of, (page) => checkTexts(page, base, (path) => path === 'version.links[1].rule' || !isExcepted(path), dataOf, 16));
});

test('each text of the question about public projects: a hidden character has its mark and a warning before it (FR-009)', async () => {
  const mine = forDocs();
  const base = [
    variant(mine, {
      projects: [DOCS_SITE, WEBSHOP].map(named),
      rule: { ...variant(mine).rule, links: [linked('preview')] },
      leftOut: [{ link: linked('left'), canAppear: false }, { link: { kind: 'follows', rule: 'r-any-left', version: null, part: null }, canAppear: true }],
    }),
    variant(mine, { projects: [named(STARTER_KIT)], rule: { ...variant(mine).rule, text: 'Text of the second part.' } }),
  ];
  let order = 10;
  const dataOf = (content) => view({ rules: read([mine]), details: [ruleDetail(mine, 5)], previews: [preview(mine, (order += 1), content)] });
  const isShown = (path) => path.endsWith('leftOut[1].link.rule') || !/\.(id|rule)$/.test(path);
  await openRule(gallery, dataOf(base), mine, async (page) => {
    await press(page, 'Give it to public projects');
    await checkTexts(page, base, isShown, dataOf, 23);
  });
});

test('a field that only Kiblet names is in the warning: of an approved rule, and of each part of a preview (FR-010)', async () => {
  await open(forDocs({ hiddenCharacters: ['reason'] }), async (page) => includes(await modalText(page), WARNING, 'why', 'Kiblet found one, but Studio could not mark the place.'));
  const names = (field, text) => ({ ...variant(own).rule, text, hiddenCharacters: [field] });
  await asked(own, [variant(own, { rule: names('text', 'First part.') }), variant(own, { projects: [], rule: names('reason', 'Second part.') })], async (page) => {
    const words = await modalText(page);
    const [first, second] = [words.indexOf('First part.'), words.indexOf('Second part.')];
    includes(words.slice(0, first), WARNING, 'the rule');
    includes(words.slice(first, second), WARNING, 'why');
  });
});
