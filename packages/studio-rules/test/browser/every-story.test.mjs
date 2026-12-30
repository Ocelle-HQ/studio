// Every story against the catalogue (specs/030 contracts/story-catalogue.md), and the support that the browser tests rest
// on: what must be reported is reported.
/* global window, document */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { axeProblems, launchBrowser, sentEvents, startGallery, supply, tooWide, visibleWords } from '../support/gallery.mjs';

/** What only the mosaic and its tabs show. */
const NO_MOSAIC = [/Waiting for you/, /Nothing waits/, /No approved rules/, /Questions/, /Add a rule/];
const NO_YES = /\bApprove\b/;
const HIDDEN = 'This rule has a character you cannot see';
const WARNING = new RegExp(HIDDEN);
const CHANGED = /changed while it was open/;
/**
 * One row for each story: its id, the words that must be visible, and what must not be; the number of its tiles, and how
 * often a mark is in its modal, where that counts. Each phase adds its rows.
 * @type {{ id: string, words: string[], not?: RegExp[], tiles?: number, marks?: Record<string, number> }[]}
 */
const CATALOGUE = [
  // Phase 2. US7-1: no counts and no empty state.
  { id: 'screen-reading', words: ['The rules are being read'], not: [/\d/, /Waiting for you/, /Nothing/, /No approved rules/] },
  // Phase 3, the whole screen (US7): no tabs, no numbers, no empty state and no "Add a rule" without an answer of Kiblet.
  {
    id: 'screen-offline',
    words: ['Studio cannot reach your Kiblet', 'No answer from http://localhost:8181.', 'Try again', 'Check the address'],
    not: NO_MOSAIC,
  },
  { id: 'screen-failed', words: ['The rules could not be read', 'Try again'], not: [...NO_MOSAIC, /Check the address/] },
  { id: 'screen-signed-out', words: ['Your sign-in to Kiblet has ended', 'Sign in again'], not: NO_MOSAIC },
  // The mosaic (US1, US7).
  {
    id: 'mosaic-waiting',
    words: ['Rules', 'What your agents have to follow. Nothing counts until you approve it.', 'Waiting for you 5', 'High priority', 'Changes a rule', 'Check the text'],
    not: [/Nothing waits/],
    tiles: 5,
  },
  {
    id: 'mosaic-nothing-waits',
    words: [
      'Waiting for you 0',
      'Nothing waits for you',
      'When an agent proposes a rule, it shows up here. Until then your agents follow the rules you approved.',
      'See approved rules',
    ],
    tiles: 0,
  },
  { id: 'mosaic-out-of-date', words: ['These rules may be out of date', 'Try again', 'Waiting for you 5'], tiles: 5 },
  { id: 'mosaic-one-list-unread', words: ['This list could not be read', 'Try again', 'Approved 1'], not: [/Waiting for you \d/, /Nothing waits/], tiles: 0 },
  { id: 'message-approved', words: ['Approved. Your agents get it from now on.', 'Close this message', 'Waiting for you 4'], tiles: 4 },
  // The modal of a waiting rule (US1, US2).
  { id: 'waiting-new', words: ['New rule', 'The rule, word for word', 'Approve', 'Reject'], not: [CHANGED] },
  { id: 'waiting-change', words: ['Change to a rule', 'Now', 'After your yes', 'Approve'] },
  { id: 'waiting-clash', words: ['Goes against another rule', 'That rule stays when you say yes, so both would count.', 'Approve'] },
  { id: 'waiting-clash-not-counting', words: ['Goes against another rule', 'That rule does not count now.'], not: [/both would count/] },
  { id: 'waiting-ends-others', words: ['Your yes ends these rules', 'This version waits there. It goes away too', 'Approve'] },
  { id: 'waiting-replaces-part', words: ['Replaces a part of another rule', 'That rule stays.', 'Approve'] },
  {
    id: 'waiting-public-statement',
    words: ['The project is public, so everyone can read the rule there.', 'Where it comes from is left out.', 'It can appear there later without another yes.', 'Approve'],
    not: [/Studio asks you about/],
  },
  {
    id: 'waiting-public-later',
    words: ['The project is public. Studio asks you about it next. Until then no project gets the rule.', 'Approve'],
    not: [/everyone can read/],
  },
  { id: 'waiting-confirm-reject', words: ['Reject this rule?', 'You cannot take a rejection back', 'Reject', 'Back'], not: [/Approve(?!d)/] },
  // One story for each row of "Which answers a modal offers" that this phase shows.
  { id: 'waiting-on-its-way', words: ['Your answer is on its way'], not: [NO_YES, /Reject/] },
  { id: 'waiting-signed-out', words: ['New rule', 'Your sign-in to Kiblet has ended', 'Sign in again'], not: [NO_YES, /Reject/] },
  { id: 'waiting-offline', words: ['New rule', 'Studio cannot reach your Kiblet', 'you cannot answer it until Kiblet runs again'], not: [NO_YES, /Reject/] },
  { id: 'waiting-gone', words: ['This rule no longer waits for you'], not: [NO_YES, /Reject/] },
  { id: 'waiting-details-reading', words: ['The rest is being read'], not: [NO_YES, /Reject/, /Read it again/] },
  { id: 'waiting-details-unread', words: ['The details could not be read', 'Read it again'], not: [NO_YES, /Reject/] },
  { id: 'waiting-changed', words: ['This rule changed while it was open', 'Go on with the new state'], not: [NO_YES, /Reject/] },
  { id: 'waiting-unknown-state', words: ['Studio does not know the state of this rule', 'paused'], not: [NO_YES, /Reject/] },
  { id: 'waiting-text-missing', words: ['Studio cannot show this rule.', 'so you cannot approve this one', 'Reject'], not: [NO_YES] },
  { id: 'waiting-preview-missing', words: ['What the public project gets could not be read', 'Read it again', 'Reject'], not: [NO_YES] },
  // One fixture for each case of FR-029, and the cases of plan D5.
  { id: 'fixture-markup', words: ['<b>x</b>', 'Approve'], not: [WARNING] },
  { id: 'fixture-zero-width-space', words: [HIDDEN, 'zero-width space'] },
  {
    id: 'fixture-control-character',
    words: [HIDDEN, 'Look at: the rule, why, where it comes from, the files, a link.', 'character U+0007'],
    marks: { 'character U+0007': 5 },
  },
  { id: 'fixture-blank-sign', words: [HIDDEN, 'blank braille sign'] },
  { id: 'fixture-unusual-spaces', words: [HIDDEN, 'em space', 'no-break space'] },
  { id: 'fixture-long-row-of-spaces', words: ['12 spaces'], not: [WARNING] },
  { id: 'fixture-tabs', words: ['3 tabs'], not: [WARNING] },
  { id: 'fixture-right-to-left', words: ['\u05DB\u05EA\u05D1\u05D5'], not: [WARNING] },
  { id: 'fixture-very-long-text', words: ['the very last word.', 'Approve'], not: [WARNING] },
  { id: 'fixture-takes-away', words: ['Public projects lose a rule with your yes', 'They get the new one only after a separate yes.', 'Approve'] },
  { id: 'fixture-right-to-left-hidden-first', words: [HIDDEN, 'zero-width space', '\u05DB\u05EA\u05D1\u05D5'] },
  { id: 'fixture-direction-override', words: [HIDDEN, 'right-to-left override'] },
  { id: 'fixture-stray-isolate-end', words: [HIDDEN, 'pop directional isolate'] },
  { id: 'fixture-kiblet-names-field', words: [HIDDEN, 'Kiblet found one, but Studio could not mark the place.', 'Look at: why.'], not: [/A mark shows where/] },
];
/** The number of stories after this phase. It is written out, so that an empty list fails. */
const EXPECTED = 42;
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

/** How often each mark is in the open modal. */
const marksInModal = (page) =>
  page.evaluate(() => {
    const marks = [...(document.querySelector('studio-rules-screen')?.shadowRoot.querySelectorAll('ocelle-dialog [data-mark]') ?? [])];
    return marks.map((mark) => mark.textContent.trim());
  });

/** Whether a hidden character is marked in the open modal without a warning about it (FR-009). */
const isUnwarned = (page) =>
  page.evaluate(() => {
    const inModal = (what) => document.querySelector('studio-rules-screen')?.shadowRoot.querySelector(`ocelle-dialog ${what}`) != null;
    return inModal('[data-hidden]') && !inModal('[data-warning]');
  });

for (const { id, words, not = [], tiles, marks = {} } of CATALOGUE) {
  for (const theme of ['light', 'dark']) {
    test(`${id}, ${theme}`, async () => {
      await gallery.visit({ story: id }, { theme }, async (page) => {
        const seen = await visibleWords(page);
        for (const each of words) assert.ok(seen.includes(each), `"${each}" is not visible; there is: ${seen}`);
        for (const each of not) assert.doesNotMatch(seen, each);
        const shown = await page.locator('studio-rules-screen ocelle-action-row').count();
        assert.equal(shown, tiles ?? shown, 'the number of tiles');
        const found = await marksInModal(page);
        for (const [mark, times] of Object.entries(marks)) assert.equal(found.filter((each) => each === mark).length, times, `the mark "${mark}"`);
        assert.equal(await isUnwarned(page), false, 'a mark of a hidden character without a warning');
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
