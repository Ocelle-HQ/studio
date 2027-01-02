// What a screen reader is told (plan D15): each state is announced once, in one place. The texts are
// read from the live regions of the library.
/* global document */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { after, before, describe, test } from 'node:test';
import { startGallery, supply } from '../support/gallery.mjs';
import * as dataHelpers from '../support/data.mjs';
import { DOCS_SITE, approved, detail, five, preview, proposal, publicVersion, read, result, view } from '../support/data.mjs';
import * as screenHelpers from '../support/screen.mjs';
import { announced, atRest, hears, modalText, openScreen, openTile, press } from '../support/screen.mjs';

// The base of this phase does not have all helpers. So the new ones are looked up when a test uses them, not while the file
// loads: there each test runs, and fails for what the screen does not do.
const refused = (...of) => dataHelpers.refused(...of);
const forDocs = (...of) => dataHelpers.forDocs(...of);
const ruleDetail = (...of) => dataHelpers.ruleDetail(...of);
const openRule = (...of) => screenHelpers.openRule(...of);
const load = async (name) => (existsSync(new URL(name, import.meta.url)) ? import(new URL(name, import.meta.url).href) : {});
const later = { ...(await load('../support/forms.mjs')), ...(await load('../support/questions.mjs')) };
const the = (name) => (...of) => {
  assert.equal(typeof later[name], 'function', `test/support has ${name}()`);
  return later[name](...of);
};
const [write, saveResult, question, summary, questionDetail, questionResult, answeredElsewhere] = ['write', 'saveResult', 'question', 'summary', 'questionDetail', 'questionResult', 'answeredElsewhere'].map(the);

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

// Three pages at a time (plan D10): most of the time is waiting for what the library announces.
describe('what is announced', { concurrency: 3 }, () => {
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
      // With the modal open the question about public projects takes its place (US4-3).
      await page.keyboard.press('Escape');
      await atRest(page);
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

  /** The host supplies one `view` after the other, `gap` milliseconds apart, and does not wait for the screen. */
  const supplyInTurn = (page, views, gap) =>
    page.evaluate(
      async ([all, pause]) => {
        for (const [index, next] of all.entries()) {
          if (index > 0 && pause > 0) await new Promise((resolve) => setTimeout(resolve, pause));
          void globalThis.rulesGallery.supply({ view: next });
          await Promise.resolve();
          await document.querySelector('studio-rules-screen').updateComplete;
        }
      },
      [views, gap],
    );

  test('two results, one right after the other, are both announced', async () => {
    await openScreen(gallery, { view: BOTH }, async (page) => {
      for (const of of [first, second]) await approveAndClose(page, of);
      const results = [result(first, 'approve', 9, STORED), result(second, 'approve', 12, STORED)];
      await supplyInTurn(page, [1, 2].map((count) => ({ ...BOTH, proposals: read([]), results: results.slice(0, count) })), 150);
      await hearsTimes(page, { [first.text]: 1, [second.text]: 1 });
    });
  });

  test('closing the first of two messages announces nothing again', async () => {
    await openScreen(gallery, { view: BOTH }, async (page) => {
      for (const of of [first, second]) await approveAndClose(page, of);
      await supply(page, { view: { ...BOTH, proposals: read([]), results: [result(first, 'approve', 9, STORED), result(second, 'approve', 12, STORED)] } });
      await hearsTimes(page, { [first.text]: 1, [second.text]: 1 });
      await page.locator('studio-rules-screen ocelle-notice[tone="success"]').first().getByRole('button', { name: 'Close this message' }).click();
      await hearsTimes(page, { [first.text]: 1, [second.text]: 1 });
    });
  });

  test('with motion: an answer in the modal and another result right after it are both announced', async () => {
    await openScreen(gallery, { view: BOTH }, async (page) => {
      // Not from the start: the bar of the first reading never comes to rest.
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await approveAndClose(page, first);
      await openTile(page, second.text);
      await press(page, 'Approve');
      const results = [result(second, 'approve', 9, STORED), result(first, 'approve', 12, STORED)];
      await supplyInTurn(page, [1, 2].map((count) => ({ ...BOTH, proposals: read([]), results: results.slice(0, count) })), 0);
      await hearsTimes(page, { [first.text]: 1, [second.text]: 1 });
    });
  });

  test('Kiblet stops answering while an answer is on its way: announced once, when the modal has closed', async () => {
    await opened(async (page) => {
      await press(page, 'Approve');
      await supply(page, { status: 'offline' });
      await hearsTimes(page, { 'Studio cannot reach your Kiblet': 0 });
      await page.keyboard.press('Escape');
      await atRest(page);
      await hearsTimes(page, { 'Studio cannot reach your Kiblet': 1 });
    });
  });

  for (const [status, words] of [
    ['offline', 'Studio cannot reach your Kiblet'],
    ['signed-out', 'Your sign-in to Kiblet has ended'],
  ]) {
    test(`"${words}" that the modal said is not announced again when it closes`, async () => {
      await opened(async (page) => {
        await supply(page, { status });
        await hearsTimes(page, { [words]: 1 });
        await page.keyboard.press('Escape');
        await atRest(page);
        await hearsTimes(page, { [words]: 1 });
      });
    });
  }

  // ---- in the open modal ----

  for (const [words, change] of [
    ['This rule has changed', { view: { ...DATA, details: [detail({ ...first, reason: 'Another one.' }, 9)] } }],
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
        const wanted = 'This rule has changed';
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
      await hearsTimes(page, { 'This rule has changed': 1 });
      await supply(page, { view: { ...changed, results: [result(first, 'approve', 10, STORED)] } });
      await hearsTimes(page, { 'This rule has changed': 1 });
      assert.ok((await modalText(page)).includes('This rule has changed'));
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

  test('a second result of the same kind for the open rule is announced too', async () => {
    await opened(async (page) => {
      for (const [index, order] of [9, 12].entries()) {
        await supply(page, { view: { ...DATA, results: [result(first, 'approve', order, { is: 'lost' })] } });
        await hearsTimes(page, { 'Studio does not know if your answer arrived': index + 1 });
      }
    });
  });

  test('Kiblet stops answering while the modal still says that the sign-in ended: announced once, when the modal has closed', async () => {
    await opened(async (page) => {
      await press(page, 'Approve');
      await supply(page, { view: { ...DATA, results: [result(first, 'approve', 9, { is: 'signed-out' })] } });
      await supply(page, { status: 'offline' });
      await hearsTimes(page, { 'Your answer was not stored': 1, 'Studio cannot reach your Kiblet': 0 });
      await page.keyboard.press('Escape');
      await atRest(page);
      await hearsTimes(page, { 'Studio cannot reach your Kiblet': 1 });
    });
  });

  test('the sign-in ended with the answer, and then the whole screen says so as well: announced once', async () => {
    await opened(async (page) => {
      await press(page, 'Approve');
      await supply(page, { view: { ...DATA, results: [result(first, 'approve', 9, { is: 'signed-out' })] } });
      await hearsTimes(page, { 'Your sign-in to Kiblet has ended': 1 });
      await supply(page, { status: 'signed-out' });
      await hearsTimes(page, { 'Your sign-in to Kiblet has ended': 1 });
    });
  });

  // ---- how an answer went (phase 4) ----

  const RESULTS = [
    ['a proof is needed', () => ({ is: 'proof' }), 'Studio asks for your password in its own window'],
    ['the proof was not given', () => ({ is: 'no-proof' }), 'Nothing was sent to your agents'],
    ['lost', () => ({ is: 'lost' }), 'Studio does not know if your answer arrived'],
    ['refused', () => refused('reach'), 'This rule counts in fewer places than the rule it replaces'],
    ['a refusal that nobody knows', () => refused('something-new'), 'Kiblet did not take your answer'],
  ];
  test('each result in the open modal is announced once', async () => {
    for (const [, outcome, words] of RESULTS) {
      await opened(async (page) => {
        await press(page, 'Approve');
        await supply(page, { view: { ...DATA, results: [result(first, 'approve', 9, outcome())] } });
        await hearsTimes(page, { [words]: 1 });
      });
    }
  });

  test('each result after closing is announced once, with the rule that it is about', async () => {
    for (const [, outcome, words] of RESULTS) {
      await opened(async (page) => {
        await press(page, 'Approve');
        await page.keyboard.press('Escape');
        await atRest(page);
        await supply(page, { view: { ...DATA, results: [result(first, 'approve', 9, outcome())] } });
        await hearsTimes(page, { [words]: 1, [first.text]: 1 });
      });
    }
  });

  test('two equal refusals, one after the other, are both announced: in the modal, and after closing', async () => {
    const words = 'Kiblet did not take your answer';
    await opened(async (page) => {
      for (const [index, order] of [9, 12].entries()) {
        await press(page, 'Approve');
        await supply(page, { view: { ...DATA, results: [result(first, 'approve', order, refused('something-else'))] } });
        await hearsTimes(page, { [words]: index + 1 });
      }
    });
    await openScreen(gallery, { view: BOTH }, async (page) => {
      for (const of of [first, second]) await approveAndClose(page, of);
      const results = [result(first, 'approve', 9, refused('something-else')), result(second, 'approve', 12, refused('something-else'))];
      await supply(page, { view: { ...BOTH, results: results.slice(0, 1) } });
      await hearsTimes(page, { [words]: 1, [first.text]: 1 });
      await supply(page, { view: { ...BOTH, results } });
      await hearsTimes(page, { [words]: 2, [first.text]: 1, [second.text]: 1 });
    });
  });

  test('a refusal that comes while another modal is open is announced when that one closes, not before', async () => {
    await openScreen(gallery, { view: BOTH }, async (page) => {
      await approveAndClose(page, first);
      await openTile(page, second.text);
      await supply(page, { view: { ...BOTH, results: [result(first, 'approve', 9, refused('reach'))] } });
      const words = 'This rule counts in fewer places than the rule it replaces';
      await hearsTimes(page, { [words]: 0 });
      await page.keyboard.press('Escape');
      await atRest(page);
      await hearsTimes(page, { [words]: 1 });
    });
  });

  test('approved, and then "Not now" or "Private projects only": the message is short from the start, and it is announced once', async () => {
    for (const [project, name] of [[{ ...DOCS_SITE }, 'Not now'], [null, 'Private projects only']]) {
      const of = publicVersion({ project });
      const data = view({ proposals: read([proposal(of, true)]), details: [detail(of, 5, { inForce: approved({ id: 'v-old', rule: of.rule }) })], previews: [preview(of, 6)] });
      await openScreen(gallery, { view: data }, async (page) => {
        await openTile(page, of.text);
        await press(page, 'Approve');
        const version = { ...of, state: 'in-force', answer: { yes: true, by: 'Ada', at: '2026-12-30T09:50:00Z' } };
        await supply(page, { view: { ...data, results: [result(of, 'approve', 9, { is: 'stored', version })] } });
        assert.ok(!(await announced(page)).some((each) => each.startsWith('Approved.')), 'not while the question is open');
        await press(page, name);
        await hearsTimes(page, { 'Approved.': 1, [of.text]: 1 });
      });
    }
  });

  test('a rule was stopped, and one was given to public projects: each is said', async () => {
    for (const [presses, action, words] of [
      [['Stop this rule', 'Stop this rule'], 'stop', 'Stopped. No project gets it any more.'],
      [['Give it to public projects', 'Give it to public projects'], 'give-to-public', 'Approved for public projects.'],
    ]) {
      const of = forDocs();
      const data = view({ proposals: read([]), rules: read([of]), details: [ruleDetail(of, 5)], previews: [preview(of, 6)] });
      await openRule(gallery, data, of, async (page) => {
        for (const name of presses) await press(page, name);
        await supply(page, { view: { ...data, results: [result(of, action, 9, STORED)] } });
        await hearsTimes(page, { [words]: 1 });
      });
    }
  });

  // ---- the form, questions, and a loss that ends without an answer (phase 5) ----

  const RULE = 'Run the tests before you ask for a review.';
  /** A new rule was saved; `isClosed`: and the form was closed. */
  const saving = (use, isClosed = false) => {
    const data = view({ proposals: read([first]) });
    return openScreen(gallery, { view: data }, async (page) => {
      await press(page, 'Add a rule');
      await write(page, { 'The rule': RULE, Why: 'It saves time.' });
      await press(page, 'Save and approve');
      if (isClosed) await page.keyboard.press('Escape');
      await atRest(page);
      return use(page, (order, outcome) => supply(page, { view: { ...data, results: [saveResult(null, order, outcome)] } }));
    });
  };

  test('a save: that it is on its way, then lost, then that Studio checks it, then that it was not saved; each once', async () => {
    await saving(async (page, answer) => {
      await hearsTimes(page, { 'Your rule is on its way': 1 });
      await answer(9, { is: 'lost' });
      await hearsTimes(page, { 'Studio does not know if the rule was saved': 1 });
      await press(page, 'Check if it was saved');
      await hearsTimes(page, { 'Studio is checking if the rule was saved': 1 });
      await answer(12, { is: 'not-stored' });
      await hearsTimes(page, { 'The rule was not saved.': 1 });
    });
  });

  test('a save that could not be checked, twice: each is announced', async () => {
    await saving(async (page, answer) => {
      await answer(9, { is: 'lost' });
      for (const [index, order] of [12, 14].entries()) {
        await press(page, 'Check if it was saved');
        await answer(order, { is: 'not-checked' });
        await hearsTimes(page, { 'Checking it did not work.': index + 1 });
      }
    });
  });

  test('a save after closing: that it was stored, or why not, is announced once with the text of the rule', async () => {
    for (const [outcome, words] of [
      [{ is: 'stored', version: approved({ text: RULE }) }, 'Your agents get it from now on.'],
      [refused('something-else'), 'You can save it again.'],
      [{ is: 'lost' }, 'Studio does not know if the rule was saved'],
    ]) {
      await saving(async (page, answer) => {
        await answer(9, outcome);
        await hearsTimes(page, { [words]: 1, [RULE]: 1 });
      }, true);
    }
  });

  test('the form: a change of the data is announced once', async () => {
    await opened(async (page) => {
      await press(page, 'Change the text');
      await supply(page, { view: { ...DATA, details: [detail(first, 9, { inForce: approved({ id: 'v-now', rule: first.rule }) })] } });
      await hearsTimes(page, { 'This rule has changed': 1 });
    });
  });

  test('the form: that its version is gone is announced once', async () => {
    await opened(async (page) => {
      await press(page, 'Change the text');
      await supply(page, { view: { ...DATA, details: [detail(first, 9, 'gone')] } });
      await hearsTimes(page, { 'This rule no longer waits for you': 1 });
    });
  });

  /** The question is open. */
  const asked = (use) => {
    const own = question();
    const data = view({ questions: read([summary(own)]), details: [questionDetail(own, 5)] });
    return openScreen(gallery, { view: data }, async (page) => {
      await page.locator('studio-rules-screen ocelle-tab[value="questions"]').click();
      await openTile(page, own.title);
      return use(page, own, data);
    });
  };

  test('a question: each answer is confirmed by a short message of its own', async () => {
    for (const [name, words] of [['Yes, it is decided', 'Agents can now look this up as a decision.'], ['No, leave it out', 'Left out. Agents do not see it as a decision.']]) {
      await asked(async (page, own, data) => {
        await press(page, name);
        await hearsTimes(page, { 'Your answer is on its way': 1 });
        await supply(page, { view: { ...data, questions: read([]), results: [questionResult(own, 9, { is: 'stored', version: null })] } });
        await hearsTimes(page, { [words]: 1, [own.title]: 1 });
      });
    }
  });

  test('a question: that it changed, that the record changed, and that it was answered', async () => {
    await asked(async (page, own, data) => {
      await supply(page, { view: { ...data, details: [questionDetail({ ...own, seen: 'q-12-second', text: 'Another text.' }, 9)] } });
      await hearsTimes(page, { 'This question has changed': 1, 'This rule has changed': 0 });
    });
    for (const [outcome, words] of [[refused('record-changed'), 'The decision record changed'], [answeredElsewhere(), 'This question was already answered']]) {
      await asked(async (page, own, data) => {
        await press(page, 'Yes, it is decided');
        await supply(page, { view: { ...data, results: [questionResult(own, 9, outcome)] } });
        await hearsTimes(page, { [words]: 1 });
      });
    }
  });

  const NOT_STORED = 'Your answer was not stored.';
  test('a loss that newer details end without an answer: that nothing was stored is announced once, in the modal and after closing', async () => {
    for (const isClosed of [false, true]) {
      await openScreen(gallery, { view: BOTH }, async (page) => {
        if (isClosed) await approveAndClose(page, first);
        else {
          await openTile(page, first.text);
          await press(page, 'Approve');
        }
        const lost = { ...BOTH, results: [result(first, 'approve', 9, { is: 'lost' })] };
        await supply(page, { view: lost });
        await hearsTimes(page, { [NOT_STORED]: 0 });
        await supply(page, { view: { ...lost, details: [detail(first, 12), detail(second, 6)] } });
        await hearsTimes(page, { [NOT_STORED]: 1 });
      });
    }
  });

  test('the same for a question', async () => {
    await asked(async (page, own, data) => {
      await press(page, 'No, leave it out');
      const lost = { ...data, results: [questionResult(own, 9, { is: 'lost' })] };
      await supply(page, { view: lost });
      await supply(page, { view: { ...lost, details: [questionDetail(own, 12)] } });
      await hearsTimes(page, { [NOT_STORED]: 1 });
      assert.ok((await modalText(page)).includes('You can answer again.'));
    });
  });

  test('a loss that newer details end with an answer: nothing says that it was not stored', async () => {
    await openScreen(gallery, { view: BOTH }, async (page) => {
      await openTile(page, first.text);
      await press(page, 'Approve');
      const done = { ...first, state: 'rejected', answer: { yes: false, by: 'Eve', at: '2026-12-30T09:40:00Z' } };
      await supply(page, { view: { ...BOTH, results: [result(first, 'approve', 9, { is: 'lost' })], details: [detail(done, 12), detail(second, 6)] } });
      await hearsTimes(page, { [NOT_STORED]: 0, 'This rule was already answered': 1 });
    });
  });
});
