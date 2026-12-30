// Everything that a yes covers is visible (FR-006, FR-009, FR-010, US2-10): what the public preview says and whose it is,
// and each part that the comparison counts as a change.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { sameItem } from '../../src/logic/differences.ts';
import { startGallery, supply } from '../support/gallery.mjs';
import { DOCS_SITE, STARTER_KIT, WEBSHOP, approved, detail, preview, projects, proposal, publicVersion, read, variant, version, view } from '../support/data.mjs';
import { modal, modalText, openScreen, openTile, press, theOne } from '../support/screen.mjs';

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
    includes(await modalText(page), 'This rule changed while it was open', 'webshop is private now.');
    await press(page, 'Go on with the new state');
    const words = await modalText(page);
    lacks(words, 'This rule changed while it was open');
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
/** Parts that are not always there. */
const CAN_GO = /\.(inForce|other|waiting|project)$|\]\.version$|waiting\.version$/;
const LATER = '2026-12-27T07:30:00Z';

/** Every part of `value` that can change, each as its path and a copy of `value` with only that part changed. */
function* changesOf(value, path = '') {
  const inside = function* (key, name, put) {
    for (const [at, changed] of changesOf(value[key], name)) yield [at, put(changed)];
  };
  if (Array.isArray(value)) {
    if (value.length > 0) yield [`${path}, one less`, value.slice(0, -1)];
    for (const index of value.keys()) yield* inside(index, `${path}[${index}]`, (changed) => value.with(index, changed));
  } else if (typeof value === 'object' && value !== null) {
    if (CAN_GO.test(path)) yield [`${path}, gone`, null];
    for (const key of Object.keys(value)) yield* inside(key, path === '' ? key : `${path}.${key}`, (changed) => ({ ...value, [key]: changed }));
  } else if (typeof value === 'boolean') yield [path, !value];
  else if (typeof value === 'number') yield [path, value + 1];
  else if (value === null) yield [path, path.endsWith('.answer') ? { yes: true, by: 'Eve', at: LATER } : path.endsWith('.publicApproval') ? { by: 'Eve', at: LATER } : 'something new'];
  else yield [path, /^\d{4}-.*Z$/.test(value) ? LATER : `${value} and more`];
}

test('each part that the comparison counts as a change is visible: the words of the modal are not the same after it', async () => {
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
      await supply(page, { view: dataOf(parts) });
      if (parts !== base) {
        const { actions } = await modal(page);
        assert.ok(!actions.includes('Approve'), `${path} is a change`);
        // An item that was answered elsewhere says so, and there is nothing to go on with.
        if (actions.includes('Go on with the new state')) await press(page, 'Go on with the new state');
      }
      const words = await modalText(page);
      lacks(words, 'This rule changed while it was open');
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
      includes(words, 'This rule changed while it was open', 'Read it before you answer.');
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
