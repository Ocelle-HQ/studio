// The step function for the form (US5, FR-014, FR-015, FR-020 to FR-023, FR-036 to FR-038; data-model.md, the column F): the
// ways into it, one exact save, everything that can come back, and what stays of what was written. At the end the screen runs
// beside a model that is made from the text of data-model.md.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { DOCS_SITE, PUBLIC_YES, WEBSHOP, approved, detail, forDocs, preview, projects, proposal, publicVersion, read, refused, result, ruleDetail, version, view } from '../support/data.mjs';
import { dice } from '../support/session.mjs';

// The base of this phase does not have the form. Its helpers are looked up when a test uses them, not while the file loads.
const FORMS = new URL('../support/forms.mjs', import.meta.url);
const forms = existsSync(FORMS) ? await import(FORMS.href) : {};
const the = (name) => (...of) => {
  assert.equal(typeof forms[name], 'function', `test/support/forms.mjs has ${name}()`);
  return forms[name](...of);
};
const [formScreen, assertForm, saveResult, SAVE, runForm] = ['formScreen', 'assertForm', 'saveResult', 'SAVE', 'runForm'].map(the);

const START = { is: 'start-line' };
const TAB = { is: 'selected-tab' };
const FIELD = (field) => ({ is: 'field', field });
const TILE = ({ id }, kind = 'proposal') => ({ is: 'tile', subject: { kind, id } });
const OPEN = ({ id }, kind = 'proposal') => ({ name: 'studio-rules-open-item', detail: { kind, id } });
const CHECK = (rule) => ({ name: 'studio-rule-check-save', detail: { rule } });
const HIDDEN = '\u200B';
const LINK = { kind: 'needs', rule: 'r-other', version: 'v-other', part: 'one part' };

const plain = version();
const other = version({ id: 'v-sort-1', rule: 'r-sort', text: 'Always give .sort() a compare function.' });
const inForce = approved({ id: 'v-tests-0', rule: plain.rule, number: 1 });
const rule = approved();
const contentIn = ({ text, reason, priority, project, kinds, paths, source, links }) => ({ text, reason, priority, project: project?.id ?? null, kinds, paths, source, links });
const [WORDS, REASON] = ['Run the tests before you ask for a review.', 'A review of code that fails its tests costs time.'];
const NEW = { text: WORDS, reason: REASON, priority: 'P2', project: WEBSHOP.id, kinds: [], paths: [], source: null, links: [] };
const YES = { yes: true, by: 'Eve', at: '2026-12-30T09:40:00Z' };
const STORED = (over = {}) => ({ is: 'stored', version: approved({ id: 'v-saved', rule: 'r-saved', text: WORDS, project: { ...WEBSHOP }, ...over }) });

/** A new rule with its words; `project` null is for all projects. */
function writing({ project = WEBSHOP.id, more = {} } = {}) {
  const it = formScreen(view({ proposals: read([proposal(plain), proposal(other)]), rules: read([rule]), ...more }));
  it.write('new');
  it.edit('text', WORDS);
  it.edit('reason', REASON);
  if (project !== WEBSHOP.id) it.edit('project', project);
  assert.deepEqual(it.taken(), []);
  return it;
}
/** The open modal of a waiting or an approved rule, with details 5. */
function reading(of = plain, content = {}, more = {}) {
  const isRule = of.state === 'in-force';
  const it = formScreen(view(isRule ? { rules: read([of]), ...more } : { proposals: read([proposal(of), proposal(other)]), ...more }));
  it.tab(isRule ? 'rules' : 'proposals');
  it.open(of, isRule ? 'rule' : 'proposal');
  it.supply({ details: [(isRule ? ruleDetail : detail)(of, 5, content)] });
  it.taken();
  return it;
}
/** The form with a change to that rule. */
function changing(...of) {
  const it = reading(...of);
  assert.equal(it.canChange(), true, 'the rule can be changed');
  it.write('change');
  return it;
}
/** The form after its save, with this result 9; `isClosed`: it was closed before the result came. */
function saved(it, outcome, { isClosed = false, order = 9 } = {}) {
  it.press('save');
  assert.equal(it.taken().filter(({ name }) => name === 'studio-rule-save').length, 1, 'the save is sent');
  const { rule: about } = it.session.modal;
  if (isClosed) it.close();
  if (outcome !== null) it.supply({ results: [saveResult(about, order, outcome)] });
  return it;
}

// ---- the ways into the form ----

test('"Add a rule" opens the empty form with the focus on the text, and sends nothing', () => {
  const it = formScreen();
  it.write('new');
  assert.deepEqual([it.session.modal, it.focus, it.taken()], [{ is: 'form', rule: null, step: 'write' }, FIELD('text'), []]);
  assert.equal(it.draft().text, '');
  assertForm(it, 15, ['save']);
});

test('"Add a rule" does nothing while another modal is open, or while the screen shows no tabs', () => {
  const open = reading();
  const before = open.session.modal;
  open.write('new');
  assert.deepEqual([open.session.modal, open.taken()], [before, []]);
  for (const status of ['offline', 'signed-out', 'loading', 'error']) {
    const it = formScreen(view(), status);
    it.write('new');
    assert.deepEqual([it.session.modal, it.taken()], [null, []], status);
  }
  const it = formScreen();
  it.write('new');
  assert.equal(it.session.modal?.is, 'form', 'with the tabs it opens');
});

for (const [what, of, content, seen] of [
  ['a waiting rule without a version in force', plain, {}, null],
  ['a waiting rule with one', plain, { inForce }, inForce.id],
  ['an approved rule', rule, {}, rule.id],
  ['an approved rule for which a version waits', rule, { waiting: { id: plain.id, version: plain } }, rule.id],
]) {
  test(`changing ${what}: the save names the rule, the version in force that was seen, and the details that were shown (US5-2, US5-3)`, () => {
    const it = changing(of, content);
    assert.deepEqual([it.session.modal, it.focus, it.taken()], [{ is: 'form', rule: of.rule, step: 'write' }, FIELD('text'), []]);
    it.edit('text', WORDS);
    it.press('save');
    it.press('save');
    assert.deepEqual(it.taken(), [SAVE({ rule: of.rule, seenVersion: seen, order: 5, ...contentIn(of), text: WORDS })]);
    assertForm(it, 1, []);
    assert.deepEqual(it.focus, null, 'the last press did nothing');
  });
}

test('a change is offered in row 15 of a waiting and of an approved rule, and in no other row', () => {
  const missing = { id: 'v-x', version: null };
  for (const [what, it] of [
    ['row 13', reading(plain, { ends: [{ ...missing, waiting: null }] })],
    ['row 13 of an approved rule', reading(rule, { waiting: missing })],
    ['row 12', reading(version({ state: 'paused' }))],
    ['row 10', reading(plain, 'unread')],
    ['row 9', reading(plain, 'reading')],
    ['row 8', reading(plain, 'gone')],
    ['row 14', reading(publicVersion())],
  ]) {
    assert.equal(it.canChange(), false, what);
    it.write('change');
    assert.equal(it.session.modal?.is, 'item', `${what}: nothing opens`);
  }
  for (const of of [plain, rule]) {
    const it = reading(of);
    assert.equal(it.canChange(), true);
    it.press(of === plain ? 'reject' : 'stop');
    assert.equal(it.canChange(), false, 'not in the confirmation');
  }
});

test('after a refusal a change is offered only if it can help (FR-020)', () => {
  for (const [why, can] of [['reach', true], ['separate-yes', true], ['wait', true], ['something-else', true], ['replaced-not-in-force', false], ['rule-ended', false]]) {
    const it = reading();
    it.press('approve');
    it.supply({ results: [result(plain, 'approve', 9, refused(why, why === 'wait' ? { seconds: 30 } : {}))] });
    assert.equal(it.canChange(), can, why);
  }
});

test('it counts in fewer places than the rule it replaces: "Change the text" opens where it counts', () => {
  const it = reading();
  it.press('approve');
  it.supply({ results: [result(plain, 'approve', 9, refused('reach'))] });
  it.write('change');
  assert.deepEqual([it.session.modal?.is, it.focus], ['form', FIELD('project')]);
});

test('"Write it as a new rule" opens a new rule with the words, without source and links, and sends nothing', () => {
  const own = version({ links: [LINK], kinds: ['code'], priority: 'P0' });
  const wanted = { ...contentIn(own), source: null, links: [] };
  const refusal = (it, of, action, why) => it.supply({ results: [result(of, action, 9, refused(why))] });
  const ended = reading(own);
  ended.press('approve');
  refusal(ended, own, 'approve', 'rule-ended');
  const replaced = reading(own);
  replaced.press('approve');
  refusal(replaced, own, 'approve', 'replaced-not-in-force');
  const stopped = reading(approved({ links: [LINK] }));
  stopped.press('stop');
  stopped.press('confirm-stop');
  refusal(stopped, rule, 'stop', 'rule-ended');
  for (const [it, content] of [[ended, wanted], [replaced, wanted], [stopped, { ...contentIn(rule), source: null, links: [] }]]) {
    it.taken();
    it.write('write-new');
    assert.deepEqual([it.session.modal, it.focus, it.taken()], [{ is: 'form', rule: null, step: 'write' }, FIELD('text'), []]);
    assertForm(it, 15, ['save']);
    it.press('save');
    assert.deepEqual(it.taken(), [SAVE(content)]);
  }
});

test('"Write it as a new rule" from the question about public projects', () => {
  const own = forDocs({ links: [LINK] });
  const it = reading(own, {}, { previews: [preview(own, 6)] });
  it.press('ask-public');
  it.press('give-to-public');
  it.supply({ results: [result(own, 'give-to-public', 9, refused('rule-ended'))] });
  it.write('write-new');
  assert.equal(it.session.modal?.is, 'form');
  assert.deepEqual([it.draft().text, it.draft().links, it.draft().source], [own.text, [], null]);
});

test('"Write it as a new rule" does nothing where it is not offered', () => {
  const it = reading();
  it.write('write-new');
  assert.equal(it.session.modal.is, 'item');
  it.write('change');
  const { modal } = it.session;
  it.write('write-new');
  it.write('new');
  it.write('change');
  assert.deepEqual([it.session.modal, modal.is], [modal, 'form']);
});

// ---- one save, with what is on the screen ----

test('a new rule is saved once, with the complete rule, and says that it is new (US5-1)', () => {
  const it = writing();
  it.edit('priority', 'P0');
  it.toggle('code');
  it.edit('paths', 'src/\n');
  it.press('save');
  it.press('save');
  assert.deepEqual(it.taken(), [SAVE({ ...NEW, priority: 'P0', kinds: ['code'], paths: ['src/'] })]);
  assertForm(it, 1, []);
});

test('the focus after a save: the start line', () => {
  const it = writing();
  it.press('save');
  assert.deepEqual(it.focus, START);
});

test('two switches of one kind in the same moment are two', () => {
  const it = writing();
  it.toggle('code');
  it.toggle('code');
  assert.deepEqual(it.draft().kinds, []);
  it.toggle('code');
  assert.deepEqual(it.draft().kinds, ['code']);
});

test('a kind that does not fit is switched off and goes: the next one, else the one before, else the project', () => {
  const it = changing(version({ kinds: ['music', 'dance', 'code'] }));
  it.supply({ projects: projects().map((each) => ({ ...each, kinds: [] })) });
  it.press('go-on');
  // None of the three is a kind of the project now; they are shown in the order of the rule.
  it.toggle('dance');
  assert.deepEqual(it.focus, { is: 'kind', kind: 'code' });
  it.toggle('code');
  assert.deepEqual(it.focus, { is: 'kind', kind: 'music' });
  it.toggle('music');
  assert.deepEqual([it.focus, it.draft(plain.rule).kinds], [FIELD('project'), []]);
});

test('a kind that the project has keeps the focus when it is switched', () => {
  const it = writing();
  it.toggle('code');
  assert.deepEqual([it.focus, it.draft().kinds], [null, ['code']]);
});

test('a save in the same moment as a change names what was on the screen', () => {
  const it = changing(plain, { inForce });
  const newer = approved({ id: 'v-tests-1b', rule: plain.rule });
  it.change({ details: [detail(plain, 8, { inForce: newer })] });
  it.press('save');
  assert.deepEqual(it.taken(), [SAVE({ rule: plain.rule, seenVersion: inForce.id, order: 5, ...contentIn(plain) })]);
});

for (const [what, over, wanted] of [
  ['one public project', { project: DOCS_SITE.id }, true],
  ['one private project', {}, false],
  ['all projects', { project: null }, false],
]) {
  test(`a new rule for ${what}: publicStatement is ${wanted} (US5-8)`, () => {
    const it = writing(over);
    it.press('save');
    assert.equal(it.taken()[0].detail.publicStatement, wanted);
  });
}

test('a change to a public project: the statement goes only with a version in force of the same project, and without links', () => {
  for (const [of, content, wanted] of [
    [forDocs(), {}, true],
    [forDocs({ links: [LINK] }), {}, false],
    [forDocs({ project: null }), {}, false],
    [plain, { inForce: forDocs({ rule: plain.rule }) }, true],
    [plain, { inForce }, false],
  ]) {
    const it = changing(of, content);
    it.edit('project', DOCS_SITE.id);
    it.press('save');
    assert.equal(it.taken()[0].detail.publicStatement, wanted, JSON.stringify([of.id, content.inForce?.project]));
  }
});

// ---- what the form checks itself ----

test('an empty text or reason: nothing is sent, it is named at its field, and the first one has the focus (US5-5)', () => {
  const it = formScreen();
  it.write('new');
  it.press('save');
  assert.deepEqual([it.taken(), it.focus, it.problems()], [[], FIELD('text'), ['reason: empty', 'text: empty']]);
  it.edit('text', WORDS);
  assert.deepEqual(it.problems(), ['reason: empty']);
  it.press('save');
  assert.deepEqual([it.taken(), it.focus], [[], FIELD('reason')]);
  it.edit('reason', REASON);
  assertForm(it, 15, ['save']);
  it.press('save');
  assert.deepEqual([it.taken(), it.problems()], [[SAVE(NEW)], []]);
});

test('a hidden character: it is shown first, and only "Save it anyway" sends; an edit starts the check again (US5-7)', () => {
  const it = writing();
  it.edit('text', `${WORDS}${HIDDEN}`);
  it.press('save');
  assert.deepEqual([it.taken(), it.session.modal.step, it.focus], [[], 'check-characters', START]);
  assertForm(it, 15, ['back', 'save-anyway']);
  it.press('back');
  assert.deepEqual([it.taken(), it.session.modal.step], [[], 'write']);
  it.press('save');
  it.press('save-anyway');
  it.press('save-anyway');
  assert.deepEqual(it.taken(), [SAVE({ ...NEW, text: `${WORDS}${HIDDEN}` })]);
  it.supply({ results: [saveResult(null, 9, refused('wait', { seconds: 30 }))] });
  it.press('save');
  assert.equal(it.taken().length, 1, 'it was seen, and nothing is new');
  it.supply({ results: [saveResult(null, 12, refused('wait', { seconds: 30 }))] });
  it.edit('reason', 'Another reason.');
  it.press('save');
  assert.deepEqual([it.taken(), it.session.modal.step], [[], 'check-characters']);
});

test('a hidden character in the source or in a link that is kept is shown before the save too', () => {
  for (const over of [{ source: `notes${HIDDEN}` }, { links: [{ ...LINK, part: `one${HIDDEN}part` }] }]) {
    const it = changing(version(over));
    it.press('save');
    assert.deepEqual([it.taken(), it.session.modal.step], [[], 'check-characters']);
  }
});

test('the check for hidden characters does not go past a change: nothing is saved before the person goes on', () => {
  const it = changing(version({ text: `a${HIDDEN}` }));
  it.press('save');
  it.supply({ details: [detail(version({ text: `b${HIDDEN}` }), 8)] });
  assert.equal(it.session.modal.step, 'write');
  assertForm(it, 11, ['go-on']);
});

test('problems that the host names: the first field has the focus, each goes with its edit, the rest with the next save (US5-6)', () => {
  const problems = [
    { field: 'paths', problem: 'path' },
    { field: 'reason', problem: 'too-long' },
    { field: 'something', problem: 'nothing-new' },
  ];
  const it = saved(writing(), { is: 'fields', problems });
  assert.deepEqual([it.problems(), it.focus], [['paths: path', 'reason: too-long', 'something: nothing-new'], FIELD('reason')]);
  assert.deepEqual([it.draft().text, it.draft().reason], [WORDS, REASON]);
  assertForm(it, 15, ['save']);
  it.edit('text', 'Another text.');
  assert.equal(it.problems().length, 3, 'an edit of another field');
  it.edit('reason', 'Shorter.');
  assert.deepEqual(it.problems(), ['paths: path', 'something: nothing-new']);
  it.press('save');
  assert.deepEqual([it.problems(), it.taken().length], [[], 1]);
});

test('a problem with the kinds: the focus on the first one that can be switched; for all projects on the field', () => {
  const problems = [{ field: 'kinds', problem: 'kinds' }];
  assert.deepEqual(saved(writing(), { is: 'fields', problems }).focus, { is: 'kind', kind: 'code' });
  assert.deepEqual(saved(writing({ project: null }), { is: 'fields', problems }).focus, FIELD('kinds'));
  const it = saved(writing(), { is: 'fields', problems });
  it.toggle('code');
  assert.deepEqual(it.problems(), []);
});

// ---- the save comes back ----

for (const [what, outcome, row, actions] of [
  ['it is on its way', { is: 'sent' }, 1, []],
  ['a proof is needed', { is: 'proof' }, 1, []],
  ['the proof was not given', { is: 'no-proof' }, 15, ['save']],
  ['the sign-in has ended', { is: 'signed-out' }, 2, ['sign-in']],
  ['it was lost', { is: 'lost' }, 4, ['check-save']],
  ['nobody knows this outcome', { is: 'something-new' }, 4, ['check-save']],
  ['the rule was stopped or replaced', refused('rule-ended'), 6, ['write-new']],
  ['a rule it replaces does not count', refused('replaced-not-in-force'), 15, ['write-new']],
  ['it counts in fewer places', refused('reach'), 15, ['save']],
  ['a separate yes is needed', refused('separate-yes'), 15, ['save-without']],
  ['wait', refused('wait', { seconds: 30 }), 15, ['save']],
  ['another refusal', refused('something-else'), 15, ['save']],
  ['a refusal that nobody knows', refused('something-new'), 15, ['save']],
  ['it is refused as answered, which does not fit a save', refused('answered', { answer: YES }), 15, ['save']],
  ['it is refused as an answered question, which does not fit either', refused('question-answered', { ...YES }), 15, ['save']],
  ['it is refused as a changed record, which does not fit either', refused('record-changed'), 15, ['save']],
]) {
  test(`the save comes back, ${what}: row ${row}; what was written stays, in the open form and after closing (US5-12, US5-14)`, () => {
    for (const isClosed of [false, true]) {
      const it = changing();
      it.edit('text', WORDS);
      saved(it, outcome, { isClosed });
      if (isClosed) {
        assert.equal(it.session.modal, null);
        assert.equal(it.draft(plain.rule)?.text, WORDS);
        if (outcome.is === 'sent' || outcome.is === 'proof') continue;
        assert.deepEqual(it.messages(), [`9: ${WORDS}`]);
        it.press('open-message', { message: 9 });
        assert.deepEqual([it.messages(), it.taken()], [[], []], 'the form opens again and sends nothing');
      }
      assertForm(it, row, actions, isClosed ? 'after closing' : 'open');
      assert.deepEqual([it.draft(plain.rule).text, it.draft(plain.rule).reason], [WORDS, plain.reason]);
    }
  });
}

test('rows 2 to 4: nothing that was written can be changed; in the rows after them it can ("Cases of the form")', () => {
  const out = (it, row) => {
    assert.equal(it.offer().row, row);
    const before = it.draft();
    it.edit('text', 'Too late.');
    it.edit('project', null);
    it.toggle('code');
    assert.deepEqual([it.draft(), it.taken()], [before, []], `row ${row}`);
  };
  const it = writing();
  it.supply({ status: 'signed-out' });
  out(it, 2);
  it.supply({ status: 'offline' });
  out(it, 3);
  it.supply({ status: 'ready' });
  it.edit('text', 'Another text.');
  assert.equal(it.draft().text, 'Another text.');
  saved(it, { is: 'signed-out' });
  out(it, 2);
  const lost = saved(writing(), { is: 'lost' });
  out(lost, 4);
  lost.press('check-save');
  lost.taken();
  out(lost, 4);
  for (const [row, content] of [[9, 'reading'], [10, 'unread'], [11, { inForce }], [8, 'gone']]) {
    const open = changing();
    open.supply({ details: [detail(plain, 8, content)] });
    assert.equal(open.offer().row, row);
    open.edit('text', WORDS);
    assert.equal(open.draft(plain.rule).text, WORDS, `row ${row}`);
  }
});

test('while the save is out nothing that was written can be changed (US5-11)', () => {
  for (const outcome of [null, { is: 'sent' }, { is: 'proof' }]) {
    const it = saved(writing(), outcome);
    const before = it.draft();
    it.edit('text', 'Too late.');
    it.edit('project', null);
    it.toggle('code');
    assert.deepEqual([it.draft(), it.taken()], [before, []]);
  }
});

test('the save is refused and is sent again: one more, with what is written now', () => {
  const it = saved(writing(), { is: 'no-proof' });
  it.edit('text', 'Another text.');
  it.press('save');
  it.press('save');
  assert.deepEqual(it.taken(), [SAVE({ ...NEW, text: 'Another text.' })]);
  it.supply({ results: [saveResult(null, 12, STORED())] });
  assert.equal(it.session.modal, null);
});

test('the sign-in ended with the save: after the new one it can be saved again', () => {
  const it = saved(writing(), { is: 'signed-out' });
  it.supply({ status: 'signed-out' });
  assertForm(it, 2, ['sign-in']);
  it.press('sign-in');
  assert.deepEqual(it.taken(), [{ name: 'studio-rules-sign-in', detail: {} }]);
  it.supply({ status: 'ready' });
  assertForm(it, 15, ['save']);
  assert.equal(it.draft().text, WORDS);
});

test('Kiblet does not answer while a form is open: no saving, what was written stays, and then it goes on (US7-4)', () => {
  const it = writing();
  it.supply({ status: 'offline' });
  assertForm(it, 3, []);
  assert.equal(it.draft().text, WORDS);
  it.supply({ status: 'ready' });
  assertForm(it, 15, ['save']);
});

// ---- a separate yes (FR-015) ----

test('a separate yes is needed: "Save without the public project" sends no statement, and no later save has one', () => {
  const it = saved(writing({ project: DOCS_SITE.id }), refused('separate-yes'));
  assertForm(it, 15, ['save-without']);
  it.press('save-without');
  const wanted = SAVE({ ...NEW, project: DOCS_SITE.id });
  assert.deepEqual(it.taken(), [wanted]);
  it.supply({ results: [saveResult(null, 12, refused('wait', { seconds: 30 }))] });
  it.press('save');
  assert.deepEqual(it.taken(), [wanted]);
});

test('the same with a hidden character that is new: it is shown first, and then the save has no statement', () => {
  const it = saved(writing({ project: DOCS_SITE.id }), refused('separate-yes'));
  it.edit('text', `${WORDS}${HIDDEN}`);
  it.press('save-without');
  assert.deepEqual([it.taken(), it.session.modal.step], [[], 'check-characters']);
  it.press('save-anyway');
  assert.deepEqual(it.taken(), [SAVE({ ...NEW, text: `${WORDS}${HIDDEN}`, project: DOCS_SITE.id })]);
});

// ---- lost (US5-13) ----

test('lost: only the check is offered, once until its result; "not checked" leaves the loss', () => {
  const it = saved(writing(), { is: 'lost' });
  for (const order of [12, 14]) {
    it.press('check-save');
    it.press('check-save');
    assert.deepEqual([it.taken(), it.focus], [[CHECK(null)], null]);
    assertForm(it, 4, [], 'while it is checked');
    it.supply({ results: [saveResult(null, order, { is: 'not-checked' })] });
    assertForm(it, 4, ['check-save'], 'it could not be checked');
  }
  it.press('check-save');
  it.taken();
  it.supply({ results: [saveResult(null, 16, { is: 'not-stored' })] });
  assertForm(it, 15, ['save']);
  assert.equal(it.draft().text, WORDS);
  it.press('save');
  assert.deepEqual(it.taken(), [SAVE(NEW)]);
});

test('lost: the check names the rule, and newer details alone do not end the loss of a save', () => {
  const it = saved(changing(), { is: 'lost' });
  it.supply({ details: [detail(plain, 12)] });
  assertForm(it, 4, ['check-save']);
  it.press('check-save');
  assert.deepEqual(it.taken(), [CHECK(plain.rule)]);
});

test('lost, and the sign-in ends during the check: that says nothing of the save, so no second one is offered', () => {
  const it = saved(writing(), { is: 'lost' });
  it.press('check-save');
  it.taken();
  it.supply({ status: 'signed-out', results: [saveResult(null, 12, { is: 'signed-out' })] });
  assertForm(it, 2, ['sign-in']);
  it.supply({ status: 'ready' });
  assertForm(it, 4, ['check-save']);
});

for (const [what, outcome] of [['on its way', null], ['lost', { is: 'lost' }]]) {
  test(`while a save is ${what}, every way into a form opens that form: no second save, no second draft`, () => {
    for (const reopen of [
      (it) => it.write('new'),
      (it) => {
        it.open(other);
        it.supply({ details: [detail(other, 15)] });
        it.taken();
        assert.equal(it.canChange(), true);
        it.write('change');
      },
      (it) => {
        it.open(other);
        it.supply({ details: [detail(other, 15)] });
        it.press('approve');
        it.supply({ results: [...it.view.results, result(other, 'approve', 17, refused('rule-ended'))] });
        it.taken();
        assert.deepEqual(it.offer(), { row: 6, actions: ['write-new'] });
        it.write('write-new');
      },
    ]) {
      const it = saved(writing(), outcome, { isClosed: true });
      reopen(it);
      assert.deepEqual([it.session.modal, it.taken()], [{ is: 'form', rule: null, step: 'write' }, []]);
      assertForm(it, outcome === null ? 1 : 4, outcome === null ? [] : ['check-save']);
      assert.deepEqual([it.draft().text, Object.keys(it.session.drafts).length], [WORDS, 1]);
    }
  });
}

test('while a save has no known result, the message about another form opens the one of that save (Edge Case)', () => {
  const it = saved(changing(), refused('something-else'), { isClosed: true });
  it.write('new');
  it.edit('text', WORDS);
  it.edit('reason', REASON);
  saved(it, null, { isClosed: true });
  it.press('open-message', { message: 9 });
  assert.equal(it.session.modal?.rule, null, 'the new rule');
  assertForm(it, 1, []);
  assert.deepEqual(it.messages(true), [`9: ${plain.text}`], 'the other one is not opened, so its message stays');
});

test('a save from before the screen: it is on its way, or lost, and no second one is offered', () => {
  for (const [outcome, row, actions] of [[{ is: 'sent' }, 1, []], [{ is: 'proof' }, 1, []], [{ is: 'lost' }, 4, ['check-save']], [{ is: 'not-checked' }, 4, ['check-save']]]) {
    const it = formScreen(view({ results: [saveResult(null, 5, outcome)] }));
    it.write('new');
    assertForm(it, row, actions, outcome.is);
  }
});

test('the screen starts with a lost save of which it has no draft: the form is empty, and only the check is offered', () => {
  for (const about of [null, plain.rule]) {
    for (const outcome of [{ is: 'lost' }, { is: 'not-checked' }]) {
      const what = `${about} ${outcome.is}`;
      const it = formScreen(view({ results: [saveResult(about, 5, outcome)] }));
      it.write('new');
      assert.deepEqual([it.session.modal?.is, it.session.modal?.rule], ['form', about], what);
      assert.deepEqual([it.draft(about).text, it.draft(about).reason, it.taken()], ['', '', []], what);
      assertForm(it, 4, ['check-save'], what);
      it.edit('text', WORDS);
      assert.equal(it.draft(about).text, '', 'locked');
      it.press('check-save');
      it.press('save');
      assert.deepEqual(it.taken(), [CHECK(about)], what);
    }
  }
  const it = formScreen(view({ results: [saveResult(null, 5, { is: 'lost' })] }));
  it.write('new');
  assert.deepEqual([it.draft().project, it.draft().priority], [WEBSHOP.id, 'P2'], 'as a new rule starts');
  it.press('check-save');
  it.taken();
  it.supply({ results: [saveResult(null, 9, { is: 'not-stored' })] });
  assertForm(it, 15, ['save']);
  it.edit('text', WORDS);
  it.edit('reason', REASON);
  it.press('save');
  assert.deepEqual(it.taken(), [SAVE(NEW)]);
});

test('the empty form of a rule that is there already: not stored, so only closing is offered; opened again, it can be changed and saved', () => {
  for (const [of, kind, details] of [[plain, 'proposal', detail(plain, 5)], [rule, 'rule', ruleDetail(rule, 5)]]) {
    const it = formScreen(view({ proposals: read([proposal(plain)]), rules: read([rule]), details: [details], results: [saveResult(of.rule, 6, { is: 'lost' })] }));
    it.write('new');
    it.press('check-save');
    assert.deepEqual(it.taken(), [CHECK(of.rule)], kind);
    it.supply({ results: [saveResult(of.rule, 9, { is: 'not-stored' })] });
    assertForm(it, 15, [], kind);
    it.edit('text', WORDS);
    it.edit('reason', REASON);
    assertForm(it, 15, [], `${kind}, also with words`);
    it.write('write-new');
    assert.equal(it.session.modal.rule, of.rule, 'there is no other way out of it');
    it.close();
    assert.deepEqual([it.session.modal, it.session.drafts, it.messages(true), it.taken()], [null, {}, [], []], kind);
    it.tab(kind === 'rule' ? 'rules' : 'proposals');
    it.open(of, kind);
    it.taken();
    it.write('change');
    assert.equal(it.draft(of.rule).text, of.text, kind);
    assertForm(it, 15, ['save'], kind);
    it.press('save');
    assert.deepEqual(it.taken(), [SAVE({ rule: of.rule, seenVersion: kind === 'rule' ? of.id : null, order: 5, ...contentIn(of) })], kind);
  }
});

const NOT_SAVED = [{ is: 'no-proof' }, { is: 'signed-out' }, { is: 'not-stored' }, { is: 'fields', problems: [{ field: 'text', problem: 'too-long' }] }, refused('something-else'), refused('wait', { seconds: 30 }), refused('separate-yes')];

test('the screen starts with a save that was refused: no empty form is made for it, and the form of the rule has its words as always', () => {
  for (const outcome of [...NOT_SAVED, refused('rule-ended'), refused('reach'), refused('newer-version', { next: { kind: 'proposal', id: 'v-tests-2' } })]) {
    const what = JSON.stringify(outcome);
    const it = formScreen(view({ proposals: read([proposal(plain), proposal(other)]), details: [detail(plain, 5)], results: [saveResult(plain.rule, 4, outcome)] }));
    assert.deepEqual([it.session.modal, it.session.drafts], [null, {}], what);
    it.open(plain);
    it.taken();
    it.write('change');
    assert.deepEqual([it.draft(plain.rule)?.text, it.problems(), it.focus], [plain.text, [], FIELD('text')], what);
    assertForm(it, 15, ['save'], what);
    it.close();
    it.write('new');
    assert.deepEqual([it.session.modal?.rule, it.draft()?.text], [null, ''], what);
    assertForm(it, 15, ['save'], what);
  }
});

test('the screen starts with a save that was refused: its message opens the rule itself, and for a new rule the form of one', () => {
  for (const outcome of NOT_SAVED) {
    const what = JSON.stringify(outcome);
    for (const [of, kind] of [[plain, 'proposal'], [rule, 'rule']]) {
      const it = formScreen(view({ proposals: read([proposal(plain)]), rules: read([rule]), results: [saveResult(of.rule, 4, outcome)] }));
      assert.deepEqual(it.messages(), [`4: ${of.text}`], what);
      it.press('open-message', { message: 4 });
      assert.deepEqual([it.session.modal?.is, it.session.modal?.id, it.messages(true), it.taken()], ['item', of.id, [], [OPEN(of, kind)]], what);
    }
    const it = formScreen(view({ results: [saveResult(null, 4, outcome)] }));
    it.press('open-message', { message: 4 });
    assert.deepEqual([it.session.modal, it.draft()?.text, it.messages(true), it.taken()], [{ is: 'form', rule: null, step: 'write' }, '', [], []], what);
    assertForm(it, 15, ['save'], what);
  }
});

/** A new rule was refused after its form was closed: what was written is kept for the message. */
const withKept = (more = {}) => saved(writing({ more }), refused('something-else'), { isClosed: true, order: 7 });

test('what was written of a new rule is kept for its message: "Write it as a new rule" in the modal of a rule opens that', () => {
  const it = withKept();
  it.open(plain);
  it.supply({ details: [detail(plain, 8)] });
  it.press('approve');
  it.supply({ results: [saveResult(null, 7, refused('something-else')), result(plain, 'approve', 9, refused('rule-ended'))] });
  it.taken();
  it.write('write-new');
  assert.deepEqual([it.session.modal, it.draft().text, it.draft().reason, it.taken()], [{ is: 'form', rule: null, step: 'write' }, WORDS, REASON, []]);
  assertForm(it, 15, ['save']);
  it.press('save');
  assert.deepEqual(it.taken(), [SAVE(NEW)]);
});

test('the same from a form: what was kept opens, and the form that was left can be opened again from its message', () => {
  const it = withKept();
  it.open(plain);
  it.supply({ details: [detail(plain, 8)] });
  it.write('change');
  it.edit('text', 'Another text.');
  it.press('save');
  it.taken();
  it.supply({ results: [saveResult(null, 7, refused('something-else')), saveResult(plain.rule, 9, refused('rule-ended'))] });
  assertForm(it, 6, ['write-new']);
  it.write('write-new');
  assert.deepEqual([it.session.modal.rule, it.draft().text], [null, WORDS]);
  it.press('save');
  assert.deepEqual(it.taken(), [SAVE(NEW)]);
  it.supply({ results: [saveResult(plain.rule, 9, refused('rule-ended')), saveResult(null, 12, STORED())] });
  assert.equal(it.session.modal, null);
  it.press('open-message', { message: 9 });
  assert.deepEqual([it.session.modal.rule, it.draft(plain.rule).text], [plain.rule, 'Another text.']);
  it.write('write-new');
  assert.deepEqual([it.session.modal.rule, it.draft().text, Object.keys(it.session.drafts)], [null, 'Another text.', ['new']]);
});

// ---- stored ----

for (const [what, start, focus] of [
  ['a new rule', () => writing(), { is: 'add-rule' }],
  ['a waiting rule', () => changing(), TILE(other)],
]) {
  test(`${what} is saved: the form closes, the draft goes, a short message says it, and where the focus is`, () => {
    const it = start();
    it.edit('text', WORDS);
    it.press('save');
    it.taken();
    const about = it.session.modal.rule;
    it.supply({ proposals: read([proposal(other)]), results: [saveResult(about, 9, STORED())] });
    assert.deepEqual([it.session.modal, it.session.drafts, it.taken(), it.messages(), it.focus], [null, {}, [], [`9: ${WORDS}`], focus]);
    assert.notEqual(it.session.messages[0].isCut, true, 'agents get it');
  });
}

test('an approved rule is saved: the focus is on the tile of the same rule, which has the new version', () => {
  const it = changing(rule);
  it.edit('text', WORDS);
  it.press('save');
  const next = approved({ id: 'v-formats-2', number: 2, text: WORDS });
  it.supply({ rules: read([next]), results: [saveResult(rule.rule, 9, { is: 'stored', version: next })] });
  assert.deepEqual([it.session.modal, it.focus, it.session.tab], [null, TILE(next, 'rule'), 'rules']);
});

const OPEN_TO_PUBLIC = { project: null, appliesToPublicProject: true };
test('the saved version needs a yes for public projects: that is asked next; without the need it is not (US5-8, FR-037)', () => {
  const it = saved(writing({ project: null }), STORED(OPEN_TO_PUBLIC));
  assert.deepEqual(it.session.modal, { is: 'public', version: 'v-saved', after: 'save', takenAway: false, answer: null });
  assert.deepEqual([it.taken(), it.focus, it.session.drafts], [[], START, {}]);
  it.supply({ previews: [preview({ ...plain, id: 'v-saved' }, 12)] });
  assert.deepEqual(it.offer(), { row: 15, actions: ['give-to-public'] });
  it.close();
  assert.deepEqual([it.messages(), it.session.messages[0].isCut, it.focus], [[`9: ${WORDS}`], true, { is: 'add-rule' }], 'the question has said the rest');
  for (const over of [{ ...OPEN_TO_PUBLIC, publicApproval: PUBLIC_YES }, {}]) assert.equal(saved(writing(), STORED(over)).session.modal, null);
});

test('the question after a save says whether public projects lost a rule with it, as it was when it was sent (US4-4)', () => {
  const had = approved({ id: 'v-tests-0', rule: plain.rule, ...OPEN_TO_PUBLIC, publicApproval: PUBLIC_YES });
  for (const [content, takenAway] of [[{ inForce: had }, true], [{ inForce }, false], [{ ends: [{ id: had.id, version: had, waiting: null }] }, true]]) {
    const it = changing(plain, content);
    it.edit('project', null);
    it.press('save');
    it.supply({ projects: projects({ [DOCS_SITE.id]: false }), results: [saveResult(plain.rule, 9, STORED(OPEN_TO_PUBLIC))] });
    assert.deepEqual([it.session.modal?.is, it.session.modal?.takenAway], ['public', takenAway]);
  }
});

test('a lost save that the check finds stored: the question about public projects follows, and names who approved it', () => {
  const it = saved(writing({ project: null }), { is: 'lost' });
  it.press('check-save');
  it.taken();
  it.supply({ results: [saveResult(null, 12, STORED({ ...OPEN_TO_PUBLIC, answer: YES }))] });
  assert.deepEqual(it.session.modal, { is: 'public', version: 'v-saved', after: 'save', takenAway: false, answer: YES });
  assert.deepEqual([it.taken(), it.focus, it.session.drafts], [[], START, {}]);
  it.close();
  const [message] = it.session.messages;
  assert.deepEqual([it.messages(), message.isCut, message.answer], [[`12: ${WORDS}`], true, YES]);
});

test('a lost save that the check finds stored, and no yes is needed or the form was closed: a short message', () => {
  const open = saved(writing(), { is: 'lost' });
  open.press('check-save');
  open.supply({ results: [saveResult(null, 12, STORED({ answer: YES }))] });
  assert.deepEqual([open.session.modal, open.messages(), open.session.messages[0].answer], [null, [`12: ${WORDS}`], YES]);
  const closed = saved(writing({ project: null }), { is: 'lost' });
  closed.press('check-save');
  closed.close();
  closed.supply({ results: [saveResult(null, 12, STORED({ ...OPEN_TO_PUBLIC, answer: YES }))] });
  assert.deepEqual([closed.session.modal, closed.messages(), closed.session.messages[0].isCut === true, closed.session.drafts], [null, [`12: ${WORDS}`], false, {}]);
});

/** A save that was stored after closing. `needs`: the version still needs a yes for public projects. */
function storedAfterClosing(needs) {
  const it = saved(writing({ project: null }), STORED(needs ? OPEN_TO_PUBLIC : {}), { isClosed: true });
  assert.equal(it.session.messages[0].isCut === true, false, 'it says more than "Approved."');
  return it;
}
const savedVersion = STORED(OPEN_TO_PUBLIC).version;
for (const [what, needs, news] of [
  ['details show that it does not count', true, { details: [ruleDetail({ ...savedVersion, state: 'ended' }, 12)] }],
  ['details are gone', false, { details: [ruleDetail(savedVersion, 12, 'gone')] }],
  ['the list has a newer version of the rule', false, { rules: read([{ ...savedVersion, id: 'v-saved-2', number: 2 }]) }],
  ['public projects have it', true, { rules: read([{ ...savedVersion, publicApproval: PUBLIC_YES }]) }],
  ['no public project is there', true, { projects: projects({ [DOCS_SITE.id]: false, 'p-starter': false }) }],
  ['it needs a yes for public projects now', false, { rules: read([savedVersion]) }],
]) {
  test(`the message about a save says only "Approved." for good, as that of an approval: ${what} (data-model.md, "Messages")`, () => {
    const it = storedAfterClosing(needs);
    const before = { rules: it.view.rules, projects: it.view.projects, details: [] };
    it.supply(news);
    assert.equal(it.session.messages[0].isCut, true);
    it.supply(before);
    assert.deepEqual([it.session.messages[0].isCut, it.messages()], [true, [`9: ${WORDS}`]], 'no sentence comes back');
  });
}

// ---- new data while the form is open (US5-10) ----

const waits = { id: 'v-w', version: version({ id: 'v-w', text: 'What waits.' }) };
const ended = (over = {}) => ({ id: 'v-e', version: approved({ id: 'v-e', rule: 'r-e' }), waiting: null, ...over });
for (const [what, of, before, after, seen] of [
  ['the version in force', plain, {}, { inForce }, inForce.id],
  ['no version is in force any more', plain, { inForce }, {}, null],
  ['what saving ends', plain, {}, { ends: [ended()] }, null],
  ['a version waits in what saving ends', plain, { ends: [ended()] }, { ends: [ended({ waiting: waits })] }, null],
  ['a version waits', rule, {}, { waiting: waits }, rule.id],
]) {
  test(`a change of the data: ${what}. No saving before the person goes on; the next save names the new state`, () => {
    const it = changing(of, before);
    it.edit('text', WORDS);
    it.supply({ details: [(of === rule ? ruleDetail : detail)(of, 8, after)] });
    assertForm(it, 11, ['go-on']);
    assert.deepEqual([it.taken(), it.draft(of.rule).text], [[], WORDS]);
    it.press('go-on');
    assert.deepEqual([it.taken(), it.focus], [[], START]);
    assertForm(it, 15, ['save']);
    it.press('save');
    assert.deepEqual(it.taken(), [SAVE({ rule: of.rule, seenVersion: seen, order: 8, ...contentIn(of), text: WORDS })]);
  });
}

test('the chosen project becomes public or private, or is not in the list any more: a change, also for a new rule', () => {
  for (const [project, flag, carries] of [[WEBSHOP.id, true, true], [DOCS_SITE.id, false, false], [DOCS_SITE.id, null, false]]) {
    const it = writing({ project });
    it.supply({ projects: projects({ [project]: flag }) });
    assertForm(it, 11, ['go-on'], `${project} ${flag}`);
    it.supply({ projects: projects() });
    assertForm(it, 15, ['save'], 'it goes back before the person goes on');
    it.supply({ projects: projects({ [project]: flag }) });
    it.press('go-on');
    it.press('save');
    assert.equal(it.taken()[0].detail.publicStatement, carries);
  }
});

test('another project changes, or another one is chosen: no change of the data', () => {
  const it = writing();
  it.supply({ projects: projects({ [DOCS_SITE.id]: false }) });
  assertForm(it, 15, ['save']);
  it.edit('project', DOCS_SITE.id);
  assertForm(it, 15, ['save']);
  it.supply({ projects: projects() });
  assertForm(it, 11, ['go-on']);
  it.edit('project', WEBSHOP.id);
  assertForm(it, 15, ['save'], 'the project that changed is not chosen any more');
});

test('choosing another project does not confirm another change', () => {
  const it = changing();
  it.supply({ details: [detail(plain, 8, { inForce })] });
  it.edit('project', DOCS_SITE.id);
  assertForm(it, 11, ['go-on']);
});

test('the same details with another number, or another order of the files, are no change; the save names the new number', () => {
  const own = version({ paths: ['a', 'b'] });
  const it = changing(own);
  it.supply({ details: [detail({ ...own, paths: ['b', 'a'] }, 8)] });
  assertForm(it, 15, ['save']);
  it.press('save');
  assert.equal(it.taken()[0].detail.shown.detail, 8);
});

test('a change while the save is out is shown when its result is there', () => {
  const it = saved(changing(), { is: 'sent' });
  it.supply({ details: [detail(plain, 10, { inForce })] });
  assertForm(it, 1, []);
  it.supply({ results: [saveResult(plain.rule, 12, { is: 'no-proof' })] });
  assertForm(it, 11, ['go-on']);
});

test('a change that came while the form was closed is shown as a change', () => {
  const it = saved(changing(), null, { isClosed: true });
  it.supply({ details: [detail(plain, 8, { inForce })], results: [saveResult(plain.rule, 9, { is: 'no-proof' })] });
  it.press('open-message', { message: 9 });
  assertForm(it, 11, ['go-on']);
});

test('the details are read again, and that does not work: rows 9 and 10; what was written stays', () => {
  const it = changing();
  it.edit('text', WORDS);
  it.supply({ details: [detail(plain, 8, 'reading')] });
  assertForm(it, 9, []);
  it.supply({ details: [detail(plain, 8, 'unread')] });
  assertForm(it, 10, ['read-again']);
  it.press('read-again');
  assert.deepEqual([it.taken(), it.focus], [[OPEN(plain)], START]);
  assertForm(it, 9, []);
  it.supply({ details: [detail(plain, 10)] });
  assertForm(it, 15, ['save']);
  assert.equal(it.draft(plain.rule).text, WORDS);
});

test('a text of a rule that saving ends, goes against or replaces in part, or of a version that waits there, is missing: no saving (row 13)', () => {
  const gone = { id: 'v-x', version: null };
  for (const [of, content] of [[plain, { ends: [ended({ version: null })] }], [plain, { ends: [ended({ waiting: gone })] }], [rule, { waiting: gone }], [plain, { clashes: [{ link: LINK, other: null }] }], [plain, { partly: [{ part: 'one', other: null }] }]]) {
    const it = changing(of);
    it.supply({ details: [(of === rule ? ruleDetail : detail)(of, 8, content)] });
    it.press('go-on');
    assertForm(it, 13, []);
  }
  const replaced = saved(changing(), refused('replaced-not-in-force'));
  replaced.supply({ details: [detail(plain, 12, { ends: [ended({ version: null })] })] });
  assertForm(replaced, 11, ['go-on']);
});

test('a refusal that takes saving away ends when the person goes on with a changed state', () => {
  for (const [why, action] of [['replaced-not-in-force', 'write-new'], ['separate-yes', 'save-without']]) {
    const it = saved(changing(), refused(why));
    assertForm(it, 15, [action]);
    it.supply({ details: [detail(plain, 12, { inForce })] });
    it.press('go-on');
    assertForm(it, 15, ['save'], why);
  }
});

// ---- the version that the form was opened with is over (data-model.md, "Cases of the form") ----

const withoutThem = { proposals: read([proposal(other)]), rules: read([]) };
for (const [what, of, news, row] of [
  ['a waiting rule was answered with yes by somebody else', plain, { details: [detail({ ...plain, state: 'approved', answer: YES }, 8)] }, 7],
  ['a waiting rule was rejected by somebody else', plain, { details: [detail({ ...plain, state: 'rejected', answer: { ...YES, yes: false } }, 8)] }, 7],
  ['the details of a waiting rule are gone', plain, { details: [detail(plain, 8, 'gone')] }, 8],
  ['the details of an approved rule are gone', rule, { details: [ruleDetail(rule, 8, 'gone')] }, 8],
  ['a waiting rule left its list', plain, withoutThem, 8],
  ['an approved rule left its list', rule, withoutThem, 8],
  ['a waiting rule has another state', plain, { details: [detail({ ...plain, state: 'paused' }, 8)] }, 12],
  ['an approved rule is not in force', rule, { details: [ruleDetail({ ...rule, state: 'ended' }, 8)] }, 12],
]) {
  test(`${what}: row ${row}; what was written stays, and only "Write it as a new rule" is left`, () => {
    const it = changing({ ...of, links: [LINK] });
    it.edit('text', WORDS);
    it.supply(news);
    assertForm(it, row, ['write-new']);
    assert.deepEqual([it.draft(of.rule).text, it.taken()], [WORDS, []]);
    it.write('write-new');
    assert.deepEqual([it.session.modal, Object.keys(it.session.drafts), it.focus], [{ is: 'form', rule: null, step: 'write' }, ['new'], FIELD('text')]);
    assertForm(it, 15, ['save']);
    it.press('save');
    assert.deepEqual(it.taken(), [SAVE({ ...contentIn(of), text: WORDS, source: null, links: [] })]);
  });
}

test('the version is over: rows 1 to 6 are read before that, and closing drops what was written', () => {
  const gone = { details: [detail(plain, 12, 'gone')], proposals: read([proposal(other)]) };
  const NEWER = refused('newer-version', { next: { kind: 'proposal', id: 'v-tests-2' } });
  for (const [outcome, row, actions] of [[null, 1, []], [{ is: 'signed-out' }, 2, ['sign-in']], [{ is: 'lost' }, 4, ['check-save']], [NEWER, 5, ['read-again']], [refused('rule-ended'), 6, ['write-new']], [{ is: 'no-proof' }, 8, ['write-new']], [refused('separate-yes'), 8, ['write-new']], [refused('replaced-not-in-force'), 8, ['write-new']]]) {
    const it = saved(changing(), outcome);
    it.supply(gone);
    assertForm(it, row, actions, JSON.stringify(outcome));
  }
  const it = changing();
  it.supply({ ...gone, status: 'offline' });
  assertForm(it, 3, []);
  it.supply({ status: 'ready' });
  assertForm(it, 8, ['write-new']);
  it.close();
  assert.deepEqual([it.session.modal, it.session.drafts, it.taken()], [null, {}, []]);
});

test('a lost save, and then the version is gone: the check comes first; not stored: only "Write it as a new rule"', () => {
  const it = saved(changing(), { is: 'lost' });
  it.supply({ details: [detail(plain, 12, 'gone')] });
  it.press('check-save');
  assert.deepEqual(it.taken(), [CHECK(plain.rule)]);
  it.supply({ results: [saveResult(plain.rule, 14, { is: 'not-stored' })] });
  assertForm(it, 8, ['write-new']);
});

test('newer details show that the version still waits: saving is back; details from before do not bring it back', () => {
  const it = changing();
  it.supply({ proposals: read([proposal(other)]) });
  assertForm(it, 8, ['write-new']);
  it.supply({ details: [detail(plain, 8)] });
  assertForm(it, 15, ['save']);
  it.supply({ details: [detail(plain, 10, 'gone')] });
  it.supply({ details: [detail(plain, 9)] });
  assertForm(it, 8, ['write-new']);
});

test('the version ends while the check for hidden characters is open: the form says so, and nothing is saved', () => {
  const it = changing(version({ text: `a${HIDDEN}` }));
  it.press('save');
  assert.equal(it.session.modal.step, 'check-characters');
  it.supply({ details: [detail(plain, 8, 'gone')] });
  assert.equal(it.session.modal.step, 'write');
  assertForm(it, 8, ['write-new']);
});

// ---- a newer version (data-model.md, "An item that gets a newer version") ----

const newer = version({ id: 'v-tests-2', number: 2, text: 'A newer proposal.' });
const newerRule = approved({ id: 'v-tests-3', rule: plain.rule, number: 3, text: 'A newer approved version.' });
for (const [what, next, kind, details, seen] of [
  ['one that waits', newer, 'proposal', detail(newer, 8, { inForce }), inForce.id],
  ['one that is approved', newerRule, 'rule', ruleDetail(newerRule, 8), newerRule.id],
]) {
  for (const isClosed of [false, true]) {
    test(`the save is refused for a newer version, ${what}${isClosed ? ', after closing' : ''}: the draft stays, the change comes first, then the save names the new version`, () => {
      const it = changing();
      it.edit('text', WORDS);
      it.press('save');
      it.taken();
      if (isClosed) it.close();
      const NEWER = refused('newer-version', { next: { kind, id: next.id } });
      it.supply({ details: [detail(plain, 5), details], results: [saveResult(plain.rule, 9, NEWER)] });
      if (isClosed) it.press('open-message', { message: 9 });
      assert.deepEqual(it.taken(), [], 'the screen sends nothing by itself');
      assertForm(it, 11, ['go-on']);
      it.press('go-on');
      assert.deepEqual([it.draft(plain.rule).text, it.draft(plain.rule).seenVersion], [WORDS, seen]);
      it.press('save');
      assert.deepEqual(it.taken(), [SAVE({ rule: plain.rule, seenVersion: seen, order: 8, ...contentIn(plain), text: WORDS })]);
    });
  }
}

test('a newer version without its details: "Read it again" asks for that one', () => {
  const it = saved(changing(), refused('newer-version', { next: { kind: 'proposal', id: newer.id } }));
  assertForm(it, 5, ['read-again']);
  it.press('read-again');
  assert.deepEqual(it.taken(), [OPEN(newer)]);
  assertForm(it, 5, []);
  it.supply({ details: [detail(plain, 5), detail(newer, 12)] });
  assertForm(it, 11, ['go-on']);
});

test('the rule was stopped: "Write it as a new rule" takes what was written, and the save is a new rule', () => {
  const own = version({ links: [LINK] });
  const it = changing(own);
  it.edit('text', WORDS);
  saved(it, refused('rule-ended'));
  it.write('write-new');
  assert.deepEqual([it.session.modal, Object.keys(it.session.drafts).length, it.taken()], [{ is: 'form', rule: null, step: 'write' }, 1, []]);
  it.press('save');
  assert.deepEqual(it.taken(), [SAVE({ ...contentIn(own), text: WORDS, source: null, links: [] })]);
});

// ---- closing ----

test('closing sends nothing and drops what was written; the focus is on what opened it (US5-9)', () => {
  const fresh = writing();
  fresh.close();
  assert.deepEqual([fresh.session.modal, fresh.session.drafts, fresh.taken(), fresh.focus, fresh.messages(true)], [null, {}, [], { is: 'add-rule' }, []]);
  fresh.write('new');
  assert.equal(fresh.draft().text, '');
  const it = changing();
  it.edit('text', WORDS);
  it.close();
  assert.deepEqual([it.session.modal, it.session.drafts, it.taken(), it.focus], [null, {}, [], TILE(plain)]);
  const checking = writing();
  checking.edit('text', `${WORDS}${HIDDEN}`);
  checking.press('save');
  assert.equal(checking.session.modal.step, 'check-characters');
  checking.close();
  assert.deepEqual([checking.session.modal, checking.session.drafts, checking.taken(), checking.focus, checking.messages(true)], [null, {}, [], { is: 'add-rule' }, []], 'from the check for hidden characters too');
  const gone = changing();
  gone.supply({ proposals: read([]) });
  gone.close();
  assert.deepEqual(gone.focus, TAB);
});

test('closing after a refusal that was shown drops the draft and its refusal: the next form begins anew', () => {
  for (const outcome of [refused('wait', { seconds: 30 }), refused('separate-yes'), refused('replaced-not-in-force'), { is: 'no-proof' }, { is: 'fields', problems: [{ field: 'text', problem: 'too-long' }] }]) {
    const it = saved(changing(), outcome);
    it.close();
    assert.deepEqual([it.session.drafts, it.messages(true)], [{}, []]);
    it.open(plain);
    it.taken();
    it.write('change');
    assertForm(it, 15, ['save']);
    assert.deepEqual([it.draft(plain.rule).text, it.problems()], [plain.text, []]);
  }
});

test('a result that the form could not show, because Kiblet does not answer: a message after closing, with what was written', () => {
  const it = saved(writing(), null);
  it.supply({ status: 'offline', results: [saveResult(null, 9, refused('something-else'))] });
  it.close();
  it.supply({ status: 'ready' });
  assert.deepEqual([it.messages(), it.draft()?.text], [[`9: ${WORDS}`], WORDS]);
  it.press('open-message', { message: 9 });
  assertForm(it, 15, ['save']);
});

test('a save that is sent again takes the message about the last one away', () => {
  const it = saved(writing(), refused('something-else'), { isClosed: true });
  assert.deepEqual(it.messages(), [`9: ${WORDS}`]);
  it.write('new');
  it.press('save');
  it.close();
  assert.deepEqual(it.messages(), []);
});

// ---- a form that was left for the kept draft of a new rule, and that no message opens (data-model.md, "Cases of the form") ----

const LEFT = 'A change to a rule that is over.';
const GONE = { details: [detail(plain, 8, 'gone')] };
/** "Write it as a new rule" in the form of a rule that is over opens the draft that was kept: that form was left. */
function withLeft(news = GONE, more = {}, of = plain) {
  const it = withKept(more);
  it.open(of);
  it.supply({ details: [detail(of, 5)] });
  it.taken();
  it.write('change');
  it.edit('text', LEFT);
  it.supply(news);
  it.write('write-new');
  assert.deepEqual([it.session.modal?.rule, it.draft().text, it.taken()], [null, WORDS, []], 'the draft that was kept opens');
  return it;
}
/** The form that was left is there again: what was written, its row, the focus on its start line, and nothing is sent. */
function assertBack(it, row = 8, message = '') {
  assert.deepEqual([it.session.modal, it.draft(plain.rule)?.text, it.focus, it.taken()], [{ is: 'form', rule: plain.rule, step: 'write' }, LEFT, START, []], message);
  assertForm(it, row, row === 15 ? ['save'] : ['write-new'], message);
}

for (const [what, news, row] of [
  ['answered by somebody else', { details: [detail({ ...plain, state: 'rejected', answer: { ...YES, yes: false } }, 8)] }, 7],
  ['gone', GONE, 8],
  ['not in its list any more', { proposals: read([proposal(other)]) }, 8],
  ['in another state', { details: [detail({ ...plain, state: 'paused' }, 8)] }, 12],
]) {
  test(`the form that was left returns when the opened one is closed or saved, and says again that its version is ${what}`, () => {
    for (const isSaved of [false, true]) {
      const it = withLeft(news);
      if (isSaved) saved(it, STORED(), { order: 12 });
      else it.close();
      assertBack(it, row, `saved: ${isSaved}`);
      assert.deepEqual(Object.keys(it.session.drafts), [plain.rule], 'the other one is over');
      it.write('write-new');
      assert.deepEqual([it.session.modal?.rule, it.draft().text, Object.keys(it.session.drafts), it.focus], [null, LEFT, ['new'], FIELD('text')]);
      it.press('save');
      assert.deepEqual(it.taken(), [SAVE({ ...contentIn(plain), text: LEFT, source: null, links: [] })]);
    }
  });
}

test('the form that was left is closed after it returned: what was written goes, and the focus is where its rule was', () => {
  const it = withLeft({ proposals: read([proposal(other)]) });
  it.close();
  assertBack(it);
  it.close();
  assert.deepEqual([it.session.modal, it.session.drafts, it.messages(true), it.focus, it.taken()], [null, {}, [], TILE(other), []]);
  const still = withLeft();
  still.close();
  still.close();
  assert.deepEqual([still.session.modal, still.focus], [null, TILE(plain)]);
});

test('the message about the saved rule waits until no form is open, so that it is seen and heard', () => {
  const it = saved(withLeft(), STORED(), { order: 12 });
  assertBack(it);
  assert.deepEqual([it.messages(), it.messages(true)], [[], [`12: ${WORDS}`]]);
  it.close();
  assert.deepEqual(it.messages(), [`12: ${WORDS}`]);
});

test('the save asks about public projects: the form that was left returns when that question is over', () => {
  for (const answer of ['not now', 'yes', 'as a new rule']) {
    const it = withLeft();
    it.edit('project', null);
    saved(it, STORED(OPEN_TO_PUBLIC), { order: 12 });
    assert.deepEqual([it.session.modal?.is, it.session.modal?.version], ['public', 'v-saved'], 'the question comes first');
    const own = STORED(OPEN_TO_PUBLIC).version;
    it.supply({ previews: [preview(own, 13)] });
    assert.equal(it.session.modal?.is, 'public', answer);
    if (answer === 'not now') it.close();
    else {
      it.press('give-to-public');
      assert.equal(it.taken().length, 1);
      it.supply({ results: [result(own, 'give-to-public', 15, answer === 'yes' ? { is: 'stored', version: null } : refused('rule-ended'))] });
    }
    if (answer === 'as a new rule') {
      it.write('write-new');
      assert.deepEqual([it.session.modal?.rule, it.draft().text], [null, WORDS], 'the form for the saved one comes first');
      it.close();
    }
    assertBack(it, 8, answer);
  }
});

test('the opened form is closed while its save is out: the form that was left returns, and there is no second save', () => {
  for (const outcome of [STORED(), refused('something-else'), { is: 'lost' }]) {
    const it = saved(withLeft(), null);
    it.close();
    assertBack(it, 8, outcome.is);
    it.write('write-new');
    assertForm(it, 1, [], 'the save that is out');
    it.close();
    assertBack(it, 8, `${outcome.is}, again`);
    it.supply({ results: [saveResult(null, 12, outcome)] });
    assertBackStill(it, outcome.is);
    it.write('write-new');
    assert.equal(it.draft().text, outcome.is === 'stored' ? LEFT : WORDS, outcome.is);
    assertForm(it, outcome.is === 'lost' ? 4 : 15, [outcome.is === 'lost' ? 'check-save' : 'save'], outcome.is);
    if (outcome.is === 'stored') continue;
    it.close();
    assert.equal(it.draft(plain.rule)?.text, LEFT, outcome.is);
    assertBack(it, 8, outcome.is);
  }
});
/** The same while a result of another form came: the focus did not move. */
function assertBackStill(it, message) {
  assert.deepEqual([it.session.modal?.rule, it.draft(plain.rule)?.text, it.focus], [plain.rule, LEFT, null], message);
  assertForm(it, 8, ['write-new'], message);
}

test('the rule of the form that was left waits again while another save is out: "Save" opens that one, and nothing is sent twice', () => {
  const it = saved(withLeft(), null);
  it.close();
  it.supply({ details: [detail(plain, 11)] });
  assertForm(it, 15, ['save']);
  it.press('save');
  assert.deepEqual([it.session.modal?.rule, it.taken()], [null, []], 'there is never a second save beside one without a known result');
  assertForm(it, 1, []);
  it.supply({ results: [saveResult(null, 12, STORED())] });
  assertBack(it, 15);
  it.press('save');
  assert.deepEqual(it.taken(), [SAVE({ rule: plain.rule, order: 11, ...contentIn(plain), text: LEFT })]);
});

test('what changed while the form was left is shown as a change when it returns', () => {
  const it = withLeft();
  it.supply({ details: [detail(plain, 11, { inForce })] });
  it.close();
  assert.equal(it.session.modal?.rule, plain.rule);
  assertForm(it, 11, ['go-on']);
  it.press('go-on');
  it.press('save');
  assert.deepEqual(it.taken(), [SAVE({ rule: plain.rule, seenVersion: inForce.id, order: 11, ...contentIn(plain), text: LEFT })]);
});

test('one after another: the next form that is left returns too, and none returns twice', () => {
  const it = withLeft({ proposals: read([proposal(other)]) });
  saved(it, null).close();
  it.write('write-new');
  it.supply({ results: [saveResult(null, 12, refused('something-else'))] });
  it.close();
  assertBack(it);
  it.close();
  assert.deepEqual([it.session.modal, it.session.drafts], [null, {}]);
  it.write('new');
  assert.equal(it.draft().text, '');
  it.edit('text', WORDS);
  it.edit('reason', REASON);
  saved(it, null).close();
  it.supply({ results: [saveResult(null, 14, refused('something-else'))] });
  it.open(other);
  it.supply({ details: [detail(other, 15)] });
  it.write('change');
  it.edit('text', 'The second one.');
  it.supply({ details: [detail(other, 16, 'gone')] });
  it.write('write-new');
  assert.equal(it.draft().text, WORDS);
  it.close();
  assert.deepEqual([it.session.modal?.rule, it.draft(other.rule)?.text], [other.rule, 'The second one.']);
  it.close();
  assert.deepEqual([it.session.modal, it.session.drafts], [null, {}]);
});

test('Kiblet does not answer, or the sign-in ended, when the opened form closes: the one that was left returns with the tabs', () => {
  for (const status of ['offline', 'signed-out']) {
    const it = withLeft();
    it.supply({ status });
    it.close();
    assert.deepEqual([it.session.modal, it.focus, it.draft(plain.rule)?.text], [null, START, LEFT], status);
    it.supply({ status });
    assert.equal(it.session.modal, null);
    it.supply({ status: 'ready' });
    assertBack(it, 8, status);
    const stored = saved(withLeft(), null);
    stored.supply({ status });
    stored.supply({ results: [saveResult(null, 12, STORED())] });
    assert.deepEqual([stored.session.modal, stored.draft(plain.rule)?.text], [null, LEFT], `${status}, saved`);
    stored.supply({ status: 'ready' });
    assertBack(stored, 8, `${status}, saved`);
  }
});

test('the form that was left has a message: it does not return by itself', () => {
  const it = withKept();
  it.open(plain);
  it.supply({ details: [detail(plain, 8)] });
  it.write('change');
  it.edit('text', LEFT);
  it.press('save');
  it.supply({ results: [saveResult(null, 7, refused('something-else')), saveResult(plain.rule, 9, refused('rule-ended'))] });
  it.write('write-new');
  it.close();
  assert.deepEqual([it.session.modal, it.messages(), it.draft(plain.rule)?.text], [null, [`9: ${LEFT}`], LEFT]);
});

test('the form that opens is one of a lost save from before the screen: the form that was left is not lost either', () => {
  for (const isRefused of [false, true]) {
    const it = changing();
    it.edit('text', LEFT);
    const results = [];
    if (isRefused) {
      it.press('save');
      results.push(saveResult(plain.rule, 9, refused('rule-ended')));
      it.supply({ results });
    } else it.supply(GONE);
    it.supply({ results: [...results, saveResult(null, 10, { is: 'lost' })] });
    it.taken();
    it.write('write-new');
    assert.equal(it.session.modal?.rule, null);
    assertForm(it, 4, ['check-save']);
    it.close();
    if (!isRefused) assertBack(it);
    else assert.deepEqual([it.session.modal, it.messages().includes(`9: ${LEFT}`), it.draft(plain.rule)?.text], [null, true, LEFT]);
  }
});

test('in random sequences nothing that was written is lost: a text goes only when it is saved, changed, or its form is closed', () => {
  const counts = {};
  const count = (name) => {
    counts[name] = (counts[name] ?? 0) + 1;
  };
  for (let seed = 1; seed <= 800; seed += 1) {
    const roll = dice(seed);
    const log = [];
    const it = formScreen(view({ proposals: read([proposal(plain), proposal(other)]), details: [detail(plain, 1), detail(other, 2)] }));
    const details = new Map([[plain.id, detail(plain, 1)], [other.id, detail(other, 2)]]);
    const results = new Map();
    let order = 10;
    let out = null;
    const textOf = (rule) => it.draft(rule)?.text;
    if (seed % 2 === 0) {
      // A new rule was refused after its form was closed.
      it.write('new');
      it.edit('text', `Text ${seed}`);
      it.edit('reason', REASON);
      it.press('save');
      it.close();
      results.set(null, saveResult(null, order, refused('something-else')));
      it.supply({ results: [...results.values()] });
      it.taken();
    }
    const rules = () => Object.keys(it.session.drafts).map((key) => (key === 'new' ? null : key));
    for (let turn = 0; turn < 70; turn += 1) {
      const before = new Map(rules().map((rule) => [textOf(rule), rule]));
      const { modal } = it.session;
      const offer = it.offer();
      /** What this step may end. */
      const ends = [];
      const what = roll(10);
      const isReady = it.session.status === 'ready';
      if (what === 0) {
        const status = ['ready', 'ready', 'ready', 'offline', 'signed-out'][roll(5)];
        log.push(status);
        it.supply({ status });
      } else if (what <= 2) {
        // Mostly the rule of the open form.
        const of = [plain, other].find((each) => each.rule === modal?.rule && roll(4) > 0) ?? [plain, other][roll(2)];
        const content = ['gone', 'gone', 'paused', {}][roll(4)];
        log.push(`${of.id} ${JSON.stringify(content)}`);
        details.set(of.id, content === 'paused' ? detail({ ...of, state: 'paused' }, (order += 1)) : detail(of, (order += 1), content));
        it.supply({ details: [...details.values()] });
      } else if (what <= 4 && out !== null) {
        const is = ['stored', 'asks', 'refused', 'refused', 'rule-ended', 'lost', 'signed-out'][roll(7)];
        const rule = out.rule;
        const outcome = is === 'stored' ? STORED() : is === 'asks' ? STORED(OPEN_TO_PUBLIC) : is === 'refused' ? refused('something-else') : is === 'rule-ended' ? refused(rule === null ? 'wait' : 'rule-ended', { seconds: 30 }) : { is };
        log.push(`${rule}: ${is}`);
        if (is === 'stored' || is === 'asks') ends.push(textOf(rule));
        // A sign-in that ended while a lost save was checked says nothing of the save.
        if (is !== 'lost' && !(is === 'signed-out' && out.wasLost)) out = null;
        else out.wasLost = true;
        results.set(rule, saveResult(rule, (order += 1), outcome));
        it.supply({ results: [...results.values()] });
      } else if (modal === null) {
        if (!isReady) continue;
        const [message] = it.session.messages.filter(({ result: { outcome } }) => outcome.is !== 'stored');
        const of = [plain, other][roll(2)];
        if (message !== undefined && roll(3) === 0) {
          log.push('message');
          it.press('open-message', { message: message.result.order });
        } else if (roll(2) === 0) {
          log.push('new');
          it.write('new');
        } else {
          log.push(`change ${of.id}`);
          // It waits again, so that it can be changed.
          details.set(of.id, detail(of, (order += 1)));
          it.supply({ details: [...details.values()] });
          it.open(of);
          it.write('change');
        }
      } else if (modal.is !== 'form' || what === 9) {
        log.push('close');
        // The person is told what closing does: it ends what is not out, not lost, and was shown.
        const standing = it.session.standing[`form:${modal.rule ?? ''}`];
        if (modal.is === 'form' && out?.rule !== modal.rule && standing?.isShown !== false) ends.push(textOf(modal.rule));
        it.close();
      } else if (offer.actions.includes('write-new') && roll(2) === 0) {
        log.push('write-new');
        it.write('write-new');
        if (before.size === 2) count('left');
        else assert.equal(before.has(textOf(null)), true, 'its words are in the new one');
      } else if (offer.actions.includes('save') && roll(2) === 0) {
        log.push('save');
        it.press('save');
        const [intent] = it.taken();
        if (intent !== undefined) {
          assert.equal(out, null, `a second save, seed ${seed}\n${log.join('\n')}`);
          out = { rule: intent.detail.rule, wasLost: false };
        }
      } else if (offer.row > 4) {
        log.push('edit');
        ends.push(textOf(modal.rule));
        it.edit('text', `Text ${seed}.${turn}`);
        it.edit('reason', REASON);
      }
      it.taken();
      const last = log.at(-1);
      if (modal !== null && it.session.modal?.is === 'form' && it.session.modal.rule !== modal.rule && last !== 'write-new' && last !== 'save') count('came back');
      const where = `seed ${seed}\n${log.slice(-14).join('\n')}`;
      const now = new Set(rules().map(textOf));
      for (const text of before.keys()) assert.ok(text === '' || now.has(text) || ends.includes(text), `"${text}" is lost, ${where}`);
      const { session } = it;
      if (session.modal !== null || session.status !== 'ready') continue;
      // With no form open, everything that was written has a way back: a message, or the save that is out or lost.
      const named = [...session.messages, ...session.later].filter(({ result: { outcome } }) => outcome.is !== 'stored').map(({ opens }) => opens.rule);
      for (const rule of rules()) assert.ok(out?.rule === rule || named.includes(rule), `nothing opens what was written for ${rule}, ${where}`);
      if (before.size > 0 && modal !== null) count('closed');
    }
  }
  assert.ok(counts.left >= 50 && counts['came back'] >= 25 && counts.closed >= 1000, JSON.stringify(counts));
});

// ---- what review round 1 of phase 5 found ----

test('a new rule that began as another one is stored: it counts as opened by "Add a rule" (FR-034)', () => {
  for (const isAsking of [false, true]) {
    const it = changing();
    it.supply({ details: [detail(plain, 8, 'gone')] });
    it.write('write-new');
    if (isAsking) it.edit('project', null);
    saved(it, STORED(isAsking ? OPEN_TO_PUBLIC : {}), { order: 12 });
    if (isAsking) {
      assert.deepEqual([it.session.modal?.is, it.session.from?.rule], ['public', 'r-saved'], 'nothing of the other rule');
      it.close();
    }
    assert.deepEqual([it.session.modal, it.focus], [null, { is: 'add-rule' }], `asked: ${isAsking}`);
  }
});

test('the opened draft is saved and the form that was left is closed: the focus is on the tile of its own rule', () => {
  const it = saved(withLeft(), STORED(), { order: 12 });
  assertBack(it);
  it.close();
  assert.deepEqual(it.focus, TILE(plain));
  const gone = withLeft({ proposals: read([proposal(other)]) });
  saved(gone, STORED(), { order: 12 }).close();
  assert.deepEqual(gone.focus, TILE(other), 'the one that took its place');
});

test('"Check if it was saved": the focus goes to the start line', () => {
  const it = saved(writing(), { is: 'lost' });
  it.press('check-save');
  assert.deepEqual(it.focus, START);
});

test('a field problem that came after closing: the form that the message opens has the focus in the first such field (US5-6)', () => {
  for (const [problems, focus] of [
    [[{ field: 'paths', problem: 'path' }, { field: 'reason', problem: 'too-long' }], FIELD('reason')],
    [[{ field: 'kinds', problem: 'kinds' }], { is: 'kind', kind: 'code' }],
    [[{ field: 'something', problem: 'nothing-new' }], START],
  ]) {
    const it = saved(writing(), { is: 'fields', problems }, { isClosed: true });
    it.press('open-message', { message: 9 });
    assert.deepEqual([it.session.modal?.is, it.focus], ['form', focus]);
  }
});

test('the form opens in the same moment as newer details come: it begins with what the person agreed to, and shows the change', () => {
  const later = approved({ id: 'v-tests-3', rule: plain.rule, number: 3 });
  for (const [of, next, seen] of [[plain, detail(plain, 8, { inForce: later }), later.id], [rule, ruleDetail({ ...rule, reason: 'Another reason.' }, 8), rule.id]]) {
    const it = reading(of);
    it.change({ details: [next] });
    it.write('change');
    assertForm(it, 11, ['go-on']);
    assert.equal(it.draft(of.rule).seenVersion, of === rule ? rule.id : null, 'what was on the screen');
    it.press('go-on');
    it.press('save');
    assert.deepEqual(it.taken().map(({ detail: { seenVersion, shown } }) => [seenVersion, shown.detail]), [[seen, 8]]);
  }
  const same = reading();
  same.change({ details: [detail(plain, 8)] });
  same.write('change');
  assertForm(same, 15, ['save']);
});

test('another project is chosen: what was wrong with the kinds or the files in the one before is over; the rest stays', () => {
  const problems = [{ field: 'kinds', problem: 'kinds' }, { field: 'paths', problem: 'path' }, { field: 'reason', problem: 'too-long' }];
  const it = saved(writing(), { is: 'fields', problems });
  it.edit('project', DOCS_SITE.id);
  assert.deepEqual(it.problems(), ['reason: too-long']);
  const long = saved(writing(), { is: 'fields', problems: [{ field: 'paths', problem: 'too-many' }] });
  long.edit('project', DOCS_SITE.id);
  assert.deepEqual(long.problems(), ['paths: too-many'], 'that is not about the project');
});

// ---- three more cases of the form ----

test('only the details of another rule say that the version is over: the form waits for its own, and a refusal says it', () => {
  const it = changing();
  const over = { id: plain.id, version: { ...plain, state: 'rejected', answer: { ...YES, yes: false } } };
  it.supply({ details: [detail(plain, 5), detail(other, 8, { ends: [{ ...over, waiting: null }] })] });
  assertForm(it, 15, ['save']);
  saved(it, refused('rule-ended'));
  assertForm(it, 6, ['write-new']);
  const own = changing();
  own.supply({ details: [detail(plain, 9, 'gone')] });
  assertForm(own, 8, ['write-new']);
});

test('the sign-in ends a second time during one save: the form asks to sign in again until Kiblet is ready', () => {
  const it = saved(changing(), null);
  for (const status of ['signed-out', 'ready', 'signed-out']) {
    it.supply({ status });
    assertForm(it, 1, [], status);
  }
  it.supply({ results: [saveResult(plain.rule, 9, { is: 'signed-out' })] });
  assertForm(it, 2, ['sign-in']);
  it.supply({ status: 'offline' });
  assertForm(it, 2, ['sign-in'], 'not ready yet');
  it.supply({ status: 'ready' });
  assertForm(it, 15, ['save']);
});

test('the sign-in ends a second time during one answer: the same', () => {
  const it = reading();
  it.press('approve');
  it.taken();
  for (const status of ['signed-out', 'ready', 'signed-out']) it.supply({ status });
  it.supply({ results: [result(plain, 'approve', 9, { is: 'signed-out' })] });
  assert.deepEqual(it.offer(), { row: 2, actions: ['sign-in'] });
  it.supply({ status: 'offline' });
  assert.deepEqual(it.offer(), { row: 2, actions: ['sign-in'] });
  it.supply({ status: 'ready' });
  assert.deepEqual(it.offer(), { row: 15, actions: ['approve', 'reject'] });
});

test('the screen starts with a refused save of a rule that is in no list: no message, no draft', () => {
  for (const outcome of [...NOT_SAVED, refused('rule-ended')]) {
    const it = formScreen(view({ proposals: read([proposal(other)]), results: [saveResult(plain.rule, 4, outcome)] }));
    assert.deepEqual([it.messages(true), it.session.drafts, it.session.modal, it.taken()], [[], {}, null, []], JSON.stringify(outcome));
  }
});

// ---- the model ----

test('in random sequences the form offers, keeps and sends exactly what data-model.md says, and no draft is saved twice', () => {
  const counts = {};
  for (let seed = 1; seed <= 400; seed += 1) runForm(seed, 90, counts);
  const rows = ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'F13', 'F15', 'F15 check'];
  const heard = ['stored', 'lost', 'not-stored', 'not-checked', 'newer-version', 'rule-ended', 'separate-yes', 'fields', 'proof', 'answered', 'record-changed'].map((is) => `heard ${is}`);
  for (const name of [...rows, ...heard, 'save', 'check', 'read', 'sign-in', 'write-new', 'from a message', 'from the start', 'close in the check']) assert.ok(counts[name] >= 20, `${name}: ${JSON.stringify(counts)}`);
});
