// The form without a browser (US5, FR-021 to FR-023; data-model.md "Drafts", "The public statement", "What public projects
// lose"): what a draft holds, what a save says, and what the form checks itself.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { DOCS_SITE, PUBLIC_YES, STARTER_KIT, WEBSHOP, approved, forDocs, projects, publicVersion, version } from '../support/data.mjs';

// The base of this phase does not have the form. It is looked up when a test uses it, not while the file loads.
const FORMS = new URL('../support/forms.mjs', import.meta.url);
const { form } = existsSync(FORMS) ? await import(FORMS.href) : {};
const the = (name, ...of) => {
  assert.equal(typeof form?.[name], 'function', `src/logic/form.ts has ${name}()`);
  return form[name](...of);
};
const newDraft = (all = projects()) => the('newDraft', all);
const draftOf = (of, seen = null) => the('draftOf', of, seen);
const edited = (draft, field, value) => the('edited', draft, field, value);
const contentOf = (draft) => the('contentOf', draft);

const LINK = { kind: 'needs', rule: 'r-other', version: 'v-other', part: 'one part' };
const contentIn = ({ text, reason, priority, project, kinds, paths, source, links }) => ({ text, reason, priority, project: project?.id ?? null, kinds, paths, source, links });
const [webshop, docs, starter] = projects();
const HIDDEN = '\u200B';

// ---- the draft and the complete rule ----

test('a new rule: nothing is written, for the first project, with normal priority, and it belongs to no version', () => {
  const draft = newDraft();
  assert.deepEqual(contentOf(draft), { text: '', reason: '', priority: 'P2', project: WEBSHOP.id, kinds: [], paths: [], source: null, links: [] });
  assert.deepEqual([draft.seenVersion, draft.withoutStatement, draft.charactersSeen, draft.edited], [null, false, false, []]);
  assert.equal(contentOf(newDraft([])).project, null, 'without a project it is for all');
});

test('a change begins with everything that the version has, and the save holds the complete rule', () => {
  const rules = [
    version({ links: [LINK], kinds: ['code', 'text'], paths: ['src/', 'docs/'], priority: 'P0' }),
    approved({ links: [LINK, { ...LINK, part: null }], priority: 'P1', source: null }),
    forDocs({ kinds: [], paths: [] }),
  ];
  for (const of of rules) {
    const draft = draftOf(of, 'v-seen');
    assert.deepEqual(contentOf(draft), contentIn(of), of.id);
    assert.equal(draft.seenVersion, 'v-seen');
  }
});

test('an edit changes its field alone; the source and the links stay as they are (US5-4)', () => {
  const of = version({ links: [LINK] });
  for (const [field, value, wanted] of [
    ['text', 'Another text.', 'Another text.'],
    ['reason', 'Another reason.', 'Another reason.'],
    ['priority', 'P0', 'P0'],
    ['project', DOCS_SITE.id, DOCS_SITE.id],
    ['project', null, null],
    ['paths', 'lib/', ['lib/']],
  ]) {
    const before = draftOf(of);
    const draft = edited(before, field, value);
    assert.deepEqual(contentOf(draft), { ...contentIn(of), [field]: wanted }, field);
    assert.deepEqual(draft.edited, [field]);
    assert.deepEqual(contentOf(before), contentIn(of), 'the draft before it is not changed');
  }
});

test('the text of a rule is taken as it is: markup, spaces at its ends and line breaks', () => {
  const text = '  <b>x</b>\n\n[a](b)   \n';
  assert.equal(contentOf(edited(newDraft(), 'text', text)).text, text);
});

test('as a new rule: the words, the project and the priority, but no source, no links and no version before it', () => {
  const of = version({ links: [LINK], kinds: ['code'], paths: ['src/'], priority: 'P0' });
  const wanted = { ...contentIn(of), source: null, links: [] };
  const changed = edited(draftOf(of, 'v-seen'), 'text', 'What was written.');
  for (const [draft, content] of [[the('asNewRule', of), wanted], [the('asNewRule', changed), { ...wanted, text: 'What was written.' }]]) {
    assert.deepEqual(contentOf(draft), content);
    assert.deepEqual([draft.seenVersion, draft.withoutStatement, draft.charactersSeen], [null, false, false]);
  }
});

// ---- kinds and files ----

test('files, and the kinds of a rule for all projects, are written one per line; empty lines are none', () => {
  const draft = edited(edited(edited(newDraft(), 'project', null), 'kinds', 'code\n\nrelease notes\n'), 'paths', '\nsrc/a b.ts\n  \ndocs/');
  assert.deepEqual([contentOf(draft).kinds, contentOf(draft).paths], [['code', 'release notes'], ['src/a b.ts', 'docs/']]);
  assert.deepEqual([contentOf(edited(draft, 'kinds', '')).kinds, contentOf(edited(draft, 'paths', '\n')).paths], [[], []]);
});

test('what is being written stays as it is, also a line that is still empty', () => {
  const draft = edited(newDraft(), 'paths', 'src/\n');
  assert.equal(draft.paths.join('\n'), 'src/\n');
});

test('a kind is switched on and off, and two switches in a row are two', () => {
  const start = draftOf(version({ kinds: ['code'] }));
  const kinds = (draft) => contentOf(draft).kinds;
  const on = the('withKind', start, 'text');
  assert.deepEqual([kinds(on), kinds(the('withKind', on, 'text')), kinds(the('withKind', start, 'code'))], [['code', 'text'], ['code'], []]);
  assert.deepEqual([on.edited, on.charactersSeen], [['kinds'], false]);
});

test('chosen kinds that the project does not have stay, and are named, also after another project is chosen (FR-021)', () => {
  const only = { ...docs, kinds: ['text'] };
  const draft = edited(draftOf(version({ kinds: ['code', 'text', 'music'] })), 'project', DOCS_SITE.id);
  assert.deepEqual(contentOf(draft).kinds, ['code', 'text', 'music']);
  assert.deepEqual(the('unfitKinds', draft, only), ['code', 'music']);
  assert.deepEqual(the('unfitKinds', draft, webshop), ['music']);
  assert.deepEqual(the('unfitKinds', the('withKind', draft, 'code'), only), ['music']);
  assert.deepEqual(the('unfitKinds', edited(draft, 'project', null), null), [], 'for all projects they are written freely');
});

// ---- what the form checks itself ----

test('an empty text and an empty reason are named; white space alone is empty', () => {
  const full = draftOf(version());
  for (const [text, reason, wanted] of [
    ['', '', ['text', 'reason']],
    ['A rule.', '', ['reason']],
    ['', 'Because.', ['text']],
    [' \n\t', 'Because.', ['text']],
    ['A rule.', 'Because.', []],
  ]) {
    assert.deepEqual(the('emptyFields', edited(edited(full, 'text', text), 'reason', reason)), wanted, JSON.stringify([text, reason]));
  }
});

test('a hidden character in any field that is saved is found, also in a source or a link that is kept (US5-7)', () => {
  for (const [field, over] of [
    ['text', { text: `One${HIDDEN}two.` }],
    ['reason', { reason: `One${HIDDEN}two.` }],
    ['source', { source: `notes${HIDDEN}` }],
    ['kinds', { kinds: ['code', `te${HIDDEN}xt`] }],
    ['paths', { paths: [`src${HIDDEN}/`] }],
    ...['kind', 'rule', 'version', 'part'].map((part) => ['links', { links: [LINK, { ...LINK, [part]: `x${HIDDEN}` }] }]),
  ]) {
    assert.deepEqual(the('hiddenInDraft', draftOf(version(over))), [field], JSON.stringify(over));
  }
  assert.deepEqual(the('hiddenInDraft', draftOf(version({ text: `a${HIDDEN}`, reason: `b${HIDDEN}` }))), ['text', 'reason']);
  assert.deepEqual(the('hiddenInDraft', draftOf(version({ text: 'Three   spaces, a\ttab and\na line.' }))), [], 'what gets a mark without a warning is no reason to ask');
});

test('every edit starts the check for hidden characters again, also a kind', () => {
  const seen = { ...draftOf(version({ text: `a${HIDDEN}` })), charactersSeen: true };
  for (const [field, value] of [['text', 'b'], ['reason', 'b'], ['priority', 'P0'], ['project', null], ['kinds', 'x'], ['paths', 'x']]) assert.equal(edited(seen, field, value).charactersSeen, false, field);
  assert.equal(the('withKind', seen, 'code').charactersSeen, false);
});

// ---- carriage returns (D6) ----

test('a carriage return stays until its own field is edited, character for character', () => {
  const of = version({ text: 'One.\rTwo.', reason: 'First.\r\nSecond.\nThird.', paths: ['a\rb'], kinds: ['co\rde'] });
  const start = draftOf(of);
  assert.deepEqual(the('returnsIn', start).sort(), ['kinds', 'paths', 'reason', 'text']);
  const urgent = edited(start, 'priority', 'P0');
  assert.deepEqual(contentOf(urgent), { ...contentIn(of), priority: 'P0' });
  const written = edited(urgent, 'text', 'One.\nTwo!');
  assert.deepEqual([contentOf(written).text, contentOf(written).reason], ['One.\nTwo!', of.reason]);
  assert.deepEqual(the('returnsIn', written).sort(), ['kinds', 'paths', 'reason']);
  assert.deepEqual(the('returnsIn', draftOf(version({ reason: 'One.\nTwo.' }))), []);
});

// ---- the public statement (FR-014) ----

for (const [what, wanted, of, over = {}] of [
  ['one public project and no version in force', true, publicVersion()],
  ['the version in force is for the same project', true, publicVersion(), { inForce: forDocs() }],
  ['the version in force is for another project', false, publicVersion(), { inForce: forDocs({ project: { ...STARTER_KIT } }) }],
  ['the version in force is for all projects', false, publicVersion(), { inForce: forDocs({ project: null }) }],
  ['the rule has a link', false, publicVersion({ links: [LINK] })],
  ['the rule is for all projects', false, publicVersion({ project: null }), { project: null }],
  ['the project is private', false, version(), { project: webshop }],
  ['the project was public and is private now', false, publicVersion(), { project: { ...docs, public: false } }],
  ['the project is not in the list any more', false, publicVersion(), { project: null }],
  ['the person chose "without the public project"', false, publicVersion(), { draft: { withoutStatement: true } }],
]) {
  test(`${wanted ? 'saving carries' : 'saving does not carry'} the public statement: ${what}`, () => {
    const { inForce = null, project = docs, draft = {} } = over;
    assert.equal(the('savesStatement', draftOf(publicVersion()), null, docs), true, 'the plain case carries it');
    assert.equal(the('savesStatement', { ...draftOf(of), ...draft }, inForce, project), wanted);
  });
}

// ---- what public projects lose by saving (FR-040) ----

const gets = (id, project) => approved({ id, rule: id, project, appliesToPublicProject: true, publicApproval: PUBLIC_YES });
const ending = (of) => ({ id: of.id, version: of, waiting: null });
const FOR = { all: gets('v-all', null), other: gets('v-other', { ...STARTER_KIT }), same: gets('v-same', { ...DOCS_SITE }) };
const ENDS = [ending(FOR.all), ending(FOR.other), ending(FOR.same)];
const lost = (draft, inForce, ends, project) => the('lostBySaving', draft, inForce, ends, project).map(({ id }) => id);

test('what public projects lose by saving: with the statement not what is only for this project, without it all', () => {
  const own = draftOf(publicVersion());
  const now = gets('v-now', { ...DOCS_SITE });
  assert.deepEqual(lost(own, now, ENDS, docs), ['v-all', 'v-other'], 'with the statement');
  assert.deepEqual(lost({ ...own, withoutStatement: true }, now, ENDS, docs), ['v-now', 'v-all', 'v-other', 'v-same'], 'without it');
  assert.deepEqual(lost(draftOf(publicVersion({ links: [LINK] })), now, ENDS, docs), ['v-now', 'v-all', 'v-other', 'v-same'], 'with a link');
  assert.deepEqual(lost(own, now, ENDS, { ...docs, public: false }), ['v-all', 'v-other'], 'the project is private');
  assert.deepEqual(lost(own, now, ENDS, null), ['v-now', 'v-all', 'v-other', 'v-same'], 'the project is not known');
});

test('a rule for all projects is changed to one private project: public projects lose it, by what is chosen now', () => {
  const forEveryone = gets('v-now', null);
  const draft = draftOf(forEveryone, forEveryone.id);
  assert.deepEqual(lost(draft, forEveryone, [], null), ['v-now']);
  assert.deepEqual(lost(edited(draft, 'project', WEBSHOP.id), forEveryone, [], webshop), ['v-now']);
  assert.deepEqual(lost(edited(draft, 'project', STARTER_KIT.id), forEveryone, [ending(FOR.other)], starter), ['v-now', 'v-other'], 'saving carries no statement: the version in force is for all');
});

test('nothing is lost that public projects do not get today', () => {
  const never = [approved({ id: 'v-1' }), forDocs({ id: 'v-2' }), approved({ id: 'v-3', publicApproval: PUBLIC_YES })];
  assert.deepEqual(lost({ ...draftOf(publicVersion()), withoutStatement: true }, FOR.all, never.map(ending), docs), ['v-all']);
});

test('whether a select could cut off a name goes by its letters, not by their number: in doubt it could', () => {
  const fits = ['', 'webshop', 'docs-site (public)', 'starter-kit (public)', 'Normal (P2)', 'High (P0), given first', 'o'.repeat(18), 'W'.repeat(11), '\u6587'.repeat(9)];
  const not = ['o'.repeat(19), 'W'.repeat(12), 'm'.repeat(12), 'DOCUMENTATION (public)', 'HOMEMADE-DOCS (public)', '+'.repeat(15), '\u6587'.repeat(10), '\u{1F600}'.repeat(10)];
  for (const name of fits) assert.equal(the('mayNotFit', name), false, name);
  for (const name of not) assert.equal(the('mayNotFit', name), true, name);
});
