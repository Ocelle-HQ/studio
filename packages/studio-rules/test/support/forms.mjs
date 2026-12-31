// What the tests of the form share: a screen without a browser that a person can write in, the form beside a model that is made
// from the text of data-model.md alone, and finding the fields in the browser as a person finds them.
import assert from 'node:assert/strict';
import * as form from '../../src/logic/form.ts';
import { createSession, offers, step } from '../../src/logic/session.ts';
import { DOCS_SITE, WEBSHOP, approved, detail, projects, proposal, read, refused, ruleDetail, version, view } from './data.mjs';
import { dice } from './session.mjs';

/** The functions of src/logic/form.ts. */
export { form };

const frozen = (value) => {
  if (typeof value === 'object' && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(frozen);
  }
  return value;
};

/** The events that the step function has not known before; it must take them in every state. */
const NEW_EVENTS = ['open-form', 'edit', 'toggle-kind'];

/** A screen with its first data, as `screen` in session.mjs has it, with the form. Nothing may be changed in place. */
export function formScreen(first = view(), status = 'ready') {
  let session = frozen(createSession());
  let data = { status, view: first };
  let focus = null;
  const sent = [];
  const run = (event) => {
    let next;
    const take = () => {
      next = frozen(step(session, event, frozen(data)));
    };
    let problem = null;
    try {
      take();
    } catch (error) {
      if (!NEW_EVENTS.includes(event.is)) throw error;
      problem = error.message;
    }
    assert.equal(problem, null, `the step function takes the event "${event.is}"`);
    ({ session, focus } = next);
    if (next.intent !== null) sent.push(next.intent);
  };
  const it = {
    /** The host supplies data; what is not given stays. */
    supply(over, more = {}) {
      it.change(over);
      run({ is: 'data', ...more });
    },
    /** The data changes, and the screen has not shown it yet. */
    change({ status: next = data.status, ...parts }) {
      data = { status: next, view: { ...data.view, ...parts } };
    },
    tab: (tab) => run({ is: 'choose-tab', tab }),
    open: ({ id }, kind = 'proposal') => run({ is: 'open-item', kind, id }),
    /** `how`: 'new', 'change' or 'write-new'. */
    write: (how) => run({ is: 'open-form', how }),
    edit: (field, value) => run({ is: 'edit', field, value }),
    toggle: (kind) => run({ is: 'toggle-kind', kind }),
    press: (action, more = {}) => run({ is: 'press', action, ...more }),
    close: () => run({ is: 'close' }),
    /** The intents since the last call. */
    taken: () => sent.splice(0),
    /** The row and the actions of the open modal; null without one. */
    offer() {
      const offer = offers(session);
      return offer === null ? null : { row: offer.row, actions: [...offer.actions].sort() };
    },
    /** Whether the open item offers "Change the text" or "Change". */
    canChange: () => offers(session)?.canChange === true,
    /** The draft of this rule, null for a new one; undefined if there is none. */
    draft: (rule = null) => session.drafts[rule ?? 'new'],
    /** The problems that the form shows, as `field: problem`. */
    problems: () => form.problemsOf(session).map(({ field, problem }) => `${field}: ${problem}`).sort(),
    /** The messages, as `number: text`; `later` too with `isAll`. */
    messages: (isAll = false) => [...session.messages, ...(isAll ? session.later : [])].map(({ about, result }) => `${result.order}: ${about}`),
    get session() {
      return session;
    },
    get focus() {
      return focus;
    },
    get view() {
      return data.view;
    },
  };
  run({ is: 'data' });
  return it;
}

/** The result of a save; `rule` is null for a new one. */
export const saveResult = (rule, order, outcome) => ({ subject: { kind: 'form', rule }, action: 'save', order, outcome });

/** The event of a save; what is not given is that of a new rule. */
export const SAVE = ({ rule = null, seenVersion = null, publicStatement = false, order = null, ...content }) => ({
  name: 'studio-rule-save',
  detail: { rule, seenVersion, content, publicStatement, shown: { detail: order, preview: null } },
});

/** Every press that belongs to a form. */
export const FORM_ACTIONS = ['save', 'save-anyway', 'save-without', 'check-save', 'back', 'go-on', 'read-again', 'sign-in'];
/** Those that belong to other modals; none of them does anything in a form. */
const OTHER_ACTIONS = ['approve', 'approve-without', 'reject', 'confirm-reject', 'stop', 'confirm-stop', 'ask-public', 'give-to-public', 'answer-yes', 'answer-no', 'retry', 'open-message', 'close-message', 'see-rules'];

/** Exactly this row and these actions of the form; nothing else sends or changes anything. */
export function assertForm(it, row, actions, message = '') {
  assert.equal(it.session.modal?.is, 'form', `${message}: a form is open`);
  assert.deepEqual(it.offer(), { row, actions: [...actions].sort() }, message);
  for (const action of [...FORM_ACTIONS, ...OTHER_ACTIONS].filter((each) => !actions.includes(each))) {
    const before = it.session;
    it.press(action);
    assert.deepEqual([it.taken(), it.offer()], [[], { row, actions: [...actions].sort() }], `${message}: "${action}" does nothing`);
    assert.deepEqual(it.session.drafts, before.drafts, `${message}: "${action}" leaves what was written`);
  }
}

// ---- the model: what data-model.md and spec.md say of a form, without any code of the screen ----

/**
 * It knows contents by name: 'a' and 'b' are two texts, 'forced' has a version in force of the same rule, 'missing' lacks a text
 * that saving ends. 'answered', 'paused' and 'gone' are ends of the version ("Cases of the form"). A form is `{ draft, base, save }`: what was written, the item that it started from (null for a new rule), and
 * the last word about its save. `save.is` null: nothing was heard. `flags`: by project, whether it is public; null: not there.
 */
const NONE = ['reading', 'unread'];
const has = (part) => part != null && ![...NONE, 'gone'].includes(part.is);
const isBlank = (text) => text.trim() === '';
const UNTIL_GOING_ON = ['newer-version', 'replaced-not-in-force', 'reach', 'separate-yes'];

const EMPTY_DRAFT = { text: '', reason: '', project: 'p-webshop', kinds: [], paths: [], source: null, links: [], seen: null, isWithout: false, isSeen: false };

export function formModel(contentOf) {
  const world = { status: 'ready', flags: { 'p-docs': true, 'p-webshop': false }, details: {}, left: {} };
  /** By rule, '' for a new one. */
  const forms = {};
  /** By number: the messages about saves that were not stored, and about a password. */
  const messages = {};
  let modal = null;
  let eyes = null;
  let mind = null;

  const own = () => forms[modal.key];
  const word = () => own().save?.is;
  const isOut = (save) => save !== undefined && [null, 'sent', 'proof'].includes(save.is);
  const isAwaited = (save) => isOut(save) || save?.is === 'lost';
  const projectNow = (id) => (id === null || world.flags[id] === null ? null : { id, isPublic: world.flags[id] });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const forget = (key) => {
    for (const [order, each] of Object.entries(messages)) if (each.key === key) delete messages[order];
  };
  const drop = (key) => {
    delete forms[key];
    forget(key);
  };

  function look() {
    if (modal?.is !== 'form' || (isOut(own().save) && eyes !== null)) return;
    const { base, draft } = own();
    const supplied = base === null ? undefined : world.details[base.id];
    const before = eyes?.detail;
    let next = supplied ?? null;
    if (before?.isAsked && !(supplied?.order > before.order)) next = before;
    else if (supplied === undefined) next = before ? { ...before, is: 'reading' } : null;
    else if (before && supplied.order < before.order) next = before;
    eyes = { detail: next, project: projectNow(draft.project) };
    mind ??= { detail: null, project: eyes.project };
    if (word() !== 'newer-version' && !has(mind.detail) && has(eyes.detail)) mind = { ...mind, detail: eyes.detail };
  }
  const isOther = () => has(eyes.detail) && (!has(mind.detail) || eyes.detail.id !== mind.detail.id || eyes.detail.is !== mind.detail.is);

  /** The version that the form was opened with is over: its row, or null. */
  function overRow() {
    const { base } = own();
    const { detail: now } = eyes;
    if (base === null) return null;
    if (now?.is === 'answered') return 7;
    if (now?.is === 'gone' || (base.id in world.left && (now?.order ?? -Infinity) <= world.left[base.id])) return 8;
    return now?.is === 'paused' ? 12 : null;
  }

  function rowOf() {
    const { save, base } = own();
    const is = word();
    const { detail: now } = eyes;
    const again = now?.is === 'reading' ? [] : ['read-again'];
    if (isOut(save)) return [1];
    if (world.status === 'signed-out' || (is === 'signed-out' && !save.isIn)) return [2, 'sign-in'];
    if (world.status === 'offline') return [3];
    if (is === 'lost') return save.isChecking ? [4] : [4, 'check-save'];
    if (is === 'newer-version' && !((has(now) || now?.is === 'gone') && (now.order > save.order || isOther()))) return [5, ...again];
    if (is === 'rule-ended') return [6, 'write-new'];
    const over = overRow();
    if (over !== null) return [over, 'write-new'];
    if (base !== null && !has(now)) return now?.is === 'unread' ? [10, 'read-again'] : [9];
    if (isOther() || !same(eyes.project, mind.project)) return [11, 'go-on'];
    const more = is === 'replaced-not-in-force' ? ['write-new'] : [];
    if (now?.is === 'missing') return [13, ...more];
    if (modal.step === 'check-characters') return [15, 'save-anyway', 'back'];
    return is === 'replaced-not-in-force' ? [15, 'write-new'] : [15, is === 'separate-yes' ? 'save-without' : 'save'];
  }

  /** The check stays only while the row offers what it asks; what the form says of the last result is noted. */
  function settle() {
    if (modal?.is !== 'form') return;
    const [row, ...actions] = rowOf();
    if (modal.step === 'check-characters' && !actions.includes('save-anyway')) modal.step = 'write';
    const { save } = own();
    if (save !== undefined && row !== 1 && row !== 3 && (row !== 2 || save.is === 'signed-out')) save.wasShown = true;
  }
  const open = (key, draft, base) => {
    forms[key] ??= { draft, base };
    modal = { is: 'form', key, step: 'write' };
    eyes = null;
    mind = own().save?.mind ?? null;
    look();
    settle();
  };
  const carries = () => {
    const { draft } = own();
    const forced = eyes.detail === null ? null : contentOf(eyes.detail).inForce;
    return !draft.isWithout && eyes.project?.isPublic === true && (forced === null || forced.project === draft.project) && draft.links.length === 0;
  };
  function send() {
    const { draft } = own();
    const intent = { is: 'save', key: modal.key, draft: { ...draft }, carries: carries(), order: eyes.detail?.order ?? null };
    forget(modal.key);
    own().problems = {};
    own().save = { is: null, order: 0, mind, wasShown: false, wasOut: false, isIn: false };
    modal.step = 'write';
    return intent;
  }

  return {
    /**
     * The screen starts with this result of a new rule, and has nothing of what was written. As for the answers, the person can
     * have signed in again since that save.
     */
    begin({ order, is }) {
      forms[''] = { draft: { ...EMPTY_DRAFT }, base: null, save: { is: is === 'not-checked' ? 'lost' : is, order, mind: null, wasShown: false, wasOut: true, isIn: false } };
      if (is === 'lost' || is === 'not-checked') messages[order] = { key: '' };
    },
    /** The item left its list; what was read of it until then is older than that. Newer details bring it back. */
    leave(id) {
      const seen = [world.details[id], eyes?.detail].filter((each) => each?.id === id);
      world.left[id] = Math.max(-Infinity, ...seen.map((each) => each.order));
      settle();
    },
    get modal() {
      return modal;
    },
    offer: () => {
      const [row, ...actions] = rowOf();
      return { row, actions };
    },
    get draft() {
      return own().draft;
    },
    /** The rules with a draft. */
    get drafts() {
      return Object.keys(forms).sort();
    },
    get problems() {
      return Object.entries(own().problems ?? {}).map(([field, problem]) => `${field}: ${problem}`).sort();
    },
    get messages() {
      return Object.entries(messages).map(([order, { key }]) => `${order}: ${key}`).sort();
    },
    /** What a save of this rule waits for: 'result', 'check' or null. */
    waitsFor: (key) => (isOut(forms[key]?.save) ? 'result' : forms[key]?.save?.is === 'lost' ? 'check' : null),
    get awaited() {
      return Object.keys(forms).filter((key) => isAwaited(forms[key].save));
    },
    base: (key) => forms[key].base,
    supply({ status, flags = {}, details = {}, results = [] }) {
      if (status) world.status = status;
      Object.assign(world.flags, flags);
      Object.assign(world.details, details);
      for (const { key, order, is, next, problems, asks } of results) {
        const { save } = forms[key];
        const isOpen = modal?.is === 'form' && modal.key === key;
        forget(key);
        if (is === 'stored') {
          delete forms[key];
          if (isOpen) modal = asks ? { is: 'public' } : null;
          continue;
        }
        // A check that did not work leaves the loss as it is.
        const known = is === 'not-checked' ? 'lost' : is;
        forms[key].save = { ...save, is: known, order, isChecking: false, wasShown: false };
        if (is === 'fields') forms[key].problems = Object.fromEntries(problems.map((field) => [field, 'too-long']));
        if (is === 'newer-version') {
          forms[key].base = next;
          if (isOpen) {
            eyes = null;
            mind = save.mind;
          }
        }
        if (!isOpen && is !== 'sent') messages[order] = { key };
      }
      for (const { save } of Object.values(forms)) {
        if (save === undefined) continue;
        if (world.status === 'signed-out') save.wasOut = true;
        // The new sign-in: the status is `ready`, and was `signed-out` since the save.
        if (world.status === 'ready' && save.wasOut) save.isIn = true;
      }
      look();
      settle();
    },
    /** A way into the form; `item` is the open one, with its rule and its words. */
    write(how, item = null) {
      const waiting = Object.keys(forms).find((key) => isAwaited(forms[key].save));
      if (waiting !== undefined) {
        open(waiting);
        return;
      }
      if (how === 'new') open('', { ...EMPTY_DRAFT }, null);
      else if (how === 'change') {
        const { text, reason, project, kinds, paths, source, links, inForce } = contentOf(world.details[item.id]);
        open(item.rule, { text, reason, project, kinds, paths, source, links, seen: inForce?.id ?? null, isWithout: false, isSeen: false }, { kind: item.kind, id: item.id });
      } else {
        const { draft } = own();
        drop(modal.key);
        open('', { ...draft, source: null, links: [], seen: null, isWithout: false, isSeen: false }, null);
      }
    },
    /** Opens the form from the message with this number. It is a way into a form too: while another save has no known result, that one opens. */
    openMessage(order) {
      const { key } = messages[order];
      const waiting = Object.keys(forms).find((each) => isAwaited(forms[each].save));
      if (waiting !== undefined && waiting !== key) {
        open(waiting);
        return;
      }
      delete messages[order];
      open(key);
    },
    /** What is out, or may have arrived, cannot be changed; nor without Kiblet. */
    edit(field, value) {
      if (modal?.is !== 'form' || rowOf()[0] <= 4) return;
      const { draft } = own();
      draft[field] = value;
      draft.isSeen = false;
      if (own().problems) delete own().problems[field];
      if (field === 'project') {
        eyes = { ...eyes, project: projectNow(value) };
        mind = { ...mind, project: eyes.project };
      }
      settle();
    },
    press(action) {
      const [row, ...actions] = rowOf();
      assert.ok(actions.includes(action), 'the runner presses what the model offers');
      const { draft, save, base } = own();
      let intent = null;
      if (action === 'sign-in') intent = { is: 'sign-in' };
      else if (action === 'back') modal.step = 'write';
      else if (action === 'check-save') {
        save.isChecking = true;
        intent = { is: 'check', key: modal.key };
      } else if (action === 'read-again') {
        eyes = { ...eyes, detail: { id: base.id, order: eyes.detail?.order ?? 0, is: 'reading', isAsked: true } };
        intent = { is: 'read', ...base };
      } else if (action === 'go-on') {
        mind = eyes;
        draft.seen = eyes.detail === null ? null : (contentOf(eyes.detail).inForce?.id ?? null);
        if (UNTIL_GOING_ON.includes(word())) {
          delete own().save;
          forget(modal.key);
        }
      } else if (action === 'save-anyway') {
        draft.isSeen = true;
        intent = send();
      } else {
        assert.equal(row, 15);
        if (action === 'save-without') draft.isWithout = true;
        const empty = ['text', 'reason'].filter((field) => isBlank(draft[field]));
        const isHidden = [draft.text, draft.reason, draft.source ?? '', ...draft.kinds, ...draft.paths, ...draft.links.map(({ part }) => part ?? '')].some((text) => text.includes('\u200B'));
        if (empty.length > 0) own().problems = { ...own().problems, ...Object.fromEntries(empty.map((field) => [field, 'empty'])) };
        else if (isHidden && !draft.isSeen) modal.step = 'check-characters';
        else intent = send();
      }
      settle();
      return intent;
    },
    close() {
      if (modal.is === 'form') {
        const { save } = own();
        const { key } = modal;
        // What the form could not say yet is a message, and what was written stays for it.
        if (save !== undefined && !isOut(save) && !save.wasShown) messages[save.order] = { key };
        else if (!isAwaited(save)) drop(key);
      }
      modal = null;
      eyes = null;
      mind = null;
    },
  };
}

// ---- the screen beside the model ----

const LINK = { kind: 'needs', rule: 'r-other', version: 'v-other', part: 'one part' };
const IN_FORCE = 'now';
/** The version of a waiting or an approved rule with this content; `id` is `w-1`, `a-1`, or `w-1+` for a newer one. */
function versionOf(id, is) {
  const number = Number(id.match(/\d+/)[0]);
  const base = {
    id,
    rule: `r-${id.replaceAll('+', '')}`,
    number: 2 + (id.match(/\+/g) ?? []).length,
    text: `${id}, text ${is === 'b' ? 'b' : 'a'}.${number % 5 === 0 ? '\u200B' : ''}`,
    links: number % 3 === 0 ? [LINK] : [],
    source: number % 4 === 0 ? null : `notes ${number}`,
  };
  // A waiting rule for a public project would need its preview before it can be changed.
  return id.startsWith('w') ? version(base) : approved({ ...base, project: { ...DOCS_SITE }, appliesToPublicProject: true });
}
const forcedOf = ({ id, rule }) => approved({ id: `${id}-${IN_FORCE}`, rule, number: 1, project: { ...DOCS_SITE }, appliesToPublicProject: true });
function detailOf({ id, order, is }) {
  const ends = { answered: { state: 'approved', answer: { yes: true, by: 'Eve', at: '2026-12-30T09:40:00Z' } }, paused: { state: 'paused' } };
  const of = { ...versionOf(id, is), ...ends[is] };
  if ([...NONE, 'gone'].includes(is)) return id.startsWith('w') ? detail(of, order, is) : ruleDetail(of, order, is);
  const gone = { id: 'v-x', version: null };
  if (id.startsWith('w')) return detail(of, order, { inForce: is === 'forced' ? forcedOf(of) : null, ends: is === 'missing' ? [{ ...gone, waiting: null }] : [] });
  return ruleDetail(of, order, { waiting: is === 'missing' ? gone : is === 'forced' ? { id: `${id}-w`, version: version({ id: `${id}-w`, rule: of.rule }) } : null });
}
/** What the model needs of a content. */
function wordsOf({ id, is }) {
  const { text, reason, project, kinds, paths, source, links } = versionOf(id, is);
  const inForce = id.startsWith('a') ? { id, project: DOCS_SITE.id } : is === 'forced' ? { id: `${id}-${IN_FORCE}`, project: DOCS_SITE.id } : null;
  return { text, reason, project: project.id, kinds, paths, source, links, inForce };
}

const OUTCOMES = ['sent', 'proof', 'no-proof', 'lost', 'lost', 'lost', 'signed-out', 'stored', 'stored', 'fields', 'newer-version', 'newer-version', 'rule-ended', 'replaced-not-in-force', 'reach', 'separate-yes', 'wait', 'something-else', 'answered', 'record-changed'];
/** What a new rule cannot get: there is no rule before it. */
const NOT_NEW = ['newer-version', 'rule-ended', 'replaced-not-in-force', 'reach'];
const PLAIN = ['sent', 'proof', 'no-proof', 'lost', 'signed-out', 'not-stored', 'not-checked'];

/** One sequence. It counts the rows, the intents and the outcomes that came up. */
export function runForm(seed, turns, counts) {
  const roll = dice(seed);
  const one = (list) => list[roll(list.length)];
  const count = (name) => {
    counts[name] = (counts[name] ?? 0) + 1;
  };
  const log = [];
  const where = () => `seed ${seed}\n${log.slice(-16).join('\n')}`;
  const model = formModel(wordsOf);
  let order = 10;
  let made = 0;
  const lists = { proposals: [], rules: [] };
  const details = new Map();
  const results = new Map();
  const flags = { [DOCS_SITE.id]: true, [WEBSHOP.id]: false };
  /** The saves that nobody has an answer to, by rule. This is kept beside the model: two for one draft are never right. */
  const out = new Set();
  // One in four screens starts with what came of a save that it knows nothing of.
  const early = roll(4) === 0 ? { key: '', order: 5, is: one(['sent', 'proof', 'lost', 'not-checked']) } : null;
  if (early !== null) {
    results.set('', early);
    out.add('');
    model.begin(early);
    log.push(`starts with ${early.is}`);
    count('from the start');
  }
  const it = formScreen(early === null ? view() : view({ results: [saveResult(null, early.order, { is: early.is })] }));
  const ruleOf = (id) => `r-${id.replaceAll('+', '')}`;

  function supply({ status, news = [], heard = [], flags: changed = {} }) {
    log.push(JSON.stringify({ status, news, heard, flags: changed }));
    Object.assign(flags, changed);
    for (const each of news) details.set(each.id, each);
    for (const each of heard) results.set(each.key, each);
    model.supply({ status, flags: changed, details: Object.fromEntries(news.map((each) => [each.id, each])), results: heard });
    it.supply({
      ...(status ? { status } : {}),
      projects: projects(flags),
      proposals: read(lists.proposals.map((id) => proposal(versionOf(id, 'a')))),
      rules: read(lists.rules.map((id) => versionOf(id, 'a'))),
      details: [...details.values()].map(detailOf),
      results: [...results.values()].map(({ key, order: number, ...each }) => saveResult(key === '' ? null : key, number, outcomeOf(each))),
    });
  }
  function outcomeOf({ is, next, problems, version: stored }) {
    if (PLAIN.includes(is)) return { is };
    if (is === 'stored') return { is, version: stored };
    if (is === 'fields') return { is, problems: problems.map((field) => ({ field, problem: 'too-long' })) };
    return refused(is, is === 'wait' ? { seconds: 30 } : is === 'newer-version' ? { next } : is === 'answered' ? { answer: { yes: true, by: 'Eve', at: '2026-12-30T09:40:00Z' } } : {});
  }
  /** A new waiting or approved rule, with its details. */
  const enter = (list) => {
    made += 1;
    const id = `${list === 'rules' ? 'a' : 'w'}-${made}`;
    lists[list].push(id);
    return { id, order: (order += 1), is: one(['a', 'a', 'forced']) };
  };

  const eventOf = (intent) => {
    const rule = intent.key === '' ? null : intent.key;
    if (intent.is === 'sign-in') return { name: 'studio-rules-sign-in', detail: {} };
    if (intent.is === 'read') return { name: 'studio-rules-open-item', detail: { kind: intent.kind, id: intent.id } };
    if (intent.is === 'check') return { name: 'studio-rule-check-save', detail: { rule } };
    const { text, reason, project, kinds, paths, source, links, seen } = intent.draft;
    return SAVE({ rule, seenVersion: seen, publicStatement: intent.carries, order: intent.order, text, reason, priority: 'P2', project, kinds, paths, source, links });
  };
  function compare(expected = null) {
    const sent = it.taken();
    for (const { name, detail: { rule } } of sent) {
      if (name !== 'studio-rule-save') continue;
      assert.equal(out.size, 0, `a second save while nobody knows what came of the first, ${where()}`);
      out.add(rule ?? '');
    }
    assert.deepEqual(sent, expected === null ? [] : [eventOf(expected)], `what is sent, ${where()}`);
    if (expected !== null) count(expected.is);
    assert.deepEqual(Object.keys(it.session.drafts).map((key) => (key === 'new' ? '' : key)).sort(), model.drafts, `the drafts, ${where()}`);
    const spoken = [...it.session.messages, ...it.session.later].filter(({ result }) => result.outcome.is !== 'stored');
    assert.deepEqual(spoken.map(({ opens, result }) => `${result.order}: ${opens.rule ?? ''}`).sort(), model.messages, `the messages, ${where()}`);
    const { modal } = model;
    assert.equal(it.session.modal?.is, modal?.is, `which modal is open, ${where()}`);
    if (modal?.is !== 'form') return;
    assert.deepEqual([it.session.modal.rule ?? '', it.session.modal.step], [modal.key, modal.step], `which form is open, ${where()}`);
    const { row, actions } = model.offer();
    const offered = { row, actions: [...actions].sort() };
    assert.deepEqual(it.offer(), offered, `what is offered, ${where()}`);
    count(`F${row}${modal.step === 'write' ? '' : ' check'}`);
    const { text, reason, project, kinds, paths, source, links, seen } = model.draft;
    const draft = it.draft(modal.key === '' ? null : modal.key);
    assert.deepEqual(
      [draft.text, draft.reason, draft.project, draft.kinds, draft.paths, draft.source, draft.links, draft.seenVersion],
      [text, reason, project, kinds, paths, source, links, seen],
      `what was written, ${where()}`,
    );
    assert.deepEqual(it.problems(), model.problems, `the problems, ${where()}`);
    for (const action of FORM_ACTIONS.filter((each) => !actions.includes(each))) {
      it.press(action);
      assert.deepEqual([it.taken(), it.offer()], [[], offered], `"${action}" is not offered, ${where()}`);
    }
    if (row > 4) return;
    it.edit('text', 'Too late.');
    it.toggle('text');
    assert.equal(it.draft(modal.key === '' ? null : modal.key), draft, `row ${row}: the fields are locked, ${where()}`);
  }

  supply({ news: [enter('proposals'), enter('proposals'), enter('rules'), enter('rules')] });
  compare();
  for (let turn = 0; turn < turns; turn += 1) {
    const { modal } = model;
    const what = roll(20);
    let expected = null;
    const base = modal?.is === 'form' ? model.base(modal.key) : null;
    if (what === 0) supply({ status: one(['ready', 'ready', 'ready', 'offline', 'signed-out']) });
    else if (what === 1) supply({ flags: { [DOCS_SITE.id]: one([true, true, false, null]) } });
    else if (what <= 4) {
      const id = base !== null && roll(4) > 0 ? base.id : one([...lists.proposals, ...lists.rules]);
      // One in four is a read that began long ago.
      const late = Math.max(1, order - 1 - roll(12));
      const isLate = roll(4) === 0 && ![...details.values(), ...results.values()].some((each) => each.order === late);
      supply({ news: [{ id, order: isLate ? late : (order += 1), is: one(['a', 'a', 'a', 'a', 'a', 'b', 'b', 'forced', 'forced', 'missing', 'reading', 'unread', 'gone', 'paused', id.startsWith('w') ? 'answered' : 'paused']) }] });
    } else if (what === 19 && base !== null && roll(3) === 0 && Object.values(lists).some((ids) => ids.includes(base.id))) {
      for (const [list, ids] of Object.entries(lists)) lists[list] = ids.filter((id) => id !== base.id);
      log.push(`${base.id} leaves`);
      model.leave(base.id);
      supply({});
    } else if (what <= 9 && model.awaited.length > 0) {
      const [key] = model.awaited;
      const isCheck = model.waitsFor(key) === 'check';
      let is = isCheck ? one(['stored', 'not-stored', 'not-stored', 'not-checked', 'lost']) : one(OUTCOMES);
      if (key === '' && NOT_NEW.includes(is)) is = 'wait';
      // What the host read before the answer has the lower number.
      const before = (order += 1);
      const each = { key, is, order: (order += 1) };
      const news = [];
      if (is === 'fields') each.problems = one([['text'], ['reason', 'paths'], ['kinds', 'text'], ['something']]);
      if (is === 'newer-version') {
        const { kind, id } = model.base(key);
        each.next = { kind, id: `${id}+` };
        // Its details were read before the refusal, or are not there yet.
        if (roll(3) > 0) news.push({ id: `${id}+`, order: before, is: one(['a', 'forced']) });
      }
      if (is === 'stored') {
        each.asks = roll(2) === 0;
        each.version = approved({ id: `s-${order}`, rule: key === '' ? `r-new-${order}` : key, project: null, appliesToPublicProject: each.asks });
        for (const [list, ids] of Object.entries(lists)) {
          const gone = ids.findIndex((id) => ruleOf(id) === key);
          if (gone >= 0) {
            ids.splice(gone, 1);
            news.push(enter(list));
          }
        }
      }
      if (!['sent', 'proof', 'lost', 'not-checked'].includes(is)) out.delete(key);
      count(`heard ${is}`);
      supply({ ...(is === 'signed-out' && roll(2) ? { status: 'signed-out' } : {}), news, heard: [each] });
    } else if (modal === null) {
      if (it.session.status !== 'ready') continue;
      const numbers = model.messages.filter((each) => results.get(each.split(': ')[1])?.is !== 'proof');
      if (numbers.length > 0 && roll(2) === 0) {
        const number = Number(one(numbers).split(':')[0]);
        log.push(`open message ${number}`);
        it.press('open-message', { message: number });
        model.openMessage(number);
        count('from a message');
      } else if (roll(3) === 0) {
        log.push('add a rule');
        it.write('new');
        model.write('new');
      } else {
        const list = one(['proposals', 'rules']);
        if (lists[list].length < 2) supply({ news: [enter(list)] });
        const id = one(lists[list]);
        if (!['a', 'b', 'forced'].includes(details.get(id)?.is)) continue;
        const kind = list === 'rules' ? 'rule' : 'proposal';
        log.push(`change ${id}`);
        it.tab(list);
        it.open({ id }, kind);
        assert.deepEqual(it.taken(), [{ name: 'studio-rules-open-item', detail: { kind, id } }]);
        assert.equal(it.canChange(), true, `the rule can be changed, ${where()}`);
        it.write('change');
        model.write('change', { kind, id, rule: ruleOf(id) });
      }
    } else if (modal.is === 'public' || what === 10 || (modal.step === 'check-characters' && what < 14)) {
      if (modal.step === 'check-characters') count('close in the check');
      log.push('close');
      it.close();
      model.close();
    } else if (what === 11 && modal.step === 'write' && model.offer().row > 4 && model.draft.project !== null) {
      const { kinds } = model.draft;
      log.push('toggle text');
      it.toggle('text');
      model.edit('kinds', kinds.includes('text') ? kinds.filter((kind) => kind !== 'text') : [...kinds, 'text']);
    } else if (what <= 14 && modal.step === 'write' && model.offer().row > 4) {
      const [field, value, sent] = one([
        ['text', `Written ${turn}.`],
        ['text', `Written ${turn}.\u200B`],
        ['reason', `Because ${turn}.`],
        ['reason', ' '],
        ['project', DOCS_SITE.id],
        ['project', WEBSHOP.id],
        ['project', null],
        ['paths', ['src/', 'docs/'], 'src/\ndocs/'],
      ]);
      log.push(`edit ${field} ${JSON.stringify(value)}`);
      it.edit(field, sent ?? value);
      model.edit(field, value);
    } else {
      const { actions } = model.offer();
      if (actions.length === 0) continue;
      const action = one(actions);
      // Whether a form that waits for its message gives way to these words is not asked here.
      if (action === 'write-new' && model.drafts.includes('')) continue;
      log.push(`press ${action}`);
      if (action === 'write-new') {
        count('write-new');
        it.write('write-new');
        model.write('write-new');
      } else {
        it.press(action);
        expected = model.press(action);
      }
    }
    compare(expected);
  }
}

// ---- the form in the browser, as a person finds it. `page` is Playwright's page of the gallery. ----

/** The page is at rest: every update is done, and nothing moves. */
const rest = (page) => page.evaluate(() => globalThis.rulesGallery.supply({}));
const inForm = (page) => page.locator('studio-rules-screen ocelle-dialog[open]');

/**
 * The one control of the open form with this name; `role` is 'textbox', 'combobox', 'button' or another one. The segmented
 * choice of the library and its segments have their roles through ElementInternals, which Playwright does not read: they
 * are found by their tag.
 */
export async function control(page, name, role = 'textbox') {
  await rest(page);
  let found = inForm(page).getByRole(role, { name, exact: true });
  if (role === 'button') found = found.or(inForm(page).locator('ocelle-segment').and(inForm(page).getByText(name, { exact: true })));
  if (role === 'toolbar') found = found.or(inForm(page).locator(`ocelle-segmented-choice[label="${name}"]`));
  assert.equal(await found.count(), 1, `the number of controls in the form with the role ${role} and the name "${name}"`);
  return found;
}

/** Writes in the fields with these labels, or chooses the option with these words. */
export async function write(page, values) {
  for (const [label, value] of Object.entries(values)) {
    await rest(page);
    if ((await inForm(page).getByRole('combobox', { name: label, exact: true }).count()) === 1) await (await control(page, label, 'combobox')).selectOption({ label: value });
    else await (await control(page, label)).fill(value);
    await rest(page);
  }
}

/** Presses a toggle or a choice of the form, `times` times as fast as a person can. */
export async function toggle(page, name, times = 1) {
  await (await control(page, name, 'button')).click({ clickCount: times });
  await rest(page);
}

/** The kinds that can be switched, as `name: true` or `name: false`. */
export async function kindsOf(page) {
  await rest(page);
  const group = inForm(page).getByRole('group', { name: 'Kinds of work', exact: true });
  assert.equal(await group.count(), 1, 'the kinds are one group with a name');
  return group.getByRole('button').evaluateAll((all) => all.map((each) => `${each.textContent.trim() || each.getRootNode().host.textContent.trim()}: ${each.getAttribute('aria-pressed')}`));
}

/** Opens the part of the form with the kinds and the files. */
export async function openMore(page) {
  await rest(page);
  const more = inForm(page).locator('ocelle-disclosure').filter({ hasText: 'Only for some work or files' });
  assert.equal(await more.count(), 1, 'the form has the part "Only for some work or files"');
  if (!(await more.evaluate((each) => each.open === true))) await more.locator('summary').click();
  await rest(page);
}

/** The label of the field that has the focus, or the words of the control; null outside of the form. */
export const focusedField = (page) =>
  page.evaluate(() => {
    const own = globalThis.document.querySelector('studio-rules-screen').shadowRoot.activeElement;
    return own?.closest('ocelle-dialog') == null ? null : (own.label ?? '') || own.textContent.trim();
  });

/** What a field says that is wrong with it; '' without a problem. */
export const errorAt = async (page, label, role) =>
  (await control(page, label, role)).evaluate((field) => (field.getAttribute('aria-invalid') === 'true' ? (field.getRootNode().getElementById('error')?.textContent.trim() ?? '') : ''));
