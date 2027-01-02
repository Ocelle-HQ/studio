// The mosaic and the modal of a waiting rule in the browser (US1, US2): what is shown, what is sent, and that nothing
// else is sent.
/* global window, document, getComputedStyle, navigator */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { sentEvents, startGallery, supply, visibleWords } from '../support/gallery.mjs';
import {
  ADDRESS,
  DOCS_SITE,
  WEBSHOP,
  approved,
  detail,
  five,
  preview,
  projects,
  proposal,
  publicVersion,
  read,
  result,
  variant,
  version,
  view,
} from '../support/data.mjs';
import { atRest, count, focusTab, focused, modal, modalText, openScreen, openTile, press, selectTexts, selectedTab, theOne, tiles } from '../support/screen.mjs';

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

const plain = version();
const own = publicVersion();
const other = approved();
const ending = (of, waiting = null) => ({ id: of?.id ?? 'v-lost-1', version: of, waiting });
const link = { kind: 'against', rule: other.rule, version: other.id, part: null };
const waiting = (...items) => ({ proposals: read(items.map((each) => proposal(each))) });

/** Opens the screen with one waiting rule and its modal, with details 5 and, if it is given, preview 6. */
const open = (use, of = plain, content = {}, shown = undefined, { has = false, ...options } = {}) => {
  const data = view({ proposals: read([proposal(of, has)]), details: [detail(of, 5, content)], previews: shown === undefined ? [] : [preview(of, 6, shown)] });
  return openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, '');
    return use(page, data);
  }, options);
};

/** An event as every intent must be: it leaves the element and crosses shadow roots. */
const event = (name, content) => ({ name, detail: content, bubbles: true, composed: true, cancelable: false });
const OPENED = (of) => event('studio-rules-open-item', { kind: 'proposal', id: of.id });
const includes = (text, ...parts) => {
  for (const part of parts) assert.ok(text.includes(part), `"${part}" is not there; there is: ${text}`);
};
const lacks = (text, ...parts) => {
  for (const part of parts) assert.ok(!text.includes(part), `"${part}" is there: ${text}`);
};

// ---- the way through, with the keyboard alone (SC-001) ----

test('with the keyboard alone: open a waiting rule, read it, approve it, and be back on the mosaic', async () => {
  const [, first, second] = five();
  const data = view({ proposals: read([first, second]), details: [detail(first, 5), detail(second, 6)] });
  await openScreen(gallery, { view: data }, async (page) => {
    await focusTab(page);
    const tabTo = async (tag, words) => {
      for (let stop = 0; stop < 12; stop += 1) {
        await page.keyboard.press('Tab');
        const now = await focused(page);
        if (now.tag === tag && now.name.includes(words)) return;
      }
      assert.fail(`Tab does not reach ${tag} "${words}"; the focus is on ${JSON.stringify(await focused(page))}`);
    };
    await tabTo('ocelle-action-row', first.text);
    await page.keyboard.press('Enter');
    await atRest(page);
    includes(await modalText(page), first.text, first.reason);
    await tabTo('ocelle-button', 'Approve');
    await page.keyboard.press('Enter');
    await atRest(page);
    const stored = result(first, 'approve', 9, { is: 'stored', version: { ...first, state: 'in-force' } });
    await supply(page, { view: { ...data, proposals: read([second]), results: [stored] } });
    assert.equal(await modal(page), null);
    assert.deepEqual(await sentEvents(page), [
      OPENED(first),
      event('studio-rule-approve', { version: first.id, publicStatement: false, shown: { detail: 5, preview: null } }),
    ]);
    const { tag, name } = await focused(page);
    assert.equal(tag, 'ocelle-action-row');
    includes(name, second.text);
    includes(await visibleWords(page), 'Approved. Your agents get it from now on.');
  });
});

// ---- the events ----

test('approving for a public project: the statement and both numbers are in the event', async () => {
  await open(async (page) => {
    await press(page, 'Approve');
    assert.deepEqual(await sentEvents(page), [
      OPENED(own),
      event('studio-rule-approve', { version: own.id, publicStatement: true, shown: { detail: 5, preview: 6 } }),
    ]);
  }, own, {}, [variant(own)]);
});

test('rejecting: the confirmation says that it cannot be taken back, and only its button sends', async () => {
  await open(async (page) => {
    await press(page, 'Reject');
    const asked = await modal(page);
    assert.equal(asked?.title, 'Reject this rule?');
    includes(asked.text, plain.text, 'You cannot take a rejection back');
    assert.deepEqual([...asked.actions].sort(), ['Back', 'Reject']);
    assert.deepEqual(await sentEvents(page), [OPENED(plain)]);
    await press(page, 'Reject');
    assert.deepEqual(await sentEvents(page), [OPENED(plain), event('studio-rule-reject', { version: plain.id })]);
  });
});

test('Back, Escape and the close button go from the confirmation to the rule and send nothing', async () => {
  await open(async (page) => {
    for (const leave of [() => press(page, 'Back'), () => page.keyboard.press('Escape'), () => press(page, 'Close')]) {
      await press(page, 'Reject');
      await leave();
      await atRest(page);
      assert.equal((await modal(page))?.title, 'New rule');
      await theOne(page, 'button', 'Approve');
    }
    assert.deepEqual(await sentEvents(page), [OPENED(plain)]);
  });
});

test('two quick presses on "Approve" send one event, also with a press on "Reject" after it', async () => {
  await open(async (page) => {
    const approve = await theOne(page, 'button', 'Approve');
    const reject = await theOne(page, 'button', 'Reject');
    const [first, second] = [await approve.elementHandle(), await reject.elementHandle()];
    await page.evaluate(([yes, no]) => {
      yes.click();
      yes.click();
      no.click();
      yes.click();
    }, [first, second]);
    await atRest(page);
    assert.deepEqual((await sentEvents(page)).map(({ name }) => name), ['studio-rules-open-item', 'studio-rule-approve']);
    includes(await modalText(page), 'Your answer is on its way');
  });
});

test('a double click does one thing: what appears under the pointer after the first click is not pressed', async () => {
  await open(async (page, data) => {
    const twice = async (name) => {
      await (await theOne(page, 'button', name)).dblclick();
      await atRest(page);
    };
    await twice('Reject');
    assert.equal((await modal(page))?.title, 'Reject this rule?');
    await press(page, 'Back');
    await supply(page, { view: { ...data, details: [detail(version({ text: 'Another text.' }), 9)] } });
    await twice('Go on with the new state');
    await theOne(page, 'button', 'Approve');
    assert.deepEqual(await sentEvents(page), [OPENED(plain)]);
    await twice('Approve');
    assert.equal((await sentEvents(page)).length, 2);
    await supply(page, { status: 'signed-out' });
    await press(page, 'Close');
    await twice('Sign in again');
    assert.deepEqual((await sentEvents(page)).slice(2), [event('studio-rules-sign-in', {})]);
  });
});

test('a double click on a tile opens its modal, and Escape closes it', async () => {
  await openScreen(gallery, { view: view({ ...waiting(plain), details: [detail(plain, 5)] }) }, async (page) => {
    await atRest(page);
    await page.locator('studio-rules-screen ocelle-action-row').dblclick();
    await atRest(page);
    includes(await modalText(page), plain.text);
    await page.keyboard.press('Escape');
    await atRest(page);
    assert.equal(await modal(page), null);
    assert.deepEqual(await sentEvents(page), [OPENED(plain)]);
  });
});

for (const [status, name, sends] of [
  ['offline', 'Try again', 'studio-rules-retry'],
  ['offline', 'Check the address', 'studio-rules-check-address'],
  ['signed-out', 'Sign in again', 'studio-rules-sign-in'],
]) {
  test(`"${name}": Enter that is held sends one event; pressed again it sends a second one`, async () => {
    await openScreen(gallery, { status, view: view() }, async (page) => {
      await (await theOne(page, 'button', name)).focus();
      // Each further `down` without an `up` is a repeated key.
      for (let count = 0; count < 4; count += 1) await page.keyboard.down('Enter');
      await page.keyboard.up('Enter');
      await atRest(page);
      assert.deepEqual(await sentEvents(page), [event(sends, {})]);
      await page.keyboard.press('Enter');
      await atRest(page);
      assert.deepEqual(await sentEvents(page), [event(sends, {}), event(sends, {})]);
    });
  });
}

test('a press in the moment in which the host supplies other data names what was on the screen', async () => {
  await open(async (page, data) => {
    const approve = await (await theOne(page, 'button', 'Approve')).elementHandle();
    const changed = publicVersion({ text: 'Another text.' });
    await page.evaluate(([button, next]) => {
      document.querySelector('studio-rules-screen').view = next;
      button.click();
    }, [approve, { ...data, details: [detail(changed, 21)], previews: [preview(changed, 22, [])] }]);
    await atRest(page);
    assert.deepEqual((await sentEvents(page)).at(-1), event('studio-rule-approve', { version: own.id, publicStatement: true, shown: { detail: 5, preview: 6 } }));
  }, own, {}, [variant(own)]);
});

for (const [status, buttons] of [
  ['offline', { 'Try again': 'studio-rules-retry', 'Check the address': 'studio-rules-check-address' }],
  ['error', { 'Try again': 'studio-rules-retry' }],
  ['signed-out', { 'Sign in again': 'studio-rules-sign-in' }],
]) {
  test(`the screen "${status}": each button sends its own event, once and without content`, async () => {
    await openScreen(gallery, { status, view: view() }, async (page) => {
      for (const name of Object.keys(buttons)) await press(page, name);
      assert.deepEqual(await sentEvents(page), Object.values(buttons).map((name) => event(name, {})));
    });
  });
}

test('"Try again" above the tabs and in a list that could not be read', async () => {
  await openScreen(gallery, { view: view({ proposals: { state: 'out-of-date', items: five() } }) }, async (page) => {
    await press(page, 'Try again');
    await supply(page, { view: view({ proposals: { state: 'unread' } }) });
    await press(page, 'Try again');
    assert.deepEqual(await sentEvents(page), [event('studio-rules-retry', {}), event('studio-rules-retry', {})]);
  });
});

test('"Sign in again" in the modal sends its event', async () => {
  await open(async (page) => {
    await supply(page, { status: 'signed-out' });
    await press(page, 'Sign in again');
    assert.deepEqual(await sentEvents(page), [OPENED(plain), event('studio-rules-sign-in', {})]);
  });
});

test('what stays in the screen sends no event: tabs, "See approved rules", closing, a changed state, a message', async () => {
  const data = view({ details: [detail(plain, 5)] });
  await openScreen(gallery, { view: data }, async (page) => {
    await press(page, 'See approved rules');
    includes((await selectedTab(page)) ?? '', 'Approved');
    await focusTab(page);
    await page.keyboard.press('Home');
    includes((await selectedTab(page)) ?? '', 'Waiting for you');
    assert.deepEqual(await sentEvents(page), []);
    await supply(page, { view: { ...data, ...waiting(plain) } });
    await openTile(page, '');
    await supply(page, { view: { ...data, ...waiting(plain), details: [detail(version({ text: 'Another text.' }), 9)] } });
    await press(page, 'Go on with the new state');
    await press(page, 'Close');
    assert.deepEqual(await sentEvents(page), [OPENED(plain)]);
  });
});

test('"Close this message" on one of two messages closes that one, and the focus goes to the selected tab', async () => {
  const [, first, second, third] = five();
  const data = view({ proposals: read([first, second, third]), details: [detail(first, 5), detail(second, 6)] });
  await openScreen(gallery, { view: data }, async (page) => {
    for (const { text } of [first, second]) {
      await openTile(page, text);
      await press(page, 'Approve');
      await page.keyboard.press('Escape');
      await atRest(page);
    }
    await openTile(page, third.text);
    const results = [first, second].map((of, index) => result(of, 'approve', 10 + index, { is: 'stored', version: null }));
    await supply(page, { view: { ...data, proposals: read([third]), results } });
    await page.keyboard.press('Escape');
    await atRest(page);
    const notices = page.locator('studio-rules-screen ocelle-notice[tone="success"]');
    assert.equal(await notices.count(), 2, 'both messages are there');
    await notices.filter({ hasText: first.text }).getByRole('button', { name: 'Close this message' }).click();
    await atRest(page);
    assert.equal(await notices.count(), 1, 'one message stays');
    includes(await notices.textContent(), second.text);
    assert.equal((await focused(page)).tag, 'ocelle-tab');
    await press(page, 'Close this message');
    assert.equal(await notices.count(), 0);
  });
});

test('a click outside does nothing: the modal stays, and no event is sent', async () => {
  await open(async (page) => {
    await page.mouse.click(4, 4);
    await atRest(page);
    includes(await modalText(page), plain.text);
    assert.deepEqual(await sentEvents(page), [OPENED(plain)]);
    await press(page, 'Reject');
    await page.mouse.click(4, 4);
    await atRest(page);
    assert.equal((await modal(page))?.title, 'Reject this rule?');
  });
});

// ---- the tiles (FR-001 to FR-004) ----

const TAGS = ['High priority', 'New', 'Changes a rule', 'Public project', 'Check the text'];
const tagsOf = (page) =>
  page.evaluate(() =>
    [...document.querySelector('studio-rules-screen').shadowRoot.querySelectorAll('ocelle-action-row ocelle-pill-tag')].map((tag) => tag.textContent.trim()),
  );

for (const [what, item, tags] of [
  ['a new rule for a private project', proposal(plain), ['New']],
  ['high priority', proposal(version({ priority: 'P0' })), ['High priority', 'New']],
  ['a change', proposal(plain, true), ['Changes a rule']],
  ['it is not known if there is a version in force', proposal(plain, null), []],
  ['a public project', proposal(own), ['New', 'Public project']],
  ['a hidden character in the text', proposal(version({ text: 'a\u200Bb' })), ['New', 'Check the text']],
  ['a hidden character in a file', proposal(version({ paths: ['src/\u200B'] })), ['New', 'Check the text']],
  ['a hidden character that only Kiblet names', proposal(version({ hiddenCharacters: ['reason'] })), ['New', 'Check the text']],
  ['a long row of spaces', proposal(version({ text: 'a     b' })), ['New']],
  ['an unknown priority', proposal(version({ priority: 'P7' })), ['New']],
  ['everything', proposal(publicVersion({ priority: 'P0', reason: 'a\u202Eb' }), true), TAGS.filter((tag) => tag !== 'New')],
]) {
  test(`the tags of a tile: ${what}`, async () => {
    await openScreen(gallery, { view: view({ proposals: read([item]) }) }, async (page) => {
      assert.equal((await tiles(page)).length, 1);
      assert.deepEqual((await tagsOf(page)).sort(), [...tags].sort());
    });
  });
}

test('a tile shows the text, where it counts and when it was proposed; the tab shows the number', async () => {
  await openScreen(gallery, { view: view({ proposals: read(five()), rules: read([other]) }) }, async (page) => {
    const [first, second, third, fourth] = await tiles(page);
    includes(first?.text ?? 'no tile', plain.text, 'webshop', 'Today, 09:12');
    includes(second.text, 'docs-site', '29 December, 16:40');
    includes(third.text, 'All projects', '29 December, 11:05');
    includes(fourth.text, '28 December, 15:20');
    includes(await visibleWords(page), 'Waiting for you 5', 'Approved 1', 'Questions 0');
  });
});

test('a list without a known number shows none', async () => {
  await openScreen(gallery, { view: view({ proposals: read(five()), rules: { state: 'unread' }, questions: { state: 'reading' } }) }, async (page) => {
    const words = await visibleWords(page);
    includes(words, 'Waiting for you 5', 'Approved', 'Questions');
    assert.doesNotMatch(words, /(Approved|Questions) \d/);
  });
});

test('the accessible name of a tile is its text; a hidden character is named in it, and nothing more', async () => {
  await openScreen(gallery, { view: view(waiting(plain, publicVersion({ text: 'Dates in\u200B files\u202E.' }))) }, async (page) => {
    await theOne(page, 'button', plain.text);
    await theOne(page, 'button', 'Dates in[zero-width space] files[right-to-left override].');
  });
});

test('a long text is shortened in the tile, which says so, and whole in the modal', async () => {
  const text = `${'One more word and '.repeat(40)}the end.`;
  await open(async (page) => {
    includes(await modalText(page), text);
    lacks(await modalText(page), 'Shortened');
    const [tile] = await tiles(page);
    includes(tile.text, 'Shortened. Open it to read everything.');
    lacks(tile.text, 'the end.');
  }, version({ text }));
});

test('digits of equal width are not used for the text of a rule or for the date of a tile (FR-027)', async () => {
  await open(async (page) => {
    const found = await page.evaluate(() => {
      const root = document.querySelector('studio-rules-screen').shadowRoot;
      const holds = (words) => (node) => node.childElementCount === 0 && node.textContent.includes(words);
      const all = (area) => [...root.querySelectorAll(`${area} *`)];
      return [
        ...all('ocelle-action-row').filter(holds('Rule 41.')),
        ...all('ocelle-action-row').filter(holds('Today, 09:12')),
        ...all('ocelle-dialog').filter(holds('Rule 41.')),
        ...all('ocelle-dialog').filter(holds('Because of 1.')),
      ].map((node) => getComputedStyle(node).fontVariantNumeric);
    });
    assert.ok(found.length >= 4, `the tile's text and date, the modal's text and reason: ${found.length}`);
    assert.deepEqual(found.filter((each) => each.includes('tabular')), []);
  }, version({ text: 'Rule 41.', reason: 'Because of 1.' }));
});

test('no approved rule: the tab "Approved" says so', async () => {
  await openScreen(gallery, { view: view(waiting(plain)) }, async (page) => {
    await focusTab(page);
    await page.keyboard.press('ArrowRight');
    await atRest(page);
    includes(await visibleWords(page), 'No approved rules yet', 'Rules you approve show up here.');
  });
});

// ---- every field of a waiting rule (FR-006, US1-2) ----

test('the modal shows every field of the rule', async () => {
  await open(async (page) => {
    const { title, text, facts, actions } = await modal(page);
    assert.equal(title, 'New rule');
    includes(text, plain.text, plain.reason, 'Proposed by Claude Code on webshop', 'High priority');
    assert.deepEqual(facts, {
      'Counts for': 'webshop, a private project',
      Priority: 'High (P0), given first',
      'Kind of work': 'code, text',
      Files: 'src/, test/',
      Proposed: 'Today, 09:12',
      'Comes from': 'Review of pull request 41',
    });
    assert.deepEqual(actions.filter((name) => ['Approve', 'Reject'].includes(name)).sort(), ['Approve', 'Reject']);
  }, version({ priority: 'P0', kinds: ['code', 'text'], paths: ['src/', 'test/'] }));
});

test('the facts of a rule for all projects without kinds, files and source, from a person', async () => {
  await open(async (page) => {
    const { text, facts } = await modal(page);
    assert.deepEqual(facts, {
      'Counts for': 'All projects',
      Priority: 'Normal (P2)',
      'Kind of work': 'Every kind',
      Files: 'Everywhere',
      Proposed: '28 December, 15:20',
      'Comes from': 'Not given',
    });
    includes(text, 'Proposed by Ada, a person');
  }, version({ project: null, kinds: [], paths: [], source: null, proposedBy: { name: 'Ada', agent: false }, proposedAt: '2026-12-28T14:20:00Z' }));
});

test('where a rule counts: a public project, and all projects with public ones', async () => {
  await open(async (page) => {
    assert.equal((await modal(page))?.facts['Counts for'], 'docs-site, a public project');
    includes(await modalText(page), 'Public project');
  }, own, {}, [variant(own)]);
  await open(async (page) => {
    assert.equal((await modal(page))?.facts['Counts for'], 'All projects, public ones too');
  }, version({ project: null, appliesToPublicProject: true }));
});

test('an unknown priority and an unknown kind are shown as they are', async () => {
  await open(async (page) => {
    const { facts } = await modal(page);
    assert.deepEqual([facts.Priority, facts['Kind of work']], ['P7', 'gardening']);
  }, version({ priority: 'P7', kinds: ['gardening'] }));
});

test('every link is shown, with its kind, its part and what it points to', async () => {
  const links = Array.from({ length: 50 }, (_, index) => ({ kind: `kind-${index}`, rule: `r-${index}`, version: index % 2 ? `v-${index}` : null, part: index % 3 ? null : `part ${index}` }));
  await open(async (page) => {
    const text = await modalText(page);
    includes(text, ...links.flatMap((each) => [each.kind, each.version ?? each.rule, each.part ?? each.kind]));
  }, version({ links }));
});

// ---- the cases of US2 ----

test('US2-1: markup is text, in the tile and in the modal, and nothing is a link', async () => {
  const text = '<b>x</b> [y](https://example.org) https://example.org';
  await open(async (page) => {
    const added = await page.evaluate(() => document.querySelector('studio-rules-screen').shadowRoot.querySelectorAll('b, a, img, script').length);
    assert.equal(added, 0);
    includes(await modalText(page), text);
    includes((await tiles(page))[0].text, text);
  }, version({ text, reason: text, source: text, paths: [text], links: [{ kind: 'part', rule: null, version: null, part: text }] }));
});

const WARNING = 'This rule has a character you cannot see';
for (const [what, text, mark] of [
  ['a zero-width space', 'Dates in\u200B files.', 'zero-width space'],
  ['a control character', 'Dates in\u0007 files.', 'character U+0007'],
  ['a blank sign', 'Dates in\u2800 files.', 'blank braille sign'],
  ['unusual spaces in a row', 'Dates in\u2003\u2003files.', 'em space'],
]) {
  test(`US2-2, US2-3: ${what} gives the warning before the text and a mark at its place`, async () => {
    await open(async (page) => {
      const words = await modalText(page);
      includes(words, WARNING, 'the rule');
      const [warning, start, place] = [words.indexOf(WARNING), words.indexOf('Dates in'), words.indexOf(mark, words.indexOf('Dates in'))];
      assert.ok(warning < start && start < place && place < words.indexOf('files.', start), words);
    }, version({ text }));
  });
}

test('US2-4: a long row of spaces and tabs have a mark with their number, without a warning', async () => {
  await open(async (page) => {
    const words = await modalText(page);
    includes(words, '5 spaces', '2 tabs');
    lacks(words, WARNING);
  }, version({ text: 'a     b\t\tc' }));
});

test('US2-5, FR-009: the warning names each field, and the mark is in that field', async () => {
  const H = 'a\u200Bb';
  const of = version({
    reason: H,
    source: H,
    paths: ['src/', H],
    kinds: [H],
    project: { ...WEBSHOP, name: H },
    proposedBy: { name: H, agent: true },
    links: [{ kind: 'part', rule: null, version: null, part: H }],
  });
  await open(async (page) => {
    const { text, facts } = await modal(page);
    includes(text, WARNING, 'why', 'where it comes from', 'the files', 'a link', 'the kind of work', 'the project', 'who proposed it');
    lacks(text.slice(0, text.indexOf('The rule, word for word')), 'the rule,');
    for (const name of ['Counts for', 'Kind of work', 'Files', 'Comes from']) includes(facts[name], 'zero-width space');
  }, of);
});

test('FR-009: the confirmation of a rejection has the warning before the text, also for one that only Kiblet names', async () => {
  for (const [of, more] of [
    [version({ text: 'Dates in\u200B files.' }), 'A mark shows where.'],
    [version({ text: 'Dates in files.', hiddenCharacters: ['text'] }), 'Studio could not mark the place.'],
  ]) {
    await open(async (page) => {
      await press(page, 'Reject');
      const words = await modalText(page);
      includes(words, 'Reject this rule?', WARNING, 'the rule', more);
      assert.ok(words.indexOf(WARNING) < words.indexOf('Dates in'), words);
    }, of);
  }
  // A field that the confirmation does not show gives no warning there.
  await open(async (page) => {
    await press(page, 'Reject');
    lacks(await modalText(page), WARNING);
  }, version({ reason: 'Because\u200B.' }));
});

test('FR-009: an unknown state with a hidden character gives the warning', async () => {
  await open(async (page) => {
    const { text, actions } = await modal(page);
    includes(text, 'Studio does not know the state of this rule', 'zero-width space', WARNING, 'its state');
    assert.deepEqual(actions, []);
  }, version({ state: 'pau\u200Bsed' }));
});

test('US2-6, FR-010: a field that only Kiblet names is in the warning, which says that the place could not be marked', async () => {
  await open(async (page) => {
    const words = await modalText(page);
    includes(words, WARNING, 'why', 'Kiblet found one, but Studio could not mark the place.', 'something-new');
    lacks(words, 'A mark shows where.');
  }, version({ hiddenCharacters: ['reason', 'something-new'] }));
});

test('FR-009: a hidden character in the version in force, in a clash and in an ending rule has its own warning and mark', async () => {
  const hidden = (id) => approved({ id, rule: `r-${id}`, text: `Text ${id}\u200B.` });
  await open(async (page) => {
    const words = await modalText(page);
    assert.equal(words.split(WARNING).length - 1, 3, words);
    for (const id of ['one', 'two', 'three']) assert.match(words, new RegExp(`Text ${id}\u200B\\s?zero-width space`));
  }, plain, { inForce: { ...hidden('one'), rule: plain.rule }, clashes: [{ link, other: hidden('two') }], ends: [ending(hidden('three'))] }, undefined, { has: true });
});

test('US2-7: a change shows the text now and after the yes, and each other field that differs with both values', async () => {
  const kept = { kind: 'needs', rule: 'r-kept', version: 'v-kept', part: 'the old part' };
  const of = version({ links: [{ kind: 'follows', rule: 'r-next', version: 'v-next', part: 'the new part' }] });
  const inForce = approved({
    rule: of.rule,
    text: 'Write tests.',
    reason: 'It was the habit.',
    project: null,
    priority: 'P0',
    kinds: ['text'],
    paths: [],
    source: 'An older note',
    links: [kept],
  });
  await open(async (page) => {
    const { title, text, facts } = await modal(page);
    assert.equal(title, 'Change to a rule');
    const [now, old, then, fresh] = ['Now', 'Write tests.', 'After your yes', of.text].map((words) => text.indexOf(words));
    assert.ok(now >= 0 && now < old && old < then && then < fresh, text);
    const both = Object.fromEntries(Object.entries(facts).filter(([name]) => /, (now|after your yes)$/.test(name)));
    assert.deepEqual(both, {
      'Why, now': 'It was the habit.',
      'Why, after your yes': of.reason,
      'Counts for, now': 'All projects',
      'Counts for, after your yes': 'webshop, a private project',
      'Priority, now': 'High (P0), given first',
      'Priority, after your yes': 'Normal (P2)',
      'Kind of work, now': 'text',
      'Kind of work, after your yes': 'code',
      'Files, now': 'Everywhere',
      'Files, after your yes': 'src/',
      'Comes from, now': 'An older note',
      'Comes from, after your yes': of.source,
      'Links, now': 'needs, the part the old part, v-kept',
      'Links, after your yes': 'follows, the part the new part, v-next',
    });
  }, of, { inForce }, undefined, { has: true });
});

test('US2-7: the same project that was public and is private is a difference, and nothing else is', async () => {
  const inForce = approved({ ...plain, id: 'v-tests-0', state: 'in-force', project: { ...WEBSHOP, public: true } });
  await open(async (page) => {
    const { facts } = await modal(page);
    const both = Object.fromEntries(Object.entries(facts).filter(([name]) => /, (now|after your yes)$/.test(name)));
    assert.deepEqual(both, { 'Counts for, now': 'webshop, a public project', 'Counts for, after your yes': 'webshop, a private project' });
  }, plain, { inForce }, undefined, { has: true });
});

test('US2-7: another order of kinds and files is not shown as a difference', async () => {
  const lists = { kinds: ['a', 'b'], paths: ['c', 'd'] };
  const inForce = approved({ ...version(lists), id: 'v-tests-0', state: 'in-force', text: 'Write tests.', kinds: ['b', 'a'], paths: ['d', 'c'] });
  await open(async (page) => {
    const { facts } = await modal(page);
    assert.deepEqual(Object.keys(facts).filter((name) => name.includes(', now')), []);
    includes(await modalText(page), 'Write tests.');
  }, version(lists), { inForce }, undefined, { has: true });
});

test('US2-8: a clash shows the other rule and says that both would count, or that it does not count now', async () => {
  await open(async (page) => {
    const words = await modalText(page);
    includes(words, 'Goes against another rule', other.text, 'That rule stays when you say yes, so both would count.');
    lacks(words, 'does not count now');
  }, plain, { clashes: [{ link, other }] });
  await open(async (page) => {
    const words = await modalText(page);
    includes(words, other.text, 'That rule does not count now.');
    lacks(words, 'both would count');
  }, plain, { clashes: [{ link, other: { ...other, state: 'ended' } }] });
});

test('US2-9: the rules that a yes ends, and a version that waits there, each with its full text', async () => {
  const text = `${'Never do this. '.repeat(40)}The end.`;
  const next = version({ id: 'v-y-2', text: 'The waiting version there.' });
  await open(async (page) => {
    const words = await modalText(page);
    includes(words, 'Your yes ends these rules', other.text, text, 'This version waits there. It goes away too', next.text);
  }, plain, { ends: [ending(other), ending(approved({ id: 'v-x-1', text }), { id: next.id, version: next })] });
});

test('US2-10: the public statement, the source and each link that is left out', async () => {
  const later = { kind: 'needs', rule: 'r-later', version: null, part: null };
  await open(async (page) => {
    const words = await modalText(page);
    includes(words, 'The project is public, so everyone can read the rule there.', 'Where it comes from is left out.', 'against', 'r-later');
    assert.equal(words.split('It can appear there later without another yes.').length - 1, 1, words);
    assert.match(words, /r-later\s?\. It can appear/);
    lacks(words, 'Studio asks you about');
  }, own, {}, [variant(own, { leftOut: [{ link, canAppear: false }, { link: later, canAppear: true }] })]);
});

test('US2-10: without a source nothing is said about it', async () => {
  await open(async (page) => {
    const words = await modalText(page);
    includes(words, 'everyone can read the rule there');
    lacks(words, 'left out');
  }, publicVersion({ source: null }), {}, [variant(own, { sourceLeftOut: false })]);
});

test('a public preview that says something else than the rule shows it', async () => {
  const rule = { ...variant(own).rule, text: 'Dates are written out.', kinds: ['text'] };
  await open(async (page) => {
    includes(await modalText(page), 'Dates are written out.', own.text);
  }, own, {}, [variant(own, { rule })]);
});

test('US2-11: a right-to-left text has its own direction and turns nothing beside it', async () => {
  const hebrew = '\u05D0\u05D1\u05D2 \u05D3\u05D4\u05D5';
  await open(async (page) => {
    const directions = await page.evaluate((words) => {
      const root = document.querySelector('studio-rules-screen').shadowRoot;
      const all = [...root.querySelectorAll('ocelle-dialog [data-exact]')];
      return all.map((node) => [node.textContent === words, getComputedStyle(node).direction]);
    }, hebrew);
    assert.ok(directions.some(([isText]) => isText), 'the text is there');
    assert.ok(directions.every(([isText, direction]) => direction === (isText ? 'rtl' : 'ltr')), JSON.stringify(directions));
  }, version({ text: hebrew }));
});

test('US2-12: public projects do not get the rule with this yes, and Studio asks about them next', async () => {
  await open(async (page) => {
    const words = await modalText(page);
    includes(words, 'Public projects do not get this rule with your yes. Studio asks you about them next.');
    lacks(words, 'everyone can read', 'Public projects lose', 'no project gets the rule');
  }, version({ project: null, appliesToPublicProject: true }));
  await open(async (page) => {
    includes(await modalText(page), 'The project is public. Studio asks you about it next. Until then no project gets the rule.');
  }, own, { inForce: approved({ rule: own.rule, project: null }) }, undefined, { has: true });
});

const PUBLIC_YES = { by: 'Ada', at: '2026-12-04T09:00:00Z' };
test('US2-12, FR-040: what public projects lose, with the rule itself', async () => {
  const inForce = approved({ rule: own.rule, project: null, appliesToPublicProject: true, publicApproval: PUBLIC_YES, text: 'Dates have to sort.' });
  await open(async (page) => {
    includes(await modalText(page), 'Public projects lose a rule with your yes', 'Dates have to sort.', 'Only the project of this rule gets the new one, after a separate yes. The others lose the old one.');
    lacks(await modalText(page), 'They get the new one');
  }, own, { inForce }, undefined, { has: true });
  await open(async (page) => {
    const words = await modalText(page);
    includes(words, 'Public projects lose a rule with your yes', 'Dates have to sort.');
    lacks(words, 'separate yes', 'Studio asks you about');
  }, plain, { inForce: { ...inForce, rule: plain.rule } }, undefined, { has: true });
});

test('US2-13: a replaced part shows the part and the other rule, which stays', async () => {
  await open(async (page) => {
    includes(await modalText(page), 'Replaces a part of another rule', 'the second sentence', other.text, 'That rule stays.');
  }, plain, { partly: [{ part: 'the second sentence', other }] });
});

test('US2-14: before the details are there the modal shows the tile\'s data and offers no answer', async () => {
  await openScreen(gallery, { view: view(waiting(plain)) }, async (page) => {
    await openTile(page, '');
    const { text, actions } = await modal(page);
    includes(text, plain.text, plain.reason, 'The rest is being read');
    assert.deepEqual(actions, []);
    await supply(page, { view: view({ ...waiting(plain), details: [detail(plain, 5)] }) });
    lacks(await modalText(page), 'The rest is being read', 'changed');
    await theOne(page, 'button', 'Approve');
  });
});

for (const [what, outcome, isSaid] of [
  ['no answer', null, false],
  ['the result "stored"', { is: 'stored', version: null }, false],
  ['the result "lost"', { is: 'lost' }, false],
  ['the result "signed-out"', { is: 'signed-out' }, true],
]) {
  test(`US7-6: the sign-in ends after ${what}: "Your answer was not stored" is ${isSaid ? '' : 'not '}said`, async () => {
    await open(async (page, data) => {
      if (outcome !== null) {
        await press(page, 'Approve');
        await supply(page, { view: { ...data, results: [result(plain, 'approve', 9, outcome)] } });
        // A stored answer closes the modal; its tile can still be there for a moment.
        if (outcome.is === 'stored') await openTile(page, 'Write the failing');
      }
      await supply(page, { status: 'signed-out' });
      const words = await modalText(page);
      includes(words, 'Your sign-in to Kiblet has ended');
      assert.equal(words.includes('Your answer was not stored.'), isSaid, words);
    });
  });
}

test('US2-15: details that could not be read: only "Read it again", which sends its event', async () => {
  await openScreen(gallery, { view: view({ ...waiting(plain), details: [detail(plain, 5, 'unread')] }) }, async (page) => {
    await openTile(page, '');
    const { text, actions } = await modal(page);
    includes(text, plain.text, 'The details could not be read');
    assert.deepEqual(actions, ['Read it again']);
    await press(page, 'Read it again');
    assert.deepEqual(await sentEvents(page), [OPENED(plain), OPENED(plain)]);
  });
});

for (const content of ['reading', 'unread']) {
  test(`the newest text that was shown stays while its details are "${content}"`, async () => {
    await open(async (page, data) => {
      const next = version({ text: 'The newest text.', reason: 'The newest reason.' });
      await supply(page, { view: { ...data, details: [detail(next, 9)] } });
      includes(await modalText(page), 'This rule has changed', next.text);
      await supply(page, { view: { ...data, details: [detail(plain, 10, content)] } });
      const { text, actions } = await modal(page);
      includes(text, next.text, next.reason);
      lacks(text, plain.text, plain.reason);
      assert.deepEqual(actions, content === 'unread' ? ['Read it again'] : []);
      // It was on the screen, but nobody went on with it: the same text again is still a change.
      await supply(page, { view: { ...data, details: [detail(next, 11)] } });
      assert.deepEqual((await modal(page)).actions, ['Go on with the new state']);
    });
  });
}

test('a text that is missing is said at its place, and only "Reject" is offered', async () => {
  await open(async (page) => {
    const { text, actions } = await modal(page);
    includes(text, 'Studio cannot show this rule.', other.text);
    assert.deepEqual(actions, ['Reject']);
  }, plain, { ends: [ending(other, { id: 'v-y-2', version: null })] });
});

// ---- the protected yes, on the screen ----

test('a project of the preview becomes public or private: the modal names it and offers only to go on', async () => {
  const both = [variant(own, { projects: [DOCS_SITE, WEBSHOP] })];
  await open(async (page, data) => {
    await theOne(page, 'button', 'Approve');
    await supply(page, { view: { ...data, projects: projects({ [WEBSHOP.id]: true }) } });
    const { text, actions } = await modal(page);
    includes(text, 'This rule has changed', 'webshop is public now.');
    lacks(text, 'docs-site is');
    assert.deepEqual(actions, ['Go on with the new state']);
    await press(page, 'Go on with the new state');
    await press(page, 'Approve');
    assert.deepEqual((await sentEvents(page)).at(-1), event('studio-rule-approve', { version: own.id, publicStatement: true, shown: { detail: 5, preview: 6 } }));
  }, own, {}, both);
});

test('no state of the modal has a field to fill in, or asks for a password', async () => {
  await open(async (page, data) => {
    for (const next of [{}, { status: 'signed-out' }, { status: 'offline' }, { status: 'ready', view: { ...data, details: [detail(plain, 9, 'unread')] } }]) {
      await supply(page, next);
      assert.ok((await modal(page)) !== null, 'the modal stays open');
      assert.equal(await page.locator('input, textarea').count(), 0);
      assert.doesNotMatch(await visibleWords(page), /password/i);
    }
  });
});

test('the address in the offline modal is the one of the host', async () => {
  await open(async (page) => {
    await supply(page, { status: 'offline' });
    includes(await modalText(page), 'Studio cannot reach your Kiblet', ADDRESS, plain.text);
    assert.equal(await count(page, 'button', 'Approve'), 0);
  });
});

// ---- literal text on the screen itself (review R1-01, R1-02) ----

const CLIPBOARD = { permissions: ['clipboard-read', 'clipboard-write'] };
const escaped = (text) => text.replace(/[^\x20-\x7e]/gu, (each) => `\\u{${each.codePointAt(0).toString(16).toUpperCase()}}`);
async function copy(page) {
  await page.evaluate(() => navigator.clipboard.writeText('nothing was copied'));
  await page.keyboard.press('Control+C');
  return escaped(await page.evaluate(() => navigator.clipboard.readText()));
}

test('a rule text that is copied from the screen equals the original, without its marks', async () => {
  const text = 'one\u200B two\u00A0\u00A0three     four\nfive\t\u202Esix';
  await open(async (page) => {
    includes(await modalText(page), 'zero-width space');
    await selectTexts(page, 'one');
    assert.equal(await copy(page), escaped(text));
  }, version({ text }), {}, undefined, CLIPBOARD);
});

test('two texts that are copied together are two lines', async () => {
  await open(async (page) => {
    await selectTexts(page, 'Write tests.', plain.text);
    const copied = await copy(page);
    includes(copied, 'Write tests.\\u{A}', `\\u{A}${plain.text}`);
  }, plain, { inForce: approved({ rule: plain.rule, text: 'Write tests.' }) }, undefined, { has: true, ...CLIPBOARD });
});

test('line breaks of a rule text are shown, in the modal and in the tile', async () => {
  await open(async (page) => {
    const places = await page.evaluate(() => {
      const root = document.querySelector('studio-rules-screen').shadowRoot;
      return ['ocelle-dialog', 'ocelle-action-row'].map((where) => {
        const text = [...root.querySelectorAll(`${where} [data-exact]`)].find((each) => each.textContent.includes('one\ntwo'));
        if (text === undefined) return 'no text';
        const node = [...text.childNodes].find((each) => each.nodeType === window.Node.TEXT_NODE && each.data.includes('one'));
        const [one, two] = ['one', 'two'].map((word) => {
          const range = document.createRange();
          range.setStart(node, node.data.indexOf(word));
          range.setEnd(node, node.data.indexOf(word) + 1);
          return range.getBoundingClientRect();
        });
        return two.top >= one.bottom - 1 ? 'two lines' : 'one line';
      });
    });
    assert.deepEqual(places, ['two lines', 'two lines']);
  }, version({ text: 'one\ntwo' }));
});
