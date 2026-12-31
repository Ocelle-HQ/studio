// Every story against the catalogue (specs/030 contracts/story-catalogue.md), and the support that the browser tests rest
// on: what must be reported is reported.
/* global window, document */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';
import { axeProblems, launchBrowser, sentEvents, startGallery, supply, tooWide, visibleWords } from '../support/gallery.mjs';

/** What only the mosaic and its tabs show. */
const NO_MOSAIC = [/Waiting for you/, /Nothing waits/, /No approved rules/, /Questions/, /Add a rule/];
const NO_YES = /\bApprove\b/;
const HIDDEN = 'This rule has a character you cannot see';
const WARNING = new RegExp(HIDDEN);
const CHANGED = /This rule has changed/;
const NO_SAVE = /Save and approve/;
/** What the stories of the form write; it must still be there in every state (US5-14). */
const WRITTEN = ['Run the full test suite before you open a pull request.', 'A pull request that fails its own tests costs a reviewer time.'];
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
  // Phase 5: questions about decision records (US6, RUL-10).
  { id: 'mosaic-questions', words: ['Questions 2', 'Not clear', '12', 'docs/decisions/0012-libraries.md'], not: [/No questions/], tiles: 2 },
  { id: 'mosaic-no-questions', words: ['Questions 0', 'No questions', 'Kiblet asks here when it cannot tell if a decision record counts.'], tiles: 0 },
  {
    id: 'question',
    words: ['Is this decided?', 'Decision record 12', 'docs/decisions/0012-libraries.md', 'Why Kiblet asks', 'The record', 'It does not become a rule.', 'You cannot change your answer here afterwards.', 'Yes, it is decided', 'No, leave it out'],
    not: [NO_YES, CHANGED, /agents get this earlier text/],
  },
  { id: 'question-details-reading', words: ['docs/decisions/0012-libraries.md', 'The rest is being read'], not: [/Yes, it is decided/, /No, leave it out/, /Read it again/] },
  { id: 'question-details-unread', words: ['The details could not be read', 'Read it again'], not: [/Yes, it is decided/, /No, leave it out/] },
  { id: 'question-earlier-text', words: ['If you say yes, agents get this earlier text', 'The record', 'Yes, it is decided'] },
  {
    id: 'question-characters',
    words: ['This record has a character you cannot see', 'Look at: the title, the record, the earlier text, why Kiblet asks, the file.', 'zero-width space'],
  },
  { id: 'question-changed', words: ['This question has changed', 'Go on with the new state'], not: [/Yes, it is decided/, CHANGED] },
  { id: 'question-record-changed', words: ['The decision record changed', 'Your answer was not stored.', 'Go on with the new state'], not: [/Yes, it is decided/, CHANGED] },
  { id: 'question-answered', words: ['This question was already answered', 'Answered with yes by Ada'], not: [/Yes, it is decided/, /No, leave it out/] },
  { id: 'question-lost-gone', words: ['This question no longer waits for you', 'Studio cannot tell how it was answered.'], not: [/Yes, it is decided/, /Read it again/] },
  // The form (US5, RUL-09).
  {
    id: 'form-new',
    words: ['Add a rule', 'You write it, so it counts as soon as you save it.', 'The rule', 'Why', 'Counts for', 'One project', 'All projects', 'Project', 'Priority', 'Only for some work or files', 'Save and approve', 'Cancel'],
    not: [/goes away/, /Comes from/, CHANGED],
  },
  { id: 'form-change-waiting', words: ['Change the text', 'Your version is saved and approved. The proposal goes away.', 'Save and approve'], not: [/The current version counts/] },
  { id: 'form-change-approved', words: ['Change the rule', 'The current version counts until you save this one.', 'Save and approve'], not: [/goes away/] },
  { id: 'form-change-approved-waiting', words: ['The current version counts until you save this one.', 'A newer version waits. It goes away too.', 'also in files and logs.', 'Save and approve'] },
  { id: 'form-ends-others', words: ['Saving ends these rules', 'This version waits there. It goes away too', 'Save and approve'], not: [/Your yes ends/] },
  { id: 'form-source-and-links', words: ['Comes from', 'Review of pull request 41', 'Links', 'Save and approve'] },
  { id: 'form-empty-fields', words: ['Write the rule.', 'Write why.', 'Save and approve'] },
  { id: 'form-field-problem', words: ['This is too long.', ...WRITTEN, 'Save and approve'] },
  { id: 'form-kinds-not-fitting', words: ['Kinds of work', 'This project does not have this kind of work:', 'docs-site (public)', 'Save and approve'] },
  { id: 'form-free-kinds', words: ['Kinds of work', 'One on each line', 'Files or folders', 'Save and approve'] },
  { id: 'form-carriage-return', words: ['has a carriage return', 'Save and approve'], not: [WARNING] },
  { id: 'form-check-characters', words: [HIDDEN, 'Look at: the rule.', 'zero-width space', 'Save it anyway', 'Back'], not: [NO_SAVE] },
  { id: 'form-public-statement', words: ['docs-site (public)', 'The project is public, so everyone can read the rule there.', 'Save and approve'], not: [/Studio asks you about/] },
  { id: 'form-public-later', words: ['Studio asks you about public projects after you save.', 'Save and approve'], not: [/everyone can read/] },
  { id: 'form-takes-away', words: ['Public projects lose a rule by saving', 'Save and approve'], not: [/with your yes/] },
  { id: 'form-changed', words: ['This rule has changed', 'Go on with the new state', ...WRITTEN], not: [NO_SAVE] },
  { id: 'form-project-became-public', words: ['webshop is public now.', 'Go on with the new state', ...WRITTEN], not: [NO_SAVE] },
  { id: 'form-on-its-way', words: ['Your rule is on its way', ...WRITTEN], not: [NO_SAVE] },
  { id: 'form-proof', words: ['Studio asks for your password in its own window', ...WRITTEN], not: [NO_SAVE, /on its way/] },
  { id: 'form-no-proof', words: ['Nothing was sent to your agents', ...WRITTEN, 'Save and approve'] },
  { id: 'form-offline', words: ['Studio cannot reach your Kiblet', ...WRITTEN], not: [NO_SAVE] },
  { id: 'form-signed-out', words: ['Your sign-in to Kiblet has ended', 'The rule was not saved.', 'Sign in again', ...WRITTEN], not: [NO_SAVE] },
  { id: 'form-refused', words: ['Kiblet did not take', 'You can save it again.', ...WRITTEN, 'Save and approve'] },
  { id: 'form-separate-yes', words: ['Public projects need a yes of their own for this rule', 'Save without the public project', ...WRITTEN], not: [NO_SAVE] },
  { id: 'form-lost', words: ['Studio does not know if the rule was saved', 'Check if it was saved', ...WRITTEN], not: [NO_SAVE] },
  { id: 'form-not-stored', words: ['The rule was not saved.', 'You can save it again.', ...WRITTEN, 'Save and approve'] },
  { id: 'form-not-checked', words: ['Checking it did not work.', 'Check if it was saved', ...WRITTEN], not: [NO_SAVE] },
];
/** The number of stories after this phase. It is written out, so that an empty list fails. */
const EXPECTED = 119;
const WIDTHS = [1280, 900, 390];

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

// ---- nothing is missing (T056) ----

/**
 * spec.md, one entry for each scenario, fixture, refusal, state and Edge Case, and in it one for each state: the ids of the
 * rows that show it, or why there is none. `ACTION`: it is something that a person or the host does, and `CONDITION`:
 * something that holds in many states; both name the test file that covers it. `CHECK`: a check of US8, without a screen.
 */
const ACTION = (file) => ({ why: 'an action', file });
const CONDITION = (file) => ({ why: 'a condition', file });
const CHECK = { why: 'a check (US8)' };
const SPEC = {
  'US1-1': { 'five waiting rules': ['mosaic-waiting'], 'the order': CONDITION('browser/layout.test.mjs') },
  'US1-2': { 'an open waiting rule': ['waiting-new'], 'with the keyboard': ACTION('browser/proposal.test.mjs') },
  'US1-3': { approve: ACTION('browser/proposal.test.mjs') },
  'US1-4': { 'the short message': ['message-approved'], 'the focus': CONDITION('browser/focus.test.mjs') },
  'US1-5': { 'the confirmation': ['waiting-confirm-reject'], 'going back': ACTION('browser/focus.test.mjs') },
  'US1-6': { closing: ACTION('browser/focus.test.mjs'), 'a click outside': ACTION('browser/proposal.test.mjs') },
  'US1-7': { 'nothing waits': ['mosaic-nothing-waits'], 'its button': ACTION('browser/focus.test.mjs') },
  'US1-8': { 'no approved rule': ['mosaic-no-approved'] },
  'US2-1': { markup: ['fixture-markup'] },
  'US2-2': { 'the warning and the mark': ['fixture-zero-width-space'], 'the tile': ['mosaic-waiting'] },
  'US2-3': { 'a control character': ['fixture-control-character'], 'a blank sign': ['fixture-blank-sign'], 'unusual spaces': ['fixture-unusual-spaces'] },
  'US2-4': { spaces: ['fixture-long-row-of-spaces'], tabs: ['fixture-tabs'] },
  'US2-5': { 'the reason, the source, a file and a link': ['fixture-control-character'] },
  'US2-6': { 'only Kiblet names the field': ['fixture-kiblet-names-field'] },
  'US2-7': { 'now and after the yes': ['waiting-change'] },
  'US2-8': { 'both would count': ['waiting-clash'], 'the other one does not count': ['waiting-clash-not-counting'] },
  'US2-9': { 'ending rules, and what waits there': ['waiting-ends-others'] },
  'US2-10': { 'the statement, and what is left out': ['waiting-public-statement'] },
  'US2-11': { 'right to left': ['fixture-right-to-left', 'fixture-right-to-left-hidden-first'] },
  'US2-12': { 'one public project': ['waiting-public-later'], 'they lose a rule': ['fixture-takes-away'], 'all projects': CONDITION('browser/proposal.test.mjs') },
  'US2-13': { 'a part is replaced': ['waiting-replaces-part'] },
  'US2-14': { 'a waiting rule': ['waiting-details-reading'], 'an approved rule': ['approved-details-reading'], 'a question': ['question-details-reading'] },
  'US2-15': { 'a waiting rule': ['waiting-details-unread'], 'an approved rule': ['approved-details-unread'], 'a question': ['question-details-unread'] },
  'US3-1': { 'the new state': ['waiting-changed'], 'going on': ACTION('browser/proposal.test.mjs') },
  'US3-2': { 'on its way': ['waiting-on-its-way'], 'new data and closing': CONDITION('logic/session-answers.test.mjs') },
  'US3-3': { 'a proof is needed': ['waiting-proof'], 'it was given': CONDITION('browser/answers.test.mjs'), 'it was not given': ['waiting-no-proof'] },
  'US3-4': { lost: ['waiting-lost'], 'a question is gone': ['question-lost-gone'], 'it was stored after all': CONDITION('browser/says-public.test.mjs') },
  'US3-5': { 'a refusal': ['refused-something-else'], 'a newer version': ['refused-newer-version-waiting', 'refused-newer-version'] },
  'US3-6': { 'answered elsewhere': ['refused-answered'] },
  'US3-7': { 'after closing': ['message-approved'], 'public projects still need a yes': ['message-public-open'] },
  'US3-8': { 'a refusal': ['message-refused'], 'a loss': ['message-lost'], 'an ended sign-in': ['message-signed-out'], 'no proof': ['message-no-proof'], 'opened from it': ACTION('browser/answers.test.mjs') },
  'US3-9': { 'a proof is needed after closing': ['message-proof'] },
  'US3-10': { 'the focus, and another open modal': CONDITION('browser/focus.test.mjs') },
  'US4-1': { 'the tiles and their tags': ['mosaic-approved'] },
  'US4-2': { 'an approved rule': ['approved-rule'], 'public projects do not get it': ['approved-private-only'], 'one public project': ['approved-one-public-project'] },
  'US4-3': { 'after an approval': ['public-ask'], 'being read': ['public-reading'], 'not read': ['public-unread'], 'after a save': CONDITION('logic/session-form.test.mjs') },
  'US4-4': { 'all projects': ['public-ask'], 'one public project': ['public-one-project'], 'they stay without it': ['public-taken-away'], 'the yes': ACTION('browser/rule.test.mjs') },
  'US4-5': { 'each variant, private projects and later ones': ['public-variants'] },
  'US4-6': { 'the confirmation': ['approved-confirm-stop'], 'a version waits': ['approved-confirm-stop-waiting'] },
  'US4-7': { 'the offer': ['approved-private-only'], 'the question': ['public-variants'] },
  'US5-1': { 'the form': ['form-new'], 'the save': ACTION('browser/form.test.mjs') },
  'US5-2': { 'the proposal goes away': ['form-change-waiting'], 'other rules end': ['form-ends-others'] },
  'US5-3': { 'the current version counts': ['form-change-approved'], 'a version waits': ['form-change-approved-waiting'] },
  'US5-4': { 'the source and the links': ['form-source-and-links'] },
  'US5-5': { 'an empty field': ['form-empty-fields'] },
  'US5-6': { 'a problem at its field': ['form-field-problem'] },
  'US5-7': { 'the check': ['form-check-characters'], 'an edit after it': ACTION('logic/session-form.test.mjs') },
  'US5-8': { 'the statement': ['form-public-statement'], 'asked after saving': ['form-public-later'], 'what they lose': ['form-takes-away'] },
  'US5-9': { closing: ACTION('browser/form.test.mjs') },
  'US5-10': { 'the version in force': ['form-changed'], 'the project': ['form-project-became-public'], 'the waiting version, and what saving ends': CONDITION('logic/session-form.test.mjs') },
  'US5-11': { 'on its way': ['form-on-its-way'], 'a proof is needed': ['form-proof'], 'locked fields': CONDITION('browser/form.test.mjs') },
  'US5-12': { refused: ['form-refused'], 'no proof': ['form-no-proof'] },
  'US5-13': { lost: ['form-lost'], 'not saved': ['form-not-stored'], 'not checked': ['form-not-checked'], 'it was saved': CONDITION('logic/session-form.test.mjs') },
  'US5-14': { 'what was written, in the open form': ['form-changed', 'form-on-its-way', 'form-refused', 'form-lost'], 'opened from the message': ACTION('browser/form.test.mjs') },
  'US6-1': { 'a question': ['question'] },
  'US6-2': { 'both answers': ACTION('browser/question.test.mjs') },
  'US6-3': { 'an earlier text': ['question-earlier-text'] },
  'US6-4': { 'the record changed while it was open': ['question-changed'] },
  'US6-5': { questions: ['mosaic-questions'], 'no questions': ['mosaic-no-questions'] },
  'US7-1': { 'the first reading': ['screen-reading'] },
  'US7-2': { offline: ['screen-offline'], 'its buttons': ACTION('browser/proposal.test.mjs') },
  'US7-3': { 'another failure': ['screen-failed'] },
  'US7-4': { 'an open rule': ['waiting-offline'], 'an open form': ['form-offline'], 'an answer is on its way': CONDITION('logic/session-answers.test.mjs') },
  'US7-5': { 'the sign-in ended': ['screen-signed-out'] },
  'US7-6': { 'an open rule': ['waiting-signed-out'], 'after an answer': ['waiting-signed-in-again'], 'an open form, after a save': ['form-signed-out'] },
  'US7-7': { 'out of date': ['mosaic-out-of-date'], 'reading again': CONDITION('browser/proposal.test.mjs') },
  'US7-8': { 'one list': ['mosaic-one-list-unread'] },
  ...Object.fromEntries([1, 2, 3, 4, 5].map((number) => [`US8-${number}`, { 'the check': CHECK }])),
  'FR-029': {
    markup: ['fixture-markup'],
    'zero-width space': ['fixture-zero-width-space'],
    'control character': ['fixture-control-character'],
    'blank sign': ['fixture-blank-sign'],
    'unusual spaces in a row': ['fixture-unusual-spaces'],
    'a long row of spaces': ['fixture-long-row-of-spaces'],
    tabs: ['fixture-tabs'],
    'right-to-left text': ['fixture-right-to-left'],
    'very long text': ['fixture-very-long-text'],
    'a yes that takes a rule away': ['fixture-takes-away'],
  },
  'FR-020': {
    'already answered': ['refused-answered'],
    'a newer version exists': ['refused-newer-version-waiting', 'refused-newer-version'],
    'stopped or replaced': ['refused-rule-ended'],
    'a rule it replaces is no longer in force': ['refused-replaced-not-in-force'],
    'does not cover the reach': ['refused-reach'],
    'needs a separate yes': ['refused-separate-yes', 'form-separate-yes'],
    'the record changed': ['question-record-changed'],
    'the question was answered': ['question-answered'],
    wait: ['refused-wait'],
    'all others': ['refused-something-else', 'form-refused'],
  },
  'FR-021': {
    'one project, with its kinds': ['form-new'],
    'all projects, with free kinds': ['form-free-kinds'],
    'public projects are named': ['form-public-statement'],
    'kinds that do not fit, after another project was chosen': ['form-kinds-not-fitting'],
  },
  'Edge Cases': {
    'a text of 10,000 characters': ['fixture-very-long-text'],
    'a word of 10,000 characters': CONDITION('browser/conditions.test.mjs'),
    '50 kinds, paths and links, and a long project name': CONDITION('browser/conditions.test.mjs'),
    'a tile shortens, the modal never': CONDITION('browser/proposal.test.mjs'),
    'an unknown priority': CONDITION('browser/proposal.test.mjs'),
    'an unknown state': ['waiting-unknown-state'],
    'an unknown field with a hidden character': CONDITION('browser/proposal.test.mjs'),
    'an unknown refusal': CONDITION('browser/answers.test.mjs'),
    'emoji and flags': CONDITION('logic/hidden.test.mjs'),
    'scripts that need joiners': CONDITION('logic/hidden.test.mjs'),
    'line breaks': CONDITION('browser/exact-text.test.mjs'),
    'a lone carriage return': ['form-carriage-return'],
    'the item disappears while it is open': ['waiting-gone'],
    'two quick presses': ACTION('browser/proposal.test.mjs'),
    'an action in the same moment as a change': ACTION('logic/session-proposal.test.mjs'),
    'no text for a rule that the answer touches': ['waiting-text-missing'],
    'a preview is missing': ['waiting-preview-missing'],
    'a preview failed': ['public-unread'],
    'a form while an earlier save has no known result': ACTION('browser/form.test.mjs'),
    '320 x 256 pixels': CONDITION('browser/reflow.test.mjs'),
    '200 % text, reduced motion and forced colours': CONDITION('browser/conditions.test.mjs'),
  },
};
/** The scenarios of each story of spec.md. It is written out, so that one that is left out here fails. */
const SCENARIOS = { US1: 8, US2: 15, US3: 10, US4: 7, US5: 14, US6: 5, US7: 8, US8: 5 };
/** The test files that phase 6 adds (tasks T063 and T064). */
const PHASE_6 = ['browser/reflow.test.mjs', 'browser/conditions.test.mjs'];

test('each scenario, fixture, refusal, state and Edge Case of spec.md has its rows, or a reason why it has none', () => {
  const wanted = Object.entries(SCENARIOS).flatMap(([story, number]) => Array.from({ length: number }, (_, index) => `${story}-${index + 1}`));
  assert.deepEqual(Object.keys(SPEC).sort(), [...wanted, 'FR-020', 'FR-021', 'FR-029', 'Edge Cases'].sort());
  const ids = CATALOGUE.map(({ id }) => id);
  const wrong = [];
  for (const [entry, states] of Object.entries(SPEC)) {
    if (Object.keys(states).length === 0) wrong.push(`${entry}: no state`);
    for (const [state, shownBy] of Object.entries(states)) {
      const where = `${entry}, ${state}`;
      if (Array.isArray(shownBy)) {
        if (shownBy.length === 0) wrong.push(`${where}: neither a row nor a reason`);
        for (const id of shownBy) if (!ids.includes(id)) wrong.push(`${where}: there is no row "${id}"`);
      } else if (shownBy !== CHECK && !PHASE_6.includes(shownBy.file) && !existsSync(new URL(`../${shownBy.file}`, import.meta.url))) wrong.push(`${where}: there is no test file "${shownBy.file}"`);
    }
  }
  assert.deepEqual(wrong, []);
});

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
