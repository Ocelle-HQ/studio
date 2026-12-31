// Runs the screen and the model of answers-model.mjs through the same random events, and compares after each one what is
// offered, and what each press sends. Actions that are not offered are pressed too: they must do nothing.
import assert from 'node:assert/strict';
import { answersModel } from './answers-model.mjs';
import { DOCS_SITE, PUBLIC_YES, STARTER_KIT, WEBSHOP, approved, detail, forDocs, preview, projects, proposal, publicVersion, read, refused, result, ruleDetail, variant, view } from './data.mjs';
import { ACTIONS, dice, isStillOpen, saysYet, screen } from './session.mjs';

const VERSIONS = [1, 2, 3, 4];
const idOf = (number) => `v-${number}`;
const base = (id, is) => ({ id: idOf(id), number: id, text: `Version ${id}, text ${is}.`, state: is.startsWith('paused') ? 'paused' : undefined });
const without = (entries) => Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== undefined));
const NONE = { appliesToPublicProject: false, project: { ...DOCS_SITE, public: false } };
const AT = '2026-12-30T09:00:00Z';
const waitingVersion = (id, is = 'a', more = {}) => {
  const isYes = is.startsWith('approved');
  const answered = { state: isYes ? 'in-force' : 'rejected', answer: { yes: isYes, by: 'Ada', at: AT }, publicApproval: is === 'approved-given' ? PUBLIC_YES : null };
  return publicVersion(without({ ...base(id, is), ...(isYes || is === 'answered' ? answered : {}), ...(is === 'approved-none' ? NONE : {}), ...more }));
};
const ruleVersion = (id, is = 'a', more = {}) =>
  forDocs(without({ ...base(id, is), publicApproval: ['given', 'paused-given'].includes(is) ? PUBLIC_YES : undefined, ...(is === 'none' ? NONE : {}), ...more }));

function detailOf(kind, id, { order, is }, more) {
  const isWord = ['reading', 'unread', 'gone'].includes(is);
  if (kind === 'proposal') return detail(waitingVersion(id, is, more), order, isWord ? is : { ends: is === 'missing' ? [{ id: 'v-x', version: null, waiting: null }] : [] });
  return ruleDetail(ruleVersion(id, is, more), order, isWord ? is : { waiting: is === 'missing' ? { id: 'v-x', version: null } : null });
}
const previewOf = (id, { order, is }, more) =>
  preview(waitingVersion(id, is, more), order, ['reading', 'unread'].includes(is) ? is : [variant(waitingVersion(id, is, more), { projects: [DOCS_SITE, WEBSHOP] })]);

/** The event that the model's intent stands for. */
function eventOf(intent) {
  const { is, id, kind } = intent;
  const version = idOf(id);
  const shown = { detail: intent.detail, preview: intent.preview };
  switch (is) {
    case 'open':
      return { name: 'studio-rules-open-item', detail: { kind, id: version } };
    case 'sign-in':
      return { name: 'studio-rules-sign-in', detail: {} };
    case 'approve':
      return { name: 'studio-rule-approve', detail: { version, publicStatement: intent.carries, shown } };
    case 'give-to-public':
      return { name: 'studio-rule-give-to-public', detail: { version, shown } };
    case 'read-preview':
      return { name: 'studio-rule-read-public-preview', detail: { version } };
    default:
      return { name: `studio-rule-${is}`, detail: { version } };
  }
}

const OUTCOMES = ['sent', 'proof', 'no-proof', 'lost', 'signed-out', 'stored', 'stored', 'answered', 'newer-version', 'newer-version', 'record-changed', 'rule-ended', 'replaced-not-in-force', 'reach', 'separate-yes', 'wait', 'something-else'];
const ANSWERS = ['approve', 'approve-without', 'confirm-reject', 'confirm-stop', 'give-to-public'];
const PLAIN = ['sent', 'proof', 'no-proof', 'lost', 'signed-out', 'not-stored'];

function outcomeOf({ is, next, needsPublic, isWithout, action, kind }, id, more) {
  if (PLAIN.includes(is)) return { is };
  if (is === 'stored') return { is, version: action === 'reject' ? waitingVersion(id, 'a', more) : ruleVersion(id, needsPublic ? 'a' : isWithout ? 'none' : 'given', more) };
  if (is === 'answered') return refused(is, { answer: { yes: true, by: 'Ada', at: AT } });
  if (is === 'newer-version') return refused(is, { next: { kind, id: idOf(next) } });
  return refused(is, is === 'wait' ? { seconds: 30 } : {});
}

/** One sequence. `kinds`: what waits or is approved at the start. `isClosing`: mostly, the modal is closed while an answer is out, and the messages stay for longer. It counts the rows that came up and the intents. */
export function runAnswers(seed, kinds, turns, counts, { isClosing = false, saysNotStored = false } = {}) {
  const roll = dice(seed);
  const one = (list) => list[roll(list.length)];
  // In a third of the sequences the rules are for all projects: then a yes needs no preview.
  const isForAll = roll(3) === 0;
  const more = isForAll ? { project: null } : {};
  const model = answersModel({ isForAll, saysNotStored });
  const it = screen(view());
  const lists = { proposal: new Set(), rule: new Set() };
  const [details, previews, results] = [new Map(), new Map(), new Map()];
  const flags = { own: true, other: false };
  /** Whether a public project is there for the rules. What the host reads says the same (host duty 10); a project that is gone changes nothing. */
  let isPublic = true;
  const asRead = (is, isThen) => (isThen ? { none: 'a', 'approved-none': 'approved' }[is] : { a: 'none', b: 'none', missing: 'none', approved: 'approved-none' }[is]) ?? is;
  /** What the list shows of approved versions: 'given', 'none' or 'paused'; undefined: they need a yes for public projects. */
  const listed = {};
  /** The last content of the details, by item. */
  const contents = new Map();
  let rules = null;
  let isUnread = false;
  /** The reads that are under way, by item and by preview: they end under the number that they began with. */
  const reads = new Map();
  /** The numbers of the reads that were under way when the person asked for the same. */
  const joined = new Set();
  let order = 10;
  const log = [];

  /** The host supplies all of this in one update. */
  function supply({ status, news = [], shows = [], heard = [], leaves = [], enters = [], says = {}, isUnread: isLost = false, ...changed }) {
    log.push(JSON.stringify({ status, news, shows, heard, leaves, enters, says, isUnread: isLost, ...changed }));
    const told = { leaves, enters, says, isUnread: isLost, details: {}, previews: {}, results: heard, ...changed };
    if (status) told.status = status;
    for (const [key, each] of [...news.map(({ kind, ...each }) => [`${kind}:${each.id}`, each]), ...shows.map((each) => [`preview:${each.id}`, each])]) {
      if (each.is === 'reading') reads.set(key, { order: each.order, isPublic });
      else if (reads.get(key)?.order === each.order) {
        reads.delete(key);
        if (joined.has(each.order)) counts['joined, then ended'] = (counts['joined, then ended'] ?? 0) + 1;
      }
    }
    for (const { kind, id, ...each } of news) {
      details.set(`${kind}:${id}`, detailOf(kind, id, each, more));
      told.details[`${kind}:${id}`] = { id, ...each };
      if (!['reading', 'unread', 'gone'].includes(each.is)) contents.set(`${kind}:${id}`, each.is);
    }
    for (const { id, ...each } of shows) {
      previews.set(id, previewOf(id, each, more));
      told.previews[id] = each;
    }
    for (const each of heard) {
      const { kind, id, action } = each;
      results.set(`${kind}:${id}`, result({ id: idOf(id) }, action, each.order, outcomeOf(each, id, more)));
    }
    for (const item of leaves) lists[item.split(':')[0]].delete(Number(item.split(':')[1]));
    for (const item of enters) lists[item.split(':')[0]].add(Number(item.split(':')[1]));
    Object.assign(listed, says);
    Object.assign(flags, changed);
    // A host can supply the list that it has once more, or make a new one of the same items.
    told.isNewList = rules === null || isUnread || leaves.length + enters.length + Object.keys(says).length > 0 || roll(3) === 0;
    if (told.isNewList) rules = read([...lists.rule].map(listedRule).concat(approved()));
    isUnread = isLost;
    model.supply(told);
    it.supply({
      ...(status ? { status } : {}),
      projects: projects({ [DOCS_SITE.id]: flags.own, [WEBSHOP.id]: flags.other, ...(isForAll ? { [STARTER_KIT.id]: false } : {}) }),
      proposals: read([...lists.proposal].map((id) => proposal(waitingVersion(id, 'a', more)))),
      rules: isUnread ? { state: 'unread' } : rules,
      details: [...details.values()],
      previews: [...previews.values()],
      results: [...results.values()],
    });
  }

  const listedRule = (id) => ruleVersion(id, listed[`rule:${id}`] ?? 'a', more);
  /** What the messages about approvals, the tiles of approved rules and the open one of them say of what is still to come. */
  function compareWords() {
    const { session } = it;
    for (const { result: { subject, action, outcome, order: number }, isCut = false } of [...session.messages, ...session.later]) {
      if (outcome.is !== 'stored' && outcome.is !== 'proof') {
        assert.equal(isCut, model.isShort(number), `whether the message ${number} leaves out what the person can do, ${where()}`);
        const name = `another message, ${isCut ? 'short' : 'with more'}`;
        counts[name] = (counts[name] ?? 0) + 1;
      }
      if (action !== 'approve' || outcome.is !== 'stored') continue;
      if (outcome.version.publicApproval === null && !outcome.version.appliesToPublicProject) counts[`a message without a public project, ${isCut}`] = (counts[`a message without a public project, ${isCut}`] ?? 0) + 1;
      assert.equal(isCut, model.isShort(number), `whether the message ${number} says only "Approved", ${where()}`);
      const name = `a message, ${isCut ? 'short' : 'with more'}`;
      counts[name] = (counts[name] ?? 0) + 1;
      if (isCut && wasLong.delete(number)) counts['a message, cut'] = (counts['a message, cut'] ?? 0) + 1;
      if (!isCut) wasLong.set(number, Number(subject.id.slice(2)));
    }
    for (const id of isUnread ? [] : lists.rule) {
      const expected = model.saysYet(id, listed[`rule:${id}`]);
      if (!(`rule:${id}` in listed)) counts[`yet ${expected}`] = (counts[`yet ${expected}`] ?? 0) + 1;
      assert.equal(saysYet(listedRule(id), session, it.view), expected, `whether the tile of ${idOf(id)} says who does not get it yet, ${where()}`);
    }
    for (const kind of ['proposal', 'rule']) {
      for (const id of VERSIONS) {
        const isOpen = model.isStillOpen(`${kind}:${id}`);
        counts[`${kind} open ${isOpen}`] = (counts[`${kind} open ${isOpen}`] ?? 0) + 1;
        assert.equal(isStillOpen(session, kind, idOf(id)), isOpen, `whether ${kind} ${idOf(id)} is known to be over, ${where()}`);
      }
    }
    const is = model.readRule;
    const expected = is === null ? null : model.saysYet(model.item.id, is);
    if (expected !== null) assert.equal(saysYet(session.shown.detail.content.version, session, it.view), expected, `whether the open rule says who does not get it yet, ${where()}`);
  }

  const where = () => `seed ${seed}\n${log.slice(-14).join('\n')}`;
  /** The messages that say more than "Approved", with their version. */
  const wasLong = new Map();
  /** The last yes for each item: whether it covered public projects. */
  const carried = new Map();
  function compare(expected) {
    if (expected !== null || it.sent > 0) assert.deepEqual(it.taken(), expected === null ? [] : [eventOf(expected)], `what is sent, ${where()}`);
    if (expected !== null) counts[expected.is] = (counts[expected.is] ?? 0) + 1;
    if (expected?.is === 'approve') carried.set(expected.id, expected.carries);
    assert.equal(it.offer() === null, !model.isOpen, `whether a modal is open, ${where()}`);
    compareWords();
    if (!model.isOpen) return;
    const { row, actions } = model.offer();
    const name = (offered) => `${offered.row} ${[...offered.actions].sort()}`;
    const actual = name({ row: row === null ? null : it.row(), actions: it.actions() });
    if (actual !== name({ row, actions })) assert.equal(actual, name({ row, actions }), `what is offered, ${where()}`);
    const which = `${model.item.is === 'public' ? 'U' : model.item.kind === 'rule' ? 'R' : 'P'}${row ?? ' confirm'}`;
    counts[which] = (counts[which] ?? 0) + 1;
    const isByLoss = model.item.isByLoss === true;
    assert.equal(it.session.modal.answer != null, isByLoss, `whether it is said who approved it, ${where()}`);
    if (isByLoss) counts['U by a loss'] = (counts['U by a loss'] ?? 0) + 1;
    const others = ACTIONS.filter((action) => !actions.includes(action));
    const { session } = it;
    // Each answer that is not offered, and one of the rest.
    for (const action of [...others.filter((each) => ANSWERS.includes(each)), one(others)]) {
      it.press(action);
      if (it.session === session && it.sent === 0) continue;
      assert.deepEqual([it.taken(), it.actions()], [[], [...actions].sort()], `"${action}" is not offered, ${where()}`);
    }
  }

  const CONTENTS = { proposal: ['a', 'a', 'a', 'b', 'b', 'missing', 'paused', 'answered', 'approved', 'approved', 'approved-given', 'reading', 'unread', 'gone'], rule: ['a', 'a', 'a', 'b', 'b', 'missing', 'paused', 'paused-given', 'given', 'none', 'reading', 'unread', 'gone'] };
  const someItem = () => (isClosing && wasLong.size > 0 && roll(3) === 0 ? { kind: 'rule', id: [...wasLong.values()].at(-1) } : model.isOpen && roll(4) > 0 ? model.item : { kind: one(kinds), id: one(VERSIONS) });
  const news = (over = {}) => {
    const { kind, id } = someItem();
    // After a loss the details often show that the answer was stored.
    const isLost = results.get(`${kind}:${id}`)?.outcome.is === 'lost';
    const after = kind === 'proposal' ? ['approved', 'approved', 'approved-given', 'answered'] : ['given', 'paused-given', 'a'];
    const number = orderOf(`${kind}:${id}`);
    const begun = reads.get(`${kind}:${id}`);
    // A read says what was so when it began.
    const read_ = (is) => contentOf(kind, is, begun?.order === number ? begun.isPublic : isPublic);
    return { kind, id, order: number, is: read_(isLost && roll(2) === 0 ? one(after) : one(CONTENTS[kind])), ...over };
  };
  /** The contents of a waiting rule keep calling its project public: what its yes covers is not what is asked here. */
  const contentOf = (kind, is, isThen) => (kind === 'proposal' && !is.startsWith('approved') ? is : asRead(is, isThen));
  /** The flag of a project changes, and the host reads the lists and the details again (host duty 10), in any order. */
  function flip(change) {
    const { own, other } = { ...flags, ...change };
    const isNow = own === true || (isForAll && other === true) || (!isForAll && own === null && isPublic);
    if (isNow === isPublic) {
      supply(change);
      return;
    }
    isPublic = isNow;
    counts[isNow ? 'became public' : 'became private'] = (counts[isNow ? 'became public' : 'became private'] ?? 0) + 1;
    const list = { says: Object.fromEntries(VERSIONS.map((id) => [`rule:${id}`, ['given', 'paused'].includes(listed[`rule:${id}`]) ? listed[`rule:${id}`] : isNow ? undefined : 'none'])) };
    const again = () => ({
      news: [...contents].flatMap(([key, is]) => {
        const [kind, id] = [key.split(':')[0], Number(key.split(':')[1])];
        const next = contentOf(kind, is, isNow);
        return next === is ? [] : [{ kind, id, order: (order += 1), is: one([next, next, 'reading', 'unread']) }];
      }),
    });
    const steps = one([
      () => [{ ...change, ...list, ...again() }],
      () => [change, list, again()],
      () => [{ ...change, ...again() }, list],
      () => [list, { ...change, ...again() }],
      () => [{ ...change, ...list }],
    ])();
    for (const [index, each] of steps.entries()) {
      supply(each);
      if (index < steps.length - 1) compare(null);
    }
  }
  /** Half of the reads that are under way end; else a new one begins, with a new number. */
  const orderOf = (key) => (reads.has(key) && roll(2) === 0 ? reads.get(key).order : (order += 1));
  const shows = () => {
    const { id } = someItem();
    return { id, order: orderOf(`preview:${id}`), is: one(['a', 'a', 'a', 'b', 'reading', 'reading', 'unread']) };
  };

  supply({ enters: kinds.map((kind) => `${kind}:1`), news: kinds.map((kind) => ({ kind, id: 1, order: (order += 1), is: 'a' })), shows: [{ id: 1, order: (order += 1), is: 'a' }] });
  compare(null);
  for (let turn = 0; turn < turns; turn += 1) {
    const isOut = isClosing && model.isOpen && model.item.isOnItsWay;
    const what = isOut && roll(4) > 0 ? 15 : isClosing && !model.isOpen && roll(2) === 0 ? roll(12) : roll(24);
    let expected = null;
    if (what === 0) supply({ news: [news()] });
    else if (what === 1) supply({ shows: [shows()] });
    else if (what === 2) supply({ news: [news()], shows: [shows()] });
    else if (what === 3) flip({ [one(['own', 'own', 'other'])]: one([true, false, false, null]) });
    else if (what === 4 && roll(3) === 0) supply({ isUnread: true });
    else if (what === 4) supply({ status: one(['ready', 'ready', 'ready', 'offline', 'signed-out']) });
    // A read that began long ago arrives late.
    else if (what === 5) {
      const late = news({ order: Math.max(1, order - 1 - roll(12)) });
      // It can be from before a project became public or private.
      if (roll(2) === 0) late.is = contentOf(late.kind, late.is, !isPublic);
      // A number of the host stands for one read only.
      if (['proposal', 'rule'].some((kind) => details.get(`${kind}:${late.id}`)?.order === late.order) || [...results.values()].some((each) => each.order === late.order)) continue;
      supply({ news: [late] });
    }
    else if (what === 6) {
      const { kind, id } = isClosing ? someItem() : { kind: one(kinds), id: one(VERSIONS) };
      const item = `${kind}:${id}`;
      if (item.startsWith('rule') && lists.rule.has(Number(item.split(':')[1])) && roll(4) === 0) supply({ says: { [item]: one(['given', 'given', 'paused']) } });
      else supply(lists[item.split(':')[0]].has(Number(item.split(':')[1])) ? { leaves: [item] } : { enters: [item] });
    } else if (what <= 11 && model.onTheirWay.length > 0) {
      const { item, action } = one(model.onTheirWay);
      const [kind, id] = [item.split(':')[0], Number(item.split(':')[1])];
      let is = isClosing && roll(2) === 0 ? 'stored' : one(OUTCOMES);
      if (is === 'newer-version' && id === VERSIONS.length) is = 'lost';
      const isPlain = action === 'approve' && carried.get(id) !== true;
      const how = is === 'newer-version' ? { next: id + 1 } : { needsPublic: isPlain && isPublic, isWithout: isPlain && !isPublic };
      // The details of the next version were read before the refusal, or are not there.
      const read_ = is === 'newer-version' && roll(3) > 0 ? { news: [{ kind, id: id + 1, order: (order += 1), is: contentOf(kind, one(['a', 'b']), isPublic) }], shows: roll(2) ? [{ id: id + 1, order: (order += 1), is: 'a' }] : [] } : {};
      const status = is === 'signed-out' && roll(2) ? { status: 'signed-out' } : {};
      supply({ ...read_, ...status, heard: [{ kind, id, action, order: (order += 1), is, ...how }] });
    } else if (what <= 14 && !model.isOpen) {
      const kind = one(kinds);
      const [id] = [...lists[kind]].filter(() => roll(2) === 0);
      if (id === undefined || flagsOf(it) !== 'ready' || (kind === 'rule' && isUnread)) continue;
      log.push(`open ${kind}:${id}`);
      it.tab(`${kind}s`);
      it.open({ id: idOf(id) }, kind);
      expected = model.open(kind, id);
    } else if (what === 15 && model.isOpen) {
      log.push('close');
      it.close();
      model.close();
    } else if (model.isOpen) {
      const { actions } = model.offer();
      if (actions.length === 0) continue;
      const action = one(actions);
      log.push(`press ${action}`);
      const under = reads.get(`preview:${model.item.id}`)?.order;
      if (under !== undefined && ['ask-public', 'read-again'].includes(action)) joined.add(under);
      it.press(action);
      expected = model.press(action);
    }
    compare(expected);
  }
}
const flagsOf = (it) => it.session.status;
