// "This rule has changed" (row 11) shows what follows "Go on with the new state" (data-model.md, "Row 11"; US5-10): a person
// confirms what is on the screen, so nothing may come only after it. This goes over the changes, not over the sentences: in
// each modal, and after each refusal that leads there, each part of the details is changed alone, and some of them together.
import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { startGallery } from '../support/gallery.mjs';
import * as dataHelpers from '../support/data.mjs';
import { DOCS_SITE, STARTER_KIT, WEBSHOP, approved, detail, preview, projects, proposal, read, version, view } from '../support/data.mjs';

// The base of this phase does not have these helpers. They are looked up when a test uses them, not while the file loads.
const playAll = async (scripts) => (await import('../support/screen.mjs')).playAll(gallery, scripts);
const [refused, ruleDetail] = ['refused', 'ruleDetail'].map((name) => (...of) => dataHelpers[name](...of));

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

// ---- what can change ----

const YES = { by: 'Ada', at: '2026-12-04T09:00:00Z' };
const LINK = { kind: 'see', rule: 'r-new', version: 'v-new', part: null };
/** Another value for each field of a version. */
const FIELDS = {
  text: () => 'Another text.',
  reason: () => 'Another reason.',
  priority: () => 'P0',
  project: () => ({ ...STARTER_KIT }),
  'project, now all': () => null,
  kinds: () => ['text'],
  paths: () => ['docs/'],
  source: () => 'Another source',
  links: () => [LINK],
  appliesToPublicProject: (old) => !old,
  publicApproval: () => YES,
};
const with_ = (of, field) => of && { ...of, [field.split(',')[0]]: FIELDS[field](of[field.split(',')[0]]) };

const another = (id, over = {}) => approved({ id, rule: `r-${id}`, text: `The rule ${id}.`, ...over });
const ENDS = { id: 'v-ends', version: another('v-ends'), waiting: { id: 'v-ends-2', version: version({ id: 'v-ends-2', rule: 'r-v-ends', text: 'It waits there.' }) } };
const AGAINST = { link: { ...LINK, kind: 'against' }, other: another('v-against') };
const PARTLY = { part: 'Part one', other: another('v-partly') };

/** The changes of the details of a waiting rule, by name. */
function ofProposal({ inForce }) {
  const fields = Object.keys(FIELDS);
  return {
    ...Object.fromEntries(fields.filter((each) => each !== 'publicApproval').map((each) => [`its ${each}`, (c) => ({ ...c, version: with_(c.version, each) })])),
    ...(inForce === null
      ? { 'a version counts now': (c) => ({ ...c, inForce: approved({ id: 'v-now', rule: c.version.rule, text: 'It counts now.' }) }) }
      : {
          ...Object.fromEntries(fields.map((each) => [`the version that counts: ${each}`, (c) => ({ ...c, inForce: with_(c.inForce, each) })])),
          'the version that counts is another one': (c) => ({ ...c, inForce: { ...c.inForce, id: 'v-now', number: 9 } }),
          'no version counts': (c) => ({ ...c, inForce: null }),
        }),
    'nothing of it': (c) => c,
    'it ends nothing': (c) => ({ ...c, ends: [] }),
    'it ends one more': (c) => ({ ...c, ends: [...c.ends, { id: 'v-more', version: another('v-more', { publicApproval: YES, appliesToPublicProject: true }), waiting: null }] }),
    'it ends another one': (c) => ({ ...c, ends: [{ id: 'v-more', version: another('v-more'), waiting: null }] }),
    ...Object.fromEntries(['text', 'reason', 'publicApproval'].map((each) => [`what it ends: ${each}`, (c) => ({ ...c, ends: c.ends.map((end) => ({ ...end, version: with_(end.version, each) })) })])),
    'what it ends: nothing waits there': (c) => ({ ...c, ends: c.ends.map((end) => ({ ...end, waiting: null })) }),
    'it goes against nothing': (c) => ({ ...c, clashes: [] }),
    'it goes against one more': (c) => ({ ...c, clashes: [...c.clashes, { ...AGAINST, other: another('v-more') }] }),
    'what it goes against: text': (c) => ({ ...c, clashes: c.clashes.map((each) => ({ ...each, other: with_(each.other, 'text') })) }),
    'what it goes against does not count': (c) => ({ ...c, clashes: c.clashes.map((each) => ({ ...each, other: { ...each.other, state: 'stopped' } })) }),
    'it replaces no part': (c) => ({ ...c, partly: [] }),
    'it replaces another part': (c) => ({ ...c, partly: c.partly.map((each) => ({ ...each, part: 'Part two' })) }),
  };
}
const waitsNow = (c) => ({ id: 'v-waits-2', version: { ...c.waiting.version, id: 'v-waits-2', text: 'It waits now.' } });
const OF_RULE = {
  ...Object.fromEntries(Object.keys(FIELDS).map((each) => [`its ${each}`, (c) => ({ ...c, version: with_(c.version, each) })])),
  'nothing waits': (c) => ({ ...c, waiting: null }),
  'another version waits': (c) => ({ ...c, waiting: waitsNow(c) }),
  'the version that waits: text': (c) => ({ ...c, waiting: { ...c.waiting, version: with_(c.waiting.version, 'text') } }),
  'the version that waits: reason': (c) => ({ ...c, waiting: { ...c.waiting, version: with_(c.waiting.version, 'reason') } }),
};
/** What changes together with these: another part, the flag or the name of the project, the public preview, or the lists. */
const PAIRS = {
  'nothing of it': ['preview'],
  'no version counts': ['its source', 'its reason', 'it ends one more', 'flag', 'name'],
  'its source': ['what it ends: publicApproval', 'the version that counts: publicApproval', 'nothing waits', 'flag', 'name', 'preview'],
  'nothing waits': ['list', 'its reason'],
  'another version waits': ['list'],
  'it ends one more': ['flag', 'its reason'],
};

// ---- the modals, and how row 11 is reached ----

/** `where`: F, P, R, U or Q; `of`: the item; `content`: its details. */
function places() {
  const all = [];
  for (const project of [WEBSHOP, DOCS_SITE, null]) {
    const own = { project: project && { ...project }, appliesToPublicProject: project === null || project.public };
    const name = project?.name ?? 'all projects';
    for (const isChange of [true, false]) {
      const of = version({ ...own, links: [] });
      const content = { version: of, inForce: isChange ? approved({ ...own, id: 'v-before', rule: of.rule, text: 'It counts.' }) : null, ends: [ENDS], clashes: [AGAINST], partly: [PARTLY] };
      for (const where of ['F', 'P']) all.push({ name: `${where}, a ${isChange ? 'change' : 'new rule'} for ${name}`, where, kind: 'proposal', of, content, changes: ofProposal(content) });
    }
    const of = approved(own);
    const content = { version: of, waiting: { id: 'v-waits', version: version({ id: 'v-waits', rule: of.rule, number: 2, text: 'It waits here.' }) } };
    for (const where of ['F', 'R', ...(own.appliesToPublicProject ? ['U'] : [])]) all.push({ name: `${where}, an approved rule for ${name}`, where, kind: 'rule', of, content, changes: OF_RULE });
  }
  return all;
}

const GO_ON = 'Go on with the new state';
const NEXT = 'v-next';
/** The presses that send something, by the modal. */
const SENDS = { F: ['Save and approve'], P: ['Approve'], R: ['Stop this rule', 'Stop this rule'], U: ['Give it to public projects'] };
const ACTIONS = { F: 'save', P: 'approve', R: 'stop', U: 'give-to-public', Q: 'answer' };
const REFUSALS = {
  F: [null, { is: 'no-proof' }, ...['reach', 'separate-yes', 'replaced-not-in-force', 'newer-version'].map((why) => refused(why))],
  P: [null, { is: 'no-proof' }, ...['reach', 'separate-yes', 'replaced-not-in-force', 'newer-version'].map((why) => refused(why))],
  R: [null, { is: 'no-proof' }, refused('newer-version')],
  U: [null, { is: 'no-proof' }, refused('newer-version')],
};
const whyOf = (outcome) => outcome?.refusal?.why ?? outcome?.is ?? 'no answer before';

/** One case: the steps to the modal as it was, to row 11, and past it. Null if this changes nothing. */
function caseOf({ name, where, kind, of, content, changes }, outcome, changed, together) {
  const isNewer = outcome?.refusal?.why === 'newer-version';
  const details = (id, c, order) => (kind === 'proposal' ? detail : ruleDetail)({ ...of, id }, order, { ...c, version: { ...c.version, id } });
  const waiting = kind === 'rule' ? [proposal(content.waiting.version)] : [];
  const base = view({
    proposals: read([...(kind === 'proposal' ? [proposal(of)] : []), ...waiting]),
    rules: read(kind === 'rule' ? [of] : []),
    details: [details(of.id, content, 5)],
    previews: [preview(of, 6)],
  });
  const now = (changes[together] ?? ((c) => c))(changes[changed](content));
  if (JSON.stringify(now) === JSON.stringify(content) && together !== 'preview') return null;
  const subject = where === 'F' ? { kind: 'form', rule: of.rule } : { kind, id: of.id };
  const answered = outcome === null ? {} : { results: [{ subject, action: ACTIONS[where], order: 9, outcome: isNewer ? refused('newer-version', { next: { kind, id: NEXT } }) : outcome }] };
  const own = of.project?.id;
  const then = {
    ...base,
    ...answered,
    details: [...(isNewer ? base.details : []), details(isNewer ? NEXT : of.id, now, 10)],
    previews: together === 'preview' ? [preview({ ...now.version, id: isNewer ? NEXT : of.id, text: 'Another preview.' }, 11)] : isNewer ? [preview({ ...of, id: NEXT }, 11)] : base.previews,
    ...(together === 'list' ? { proposals: read([]) } : {}),
    ...(together === 'flag' ? { projects: projects({ [own]: own !== DOCS_SITE.id }) } : {}),
    ...(together === 'name' ? { projects: projects().map((each) => (each.id === own ? { ...each, name: 'another-name' } : each)) } : {}),
  };
  return {
    name: `${name}; ${whyOf(outcome)}; ${changed}${together === undefined ? '' : `, ${together}`}`,
    steps: [
      { data: { status: 'ready', view: base } },
      ...(kind === 'rule' ? [{ tab: 'rules' }] : []),
      { tile: of.id },
      ...(where === 'F' ? [{ press: kind === 'rule' ? 'Change' : 'Change the text' }] : where === 'U' ? [{ press: 'Give it to public projects' }] : []),
      { look: 'words' },
      ...(outcome === null ? [] : SENDS[where].map((press) => ({ press }))),
      ...(outcome === null ? [] : [{ data: { view: { ...base, ...answered } } }]),
      { data: { view: then }, look: 'words' },
    ],
  };
}

/**
 * While the refusal decides, nothing says who does not get the newer version yet (data-model.md, "What was read about public
 * projects stays known"): only after "Go on" that is known to be so. to-come.test.mjs has the test.
 */
const YET = ['The project is public, so it does not get this rule yet.', 'Public projects: Do not get it yet'];
const isYet = (name) => (each) => /^[RU], .*; newer-version;/.test(name) && YET.includes(each);
/** While any result stands nothing says it either. That is no change of the rule, unless the change is about that yes. */
const isSilent = (name) => (each) => /^R, /.test(name) && !name.includes('no answer before') && !/; its (appliesToPublicProject|publicApproval)/.test(name) && YET.includes(each);
/** The newer version opens as an approved rule, not as the question about public projects. */
const isAnotherModal = (name) => /^U, .*; newer-version;/.test(name);
const NOT_SHOWN = 'The change is in details that are not shown here';
const without = (all, other) => {
  const rest = [...other];
  return all.filter((each) => {
    const at = rest.indexOf(each);
    if (at >= 0) rest.splice(at, 1);
    return at < 0;
  });
};

/** Plays the cases past row 11, where they get there, and asks the two questions. */
async function assertShown(cases) {
  const seen = await playAll(cases.map(({ steps }) => [...steps, { press: GO_ON, may: true, look: 'words' }]));
  const there = cases.filter((_, index) => seen[index].length === 3);
  const past = seen.filter((each) => each.length === 3);
  const wrong = [];
  for (const [index, [was, now, then]] of past.entries()) {
    const say = (what, all) => wrong.push(`${there[index].name}: ${what}: ${JSON.stringify(all)}`);
    const [late, gone] = [without(then.content, now.content).filter((each) => !isYet(there[index].name)(each)), without(now.content, then.content)];
    if (late.length > 0) say('only after "Go on"', late);
    if (gone.length > 0) say('not any more after "Go on"', gone);
    // The last result has a box of its own there.
    const box = now.rows.filter(({ row }) => row === '11').map(({ says }) => says).join(' ');
    const { name } = there[index];
    const differs = [...without(now.content, was.content), ...without(was.content, now.content)].filter((each) => !isSilent(name)(each));
    if (box.includes(NOT_SHOWN) && differs.length > 0 && !isAnotherModal(name)) say('it says that the change is not shown, and this is another one', differs);
  }
  assert.deepEqual(wrong, []);
  return there.length;
}

const SHARE = ['no-proof', 'reach'];
const HAS_PAIRS = ['no answer before', 'separate-yes', 'replaced-not-in-force'];
/**
 * Each change is there after each refusal; the rule and the place take turns, because a refusal says the same of each of
 * them. Without a public project `separate-yes` cannot come. The pairs are there without a refusal, and after those with words
 * or parts of their own. `no-proof` and `reach` have none, so in F and P they share the changes.
 */
function casesOf(where, outcome, turn) {
  const why = whyOf(outcome);
  const all = places().filter((each) => each.where === where && (why !== 'separate-yes' || each.of.project?.public === true));
  const isMine = (_, index) => !SHARE.includes(why) || !['F', 'P'].includes(where) || index % 2 === SHARE.indexOf(why);
  const names = [...new Set(all.flatMap(({ changes }) => Object.keys(changes)))].filter(isMine);
  return names.flatMap((changed, index) => {
    const has = all.filter(({ changes }) => changed in changes);
    return [undefined, ...(HAS_PAIRS.includes(why) ? (PAIRS[changed] ?? []) : [])].flatMap((together, at) => {
      // Another turn if nothing changes there.
      const isKnown = (place) => together === undefined || together in place.changes || (together === 'list' ? place.kind === 'rule' : ['flag', 'name'].includes(together) && place.of.project !== null || (together === 'preview' && place.where === 'P' && place.of.project?.public === true));
      for (let more = 0; more < has.length; more += 1) {
        const place = has[(turn + index + at + more) % has.length];
        const found = isKnown(place) ? caseOf(place, outcome, changed, together) : null;
        if (found !== null) return [found];
      }
      return [];
    });
  });
}

// Three pages at a time (plan D10).
describe('what is there after "Go on" was there before it', { concurrency: 3 }, () => {
  for (const where of ['F', 'P', 'R', 'U']) {
    for (const [turn, outcome] of REFUSALS[where].entries()) {
      test(`${where}, ${whyOf(outcome)}: whatever changed, and "not shown here" is said only if nothing else is another one`, async () => {
        const cases = casesOf(where, outcome, turn);
        const number = await assertShown(cases);
        // In U some changes end the question.
        assert.ok(number >= (where === 'U' ? cases.length / 2 : cases.length), `${number} of ${cases.length} cases come to row 11`);
      });
    }
  }
});

test('Q: whatever changed in the question', async () => {
  const { question, questionDetail, summary } = await import('../support/questions.mjs');
  const of = question({ earlierText: 'The text before.' });
  const base = view({ questions: read([summary(of)]), details: [questionDetail(of, 5)] });
  const CHANGES = { seen: 's-9', title: 'Another title', file: 'another.md', revision: 'abc1234', decisions: [7], reasons: [], since: '2026-12-01T09:00:00Z', text: 'Another record.', earlierText: null, number: 99 };
  const cases = [null, refused('record-changed')].flatMap((outcome) =>
    Object.entries(CHANGES).map(([field, value]) => {
      const then = { ...base, details: [questionDetail({ ...of, [field]: value }, 10)], results: outcome === null ? [] : [{ subject: { kind: 'question', id: of.id }, action: 'answer', order: 9, outcome }] };
      return {
        name: `Q; ${whyOf(outcome)}; ${field}`,
        steps: [{ data: { status: 'ready', view: base } }, { tab: 'questions' }, { tile: of.id, look: 'words' }, ...(outcome === null ? [] : [{ press: 'Yes, it is decided' }]), { data: { view: then }, look: 'words' }],
      };
    }),
  );
  assert.equal(await assertShown(cases), cases.length, 'every case comes to row 11');
});
