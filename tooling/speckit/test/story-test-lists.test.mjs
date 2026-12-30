// Where the tooling tests run (plan D13): every tooling/speckit/test/*.test.mjs file is in exactly one of the two
// package.json lists, test:scripts (the hygiene gate, no workspace needed) and test:story-flow (the story flow and
// the quickstart, which have the pnpm store, cargo and the real tools). A new file in neither list would never run;
// one in both would run in the hygiene gate, which has no store. And no stand-in (specs/032 FR-007, SC-002): nothing in
// the tracked tree or the runner provides an @spec-kitty/* package, so a mission-ui test that imports one is 2.
// Run: node --test tooling/speckit/test/story-test-lists.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { storyEnv } from './lib/story-env.mjs';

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

test('the flow-only list holds the worktree reproduction, the real-tool fixtures and the real-browser fixtures', () => {
  assert.deepEqual(listed('test:story-flow').sort(), [
    'tooling/speckit/test/story-browser-real.test.mjs',
    'tooling/speckit/test/story-test-fixtures.test.mjs',
    'tooling/speckit/test/story-test-worktree.test.mjs',
  ]);
});

test('the browser start tests with stand-in tools are in test:scripts', () => {
  assert.ok(listed('test:scripts').includes('tooling/speckit/test/story-browser.test.mjs'), 'story-browser.test.mjs is not in test:scripts');
});

// ---- no stand-in for @spec-kitty/* (specs/032 FR-007, SC-002; T005) ----
// The scope is held in two parts, so this file's own text is no hit.
const SCOPE = '@spec-' + 'kitty';
const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', env: storyEnv() }).split('\0').filter(Boolean);
const text = (p) => {
  try {
    return readFileSync(join(root, p), 'utf8');
  } catch {
    return '';
  }
};
// The runner: the test and setup commands and every helper they start.
const RUNNER_FILES = ['story-test.sh', 'story-setup.sh', 'story-browser.mjs', 'story-suites.mjs', 'story-missing-hook.mjs', 'story-vitest-reporter.mjs', 'missing-deps.mjs'].map((f) => `tooling/speckit/bin/${f}`);

test('no stand-in: no tracked path provides an @spec-kitty/* package (no directory, no manifest naming one)', () => {
  assert.deepEqual(tracked.filter((p) => p.split('/').includes(SCOPE)), [], 'tracked paths under an @spec-kitty directory');
  const manifests = tracked.filter((p) => p.endsWith('package.json'));
  const named = manifests.filter((p) => String(JSON.parse(text(p) || '{}').name ?? '').startsWith(`${SCOPE}/`));
  assert.deepEqual(named, [], 'manifests naming an @spec-kitty package');
  const deps = manifests.filter((p) => {
    const m = JSON.parse(text(p) || '{}');
    return ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'].some((f) => Object.keys(m[f] ?? {}).some((n) => n.startsWith(`${SCOPE}/`)))
      || JSON.stringify(m.imports ?? {}).includes(SCOPE) || JSON.stringify(m.pnpm?.overrides ?? {}).includes(SCOPE);
  });
  assert.deepEqual(deps, [], 'manifests depending on, importing or overriding an @spec-kitty package');
});

test('no stand-in: no vite or vitest config aliases or pre-bundles @spec-kitty/*, no tsconfig maps it, no import map names it', () => {
  const configs = tracked.filter((p) => /(^|\/)(vite|vitest)(\.[a-z]+)?\.config\.[cm]?[jt]s$/.test(p) || /(^|\/)vitest\.workspace\.[cm]?[jt]s$/.test(p));
  assert.ok(configs.includes('packages/mission-ui/vitest.config.ts'), configs.join(' '));
  assert.deepEqual(configs.filter((p) => text(p).includes(SCOPE)), [], 'vite or vitest configs naming @spec-kitty');
  const tsconfigs = tracked.filter((p) => /(^|\/)tsconfig[^/]*\.json$/.test(p));
  assert.deepEqual(tsconfigs.filter((p) => text(p).includes(SCOPE)), [], 'tsconfig files mapping @spec-kitty');
  const importMaps = tracked.filter((p) => /importmap|import-map/i.test(p) || (/\.html$/.test(p) && /type=["']?importmap/.test(text(p))));
  assert.deepEqual(importMaps.filter((p) => text(p).includes(SCOPE)), [], 'import maps naming @spec-kitty');
});

test('no stand-in: no tracked test mocks @spec-kitty/*', () => {
  const sources = tracked.filter((p) => /\.(ts|mts|js|mjs|tsx)$/.test(p) && /(^|\/)(test|tests|__mocks__)\//.test(p));
  const mocks = sources.filter((p) => new RegExp(`vi\\.(do)?[mM]ock\\(\\s*['"\`]${SCOPE}`).test(text(p)) || p.includes(`__mocks__/${SCOPE}`));
  assert.deepEqual(mocks, [], 'tests mocking an @spec-kitty package');
});

test('no stand-in: the runner, its browser start included, provides nothing for @spec-kitty/*', () => {
  for (const f of RUNNER_FILES) assert.ok(existsSync(join(root, f)), `${f} is not there`);
  assert.deepEqual(RUNNER_FILES.filter((f) => text(f).includes(SCOPE)), [], 'runner files naming @spec-kitty');
  const fixtures = tracked.filter((p) => p.startsWith('tooling/speckit/test/fixtures/'));
  assert.deepEqual(fixtures.filter((p) => text(p).includes(SCOPE)), [], 'runner fixtures naming @spec-kitty');
});
