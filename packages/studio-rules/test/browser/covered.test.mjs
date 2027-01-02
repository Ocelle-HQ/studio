// Everything that a yes covers is visible (FR-006, FR-009, FR-010, US2-10): what the public preview says and whose it is,
// and each part that the comparison counts as a change.
/* global document */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { sameItem } from '../../src/logic/differences.ts';
import { sentEvents, startGallery, supply } from '../support/gallery.mjs';
import * as dataHelpers from '../support/data.mjs';
import { DOCS_SITE, STARTER_KIT, WEBSHOP, approved, detail, preview, projects, proposal, publicVersion, read, variant, version, view } from '../support/data.mjs';
import * as screenHelpers from '../support/screen.mjs';
import { count, modal, modalText, openScreen, openTile, press, theOne } from '../support/screen.mjs';

// The base of this phase does not have all helpers. So the new ones are looked up when a test uses them, not while the file
// loads: there each test runs, and fails for what the screen does not do.
const { PUBLIC_YES } = dataHelpers;
const changesOf = (...of) => dataHelpers.changesOf(...of);
const hiddenIn = (...of) => dataHelpers.hiddenIn(...of);
const marksOf = (...of) => screenHelpers.marksOf(...of);
// Many states of one modal: the page is used in the page itself (`screen.mjs`).
const playHere = async (...of) => (await import('../support/screen.mjs')).playHere(...of);

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

const own = publicVersion();
const ending = (of, waiting) => ({ id: of.id, version: of, waiting });
const includes = (text, ...parts) => {
  for (const part of parts) assert.ok(text.includes(part), `"${part}" is not there; there is: ${text}`);
};
const lacks = (text, ...parts) => {
  for (const part of parts) assert.ok(!text.includes(part), `"${part}" is there: ${text}`);
};
const WARNING = 'This rule has a character you cannot see';

// ---- a preview: whose it is, its links and its hidden characters (FR-006, FR-009, FR-010, US2-10) ----

/** Opens a rule for one public project whose preview is `shown`, while webshop is public too if `isPublic`. */
const openPreview = (use, shown, isPublic = true, of = own) => {
  const data = view({
    projects: projects({ [WEBSHOP.id]: isPublic }),
    proposals: read([proposal(of)]),
    details: [detail(of, 5)],
    previews: [preview(of, 6, shown)],
  });
  return openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, '');
    return use(page, data);
  });
};
const named = ({ id, name }) => ({ id, name });
const EVERYONE = 'everyone can read the rule there';

test('the projects of a preview are named when they are not only the project of the rule, also after going on', async () => {
  await openPreview(async (page, data) => {
    await theOne(page, 'button', 'Approve');
    includes(await modalText(page), 'webshop');
    await supply(page, { view: { ...data, projects: projects({ [WEBSHOP.id]: false }) } });
    includes(await modalText(page), 'This rule has changed', 'webshop is private now.');
    await press(page, 'Go on with the new state');
    const words = await modalText(page);
    lacks(words, 'This rule has changed');
    includes(words, 'webshop');
    await theOne(page, 'button', 'Approve');
  }, [variant(own, { projects: [DOCS_SITE, WEBSHOP].map(named) })]);
});

test('two parts of a preview: each says whose it is before what it says', async () => {
  const says = (text) => ({ ...variant(own).rule, text });
  await openPreview(async (page) => {
    const words = await modalText(page);
    includes(words, EVERYONE, 'What the first one gets.', 'What the second one gets.');
    const rest = words.slice(words.indexOf(EVERYONE));
    const places = ['docs-site', 'What the first one gets.', 'starter-kit', 'What the second one gets.'].map((part) => rest.indexOf(part));
    assert.ok(places.every((at) => at >= 0), rest);
    assert.deepEqual([...places].sort((a, b) => a - b), places, rest);
  }, [
    variant(own, { projects: [named(DOCS_SITE)], rule: says('What the first one gets.') }),
    variant(own, { projects: [named(STARTER_KIT)], rule: says('What the second one gets.') }),
  ]);
});

test('a yes that covers several parts of a preview: each part has its heading; a single one has none (US2-10)', async () => {
  const says = (text) => ({ ...variant(own).rule, text });
  const headings = async (page) => (await page.locator('studio-rules-screen ocelle-dialog h4').allTextContents()).map((each) => each.replace(/\s+/g, ' ').trim());
  await openPreview(async (page) => {
    assert.deepEqual(await headings(page), ['These projects get this: docs-site', 'These would get this if they became public: webshop', 'Public projects you make later get this:']);
  }, [
    variant(own, { projects: [named(DOCS_SITE)], rule: says('First.') }),
    variant(own, { projects: [named(WEBSHOP)], rule: says('Second.') }),
    variant(own, { projects: [], rule: says('Third.') }),
  ], false);
  await openPreview(async (page) => assert.deepEqual(await headings(page), []), [variant(own)]);
});

test('a link that only the preview has is shown; so is one of the rule that is missing there and is not left out', async () => {
  const extra = { kind: 'needs', rule: 'r-extra', version: 'v-extra', part: 'the extra part' };
  await openPreview(async (page) => {
    includes(await modalText(page), 'needs', 'the extra part', 'v-extra');
  }, [variant(own, { rule: { ...variant(own).rule, links: [extra] } })]);
  const of = publicVersion({ links: [extra] });
  await openPreview(async (page) => {
    includes(await modalText(page), 'There it says something else');
    assert.equal((await modal(page)).facts.Links, 'No links');
  }, [variant(of)], true, of);
  // Left out and named as such, or there as in the rule: nothing more is said.
  for (const over of [{ leftOut: [{ link: extra, canAppear: false }] }, { rule: { ...variant(of).rule, links: [extra] } }]) {
    await openPreview(async (page) => lacks(await modalText(page), 'There it says something else'), [variant(of, over)], true, of);
  }
});

test('each other field of a preview that is not what the rule says is shown', async () => {
  const rule = { ...variant(own).rule, reason: 'Another reason.', priority: 'P0', project: null, kinds: ['text'], paths: ['docs/'] };
  await openPreview(async (page) => {
    const words = await modalText(page);
    const rest = words.slice(words.indexOf(EVERYONE));
    includes(rest, 'Another reason.', 'High (P0), given first', 'All projects', 'text', 'docs/');
  }, [variant(own, { rule })]);
});

test('a hidden character in a preview gives the warning before what the preview says, for each part of it', async () => {
  const hidden = (text, over = {}) => ({ ...variant(own).rule, text, ...over });
  await openPreview(async (page) => {
    const words = await modalText(page);
    assert.equal(words.split(WARNING).length - 1, 2, words);
    const [one, first, two, second] = [words.indexOf(WARNING), words.indexOf('First'), words.lastIndexOf(WARNING), words.indexOf('Second')];
    assert.ok(one < first && first < two && two < second, words);
    includes(words.slice(one, first), 'the rule', 'A mark shows where.');
    includes(words.slice(two, second), 'why', 'A mark shows where.');
    lacks(words, 'Studio could not mark the place');
  }, [
    variant(own, { rule: hidden('First\u200B part.') }),
    variant(own, { projects: [named(STARTER_KIT)], rule: hidden('Second part.', { reason: 'Because\u200B.' }) }),
  ]);
});

test('a field of a preview that only Kiblet names is in the warning, for each part of it', async () => {
  const says = (text, field) => ({ ...variant(own).rule, text, hiddenCharacters: [field] });
  await openPreview(async (page) => {
    const words = await modalText(page);
    assert.equal(words.split(WARNING).length - 1, 2, words);
    assert.equal(words.split('Kiblet found one, but Studio could not mark the place.').length - 1, 2, words);
    const [first, second] = [words.indexOf('First part.'), words.indexOf('Second part.')];
    includes(words.slice(words.indexOf(WARNING), first), 'the rule');
    includes(words.slice(first, second), WARNING, 'why');
    lacks(words, 'A mark shows where.');
  }, [variant(own, { rule: says('First part.', 'text') }), variant(own, { projects: [named(STARTER_KIT)], rule: says('Second part.', 'reason') })]);
  // Also when the preview says the same as the rule, and is therefore not shown again.
  await openPreview(async (page) => {
    includes(await modalText(page), WARNING, 'Kiblet found one, but Studio could not mark the place.');
  }, [variant(own, { rule: { ...variant(own).rule, hiddenCharacters: ['text'] } })]);
});

// ---- everything that is compared is visible (FR-006, FR-017) ----

/** What the comparison counts and the modal does not show, with the reason. Everything else must be visible. */
const NOT_SHOWN = [
  [/\.(id|rule|number)$/, 'the names that Kiblet uses for a version, a rule or a project'],
  [/^detail\.version\.publicApproval$/, 'a waiting version has none'],
  [/^detail\.inForce\.(state|proposedBy\.\w+|proposedAt|answer|publicApproval)$/, 'who and when is no field of the rule (US2-7)'],
  [/^detail\.(ends\[0\](\.waiting)?\.version|(clashes|partly)\[0\]\.other)\.(?!text$)/, 'of another rule the text is asked for (US2-8, US2-9, US2-13)'],
  [/^detail\.clashes\[0\]\.link\./, 'it is one of the links of the rule, which are shown'],
];
/** A rule with everything that a yes can touch, and its preview. No text in it has a hidden character. */
function fullExample() {
  const another = (name) => approved({ id: `v-${name}`, rule: `r-${name}`, text: `Text of ${name}.` });
  const linked = (name) => ({ kind: 'needs', rule: `r-${name}`, version: `v-${name}`, part: `the part ${name}` });
  const of = publicVersion({ links: [linked('own')] });
  const base = {
    detail: {
      version: of,
      inForce: approved({ ...of, id: 'v-dates-1', number: 1, state: 'in-force', text: 'The text now.' }),
      ends: [ending(another('ending'), { id: 'v-goes', version: version({ id: 'v-goes', text: 'Text of the one that goes.' }) })],
      clashes: [{ link: { ...linked('clash'), kind: 'against' }, other: another('clash') }],
      partly: [{ part: 'the replaced part', other: another('partly') }],
    },
    preview: [
      variant(of, {
        projects: [DOCS_SITE, WEBSHOP].map(named),
        rule: { ...variant(of).rule, links: [linked('preview')] },
        leftOut: [{ link: linked('left'), canAppear: false }],
      }),
      variant(of, { projects: [named(STARTER_KIT)], rule: { ...variant(of).rule, text: 'Text of the second part.' } }),
    ],
    isWebshopPublic: false,
  };
  return { of, base };
}

test('each part that the comparison counts as a change is visible: the words of the modal are not the same after it', async () => {
  const { of, base } = fullExample();
  const snapshot = (parts) => ({
    detail: detail(of, 1, parts.detail),
    preview: preview(of, 1, parts.preview),
    project: null,
    publicNow: { [WEBSHOP.id]: parts.isWebshopPublic },
  });
  let order = 10;
  const dataOf = (parts) => {
    order += 1;
    return view({
      projects: projects({ [WEBSHOP.id]: parts.isWebshopPublic }),
      proposals: read([proposal(of, true)]),
      details: [detail(of, order, parts.detail)],
      previews: [preview(of, order, parts.preview)],
    });
  };
  await openScreen(gallery, { view: dataOf(base) }, async (page) => {
    await openTile(page, '');
    /** The words after the person went on, so without the sentence that something changed. */
    const wordsFor = async (parts, path) => {
      await playHere(page, { data: { view: dataOf(parts) } });
      if (parts !== base) {
        const { actions } = await modal(page);
        assert.ok(!actions.includes('Approve'), `${path} is a change`);
        // An item that was answered elsewhere says so, and there is nothing to go on with.
        if (actions.includes('Go on with the new state')) await playHere(page, { press: 'Go on with the new state' });
      }
      const words = await modalText(page);
      lacks(words, 'This rule has changed');
      return words;
    };
    const before = await wordsFor(base);
    const used = new Set();
    const unseen = [];
    let compared = 0;
    for (const [path, changed] of changesOf(base)) {
      if (path.endsWith(', one less') && path.includes('hiddenCharacters')) continue;
      if (sameItem(snapshot(base), snapshot(changed))) continue;
      const reason = NOT_SHOWN.find(([which]) => which.test(path.replace(/, .*$/, '')));
      if (reason !== undefined) {
        used.add(reason);
        continue;
      }
      compared += 1;
      if ((await wordsFor(changed, path)) === before) unseen.push(path);
    }
    assert.deepEqual(unseen, [], 'a yes covers these parts, and the modal does not show them');
    assert.equal(used.size, NOT_SHOWN.length, 'each exception is still about something');
    assert.ok(compared > 50, `${compared} parts were compared`);
  });
});

test('a change without a visible part says so; one that can be seen, and one of a public flag, do not', async () => {
  const NOT_SHOWN_HERE = 'The change is in details that are not shown here.';
  const inForce = approved({ rule: own.rule, text: 'The text now.', project: own.project });
  const before = { inForce, clashes: [{ link: { kind: 'against', rule: 'r-other', version: 'v-other', part: null }, other: approved({ id: 'v-other', rule: 'r-other' }) }] };
  const [clash] = before.clashes;
  const both = [variant(own, { projects: [DOCS_SITE, WEBSHOP].map(named) })];
  const dataOf = (order, over = {}, flags = {}) =>
    view({ projects: projects(flags), proposals: read([proposal(own, true)]), details: [detail(own, order, { ...before, ...over })], previews: [preview(own, 6, both)] });
  await openScreen(gallery, { view: dataOf(5) }, async (page) => {
    await openTile(page, '');
    let order = 6;
    for (const [over, flags, isSaid] of [
      [{ inForce: { ...inForce, answer: { ...inForce.answer, by: 'Eve' } } }, {}, true],
      [{ clashes: [{ ...clash, other: { ...clash.other, reason: 'Another one.' } }] }, {}, true],
      [{ clashes: [{ ...clash, other: { ...clash.other, text: 'Another text.' } }] }, {}, false],
      [{}, { [WEBSHOP.id]: true }, false],
    ]) {
      order += 1;
      await supply(page, { view: dataOf(order, over, flags) });
      const words = await modalText(page);
      includes(words, 'This rule has changed', 'Read it before you answer.');
      assert.equal(words.includes(NOT_SHOWN_HERE), isSaid, words);
      await supply(page, { view: dataOf((order += 1)) });
      await theOne(page, 'button', 'Approve');
    }
  });
});

test('a hidden character that the rule has as well is warned about once', async () => {
  const of = publicVersion({ text: 'Dates\u200B are written out.', hiddenCharacters: ['text', 'reason'] });
  await openPreview(async (page) => {
    const words = await modalText(page);
    assert.equal(words.split(WARNING).length - 1, 1, words);
  }, [variant(of)], true, of);
});

test('who can read the rule: one public project, or several', async () => {
  const both = [variant(own, { projects: [DOCS_SITE, WEBSHOP].map(named) })];
  for (const [isPublic, words] of [[true, 'These projects are public, so everyone can read the rule there.'], [false, 'The project is public, so everyone can read the rule there.']]) {
    await openPreview(async (page) => includes(await modalText(page), words), both, isPublic);
  }
});

test('each text from Kiblet in the modal: a hidden character has its mark and a warning before it (FR-009)', async () => {
  const { of, base } = fullExample();
  // A link to a rule without a version shows the rule.
  const toRule = { kind: 'follows', rule: 'r-any', version: null, part: null };
  base.detail.version = { ...of, links: [...of.links, toRule] };
  base.preview[0].leftOut.push({ link: { ...toRule, rule: 'r-any-left' }, canAppear: true });
  const LINKS_TO_RULES = ['detail.version.links[1].rule', 'preview[0].leftOut[1].link.rule'];
  // The state counts as shown: the box in row 11 names one that is not `waiting`.
  const isShown = (path) => LINKS_TO_RULES.includes(path) || !NOT_SHOWN.some(([which]) => which.test(path));
  let order = 10;
  const dataOf = (parts) => {
    order += 1;
    return view({ projects: projects(), proposals: read([proposal(of, true)]), details: [detail(of, order, parts.detail)], previews: [preview(of, order, parts.preview)] });
  };
  const parts = { detail: base.detail, preview: base.preview };
  await openScreen(gallery, { view: dataOf(parts) }, async (page) => {
    await openTile(page, '');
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
    assert.ok(texts > 35, `${texts} texts`);
    // All texts that are not shown, at once: one that is added to the modal later gives a mark here, and needs its case.
    let rest = parts;
    for (const [path] of hiddenIn(parts)) {
      if (!isShown(path) && !path.endsWith('.id')) rest = [...hiddenIn(rest)].find(([at]) => at === path)[1];
    }
    await supply(page, { view: dataOf(rest) });
    assert.deepEqual(await marksOf(page), { marks: 0, unwarned: 0 }, 'a text that is said to be not shown is there');
  });
});

for (const [what, name, start, isPublic] of [
  ['public', { ...STARTER_KIT, name: 'starter\u200B-kit' }, 'starter\u200B', true],
  ['private', { ...WEBSHOP, name: 'web\u202Eshop' }, 'web\u202E', false],
]) {
  test(`the name of a ${what} project in a preview: the warning is before it`, async () => {
    await openPreview(async (page) => {
      const words = await modalText(page);
      includes(words, WARNING, 'the project');
      assert.equal(words.split(WARNING).length - 1, 1, words);
      assert.ok(words.includes(start) && words.indexOf(WARNING) < words.indexOf(start), words);
    }, [variant(own, { projects: [DOCS_SITE, name].map(named) })], isPublic);
  });
}

test('a link that is left out: the warning is before it; once if the rule has the same link', async () => {
  const link = { kind: 'needs', rule: 'r-left', version: 'v-left', part: 'the left\u200B part' };
  const leftOut = [{ link, canAppear: false }];
  await openPreview(async (page) => {
    const words = await modalText(page);
    includes(words, WARNING, 'a link');
    assert.ok(words.indexOf(WARNING) < words.indexOf('the left'), words);
  }, [variant(own, { leftOut })]);
  const of = publicVersion({ links: [link] });
  await openPreview(async (page) => {
    const words = await modalText(page);
    assert.equal(words.split(WARNING).length - 1, 1, words);
  }, [variant(of, { leftOut })], true, of);
});

test('a preview with another text has its own warning, also when the rule has one for its text', async () => {
  const of = publicVersion({ text: 'The rule\u200B itself.' });
  await openPreview(async (page) => {
    const words = await modalText(page);
    assert.equal(words.split(WARNING).length - 1, 2, words);
    assert.ok(words.lastIndexOf(WARNING) < words.indexOf('What others'), words);
    assert.ok(words.lastIndexOf(WARNING) > words.indexOf('The rule\u200B'), words);
  }, [variant(of, { rule: { ...variant(of).rule, text: 'What others\u200B get.' } })], true, of);
});

test('whose a part of a preview is: public, private, later ones, and the own project under another name', async () => {
  await openPreview(async (page) => {
    const words = await modalText(page);
    assert.match(words, /These projects get this: docs-site\s*These would get this if they became public: webshop/);
    assert.match(words, /Public projects you make later get this:.*What later ones get\./);
  }, [variant(own, { projects: [DOCS_SITE, WEBSHOP].map(named) }), variant(own, { projects: [], rule: { ...variant(own).rule, text: 'What later ones get.' } })], false);
  await openPreview(async (page) => includes(await modalText(page), 'These projects get this: docs-new'), [variant(own, { projects: [{ id: DOCS_SITE.id, name: 'docs-new' }] })]);
});

test('a link that is left out is the same link with its fields in another order', async () => {
  const link = { kind: 'needs', rule: 'r-left', version: 'v-left', part: 'the left part' };
  const turned = Object.fromEntries(Object.entries(link).reverse());
  const of = publicVersion({ links: [link] });
  await openPreview(async (page) => {
    const words = await modalText(page);
    includes(words, 'These links are left out:');
    lacks(words, 'There it says something else');
  }, [variant(of, { leftOut: [{ link: turned, canAppear: false }] })], true, of);
  await openPreview(async (page) => lacks(await modalText(page), 'There it says something else'), [variant(of, { rule: { ...variant(of).rule, links: [turned] } })], true, of);
});

for (const [what, flag, says, place] of [
  ['is private now', false, 'docs-site is private now.', 'docs-site, a private project'],
  ['is not in the list any more', null, 'docs-site is not in the list of projects any more.', 'docs-site'],
]) {
  test(`the project of the rule ${what}: after going on nothing says that it is public, and the yes has no statement`, async () => {
    const inForce = approved({ ...own, id: 'v-dates-1', number: 1, state: 'in-force', text: 'The text now.', publicApproval: PUBLIC_YES });
    const ended = approved({ id: 'v-all', rule: 'r-all', text: 'A rule for all projects.', appliesToPublicProject: true, publicApproval: PUBLIC_YES });
    const data = view({ proposals: read([proposal(own, true)]), details: [detail(own, 5, { inForce, ends: [ending(ended, null)] })], previews: [preview(own, 6)] });
    await openScreen(gallery, { view: data }, async (page) => {
      await openTile(page, '');
      includes(await modalText(page), 'The project is public, so everyone can read the rule there.', 'docs-site, a public project', 'Public project');
      await supply(page, { view: { ...data, projects: projects({ [DOCS_SITE.id]: flag }) } });
      includes(await modalText(page), 'This rule has changed', says);
      await press(page, 'Go on with the new state');
      const { text, facts } = await modal(page);
      assert.equal(facts['Counts for'], place);
      assert.deepEqual(Object.keys(facts).filter((name) => name.startsWith('Counts for,')), [], 'it is the same project now and after the yes');
      lacks(text, 'The project is public', 'These projects are public', 'a public project', 'Public project ', 'everyone can read');
      lacks(text, 'if they became public', 'Where it comes from is left out', 'Studio asks you', 'separate yes');
      // The version in force was only for this project: a private one gets it as before. Of a project that is not in the list
      // nobody knows, so the version is named (FR-040). All public projects get the other one that ends.
      const [, lost = ''] = text.split('Public projects lose a rule with your yes');
      includes(lost, ended.text);
      assert.equal(lost.includes(inForce.text), flag === null, lost);
      await press(page, 'Approve');
      const { name, detail: sent } = (await sentEvents(page)).at(-1);
      assert.deepEqual([name, sent], ['studio-rule-approve', { version: own.id, publicStatement: false, shown: { detail: 5, preview: null } }]);
    });
  });
}

test('a preview with another text: a field that only Kiblet names is in its warning, also when Kiblet names it for the rule', async () => {
  const of = publicVersion({ hiddenCharacters: ['text'] });
  await openPreview(async (page) => {
    const words = await modalText(page);
    assert.equal(words.split(WARNING).length - 1, 2, words);
    assert.ok(words.lastIndexOf(WARNING) < words.indexOf('What others get.'), words);
  }, [variant(of, { rule: { ...variant(of).rule, text: 'What others get.' } })], true, of);
});

test('the project of the rule stops being public: already before going on the modal shows the new state', async () => {
  // Kiblet knows the project under another name in the version in force, and the yes also ends a rule for this project alone.
  const inForce = approved({ ...own, id: 'v-dates-1', number: 1, state: 'in-force', project: { ...DOCS_SITE, name: 'docs-old' } });
  const ended = approved({ id: 'v-alone', rule: 'r-alone', project: own.project, appliesToPublicProject: true, publicApproval: PUBLIC_YES });
  await openScreen(gallery, { view: view() }, async (page) => {
    for (const [index, [flag, more]] of [[false, ', a private project'], [null, '']].entries()) {
      const data = view({ proposals: read([proposal(own, true)]), details: [detail(own, 5 + index, { inForce, ends: [ending(ended, null)] })], previews: [preview(own, 6)] });
      await supply(page, { view: data });
      await openTile(page, '');
      await supply(page, { view: { ...data, projects: projects({ [DOCS_SITE.id]: flag }) } });
      const { text, facts, actions } = await modal(page);
      assert.deepEqual(actions, ['Go on with the new state']);
      assert.deepEqual(
        [facts['Counts for'], facts['Counts for, now'], facts['Counts for, after your yes']],
        [`docs-site${more}`, `docs-old${more}`, `docs-site${more}`],
      );
      lacks(text, 'a public project', 'everyone can read');
      // The rule that the yes ends was for this project alone.
      assert.equal(text.includes('Public projects lose a rule with your yes'), flag === null, text);
      await page.keyboard.press('Escape');
    }
  });
});

// ---- the state above the text ----

test('a changed project with a hidden character in its name: the warning is before the sentence that names it (FR-009)', async () => {
  const name = 'web\u200Bshop';
  const own_ = 'docs\u200B-site';
  const rename = (list, id, to) => list.map((each) => (each.id === id ? { ...each, name: to } : each));
  for (const [what, of, id, flag, shown, says] of [
    ['another project becomes public', own, WEBSHOP.id, true, [variant(own, { projects: [named(DOCS_SITE), { id: WEBSHOP.id, name }] })], 'is public now.'],
    ['the own one becomes private, and the preview does not name it', publicVersion({ project: { ...DOCS_SITE, name: own_ } }), DOCS_SITE.id, false, [], 'is private now.'],
    ['another one becomes public again', own, WEBSHOP.id, true, [variant(own, { projects: [{ id: WEBSHOP.id, name }] })], 'is public now.'],
  ]) {
    const data = view({ projects: rename(projects(), id, name), proposals: read([proposal(of)]), details: [detail(of, 5)], previews: [preview(of, 6, shown)] });
    await openScreen(gallery, { view: data }, async (page) => {
      await openTile(page, '');
      await supply(page, { view: { ...data, projects: projects({ [id]: flag }) } });
      const place = await page.evaluate(() => {
        const dialog = document.querySelector('studio-rules-screen').shadowRoot.querySelector('ocelle-dialog');
        const notice = dialog.querySelector('[data-row="11"]');
        const before = [...dialog.querySelectorAll('[data-warning]')].filter((each) => (each.compareDocumentPosition(notice) & 4) !== 0);
        return { says: notice?.textContent ?? '', marks: notice?.querySelectorAll('[data-hidden]').length, before: before.map((each) => each.textContent.replace(/\s+/g, ' ')) };
      });
      includes(place.says, says);
      assert.equal(place.marks, 1, `${what}: the mark is in the sentence`);
      assert.equal(place.before.length, 1, `${what}: one warning before it`);
      includes(place.before[0], WARNING, 'the project');
    });
  }
});

test('the other project changes while the own one is private: the name has its warning, also without the preview in the modal', async () => {
  const renamed = [variant(own, { projects: [named(DOCS_SITE), { id: WEBSHOP.id, name: 'web\u200Bshop' }] })];
  const data = view({ projects: projects({ [DOCS_SITE.id]: false }), proposals: read([proposal(own)]), details: [detail(own, 5)], previews: [preview(own, 6, renamed)] });
  await openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, '');
    lacks(await modalText(page), 'everyone can read', WARNING);
    await supply(page, { view: { ...data, projects: projects({ [DOCS_SITE.id]: false, [WEBSHOP.id]: true }) } });
    const words = await modalText(page);
    includes(words, 'is public now.', WARNING);
    assert.ok(words.indexOf(WARNING) < words.indexOf('is public now.'), words);
  });
});

test('a code point without a meaning has its mark with the number and the warning', async () => {
  const of = publicVersion({ text: 'Dates\u0378 are written\uFFFF out.' });
  await openPreview(async (page) => includes(await modalText(page), WARNING, 'character U+0378', 'character U+FFFF'), [variant(of)], true, of);
});

test('the yes carries the statement: a rule for another public project is lost, one for the same project is not (FR-040)', async () => {
  const gets = (id, project) => approved({ id, rule: id, text: `Rule ${id}.`, project, appliesToPublicProject: true, publicApproval: PUBLIC_YES });
  const ends = [gets('v-all', null), gets('v-starter', { ...STARTER_KIT }), gets('v-same', { ...DOCS_SITE })].map((of) => ending(of, null));
  const data = view({ proposals: read([proposal(own)]), details: [detail(own, 5, { ends })], previews: [preview(own, 6)] });
  await openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, '');
    const [, lost = ''] = (await modalText(page)).split('Public projects lose a rule with your yes');
    includes(lost, 'Rule v-all.', 'Rule v-starter.', 'Only the project of this rule gets the new one with your yes. The others lose the old one.');
    lacks(lost, 'Rule v-same.', 'separate yes');
    assert.equal(await count(page, 'button', 'Approve'), 1);
  });
});
