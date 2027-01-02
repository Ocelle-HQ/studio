// The number of waiting items for an entry outside of the screen (FR-002): waiting rules plus questions, or not known.
import assert from 'node:assert/strict';
import test from 'node:test';
import { waitingCount } from '../../src/logic/count.ts';
import { five, read, view } from '../support/data.mjs';

const question = { id: 'q-12', number: 12, title: 'How we choose libraries', file: '0012-libraries.md', hiddenCharacters: [] };
const lists = (proposals, questions) => view({ proposals, questions });

test('waiting rules and questions are added up; approved rules do not count', () => {
  assert.equal(waitingCount('ready', view({ proposals: read(five()), questions: read([question]), rules: read(five()) })), 6);
});

test('nothing waits: the number is 0, not "not known"', () => {
  assert.equal(waitingCount('ready', view()), 0);
});

test('a list that could not be read again keeps its number', () => {
  assert.equal(waitingCount('ready', lists({ state: 'out-of-date', items: five() }, read([question]))), 6);
});

// The scaffold gives null for everything, so these cases are guards; the ones above fail there.
for (const state of ['reading', 'unread']) {
  test(`not known while one of the two lists is "${state}"`, () => {
    assert.equal(waitingCount('ready', lists({ state }, read([question]))), null);
    assert.equal(waitingCount('ready', lists(read(five()), { state })), null);
  });
}

for (const status of ['loading', 'error', 'offline', 'signed-out']) {
  test(`not known while the screen is "${status}", also with the last data`, () => {
    assert.equal(waitingCount(status, view({ proposals: read(five()) })), null);
    assert.equal(waitingCount(status, null), null);
  });
}

test('the list of approved rules does not matter', () => {
  assert.equal(waitingCount('ready', view({ questions: read([question]), rules: { state: 'unread' } })), 1);
});
