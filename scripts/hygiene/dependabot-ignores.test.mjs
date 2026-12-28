// Dependabot npm ignores (ops/001-dependabot-ignores; #56, #59): the dependabot-playwright-ignore rule, its wiring in
// the hygiene gate, the exact ignore list of the repository's .github/dependabot.yml, and regression guards on the
// supply-chain policy the op must leave unchanged. Temporary directories come from os.tmpdir() at run time.
// Op 016 (triage 023) narrowed the @types/node guard from the exact 22.20.4 to any exact 22.y.z pin, checked through
// typesNodePinAllowed in ./types-node-pin.mjs; other majors, ranges, tags and inexact versions still fail.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse, stringify } from 'yaml';
import { repo as fixtureRepo } from './fixture-repo.mjs';
import * as rules from './rules.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SCRIPT = join(ROOT, 'scripts', 'check-hygiene.mjs');
const RULE = 'dependabot-playwright-ignore';
const FILE = '.github/dependabot.yml';
const PW = '@playwright/test';

// Loaded so that a missing module or export fails only the tests that use it, not the whole file.
const pin = await import('./types-node-pin.mjs').catch((error) => ({ loadError: error }));

function allowed(spec) {
  assert.equal(
    typeof pin.typesNodePinAllowed,
    'function',
    `types-node-pin.mjs module or export typesNodePinAllowed is missing${pin.loadError ? `: ${pin.loadError.message}` : ''}`,
  );
  return pin.typesNodePinAllowed(spec);
}

// Calls the rule through the module namespace so a missing export fails the test, not the module load.
function check(doc) {
  assert.equal(typeof rules.checkDependabotPlaywrightIgnore, 'function', 'checkDependabotPlaywrightIgnore is exported');
  return rules.checkDependabotPlaywrightIgnore(doc);
}

function dependabot(ignore) {
  const npm = { 'package-ecosystem': 'npm', directory: '/', schedule: { interval: 'weekly' } };
  if (ignore !== undefined) npm.ignore = ignore;
  return {
    version: 2,
    updates: [{ 'package-ecosystem': 'cargo', directory: '/', schedule: { interval: 'weekly' } }, npm],
  };
}

function assertOneFinding(doc, label) {
  const found = check(doc);
  assert.equal(found.length, 1, `${label}: one finding`);
  assert.equal(found[0].rule, RULE, label);
  assert.equal(found[0].file, FILE, label);
  assert.equal(typeof found[0].message, 'string', label);
  assert.ok(found[0].message.length > 0, label);
}

// Group 1: the rule as a pure function.

test('an unrestricted @playwright/test ignore in the npm entry gives no finding (positive control)', () => {
  assert.deepEqual(check(dependabot([{ 'dependency-name': 'lit' }, { 'dependency-name': PW }])), []);
});

test('an npm entry without an ignore list is a finding', () => {
  assertOneFinding(dependabot(undefined), 'no ignore');
});

test('an ignore list without @playwright/test is a finding', () => {
  assertOneFinding(dependabot([{ 'dependency-name': 'lit' }, { 'dependency-name': 'playwright' }]), 'no pw entry');
});

test('a @playwright/test ignore narrowed by versions is a finding', () => {
  assertOneFinding(dependabot([{ 'dependency-name': PW, versions: ['1.63.0'] }]), 'versions');
});

test('a @playwright/test ignore narrowed by update-types is a finding', () => {
  assertOneFinding(dependabot([{ 'dependency-name': PW, 'update-types': ['version-update:semver-major'] }]), 'update-types');
});

test('a Dependabot file without an npm entry is a finding', () => {
  const doc = dependabot([{ 'dependency-name': PW }]);
  doc.updates = doc.updates.filter((u) => u['package-ecosystem'] !== 'npm');
  assertOneFinding(doc, 'no npm entry');
});

test('a missing Dependabot file (null) is a finding', () => {
  assertOneFinding(null, 'missing file');
});

// Group 2: end to end, the gate on a throwaway git repository.

const repo = (files) => fixtureRepo('hyg-dep-', files);
const gate = (dir) => spawnSync('node', [SCRIPT, '--root', dir], { encoding: 'utf8' });
const pkg = JSON.stringify({ name: 'fixture', private: true, devDependencies: { [PW]: '1.62.1' } }, null, 2);

// One test for both sides: the rule name appears for the fixture without the ignore and not for the one with it.
// Assert on the rule name, not on the exit status, so unrelated fixture findings do not mask it.
test('the gate reports dependabot-playwright-ignore only when the Playwright ignore is missing', () => {
  const without = repo({ 'package.json': pkg, [FILE]: stringify(dependabot([{ 'dependency-name': 'lit' }])) });
  const withIgnore = repo({ 'package.json': pkg, [FILE]: stringify(dependabot([{ 'dependency-name': PW }])) });
  try {
    const a = gate(without);
    assert.match(a.stdout, /FINDING \[dependabot-playwright-ignore\] \.github\/dependabot\.yml/, a.stdout + a.stderr);
    const b = gate(withIgnore);
    // positive control: the gate ran to its summary line
    assert.match(b.stdout, /hygiene: \d+ finding\(s\)/, b.stdout + b.stderr);
    assert.doesNotMatch(b.stdout, /dependabot-playwright-ignore/);
  } finally {
    rmSync(without, { recursive: true, force: true });
    rmSync(withIgnore, { recursive: true, force: true });
  }
});

// Group 3: the repository's own .github/dependabot.yml.

const real = parse(readFileSync(join(ROOT, FILE), 'utf8'));
const npmEntry = real.updates.find((u) => u['package-ecosystem'] === 'npm');

test('the npm entry ignores exactly lit, @types/node majors, postcss-lit 1.4.2 and @playwright/test', () => {
  assert.deepEqual(npmEntry.ignore, [
    { 'dependency-name': 'lit' },
    { 'dependency-name': '@types/node', 'update-types': ['version-update:semver-major'] },
    { 'dependency-name': 'postcss-lit', versions: ['1.4.2'] },
    { 'dependency-name': PW },
  ]);
});

test('the repository Dependabot file passes the dependabot-playwright-ignore rule', () => {
  assert.deepEqual(check(real), []);
});

// Group 4: regression guards, green before and after the change.

test('the npm entry keeps the 14-day cooldown and versioning-strategy increase', () => {
  assert.equal(npmEntry.cooldown['default-days'], 14);
  assert.equal(npmEntry['versioning-strategy'], 'increase');
});

test('every Dependabot entry keeps the 14-day cooldown', () => {
  assert.equal(real.updates.length, 3);
  for (const u of real.updates) assert.equal(u.cooldown?.['default-days'], 14, u['package-ecosystem']);
});

test('pnpm-workspace.yaml keeps minimumReleaseAge 20160', () => {
  assert.equal(parse(readFileSync(join(ROOT, 'pnpm-workspace.yaml'), 'utf8')).minimumReleaseAge, 20160);
});

test('the pinned versions and the Playwright image are unchanged', () => {
  const dev = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).devDependencies;
  assert.equal(dev[PW], '1.62.1');
  assert.equal(dev['postcss-lit'], '1.4.1');
  assert.match(readFileSync(join(ROOT, 'scripts/visual.sh'), 'utf8'), /mcr\.microsoft\.com\/playwright:v1\.62\.1-noble@sha256:/);
});

test('@types/node pin check accepts exact 22.y.z versions', () => {
  for (const spec of ['22.20.4', '22.20.7', '22.21.0', '22.0.0']) {
    assert.equal(allowed(spec), true, JSON.stringify(spec));
  }
  assert.equal(pin.TYPES_NODE_MAJOR, 22);
});

test('@types/node pin check refuses other majors, ranges, tags and inexact versions', () => {
  const refused = [
    '23.0.0', '26.0.0', '21.9.9', '222.0.0',
    '^22.20.4', '~22.20.4', '>=22.20.4', '22.x', '22.20.x',
    '22', '22.20', 'latest', '*',
    '22.20.4-beta.1', '22.20.4+build', '022.1.0', '22.01.0', ' 22.20.4', '',
    undefined, 22,
  ];
  for (const spec of refused) {
    assert.equal(allowed(spec), false, `${JSON.stringify(spec) ?? 'undefined'} (${typeof spec})`);
  }
});

test('root package.json pins @types/node to an exact 22.y.z', () => {
  const dev = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).devDependencies;
  const spec = dev['@types/node'];
  assert.ok(allowed(spec), `root package.json @types/node is ${JSON.stringify(spec)}, not an exact 22.y.z pin`);
});
