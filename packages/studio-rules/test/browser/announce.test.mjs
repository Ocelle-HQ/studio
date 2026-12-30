// What a screen reader is told (plan D15): each state that phase 3 shows is announced once, in one place. The texts are
// read from the live regions of the library.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startGallery, supply } from '../support/gallery.mjs';
import { approved, detail, five, read, result, view } from '../support/data.mjs';
import { announced, atRest, hears, modalText, openScreen, openTile, press } from '../support/screen.mjs';

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

const [, first, second] = five();
const DATA = view({ proposals: read([first, second]), details: [detail(first, 5)] });

const opened = (use) =>
  openScreen(gallery, { view: DATA }, async (page) => {
    await openTile(page, first.text);
    return use(page);
  });

const BOTH = view({ proposals: read([first, second]), details: [detail(first, 5), detail(second, 6)] });
const STORED = { is: 'stored', version: null };
const times = async (page, words) => (await announced(page)).filter((each) => each.includes(words)).length;
/**
 * Waits until each text of `wanted` was announced as often as it says, and then as long as the library needs for one more,
 * so that one too many is counted too.
 */
async function hearsTimes(page, wanted) {
  const enough = (all) => Object.entries(all).every(([words, number]) => globalThis.rulesSaid.filter((each) => each.includes(words)).length >= number);
  await page.waitForFunction(enough, wanted, { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(800);
  const said = await announced(page);
  const heard = Object.fromEntries(Object.keys(wanted).map((words) => [words, said.filter((each) => each.includes(words)).length]));
  assert.deepEqual(heard, wanted, `announced was: ${JSON.stringify(said)}`);
}
/** Approves a rule and closes its modal before the result is there. */
async function approveAndClose(page, of) {
  await openTile(page, of.text);
  await press(page, 'Approve');
  await page.keyboard.press('Escape');
  await atRest(page);
}

// ---- the whole screen ----

for (const [status, words] of [
  ['offline', 'Studio cannot reach your Kiblet'],
  ['error', 'The rules could not be read'],
  ['signed-out', 'Your sign-in to Kiblet has ended'],
]) {
  test(`the whole screen: "${words}"`, async () => {
    await openScreen(gallery, { status, view: DATA }, (page) => hears(page, words));
  });
}

test('the first reading is announced (phase 2), and then the state that follows it', async () => {
  await openScreen(gallery, { status: 'loading', view: null }, async (page) => {
    await hears(page, 'The rules are being read');
    await supply(page, { status: 'offline', view: DATA });
    await hears(page, 'Studio cannot reach your Kiblet');
  });
});

// ---- above the tabs ----

test('rules that may be out of date', async () => {
  await openScreen(gallery, { view: { ...DATA, proposals: { state: 'out-of-date', items: [first] } } }, (page) => hears(page, 'These rules may be out of date'));
});

for (const list of ['proposals', 'rules', 'questions']) {
  test(`"may be out of date" for the list "${list}" alone`, async () => {
    await openScreen(gallery, { view: { ...DATA, [list]: { state: 'out-of-date', items: list === 'proposals' ? [first] : [] } } }, (page) => hears(page, 'These rules may be out of date'));
  });
}

for (const [words, list] of [
  ['These rules may be out of date', { state: 'out-of-date', items: [first, second] }],
  ['The rules are being read', { state: 'reading' }],
]) {
  test(`while a modal is open "${words}" is not announced; once when the modal has closed`, async () => {
    await opened(async (page) => {
      const before = await times(page, words);
      await supply(page, { view: { ...DATA, proposals: list } });
      await hearsTimes(page, { [words]: before });
      await page.keyboard.press('Escape');
      await atRest(page);
      await hearsTimes(page, { [words]: before + 1 });
    });
  });
}

test('"may be out of date" that was announced is not announced again when a modal opens and closes', async () => {
  await openScreen(gallery, { view: { ...BOTH, proposals: { state: 'out-of-date', items: [first, second] } } }, async (page) => {
    await hearsTimes(page, { 'These rules may be out of date': 1 });
    await openTile(page, first.text);
    await page.keyboard.press('Escape');
    await atRest(page);
    await hearsTimes(page, { 'These rules may be out of date': 1 });
  });
});

for (const [what, closesFirst] of [['the open modal', false], ['a modal that was closed before', true]]) {
  test(`the short message after success, from ${what}`, async () => {
    await opened(async (page) => {
      await press(page, 'Approve');
      if (closesFirst) await page.keyboard.press('Escape');
      await atRest(page);
      await supply(page, { view: { ...DATA, proposals: read([second]), results: [result(first, 'approve', 9, { is: 'stored', version: null })] } });
      await hears(page, 'Approved. Your agents get it from now on.');
    });
  });
}

test('a second message with the same words is announced too', async () => {
  const data = { ...DATA, details: [detail(first, 5), detail(second, 6)] };
  const done = [result(first, 'reject', 9, { is: 'stored', version: null }), result(second, 'reject', 12, { is: 'stored', version: null })];
  await openScreen(gallery, { view: data }, async (page) => {
    for (const [index, of] of [first, second].entries()) {
      await openTile(page, of.text);
      await press(page, 'Reject');
      await press(page, 'Reject');
      await supply(page, { view: { ...data, results: done.slice(0, index + 1) } });
      await page.waitForFunction((number) => globalThis.rulesSaid.filter((each) => each.includes('Rejected.')).length === number, index + 1, { timeout: 4000 }).catch(() => {});
      assert.equal((await announced(page)).filter((each) => each.includes('Rejected.')).length, index + 1);
    }
  });
});

test('approved, and public projects do not get it yet', async () => {
  await opened(async (page) => {
    await press(page, 'Approve');
    const stored = approved({ ...first, state: 'in-force', project: null, appliesToPublicProject: true });
    await supply(page, { view: { ...DATA, proposals: read([second]), results: [result(first, 'approve', 9, { is: 'stored', version: stored })] } });
    await hears(page, 'Approved. Public projects do not get it yet.');
    assert.equal(await times(page, 'Your agents get it from now on.'), 0);
  });
});

test('a result for a rule behind the open one, then one for the open rule: each is announced once', async () => {
  await openScreen(gallery, { view: BOTH }, async (page) => {
    await approveAndClose(page, first);
    await openTile(page, second.text);
    await supply(page, { view: { ...BOTH, results: [result(first, 'approve', 9, STORED)] } });
    await press(page, 'Reject');
    await press(page, 'Reject');
    await supply(page, { view: { ...BOTH, proposals: read([]), results: [result(first, 'approve', 9, STORED), result(second, 'reject', 12, STORED)] } });
    await hearsTimes(page, { 'Approved. Your agents get it from now on.': 1, 'Rejected.': 1, [first.text]: 1, [second.text]: 1 });
  });
});

test('two results in one update: each is announced once', async () => {
  await openScreen(gallery, { view: BOTH }, async (page) => {
    for (const of of [first, second]) await approveAndClose(page, of);
    await supply(page, { view: { ...BOTH, proposals: read([]), results: [result(first, 'approve', 9, STORED), result(second, 'approve', 12, STORED)] } });
    await hearsTimes(page, { [first.text]: 1, [second.text]: 1 });
  });
});

test('two results while Kiblet does not answer: each is announced once when the tabs are back', async () => {
  await openScreen(gallery, { view: BOTH }, async (page) => {
    for (const of of [first, second]) await approveAndClose(page, of);
    await supply(page, { status: 'offline' });
    const results = [result(first, 'approve', 9, STORED), result(second, 'approve', 12, STORED)];
    await supply(page, { view: { ...BOTH, results: results.slice(0, 1) } });
    await supply(page, { view: { ...BOTH, results } });
    await supply(page, { status: 'ready' });
    await hearsTimes(page, { [first.text]: 1, [second.text]: 1 });
  });
});

// ---- in the open modal ----

for (const [words, change] of [
  ['This rule changed while it was open', { view: { ...DATA, details: [detail({ ...first, reason: 'Another one.' }, 9)] } }],
  ['This rule no longer waits for you', { view: { ...DATA, details: [detail(first, 9, 'gone')] } }],
  ['The details could not be read', { view: { ...DATA, details: [detail(first, 9, 'unread')] } }],
  ['Studio cannot reach your Kiblet', { status: 'offline' }],
  ['Your sign-in to Kiblet has ended', { status: 'signed-out' }],
]) {
  test(`in the modal, once and not also behind it: "${words}"`, async () => {
    await opened(async (page) => {
      await supply(page, change);
      await hears(page, words);
    });
  });
}

test('in the modal: the answer is on its way, and then that nothing was stored', async () => {
  await opened(async (page) => {
    await press(page, 'Approve');
    await hears(page, 'Your answer is on its way');
    await supply(page, { status: 'signed-out', view: { ...DATA, results: [result(first, 'approve', 9, { is: 'signed-out' })] } });
    await hears(page, 'Your answer was not stored');
  });
});

test('a second change is announced too', async () => {
  await opened(async (page) => {
    for (const [index, reason] of ['Second.', 'Third.'].entries()) {
      await supply(page, { view: { ...DATA, details: [detail({ ...first, reason }, 9 + index)] } });
      const wanted = 'This rule changed while it was open';
      await page.waitForFunction(([words, number]) => globalThis.rulesSaid.filter((each) => each.includes(words)).length === number, [wanted, index + 1], { timeout: 4000 }).catch(() => {});
      assert.equal((await announced(page)).filter((each) => each.includes(wanted)).length, index + 1);
    }
  });
});

test('a result for another rule does not announce the state of the open one again', async () => {
  await openScreen(gallery, { view: BOTH }, async (page) => {
    await approveAndClose(page, first);
    await openTile(page, second.text);
    const changed = { ...BOTH, details: [detail(first, 5), detail({ ...second, reason: 'Another one.' }, 9)] };
    await supply(page, { view: changed });
    await hearsTimes(page, { 'This rule changed while it was open': 1 });
    await supply(page, { view: { ...changed, results: [result(first, 'approve', 10, STORED)] } });
    await hearsTimes(page, { 'This rule changed while it was open': 1 });
    assert.ok((await modalText(page)).includes('This rule changed while it was open'));
  });
});

test('details that could not be read for the second time are announced too', async () => {
  await opened(async (page) => {
    for (const [index, order] of [9, 10].entries()) {
      await supply(page, { view: { ...DATA, details: [detail(first, order, 'unread')] } });
      await hearsTimes(page, { 'The details could not be read': index + 1 });
    }
  });
});
