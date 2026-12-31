// The first line of a modal, which takes the focus, and the box of a version that waits (specs/030 reviews/pictures.md,
// phase 4): measured in the browser, at two widths and at 200 % zoom.
/* global document, window */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startGallery } from '../support/gallery.mjs';
import * as dataHelpers from '../support/data.mjs';
import { DOCS_SITE, approved, detail, preview, proposal, publicVersion, read, view } from '../support/data.mjs';
import * as screenHelpers from '../support/screen.mjs';
import { atRest, focused, modalText, openScreen, openTile, press, theOne } from '../support/screen.mjs';

// The base of this phase does not have these helpers. They are looked up when a test uses them, not while the file loads.
const ruleDetail = (...of) => dataHelpers.ruleDetail(...of);
const openRule = (...of) => screenHelpers.openRule(...of);

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

const waits = publicVersion();
const waiting = view({ proposals: read([proposal(waits)]), details: [detail(waits, 5)], previews: [preview(waits, 6)] });
const mine = approved({ id: 'v-dates-2', rule: 'r-dates', number: 2, text: waits.text, project: { ...DOCS_SITE }, appliesToPublicProject: true });
const NEWER = 'The version that waits, in words of its own.';
const rules = () =>
  view({ rules: read([mine]), details: [ruleDetail(mine, 5, { waiting: { id: 'v-dates-3', version: publicVersion({ id: 'v-dates-3', text: NEWER }) } })], previews: [preview(mine, 6)] });
const openWaiting = (use, options) =>
  openScreen(gallery, { view: waiting }, async (page) => {
    await openTile(page, waits.text);
    return use(page);
  }, options);

/** Zooming to 200 % halves the window in CSS pixels and doubles the pixels of each. */
const WINDOWS = [
  ['1280 pixels', { width: 1280 }],
  ['390 pixels', { width: 390 }],
  ['1280 pixels at 200 %', { width: 640, height: 450, deviceScaleFactor: 2 }],
];
const ROOM = 4;

/** Presses a button with the keyboard: only then the browser shows where the focus goes. */
async function enter(page, name) {
  await (await theOne(page, 'button', name)).focus();
  await page.keyboard.press('Enter');
  await atRest(page);
}

/** The room between the frame of the focus and what is in the first line, how thick the frame is, and what is cut off. */
const frame = (page) =>
  page.evaluate(() => {
    const line = document.querySelector('studio-rules-screen').shadowRoot.activeElement;
    const style = window.getComputedStyle(line);
    const [offset, width] = [style.outlineOffset, style.outlineWidth].map((each) => Number.parseFloat(each));
    const box = line.getBoundingClientRect();
    const inside = document.createRange();
    inside.selectNodeContents(line);
    const words = [...inside.getClientRects(), ...[...line.children].map((each) => each.getBoundingClientRect())].filter((each) => each.width > 0);
    const edges = (all) => ({ left: Math.min(...all.map(({ left }) => left)), top: Math.min(...all.map(({ top }) => top)), right: Math.max(...all.map(({ right }) => right)), bottom: Math.max(...all.map(({ bottom }) => bottom)) });
    const text = edges(words);
    const room = {
      left: text.left - (box.left - offset),
      top: text.top - (box.top - offset),
      right: box.right + offset - text.right,
      bottom: box.bottom + offset - text.bottom,
    };
    // Every box around the line that cuts off what is outside of it, through the shadow roots, and the window.
    const clips = [{ left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight }];
    for (let node = line.assignedSlot ?? line.parentNode; node !== null && node !== document; node = node.assignedSlot ?? node.parentNode ?? node.host ?? null) {
      if (!(node instanceof window.Element)) continue;
      const { overflowX, overflowY } = window.getComputedStyle(node);
      if (overflowX === 'visible' && overflowY === 'visible') continue;
      const { left, top } = node.getBoundingClientRect();
      clips.push({ left: left + node.clientLeft, top: top + node.clientTop, right: left + node.clientLeft + node.clientWidth, bottom: top + node.clientTop + node.clientHeight });
    }
    const outer = offset + width;
    const cut = clips.flatMap((clip) =>
      Object.entries({ left: box.left - outer - clip.left, top: box.top - outer - clip.top, right: clip.right - box.right - outer, bottom: clip.bottom - box.bottom - outer })
        .filter(([, left]) => left < -0.5)
        .map(([side, left]) => `${side}: ${left}`),
    );
    return { isVisible: style.outlineStyle !== 'none' && width >= 1 && style.outlineColor !== 'rgba(0, 0, 0, 0)', room, cut };
  });

async function assertFrame(page, where) {
  const { start, inDialog } = await focused(page);
  assert.deepEqual([start, inDialog], [true, true], `${where}: the first line has the focus`);
  const { isVisible, room, cut } = await frame(page);
  assert.ok(isVisible, `${where}: the frame is there`);
  for (const [side, left] of Object.entries(room)) assert.ok(left >= ROOM, `${where}: ${left} pixels at the ${side} between the frame and the line; ${JSON.stringify(room)}`);
  assert.deepEqual(cut, [], `${where}: the frame is cut off`);
}

for (const [size, options] of WINDOWS) {
  test(`${size}: the frame of the focus has room around the first line of each modal, and nothing of it is cut off`, async () => {
    await openWaiting(async (page) => {
      // The dialog gives the focus itself when it opens; a key makes the browser show the frame.
      await page.keyboard.press('Shift');
      await assertFrame(page, 'a waiting rule');
      await enter(page, 'Reject');
      await assertFrame(page, '"Reject this rule?"');
    }, options);
    await openRule(gallery, rules(), mine, async (page) => {
      await page.keyboard.press('Shift');
      await assertFrame(page, 'an approved rule');
      await enter(page, 'Stop this rule');
      await assertFrame(page, '"Stop this rule?"');
      await enter(page, 'Back');
      await enter(page, 'Give it to public projects');
      await assertFrame(page, 'the question about public projects');
    }, options);
  });

  test(`${size}: in "Stop this rule?" the version that waits has a box of its own, with what happens to it`, async () => {
    await openRule(gallery, rules(), mine, async (page) => {
      await press(page, 'Stop this rule');
      const words = await modalText(page);
      const says = 'A newer version waits. It goes away too.';
      assert.ok(words.includes(says) && words.indexOf(says) < words.indexOf(NEWER), words);
      const boxes = await page.evaluate((all) => {
        const dialog = document.querySelector('studio-rules-screen').shadowRoot.querySelector('ocelle-dialog');
        const cards = [...dialog.querySelectorAll('ocelle-card')];
        return all.map((text) => {
          const card = cards.findIndex((each) => each.textContent.includes(text));
          const { left, top, right, bottom } = card < 0 ? { left: 0, top: 0, right: 0, bottom: 0 } : cards[card].getBoundingClientRect();
          return { card, isSeen: right > left && bottom > top, top, bottom };
        });
      }, [mine.text, says, NEWER]);
      const [own, sentence, newer] = boxes;
      assert.ok(boxes.every(({ card, isSeen }) => card >= 0 && isSeen), JSON.stringify(boxes));
      assert.equal(sentence.card, newer.card, 'the sentence and the text are in one box');
      assert.notEqual(own.card, newer.card, 'the rule that is stopped is in another box');
      assert.ok(newer.top >= own.bottom, `one box is under the other: ${JSON.stringify(boxes)}`);
    }, options);
  });
}
