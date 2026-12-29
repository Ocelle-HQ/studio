// Where the tooling tests run (plan D13): every tooling/speckit/test/*.test.mjs file is in exactly one of the two
// package.json lists, test:scripts (the hygiene gate, no workspace needed) and test:story-flow (the story flow and
// the quickstart, which have the pnpm store, cargo and the real tools). A new file in neither list would never run;
// one in both would run in the hygiene gate, which has no store.
// Run: node --test tooling/speckit/test/story-test-lists.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const scripts = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).scripts ?? {};
const listed = (name) => (scripts[name] ?? '').split(/\s+/).filter((a) => a.startsWith('tooling/speckit/test/'));

test('package.json has a test:story-flow script that runs node --test', () => {
  assert.match(scripts['test:story-flow'] ?? '', /^node --test /);
});

test('every tooling test file is in exactly one of test:scripts and test:story-flow, and every listed file exists', () => {
  const files = readdirSync(join(root, 'tooling/speckit/test')).filter((f) => f.endsWith('.test.mjs')).map((f) => `tooling/speckit/test/${f}`);
  assert.ok(files.length >= 4);
  const pure = listed('test:scripts');
  const flow = listed('test:story-flow');
  const wrong = files.filter((f) => pure.filter((x) => x === f).length + flow.filter((x) => x === f).length !== 1);
  assert.deepEqual(wrong, []);
  assert.deepEqual([...pure, ...flow].filter((f) => !existsSync(join(root, f))), [], 'listed files that do not exist');
});

test('the flow-only list holds the worktree reproduction and the real-tool fixtures', () => {
  assert.deepEqual(listed('test:story-flow').sort(), [
    'tooling/speckit/test/story-test-fixtures.test.mjs',
    'tooling/speckit/test/story-test-worktree.test.mjs',
  ]);
});

// Top-level scripts/*.test.mjs files are separate processes named one by one (specs/028-hygiene-leg-cpu, plan D9): each
// tracked one is in exactly one of test:scripts (the hygiene gate) and test:scripts:dormant (kept, not run by a gate).
test('every tracked top-level scripts test file is in exactly one of test:scripts and test:scripts:dormant', () => {
  const tracked = execFileSync('git', ['ls-files', '-z', '--', 'scripts/*.test.mjs'], { cwd: root, encoding: 'utf8' }) // NOSONAR S4036: git from PATH, test-only
    .split('\0').filter((f) => /^scripts\/[^/]+\.test\.mjs$/.test(f));
  assert.ok(tracked.length >= 4, 'git lists the top-level scripts test files');
  const words = (name) => (scripts[name] ?? '').split(/\s+/);
  const active = words('test:scripts');
  const dormant = words('test:scripts:dormant');
  const wrong = tracked.filter((f) => active.filter((x) => x === f).length + dormant.filter((x) => x === f).length !== 1);
  assert.deepEqual(wrong, []);
});
