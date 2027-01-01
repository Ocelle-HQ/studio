// Where the focus goes (plan D16, FR-034): each row of the two tables in data-model.md. The rows of a
// modal that closes run with and without reduced motion. The focus is never on `body` at the end.
/* global document */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { startGallery, supply } from '../support/gallery.mjs';
import * as dataHelpers from '../support/data.mjs';
import { approved, detail, five, preview, proposal, publicVersion, read, result, version, view } from '../support/data.mjs';
import * as screenHelpers from '../support/screen.mjs';
import { atRest, focusTab, focused, modal, openScreen, openTile, press, selectedTab, theOne } from '../support/screen.mjs';

// The base of this phase does not have all helpers. So the new ones are looked up when a test uses them, not while the file
// loads: there each test runs, and fails for what the screen does not do.
const refused = (...of) => dataHelpers.refused(...of);
const ruleDetail = (...of) => dataHelpers.ruleDetail(...of);
const openRule = (...of) => screenHelpers.openRule(...of);
const load = async (name) => (existsSync(new URL(name, import.meta.url)) ? import(new URL(name, import.meta.url).href) : {});
const later = { ...(await load('../support/forms.mjs')), ...(await load('../support/questions.mjs')) };
const the = (name) => (...of) => {
  assert.equal(typeof later[name], 'function', `test/support has ${name}()`);
  return later[name](...of);
};
const [write, toggle, openMore, focusedField, saveResult, question, summary, questionDetail, questionResult] = ['write', 'toggle', 'openMore', 'focusedField', 'saveResult', 'question', 'summary', 'questionDetail', 'questionResult'].map(the);

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

const [, first, second, third] = five();
const plain = version();

/** The mosaic with three rules; the second one is open. */
const openSecond = (use, options = {}, details = [detail(second, 5)]) => {
  const data = view({ proposals: read([first, second, third]), details });
  return openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, second.text);
    return use(page, data);
  }, options);
};

const assertStart = async (page, where, words) => {
  const now = await focused(page);
  assert.deepEqual([now.start, now.inDialog], [true, where === 'modal'], `a start line of the ${where}; it is on ${JSON.stringify(now)}`);
  assert.ok(now.name.includes(words), `the start line names "${words}": ${now.name}`);
};
const assertTile = async (page, { text }) => {
  const now = await focused(page);
  assert.ok(now.tag === 'ocelle-action-row' && now.name.includes(text), `the tile "${text}"; it is on ${JSON.stringify(now)}`);
};
const assertTab = async (page, words) => {
  const now = await focused(page);
  assert.ok(now.tag === 'ocelle-tab' && now.name.startsWith(words), `the tab "${words}"; it is on ${JSON.stringify(now)}`);
  assert.ok((await selectedTab(page)).startsWith(words), 'that tab is the selected one');
};
const stored = (of, action = 'approve') => result(of, action, 9, { is: 'stored', version: null });

// ---- a modal closes ----

for (const reducedMotion of ['reduce', 'no-preference']) {
  const how = reducedMotion === 'reduce' ? 'with reduced motion' : 'with motion';

  test(`Escape and the close button: the tile that opened it, ${how}`, async () => {
    await openSecond(async (page) => {
      await page.keyboard.press('Escape');
      await atRest(page);
      await assertTile(page, second);
      await openTile(page, second.text);
      await press(page, 'Close');
      await assertTile(page, second);
    }, { reducedMotion });
  });

  test(`Escape when that tile is gone: the one that took its place, ${how}`, async () => {
    await openSecond(async (page, data) => {
      await supply(page, { view: { ...data, proposals: read([first, third]) } });
      await page.keyboard.press('Escape');
      await atRest(page);
      await assertTile(page, third);
    }, { reducedMotion });
  });

  for (const [what, left, check] of [
    ['its tile is still there', [first, second, third], (page) => assertTile(page, second)],
    ['its tile is gone: the one that took its place', [first, third], (page) => assertTile(page, third)],
    ['it was the last one: the last that is left', [first], (page) => assertTile(page, first)],
    ['no tile is left: the selected tab', [], (page) => assertTab(page, 'Waiting for you')],
  ]) {
    test(`a stored answer closes the modal, ${what}, ${how}`, async () => {
      await openSecond(async (page, data) => {
        await press(page, 'Approve');
        await supply(page, { view: { ...data, proposals: read(left), results: [stored(second)] } });
        await check(page);
      }, { reducedMotion });
    });
  }
}

test('a stored answer, and the tile goes away a moment later: the focus is not lost with it', async () => {
  await openSecond(async (page, data) => {
    await press(page, 'Approve');
    await supply(page, { view: { ...data, results: [stored(second)] } });
    await assertTile(page, second);
    await supply(page, { view: { ...data, proposals: read([first, third]), results: [stored(second)] } });
    await assertTile(page, third);
  });
});

test('a stored answer, and the tile goes away while the modal still closes', async () => {
  await openSecond(async (page, data) => {
    await press(page, 'Approve');
    await page.evaluate(async ([one, two]) => {
      const screen = document.querySelector('studio-rules-screen');
      screen.view = one;
      await screen.updateComplete;
      screen.view = two;
    }, [{ ...data, results: [stored(second)] }, { ...data, proposals: read([first, third]), results: [stored(second)] }]);
    await atRest(page);
    await assertTile(page, third);
  }, { reducedMotion: 'no-preference' });
});

test('a modal that is closed while Kiblet does not answer: the start line of that state', async () => {
  await openSecond(async (page) => {
    await supply(page, { status: 'offline' });
    await page.keyboard.press('Escape');
    await atRest(page);
    await assertStart(page, 'screen', 'Studio cannot reach your Kiblet');
  });
});

// ---- nothing closes ----

test('opening: the start line of the modal, which names the project and who proposed the rule', async () => {
  await openSecond((page) => assertStart(page, 'modal', 'Claude Code on webshop'));
});

test('an answer is sent, and its result comes: the start line', async () => {
  await openSecond(async (page, data) => {
    await press(page, 'Approve');
    await assertStart(page, 'modal', 'Claude Code');
    await supply(page, { view: { ...data, results: [result(second, 'approve', 9, { is: 'signed-out' })] } });
    await theOne(page, 'button', 'Sign in again');
    await assertStart(page, 'modal', 'Claude Code');
  });
});

for (const [what, change] of [
  ['the details changed', (data) => ({ view: { ...data, details: [detail({ ...second, reason: 'Another one.' }, 9)] } })],
  ['a text is missing', (data) => ({ view: { ...data, details: [detail(second, 9, { ends: [{ id: 'v-x-1', version: null, waiting: null }] })] } })],
  ['the details could not be read', (data) => ({ view: { ...data, details: [detail(second, 9, 'unread')] } })],
  ['it no longer waits', (data) => ({ view: { ...data, details: [detail(second, 9, 'gone')] } })],
  ['Kiblet does not answer', () => ({ status: 'offline' })],
  ['the sign-in has ended', () => ({ status: 'signed-out' })],
]) {
  test(`another state of the modal: the start line, when the button with the focus goes away: ${what}`, async () => {
    await openSecond(async (page, data) => {
      await (await theOne(page, 'button', 'Approve')).focus();
      await supply(page, change(data));
      await assertStart(page, 'modal', 'Claude Code');
    });
  });
}

test('a preview that is lost: the start line, when "Approve" goes away', async () => {
  const own = publicVersion();
  const data = view({ proposals: read([proposal(own)]), details: [detail(own, 5)], previews: [preview(own, 6)] });
  await openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, own.text);
    await (await theOne(page, 'button', 'Approve')).focus();
    await supply(page, { view: { ...data, previews: [preview(own, 9, 'unread')] } });
    await assertStart(page, 'modal', 'docs-site');
    await press(page, 'Read it again');
    await assertStart(page, 'modal', 'docs-site');
  });
});

test('a control that has the focus and stays keeps it', async () => {
  await openSecond(async (page, data) => {
    await (await theOne(page, 'button', 'Close')).focus();
    await supply(page, { view: { ...data, details: [detail({ ...second, reason: 'Another one.' }, 9)] } });
    await theOne(page, 'button', 'Go on with the new state');
    const { tag, inner } = await focused(page);
    assert.deepEqual([tag, inner], ['ocelle-dialog', 'Close'], 'the close button belongs to the dialog itself');
  });
});

test('"Go on with the new state" and "Read it again": the start line', async () => {
  await openSecond(async (page, data) => {
    await supply(page, { view: { ...data, details: [detail({ ...second, reason: 'Another one.' }, 9)] } });
    await press(page, 'Go on with the new state');
    await assertStart(page, 'modal', 'Claude Code');
    await supply(page, { view: { ...data, details: [detail(second, 12, 'unread')] } });
    await press(page, 'Read it again');
    await assertStart(page, 'modal', 'Claude Code');
  });
});

test('"Reject": the start line of the confirmation; Back and Escape: "Reject" again', async () => {
  await openSecond(async (page) => {
    for (const leave of [() => press(page, 'Back'), () => page.keyboard.press('Escape')]) {
      await press(page, 'Reject');
      await assertStart(page, 'modal', 'You cannot take a rejection back');
      await leave();
      await atRest(page);
      const { tag, name } = await focused(page);
      assert.deepEqual([tag, name], ['ocelle-button', 'Reject']);
    }
  });
});

test('a changed state during the confirmation: the start line of the rule', async () => {
  await openSecond(async (page, data) => {
    await press(page, 'Reject');
    await supply(page, { view: { ...data, details: [detail({ ...second, reason: 'Another one.' }, 9)] } });
    await assertStart(page, 'modal', 'Claude Code');
  });
});

test('the short message is closed: the selected tab', async () => {
  await openSecond(async (page, data) => {
    await press(page, 'Approve');
    await supply(page, { view: { ...data, proposals: read([first, third]), results: [stored(second)] } });
    await press(page, 'Close this message');
    await assertTab(page, 'Waiting for you');
  });
});

test('"Try again" above the tabs works: the message goes, and the focus is on the selected tab', async () => {
  const items = [first, second];
  await openScreen(gallery, { view: view({ proposals: { state: 'out-of-date', items } }) }, async (page) => {
    await press(page, 'Try again');
    await supply(page, { view: view({ proposals: read(items) }) });
    await assertTab(page, 'Waiting for you');
  });
});

for (const [status, words] of [
  ['offline', 'Studio cannot reach your Kiblet'],
  ['signed-out', 'Your sign-in to Kiblet has ended'],
]) {
  test(`the whole screen becomes "${status}": its start line; back to the rules: the selected tab`, async () => {
    await openScreen(gallery, { view: view({ proposals: read([first]) }) }, async (page) => {
      await focusTab(page);
      await supply(page, { status });
      await assertStart(page, 'screen', words);
      await press(page, status === 'offline' ? 'Try again' : 'Sign in again');
      await supply(page, { status: 'ready' });
      await assertTab(page, 'Waiting for you');
    });
  });
}

test('the first reading ends in a failure: the start line of that state', async () => {
  await openScreen(gallery, { status: 'error', view: null }, async (page) => {
    await (await theOne(page, 'button', 'Try again')).focus();
    await supply(page, { status: 'loading' });
    await assertStart(page, 'screen', 'The rules are being read');
    await supply(page, { status: 'error' });
    await assertStart(page, 'screen', 'The rules could not be read');
  });
});

test('"See approved rules": the selected tab, which is "Approved" now', async () => {
  await openScreen(gallery, { view: view() }, async (page) => {
    await press(page, 'See approved rules');
    await assertTab(page, 'Approved');
  });
});

test('the tile with the focus goes away without a modal: the one that took its place', async () => {
  await openSecond(async (page, data) => {
    await page.keyboard.press('Escape');
    await atRest(page);
    await assertTile(page, second);
    await supply(page, { view: { ...data, proposals: read([first, third]) } });
    await assertTile(page, third);
  });
});

test('a result after closing leaves the focus where it is', async () => {
  await openSecond(async (page, data) => {
    await press(page, 'Approve');
    await page.keyboard.press('Escape');
    await atRest(page);
    await focusTab(page);
    await supply(page, { view: { ...data, proposals: read([first, third]), results: [stored(second)] } });
    await theOne(page, 'button', 'Close this message');
    await assertTab(page, 'Waiting for you');
  });
});

test('new data takes no focus from outside of the screen', async () => {
  await openScreen(gallery, { view: view({ proposals: read([proposal(plain)]) }) }, async (page) => {
    await page.evaluate(() => {
      const outside = document.createElement('button');
      outside.textContent = 'Outside';
      document.querySelector('[data-page]').append(outside);
      outside.focus();
    });
    await supply(page, { status: 'offline' });
    await theOne(page, 'button', 'Check the address');
    await supply(page, { status: 'ready' });
    assert.equal((await focused(page)).tag, 'button');
  });
});

// ---- how an answer went, approved rules and public projects (phase 4) ----

for (const [what, outcome] of [
  ['a proof is needed', () => ({ is: 'proof' })],
  ['the proof was not given', () => ({ is: 'no-proof' })],
  ['it was lost', () => ({ is: 'lost' })],
  ['it was refused', () => refused('rule-ended')],
]) {
  test(`an answer comes back, ${what}: the start line`, async () => {
    await openSecond(async (page, data) => {
      await press(page, 'Approve');
      await supply(page, { view: { ...data, results: [result(second, 'approve', 9, outcome())] } });
      await assertStart(page, 'modal', 'Claude Code');
    });
  });
}

test('a rule is opened from its message: the start line, and after closing its tile', async () => {
  await openSecond(async (page, data) => {
    await press(page, 'Approve');
    await page.keyboard.press('Escape');
    await atRest(page);
    await supply(page, { view: { ...data, results: [result(second, 'approve', 9, { is: 'lost' })] } });
    await assertTile(page, second);
    await press(page, 'Open this rule');
    await assertStart(page, 'modal', 'Claude Code');
    await page.keyboard.press('Escape');
    await atRest(page);
    await assertTile(page, second);
  });
});

test('newer data settles a message while its button has the focus: the selected tab', async () => {
  await openSecond(async (page, data) => {
    await press(page, 'Approve');
    await page.keyboard.press('Escape');
    await atRest(page);
    const lost = { ...data, results: [result(second, 'approve', 9, { is: 'lost' })] };
    await supply(page, { view: lost });
    await (await theOne(page, 'button', 'Open this rule')).focus();
    await supply(page, { view: { ...lost, details: [detail(second, 12, 'gone')] } });
    await assertTab(page, 'Waiting for you');
  });
});

const mine = approved({ id: 'v-dates-2', rule: 'r-dates', number: 2, text: publicVersion().text, project: publicVersion().project, appliesToPublicProject: true });
const other = approved();
const rulesData = () => view({ rules: read([mine, other]), details: [ruleDetail(mine, 5)], previews: [preview(mine, 6)] });

test('"Stop this rule": the start line of the confirmation; Back and Escape: "Stop this rule" again', async () => {
  await openRule(gallery, rulesData(), mine, async (page) => {
    for (const leave of [() => press(page, 'Back'), () => page.keyboard.press('Escape').then(() => atRest(page))]) {
      await press(page, 'Stop this rule');
      await assertStart(page, 'modal', 'No project gets it any more.');
      await leave();
      const now = await focused(page);
      assert.deepEqual([now.tag, now.name], ['ocelle-button', 'Stop this rule']);
    }
  });
});

for (const reducedMotion of ['reduce', 'no-preference']) {
  test(`a rule is stopped: the tile that took its place, in the tab "Approved", ${reducedMotion}`, async () => {
    await openRule(gallery, rulesData(), mine, async (page) => {
      await press(page, 'Stop this rule');
      await press(page, 'Stop this rule');
      await supply(page, { view: { ...rulesData(), rules: read([other]), results: [stored(mine, 'stop')] } });
      await assertTile(page, other);
      assert.ok((await selectedTab(page)).startsWith('Approved'));
    }, { reducedMotion });
  });

  test(`the question about public projects takes the place of the modal: its start line; closing it: the next tile, ${reducedMotion}`, async () => {
    const of = version({ project: null, appliesToPublicProject: true, text: 'A rule for all.' });
    const data = view({ proposals: read([proposal(of), third]), details: [detail(of, 5)] });
    await openScreen(gallery, { view: data }, async (page) => {
      await openTile(page, of.text);
      await press(page, 'Approve');
      const after = approved({ ...of, state: 'in-force' });
      await supply(page, { view: { ...data, proposals: read([third]), rules: read([after]), results: [result(of, 'approve', 9, { is: 'stored', version: after })] } });
      await assertStart(page, 'modal', 'You approved it.');
      await press(page, 'Private projects only');
      await assertTile(page, third);
    }, { reducedMotion });
  });
}

test('the question from an approved rule: its start line; "Not now": the tile of the rule', async () => {
  await openRule(gallery, rulesData(), mine, async (page) => {
    await press(page, 'Give it to public projects');
    await assertStart(page, 'modal', 'No project gets the rule yet.');
    await press(page, 'Not now');
    await assertTile(page, mine);
  });
});

// ---- the form and questions (phase 5) ----

const assertField = async (page, name) => assert.equal(await focusedField(page), name);
const assertAdd = async (page) => {
  const { tag, name } = await focused(page);
  assert.deepEqual([tag, name], ['ocelle-button', 'Add a rule']);
};
const WRITTEN = { 'The rule': 'Run the tests before you ask for a review.', Why: 'It saves time.' };
/** The form for a new rule, with a text and a reason. */
const adding = (use, options = {}, values = WRITTEN) => {
  const data = view({ proposals: read([first, second, third]) });
  return openScreen(gallery, { view: data }, async (page) => {
    await press(page, 'Add a rule');
    await write(page, values);
    return use(page, data);
  }, options);
};

for (const reducedMotion of ['reduce', 'no-preference']) {
  test(`the form for a new rule: its text field; Cancel and Escape: "Add a rule", ${reducedMotion}`, async () => {
    for (const leave of [(page) => press(page, 'Cancel'), (page) => page.keyboard.press('Escape')]) {
      await adding(async (page) => {
        await assertField(page, 'The rule');
        await leave(page);
        await atRest(page);
        await assertAdd(page);
      }, { reducedMotion }, {});
    }
  });

  test(`a new rule is saved: "Add a rule", ${reducedMotion}`, async () => {
    await adding(async (page, data) => {
      await press(page, 'Save and approve');
      await assertStart(page, 'modal', 'What is in the form is still here.');
      await supply(page, { view: { ...data, results: [saveResult(null, 9, { is: 'stored', version: approved() })] } });
      await assertAdd(page);
    }, { reducedMotion });
  });
}

test('a waiting rule is changed: its text field; saved: the tile that took its place', async () => {
  await openSecond(async (page, data) => {
    await press(page, 'Change the text');
    await assertField(page, 'The rule');
    await press(page, 'Save and approve');
    const after = approved({ rule: second.rule });
    await supply(page, { view: { ...data, proposals: read([first, third]), results: [saveResult(second.rule, 9, { is: 'stored', version: after })] } });
    await assertTile(page, third);
  });
});

test('a form that changes a rule is closed: the tile of the rule', async () => {
  await openSecond(async (page) => {
    await press(page, 'Change the text');
    await page.keyboard.press('Escape');
    await atRest(page);
    await assertTile(page, second);
  });
});

test('a problem with a field: that field; the check for hidden characters: its start line, and Back: the text again', async () => {
  await adding(async (page) => {
    await press(page, 'Save and approve');
    await assertField(page, 'Why');
    await write(page, { Why: 'It saves\u200B time.' });
    await press(page, 'Save and approve');
    const now = await focused(page);
    assert.deepEqual([now.start, now.inDialog], [true, true]);
    await press(page, 'Back');
    const { inDialog, body } = await focused(page);
    assert.deepEqual([inDialog, body], [true, false], 'the focus stays in the form');
  }, {}, { 'The rule': WRITTEN['The rule'] });
});

test('a kind that does not fit is switched off: the next one, else the one before, else the project', async () => {
  const of = version({ kinds: ['dance', 'music'] });
  const none = view({ proposals: read([proposal(of)]), details: [detail(of, 5)] });
  const data = { ...none, projects: none.projects.map((each) => ({ ...each, kinds: [] })) };
  await openScreen(gallery, { view: data }, async (page) => {
    await openTile(page, of.text);
    await press(page, 'Change the text');
    await openMore(page);
    await toggle(page, 'dance');
    await assertField(page, 'music');
    await toggle(page, 'music');
    await assertField(page, 'Project');
  });
});

test('the state of the form changes while a button has the focus: the start line; "Go on with the new state": the start line', async () => {
  await openSecond(async (page, data) => {
    await press(page, 'Change the text');
    await (await theOne(page, 'button', 'Save and approve')).focus();
    await supply(page, { view: { ...data, details: [detail(second, 9, { inForce: approved({ id: 'v-now', rule: second.rule }) })] } });
    await assertStart(page, 'modal', 'What is in the form is still here.');
    await press(page, 'Go on with the new state');
    await assertStart(page, 'modal', 'Your version is saved and approved');
  });
});

test('the save comes back with a field problem after closing: "Open this rule" opens the form with the focus in that field', async () => {
  await adding(async (page, data) => {
    await press(page, 'Save and approve');
    await page.keyboard.press('Escape');
    await atRest(page);
    await supply(page, { view: { ...data, results: [saveResult(null, 9, { is: 'fields', problems: [{ field: 'reason', problem: 'too-long' }] })] } });
    await press(page, 'Open this rule');
    await assertField(page, 'Why');
  });
});

test('the version of the form is gone while a button has the focus: the start line; "Write it as a new rule": the text field', async () => {
  await openSecond(async (page, data) => {
    await press(page, 'Change the text');
    await (await theOne(page, 'button', 'Save and approve')).focus();
    await supply(page, { view: { ...data, details: [detail(second, 9, 'gone')] } });
    await assertStart(page, 'modal', 'What is in the form is still here.');
    await press(page, 'Write it as a new rule');
    await assertField(page, 'The rule');
  });
});

test('the form that was left for a kept draft returns when that one closes: its start line; closed too: the tile of its rule', async () => {
  for (const leave of [(page) => press(page, 'Cancel'), (page) => page.keyboard.press('Escape')]) {
    await adding(async (page, before) => {
      await press(page, 'Save and approve');
      // While the save is out there is no "Cancel".
      await page.keyboard.press('Escape');
      await atRest(page);
      const data = { ...before, details: [detail(second, 5)], results: [saveResult(null, 7, refused('something-else'))] };
      await supply(page, { view: data });
      await openTile(page, second.text);
      await press(page, 'Change the text');
      await write(page, { 'The rule': 'What was written in the form that was left.' });
      await supply(page, { view: { ...data, details: [detail(second, 9, 'gone')] } });
      await press(page, 'Write it as a new rule');
      await assertField(page, 'The rule');
      const form = page.locator('studio-rules-screen ocelle-dialog');
      const text = () => form.getByRole('textbox', { name: 'The rule', exact: true }).inputValue();
      assert.equal(await text(), WRITTEN['The rule']);
      await leave(page);
      await atRest(page);
      await assertStart(page, 'modal', 'What is in the form is still here.');
      assert.equal(await text(), 'What was written in the form that was left.');
      await theOne(page, 'button', 'Write it as a new rule');
      await leave(page);
      await atRest(page);
      await assertTile(page, second);
    });
  }
});

test('the opened draft is saved: the form that was left returns with its start line, also if the close button had the focus', async () => {
  await adding(async (page, before) => {
    await press(page, 'Save and approve');
    await press(page, 'Close');
    await atRest(page);
    const data = { ...before, details: [detail(second, 5)], results: [saveResult(null, 7, refused('something-else'))] };
    await supply(page, { view: data });
    await openTile(page, second.text);
    await press(page, 'Change the text');
    const gone = { ...data, details: [detail(second, 9, 'gone')] };
    await supply(page, { view: gone });
    await press(page, 'Write it as a new rule');
    await press(page, 'Save and approve');
    await (await theOne(page, 'button', 'Close')).focus();
    await supply(page, { view: { ...gone, results: [saveResult(null, 12, { is: 'stored', version: approved() })] } });
    await assertStart(page, 'modal', 'What is in the form is still here.');
  });
});

test('the fields are locked while one has the focus: the focus stays in the form', async () => {
  for (const [label, role] of [['The rule', 'textbox'], ['Project', 'combobox']]) {
    await adding(async (page) => {
      await page.locator('studio-rules-screen ocelle-dialog').getByRole(role, { name: label, exact: true }).focus();
      await supply(page, { status: 'offline' });
      const { inDialog, body } = await focused(page);
      assert.deepEqual([inDialog, body], [true, false], label);
      await page.keyboard.press('Tab');
      assert.equal((await focused(page)).inDialog, true, `${label}: and Tab goes on from there`);
    });
  }
});

test('Escape while the hidden characters are shown closes the form: "Add a rule"', async () => {
  await adding(async (page) => {
    await press(page, 'Save and approve');
    assert.ok((await theOne(page, 'button', 'Save it anyway')) !== null);
    await page.keyboard.press('Escape');
    await atRest(page);
    assert.equal(await modal(page), null);
    await assertAdd(page);
  }, {}, { ...WRITTEN, Why: 'It saves\u200B time.' });
});

test('a question: the start line, which names the record; answered: the tile that took its place', async () => {
  const [own, next] = [question(), question({ id: 'q-13', number: 13, title: 'Search without a server' })];
  const data = view({ questions: read([summary(own), summary(next)]), details: [questionDetail(own, 5)] });
  await openScreen(gallery, { view: data }, async (page) => {
    await page.locator('studio-rules-screen ocelle-tab[value="questions"]').click();
    await openTile(page, own.title);
    await assertStart(page, 'modal', 'Decision record 12');
    await press(page, 'Yes, it is decided');
    await assertStart(page, 'modal', 'Decision record 12');
    await supply(page, { view: { ...data, questions: read([summary(next)]), results: [questionResult(own, 9, { is: 'stored', version: null })] } });
    await assertTile(page, { text: next.title });
  });
});
