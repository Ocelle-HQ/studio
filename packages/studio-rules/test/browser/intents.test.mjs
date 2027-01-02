// All intents together (contracts/intents.md, FR-013, SC-002). Each case is played from the start, and everything that was sent
// is compared: each action of the contract sends its one event with exactly these facts, and what stays in the screen none.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { sentEvents, startGallery } from '../support/gallery.mjs';
import { DOCS_SITE, WEBSHOP, approved, detail, forDocs, preview, proposal, publicVersion, read, refused, result, ruleDetail, version, view } from '../support/data.mjs';
import { openScreen, playHere } from '../support/screen.mjs';
import { question, questionDetail, summary } from '../support/questions.mjs';

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

// ---- what is there ----

const LINK = { kind: 'needs', rule: 'r-other', version: 'v-other', part: 'one part' };
const own = version({ paths: ['src/', 'docs/'], links: [LINK] });
const forPublic = publicVersion();
const counting = approved({ links: [LINK] });
const notYet = forDocs({ id: 'v-site-2', rule: 'r-site', text: 'The site has a search.' });
const asked = question();

const ALL = view({
  proposals: read([proposal(own), proposal(forPublic)]),
  rules: read([counting, notYet]),
  questions: read([summary(asked)]),
  details: [detail(own, 5), detail(forPublic, 6), ruleDetail(counting, 7), ruleDetail(notYet, 8), questionDetail(asked, 9)],
  previews: [preview(forPublic, 10), preview(notYet, 11)],
});
const withResult = (subject, action, outcome, more = {}) => ({ data: { view: { ...ALL, results: [{ subject, action, order: 20, outcome }], ...more } } });
const ofForm = (rule, outcome) => withResult({ kind: 'form', rule }, 'save', outcome);
const ofRule = (of, action, outcome, more) => withResult(result(of, action, 20, outcome).subject, action, outcome, more);

const press = (...names) => names.map((name) => ({ press: name }));
const write = (values) => Object.entries(values).map(([field, value]) => ({ field, value }));
const open = (of) => [{ tile: of.id }];
const openRule = (of) => [{ tab: 'rules' }, { tile: of.id }];
const openQuestion = [{ tab: 'questions' }, { tile: asked.id }];

const [TEXT, REASON] = ['Run the tests first.', 'A review costs time.'];
const WRITE = [...press('Add a rule'), ...write({ text: TEXT, reason: REASON })];
const HIDDEN = `${TEXT}\u200B`;

// ---- what is sent ----

const event = (name) => (fields) => ({ name, detail: fields });
const [OPEN, APPROVE, REJECT, STOP, READ_PREVIEW, GIVE, ANSWER, SAVE, CHECK_SAVE, RETRY, CHECK_ADDRESS, SIGN_IN] = [
  'studio-rules-open-item', 'studio-rule-approve', 'studio-rule-reject', 'studio-rule-stop', 'studio-rule-read-public-preview', 'studio-rule-give-to-public',
  'studio-question-answer', 'studio-rule-save', 'studio-rule-check-save', 'studio-rules-retry', 'studio-rules-check-address', 'studio-rules-sign-in',
].map(event);

const OPENED = OPEN({ kind: 'proposal', id: own.id });
const OPENED_PUBLIC = OPEN({ kind: 'proposal', id: forPublic.id });
const OPENED_RULE = OPEN({ kind: 'rule', id: counting.id });
const OPENED_NOT_YET = OPEN({ kind: 'rule', id: notYet.id });
const OPENED_QUESTION = OPEN({ kind: 'question', id: asked.id });
const ASKED_PREVIEW = READ_PREVIEW({ version: notYet.id });
const NOTHING_SHOWN = { detail: null, preview: null };
const NEW = { text: TEXT, reason: REASON, priority: 'P2', project: WEBSHOP.id, kinds: [], paths: [], source: null, links: [] };
const SAVED = SAVE({ rule: null, seenVersion: null, content: NEW, publicStatement: false, shown: NOTHING_SHOWN });
const SAVED_PUBLIC = SAVE({ rule: null, seenVersion: null, content: { ...NEW, project: DOCS_SITE.id }, publicStatement: true, shown: NOTHING_SHOWN });
const contentOf = ({ text, reason, priority, project, kinds, paths, source, links }) => ({ text, reason, priority, project: project?.id ?? null, kinds, paths, source, links });

/** The action, the steps to it from the start, and everything that is sent on the way, with the event of the action as the last one. */
const SENT = [
  ['open a waiting rule', open(own), [OPENED]],
  ['open an approved rule', openRule(counting), [OPENED_RULE]],
  ['open a question', openQuestion, [OPENED_QUESTION]],
  ['open an item from a message', [...open(own), ...press('Approve'), { close: true }, ofRule(own, 'approve', { is: 'no-proof' }), ...press('Open this rule')], [OPENED, APPROVE({ version: own.id, publicStatement: false, shown: { detail: 5, preview: null } }), OPENED]],
  ['read a waiting rule again', [{ data: { view: { ...ALL, details: [detail(own, 5, 'unread')] } } }, ...open(own), ...press('Read it again')], [OPENED, OPENED]],
  ['read the public preview of a waiting rule again (row 14)', [{ data: { view: { ...ALL, previews: [preview(forPublic, 10, 'unread')] } } }, ...open(forPublic), ...press('Read it again')], [OPENED_PUBLIC, OPENED_PUBLIC]],
  ['approve', [...open(own), ...press('Approve')], [OPENED, APPROVE({ version: own.id, publicStatement: false, shown: { detail: 5, preview: null } })]],
  ['approve with the public statement', [...open(forPublic), ...press('Approve')], [OPENED_PUBLIC, APPROVE({ version: forPublic.id, publicStatement: true, shown: { detail: 6, preview: 10 } })]],
  [
    'approve without the public project',
    [...open(forPublic), ...press('Approve'), ofRule(forPublic, 'approve', refused('separate-yes')), ...press('Approve without the public project')],
    [OPENED_PUBLIC, APPROVE({ version: forPublic.id, publicStatement: true, shown: { detail: 6, preview: 10 } }), APPROVE({ version: forPublic.id, publicStatement: false, shown: { detail: 6, preview: null } })],
  ],
  ['confirm a rejection', [...open(own), ...press('Reject', 'Reject')], [OPENED, REJECT({ version: own.id })]],
  ['confirm that a rule is stopped', [...openRule(counting), ...press('Stop this rule', 'Stop this rule')], [OPENED_RULE, STOP({ version: counting.id })]],
  ['ask what public projects would get', [...openRule(notYet), ...press('Give it to public projects')], [OPENED_NOT_YET, ASKED_PREVIEW]],
  ['read the preview again in that question', [...openRule(notYet), ...press('Give it to public projects'), { data: { view: { ...ALL, previews: [preview(notYet, 12, 'unread')] } } }, ...press('Read it again')], [OPENED_NOT_YET, ASKED_PREVIEW, ASKED_PREVIEW]],
  ['give it to public projects', [...openRule(notYet), ...press('Give it to public projects', 'Give it to public projects')], [OPENED_NOT_YET, ASKED_PREVIEW, GIVE({ version: notYet.id, shown: { detail: 8, preview: 11 } })]],
  ['answer a question with yes', [...openQuestion, ...press('Yes, it is decided')], [OPENED_QUESTION, ANSWER({ question: asked.id, seen: asked.seen, yes: true })]],
  ['answer a question with no', [...openQuestion, ...press('No, leave it out')], [OPENED_QUESTION, ANSWER({ question: asked.id, seen: asked.seen, yes: false })]],
  ['save a new rule', [...WRITE, ...press('Save and approve')], [SAVED]],
  ['save a changed waiting rule', [...open(own), ...press('Change the text'), ...write({ text: TEXT }), ...press('Save and approve')], [OPENED, SAVE({ rule: own.rule, seenVersion: null, content: { ...contentOf(own), text: TEXT }, publicStatement: false, shown: { detail: 5, preview: null } })]],
  ['save a changed approved rule', [...openRule(counting), ...press('Change'), ...write({ text: TEXT }), ...press('Save and approve')], [OPENED_RULE, SAVE({ rule: counting.rule, seenVersion: counting.id, content: { ...contentOf(counting), text: TEXT }, publicStatement: false, shown: { detail: 7, preview: null } })]],
  ['save it anyway', [...WRITE, ...write({ text: HIDDEN }), ...press('Save and approve', 'Save it anyway')], [SAVE({ ...SAVED.detail, content: { ...NEW, text: HIDDEN } })]],
  [
    'save without the public project',
    [...WRITE, ...write({ project: DOCS_SITE.id }), ...press('Save and approve'), ofForm(null, refused('separate-yes')), ...press('Save without the public project')],
    [SAVED_PUBLIC, SAVE({ ...SAVED_PUBLIC.detail, publicStatement: false })],
  ],
  ['check if a new rule was saved', [...WRITE, ...press('Save and approve'), ofForm(null, { is: 'lost' }), ...press('Check if it was saved')], [SAVED, CHECK_SAVE({ rule: null })]],
  [
    'check if a changed rule was saved',
    [...openRule(counting), ...press('Change'), ...write({ text: TEXT }), ...press('Save and approve'), ofForm(counting.rule, { is: 'lost' }), ...press('Check if it was saved')],
    [OPENED_RULE, SAVE({ rule: counting.rule, seenVersion: counting.id, content: { ...contentOf(counting), text: TEXT }, publicStatement: false, shown: { detail: 7, preview: null } }), CHECK_SAVE({ rule: counting.rule })],
  ],
  ['try again', [{ data: { status: 'offline' } }, ...press('Try again')], [RETRY({})]],
  ['check the address', [{ data: { status: 'offline' } }, ...press('Check the address')], [CHECK_ADDRESS({})]],
  ['sign in again', [{ data: { status: 'signed-out' } }, ...press('Sign in again')], [SIGN_IN({})]],
];

const CHANGED = { data: { view: { ...ALL, details: [detail({ ...own, text: 'Another text.' }, 15)] } } };
const STORED = { ...forPublic, state: 'in-force', answer: { yes: true, by: 'Ada', at: '2026-12-30T10:00:00Z' } };
/** What FR-013 names as staying in the screen. Only what opens an item, or came before, is sent on the way. */
const STAYS = [
  ['the tabs', [{ tab: 'rules' }, { tab: 'questions' }, { tab: 'proposals' }], []],
  ['"See approved rules"', [{ data: { view: view() } }, ...press('See approved rules')], []],
  ['"Add a rule", writing, choosing and "Cancel"', [...WRITE, ...write({ project: DOCS_SITE.id, priority: 'P0' }), { more: true }, ...press('All projects', 'One project', 'Cancel')], []],
  ['"Change the text" and closing', [...open(own), ...press('Change the text'), { close: true }], [OPENED]],
  ['"Change" of an approved rule', [...openRule(counting), ...press('Change', 'Cancel')], [OPENED_RULE]],
  ['the first press on "Reject", and "Back"', [...open(own), ...press('Reject', 'Back')], [OPENED]],
  ['the first press on "Stop this rule", and "Back"', [...openRule(counting), ...press('Stop this rule', 'Back')], [OPENED_RULE]],
  ['going on with a changed state', [...open(own), CHANGED, ...press('Go on with the new state')], [OPENED]],
  ['the first save of a text with a hidden character, and "Back"', [...WRITE, ...write({ text: HIDDEN }), ...press('Save and approve', 'Back')], []],
  ['a save that the form itself refuses', press('Add a rule', 'Save and approve'), []],
  ['opening a form again, by its button and from its message', [...WRITE, ...press('Save and approve'), { close: true }, ofForm(null, { is: 'lost' }), ...press('Add a rule'), { close: true }, ...press('Open this rule')], [SAVED]],
  ['"Not now"', [...openRule(notYet), ...press('Give it to public projects', 'Not now')], [OPENED_NOT_YET, ASKED_PREVIEW]],
  ['"Private projects only"', [{ data: { view: { ...ALL, rules: read([{ ...notYet, project: null }]), details: [ruleDetail({ ...notYet, project: null }, 8)] } } }, ...openRule(notYet), ...press('Give it to public projects', 'Private projects only')], [OPENED_NOT_YET, ASKED_PREVIEW]],
  ['closing a modal', [...open(own), { close: true }], [OPENED]],
  [
    'the question that follows an approval, and closing it',
    [
      ...open(forPublic), ...press('Approve'), ofRule(forPublic, 'approve', refused('separate-yes')), ...press('Approve without the public project'),
      { data: { view: { ...ALL, proposals: read([proposal(own)]), rules: read([STORED]), previews: [preview(STORED, 22)], results: [result(forPublic, 'approve', 21, { is: 'stored', version: STORED })] } } },
      { close: true },
    ],
    [OPENED_PUBLIC, APPROVE({ version: forPublic.id, publicStatement: true, shown: { detail: 6, preview: 10 } }), APPROVE({ version: forPublic.id, publicStatement: false, shown: { detail: 6, preview: null } })],
  ],
  [
    'closing a message',
    [...open(own), ...press('Reject', 'Reject'), { close: true }, ofRule(own, 'reject', { is: 'stored', version: null }, { proposals: read([proposal(forPublic)]) }), ...press('Close this message')],
    [OPENED, REJECT({ version: own.id })],
  ],
];

async function playAndCompare(cases) {
  const wrong = {};
  for (const [name, steps, expected] of cases) {
    try {
      await openScreen(gallery, { view: ALL }, async (page) => {
        await playHere(page, ...steps);
        const wanted = expected.map((each) => ({ ...each, bubbles: true, composed: true, cancelable: false }));
        assert.deepEqual(await sentEvents(page), wanted);
      });
    } catch (error) {
      wrong[name] = error.message;
    }
  }
  assert.deepEqual(wrong, {});
}

test('each action of the contract sends exactly one event, with exactly these facts', () => playAndCompare(SENT));

test('each event that the element declares is the last one of a case, and no other', () => {
  const manifest = JSON.parse(readFileSync(new URL('../../custom-elements.json', import.meta.url), 'utf8'));
  const declared = manifest.modules.flatMap(({ declarations = [] }) => declarations).flatMap(({ events = [] }) => events.map(({ name }) => name));
  assert.deepEqual([...new Set(SENT.map(([, , sent]) => sent.at(-1).name))].sort(), [...declared].sort());
  assert.equal(declared.length, 12);
});

test('what stays in the screen sends no event', () => playAndCompare(STAYS));

test('switching a kind of work on and off stays in the screen', async () => {
  await openScreen(gallery, { view: ALL }, async (page) => {
    await playHere(page, ...WRITE, { more: true });
    const kind = page.locator('studio-rules-screen [data-kind-toggle="code"]').getByRole('button');
    for (const pressed of ['true', 'false']) {
      await kind.click();
      assert.equal(await kind.getAttribute('aria-pressed'), pressed);
    }
    assert.deepEqual(await sentEvents(page), []);
  });
});

test('a press on a disabled control is an error in a played case, not a step without an effect', async () => {
  await openScreen(gallery, { view: ALL }, async (page) => {
    await playHere(page, ...WRITE, ...press('Save and approve'));
    await assert.rejects(playHere(page, ...press('All projects')), /"All projects" is disabled/);
  });
});
