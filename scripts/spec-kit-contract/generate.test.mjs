// The sort order of the generator (review R1-03, SonarCloud javascript:S2871): every sort names its comparator, and the
// string comparator orders by UTF-16 code unit, the order of a default sort, so the generated files stay byte-identical.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as generate from './generate.mjs';

const { byCodeUnit } = generate;
const SOURCE = readFileSync(fileURLToPath(new URL('./generate.mjs', import.meta.url)), 'utf8');

test('byCodeUnit orders strings as a default sort does: by UTF-16 code unit, not by locale', () => {
  assert.equal(typeof byCodeUnit, 'function', 'generate.mjs exports byCodeUnit');
  const words = ['b', 'a', 'B', 'Z', 'é', 'e', 'a~', 'a.b', 'a-b', 'Aa', '', '\u{1F600}', '\uFFFF', '10', '9'];
  assert.deepEqual([...words].sort(byCodeUnit), [...words].sort());
  assert.deepEqual(['b', 'é', 'Z', 'a'].sort(byCodeUnit), ['Z', 'a', 'b', 'é']);
  assert.equal(byCodeUnit('a', 'a'), 0);
  assert.ok(byCodeUnit('a', 'b') < 0);
  assert.ok(byCodeUnit('b', 'a') > 0);
});

test('every sort in generate.mjs names its comparator', () => {
  const bare = SOURCE.split('\n').flatMap((line, i) => (/\.sort\(\s*\)/.test(line) ? [`generate.mjs:${i + 1}: ${line.trim()}`] : []));
  assert.deepEqual(bare, []);
});

test('every sort in the spec-kit-contract modules names its comparator (SonarCloud S2871)', () => {
  const dir = fileURLToPath(new URL('.', import.meta.url));
  const modules = readdirSync(dir).filter((n) => n.endsWith('.mjs') && !n.endsWith('.test.mjs'));
  assert.ok(modules.includes('check.mjs') && modules.includes('no-parse.mjs'), modules.join(', '));
  const bare = modules.flatMap((name) =>
    readFileSync(`${dir}${name}`, 'utf8').split('\n').flatMap((line, i) => (/\.sort\(\s*\)/.test(line) ? [`${name}:${i + 1}: ${line.trim()}`] : [])),
  );
  assert.deepEqual(bare, []);
});
