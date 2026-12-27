// Unit tests for the locked fetch (no network: the registry answers are fixtures).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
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

// Security age exceptions (specs/003-security-age-exceptions, US1, research R-01, R-07). The registry is a fixture
// served by a fetch stub preloaded into the child process: no socket is opened.
const EX_NOW = Date.parse('2026-12-21T12:00:00Z');
const EX_DAY = 24 * 60 * 60 * 1000;
const iso = (ms) => new Date(ms).toISOString().replace('.000Z', 'Z');

test('checkPackument accepts a young version only when its name@version is in the excepted set', () => {
  const young = iso(EX_NOW - 3 * EX_DAY);
  const doc = { versions: { '1.1.0': { dist: { integrity: 'sha512-x', tarball: 'https://registry.npmjs.org/p/-/p-1.1.0.tgz' } },
    '1.1.1': { dist: { integrity: 'sha512-x', tarball: 'https://registry.npmjs.org/p/-/p-1.1.1.tgz' } } },
  time: { '1.1.0': young, '1.1.1': young } };
  assert.equal(checkPackument('p', '1.1.0', doc, 'sha512-x', 14 * DAY, EX_NOW, new Set(['p@1.1.0'])), 'https://registry.npmjs.org/p/-/p-1.1.0.tgz');
  assert.throws(() => checkPackument('p', '1.1.1', doc, 'sha512-x', 14 * DAY, EX_NOW, new Set(['p@1.1.0'])), /3\.0 days old; minimumReleaseAge is 14 days/);
  assert.throws(() => checkPackument('p', '1.1.0', doc, 'sha512-x', 14 * DAY, EX_NOW, new Set()), /days old/);
  assert.throws(() => checkPackument('p', '1.1.0', doc, 'sha512-y', 14 * DAY, EX_NOW, new Set(['p@1.1.0'])), /integrity differs/);
});

function tarballOf(name, version) {
  const dir = mkdtempSync(join(tmpdir(), 'lf-pkg-'));
  try {
    mkdirSync(join(dir, 'package'));
    writeFileSync(join(dir, 'package', 'package.json'), JSON.stringify({ name, version }));
    const r = spawnSync('tar', ['-czf', '-', '-C', dir, 'package']);
    assert.equal(r.status, 0);
    return r.stdout;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * A fixture root: `fixed` (young, 1.1.0) depends on `dep` (young, 2.0.1); `old` is 30 days old. `rootVersion` lets a
 * test give `fixed` a peer suffix. Returns {dir, run(names, entries)}.
 */
function exceptionRoot({ fixedVersion = '1.1.0', rootVersion = fixedVersion, depYoung = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'lf-exc-'));
  const pkgs = { fixed: [fixedVersion, EX_NOW - 3 * EX_DAY], dep: ['2.0.1', EX_NOW - (depYoung ? 2 : 30) * EX_DAY], old: ['1.0.0', EX_NOW - 30 * EX_DAY], peerx: ['1.0.0', EX_NOW - 30 * EX_DAY] };
  const routes = {};
  const integrity = {};
  for (const [name, [version, published]] of Object.entries(pkgs)) {
    const bytes = tarballOf(name, version);
    integrity[name] = sri(bytes);
    const tarball = `https://registry.npmjs.org/${name}/-/${name}-${version}.tgz`;
    routes[tarball] = bytes.toString('base64');
    routes[`https://registry.npmjs.org/${name}`] = Buffer.from(JSON.stringify({
      name, versions: { [version]: { dist: { integrity: integrity[name], tarball } } }, time: { [version]: iso(published) },
    })).toString('base64');
  }
  const snapKey = `fixed@${rootVersion}`;
  writeFileSync(join(dir, 'pnpm-lock.yaml'), `lockfileVersion: '9.0'

importers:

  .:
    devDependencies:
      fixed:
        specifier: ${fixedVersion}
        version: ${rootVersion}
      old:
        specifier: 1.0.0
        version: 1.0.0

packages:

  fixed@${fixedVersion}:
    resolution: {integrity: ${integrity.fixed}}

  dep@2.0.1:
    resolution: {integrity: ${integrity.dep}}

  old@1.0.0:
    resolution: {integrity: ${integrity.old}}

  peerx@1.0.0:
    resolution: {integrity: ${integrity.peerx}}

snapshots:

  '${snapKey}':
    dependencies:
      dep: 2.0.1

  dep@2.0.1: {}

  old@1.0.0: {}

  peerx@1.0.0: {}
`);
  writeFileSync(join(dir, 'pnpm-workspace.yaml'), 'packages:\n  - packages/*\nminimumReleaseAge: 20160\n');
  writeFileSync(join(dir, 'routes.json'), JSON.stringify(routes));
  const preload = join(dir, 'fetch-stub.mjs');
  writeFileSync(preload, `import { readFileSync } from 'node:fs';
const routes = JSON.parse(readFileSync(${JSON.stringify(join(dir, 'routes.json'))}, 'utf8'));
globalThis.fetch = async (url) => {
  const body = routes[String(url)];
  return body === undefined ? new Response('not found', { status: 404 }) : new Response(Buffer.from(body, 'base64'), { status: 200 });
};
`);
  const run = (names, entries) => {
    if (entries !== undefined) {
      mkdirSync(join(dir, '.github'), { recursive: true });
      writeFileSync(join(dir, '.github', 'security-age-exceptions.json'), JSON.stringify({ version: 1, entries }));
    }
    rmSync(join(dir, 'node_modules'), { recursive: true, force: true });
    return spawnSync(process.execPath, ['--import', pathToFileURL(preload).href, SCRIPT, ...names, '--root', dir, '--now', iso(EX_NOW)],
      { cwd: ROOT, encoding: 'utf8' });
  };
  return { dir, run, published: (name) => iso(pkgs[name][1]) };
}

const EX_PLUS14 = (published) => iso(Date.parse(published) + 14 * EX_DAY);

function fixedEntry(root, over = {}) {
  const published = over.published ?? root.published('fixed');
  return {
    kind: 'advisory', ecosystem: 'npm', package: 'fixed', version: '1.1.0', advisory: 'GHSA-2345-6789-cfgh',
    reason: 'Fixes a fixture vulnerability in fixed 1.0.x.', added: '2026-12-19', published, expires: EX_PLUS14(published),
    fixes: { introduced: '0', fixed: '1.1.0' },
    evidence: {
      osv_id: 'GHSA-2345-6789-cfgh', aliases: [], modified: '2026-12-17T00:00:00Z', withdrawn: null,
      affected: [{ package: { ecosystem: 'npm', name: 'fixed' }, ranges: [{ type: 'SEMVER', events: [{ introduced: '0' }, { fixed: '1.1.0' }] }] }],
    },
    ...over,
  };
}

function depEntry(root, over = {}) {
  const published = root.published('dep');
  return {
    kind: 'linked', ecosystem: 'npm', package: 'dep', version: '2.0.1', advisory: 'GHSA-2345-6789-cfgh',
    reason: 'Young direct dependency of the fixed 1.1.0 fix.', added: '2026-12-19', published, expires: EX_PLUS14(published),
    parent: { package: 'fixed', version: '1.1.0' }, ...over,
  };
}

test('locked fetch: a young version with a valid unexpired npm entry is accepted and named in the success line', () => {
  const root = exceptionRoot({ depYoung: false });
  try {
    const r = root.run(['fixed'], [fixedEntry(root)]);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /security age exceptions? for [^)]*fixed@1\.1\.0/);
    assert.equal(JSON.parse(readFileSync(join(root.dir, 'node_modules', 'fixed', 'package.json'), 'utf8')).version, '1.1.0');
  } finally { rmSync(root.dir, { recursive: true, force: true }); }
});

test('locked fetch: an expired entry is refused with the age message, naming the problem', () => {
  const root = exceptionRoot({ depYoung: false });
  try {
    // The entry claims an earlier publish time than the registry's, so it has expired while the version is young.
    const r = root.run(['fixed'], [fixedEntry(root, { published: '2026-12-01T00:00:00Z', added: '2026-12-01' })]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /fixed@1\.1\.0 is 3\.0 days old; minimumReleaseAge is 14 days/);
    assert.match(r.stderr, /expired/);
  } finally { rmSync(root.dir, { recursive: true, force: true }); }
});

test('locked fetch: an invalid entry or an invalid file grants nothing and the refusal names the problem (R-07)', () => {
  const root = exceptionRoot({ depYoung: false });
  try {
    const bad = root.run(['fixed'], [fixedEntry(root, { advisory: 'GHSA-bad' })]);
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /fixed@1\.1\.0 is 3\.0 days old; minimumReleaseAge is 14 days/);
    assert.match(bad.stderr, /advisory/);
    mkdirSync(join(root.dir, '.github'), { recursive: true });
    writeFileSync(join(root.dir, '.github', 'security-age-exceptions.json'), JSON.stringify({ version: 2, entries: [fixedEntry(root)] }));
    const malformed = root.run(['fixed']);
    assert.equal(malformed.status, 1);
    assert.match(malformed.stderr, /days old/);
    assert.match(malformed.stderr, /malformed/);
    const old = root.run(['old']);
    assert.equal(old.status, 0, 'a bad file never refuses an old-enough version');
  } finally { rmSync(root.dir, { recursive: true, force: true }); }
});

test('locked fetch: an entry admits its exact version only; a different young version is refused', () => {
  const exact = exceptionRoot({ depYoung: false });
  const next = exceptionRoot({ fixedVersion: '1.1.1', depYoung: false });
  try {
    assert.equal(exact.run(['fixed'], [fixedEntry(exact)]).status, 0);
    const r = next.run(['fixed'], [fixedEntry(next)]);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /fixed@1\.1\.1 is 3\.0 days old; minimumReleaseAge is 14 days/);
  } finally {
    rmSync(exact.dir, { recursive: true, force: true });
    rmSync(next.dir, { recursive: true, force: true });
  }
});

test('locked fetch: a young transitive dependency needs its own entry; a valid linked entry admits it (SC-004)', () => {
  const root = exceptionRoot();
  try {
    const without = root.run(['fixed'], [fixedEntry(root)]);
    assert.equal(without.status, 1);
    assert.match(without.stderr, /dep@2\.0\.1 is 2\.0 days old; minimumReleaseAge is 14 days/);
    const r = root.run(['fixed'], [fixedEntry(root), depEntry(root)]);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /security age exceptions? for [^)]*dep@2\.0\.1/);
    assert.match(r.stdout, /security age exceptions? for [^)]*fixed@1\.1\.0/);
  } finally { rmSync(root.dir, { recursive: true, force: true }); }
});

test('locked fetch: the exceptions file is read from --root, not the working directory', () => {
  const root = exceptionRoot({ depYoung: false });
  try {
    // run() executes from the repository root, whose own exceptions file is empty: only <--root>/.github counts.
    const r = root.run(['fixed'], [fixedEntry(root)]);
    assert.equal(r.status, 0, r.stderr);
  } finally { rmSync(root.dir, { recursive: true, force: true }); }
});

test('locked fetch: a peer-suffixed snapshot version matches the entry on its bare version (R-01)', () => {
  const root = exceptionRoot({ rootVersion: '1.1.0(peerx@1.0.0)', depYoung: false });
  try {
    const r = root.run(['fixed'], [fixedEntry(root)]);
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stdout, /fixed@1\.1\.0/);
  } finally { rmSync(root.dir, { recursive: true, force: true }); }
});
