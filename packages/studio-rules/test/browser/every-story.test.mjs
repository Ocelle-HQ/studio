// Every story against the catalogue (specs/030 contracts/story-catalogue.md), and the support that the browser tests rest
// on: what must be reported is reported.
/* global window */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { axeProblems, launchBrowser, sentEvents, startGallery, supply, tooWide, visibleWords } from '../support/gallery.mjs';

/**
 * One row for each story: its id, the words that must be visible, and what must not be. Each phase adds its rows.
 * @type {{ id: string, words: string[], not?: RegExp[] }[]}
 */
const CATALOGUE = [
  // Phase 2. US7-1: no counts and no empty state.
  { id: 'screen-reading', words: ['The rules are being read'], not: [/\d/, /Waiting for you/, /Nothing/, /No approved rules/] },
];
/** The number of stories after this phase. It is written out, so that an empty list fails. */
const EXPECTED = 1;
const WIDTHS = [1280, 900, 390];

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

// ---- the support itself (T015) ----

test('support: a target that is too small is reported', async () => {
  const found = await gallery.visit({ selfTest: 'small-target' }, {}, axeProblems);
  assert.deepEqual(found.map(({ rule }) => rule), ['target-size', 'target-size']);
});

test('support: a row that is too wide in an open dialog is reported', async () => {
  const found = await gallery.visit({ selfTest: 'wide-row-in-dialog' }, { width: 390 }, tooWide);
  assert.equal(found.length, 1, JSON.stringify(found));
  assert.match(found[0].element, /ocelle-dialog > div\[part="body"\]$/);
});

test('support: steps that match are run, and the event is listed with its content', async () => {
  const sent = await gallery.visit({ selfTest: 'steps' }, {}, sentEvents);
  assert.deepEqual(sent, [
    { name: 'studio-self-test', detail: { name: 'Ada', colour: '2', note: 'supplied' }, bubbles: true, composed: true, cancelable: false },
  ]);
});

for (const [id, message] of [
  ['step-without-match', /failed: step 2, press "Not there": no visible and enabled control/],
  ['step-with-two-matches', /failed: step 1, press "Twice": 2 visible and enabled controls/],
  ['step-on-disabled', /failed: step 1, press "Not now": no visible and enabled control/],
]) {
  test(`support: a step that does not match exactly one control fails: ${id}`, async () => {
    await assert.rejects(gallery.visit({ selfTest: id }), message);
  });
}

test('support: a story that does not exist fails', async () => {
  await assert.rejects(gallery.visit({ story: 'no-such-story' }), /failed: there is no story "no-such-story"/);
});

test('support: an error on the page fails, also one that comes after the steps', async () => {
  const throwLater = (page) =>
    page.evaluate(() => {
      window.setTimeout(() => {
        throw new Error('made up for this test');
      });
    });
  await assert.rejects(gallery.visit({ selfTest: 'exact-text' }, {}, throwLater), /page error: made up for this test/);
});

test('support: an error in the console fails', async () => {
  const log = (page) => page.evaluate(() => window.console.error('made up for this test'));
  await assert.rejects(gallery.visit({ selfTest: 'exact-text' }, {}, log), /console error: made up for this test/);
});

test('support: without a browser the tests fail with the reason', async () => {
  const candidates = [{ from: 'made up', executablePath: '/nonexistent/chromium' }];
  await assert.rejects(launchBrowser(candidates), /No Chromium started.*Tried:\nmade up: /s);
  await assert.rejects(startGallery({ candidates }), /No Chromium started/);
});

// ---- the stories (T016) ----

test('the stories are those of the catalogue, and their number is the expected one', async () => {
  const stories = await gallery.stories();
  assert.deepEqual([...stories].sort(), CATALOGUE.map(({ id }) => id).sort());
  assert.equal(stories.length, EXPECTED);
});

for (const { id, words, not = [] } of CATALOGUE) {
  for (const theme of ['light', 'dark']) {
    test(`${id}, ${theme}`, async () => {
      await gallery.visit({ story: id }, { theme }, async (page) => {
        const seen = await visibleWords(page);
        for (const each of words) assert.ok(seen.includes(each), `"${each}" is not visible; there is: ${seen}`);
        for (const each of not) assert.doesNotMatch(seen, each);
        assert.deepEqual(await axeProblems(page), []);
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 900 });
          // Supplying nothing waits until the page is at rest again.
          await supply(page, {});
          assert.deepEqual(await tooWide(page), [], `at ${width} pixels`);
        }
      });
    });
  }
}
