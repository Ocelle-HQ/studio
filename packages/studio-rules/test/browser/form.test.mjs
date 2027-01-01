// The form in the browser (US5, FR-021 to FR-023, FR-036, FR-040): its fields as a person finds them, the exact event of a
// save, what is said before it, problems at their field, and what stays of what was written.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { sentEvents, startGallery, supply } from '../support/gallery.mjs';
import { DOCS_SITE, PUBLIC_YES, STARTER_KIT, WEBSHOP, approved, detail, forDocs, projects, proposal, publicVersion, read, refused, result, ruleDetail, version, view } from '../support/data.mjs';
import { atRest, count, marksOf, modal, modalText, openRule, openScreen, openTile, press, theOne } from '../support/screen.mjs';

// The base of this phase does not have these helpers. They are looked up when a test uses them, not while the file loads.
const FORMS = new URL('../support/forms.mjs', import.meta.url);
const forms = existsSync(FORMS) ? await import(FORMS.href) : {};
const the = (name) => (...of) => {
  assert.equal(typeof forms[name], 'function', `test/support/forms.mjs has ${name}()`);
  return forms[name](...of);
};
const [control, write, toggle, kindsOf, openMore, focusedField, errorAt, saveResult, SAVE] = ['control', 'write', 'toggle', 'kindsOf', 'openMore', 'focusedField', 'errorAt', 'saveResult', 'SAVE'].map(the);

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

const [WORDS, REASON] = ['Run the tests before you ask for a review.', 'A review of code that fails its tests costs time.'];
const NEW = { text: WORDS, reason: REASON, priority: 'P2', project: WEBSHOP.id, kinds: [], paths: [], source: null, links: [] };
const LINK = { kind: 'needs', rule: 'r-other', version: 'v-other', part: 'one part' };
const HIDDEN = '\u200B';
const plain = version({ links: [LINK] });
const rule = approved({ links: [LINK] });
const contentIn = ({ text, reason, priority, project, kinds, paths, source, links }) => ({ text, reason, priority, project: project?.id ?? null, kinds, paths, source, links });

/** The saves that were sent. */
const saves = async (page) => (await sentEvents(page)).filter(({ name }) => name.startsWith('studio-rule-')).map(({ name, detail: sent }) => ({ name, detail: sent }));

/** The empty form for a new rule. */
const adding = (use, more = {}) => {
  const data = view({ proposals: read([proposal(plain)]), ...more });
  return openScreen(gallery, { view: data }, async (page) => {
    await press(page, 'Add a rule');
    return use(page, data);
  });
};
/** The same with a text and a reason; `outcome`: it was saved, and this is what came back. */
const written = (use, { outcome = null, values = {}, more = {} } = {}) =>
  adding(async (page, data) => {
    await write(page, { 'The rule': WORDS, Why: REASON, ...values });
    if (outcome !== null) {
      await press(page, 'Save and approve');
      await supply(page, { view: { ...data, results: [saveResult(null, 9, outcome)] } });
    }
    return use(page, data);
  }, more);
/** The form that changes a waiting rule. */
const changing = (use, { of = plain, content = {}, more = {}, tile = of.text } = {}) => {
  const data = view({ proposals: read([proposal(of)]), details: [detail(of, 5, content)], ...more });
  return openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, tile);
    await press(page, 'Change the text');
    return use(page, data);
  });
};
/** The form that changes an approved rule. */
const changingRule = (use, { of = rule, content = {}, more = {} } = {}) =>
  openRule(gallery, view({ rules: read([of]), details: [ruleDetail(of, 5, content)], ...more }), of, async (page, data) => {
    await press(page, 'Change');
    return use(page, data);
  });
const assertSays = async (page, ...wanted) => {
  const text = await modalText(page);
  for (const each of wanted) assert.ok(text.includes(each), `"${each}" is in the form; there is: ${text}`);
};
const assertNot = async (page, ...others) => {
  const text = await modalText(page);
  for (const each of others) assert.ok(!text.includes(each), `"${each}" is not in the form; there is: ${text}`);
};
const valueOf = async (page, label, role) => (await control(page, label, role)).inputValue();
const chosen = async (page, label) => (await control(page, label, 'combobox')).evaluate((field) => field.selectedOptions[0].text);
const optionsOf = async (page, label) => (await control(page, label, 'combobox')).evaluate((field) => [...field.options].map(({ text }) => text));

// ---- the ways into the form, and its fields ----

test('"Add a rule" is there with the tabs alone, and opens the empty form', async () => {
  await openScreen(gallery, { view: view() }, async (page) => {
    await press(page, 'Add a rule');
    const { title, actions } = await modal(page);
    assert.deepEqual([title, [...actions].sort()], ['Add a rule', ['Cancel', 'Save and approve']]);
    await assertSays(page, 'You write it, so it counts as soon as you save it.');
    assert.deepEqual([await valueOf(page, 'The rule'), await valueOf(page, 'Why')], ['', '']);
    assert.deepEqual(await saves(page), []);
    await press(page, 'Cancel');
    for (const status of ['offline', 'signed-out', 'error']) {
      await supply(page, { status });
      assert.equal(await count(page, 'button', 'Add a rule'), 0, status);
    }
  });
});

test('every field has its label, and says what it is for', async () => {
  await adding(async (page) => {
    for (const [label, words] of [
      ['The rule', 'One thing an agent must do or must not do.'],
      ['Why', 'Agents get this too.'],
    ]) {
      const says = await (await control(page, label)).evaluate((field) => field.getRootNode().getElementById('description')?.textContent.trim());
      assert.equal(says, words, label);
    }
    assert.equal(await (await control(page, 'Counts for', 'toolbar')).locator('ocelle-segment').count(), 2, 'one project or all');
    assert.deepEqual([await chosen(page, 'Project'), await chosen(page, 'Priority')], ['webshop', 'Normal (P2)']);
    assert.deepEqual(await optionsOf(page, 'Priority'), ['Normal (P2)', 'High (P0), given first']);
    await openMore(page);
    assert.deepEqual(await kindsOf(page), ['code: false', 'text: false']);
    assert.equal(await valueOf(page, 'Files or folders'), '');
  });
});

test('the choice of the project names the public ones as public (FR-021)', async () => {
  await adding(async (page) => {
    assert.deepEqual(await optionsOf(page, 'Project'), ['webshop', 'docs-site (public)', 'starter-kit (public)']);
  });
});

test('for all projects there is no project to choose, and the kinds are written, one per line', async () => {
  await written(async (page) => {
    await toggle(page, 'All projects');
    assert.equal(await page.locator('studio-rules-screen ocelle-dialog').getByRole('combobox', { name: 'Project', exact: true }).count(), 0);
    await openMore(page);
    await write(page, { 'Kinds of work': 'code\nrelease notes\n', 'Files or folders': 'src/\ndocs/' });
    await press(page, 'Save and approve');
    assert.deepEqual(await saves(page), [SAVE({ ...NEW, project: null, kinds: ['code', 'release notes'], paths: ['src/', 'docs/'] })]);
  });
});

// ---- one save ----

test('a new rule is written and saved: one event with all of it, also after a double click (US5-1, SC-002)', async () => {
  await written(async (page) => {
    await write(page, { Priority: 'High (P0), given first' });
    await openMore(page);
    await toggle(page, 'code');
    await write(page, { 'Files or folders': 'src/' });
    await (await control(page, 'Save and approve', 'button')).dblclick();
    await atRest(page);
    assert.deepEqual(await saves(page), [SAVE({ ...NEW, priority: 'P0', kinds: ['code'], paths: ['src/'] })]);
    const [event] = (await sentEvents(page)).filter(({ name }) => name === 'studio-rule-save');
    assert.deepEqual([event.bubbles, event.composed], [true, true]);
  });
});

test('with the keyboard alone: written, saved, and back at "Add a rule"', async () => {
  await openScreen(gallery, { view: view() }, async (page) => {
    await (await theOne(page, 'button', 'Add a rule')).focus();
    await page.keyboard.press('Enter');
    await atRest(page);
    await page.keyboard.type(WORDS);
    await page.keyboard.press('Tab');
    await page.keyboard.type(REASON);
    for (let turn = 0; turn < 12 && (await focusedField(page)) !== 'Save and approve'; turn += 1) await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await atRest(page);
    assert.deepEqual(await saves(page), [SAVE(NEW)]);
  });
});

test('a waiting rule is changed: the form has all of it and says that the proposal goes away (US5-2)', async () => {
  const inForce = approved({ id: 'v-tests-0', rule: plain.rule, number: 1 });
  await changing(async (page) => {
    assert.equal((await modal(page)).title, 'Change the text');
    await assertSays(page, 'Your version is saved and approved. The proposal goes away.');
    assert.deepEqual([await valueOf(page, 'The rule'), await valueOf(page, 'Why'), await chosen(page, 'Project')], [plain.text, plain.reason, 'webshop']);
    await write(page, { 'The rule': WORDS });
    await press(page, 'Save and approve');
    assert.deepEqual(await saves(page), [SAVE({ rule: plain.rule, seenVersion: inForce.id, order: 5, ...contentIn(plain), text: WORDS })]);
  }, { content: { inForce } });
});

test('an approved rule is changed: the form says that the current version counts until then (US5-3)', async () => {
  await changingRule(async (page) => {
    assert.equal((await modal(page)).title, 'Change the rule');
    await assertSays(page, 'The current version counts until you save this one.');
    await assertNot(page, 'goes away');
    await write(page, { 'The rule': WORDS });
    await press(page, 'Save and approve');
    assert.deepEqual(await saves(page), [SAVE({ rule: rule.rule, seenVersion: rule.id, order: 5, ...contentIn(rule), text: WORDS })]);
  });
});

test('the source and the links are shown as they are, and cannot be written (US5-4)', async () => {
  await changing(async (page) => {
    assert.equal((await modal(page)).facts['Comes from'], plain.source);
    await assertSays(page, 'Links', 'needs', 'one part');
    assert.equal(await page.locator('studio-rules-screen ocelle-dialog').getByRole('textbox', { name: 'Comes from', exact: true }).count(), 0);
  });
});

test('a hidden character in the source or a link that is kept: the form warns of it before it shows them (FR-009)', async () => {
  const of = version({ source: `docs/${HIDDEN}style-guide.md`, links: [{ ...LINK, part: `one${HIDDEN} part` }] });
  await changing((page) => assertSays(page, 'This rule has a character you cannot see', 'Look at: where it comes from, a link.'), { of });
});

test('"Write it as a new rule": the form for a new rule, with the words of the old one', async () => {
  const data = view({ proposals: read([proposal(plain)]), details: [detail(plain, 5)] });
  await openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, plain.text);
    await press(page, 'Approve');
    await supply(page, { view: { ...data, results: [result(plain, 'approve', 9, refused('rule-ended'))] } });
    await press(page, 'Write it as a new rule');
    assert.deepEqual([(await modal(page)).title, await valueOf(page, 'The rule')], ['Add a rule', plain.text]);
    await assertNot(page, plain.source, 'one part');
    await press(page, 'Save and approve');
    assert.deepEqual((await saves(page)).slice(1), [SAVE({ ...contentIn(plain), source: null, links: [] })]);
  });
});

// ---- what saving ends, and what public projects get or lose ----

test('other rules that saving ends, and what waits in them, are shown with their full text (US5-2, FR-036)', async () => {
  const long = `${'A sentence of the other rule. '.repeat(40)}The very last word.`;
  const waits = 'What waits in the other rule. '.repeat(30).trim();
  const ends = [{ id: 'v-e', version: approved({ id: 'v-e', rule: 'r-e', text: long }), waiting: { id: 'v-w', version: version({ id: 'v-w', rule: 'r-e', text: waits }) } }];
  await changing(async (page) => {
    await assertSays(page, 'Saving ends these rules', long, 'This version waits there. It goes away too', waits);
  }, { content: { ends } });
});

test('a version that waits for the approved rule goes away with the save: its full text (US5-3)', async () => {
  const text = `${'A sentence of the waiting version. '.repeat(40)}The very last word.`;
  await changingRule((page) => assertSays(page, 'A newer version waits. It goes away too.', text), {
    content: { waiting: { id: 'v-w', version: version({ id: 'v-w', rule: rule.rule, text }) } },
  });
});

test('a waiting version that has left its list does not wait: the form does not say that it goes away', async () => {
  const waiting = version({ id: 'v-w', rule: rule.rule, text: 'The version that waited.' });
  await changingRule(async (page, data) => {
    await assertSays(page, 'A newer version waits. It goes away too.');
    await supply(page, { view: { ...data, proposals: read([]) } });
    await assertNot(page, 'A newer version waits', waiting.text);
    assert.equal(await count(page, 'button', 'Save and approve'), 1);
  }, { content: { waiting: { id: waiting.id, version: waiting } }, more: { proposals: read([proposal(waiting)]) } });
});

test('a priority that Studio does not know is shown as it is, and saved as it is', async () => {
  await changingRule(async (page) => {
    assert.equal(await chosen(page, 'Priority'), 'P1');
    await press(page, 'Save and approve');
    assert.equal((await saves(page)).at(-1).detail.content.priority, 'P1');
  }, { of: approved({ priority: 'P1' }) });
});

test('the chosen project leaves the list: the form still names it', async () => {
  await changingRule(async (page, data) => {
    await supply(page, { view: { ...data, projects: projects({ [WEBSHOP.id]: null }) } });
    assert.match(await chosen(page, 'Project'), /^webshop \(not in the list any more\)$/);
  }, { of: approved({ project: { ...WEBSHOP } }) });
});

test('while the save is on its way, the chosen project stays as it was, like the sentence about it (US3-2)', async () => {
  await written(async (page, data) => {
    await press(page, 'Save and approve');
    await supply(page, { view: { ...data, projects: projects({ [DOCS_SITE.id]: false }) } });
    assert.equal(await chosen(page, 'Project'), 'docs-site (public)');
    await assertSays(page, 'The project is public, so everyone can read the rule there.');
  }, { values: { Project: 'docs-site (public)' } });
});

test('the public statement follows the project that is chosen (US5-8, FR-014)', async () => {
  const [STATEMENT, LATER] = ['The project is public, so everyone can read the rule there.', 'Studio asks you about public projects after you save.'];
  await written(async (page) => {
    await assertNot(page, STATEMENT, LATER);
    await write(page, { Project: 'docs-site (public)' });
    await assertSays(page, STATEMENT);
    // A new rule has no source that could be left out.
    await assertNot(page, LATER, 'Where it comes from is left out.');
    await toggle(page, 'All projects');
    await assertSays(page, LATER);
    await assertNot(page, STATEMENT);
    await toggle(page, 'One project');
    await write(page, { Project: 'docs-site (public)' });
    await press(page, 'Save and approve');
    assert.deepEqual(await saves(page), [SAVE({ ...NEW, project: DOCS_SITE.id, publicStatement: true })]);
  });
});

test('for all projects, and no project is public: nothing is said about public projects', async () => {
  await written(async (page) => {
    await toggle(page, 'All projects');
    await assertNot(page, 'public projects', 'Public projects');
  }, { more: { projects: projects({ [DOCS_SITE.id]: false, [STARTER_KIT.id]: false }) } });
});

test('a rule for one public project: with a source it is left out, with a link public projects are asked about later', async () => {
  const own = forDocs();
  await changingRule((page) => assertSays(page, 'The project is public, so everyone can read the rule there.', 'Where it comes from is left out.'), { of: own });
  await changingRule(async (page) => {
    await assertSays(page, 'Studio asks you about public projects after you save.');
    await assertNot(page, 'everyone can read');
  }, { of: { ...own, links: [LINK] } });
});

test('what public projects lose by saving is said before it, with its text (FR-040)', async () => {
  const had = approved({ appliesToPublicProject: true, publicApproval: PUBLIC_YES });
  await changingRule(async (page) => {
    await assertSays(page, 'Public projects lose a rule by saving', had.text);
    await toggle(page, 'One project');
    await write(page, { Project: 'webshop' });
    await assertSays(page, 'Public projects lose a rule by saving');
  }, { of: had });
  await changingRule((page) => assertNot(page, 'lose a rule'), { of: approved({ appliesToPublicProject: true }) });
});

// ---- problems at their field ----

test('an empty text and reason: each says it at its field, the first has the focus, and nothing is sent (US5-5)', async () => {
  await adding(async (page) => {
    await press(page, 'Save and approve');
    const [text, reason] = [await errorAt(page, 'The rule'), await errorAt(page, 'Why')];
    assert.ok(text !== '' && reason !== '', `both say what is missing: ${JSON.stringify([text, reason])}`);
    assert.deepEqual([await focusedField(page), await saves(page)], ['The rule', []]);
    await write(page, { 'The rule': WORDS });
    assert.deepEqual([await errorAt(page, 'The rule'), await errorAt(page, 'Why')], ['', reason], 'an edit ends the problem of its field alone');
    await press(page, 'Save and approve');
    assert.equal(await focusedField(page), 'Why');
  });
});

const PROBLEMS = ['empty', 'too-long', 'too-many', 'character', 'path', 'kinds', 'too-long-in-total', 'nothing-new'];
test('each problem that Kiblet names has a sentence of its own at the field; one that nobody knows gets the general one (FR-023)', async () => {
  const sentences = new Map();
  await written(async (page, data) => {
    await openMore(page);
    for (const [index, problem] of [...PROBLEMS, 'something-else', 'made-up-code'].entries()) {
      await press(page, 'Save and approve');
      await supply(page, { view: { ...data, results: [saveResult(null, 20 + index * 10, { is: 'fields', problems: [{ field: 'paths', problem }] })] } });
      const says = await errorAt(page, 'Files or folders');
      assert.ok(says !== '' && !says.includes(problem.includes('-') ? problem : '\0'), `${problem}: ${says}`);
      assert.equal(await focusedField(page), 'Files or folders', problem);
      sentences.set(problem, says);
    }
    assert.equal(await valueOf(page, 'The rule'), WORDS);
  });
  assert.equal(sentences.get('made-up-code'), sentences.get('something-else'));
  assert.equal(new Set(sentences.values()).size, PROBLEMS.length + 1, JSON.stringify([...sentences]));
});

test('a problem with a field in the closed part opens that part; one with no field of the form is said above it (US5-6)', async () => {
  await written(async (page, data) => {
    await press(page, 'Save and approve');
    const problems = [{ field: 'paths', problem: 'path' }, { field: 'something', problem: 'nothing-new' }];
    await supply(page, { view: { ...data, results: [saveResult(null, 9, { is: 'fields', problems })] } });
    assert.equal(await focusedField(page), 'Files or folders');
    assert.notEqual(await errorAt(page, 'Files or folders'), '');
    const isAbove = await page.evaluate(() => {
      const dialog = globalThis.document.querySelector('studio-rules-screen').shadowRoot.querySelector('ocelle-dialog');
      const [notice, field] = [dialog.querySelector('ocelle-notice'), dialog.querySelector('ocelle-form-textarea')];
      return notice !== null && (notice.compareDocumentPosition(field) & 4) !== 0;
    });
    await assertSays(page, 'Nothing here is different from the version that counts now.');
    assert.ok(isAbove, 'a notice above the first field');
    assert.deepEqual([await valueOf(page, 'The rule'), await valueOf(page, 'Why')], [WORDS, REASON]);
  });
});

test('a problem with the kinds: the group is described by it, and its first toggle has the focus', async () => {
  await written(async (page) => {
    assert.equal(await focusedField(page), 'code');
    const says = await (await control(page, 'Kinds of work', 'group')).evaluate((group) => {
      const root = group.getRootNode();
      const ids = (group.getAttribute('aria-describedby') ?? '').split(' ').filter((id) => id !== '');
      return [...ids.map((id) => root.getElementById(id)), ...(group.ariaDescribedByElements ?? [])].map((each) => each?.textContent.trim() ?? '').join(' ');
    });
    assert.match(says, /project/, 'it says that the project does not have such a kind');
    const seen = await page.evaluate(() => globalThis.rulesGallery.words());
    assert.ok(seen.includes('The project does not have this kind of work.'), `a person sees it too: ${seen}`);
  }, { outcome: { is: 'fields', problems: [{ field: 'kinds', problem: 'kinds' }] } });
});

// ---- the kinds of work ----

test('a kind that is switched on and at once off is off: both clicks count (phase 4, ARCH-004)', async () => {
  await adding(async (page) => {
    await openMore(page);
    await toggle(page, 'code', 2);
    assert.deepEqual(await kindsOf(page), ['code: false', 'text: false']);
    await toggle(page, 'code', 3);
    assert.deepEqual(await kindsOf(page), ['code: true', 'text: false']);
    assert.deepEqual(await saves(page), []);
  });
});

test('a double click on "Go on with the new state" does not save what appears there', async () => {
  await changing(async (page, data) => {
    await supply(page, { view: { ...data, details: [detail(plain, 9, { inForce: approved({ id: 'v-now', rule: plain.rule }) })] } });
    const goOn = await control(page, 'Go on with the new state', 'button');
    const { x, y, width, height } = await goOn.boundingBox();
    await page.mouse.dblclick(x + width / 2, y + height / 2);
    await atRest(page);
    await control(page, 'Save and approve', 'button');
    assert.deepEqual(await saves(page), []);
  });
});

test('kinds that the project does not have stay and are named, until each is switched off (FR-021)', async () => {
  await changing(async (page) => {
    assert.deepEqual(await kindsOf(page), ['code: true', 'text: false', 'music: true']);
    await assertSays(page, 'This project does not have this kind of work: music');
    await write(page, { Project: 'docs-site (public)' });
    assert.deepEqual(await kindsOf(page), ['code: true', 'text: false', 'music: true']);
    await toggle(page, 'music');
    assert.deepEqual(await kindsOf(page), ['code: true', 'text: false']);
    await assertNot(page, 'does not have this kind of work');
  }, { of: version({ kinds: ['code', 'music'] }) });
});

test('a rule that is only for some work or files shows them at once', async () => {
  await changing(async (page) => {
    assert.deepEqual([await kindsOf(page), await valueOf(page, 'Files or folders')], [['code: true', 'text: false'], 'src/']);
  });
});

// ---- hidden characters and carriage returns ----

test('a hidden character: its field with the warning and the mark, and nothing is sent before "Save it anyway" (US5-7)', async () => {
  await written(async (page) => {
    await press(page, 'Save and approve');
    assert.deepEqual(await saves(page), []);
    await assertSays(page, 'This rule has a character you cannot see', 'Look at: the rule.', 'zero-width space');
    assert.deepEqual(await marksOf(page), { marks: 1, unwarned: 0 });
    assert.deepEqual([...(await modal(page)).actions].sort(), ['Back', 'Save it anyway']);
    await press(page, 'Back');
    assert.equal(await valueOf(page, 'The rule'), `${WORDS}${HIDDEN}`);
    await press(page, 'Save and approve');
    await press(page, 'Save it anyway');
    assert.deepEqual(await saves(page), [SAVE({ ...NEW, text: `${WORDS}${HIDDEN}` })]);
  }, { values: { 'The rule': `${WORDS}${HIDDEN}` } });
});

test('hidden characters in the reason, the source, a kind, a file and a link: the check names each field and marks it', async () => {
  const of = version({ reason: `a${HIDDEN}`, source: `b${HIDDEN}`, kinds: [`c${HIDDEN}`], paths: [`d${HIDDEN}`], links: [{ ...LINK, part: `e${HIDDEN}` }] });
  await changing(async (page) => {
    await press(page, 'Save and approve');
    await assertSays(page, 'Look at: why, where it comes from, the files, the kind of work, a link.');
    const { marks, unwarned } = await marksOf(page);
    assert.ok(marks >= 5, `${marks} marks`);
    assert.equal(unwarned, 0);
  }, { of });
});

test('a carriage return: the form says that an edit removes it, for its own field alone (D6)', async () => {
  const SAYS = 'has a carriage return';
  const of = version({ text: 'One.\rTwo.', reason: 'Plain.' });
  await changing(async (page) => {
    await assertSays(page, SAYS);
    await write(page, { Why: REASON });
    await assertSays(page, SAYS);
    await write(page, { 'The rule': 'One. Two.' });
    await assertNot(page, SAYS);
  }, { of, tile: 'One.' });
});

// ---- a save that is out, and what comes back ----

/** No field can be changed; the part with the kinds and the files is open. */
const assertLocked = async (page, when, isLocked = true) => {
  for (const [label, role] of [['The rule'], ['Why'], ['Files or folders'], ['Project', 'combobox'], ['Priority', 'combobox']]) {
    assert.equal(await (await control(page, label, role)).evaluate((field) => field.disabled || field.readOnly === true), isLocked, `${label}: ${when}`);
  }
  for (const name of ['code', 'text', 'One project', 'All projects']) assert.equal(await (await control(page, name, 'button')).evaluate((each) => each.disabled || each.getAttribute('aria-disabled') === 'true'), isLocked, `${name}: ${when}`);
};

test('while the save is on its way nothing can be written, and it says so (US5-11)', async () => {
  await written(async (page, data) => {
    await openMore(page);
    await press(page, 'Save and approve');
    for (const [outcome, words] of [[null, 'Your rule is on its way'], [{ is: 'proof' }, 'Studio asks for your password in its own window']]) {
      if (outcome !== null) await supply(page, { view: { ...data, results: [saveResult(null, 9, outcome)] } });
      await assertSays(page, words);
      await assertLocked(page, words);
      assert.deepEqual((await modal(page)).actions.filter((each) => each !== 'Cancel'), []);
      assert.equal(await page.locator('studio-rules-screen input[type="password"]').count(), 0);
    }
  });
});

for (const [what, outcome, says, actions, values = {}] of [
  ['the proof was not given', { is: 'no-proof' }, 'Nothing was sent to your agents', ['Save and approve']],
  ['a refusal', refused('something-else'), 'You can save it again.', ['Save and approve']],
  ['a refusal that does not fit a save', refused('answered', { answer: { yes: true, by: 'Eve', at: '2026-12-30T09:40:00Z' } }), 'You can save it again.', ['Save and approve']],
  ['a changed record, which does not fit either', refused('record-changed'), 'You can save it again.', ['Save and approve']],
  ['a short break', refused('wait', { seconds: 30 }), 'Try again in 30 seconds.', ['Save and approve']],
  ['it was not stored', { is: 'not-stored' }, 'The rule was not saved.', ['Save and approve']],
  ['it was lost', { is: 'lost' }, 'Studio does not know if the rule was saved', ['Check if it was saved']],
  ['the check did not work', { is: 'not-checked' }, 'Checking it did not work.', ['Check if it was saved']],
  ['the sign-in ended', { is: 'signed-out' }, 'Your sign-in to Kiblet has ended', ['Sign in again']],
  ['a separate yes', refused('separate-yes'), 'Public projects need a yes of their own for this rule', ['Save without the public project'], { Project: 'docs-site (public)' }],
]) {
  test(`the save comes back, ${what}: its sentence, its action, and all that was written (US5-12 to US5-14)`, async () => {
    await written(async (page) => {
      await assertSays(page, says);
      const offered = (await modal(page)).actions.filter((each) => each !== 'Cancel');
      assert.deepEqual(offered, actions);
      assert.deepEqual([await valueOf(page, 'The rule'), await valueOf(page, 'Why')], [WORDS, REASON]);
    }, { outcome, values });
  });
}

test('a lost save: one event for the check, and Studio says that it is checking (US5-13)', async () => {
  await written(async (page, data) => {
    await press(page, 'Check if it was saved');
    assert.deepEqual((await saves(page)).slice(1), [{ name: 'studio-rule-check-save', detail: { rule: null } }]);
    await assertSays(page, 'Studio is checking if the rule was saved');
    assert.equal(await count(page, 'button', 'Check if it was saved'), 0);
    await supply(page, { view: { ...data, results: [saveResult(null, 12, { is: 'not-stored' })] } });
    await assertSays(page, 'The rule was not saved.', 'You can save it again.');
    await press(page, 'Save and approve');
    assert.deepEqual((await saves(page)).slice(2), [SAVE(NEW)]);
  }, { outcome: { is: 'lost' } });
});

test('closed after saving, and the save is lost: the form opens from its message with all that was written (US5-14)', async () => {
  await written(async (page, data) => {
    await press(page, 'Save and approve');
    await page.keyboard.press('Escape');
    await atRest(page);
    assert.equal(await modal(page), null);
    await supply(page, { view: { ...data, results: [saveResult(null, 9, { is: 'lost' })] } });
    const words = await page.evaluate(() => globalThis.rulesGallery.words());
    for (const each of ['Studio does not know if the rule was saved', WORDS]) assert.ok(words.includes(each), `the message: ${words}`);
    await press(page, 'Open this rule');
    assert.deepEqual([await valueOf(page, 'The rule'), await valueOf(page, 'Why')], [WORDS, REASON]);
    await assertSays(page, 'Studio does not know if the rule was saved');
    assert.equal((await saves(page)).length, 1);
  });
});

test('"Add a rule" while a save has no known result: that form opens again (Edge Case)', async () => {
  await written(async (page) => {
    await press(page, 'Save and approve');
    await page.keyboard.press('Escape');
    await atRest(page);
    await press(page, 'Add a rule');
    await assertSays(page, 'Your rule is on its way');
    assert.equal(await valueOf(page, 'The rule'), WORDS);
  });
});

test('after a loss the fields are locked, also while it is checked; not stored: they are free again', async () => {
  await written(async (page, data) => {
    await openMore(page);
    await assertLocked(page, 'lost');
    await press(page, 'Check if it was saved');
    await assertLocked(page, 'it is checked');
    await supply(page, { view: { ...data, results: [saveResult(null, 12, { is: 'not-stored' })] } });
    await assertLocked(page, 'not stored', false);
  }, { outcome: { is: 'lost' } });
});

test('the screen starts with a lost save that it knows nothing of: an empty form with the check alone', async () => {
  await openScreen(gallery, { view: view({ results: [saveResult(null, 9, { is: 'lost' })] }) }, async (page) => {
    await press(page, 'Add a rule');
    await assertSays(page, 'Studio does not know if the rule was saved');
    assert.deepEqual([await valueOf(page, 'The rule'), await valueOf(page, 'Why')], ['', '']);
    assert.deepEqual((await modal(page)).actions.filter((each) => each !== 'Cancel'), ['Check if it was saved']);
  });
});

// ---- the version that the form was opened with is over (data-model.md, "Cases of the form") ----

const BY = { yes: true, by: 'Eve', at: '2026-12-30T09:40:00Z' };
for (const [what, open, news, says] of [
  ['answered by somebody else', changing, detail({ ...plain, state: 'approved', answer: BY }, 9), ['This rule was already answered', 'Eve']],
  ['a waiting rule is gone', changing, detail(plain, 9, 'gone'), ['This rule no longer waits for you']],
  ['an approved rule is gone', changingRule, ruleDetail(rule, 9, 'gone'), ['does not count any more']],
  ['another state', changing, detail({ ...plain, state: 'paused' }, 9), ['Studio does not know the state of this rule', 'paused']],
]) {
  test(`${what}: the form says so, keeps what was written, and offers only "Write it as a new rule"`, async () => {
    await open(async (page, data) => {
      await write(page, { 'The rule': WORDS });
      await supply(page, { view: { ...data, details: [news] } });
      await assertSays(page, ...says);
      await assertNot(page, 'This rule has changed');
      assert.deepEqual((await modal(page)).actions.filter((each) => each !== 'Cancel'), ['Write it as a new rule']);
      assert.equal(await valueOf(page, 'The rule'), WORDS);
      await press(page, 'Write it as a new rule');
      assert.deepEqual([(await modal(page)).title, await valueOf(page, 'The rule'), await focusedField(page), await saves(page)], ['Add a rule', WORDS, 'The rule', []]);
    });
  });
}

/** What the form says of a save that can come: what counts then, what goes away, and what public projects get or lose. */
const OF_SAVING = ['is saved and approved', 'goes away', 'go away', 'counts until you save', 'counts as soon as', 'Saving ends', 'lose a rule by saving', 'everyone can read', 'is left out', 'after you save'];
const old = approved({ id: 'v-old-1', rule: 'r-old', text: 'An older rule.', project: null, appliesToPublicProject: true, publicApproval: PUBLIC_YES });
const ENDS = { ends: [{ link: LINK, version: old, waiting: { id: 'v-old-2', version: version({ id: 'v-old-2', rule: 'r-old', text: 'A newer one that waits.' }) } }] };
const WAITS = { waiting: { id: plain.id, version: plain } };
for (const [what, open, content, news, said] of [
  ['row 7', changing, ENDS, detail({ ...plain, state: 'approved', answer: BY }, 9, ENDS), 4],
  ['row 8', changing, ENDS, detail(plain, 9, 'gone'), 4],
  ['row 12', changing, ENDS, detail({ ...plain, state: 'paused' }, 9, ENDS), 4],
  ['row 8, an approved rule', changingRule, WAITS, ruleDetail(rule, 9, 'gone'), 2],
  ['row 12, an approved rule', changingRule, WAITS, ruleDetail({ ...rule, state: 'paused' }, 9, WAITS), 2],
]) {
  test(`${what}: the form does not say what saving does, also not that the proposal goes away ("Cases of the form")`, async () => {
    await open(async (page, data) => {
      const before = await modalText(page);
      assert.ok(OF_SAVING.filter((each) => before.includes(each)).length >= said, `as long as it can be saved it is said: ${before}`);
      await supply(page, { view: { ...data, details: [news] } });
      await assertNot(page, ...OF_SAVING);
      assert.deepEqual((await modal(page)).actions.filter((each) => each !== 'Cancel'), ['Write it as a new rule']);
    }, { content });
  });
}

test('the empty form of a rule that is there already, and it was not stored: only closing, and it says how to go on', async () => {
  await openScreen(gallery, { view: view({ proposals: read([proposal(plain)]), results: [saveResult(plain.rule, 6, { is: 'lost' })] }) }, async (page) => {
    await press(page, 'Add a rule');
    await press(page, 'Check if it was saved');
    await supply(page, { view: view({ proposals: read([proposal(plain)]), results: [saveResult(plain.rule, 9, { is: 'not-stored' })] }) });
    await assertSays(page, 'The rule was not saved.', 'open the rule again');
    await assertNot(page, 'You can save it again.', ...OF_SAVING);
    assert.deepEqual((await modal(page)).actions, ['Cancel']);
  });
});

test('the screen starts with a save that was refused: its message says so, and not that it can be saved again', async () => {
  for (const [about, title] of [[plain.rule, 'New rule'], [null, 'Add a rule']]) {
    const data = view({ proposals: read([proposal(plain)]), details: [detail(plain, 3)], results: [saveResult(about, 6, refused('something-else'))] });
    await openScreen(gallery, { view: data }, async (page) => {
      const notices = page.locator('studio-rules-screen ocelle-notice');
      assert.equal(await notices.count(), 1, 'one message');
      const text = await notices.innerText();
      assert.ok(text.includes('Kiblet did not take') && !text.includes('You can save it again.'), text);
      await press(page, 'Open this rule');
      assert.equal((await modal(page)).title, title);
      assert.equal(await notices.count(), 0, 'the message is gone');
    });
  }
});

test('a hidden character in the name of who answered, or in a state: its mark, and a warning before it (FR-009)', async () => {
  for (const over of [{ state: 'approved', answer: { ...BY, by: `Eve${HIDDEN}` } }, { state: `pau${HIDDEN}sed` }]) {
    await changing(async (page, data) => {
      await supply(page, { view: { ...data, details: [detail({ ...plain, ...over }, 9)] } });
      await assertSays(page, 'zero-width space');
      const { marks, unwarned } = await marksOf(page);
      assert.ok(marks >= 1, 'there is a mark');
      assert.equal(unwarned, 0);
    });
  }
});

test('the text of a rule that this one goes against is missing: the form says so, and does not save', async () => {
  await changing(async (page, data) => {
    await supply(page, { view: { ...data, details: [detail(plain, 9, { clashes: [{ link: LINK, other: null }] })] } });
    await press(page, 'Go on with the new state');
    await assertSays(page, 'Studio cannot show');
    assert.deepEqual((await modal(page)).actions.filter((each) => each !== 'Cancel'), []);
  });
});

// ---- new data ----

test('the version in force changes: the form says so, shows no saving, and keeps the text (US5-10)', async () => {
  await changing(async (page, data) => {
    await write(page, { 'The rule': WORDS });
    await supply(page, { view: { ...data, details: [detail(plain, 9, { inForce: approved({ id: 'v-now', rule: plain.rule, text: 'The version that counts since then.' }) })] } });
    await assertSays(page, 'This rule has changed', 'The version that counts now', 'The version that counts since then.');
    assert.deepEqual((await modal(page)).actions.filter((each) => each !== 'Cancel'), ['Go on with the new state']);
    assert.equal(await valueOf(page, 'The rule'), WORDS);
    await press(page, 'Go on with the new state');
    await press(page, 'Save and approve');
    assert.deepEqual(await saves(page), [SAVE({ rule: plain.rule, seenVersion: 'v-now', order: 9, ...contentIn(plain), text: WORDS })]);
  });
});

test('the chosen project becomes public: the form names it', async () => {
  await written(async (page, data) => {
    await supply(page, { view: { ...data, projects: projects({ [WEBSHOP.id]: true }) } });
    await assertSays(page, 'webshop is public now.');
    assert.equal(await count(page, 'button', 'Save and approve'), 0);
  });
});

test('the kinds of work of the chosen project change: the form says so', async () => {
  await written(async (page, data) => {
    await supply(page, { view: { ...data, projects: projects().map((each) => ({ ...each, kinds: ['code', 'music'] })) } });
    await assertSays(page, 'This rule has changed', 'The kinds of work of the project have changed.');
    await assertNot(page, 'is private now', 'is public now');
    assert.equal(await count(page, 'button', 'Save and approve'), 0);
  });
});

test('Kiblet does not answer, or the sign-in ends: what was written stays, without saving (US7-4, US7-6)', async () => {
  await written(async (page) => {
    await openMore(page);
    for (const [status, words] of [['offline', 'Studio cannot reach your Kiblet'], ['signed-out', 'Your sign-in to Kiblet has ended']]) {
      await supply(page, { status });
      await assertSays(page, words);
      assert.equal(await count(page, 'button', 'Save and approve'), 0);
      assert.equal(await valueOf(page, 'The rule'), WORDS);
      await assertLocked(page, status);
    }
    await supply(page, { status: 'ready' });
    await assertLocked(page, 'ready', false);
    await press(page, 'Save and approve');
    assert.deepEqual(await saves(page), [SAVE(NEW)]);
  });
});

test('new data while a person writes: the letters, the place of the cursor and the focus stay', async () => {
  await adding(async (page, data) => {
    const field = await control(page, 'The rule');
    await field.focus();
    await page.keyboard.type('One three');
    for (let step = 0; step < 5; step += 1) await page.keyboard.press('ArrowLeft');
    await supply(page, { view: { ...data, proposals: read([]) } });
    await page.keyboard.type('two ');
    await atRest(page);
    assert.deepEqual([await field.inputValue(), await focusedField(page)], ['One two three', 'The rule']);
  });
});

// ---- closing ----

test('Escape, Cancel and the close button close a form with text and send nothing; a click outside does nothing (US5-9)', async () => {
  for (const leave of [(page) => page.keyboard.press('Escape'), (page) => press(page, 'Cancel'), (page) => press(page, 'Close')]) {
    await written(async (page) => {
      await page.mouse.click(5, 5);
      await atRest(page);
      assert.equal(await valueOf(page, 'The rule'), WORDS);
      await leave(page);
      await atRest(page);
      assert.deepEqual([await modal(page), await saves(page)], [null, []]);
      await press(page, 'Add a rule');
      assert.equal(await valueOf(page, 'The rule'), '');
    });
  }
});

test('a rule is shown literally while it is written and while it is checked: no element and no link comes from it', async () => {
  const text = `<b>x</b> [a](https://example.org)${HIDDEN}`;
  await written(async (page) => {
    assert.equal(await valueOf(page, 'The rule'), text);
    await press(page, 'Save and approve');
    await assertSays(page, '<b>x</b> [a](https://example.org)');
    assert.equal(await page.locator('studio-rules-screen ocelle-dialog').locator('b, a').count(), 0);
  }, { values: { 'The rule': text } });
});

test('a waiting rule for a public project is changed: the statement, and the yes goes with the save', async () => {
  const own = publicVersion();
  const data = view({ proposals: read([proposal(own)]), details: [detail(own, 5)], previews: [{ version: own.id, order: 6, content: [] }] });
  await openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, own.text);
    await press(page, 'Change the text');
    await assertSays(page, 'The project is public, so everyone can read the rule there.', 'Where it comes from is left out.');
    await press(page, 'Save and approve');
    assert.deepEqual(await saves(page), [SAVE({ rule: own.rule, order: 5, ...contentIn(own), publicStatement: true })]);
  });
});
