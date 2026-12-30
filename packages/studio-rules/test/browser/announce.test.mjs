// What a screen reader is told (plan D15): each state that phase 3 shows is announced once, in one place. The texts are
// read from the live regions of the library.
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { startGallery, supply } from '../support/gallery.mjs';
import { detail, five, read, result, view } from '../support/data.mjs';
import { announced, atRest, hears, openScreen, openTile, press } from '../support/screen.mjs';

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
