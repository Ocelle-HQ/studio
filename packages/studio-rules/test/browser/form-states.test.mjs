// The form in every state (data-model.md, the column F and "Cases of the form"): a table of all its sentences, each with the
// states in which it is true. A sentence that is there in another state, or that is missing, fails. In the same states the
// focus is never lost, whichever control has it.
/* global document, customElements, CustomEvent, Event, InputEvent, MessageChannel, requestAnimationFrame */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startGallery } from '../support/gallery.mjs';
import { DOCS_SITE, WEBSHOP, approved, detail, projects, proposal, read, refused, result, ruleDetail, version, view } from '../support/data.mjs';

// The base of this phase does not have these helpers. They are looked up when a test uses them, not while the file loads.
const questions = () => import('../support/questions.mjs');

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

// ---- one page for many forms ----

/**
 * Runs in the page: plays each list of steps on a screen of its own, and gives what its last state shows. There are hundreds
 * of them, so they are not opened one by one from here. A step is data, a tab, a tile, a press, a field, or the focus.
 */
async function play(scripts) {
  await customElements.whenDefined('studio-rules-screen');
  const words = (node) => (node?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const seen = [];
  for (const steps of scripts) {
    const screen = document.createElement('studio-rules-screen');
    document.body.append(screen);
    const root = () => screen.shadowRoot;
    const dialog = () => root().querySelector('ocelle-dialog[open]');
    const inner = (each) => each.shadowRoot?.querySelector('button, textarea, select') ?? each;
    // The browser takes the focus from a control that is disabled when it draws the page.
    const rest = async (isDrawn = false) => {
      for (let turn = 0; turn < 3; turn += 1) {
        await screen.updateComplete;
        await new Promise((resolve) => {
          const { port1, port2 } = new MessageChannel();
          port1.onmessage = resolve;
          port2.postMessage(0);
        });
      }
      if (isDrawn) for (let turn = 0; turn < 2; turn += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
    };
    const only = (all, what) => {
      if (all.length !== 1) throw new Error(`${all.length} of ${what} in: ${words(dialog() ?? root())}`);
      return all[0];
    };
    const states = [];
    const show = () => {
      const open = dialog();
      const own = root().activeElement;
      return open === null
        ? null
        : {
            title: open.label,
            text: words(open),
            first: words(open.querySelector('[data-start]')),
            actions: [...open.querySelectorAll('ocelle-button')].map(words),
            isLost: document.activeElement === document.body || document.activeElement === null,
            isStart: own?.hasAttribute('data-start') === true,
            parts: [...open.querySelectorAll('h3')].map((heading) => {
              const part = heading.closest('[data-stack]');
              return { heading: words(heading), text: words(part), facts: Object.fromEntries([...part.querySelectorAll('ocelle-fact')].map((each) => [each.label, words(each)])) };
            }),
          };
    };
    for (const step of steps) {
      if (step.data !== undefined) Object.assign(screen, step.data);
      if (step.tab !== undefined) root().querySelector('ocelle-tabs').dispatchEvent(new CustomEvent('ocelle-tabs-change', { detail: { value: step.tab } }));
      if (step.tile !== undefined) only([...root().querySelectorAll('ocelle-action-row')].filter((row) => row.getAttribute('row-id') === step.tile), step.tile).dispatchEvent(new CustomEvent('ocelle-action-row-activate'));
      if (step.press !== undefined) {
        const button = inner(only([...(dialog() ?? root()).querySelectorAll('ocelle-button, ocelle-segment')].filter((each) => words(each) === step.press), step.press));
        button.focus();
        button.click();
      }
      if (step.field !== undefined) {
        const field = inner(only([...dialog().querySelectorAll(`[data-field="${step.field}"]`)], step.field));
        field.value = step.value;
        field.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
      }
      if (step.more === true) dialog().querySelector('ocelle-disclosure').open = true;
      await rest();
      if (step.focus !== undefined) {
        const control = step.focus === 'close' ? [...dialog().shadowRoot.querySelectorAll('button')][0] : only([...dialog().querySelectorAll(step.focus)], step.focus);
        (control.localName === 'ocelle-disclosure' ? (control.querySelector('summary') ?? control.shadowRoot.querySelector('summary')) : inner(control)).focus();
        if (document.activeElement !== screen) throw new Error(`${step.focus} cannot have the focus`);
      }
      if (step.look === true) {
        await rest(true);
        states.push(show());
      }
    }
    seen.push(states);
    screen.remove();
  }
  return seen;
}

/** What each of these forms shows: a list of states for each. */
const playAll = (scripts) => gallery.visit({ story: 'screen-reading' }, {}, (page) => page.evaluate(play, scripts));

/** The result of a save; `rule` is null for a new one. */
const saveResult = (about, order, outcome) => ({ subject: { kind: 'form', rule: about }, action: 'save', order, outcome });

// ---- the four forms ----

const plain = version();
const inForce = approved({ id: 'v-tests-0', rule: plain.rule, number: 1, text: 'The one that counts.', project: { ...WEBSHOP } });
const rule = approved({ project: { ...WEBSHOP }, kinds: ['code'], paths: ['src/'] });
const ANSWER = { yes: true, by: 'Eve', at: '2026-12-30T09:40:00Z' };

/** The steps to the open form, and those that follow it. `put` changes the data, and the screen shows it. */
function formOf(kind) {
  const isRule = kind === 'approved';
  const of = isRule ? rule : plain;
  const about = { proposal: plain.rule, approved: rule.rule }[kind] ?? null;
  let data = view({ proposals: read([proposal(plain)]), rules: read([rule, inForce]), details: [isRule ? ruleDetail(rule, 5) : detail(plain, 5, { inForce })] });
  const steps = [{ data: { status: 'ready', view: data } }];
  const it = {
    of,
    about,
    isRule,
    steps,
    step: (...more) => steps.push(...more),
    press: (name) => steps.push({ press: name }),
    write: (field, value) => steps.push({ field, value }),
    look: () => steps.push({ look: true }),
    status: (status) => steps.push({ data: { status } }),
    put(over) {
      data = { ...data, ...over };
      steps.push({ data: { view: data } });
    },
    /** New details of the version that the form started from. */
    details: (order, over = {}, content = { inForce }) => it.put({ details: [isRule ? ruleDetail({ ...of, ...over }, order, typeof content === 'string' ? content : {}) : detail({ ...of, ...over }, order, content)] }),
    /** What came of the save. */
    outcome: (order, outcome, more = {}) => it.put({ results: [...data.results.filter(({ subject }) => subject.kind !== 'form'), saveResult(about, order, outcome)], ...more }),
    save(outcome, more) {
      it.press('Save and approve');
      it.outcome(9, outcome, more);
    },
  };
  if (isRule) it.step({ tab: 'rules' });
  if (kind === 'new') {
    it.press('Add a rule');
    it.write('text', 'Mine.');
    it.write('reason', 'Because.');
  } else it.step({ tile: of.id });
  if (kind === 'written as new') {
    it.press('Approve');
    it.put({ results: [result(plain, 'approve', 6, refused('rule-ended'))] });
    it.press('Write it as a new rule');
  }
  if (kind === 'proposal') it.press('Change the text');
  if (isRule) it.press('Change');
  it.step({ more: true });
  return it;
}
/** What the form of this kind shows at each look, after these steps. */
async function seenIn(kind, steps) {
  const it = formOf(kind);
  steps(it);
  const [states] = await playAll([it.steps]);
  return states;
}

// ---- the states ----

const NEXT = (it) => (it.isRule ? { ...rule, id: 'v-next', number: 9, reason: 'A newer reason.' } : { ...plain, id: 'v-next', number: 9, reason: 'A newer reason.' });
const nextDetail = (it, order, content) => (it.isRule ? ruleDetail(NEXT(it), order, content) : detail(NEXT(it), order, content ?? { inForce }));
const NEWER = (it) => refused('newer-version', { next: { kind: it.isRule ? 'rule' : 'proposal', id: 'v-next' } });
const fields = (field = 'text') => ({ is: 'fields', problems: [{ field, problem: 'too-long' }] });
const gone = (it) => it.details(9, {}, 'gone');

/**
 * `row`, and how it gets there. `offers`: the one button beside "Cancel". `result`: what came of the save, as long as it
 * stands. `has`: what else is true. `only`: the forms that can be in this state.
 */
const CHANGES = ['proposal', 'approved'];
const STATES = [
  { name: 'open', row: 15, offers: 'save', go: () => {} },
  { name: 'an empty reason', row: 15, offers: 'save', has: ['problem'], go: (it) => { it.write('reason', ''); it.press('Save and approve'); } },
  { name: 'on its way', row: 1, go: (it) => it.press('Save and approve') },
  { name: 'sent', row: 1, go: (it) => it.save({ is: 'sent' }) },
  { name: 'proof', row: 1, has: ['proof'], go: (it) => it.save({ is: 'proof' }) },
  { name: 'the sign-in ended with the save', row: 2, offers: 'sign-in', result: 'signed-out', go: (it) => { it.save({ is: 'signed-out' }); it.status('signed-out'); } },
  { name: 'signed in again', row: 15, offers: 'save', result: 'signed-out', go: (it) => { it.save({ is: 'signed-out' }); it.status('signed-out'); it.status('ready'); } },
  { name: 'the sign-in ended', row: 2, offers: 'sign-in', go: (it) => it.status('signed-out') },
  { name: 'the sign-in ended after a refusal', row: 2, offers: 'sign-in', go: (it) => { it.save(refused('something-else')); it.status('signed-out'); } },
  { name: 'offline', row: 3, go: (it) => it.status('offline') },
  { name: 'offline after a refusal', row: 3, go: (it) => { it.save(refused('something-else')); it.status('offline'); } },
  { name: 'lost', row: 4, offers: 'check', result: 'lost', go: (it) => it.save({ is: 'lost' }) },
  { name: 'the check is out', row: 4, result: 'checking', go: (it) => { it.save({ is: 'lost' }); it.press('Check if it was saved'); } },
  { name: 'the check did not work', row: 4, offers: 'check', result: 'not-checked', go: (it) => { it.save({ is: 'lost' }); it.press('Check if it was saved'); it.outcome(12, { is: 'not-checked' }); } },
  { name: 'not stored', row: 15, offers: 'save', result: 'not-stored', go: (it) => { it.save({ is: 'lost' }); it.press('Check if it was saved'); it.outcome(12, { is: 'not-stored' }); } },
  { name: 'no proof', row: 15, offers: 'save', result: 'no-proof', go: (it) => it.save({ is: 'no-proof' }) },
  { name: 'a refusal', row: 15, offers: 'save', result: 'something-else', go: (it) => it.save(refused('something-else')) },
  { name: 'a short break', row: 15, offers: 'save', result: 'wait', go: (it) => it.save(refused('wait', { seconds: 30 })) },
  { name: 'a field problem', row: 15, offers: 'save', result: 'fields', has: ['problem'], go: (it) => it.save(fields()) },
  { name: 'a problem of no field', row: 15, offers: 'save', result: 'fields', has: ['problem'], go: (it) => it.save(fields('something')) },
  { name: 'the field was corrected', row: 15, offers: 'save', result: 'fields', go: (it) => { it.save(fields()); it.write('text', 'Shorter.'); } },
  { name: 'a separate yes, a private project', row: 15, offers: 'save', result: 'separate-yes', go: (it) => it.save(refused('separate-yes')) },
  { name: 'a separate yes, a public project', row: 15, offers: 'save-without', result: 'separate-yes', has: ['public'], go: (it) => { it.write('project', DOCS_SITE.id); it.save(refused('separate-yes')); } },
  { name: 'a separate yes, all projects', row: 15, offers: 'save-without', result: 'separate-yes', has: ['public'], go: (it) => { it.press('All projects'); it.save(refused('separate-yes')); } },
  { name: 'a separate yes, then a private project', row: 15, offers: 'save', result: 'separate-yes', go: (it) => { it.write('project', DOCS_SITE.id); it.save(refused('separate-yes')); it.write('project', WEBSHOP.id); } },
  { name: 'too few places', only: CHANGES, row: 15, offers: 'save', result: 'reach', go: (it) => it.save(refused('reach')) },
  { name: 'too few places, then all projects', only: CHANGES, row: 15, offers: 'save', result: 'reach', has: ['elsewhere'], go: (it) => { it.save(refused('reach')); it.press('All projects'); } },
  { name: 'a newer version that is not read', only: CHANGES, row: 5, offers: 'read', result: 'newer-version', go: (it) => it.save(NEWER(it)) },
  { name: 'a newer version that is being read', only: CHANGES, row: 5, result: 'newer-version', has: ['reading'], go: (it) => it.save(NEWER(it), { details: [nextDetail(it, 10, 'reading')] }) },
  { name: 'a newer version that cannot be read', only: CHANGES, row: 5, offers: 'read', result: 'newer-version', has: ['unread'], go: (it) => it.save(NEWER(it), { details: [nextDetail(it, 10, 'unread')] }) },
  { name: 'a newer version', only: CHANGES, row: 11, offers: 'go-on', result: 'newer-version', go: (it) => it.save(NEWER(it), { details: [nextDetail(it, 10)] }) },
  { name: 'a newer version, gone on', only: CHANGES, row: 15, offers: 'save', go: (it) => { it.save(NEWER(it), { details: [nextDetail(it, 10)] }); it.press('Go on with the new state'); } },
  { name: 'the rule was stopped', only: CHANGES, row: 6, offers: 'write-new', result: 'rule-ended', go: (it) => it.save(refused('rule-ended')) },
  { name: 'a replaced rule does not count', only: CHANGES, row: 15, offers: 'write-new', result: 'replaced-not-in-force', go: (it) => it.save(refused('replaced-not-in-force')) },
  { name: 'answered', only: ['proposal'], row: 7, offers: 'write-new', go: (it) => it.details(9, { state: 'approved', answer: ANSWER }) },
  { name: 'a proposal that is gone', only: ['proposal'], row: 8, offers: 'write-new', has: ['does not wait'], go: gone },
  { name: 'a proposal that left its list, after a refusal', only: ['proposal'], row: 8, offers: 'write-new', has: ['does not wait'], go: (it) => { it.save(refused('something-else')); it.put({ proposals: read([]) }); } },
  { name: 'an approved rule that is in no list', only: ['approved'], row: 8, offers: 'write-new', has: ['no version counts'], go: (it) => it.put({ rules: read([inForce]) }) },
  { name: 'an approved rule with a newer version', only: ['approved'], row: 8, offers: 'write-new', has: ['a newer one counts'], go: (it) => it.put({ rules: read([inForce, { ...rule, id: 'v-formats-2', number: 2 }]) }) },
  { name: 'an approved rule with a newer version, after a refusal', only: ['approved'], row: 8, offers: 'write-new', has: ['a newer one counts'], go: (it) => { it.save(refused('wait', { seconds: 30 })); it.put({ rules: read([inForce, { ...rule, id: 'v-formats-2', number: 2 }]) }); } },
  { name: 'an approved rule that is gone, and the list cannot be read', only: ['approved'], row: 8, offers: 'write-new', has: ['this version does not count'], go: (it) => { it.put({ rules: { state: 'unread' } }); gone(it); } },
  { name: 'it is read again', only: CHANGES, row: 9, has: ['reading'], go: (it) => it.details(9, {}, 'reading') },
  { name: 'it cannot be read', only: CHANGES, row: 10, offers: 'read', has: ['unread'], go: (it) => it.details(9, {}, 'unread') },
  { name: 'it cannot be read, after a refusal', only: CHANGES, row: 10, offers: 'read', result: 'something-else', has: ['unread'], go: (it) => { it.save(refused('something-else')); it.details(10, {}, 'unread'); } },
  { name: 'another field of it changed', only: CHANGES, row: 11, offers: 'go-on', go: (it) => it.details(9, { priority: 'P0' }) },
  { name: 'its source changed', only: CHANGES, row: 11, offers: 'go-on', has: ['not shown'], go: (it) => it.details(9, { source: 'Another source' }) },
  { name: 'the project became public', row: 11, offers: 'go-on', go: (it) => it.put({ projects: projects({ [WEBSHOP.id]: true }) }) },
  { name: 'the project left the list', row: 11, offers: 'go-on', go: (it) => it.put({ projects: projects({ [WEBSHOP.id]: null }) }) },
  { name: 'the project left the list, gone on', row: 15, offers: 'save', go: (it) => { it.put({ projects: projects({ [WEBSHOP.id]: null }) }); it.press('Go on with the new state'); } },
  { name: 'a state that Studio does not know', only: CHANGES, row: 12, offers: 'write-new', go: (it) => it.details(9, { state: 'paused' }) },
  { name: 'a text that is missing', only: ['proposal'], row: 13, go: (it) => { it.details(9, {}, { inForce, clashes: [{ link: { kind: 'against', rule: 'r-x', version: 'v-x', part: null }, other: null }] }); it.press('Go on with the new state'); } },
];

// ---- the sentences ----

const BUTTONS = {
  save: 'Save and approve',
  'save-without': 'Save without the public project',
  'sign-in': 'Sign in again',
  check: 'Check if it was saved',
  read: 'Read it again',
  'go-on': 'Go on with the new state',
  'write-new': 'Write it as a new rule',
};
const REFUSALS = ['signed-out', 'not-stored', 'no-proof', 'something-else', 'wait', 'fields', 'separate-yes', 'reach', 'newer-version', 'rule-ended', 'replaced-not-in-force'];
/** The lines that the form can begin with. */
const FIRST = ['You write it, so it counts as soon as you save it.', 'Your version is saved and approved. The proposal goes away.', 'The current version counts until you save this one.', 'What is in the form is still here.'];
/** Each sentence, and when it is true: in this state, in this form. */
const isNew = (form) => !CHANGES.includes(form);
const has = (what) => ({ has: all = [] }) => all.includes(what);
const row = (...numbers) => ({ row: own }) => numbers.includes(own);
/** What saving does is said only before the save: where it is offered, and nothing came back or is wrong. */
const isBefore = (state) => state.offers === 'save' && state.result === undefined && !has('problem')(state);
const SENTENCES = new Map([
  ['You write it, so it counts as soon as you save it.', (state, form) => isBefore(state) && isNew(form)],
  ['Your version is saved and approved. The proposal goes away.', (state, form) => isBefore(state) && form === 'proposal'],
  ['The current version counts until you save this one.', (state, form) => isBefore(state) && form === 'approved'],
  ['What is in the form is still here.', (state) => !isBefore(state)],
  ['Studio does not have what you wrote.', () => false],
  ['Your rule is on its way', (state) => row(1)(state) && !has('proof')(state)],
  ['Studio asks for your password in its own window', has('proof')],
  ['Your sign-in to Kiblet has ended', row(2)],
  ['Studio cannot reach your Kiblet', row(3)],
  ['Studio does not know if the rule was saved', ({ result: is }) => is === 'lost' || is === 'not-checked'],
  ['Studio is checking if the rule was saved', ({ result: is }) => is === 'checking'],
  ['Checking it did not work.', ({ result: is }) => is === 'not-checked'],
  ['The rule was not saved.', ({ result: is }) => REFUSALS.includes(is)],
  ['Nothing was sent to your agents', ({ result: is }) => is === 'no-proof'],
  ['You can save it again.', ({ result: is, offers, ...state }) => offers === 'save' && ((['signed-out', 'not-stored', 'no-proof', 'something-else', 'separate-yes'].includes(is)) || (is === 'fields' && !has('problem')(state)) || (is === 'reach' && has('elsewhere')(state)))],
  ['The form says what is wrong.', (state) => state.result === 'fields' && has('problem')(state)],
  ['Try again in 30 seconds.', ({ result: is }) => is === 'wait'],
  ['Public projects need a yes of their own for this rule', (state) => state.result === 'separate-yes' && has('public')(state)],
  ['Studio asks you about public projects next.', (state) => state.result === 'separate-yes' && has('public')(state)],
  ['This rule counts in fewer places than the rule it replaces', (state) => state.result === 'reach' && !has('elsewhere')(state)],
  ['Change where it counts, then save it again.', (state) => state.result === 'reach' && !has('elsewhere')(state)],
  ['There is a newer version of this rule', ({ result: is }) => is === 'newer-version'],
  ['This rule was stopped or replaced', row(6)],
  ['A rule that this one replaces does not count any more', ({ result: is }) => is === 'replaced-not-in-force'],
  ['You can write it as a new rule.', ({ result: is }) => is === 'rule-ended' || is === 'replaced-not-in-force'],
  ['This rule was already answered', row(7)],
  ['This rule no longer waits for you', has('does not wait')],
  ['This rule does not count any more', has('no version counts')],
  ['A newer version of this rule counts now', has('a newer one counts')],
  ['It is in the tab "Approved".', has('a newer one counts')],
  ['This version does not count any more', has('this version does not count')],
  ['The rule is being read again', has('reading')],
  ['could not be read', has('unread')],
  ['This rule has changed', row(11)],
  ['Read it before you save.', row(11)],
  ['The change is in details that are not shown here', has('not shown')],
  ['Studio does not know the state of this rule', row(12)],
  ['Studio cannot show a rule that this one touches', row(13)],
  ['This project does not have this kind of work', () => false],
  // Kiblet's own words for these never reach a person.
  ['separate-yes', () => false],
]);

for (const form of ['new', 'written as new', 'proposal', 'approved']) {
  test(`each sentence of the form is there exactly where it is true: ${form}`, async () => {
    const states = STATES.filter(({ only }) => only === undefined || only.includes(form));
    const seen = await playAll(
      states.map((state) => {
        const it = formOf(form);
        state.go(it);
        it.look();
        return it.steps;
      }),
    );
    const wrong = [];
    for (const [index, state] of states.entries()) {
      const say = (what) => wrong.push(`${state.name}: ${what}`);
      const { text, first, actions, isLost } = seen[index][0];
      for (const [sentence, isTrue] of SENTENCES) {
        const wanted = isTrue(state, form);
        if (text.includes(sentence) !== wanted) say(wanted ? `"${sentence}" is missing in: ${text}` : `"${sentence}" is not true`);
      }
      if (!FIRST.includes(first)) say(`the first line is "${first}"`);
      // Closing does not stop a save that is out or can have arrived: no "Cancel" there (the operator).
      const wanted = [...(state.offers === undefined ? [] : [BUTTONS[state.offers]]), ...([1, 4].includes(state.row) ? [] : ['Cancel'])];
      if (actions.join() !== wanted.join()) say(`it offers ${actions.join(', ')}; not ${wanted.join(', ')}`);
      if (isLost) say('the focus is lost');
    }
    assert.deepEqual(wrong, []);
  });
}

// ---- the focus ----

/** One of each kind of control. */
const CONTROLS = [
  '[data-field="text"]',
  '[data-field="paths"]',
  'ocelle-form-select[data-field="project"]',
  '[data-field="priority"]',
  '[data-kind-toggle="code"]',
  '[data-kind-toggle="text"]',
  'ocelle-segment[value="one"]',
  'ocelle-segment[value="all"]',
  'ocelle-disclosure',
  '[data-action="save"]',
  '[data-action="cancel"]',
  'close',
];

/** What can come while a person is anywhere in the form, without a press. */
const ARRIVES = STATES.filter(({ name }) => ['the sign-in ended', 'offline', 'answered', 'a proposal that is gone', 'an approved rule with a newer version', 'it is read again', 'it cannot be read', 'another field of it changed', 'the project became public', 'the project left the list', 'a state that Studio does not know'].includes(name));

for (const form of ['new', 'proposal', 'approved']) {
  test(`the focus is never lost when something comes, whichever control has it: ${form}`, async () => {
    // The form for a new rule has every control with every state; the others take turns.
    const isTurn = (at, index) => form === 'new' || (at + index) % 3 === 0;
    const cases = ARRIVES.filter(({ only }) => only === undefined || only.includes(form)).flatMap((state, at) => CONTROLS.filter((_, index) => isTurn(at, index)).map((control) => ({ state, control })));
    const seen = await playAll(
      cases.map(({ state, control }) => {
        const it = formOf(form);
        it.step({ focus: control });
        state.go(it);
        it.look();
        // Where the fields are locked, they are free again with the same data.
        it.status('ready');
        it.look();
        return it.steps;
      }),
    );
    const lost = cases.flatMap(({ state, control }, index) => seen[index].flatMap(({ isLost }, turn) => (isLost ? [`${control}: ${state.name}${turn === 0 ? '' : ', and ready again'}`] : [])));
    assert.deepEqual(lost, []);
  });
}

test('a kind has the focus and the fields are locked: the start line', async () => {
  for (const status of ['offline', 'signed-out']) {
    const [state] = await seenIn('new', (it) => {
      it.step({ focus: '[data-kind-toggle="code"]' });
      it.status(status);
      it.look();
    });
    assert.deepEqual([state.isStart, state.first], [true, 'What is in the form is still here.'], status);
  }
});

test('"Check if it was saved": the start line, and the focus stays through every result of the check', async () => {
  for (const outcome of [{ is: 'not-checked' }, { is: 'not-stored' }, { is: 'lost' }, { is: 'proof' }, { is: 'signed-out' }]) {
    const [pressed, ...others] = await seenIn('new', (it) => {
      it.save({ is: 'lost' });
      it.press('Check if it was saved');
      it.look();
      it.outcome(12, outcome);
      it.look();
      it.status('offline');
      it.look();
    });
    assert.equal(pressed.isStart, true, 'after the press');
    assert.deepEqual(others.map(({ isLost }) => isLost), [false, false], outcome.is);
  }
});

// ---- the empty form ----

test('the start line of an open question or rule is another one in the same row: it has the focus', async () => {
  const { question, questionDetail, summary } = await questions();
  const asked = question();
  const data = view({ rules: read([rule]), questions: read([summary()]) });
  for (const [what, tab, of, first, then] of [
    // Its name was that of its tile.
    ['question', 'questions', asked, { details: [questionDetail(asked, 5, 'gone')] }, { questions: read([]) }],
    // Its text comes after the list has lost it.
    ['rule', 'rules', rule, { details: [ruleDetail(rule, 5, 'reading')], rules: read([{ ...rule, id: 'v-formats-2', number: 2 }]) }, { details: [ruleDetail({ ...rule, state: 'replaced' }, 5)] }],
  ]) {
    const [states] = await playAll([
      [{ data: { status: 'ready', view: data } }, { tab }, { tile: of.id, look: true }, { data: { view: { ...data, ...first } }, look: true }, { data: { view: { ...data, ...first, ...then } }, look: true }],
    ]);
    assert.deepEqual(states.map(({ isStart, isLost }) => [isStart, isLost]), [[true, false], [true, false], [true, false]], what);
  }
});

test('an empty form after a loss from before the screen: its own first line, and no word of what was written', async () => {
  const LINE = 'Studio does not have what you wrote.';
  for (const about of [null, plain.rule]) {
    const data = view({ proposals: read([proposal(plain)]), results: [saveResult(about, 6, { is: 'lost' })] });
    const [states] = await playAll([
      [
        { data: { status: 'ready', view: data } },
        { press: 'Add a rule', look: true },
        { press: 'Check if it was saved', look: true },
        { data: { view: { ...data, results: [saveResult(about, 9, { is: 'not-stored' })] } }, look: true },
        { field: 'text', value: 'Mine.', look: true },
      ],
    ]);
    assert.deepEqual(states.slice(0, 3).map(({ first }) => first), [LINE, LINE, LINE], `${about}`);
    for (const { text } of states) assert.ok(!text.includes('counts as soon as'), text);
    if (about === null) assert.equal(states[3].first, 'What is in the form is still here.');
  }
});

// ---- what changed ----

const LATER = { ...inForce, id: 'v-tests-5', number: 5 };
const NOW = 'The version that counts now';
const PROPOSAL = 'The proposal now';
const NOT_SHOWN = 'The change is in details that are not shown here';
const OTHERS = { reason: 'Another reason.', priority: 'P0', project: null, kinds: ['text'], paths: ['docs/'] };
const FACTS = { Why: 'Another reason.', 'Counts for': 'All projects', Priority: 'High (P0), given first', 'Kind of work': 'text', Files: 'docs/' };
/** The one part with this heading. */
const partOf = ({ parts, text }, heading) => {
  const found = parts.filter((each) => each.heading === heading);
  assert.equal(found.length, 1, `one part "${heading}" in: ${text}`);
  return found[0];
};

test('the version in force is replaced, one field alone: it is shown with its name and its new value (US5-10)', async () => {
  for (const [field, label] of [['reason', 'Why'], ['priority', 'Priority'], ['project', 'Counts for'], ['kinds', 'Kind of work'], ['paths', 'Files']]) {
    const [state] = await seenIn('proposal', (it) => {
      it.details(9, {}, { inForce: { ...LATER, [field]: OTHERS[field] } });
      it.look();
    });
    const part = partOf(state, NOW);
    assert.deepEqual(part.facts, { [label]: FACTS[label] });
    assert.ok(!part.text.includes(inForce.text), 'the text is the same, so it is not shown');
    assert.ok(!state.text.includes(NOT_SHOWN), field);
  }
});

test('the text and other fields changed: all of them are shown, for the version in force and for the proposal', async () => {
  const [state] = await seenIn('proposal', (it) => {
    it.details(9, { ...OTHERS, text: 'The proposal says this.' }, { inForce: { ...LATER, ...OTHERS, text: 'Another one counts.' } });
    it.look();
  });
  for (const [heading, text] of [[NOW, 'Another one counts.'], [PROPOSAL, 'The proposal says this.']]) {
    const part = partOf(state, heading);
    assert.ok(part.text.includes(text), part.text);
    assert.deepEqual(part.facts, FACTS, heading);
  }
});

test('after a save that was refused for a newer version: what is new in that one is shown', async () => {
  for (const form of CHANGES) {
    const [state] = await seenIn(form, (it) => {
      const next = { ...NEXT(it), priority: 'P0' };
      it.save(NEWER(it), { details: [it.isRule ? ruleDetail(next, 10) : detail(next, 10, { inForce })] });
      it.look();
    });
    assert.deepEqual(partOf(state, form === 'approved' ? NOW : PROPOSAL).facts, { Why: 'A newer reason.', Priority: FACTS.Priority }, form);
  }
});

test('the first version that counts: all of it is shown', async () => {
  const data = view({ proposals: read([proposal(plain)]), details: [detail(plain, 5)] });
  const [[state]] = await playAll([
    [
      { data: { status: 'ready', view: data } },
      { tile: plain.id },
      { press: 'Change the text' },
      { data: { view: { ...data, details: [detail(plain, 9, { inForce: { ...LATER, ...OTHERS } })] } }, look: true },
    ],
  ]);
  const part = partOf(state, NOW);
  assert.ok(part.text.includes(LATER.text), part.text);
  assert.deepEqual(part.facts, FACTS);
});

test('a source or a link that changed has no field here: that is said, also beside what is shown', async () => {
  const [alone, both] = await seenIn('proposal', (it) => {
    it.details(9, { source: 'Another source' });
    it.look();
    it.details(10, { source: 'Another source', reason: 'Another reason.' });
    it.look();
  });
  assert.ok(alone.text.includes(NOT_SHOWN), alone.text);
  assert.ok(both.text.includes('Another reason.') && both.text.includes('Other details changed too. They are not shown here.'), both.text);
  assert.ok(!both.text.includes(NOT_SHOWN), both.text);
});

test('a rule that saving ends changed in a part that the form does not show: that is said', async () => {
  const other = approved({ id: 'v-e', rule: 'r-e', text: 'A rule that ends.' });
  const ends = (over) => ({ inForce, ends: [{ link: { kind: 'replaces', rule: 'r-e', version: 'v-e', part: null }, version: { ...other, ...over }, waiting: null }] });
  const [first, second, third] = await seenIn('proposal', (it) => {
    it.details(9, {}, ends({}));
    it.look();
    it.press('Go on with the new state');
    it.details(10, {}, ends({ reason: 'Another reason.' }));
    it.look();
    it.details(11, { reason: 'A reason of its own.' }, ends({ reason: 'Another reason.' }));
    it.look();
  });
  assert.ok(!first.text.includes(NOT_SHOWN), 'the form shows the rule that ends');
  assert.ok(second.text.includes(NOT_SHOWN), second.text);
  assert.ok(third.text.includes('A reason of its own.') && third.text.includes('Other details changed too. They are not shown here.'), third.text);
});

test('the chosen project has another name: the form says so', async () => {
  const [{ text }] = await seenIn('new', (it) => {
    it.put({ projects: projects().map((each) => (each.id === WEBSHOP.id ? { ...each, name: 'shop' } : each)) });
    it.look();
  });
  assert.ok(text.includes('The project has another name now.') && !text.includes(NOT_SHOWN), text);
});

test('hidden characters in what changed: each has its mark and a warning that names its field (FR-009)', async () => {
  const [state] = await seenIn('proposal', (it) => {
    it.details(9, {}, { inForce: { ...LATER, reason: 'Ano\u200Bther.', paths: ['do\u200Bcs/'] } });
    it.look();
  });
  const { text } = partOf(state, NOW);
  assert.ok(text.includes('Look at: why, the files.') && text.includes('zero-width space'), text);
});

test('a hidden character in a field that did not change: its value is not there, so nothing speaks of it', async () => {
  const [state] = await seenIn('proposal', (it) => {
    it.details(9, {}, { inForce: { ...LATER, source: 'So\u200Burce', priority: 'P0' } });
    it.look();
  });
  const { text, facts } = partOf(state, NOW);
  assert.deepEqual([facts, text.includes('Look at')], [{ Priority: FACTS.Priority }, false]);
});

test('a hidden character in a priority that Studio does not know: a warning that names it (FR-009)', async () => {
  const of = { ...plain, priority: 'P\u200B9' };
  const [[{ text }]] = await playAll([
    [
      { data: { status: 'ready', view: view({ proposals: read([proposal(of)]), details: [detail(of, 5)] }) } },
      { tile: of.id },
      { press: 'Change the text', look: true },
    ],
  ]);
  assert.ok(text.includes('Look at: the priority.'), text);
});

test('a hidden character in the name of the chosen project, or in its kinds: a warning that names it (FR-009)', async () => {
  for (const [over, field] of [[{ name: 'do\u200Bcs' }, 'the project'], [{ kinds: ['mu\u200Bsic'] }, 'the kind of work']]) {
    const [other, chosen] = await seenIn('new', (it) => {
      it.put({ projects: projects().map((each) => (each.id === DOCS_SITE.id ? { ...each, ...over } : each)) });
      it.look();
      it.write('project', DOCS_SITE.id);
      it.look();
    });
    const warnings = ({ text }) => text.match(/Look at: [^.]*/g) ?? [];
    assert.deepEqual([warnings(other), warnings(chosen)], [[], [`Look at: ${field}`]]);
  }
});

test('another project is chosen: a problem with the kinds or the files of the one before is over (US5-6)', async () => {
  const [before, then] = await seenIn('new', (it) => {
    it.save({ is: 'fields', problems: [{ field: 'kinds', problem: 'kinds' }, { field: 'text', problem: 'too-long' }] });
    it.look();
    it.write('project', DOCS_SITE.id);
    it.look();
  });
  const SAYS = 'The project does not have this kind of work.';
  assert.ok(before.text.includes(SAYS) && !then.text.includes(SAYS), then.text);
  assert.ok(then.text.includes('The form says what is wrong.'), 'the other one is still there');
});

test('a new rule that began as another one is stored, and then stopped: the question about public projects says nothing of the other rule', async () => {
  const saved = approved({ id: 'v-new', rule: 'r-new', project: null, appliesToPublicProject: true });
  const [asked, stopped] = await seenIn('approved', (it) => {
    it.save(refused('rule-ended'));
    it.press('Write it as a new rule');
    it.press('All projects');
    it.press('Save and approve');
    it.put({ results: [saveResult(null, 20, { is: 'stored', version: saved })], rules: read([{ ...rule, id: 'v-formats-2', number: 2 }, saved]) });
    it.look();
    it.put({ rules: read([{ ...rule, id: 'v-formats-2', number: 2 }]), details: [ruleDetail(saved, 21, 'gone')] });
    it.look();
  });
  assert.ok(!asked.text.includes('does not count'), asked.text);
  assert.ok(stopped.text.includes('This rule does not count any more') && !stopped.text.includes('A newer version'), stopped.text);
});
