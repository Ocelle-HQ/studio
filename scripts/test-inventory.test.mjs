// The test inventory tool (specs/028-hygiene-leg-cpu, contracts/test-inventory-cli.md, plan D10). It runs only on tiny
// fixture commands after `--`, never the default test:scripts list, which holds this file and would recurse. The tool
// is spawned and judged by its exit status and output; a child's own error text never goes into an assertion message.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const TOOL = resolve(dirname(fileURLToPath(import.meta.url)), 'test-inventory.mjs');
const dir = mkdtempSync(join(tmpdir(), 'inventory-test-'));
after(() => rmSync(dir, { recursive: true, force: true }));

// A nested `node --test` must not inherit the parent runner's context.
const env = { ...process.env };
delete env.NODE_TEST_CONTEXT;

const SAMPLE = `import { describe, test } from 'node:test';
test('Zeta', () => {});
describe('suite', () => {
  test('alpha', () => {});
  describe('empty', () => {});
  describe('inner', () => { test('deep', () => {}); });
  test.skip('skipped one', () => {});
  test.todo('todo one');
});
test('dup', () => {});
test('dup', () => {});
test('with sub', async (t) => { await t.test('child', () => {}); });
test('Ärger', () => {});
`;
const EXPECTED = [
  'Zeta',
  'dup',
  'dup',
  'suite > alpha',
  'suite > inner > deep',
  'suite > skipped one # SKIP',
  'suite > todo one # TODO',
  'with sub',
  'with sub > child',
  'Ärger',
  'count: 10',
];

const write = (name, text) => {
  const p = join(dir, name);
  writeFileSync(p, text);
  return p;
};
const sample = write('sample.test.mjs', SAMPLE);
const tap = (file) => ['--', process.execPath, '--test', '--test-reporter=tap', file];
const tool = (...args) => spawnSync(process.execPath, [TOOL, ...args], { encoding: 'utf8', env, cwd: dir });
const lines = (file) => readFileSync(file, 'utf8').replace(/\n$/, '').split('\n');

test('record lists each leaf test by its TAP type, with its suite path, sorted by bytes, duplicates kept, then the count', () => {
  const out = join(dir, 'record.txt');
  const r = tool('record', '--out', out, ...tap(sample));
  assert.equal(r.status, 0, 'record exits 0 when every test passed');
  assert.ok(existsSync(out), 'record writes the list');
  assert.deepEqual(lines(out), EXPECTED);
});

test('an empty suite is never an entry and the count equals the run\'s test count', () => {
  const out = join(dir, 'empty.txt');
  const r = tool('record', '--out', out, ...tap(sample));
  assert.equal(r.status, 0);
  const list = lines(out);
  assert.ok(!list.some((l) => l.endsWith('empty')), 'the empty describe is a suite');
  assert.ok(!list.includes('suite') && !list.includes('suite > inner'), 'suites are not entries');
  assert.equal(list.at(-1), `count: ${list.length - 1}`);
});

test('a failing test still appears in the list and record exits 1', () => {
  const failing = write('failing.test.mjs', "import { test } from 'node:test';\ntest('ok one', () => {});\ntest('broken one', () => { throw new Error('boom'); });\n");
  const out = join(dir, 'failing.txt');
  const r = tool('record', '--out', out, ...tap(failing));
  assert.equal(r.status, 1);
  assert.deepEqual(lines(out), ['broken one', 'ok one', 'count: 2']);
});

test('compare exits 0 on an identical list', () => {
  const out = join(dir, 'same.txt');
  assert.equal(tool('record', '--out', out, ...tap(sample)).status, 0);
  const r = tool('compare', '--expected', out, ...tap(sample));
  assert.equal(r.status, 0);
});

test('compare exits 1 and names the first missing and the first extra line when a test is deleted or renamed', () => {
  const out = join(dir, 'before.txt');
  assert.equal(tool('record', '--out', out, ...tap(sample)).status, 0);
  const changed = write('changed.test.mjs', SAMPLE.replace("test('alpha', () => {});\n", '').replace("test('Ärger'", "test('Ärger renamed'"));
  const r = tool('compare', '--expected', out, ...tap(changed));
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /suite > alpha/, 'the missing test is named');
  assert.match(r.stdout + r.stderr, /Ärger renamed/, 'the extra test is named');
  assert.match(r.stdout + r.stderr, /\b10\b/, 'the expected count is printed');
  assert.match(r.stdout + r.stderr, /\b9\b/, 'the actual count is printed');
});

test('a test turned into a skip is a difference', () => {
  const out = join(dir, 'skip-before.txt');
  assert.equal(tool('record', '--out', out, ...tap(sample)).status, 0);
  const skipped = write('skipped.test.mjs', SAMPLE.replace("test('dup', () => {});\ntest('dup'", "test.skip('dup', () => {});\ntest('dup'"));
  const r = tool('compare', '--expected', out, ...tap(skipped));
  assert.equal(r.status, 1);
  assert.match(r.stdout + r.stderr, /dup # SKIP/);
});

test('a count that disagrees with the run\'s test count is a parse error, exit 2', () => {
  const fake = write('fake-tap.mjs', [
    "console.log('TAP version 13');",
    "console.log('# Subtest: one');",
    "console.log('ok 1 - one');",
    "console.log('  ---');",
    "console.log(\"  type: 'test'\");",
    "console.log('  ...');",
    "console.log('1..1');",
    "console.log('# tests 2');",
  ].join('\n'));
  const out = join(dir, 'mismatch.txt');
  const r = tool('record', '--out', out, '--', process.execPath, fake);
  assert.equal(r.status, 2);
});

test('output that is not TAP is a parse error, exit 2, for record and compare', () => {
  const junk = write('junk.mjs', "console.log('hello, not a test report');\n");
  assert.equal(tool('record', '--out', join(dir, 'junk.txt'), '--', process.execPath, junk).status, 2);
  const out = join(dir, 'junk-expected.txt');
  assert.equal(tool('record', '--out', out, ...tap(sample)).status, 0);
  assert.equal(tool('compare', '--expected', out, '--', process.execPath, junk).status, 2);
});
