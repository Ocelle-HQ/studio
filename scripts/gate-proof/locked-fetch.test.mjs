// Unit tests for the locked fetch (no network: the registry answers are fixtures).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { Refusal, UsageError, bareVersion, parseArgs, checkPackument, closure, minimumReleaseAge, parseLockfile, sri } from '../../.github/scripts/locked-fetch.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DAY = 24 * 60;

const LOCK = `lockfileVersion: '9.0'

importers:

  .:
    devDependencies:
      '@spec-kitty/elements':
        specifier: 1.0.0
        version: 1.0.0
      ajv:
        specifier: 8.20.0
        version: 8.20.0
      twin:
        specifier: 1.0.0
        version: 1.0.0
      remote:
        specifier: 1.0.0
        version: 1.0.0
      peered:
        specifier: 2.0.0
        version: 2.0.0(ajv@8.20.0)

packages:

  '@spec-kitty/elements@1.0.0':
    resolution: {integrity: sha512-AAAA, tarball: https://npm.pkg.github.com/download/@spec-kitty/elements/1.0.0/x}

  ajv@8.20.0:
    resolution: {integrity: sha512-ajv}

  fast-uri@3.1.8:
    resolution: {integrity: sha512-uri}

  twin@1.0.0:
    resolution: {integrity: sha512-twin}

  fast-uri@2.0.0:
    resolution: {integrity: sha512-uri2}

  remote@1.0.0:
    resolution: {integrity: sha512-remote, tarball: https://example.test/remote.tgz}

  peered@2.0.0:
    resolution: {integrity: sha512-peered}

snapshots:

  '@spec-kitty/elements@1.0.0': {}

  ajv@8.20.0:
    dependencies:
      fast-uri: 3.1.8

  fast-uri@3.1.8: {}

  fast-uri@2.0.0: {}

  twin@1.0.0:
    dependencies:
      fast-uri: 2.0.0

  remote@1.0.0: {}

  peered@2.0.0(ajv@8.20.0):
    dependencies:
      ajv: 8.20.0
`;

test('parseLockfile reads root devDependencies, integrity and snapshot dependencies', () => {
  const lock = parseLockfile(LOCK);
  assert.equal(lock.rootDev.get('ajv'), '8.20.0');
  assert.equal(lock.rootDev.get('peered'), '2.0.0(ajv@8.20.0)');
  assert.equal(lock.packages.get('ajv@8.20.0').integrity, 'sha512-ajv');
  assert.match(lock.packages.get('@spec-kitty/elements@1.0.0').tarball, /^https:\/\/npm\.pkg\.github\.com\//);
  assert.deepEqual([...lock.snapshots.get('ajv@8.20.0')], [['fast-uri', '3.1.8']]);
  assert.equal(bareVersion('2.0.0(ajv@8.20.0)'), '2.0.0');
});

test('closure walks snapshot dependencies, peer-suffixed root entries included', () => {
  const lock = parseLockfile(LOCK);
  assert.deepEqual([...closure(lock, ['ajv'])], [['ajv', '8.20.0'], ['fast-uri', '3.1.8']]);
  assert.deepEqual([...closure(lock, ['peered'])], [['peered', '2.0.0'], ['ajv', '8.20.0'], ['fast-uri', '3.1.8']]);
});

test('closure refuses the private scope, explicit tarballs, version conflicts and unknown names', () => {
  const lock = parseLockfile(LOCK);
  assert.throws(() => closure(lock, ['@spec-kitty/elements']), (e) => e instanceof Refusal && /private registry/.test(e.message));
  assert.throws(() => closure(lock, ['remote']), (e) => e instanceof Refusal && /explicit tarball/.test(e.message));
  assert.throws(() => closure(lock, ['ajv', 'twin']), (e) => e instanceof Refusal && /flat install/.test(e.message));
  assert.throws(() => closure(lock, ['nope']), (e) => e instanceof Refusal && /not a root devDependency/.test(e.message));
  assert.throws(() => parseLockfile('lockfileVersion: 5.4\n'), Refusal);
});

test('the real lockfile resolves the class A set (yaml, ajv) to one flat public closure', () => {
  const lock = parseLockfile(readFileSync(join(ROOT, 'pnpm-lock.yaml'), 'utf8'));
  const set = closure(lock, ['yaml', 'ajv']);
  assert.ok(set.has('yaml') && set.has('ajv'));
  for (const [name] of set) assert.ok(!name.startsWith('@spec-kitty/'), name);
});

test('minimumReleaseAge is read from pnpm-workspace.yaml and is mandatory', () => {
  assert.equal(minimumReleaseAge('packages:\n  - a\nminimumReleaseAge: 20160\n'), 20160);
  assert.throws(() => minimumReleaseAge('packages:\n  - a\n'), Refusal);
  assert.equal(minimumReleaseAge(readFileSync(join(ROOT, 'pnpm-workspace.yaml'), 'utf8')), 14 * DAY);
});

test('checkPackument enforces integrity, age and the public tarball host', () => {
  const now = Date.parse('2026-12-20T00:00:00Z');
  const doc = (published, integrity = 'sha512-x', tarball = 'https://registry.npmjs.org/p/-/p-1.0.0.tgz') => ({
    versions: { '1.0.0': { dist: { integrity, tarball } } }, time: { '1.0.0': published },
  });
  assert.equal(checkPackument('p', '1.0.0', doc('2026-12-01T00:00:00Z'), 'sha512-x', 14 * DAY, now), 'https://registry.npmjs.org/p/-/p-1.0.0.tgz');
  assert.throws(() => checkPackument('p', '1.0.0', doc('2026-12-10T00:00:00Z'), 'sha512-x', 14 * DAY, now), /10\.0 days old; minimumReleaseAge is 14 days/);
  assert.throws(() => checkPackument('p', '1.0.0', doc('2026-12-01T00:00:00Z', 'sha512-y'), 'sha512-x', 14 * DAY, now), /integrity differs/);
  assert.throws(() => checkPackument('p', '1.0.0', doc('2026-12-01T00:00:00Z', 'sha512-x', 'https://example.test/p.tgz'), 'sha512-x', 14 * DAY, now), /not on/);
  assert.throws(() => checkPackument('p', '2.0.0', doc('2026-12-01T00:00:00Z'), 'sha512-x', 14 * DAY, now), /not on/);
  assert.throws(() => checkPackument('p', '1.0.0', { versions: doc('x').versions, time: {} }, 'sha512-x', 14 * DAY, now), /no publish time/);
});

test('sri is the npm sha512 integrity form', () => {
  assert.equal(sri(Buffer.from('')), 'sha512-z4PhNX7vuL3xVChQ1m2AB9Yg5AULVxXcg/SpIdNs6c5H0NE8XYXysP+DGNKHfuwvY7kxvUdBeoGlODJ6+SfaPg==');
});

// Fail closed on the command line (review N2, N3): no input may turn a check off.
const SCRIPT = join(ROOT, '.github/scripts/locked-fetch.mjs');
const runFetch = (args, cwd = ROOT) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: 'utf8' });

test('parseArgs rejects an unparseable --now, a missing value and an unknown option', () => {
  assert.equal(parseArgs(['yaml', '--now', '2026-12-20T00:00:00Z']).now, Date.parse('2026-12-20T00:00:00Z'));
  for (const bad of [['yaml', '--now', 'not-a-date'], ['yaml', '--now'], ['yaml', '--root'], ['yaml', '--fast']]) {
    assert.throws(() => parseArgs(bad), UsageError, bad.join(' '));
  }
  const r = runFetch(['yaml', '--now', 'not-a-date']);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /--now/);
});

test('an existing pnpm-written node_modules is refused, never taken as verified', () => {
  const dir = mkdtempSync(join(tmpdir(), 'lf-modules-'));
  try {
    mkdirSync(join(dir, 'node_modules'), { recursive: true });
    writeFileSync(join(dir, 'node_modules', '.modules.yaml'), 'layoutVersion: 5\n');
    const r = runFetch(['yaml', '--root', dir]);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /refuses to write into a node_modules made by pnpm install/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
