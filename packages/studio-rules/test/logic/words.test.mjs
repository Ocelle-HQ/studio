// The interface sentences (plan D13): the ones that the spec or the catalogue names, and the words that FR-026 excludes.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import * as words from '../../src/defaults/words.ts';

const source = readFileSync(new URL('../../src/defaults/words.ts', import.meta.url), 'utf8');

/** Every text that is reachable from an exported value; a function is not called. */
function textsOf(value) {
  if (typeof value === 'string') return [value];
  if (value instanceof Map) return [...value.values()].flatMap(textsOf);
  if (value !== null && typeof value === 'object') return Object.values(value).flatMap(textsOf);
  return [];
}
const texts = Object.entries(words).flatMap(([name, value]) => textsOf(value).map((text) => ({ name, text })));

test('the sentences that the spec names', () => {
  assert.equal(words.SIGN_IN_ENDED, 'Your sign-in to Kiblet has ended');
  assert.equal(words.NO_APPROVED_RULES, 'No approved rules yet');
  assert.equal(words.READING_RULES, 'The rules are being read');
  assert.equal(words.TODAY, 'Today');
});

test('no exported text is empty', () => {
  assert.ok(texts.length > 0, 'words.ts exports no text');
  assert.deepEqual(texts.filter(({ text }) => text.trim() === '').map(({ name }) => name), []);
});

for (const [what, pattern] of [
  ['ADR', /\bADRs?\b/i],
  ['in force', /\bin[ -]force\b/i],
  ['withdraw', /withdr[ae]w/i],
  ['outdated', /outdated/i],
  ['contradicts', /contradict/i],
  ['a code with an underscore', /\b[a-z]+_[a-z_]+\b/],
]) {
  test(`the file has no "${what}" (FR-026)`, () => assert.doesNotMatch(source, pattern));
}

test('no sentence has the code of a refusal (FR-026)', () => {
  const codes = /question-answered|newer-version|record-changed|rule-ended|replaced-not-in-force|separate-yes|something-else/;
  assert.deepEqual(texts.filter(({ text }) => codes.test(text)), []);
});
