// Every story against the catalogue (specs/030 contracts/story-catalogue.md), and the support that the browser tests rest
// on: what must be reported is reported.
/* global window, document */
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { axeProblems, launchBrowser, sentEvents, startGallery, supply, tooWide, visibleWords } from '../support/gallery.mjs';

/** What only the mosaic and its tabs show. */
const NO_MOSAIC = [/Waiting for you/, /Nothing waits/, /No approved rules/, /Questions/, /Add a rule/];
const NO_YES = /\bApprove\b/;
const HIDDEN = 'This rule has a character you cannot see';
const WARNING = new RegExp(HIDDEN);
const CHANGED = /This rule has changed/;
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
  { id: 'waiting-changed', words: ['This rule has changed', 'Go on with the new state'], not: [NO_YES, /Reject/] },
  { id: 'waiting-unknown-state', words: ['Studio does not know the state of this rule', 'paused'], not: [NO_YES, /Reject/] },
  { id: 'waiting-text-missing', words: ['Studio cannot show this rule.', 'so you cannot approve this one', 'Reject'], not: [NO_YES] },
  { id: 'waiting-preview-missing', words: ['What the public project gets is not here yet', 'Read it again', 'Reject'], not: [NO_YES, /could not be read/, /is being read/] },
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
  { id: 'fixture-takes-away', words: ['Public projects lose a rule with your yes', 'Only the project of this rule gets the new one, after a separate yes.', 'Approve'] },
  { id: 'fixture-right-to-left-hidden-first', words: [HIDDEN, 'zero-width space', '\u05DB\u05EA\u05D1\u05D5'] },
  { id: 'fixture-direction-override', words: [HIDDEN, 'right-to-left override'] },
  { id: 'fixture-stray-isolate-end', words: [HIDDEN, 'pop directional isolate'] },
  { id: 'fixture-kiblet-names-field', words: [HIDDEN, 'Kiblet found one, but Studio could not mark the place.', 'Look at: why.'], not: [/A mark shows where/] },
  // Phase 4: how an answer went (US3), in the open modal.
  { id: 'waiting-proof', words: ['Studio asks for your password in its own window'], not: [NO_YES, /Reject/, /on its way/] },
  { id: 'waiting-lost', words: ['Studio does not know if your answer arrived', 'Read it again'], not: [NO_YES, /Reject/] },
  { id: 'waiting-no-proof', words: ['Nothing was sent to your agents', 'Your answer did not count. You can answer again.', 'Approve', 'Reject'] },
  { id: 'waiting-signed-in-again', words: ['Your answer was not stored.', 'Approve', 'Reject'], not: [/has ended/] },
  { id: 'refused-newer-version-waiting', words: ['There is a newer version of this rule', 'Read it again'], not: [NO_YES, /Reject/] },
  {
    id: 'refused-newer-version',
    words: ['There is a newer version of this rule', 'Show that it fails, then write the code', 'Go on with the new state'],
    not: [NO_YES, /Reject/],
  },
  { id: 'refused-rule-ended', words: ['This rule was stopped or replaced', 'Write it as a new rule'], not: [NO_YES, /Reject/] },
  { id: 'refused-answered', words: ['This rule was already answered', 'Rejected by Ada, Today, 10:40.'], not: [NO_YES, /Reject(?!ed)/] },
  { id: 'refused-replaced-not-in-force', words: ['A rule that this one replaces does not count any more', 'Write it as a new rule', 'Reject'], not: [/Approve(?!d)/] },
  { id: 'refused-reach', words: ['This rule counts in fewer places than the rule it replaces', 'Reject'], not: [/Approve(?!d)/] },
  { id: 'refused-separate-yes', words: ['Public projects need a yes of their own for this rule', 'Approve without the public project', 'Reject'] },
  { id: 'refused-wait', words: ['Try again in 30 seconds.', 'Approve', 'Reject'] },
  { id: 'refused-something-else', words: ['Kiblet did not take your answer', 'Approve', 'Reject'] },
  // Above the tabs, after closing. Each names the rule.
  ...[
    { id: 'message-refused', words: ['This rule counts in fewer places than the rule it replaces', 'Open this rule', 'Not answered'] },
    { id: 'message-lost', words: ['Studio does not know if your answer arrived', 'Open this rule', 'Not answered'] },
    { id: 'message-no-proof', words: ['Nothing was sent to your agents', 'Open this rule', 'Not answered'] },
    { id: 'message-signed-out', words: ['Your answer was not stored.', 'Open this rule', 'Not answered'], not: [/has ended/] },
    { id: 'message-proof', words: ['Studio asks for your password in its own window'], not: [/Open this rule/, /Not answered/] },
  ].map((row) => ({ ...row, tiles: 5 })),
  { id: 'message-public-open', words: ['Approved. Public projects do not get it yet.', 'in the tab "Approved"', 'Close this message'], not: [/Not answered/], tiles: 4 },
  // Approved rules (US4, RUL-07, RUL-08).
  {
    id: 'mosaic-approved',
    words: ['Approved 4', 'Approved 12 December', 'High priority', 'Private projects only', 'No project gets it yet'],
    not: [/No approved rules/, /Proposed/],
    tiles: 4,
  },
  { id: 'mosaic-no-approved', words: ['Approved 0', 'No approved rules yet', 'Rules you approve show up here.'] },
  {
    id: 'approved-rule',
    words: ['Approved rule', 'The rule, word for word', 'Version', 'Approved by', 'Ada, 3 December', 'Stop this rule'],
    not: [CHANGED, NO_YES, /Reject/, /Give it to public projects/, /no longer waits/, /already answered/],
  },
  { id: 'approved-characters', words: [HIDDEN, 'Look at: the rule, who answered it.', 'zero-width space', 'right-to-left override'], marks: { 'zero-width space': 1 } },
  { id: 'approved-details-reading', words: ['Approved rule', 'The rest is being read'], not: [/Stop this rule/, /Read it again/] },
  { id: 'approved-details-unread', words: ['The details could not be read', 'Read it again'], not: [/Stop this rule/] },
  { id: 'approved-private-only', words: ['Do not get it yet', 'Give it to public projects', 'Stop this rule'] },
  { id: 'approved-one-public-project', words: ['The project is public, so it does not get this rule yet.', 'Give it to public projects', 'Stop this rule'] },
  { id: 'approved-confirm-stop', words: ['Stop this rule?', 'No project gets it any more.', 'A commit does one thing', 'Stop this rule', 'Back'], not: [/goes away too/] },
  { id: 'approved-confirm-stop-waiting', words: ['Stop this rule?', 'A newer version waits. It goes away too.', 'also in files and logs.', 'Back'] },
  // The question about public projects (US4-3 to US4-5, RUL-06).
  {
    id: 'public-ask',
    words: ['Give this rule to public projects too?', 'You approved it.', 'What public projects get', 'docs-site, starter-kit', 'Where it comes from is left out.', 'Give it to public projects', 'Private projects only'],
    not: [NO_YES, /stay without/],
  },
  {
    id: 'public-variants',
    words: ['These projects get this: docs-site', 'These would get this if they became public: webshop', 'These projects get this: starter-kit', 'Public projects you make later get this:', 'It can appear there later without another yes.'],
    not: [/You approved it/],
  },
  { id: 'public-one-project', words: ['No project gets the rule yet.', 'Give it to public projects', 'Not now'], not: [/Private projects only/] },
  { id: 'public-taken-away', words: ['public projects stay without the rule they lost', 'Private projects only'] },
  { id: 'public-reading', words: ['What public projects get is being read', 'Private projects only'], not: [/Give it to public projects/, /Read it again/] },
  { id: 'public-unread', words: ['What public projects get could not be read', 'Read it again', 'Private projects only'], not: [/Give it to public projects/] },
  { id: 'public-changed', words: ['This rule has changed', 'webshop is public now.', 'Go on with the new state'], not: [/Give it to public projects/] },
  { id: 'public-characters', words: [HIDDEN, 'Look at: the rule.', 'zero-width space', 'Give it to public projects'], marks: { 'zero-width space': 1 } },
  {
    id: 'public-given',
    words: ['Public projects get it already.', 'Public projects get this rule already', 'Approved for them by Ada, 4 December, 10:00.'],
    not: [/Give it to public projects/, /What public projects get/, /Private projects only/, CHANGED],
  },
  {
    id: 'public-project-unknown',
    words: ['Rule for docs-site', 'Studio does not know this project any more', 'So it cannot give it the rule.'],
    not: [/Give it to public projects/, /What (the )?public projects? gets?/, /gets? it already/, /Not now/, CHANGED],
  },
];
/** The number of stories after this phase. It is written out, so that an empty list fails. */
const EXPECTED = 81;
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

// One page shows one story after another (plan D10), so each must begin as if the page had just been loaded.
test('support: a story starts in a clean page, whatever was done in the one before', async () => {
  const lookAt = () => ({
    events: globalThis.rulesGallery.events.length,
    focus: document.activeElement?.localName,
    selected: String(window.getSelection()),
    scroll: [window.scrollX, window.scrollY],
    size: [window.innerWidth, window.innerHeight],
    theme: document.documentElement.dataset.theme,
    isReduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    screens: document.querySelectorAll('studio-rules-screen').length,
    dialogs: document.querySelector('studio-rules-screen').shadowRoot.querySelectorAll('ocelle-dialog').length,
    words: globalThis.rulesGallery.words(),
  });
  const first = await gallery.visit({ story: 'mosaic-waiting' }, {}, (page) => page.evaluate(lookAt));
  await gallery.visit({ story: 'waiting-new' }, { theme: 'dark', width: 390, height: 300, reducedMotion: 'no-preference' }, async (page) => {
    await page.evaluate(() => {
      window.scrollTo(0, 200);
      window.getSelection().selectAllChildren(document.body);
      document.querySelector('studio-rules-screen').view.proposals.items.length = 0;
    });
    assert.ok((await sentEvents(page)).length > 0);
  });
  assert.deepEqual(await gallery.visit({ story: 'mosaic-waiting' }, {}, (page) => page.evaluate(lookAt)), first);
  const again = await gallery.visit({ story: 'waiting-new' }, {}, (page) => page.evaluate(lookAt));
  assert.ok(again.words.includes('Three reviews in one week'), 'the data of a story is not the one that was changed');
});

test('support: something that is left in the page is found before the next story is shown', async () => {
  const leave = (page) => page.evaluate(() => document.head.append(document.createElement('style')));
  await gallery.visit({ story: 'mosaic-waiting' }, {}, leave);
  await assert.rejects(gallery.visit({ story: 'mosaic-waiting' }), /something of the story before is left/);
  await gallery.visit({ story: 'mosaic-waiting' });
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

// Two pages at a time, each with one story after another (plan D10): light and dark of a story are shown side by side.
describe('each story', { concurrency: 2 }, () => {
  for (const { id, words, not = [], tiles, marks = {} } of CATALOGUE) {
    for (const theme of ['light', 'dark']) {
      test(`${id}, ${theme}`, async () => {
        await gallery.visit({ story: id }, { theme }, async (page) => {
          const seen = await visibleWords(page);
          for (const each of words) assert.ok(seen.includes(each), `"${each}" is not visible; there is: ${seen}`);
          for (const each of not) assert.doesNotMatch(seen, each);
          const shown = await page.locator('studio-rules-screen ocelle-action-row:visible').count();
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
});
