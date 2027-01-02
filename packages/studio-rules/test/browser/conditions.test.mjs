// Conditions that are easy to forget (spec.md, Edge Cases): text at 200 %, forced colours, reduced motion, and very long or
// very many data. Everything is measured in the page; each measure is also shown to find what it looks for.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
/* global document, window, getComputedStyle, ShadowRoot, NodeFilter */
import { startGallery, tooWide } from '../support/gallery.mjs';
import { DOCS_SITE, STARTER_KIT, WEBSHOP, approved, detail, projects, proposal, read, ruleDetail, version, view } from '../support/data.mjs';
import { atRest, count, openScreen, openTile, playHere, press, showApproved } from '../support/screen.mjs';

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

// ---- 200 % text ----

/**
 * Runs in the page: the texts and fields that overlap, that a box cuts off, or that reach over the edge of their own
 * button, tag, tile or notice. Of an open modal, or else of the screen.
 */
function unreadable() {
  const screen = document.querySelector('studio-rules-screen');
  const dialog = screen.shadowRoot.querySelector('ocelle-dialog[open]');
  const up = (each) => each.assignedSlot ?? each.parentElement ?? (each.getRootNode() instanceof ShadowRoot ? each.getRootNode().host : null);
  const above = (each) => (each === null ? [] : [each, ...above(up(each))]);
  const short = (text) => text.replace(/\s+/g, ' ').trim().slice(0, 50);
  const boxes = [];
  const visit = (root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.shadowRoot) visit(node.shadowRoot);
      const isText = node.nodeType === 3;
      if (isText ? node.data.trim() === '' || node.parentElement?.matches('style, script, option') !== false : !node.matches('textarea, select')) continue;
      const owner = isText ? node.parentElement : node;
      if (!owner.checkVisibility({ visibilityProperty: true })) continue;
      const parents = above(owner);
      // Words for a screen reader alone, in a box of one pixel.
      if (parents.some((each) => getComputedStyle(each).overflow !== 'visible' && Math.min(each.clientWidth, each.clientHeight) <= 1)) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const lines = isText ? [...range.getClientRects()].filter(({ width }) => width > 1) : [node.getBoundingClientRect()];
      for (const line of lines) boxes.push({ node, parents, line, name: isText ? short(node.data) : node.localName });
    }
  };
  if (dialog === null) visit(screen.shadowRoot);
  else {
    visit(dialog.shadowRoot);
    visit(dialog);
  }
  const problems = new Set();
  const OWN = 'ocelle-button, ocelle-pill-tag, ocelle-segment, ocelle-tab, ocelle-action-row, ocelle-card, ocelle-notice';
  for (const { node, parents, line, name } of boxes) {
    if (line.left < -1 || line.right > document.documentElement.clientWidth + 1) problems.add(`outside of the window: ${name}`);
    for (const each of parents) {
      if (each === node) continue;
      const box = each.getBoundingClientRect();
      const { overflowX, overflowY } = getComputedStyle(each);
      const isWider = line.left < box.left - 1 || line.right > box.right + 1;
      const isHigher = line.top < box.top - 1 || line.bottom > box.bottom + 1;
      if ((overflowX !== 'visible' && isWider) || (['hidden', 'clip'].includes(overflowY) && isHigher)) problems.add(`cut off by ${each.localName}: ${name}`);
      if (each.matches(OWN) && (isWider || isHigher)) problems.add(`over the edge of ${each.localName}: ${name}`);
    }
    if (node.localName === 'select') {
      const pen = document.createElement('canvas').getContext('2d');
      const { font, paddingLeft, paddingRight } = getComputedStyle(node);
      pen.font = font;
      const words = node.selectedOptions[0]?.text ?? '';
      const isCut = pen.measureText(words).width > node.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight) + 1;
      // A select of the browser does not wrap: then the chosen words are there once more.
      const isBeside = boxes.some((each) => each.node.nodeType === 3 && each.node !== node && each.node.data.includes(words) && above(each.node.parentElement).includes(node.getRootNode().host.parentElement));
      if (isCut && !isBeside) problems.add(`cut off by select: ${short(words)}`);
    }
  }
  // Two things in the same scrolled box are compared where they are; else only what the box shows of them can be covered.
  const isScroller = (each) => ['auto', 'scroll'].includes(getComputedStyle(each).overflowY);
  const inner = boxes.map(({ node, parents, line, name }) => {
    // The line of a text has air above and below its letters.
    const own = { left: line.left + 1, right: line.right - 1, top: line.top + line.height * 0.2, bottom: line.bottom - line.height * 0.2 };
    const scrollers = parents.filter((each) => each !== node && isScroller(each));
    const seen = scrollers.map((each) => each.getBoundingClientRect()).reduce((part, { left, right, top, bottom }) => ({ left: Math.max(part.left, left), right: Math.min(part.right, right), top: Math.max(part.top, top), bottom: Math.min(part.bottom, bottom) }), own);
    return { node, name, own, seen, scroller: scrollers[0] };
  });
  inner.forEach((one, index) => {
    for (const other of inner.slice(index + 1)) {
      const [a, b] = one.scroller === other.scroller ? [one.own, other.own] : [one.seen, other.seen];
      if (one.node !== other.node && Math.max(a.left, b.left) < Math.min(a.right, b.right) && Math.max(a.top, b.top) < Math.min(a.bottom, b.bottom)) problems.add(`overlap: ${one.name} / ${other.name}`);
    }
  });
  return { problems: [...problems], number: boxes.length };
}

const LARGE = [
  'mosaic-waiting', 'message-approved', 'mosaic-approved', 'mosaic-questions', 'mosaic-nothing-waits', 'screen-offline',
  'waiting-change', 'waiting-ends-others', 'refused-separate-yes', 'fixture-control-character', 'public-variants', 'question-characters',
  'form-field-problem', 'form-kinds-not-fitting', 'form-separate-yes',
];

/** A person sets a larger text in the browser: the size that everything else is counted from. */
async function withLargeText(page, use) {
  const sheet = await page.addStyleTag({ content: ':root { font-size: 200%; }' });
  await atRest(page);
  await use();
  // The page is used again for the next story.
  await sheet.evaluate((each) => each.remove());
}

// Between the two widths the fields of the form stand beside each other, or below.
for (const [width, stories] of [[1280, LARGE], [900, LARGE.filter((each) => each.startsWith('form-'))], [390, LARGE]]) {
  test(`200 % text at ${width} pixels: nothing overlaps, is cut off or scrolls sideways`, async () => {
    const wrong = {};
    for (const story of stories) {
      await gallery.visit({ story }, { width }, (page) =>
        withLargeText(page, async () => {
          const { problems, number } = await page.evaluate(unreadable);
          assert.ok(number > 3, `${story}: there are texts`);
          const all = [...problems, ...(await tooWide(page)).map((each) => JSON.stringify(each))];
          if (all.length > 0) wrong[story] = all;
        }),
      );
    }
    assert.deepEqual(wrong, {});
  });
}

test('the measure finds what overlaps and what is cut off', async () => {
  await gallery.visit({ story: 'waiting-change' }, {}, async (page) => {
    await page.evaluate(() => {
      const [first, second] = document.querySelector('studio-rules-screen').shadowRoot.querySelectorAll('ocelle-dialog [data-text]');
      second.style.translate = '0 -40px';
      first.style.cssText = 'overflow: hidden; block-size: 8px;';
    });
    const { problems } = await page.evaluate(unreadable);
    assert.ok(problems.some((each) => each.startsWith('overlap: ')), JSON.stringify(problems));
    assert.ok(problems.some((each) => each.startsWith('cut off by ')), JSON.stringify(problems));
  });
});

// ---- forced colours ----

/** A picture of an element with a little room around it: two of them are compared with each other, never with a stored one. */
async function pictureOf(page, element) {
  const { x, y, width, height } = await element.evaluate((each) => each.getBoundingClientRect().toJSON());
  const view = page.viewportSize();
  const [left, top] = [Math.max(0, x - 8), Math.max(0, y - 8)];
  const clip = { x: left, y: top, width: Math.min(view.width, x + width + 8) - left, height: Math.min(view.height, y + height + 8) - top };
  return (await page.screenshot({ clip })).toString('base64');
}

/** The element with the focus, or the tile around it. */
const withFocus = (page) =>
  page.evaluateHandle(() => {
    let at = document.activeElement;
    while (at?.shadowRoot?.activeElement) at = at.shadowRoot.activeElement;
    return at;
  });
const nameOf = (element) => element.evaluate((each) => `${each.localName} ${each.getAttribute('aria-label') ?? ''} ${(each.textContent || each.getRootNode().host?.textContent) ?? ''}`.replace(/\s+/g, ' ').trim().slice(0, 60));

const FORCED = { forcedColors: 'active', width: 900 };

test('forced colours: each control that has the focus looks different from the same one without it', async () => {
  const same = [];
  for (const [story, stops] of [['message-approved', 7], ['waiting-change', 4], ['form-kinds-not-fitting', 12]]) {
    await gallery.visit({ story }, FORCED, async (page) => {
      assert.ok(await page.evaluate(() => window.matchMedia('(forced-colors: active)').matches));
      const seen = [];
      for (let turn = 0; turn < stops; turn += 1) {
        await page.keyboard.press('Tab');
        const element = await withFocus(page);
        const name = await nameOf(element);
        if (name.startsWith('body') || seen.includes(name)) continue;
        seen.push(name);
        const focused = await pictureOf(page, element);
        await element.evaluate((each) => each.blur());
        if (focused === (await pictureOf(page, element))) same.push(`${story}: ${name}`);
        await element.evaluate((each) => each.focus());
      }
      assert.ok(seen.length >= stops - 2, `${story}: ${seen.join(' | ')}`);
    });
  }
  assert.deepEqual(same, []);
});

test('forced colours: the selected tab, a chosen segment and a kind that is switched on look different from before', async () => {
  const differs = async (page, element, act) => {
    await page.evaluate(() => document.activeElement?.blur());
    const before = await pictureOf(page, element);
    await act();
    await atRest(page);
    await page.evaluate(() => document.querySelector('studio-rules-screen').shadowRoot.activeElement?.blur());
    await page.mouse.move(0, 0);
    await atRest(page);
    return before !== (await pictureOf(page, element));
  };
  await gallery.visit({ story: 'mosaic-waiting' }, FORCED, async (page) => {
    const tab = page.locator('studio-rules-screen ocelle-tab[value="rules"]');
    assert.ok(await differs(page, tab, () => tab.click()), 'the selected tab');
  });
  await gallery.visit({ story: 'form-kinds-not-fitting' }, FORCED, async (page) => {
    const form = page.locator('studio-rules-screen ocelle-dialog[open]');
    const kind = form.locator('ocelle-pill-tag[data-kind-toggle="code"]');
    await kind.scrollIntoViewIfNeeded();
    assert.ok(await differs(page, kind, () => kind.click()), 'the kind that is switched on');
    const segment = form.locator('ocelle-segment[value="all"]');
    await segment.scrollIntoViewIfNeeded();
    const above = await segment.evaluate((each) => each.getBoundingClientRect().top);
    assert.ok(await differs(page, segment, () => segment.click()), 'the chosen segment');
    assert.equal(await segment.evaluate((each) => each.getBoundingClientRect().top), above, 'it is at the same place in both pictures');
  });
});

test('forced colours: warnings, marks and tags have a frame that is not the colour of the ground', async () => {
  for (const [story, selectors] of [
    ['fixture-control-character', ['ocelle-notice[data-warning]', 'ocelle-dialog [data-mark]']],
    ['mosaic-waiting', ['ocelle-pill-tag[status="warning"]', 'ocelle-pill-tag[status="danger"]']],
    ['message-approved', ['ocelle-notice']],
  ]) {
    await gallery.visit({ story }, FORCED, async (page) => {
      for (const selector of selectors) {
        const all = await page.locator(`studio-rules-screen ${selector}:visible`).evaluateAll((found) =>
          found.map((each) => {
            const ground = getComputedStyle(document.body).backgroundColor;
            const isFramed = [each, ...(each.shadowRoot?.querySelectorAll('*') ?? [])].some((part) => {
              const { borderInlineStartStyle: style, borderInlineStartWidth: width, borderInlineStartColor: color } = getComputedStyle(part);
              return style !== 'none' && parseFloat(width) > 0 && color !== ground && color !== 'rgba(0, 0, 0, 0)';
            });
            return { isFramed, words: each.textContent.replace(/\s+/g, ' ').trim() };
          }),
        );
        assert.ok(all.length > 0, `${story} has ${selector}`);
        assert.deepEqual(all.filter(({ isFramed, words }) => !isFramed || words === ''), [], `${story}: ${selector}`);
      }
    });
  }
});

// ---- reduced motion ----

/** Everything that moves while `use` runs: what an animation or a transition changes, also of a spinner. */
async function movesIn(page, use) {
  await page.evaluate(() => {
    window.rulesMoves = new Set();
    const roots = (root) => [root, ...[...root.querySelectorAll('*')].flatMap((each) => (each.shadowRoot ? roots(each.shadowRoot) : []))];
    const look = () => {
      if (window.rulesMoves === undefined) return;
      for (const each of roots(document).flatMap((root) => root.getAnimations())) {
        const { duration } = each.effect.getComputedTiming();
        if (duration > 1) window.rulesMoves.add(`${each.effect.target?.localName}: ${each.animationName ?? each.transitionProperty}`);
      }
      window.requestAnimationFrame(look);
    };
    look();
  });
  await use();
  return page.evaluate(() => {
    const seen = [...window.rulesMoves];
    delete window.rulesMoves;
    return seen;
  });
}

for (const [motion, isStill] of [['reduce', true], ['no-preference', false]]) {
  test(`motion "${motion}": ${isStill ? 'nothing moves' : 'the same measure sees that something does'}`, async () => {
    const of = version({ text: 'Ask before you add a dependency.' });
    const data = view({ proposals: read([proposal(of)]), details: [detail(of, 5)] });
    await openScreen(gallery, { view: data }, async (page) => {
      const moves = await movesIn(page, async () => {
        // The bar of the first reading moves for seconds, so this does not wait for its end.
        for (const status of ['loading', 'ready']) {
          await page.evaluate(async (next) => {
            document.querySelector('studio-rules-screen').status = next;
            for (let turn = 0; turn < 3; turn += 1) await new Promise((resolve) => window.requestAnimationFrame(resolve));
          }, status);
        }
        await openTile(page, of.text);
        await page.keyboard.press('Tab');
        await press(page, 'Reject');
        await press(page, 'Back');
        await press(page, 'Change the text');
        await page.locator('studio-rules-screen ocelle-disclosure').first().evaluate((each) => { each.open = true; });
        await atRest(page);
        await press(page, 'Cancel');
        await showApproved(page);
      });
      if (isStill) assert.deepEqual(moves, []);
      else assert.notDeepEqual(moves, []);
    }, { reducedMotion: motion });
  });
}

// ---- very long and very many data ----

const fifty = (name) => Array.from({ length: 50 }, (_, index) => `${name}-${index + 1}`);
const LONG = `${'Say what you do, and do what you say. '.repeat(263).slice(0, 9985)}The very end.`;
const LONG_WORD = `${'w'.repeat(9992)}-the-end`;
const LONG_NAME = { ...WEBSHOP, name: `${'n'.repeat(9992)}-the-end` };
const MUCH = {
  text: LONG,
  reason: LONG_WORD,
  project: LONG_NAME,
  kinds: fifty('kind'),
  paths: fifty('src/folder'),
  links: fifty('part').map((part) => ({ kind: 'needs', rule: 'r-other', version: 'v-other', part })),
};

for (const width of [1280, 390]) {
  test(`10,000 characters in a text, a word and a project name, and 50 kinds, files and links, at ${width} pixels`, async () => {
    assert.deepEqual([LONG, LONG_WORD, LONG_NAME.name].map(({ length }) => length).every((length) => length >= 9998), true);
    const [waiting, counting] = [version(MUCH), approved({ ...MUCH, id: 'v-much-1', rule: 'r-much' })];
    const named = projects().map((each) => (each.id === LONG_NAME.id ? { ...each, name: LONG_NAME.name, kinds: MUCH.kinds } : each));
    const data = view({ projects: named, proposals: read([proposal(waiting)]), rules: read([counting]), details: [detail(waiting, 5), ruleDetail(counting, 6)] });
    const assertWhole = async (page, what, wanted) => {
      assert.deepEqual(await tooWide(page), [], `${what}: nothing scrolls sideways`);
      const { problems } = await page.evaluate(unreadable);
      assert.deepEqual(problems, [], what);
      const shown = await page.evaluate(() => {
        const dialog = document.querySelector('studio-rules-screen').shadowRoot.querySelector('ocelle-dialog[open]');
        const fields = [...dialog.querySelectorAll('ocelle-form-textarea')].map((each) => each.value);
        return [dialog.textContent, ...fields].join(' ');
      });
      assert.deepEqual(wanted.filter((each) => !shown.includes(each)).map((each) => each.slice(-20)), [], `${what}: all of it is there`);
    };
    const ALL = [LONG, LONG_WORD, LONG_NAME.name, ...MUCH.kinds, ...MUCH.paths, ...fifty('part')];
    await openScreen(gallery, { view: data }, async (page) => {
      assert.deepEqual(await tooWide(page), [], 'the tile');
      assert.deepEqual((await page.evaluate(unreadable)).problems, [], 'the tile');
      await openTile(page, 'Shortened. Open it to read everything.');
      await assertWhole(page, 'the waiting rule', ALL);
      for (const name of ['Approve', 'Change the text', 'Reject']) assert.equal(await count(page, 'button', name), 1, name);
      await press(page, 'Change the text');
      await assertWhole(page, 'the form', ALL);
      await press(page, 'Cancel');
      await showApproved(page);
      await openTile(page, 'Shortened. Open it to read everything.');
      await assertWhole(page, 'the approved rule', ALL);
      await press(page, 'Stop this rule');
      await assertWhole(page, 'the confirmation', [LONG]);
    }, { width });
  });
}

// ---- a chosen name that its field cuts off ----

/** For the two selects of the form: what is chosen, whether the select cuts it off, and whether it is there once more below. */
const chosenIn = (page) =>
  page.evaluate(() =>
    Object.fromEntries(
      [...document.querySelector('studio-rules-screen').shadowRoot.querySelectorAll('ocelle-dialog ocelle-form-select')].map((field) => {
        const select = field.shadowRoot.querySelector('select');
        const words = select.selectedOptions[0].text;
        const { font, paddingLeft, paddingRight } = getComputedStyle(select);
        const pen = document.createElement('canvas').getContext('2d');
        pen.font = font;
        const below = [...field.parentElement.children].filter((each) => each !== field && each.checkVisibility() && each.textContent.includes(words));
        return [field.dataset.field, { words, isCut: pen.measureText(words).width > select.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight), isBelow: below.length > 0 }];
      }),
    ),
  );

test('a chosen project is repeated below its field wherever the field cuts it off, also if it has few but wide letters', async () => {
  const NAMES = [
    'DOCUMENTATION', 'HOMEMADE-DOCS', 'n'.repeat(13), 'W'.repeat(13), 'mmmmwwwwmmmm', 'W'.repeat(12), '@%@%@%@%@%@%', '+=+=+=+=+=+', 'bookshop-demo', 'o'.repeat(11),
    '\u65E5\u672C\u8A9E\u306E\u6587\u66F8\u30D7\u30ED\u30B8\u30A7\u30AF\u30C8', '\u6587\u66F8\u30D7\u30ED\u30B8\u30A7', '\u{1F600}'.repeat(6), 'webshop',
  ];
  const named = NAMES.flatMap((name, index) => [true, false].map((isPublic) => ({ ...WEBSHOP, id: `p-${index}-${isPublic}`, name, public: isPublic })));
  const wrong = [];
  const cut = {};
  await openScreen(gallery, { view: view({ projects: named }) }, async (page) => {
    await press(page, 'Add a rule');
    // 320 and 578 are the narrowest windows for one and for two fields in a row; in the second one they are just there.
    for (const width of [1280, 620, 592, 578, 320]) {
      await page.setViewportSize({ width, height: 900 });
      cut[width] = 0;
      for (const { id } of named) {
        await playHere(page, { field: 'project', value: id });
        const { words, isCut, isBelow } = (await chosenIn(page)).project;
        cut[width] += isCut ? 1 : 0;
        if (isCut && !isBelow) wrong.push(`${width}: ${words}`);
      }
    }
  });
  assert.deepEqual(wrong, []);
  assert.ok(cut[1280] > 0 && cut[320] > cut[1280], `some of them are cut off: ${JSON.stringify(cut)}`);
});

test('a usual name and the two priorities are not repeated where they fit', async () => {
  await openScreen(gallery, { view: view() }, async (page) => {
    await press(page, 'Add a rule');
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      for (const { id, name } of [WEBSHOP, DOCS_SITE, STARTER_KIT]) {
        for (const priority of ['P0', 'P2']) {
          await playHere(page, { field: 'project', value: id }, { field: 'priority', value: priority });
          const all = await chosenIn(page);
          assert.ok(all.project.words.startsWith(name), all.project.words);
          assert.deepEqual(Object.values(all).map(({ isCut, isBelow }) => [isCut, isBelow]), [[false, false], [false, false]], `${width}: ${all.project.words}, ${all.priority.words}`);
        }
      }
    }
  });
});
