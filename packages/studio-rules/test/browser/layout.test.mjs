// The mosaic's layout (plan D6, FR-003, FR-005): the number of columns, the tile with high priority, and one order for the
// page, for reading and for Tab. A squeezed grid is never wider than the window, so only this file sees it.
import assert from 'node:assert/strict';
/* global document */
import { after, before, test } from 'node:test';
import { startGallery } from '../support/gallery.mjs';
import { focusTab, focused, openScreen, tiles } from '../support/screen.mjs';
import { proposal, read, version, view } from '../support/data.mjs';

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

const rule = (name, over = {}) => proposal(version({ id: `v-${name}`, rule: `r-${name}`, text: `Rule ${name}.`, ...over }));
/** Nine rules. In the data the one with high priority is the fourth, and one has a priority that the screen does not know. */
const NINE = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'].map((name) => rule(name, { priority: { b: 'P1', d: 'P0' }[name] ?? 'P2' }));
const IN_ORDER = ['d', 'a', 'b', 'c', 'e', 'f', 'g', 'h', 'i'].map((name) => `v-${name}`);

const show = (use, options, items = NINE) => openScreen(gallery, { view: view({ proposals: read(items) }) }, use, options);
const near = (a, b) => Math.abs(a - b) <= 1;
const lefts = (all) => all.map(({ left }) => left).filter((left, index, each) => each.findIndex((other) => near(other, left)) === index);
const ordinary = (all) => all.filter(({ id }) => id !== 'v-d');

for (const [width, columns] of [[1280, 3], [900, 2], [390, 1]]) {
  test(`${width} pixels: ${columns} columns of the same width`, async () => {
    await show(async (page) => {
      const all = await tiles(page);
      // This text is the token of the gate's plant (contracts/ci-gate.md).
      assert.equal(lefts(ordinary(all)).length, columns, 'plant check: wrong number of columns');
      const [first] = ordinary(all);
      assert.ok(ordinary(all).every((tile) => near(tile.width, first.width)), JSON.stringify(all));
      assert.equal(all.length, 9);
    }, { width });
  });

  test(`${width} pixels: the tile with high priority is ${Math.min(columns, 2)} columns wide and is the first`, async () => {
    await show(async (page) => {
      const all = await tiles(page);
      assert.deepEqual(all.map(({ id }) => id), IN_ORDER);
      const [high, ...rest] = all;
      const left = Math.min(...rest.map((tile) => tile.left));
      const right = Math.max(...rest.map((tile) => tile.right));
      const second = lefts(rest).sort((a, b) => a - b)[1];
      const end = columns === 1 ? right : rest.find((tile) => near(tile.left, second)).right;
      assert.ok(near(high.left, left) && near(high.right, end), `${JSON.stringify(high)} ends at ${end}`);
    }, { width });
  });

  test(`${width} pixels: the order on the page is the order of the source, and no tile lies over another`, async () => {
    await show(async (page) => {
      const all = await tiles(page);
      const onPage = [...all].sort((a, b) => (near(a.top, b.top) ? a.left - b.left : a.top - b.top));
      assert.deepEqual(onPage.map(({ id }) => id), IN_ORDER);
      const over = all.flatMap((a, index) =>
        all.slice(index + 1).filter((b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1),
      );
      assert.deepEqual(over, []);
    }, { width });
  });
}

test('Tab goes through the tiles in the same order', async () => {
  await show(async (page) => {
    await focusTab(page);
    const seen = [];
    // The tab's panel may be a stop of its own before its tiles.
    for (let stop = 0; stop < IN_ORDER.length + 2 && seen.length < IN_ORDER.length; stop += 1) {
      await page.keyboard.press('Tab');
      const { tag, name } = await focused(page);
      if (tag === 'ocelle-action-row') seen.push(`v-${/Rule (\w)\./.exec(name)[1]}`);
    }
    assert.deepEqual(seen, IN_ORDER);
  });
});

test('several rules with high priority come first, in the order of the data', async () => {
  const items = [rule('a'), rule('b', { priority: 'P0' }), rule('c', { priority: 'p0' }), rule('d', { priority: 'P0' })];
  await show(async (page) => {
    assert.deepEqual((await tiles(page)).map(({ id }) => id), ['v-b', 'v-d', 'v-a', 'v-c']);
  }, {}, items);
});

test('the number of columns follows the width of the screen itself, not the one of the window', async () => {
  await show(async (page) => {
    await page.evaluate(() => {
      document.querySelector('studio-rules-screen').style.inlineSize = '420px';
    });
    assert.equal(lefts(ordinary(await tiles(page))).length, 1, 'plant check: wrong number of columns');
  }, { width: 1280 });
});
