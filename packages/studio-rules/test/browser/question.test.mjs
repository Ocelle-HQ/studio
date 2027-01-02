// Questions about decision records in the browser (US6, FR-009, FR-035): the tiles, all that a person reads before an
// answer, the exact events, and the warning and the marks for each field.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { sentEvents, startGallery, supply } from '../support/gallery.mjs';
import { read, refused, view } from '../support/data.mjs';
import { atRest, count, marksOf, modal, modalText, openScreen, openTile, press, selectedTab, tiles } from '../support/screen.mjs';

// The base of this phase does not have these helpers. They are looked up when a test uses them, not while the file loads.
const QUESTIONS = new URL('../support/questions.mjs', import.meta.url);
const questions = existsSync(QUESTIONS) ? await import(QUESTIONS.href) : {};
const the = (name) => (...of) => {
  assert.equal(typeof questions[name], 'function', `test/support/questions.mjs has ${name}()`);
  return questions[name](...of);
};
const [question, summary, questionDetail, questionResult, answeredElsewhere, ANSWER] = ['question', 'summary', 'questionDetail', 'questionResult', 'answeredElsewhere', 'ANSWER'].map(the);

let gallery;
before(async () => {
  gallery = await startGallery();
});
after(() => gallery?.close());

const HIDDEN = '\u200B';
const ANSWERS = ['Yes, it is decided', 'No, leave it out'];
const showQuestions = async (page) => {
  await page.locator('studio-rules-screen ocelle-tab[value="questions"]').click();
  await atRest(page);
};
/** The tab "Questions", and with `of` the open question. */
const opened = (use, of = question(), content = of) => {
  const data = view({ questions: read([summary(of)]), details: content === null ? [] : [questionDetail(of, 5, content)] });
  return openScreen(gallery, { view: data }, async (page) => {
    await showQuestions(page);
    await openTile(page, of.title.replaceAll(HIDDEN, '').split(' ')[0]);
    return use(page, of, data);
  });
};
const assertSays = async (page, ...wanted) => {
  const text = await modalText(page);
  for (const each of wanted) assert.ok(text.includes(each), `"${each}" is in the modal; there is: ${text}`);
};
const assertNot = async (page, ...others) => {
  const text = await modalText(page);
  for (const each of others) assert.ok(!text.includes(each), `"${each}" is not in the modal; there is: ${text}`);
};
const sent = async (page) => (await sentEvents(page)).map(({ name, detail }) => ({ name, detail }));

// ---- the tiles ----

test('each question is a tile with the number and title of its record, its file and "Not clear" (US6-5)', async () => {
  const all = [question(), question({ id: 'q-13', number: 13, title: 'Search without a server', file: 'docs/decisions/0013-search.md' })];
  await openScreen(gallery, { view: view({ questions: read(all.map((each) => summary(each))) }) }, async (page) => {
    await showQuestions(page);
    assert.match(await selectedTab(page), /^Questions ?2$/);
    const shown = await tiles(page);
    assert.deepEqual(shown.map(({ id }) => id), ['q-12', 'q-13']);
    for (const [index, { number, title, file }] of all.entries()) {
      for (const each of [String(number), title, file, 'Not clear']) assert.ok(shown[index].text.includes(each), `"${each}": ${shown[index].text}`);
    }
  });
});

test('without questions the tab says so, and when Kiblet asks (US6-5)', async () => {
  await openScreen(gallery, { view: view() }, async (page) => {
    await showQuestions(page);
    const words = await page.evaluate(() => globalThis.rulesGallery.words());
    for (const each of ['No questions', 'Kiblet asks here when it cannot tell if a decision record counts.']) assert.ok(words.includes(each), `"${each}": ${words}`);
  });
});

test('a tile with a hidden character says "Check the text", also if only Kiblet names the field', async () => {
  for (const over of [{ title: `Prices${HIDDEN} in cents` }, { file: `docs/${HIDDEN}12.md` }, { hiddenCharacters: ['text'] }]) {
    await openScreen(gallery, { view: view({ questions: read([summary(question(over))]) }) }, async (page) => {
      await showQuestions(page);
      const [tile] = await tiles(page);
      assert.ok(tile !== undefined && tile.text.includes('Check the text'), JSON.stringify(tile));
    });
  }
});

// ---- the modal ----

test('an open question shows the record, why Kiblet asks, which decisions it is about, and what a yes means (US6-1)', async () => {
  await opened(async (page, of) => {
    const { title, actions } = await modal(page);
    assert.deepEqual([title, actions], ['Is this decided?', ANSWERS]);
    await assertSays(page, 'Decision record 12', of.title, of.file, of.revision, 'Why Kiblet asks', 'should probably', 'We should probably keep prices in cents.', 'draft', 'The record', '2. Discounts are rounded down.');
    await assertSays(page, 'If you say yes, agents can look it up as a decision. It does not become a rule.', 'You cannot change your answer here afterwards.');
    assert.match(await modalText(page), /decisions? 1\b/i, 'a reason names its decision');
    await assertNot(page, 'agents get this one', 'This rule');
  });
});

test('the text of the record is literal: line breaks stay, and nothing becomes an element or a link', async () => {
  const text = '# A title\n\n<b>x</b> [a](https://example.org)';
  await opened(async (page) => {
    const found = await page.evaluate(() => [...globalThis.document.querySelector('studio-rules-screen').shadowRoot.querySelectorAll('ocelle-dialog [data-exact]')].map((each) => each.textContent));
    assert.ok(found.some((each) => each.includes('<b>x</b> [a](https://example.org)')), JSON.stringify(found));
    assert.equal(await page.locator('studio-rules-screen ocelle-dialog').locator('b, a').count(), 0);
  }, question({ text }));
});

test('a yes gives agents an earlier text: it is shown in full, and a sentence says that agents get this one (US6-3)', async () => {
  const earlierText = `${'A sentence of the earlier text. '.repeat(60)}The very last word.`;
  await opened((page) => assertSays(page, 'If you say yes, agents get this earlier text', earlierText, '2. Discounts are rounded down.'), question({ earlierText }));
});

for (const [name, yes] of [[ANSWERS[0], true], [ANSWERS[1], false]]) {
  test(`"${name}": one event, also after a double click, with the question and the state that was shown (US6-2)`, async () => {
    await opened(async (page, of) => {
      const button = page.locator('studio-rules-screen ocelle-dialog').getByRole('button', { name, exact: true });
      assert.equal(await button.count(), 1, name);
      await button.dblclick();
      await atRest(page);
      assert.deepEqual(await sent(page), [{ name: 'studio-rules-open-item', detail: { kind: 'question', id: of.id } }, ANSWER(of, yes)]);
      const event = (await sentEvents(page)).at(-1);
      assert.deepEqual([event.bubbles, event.composed], [true, true]);
      await assertSays(page, 'Your answer is on its way');
      assert.deepEqual((await modal(page)).actions, []);
    });
  });
}

// ---- hidden characters (FR-009) ----

for (const [what, over, field] of [
  ['the title', { title: `Prices${HIDDEN} in cents` }, 'the title'],
  ['the text', { text: `One${HIDDEN}two.` }, 'the record'],
  ['the earlier text', { earlierText: `One${HIDDEN}two.` }, 'the earlier text'],
  ['the words of a reason', { reasons: [{ decision: 1, words: 'plain', sentence: null }, { decision: 2, words: `dra${HIDDEN}ft`, sentence: null }] }, 'why Kiblet asks'],
  ['the sentence of a reason', { reasons: [{ decision: null, words: 'draft', sentence: `A dra${HIDDEN}ft.` }] }, 'why Kiblet asks'],
  ['the file', { file: `docs/${HIDDEN}12.md` }, 'the file'],
]) {
  test(`a hidden character in ${what}: the warning names it before the text, and a mark is at its place`, async () => {
    await opened(async (page) => {
      await assertSays(page, 'This record has a character you cannot see', `Look at: ${field}.`, 'zero-width space');
      const { marks, unwarned } = await marksOf(page);
      assert.ok(marks >= 1, 'there is a mark');
      assert.equal(unwarned, 0);
    }, question(over));
  });
}

test('only Kiblet names a field: the warning names it, and says that Studio could not mark the place', async () => {
  for (const [name, field] of [['title', 'the title'], ['text', 'the record'], ['earlierText', 'the earlier text'], ['reasons', 'why Kiblet asks'], ['file', 'the file'], ['something', 'something']]) {
    await opened(async (page) => {
      await assertSays(page, `Look at: ${field}.`, 'Studio could not mark the place');
      assert.equal((await marksOf(page)).marks, 0);
    }, question({ earlierText: 'An earlier text.', hiddenCharacters: [name] }));
  }
});

// ---- states ----

test('while the details are read, or could not be read: what the tile holds, and no answer (US2-14, US2-15)', async () => {
  for (const [content, words, actions] of [['reading', 'The rest is being read', []], ['unread', 'The details could not be read', ['Read it again']]]) {
    await opened(async (page, of) => {
      await assertSays(page, of.title, of.file, words);
      assert.deepEqual((await modal(page)).actions, actions);
    }, question(), content);
  }
});

test('the record changes while the question is open: the question says so in its own words (US6-4)', async () => {
  await opened(async (page, of, data) => {
    const next = { ...of, seen: 'q-12-second', text: 'Another text.' };
    await supply(page, { view: { ...data, details: [questionDetail(next, 9)] } });
    await assertSays(page, 'This question has changed', 'Another text.');
    await assertNot(page, 'This rule');
    assert.deepEqual((await modal(page)).actions, ['Go on with the new state']);
    await press(page, 'Go on with the new state');
    await press(page, ANSWERS[1]);
    assert.deepEqual((await sent(page)).at(-1), ANSWER(next, false));
  });
});

for (const [what, outcome, says, actions] of [
  ['the record changed', () => refused('record-changed'), ['The decision record changed'], ['Read it again']],
  ['someone answered it with yes', () => answeredElsewhere(), ['This question was already answered', 'Answered with yes by Eve'], []],
  ['someone answered it with no', () => answeredElsewhere(false), ['Answered with no by Eve'], []],
  ['the answer was lost', () => ({ is: 'lost' }), ['Studio does not know if your answer arrived'], ['Read it again']],
  ['the proof was not given', () => ({ is: 'no-proof' }), ['Your answer did not count.'], ANSWERS],
  ['another refusal', () => refused('something-else'), ['Kiblet did not take your answer'], ANSWERS],
]) {
  test(`an answer comes back, ${what}: its sentence and what is left to do (FR-020)`, async () => {
    await opened(async (page, of, data) => {
      await press(page, ANSWERS[0]);
      await supply(page, { view: { ...data, results: [questionResult(of, 9, outcome())] } });
      await assertSays(page, ...says);
      await assertNot(page, 'the rule', 'This rule');
      assert.deepEqual((await modal(page)).actions, actions);
    });
  });
}

test('lost, and the question is gone: it no longer waits, and Studio cannot tell how it was answered (US3-4)', async () => {
  await opened(async (page, of, data) => {
    await press(page, ANSWERS[0]);
    const lost = { ...data, results: [questionResult(of, 9, { is: 'lost' })] };
    await supply(page, { view: lost });
    await supply(page, { view: { ...lost, details: [questionDetail(of, 12, 'gone')] } });
    await assertSays(page, 'This question no longer waits for you', 'Studio cannot tell how it was answered.');
    assert.deepEqual((await modal(page)).actions, []);
  });
});

test('a question that is over does not say what a yes means any more (data-model.md, "Questions and forms")', async () => {
  await opened(async (page, of, data) => {
    const MEANS = 'If you say yes';
    await assertSays(page, MEANS);
    await supply(page, { view: { ...data, details: [questionDetail(of, 9, 'gone')] } });
    await supply(page, { view: { ...data, details: [questionDetail(of, 10, 'unread')] } });
    await assertSays(page, of.title);
    await assertNot(page, MEANS);
    assert.doesNotMatch((await modal(page)).title, /Is this decided/, 'the title does not ask any more');
  });
});

test('the answer was sent before the screen was there, and it was stored: the message does not say which answer it was', async () => {
  const of = question();
  const data = view({ questions: read([summary(of)]), results: [questionResult(of, 8, { is: 'sent' })] });
  await openScreen(gallery, { view: data }, async (page) => {
    await supply(page, { view: { ...data, results: [questionResult(of, 9, { is: 'stored', version: null })] } });
    const words = await page.evaluate(() => globalThis.rulesGallery.words());
    assert.ok(words.includes('Your answer was stored.'), words);
    assert.doesNotMatch(words, /look this up|Left out/);
  });
});

test('an answer that did not count after closing: a message with "Open this question", and the tag on the tile (US3-8)', async () => {
  await opened(async (page, of, data) => {
    await press(page, ANSWERS[0]);
    await page.keyboard.press('Escape');
    await atRest(page);
    await supply(page, { view: { ...data, results: [questionResult(of, 9, { is: 'lost' })] } });
    const [tile] = await tiles(page);
    assert.ok(tile.text.includes('Not answered'), tile.text);
    assert.equal(await count(page, 'button', 'Open this rule'), 0);
    await press(page, 'Open this question');
    assert.deepEqual((await sent(page)).at(-1), { name: 'studio-rules-open-item', detail: { kind: 'question', id: of.id } });
    await assertSays(page, 'Studio does not know if your answer arrived');
  });
});
