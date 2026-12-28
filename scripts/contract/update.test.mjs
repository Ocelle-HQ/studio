// Tests of `contract:update`: the --from-repo git read is one function (readTreeFromRepo), reads objects and never a
// working tree, fails closed, and the path argument never reaches a committed or printed byte. Phase 3 of feature 008
// (US2, FR-003, FR-004): every update records the Spec Kitty core commit (`coreSha`) its lane weights were compared at,
// and refuses before writing when that commit is not on core `main`, core `main` cannot be fetched, or the weights
// differ. No test reaches the real network: git may use the file protocol only, CONTRACT_CORE_URL names a path that
// does not exist unless a test names a stub core, and every spawned run has a private TMPDIR (research R4).
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { test, after } from 'node:test';
import { LAYOUT, ROOT, listFiles, sha256 } from './common.mjs';
import { PRODUCER_LANE_WEIGHTS } from './check.mjs';
import * as remote from './remote.mjs';
import { parseUpdateArgs, runUpdate } from './update.mjs';

const ROOT_TMP = tmpdir();
const dirs = [];
after(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});
const temp = (prefix) => {
  const d = mkdtempSync(join(ROOT_TMP, prefix));
  dirs.push(d);
  return d;
};
const git = (cwd, ...args) => execFileSync('git', [
  '-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', ...args,
], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

// No real network in this file: the core remote is a path that does not exist unless a test names a stub core.
process.env.GIT_ALLOW_PROTOCOL = 'file';
const CORE_URL = join(temp('contract-nocore-'), 'no-such-core');
process.env.CONTRACT_CORE_URL = CORE_URL;

/** A source repository whose commit holds `files` (path -> text) on `branch`; returns { dir, sha }. */
function sourceRepo(files, branch = 'lane-x') {
  const dir = temp('contract-source-');
  git(dir, 'init', '-q', '-b', branch);
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(join(dir, rel, '..'), { recursive: true });
    writeFileSync(join(dir, rel), text);
  }
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'contract');
  return { dir, sha: git(dir, 'rev-parse', 'HEAD') };
}

const TWO_DIRS = { 'contracts/mission-status/a.txt': 'committed a\n', 'contracts/_shared/b.txt': 'committed b\n' };

// ---- the stub Spec Kitty core --------------------------------------------------------------------------------------
const PROGRESS_PY = 'src/specify_cli/status/progress.py';
/** The text of a progress.py whose DEFAULT_LANE_WEIGHTS are `weights`. */
const progressPy = (weights) => `DEFAULT_LANE_WEIGHTS: dict[str, float] = {\n${Object.entries(weights).map(([k, v]) => `    "${k}": ${v},`).join('\n')}\n}\n`;
/** Two lanes differ from PRODUCER_LANE_WEIGHTS: claimed (0.05 here) and done (1 here). */
const MISMATCH = { ...PRODUCER_LANE_WEIGHTS, claimed: 0.1, done: 0.9 };

/**
 * A local core repository holding only progress.py. `weights` on its first commit; `side` adds a commit on a side
 * branch (returned as `sideOnly`); `main: false` names the only branch `trunk`, so core `main` cannot be fetched.
 */
function stubCore({ weights = PRODUCER_LANE_WEIGHTS, side = false, main = true } = {}) {
  const dir = temp('contract-core-');
  git(dir, 'init', '-q', '-b', main ? 'main' : 'trunk');
  mkdirSync(join(dir, 'src/specify_cli/status'), { recursive: true });
  writeFileSync(join(dir, PROGRESS_PY), progressPy(weights));
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'core');
  const head = git(dir, 'rev-parse', 'HEAD');
  let sideOnly = null;
  if (side) {
    git(dir, 'checkout', '-q', '-b', 'side');
    writeFileSync(join(dir, 'src/specify_cli/status/other.py'), 'X = 1\n');
    git(dir, 'add', '-A');
    git(dir, 'commit', '-q', '-m', 'side only');
    sideOnly = git(dir, 'rev-parse', 'HEAD');
    git(dir, 'checkout', '-q', main ? 'main' : 'trunk');
  }
  return { dir, head, sideOnly };
}

// ---- project copies, the "tree unchanged" snapshot and injected handles ------------------------------------------
/** A copy of what update writes and checks: the vendored contract, the mission-ui sources and the JSON fixtures. */
function projectRoot() {
  const root = temp('contract-root-');
  cpSync(join(ROOT, LAYOUT.vendor), join(root, LAYOUT.vendor), { recursive: true });
  cpSync(join(ROOT, 'packages/mission-ui/src'), join(root, 'packages/mission-ui/src'), { recursive: true });
  cpSync(join(ROOT, 'contracts/fixtures'), join(root, 'contracts/fixtures'), { recursive: true });
  git(root, 'init', '-q');
  return root;
}

/** PIN.json, the vendored files, the generated types and the fixtures, as path -> sha256 ("tree unchanged"). */
function snapshot(root) {
  const out = {};
  for (const d of [LAYOUT.vendor, LAYOUT.typesDir, 'contracts/fixtures']) {
    if (!existsSync(join(root, d))) continue;
    for (const rel of listFiles(join(root, d))) out[`${d}/${rel}`] = sha256(readFileSync(join(root, d, rel)));
  }
  return out;
}

/** A commit of a stage repository holding the repository's own vendored contract (real input for the checks). */
function contractStage() {
  const stage = temp('contract-from-repo-');
  cpSync(join(ROOT, LAYOUT.vendor, 'mission-status'), join(stage, 'contracts/mission-status'), { recursive: true });
  cpSync(join(ROOT, LAYOUT.vendor, '_shared'), join(stage, 'contracts/_shared'), { recursive: true });
  git(stage, 'init', '-q', '-b', 'lane-x');
  git(stage, 'add', '-A');
  git(stage, 'commit', '-q', '-m', 'contract');
  return { stage, sha: git(stage, 'rev-parse', 'HEAD') };
}

const vendoredFiles = () => Object.fromEntries(listFiles(join(ROOT, LAYOUT.vendor)).filter((f) => f !== 'PIN.json').map((f) => [f, readFileSync(join(ROOT, LAYOUT.vendor, f))]));
/** A contract handle as fetchRef returns it, holding the repository's own vendored files. */
const contractAt = (commit, log) => ({ commit, committerDate: '2026-12-17T16:10:37Z', contractFiles: vendoredFiles, cleanup: () => log.push('contract cleanup') });
/** A core handle as fetchRef and readCoreFromRepo return it. */
const coreAt = (commit, weights, log) => ({
  commit,
  file: (path) => {
    log.push(['core file', path]);
    return progressPy(weights);
  },
  cleanup: () => log.push('core cleanup'),
});

/** Injected seams of the network path; every call is logged. `ancestry` is the answer, or an Error to throw. */
const networkDeps = (log, { core, ancestry = true }) => ({
  fetchRef: (ref, options) => {
    log.push(['fetchRef', ref, options ?? null]);
    return contractAt(ref, log);
  },
  isOnUpstreamMain: (sha, options) => {
    log.push(['isOnUpstreamMain', sha, options ?? null]);
    return true;
  },
  readCore: (options) => {
    log.push(['readCore', options]);
    return typeof core === 'function' ? core() : core;
  },
  ancestryOnMain: (sha, options) => {
    log.push(['ancestryOnMain', sha, options]);
    if (ancestry instanceof Error) throw ancestry;
    return ancestry;
  },
});
const calledSeams = (log) => log.filter((e) => Array.isArray(e)).map((e) => e[0]);

const C = 'c'.repeat(40); // a contract commit
const E = 'e'.repeat(40); // a core commit

// ---- existing behaviour, with the core options the intended behaviour requires --------------------------------------
test('(a) the vendored bytes are the committed blobs: a working-tree edit and an untracked file do not enter', () => {
  const { dir, sha } = sourceRepo(TWO_DIRS);
  writeFileSync(join(dir, 'contracts/mission-status/a.txt'), 'edited after the commit\n');
  writeFileSync(join(dir, 'contracts/mission-status/untracked.txt'), 'never committed\n');
  const tree = remote.readTreeFromRepo(dir, sha, ['contracts/mission-status', 'contracts/_shared']);
  assert.deepEqual(Object.keys(tree).sort(), ['contracts/_shared/b.txt', 'contracts/mission-status/a.txt']);
  assert.equal(tree['contracts/mission-status/a.txt'].toString(), 'committed a\n');
  assert.equal(tree['contracts/_shared/b.txt'].toString(), 'committed b\n');
});

test('(b) a missing sha throws, without the path in the message; a tree lacking a vendored path fails closed', () => {
  const { dir, sha } = sourceRepo(TWO_DIRS);
  const missing = 'f'.repeat(40);
  assert.throws(() => remote.readTreeFromRepo(dir, missing), (err) => /does not exist/.test(err.message) && !err.message.includes(dir) && !err.message.includes(basename(dir)));
  assert.throws(() => remote.readTreeFromRepo(dir, 'abc'), /40 lowercase hex/);
  const only = sourceRepo({ 'contracts/mission-status/a.txt': 'x\n' });
  assert.throws(() => remote.readTreeFromRepo(only.dir, only.sha), /no files below contracts\/_shared/);
  assert.equal(Object.keys(remote.readTreeFromRepo(dir, sha)).length, 2, 'positive control: the full tree reads');
});

test('(c) --from-repo without --sha is refused; --sha alone takes the network path (injected fetcher, no real fetch)', async () => {
  assert.throws(() => parseUpdateArgs(['--from-repo', 'somewhere']), /usage/);
  assert.deepEqual(parseUpdateArgs(['--sha', 'a'.repeat(40)]), {
    sha: 'a'.repeat(40), fromRepo: undefined, branch: undefined, reason: undefined, tag: undefined, coreSha: undefined, coreFromRepo: undefined,
  });
  assert.equal(parseUpdateArgs(['--from-repo', 'x', '--sha', 'a'.repeat(40), '--core-from-repo', 'core', '--core-sha', E]).fromRepo, 'x');
  const calls = [];
  const stop = new Error('stop after the branch decision');
  const deps = {
    fetchRef: (sha) => { calls.push(['network', sha]); throw stop; },
    readCommitFromRepo: (path, sha) => { calls.push(['local', sha]); throw stop; },
  };
  const sha = 'b'.repeat(40);
  await assert.rejects(runUpdate({ argv: ['--sha', sha], deps, write: () => {} }), stop);
  await assert.rejects(runUpdate({ argv: ['--from-repo', 'x', '--sha', sha, '--core-from-repo', 'core', '--core-sha', E], deps, write: () => {} }), stop);
  await assert.rejects(runUpdate({ argv: ['--from-repo', 'x'], deps, write: () => {} }), /usage/);
  assert.deepEqual(calls, [['network', sha], ['local', sha]]);
});

test('(d) a full update from a uniquely named directory vendors the committed bytes and leaks the path nowhere', async () => {
  // the source commit holds the repository's own vendored contract, so the checks after the update have real input
  const { stage, sha } = contractStage();
  const committed = readFileSync(join(stage, 'contracts/mission-status/openapi.yaml'));
  writeFileSync(join(stage, 'contracts/mission-status/openapi.yaml'), 'uncommitted edit\n');
  writeFileSync(join(stage, 'contracts/mission-status/untracked.yaml'), 'untracked\n');
  const core = stubCore();

  const root = temp('contract-root-');
  cpSync(join(ROOT, LAYOUT.vendor), join(root, LAYOUT.vendor), { recursive: true });
  cpSync(join(ROOT, 'packages/mission-ui/src'), join(root, 'packages/mission-ui/src'), { recursive: true });
  // the authored change sequence is checked after the update; the generated JSON beside it is rewritten by the update
  cpSync(join(ROOT, 'contracts/fixtures/mission-status.changes.json'), join(root, 'contracts/fixtures/mission-status.changes.json'));
  git(root, 'init', '-q');
  let printed = '';
  const code = await runUpdate({ argv: ['--from-repo', stage, '--sha', sha, '--core-from-repo', core.dir, '--core-sha', core.head], root, write: (t) => { printed += t; } });
  assert.equal(code, 0, printed);
  assert.deepEqual(readFileSync(join(root, LAYOUT.vendor, 'mission-status/openapi.yaml')), committed);
  assert.throws(() => readFileSync(join(root, LAYOUT.vendor, 'mission-status/untracked.yaml')));
  const pin = JSON.parse(readFileSync(join(root, LAYOUT.pin), 'utf8'));
  assert.equal(pin.sha, sha);
  assert.equal(pin.provenance, 'branch');
  assert.equal(pin.branch, 'lane-x', 'the label is the branch name, read from git');
  assert.ok(pin.reason.length > 0);
  assert.equal(pin.coreSha, core.head, 'the pin records the core commit read from the local core checkout');
  const name = basename(stage);
  assert.ok(name.startsWith('contract-from-repo-') && name.length > 'contract-from-repo-'.length);
  const coreName = basename(core.dir);
  assert.ok(coreName.startsWith('contract-core-') && coreName.length > 'contract-core-'.length);
  for (const [label, text] of Object.entries({
    'PIN.json': readFileSync(join(root, LAYOUT.pin), 'utf8'),
    'types header': readFileSync(join(root, LAYOUT.types), 'utf8').slice(0, 600),
    'fixtures header': readFileSync(join(root, LAYOUT.fixtures), 'utf8').slice(0, 600),
    'captured output': printed,
  })) {
    assert.ok(!text.includes(name), `${label} contains the source directory name`);
    assert.ok(!text.includes(stage), `${label} contains the source path`);
    assert.ok(!text.includes(coreName), `${label} contains the core directory name`);
    assert.ok(!text.includes(core.dir), `${label} contains the core path`);
  }
});

test('--tag pins a release tag: it must resolve upstream to --sha, and the pin records provenance tag', async () => {
  const sha = 'c'.repeat(40);
  assert.deepEqual(parseUpdateArgs(['--tag', 'service-v1.0.0', '--sha', sha]).tag, 'service-v1.0.0');
  assert.throws(() => parseUpdateArgs(['--tag', 'service-v1.0.0']), /usage/);
  await assert.rejects(runUpdate({ argv: ['--from-repo', 'x', '--tag', 't', '--sha', sha, '--core-from-repo', 'core', '--core-sha', E], deps: {}, write: () => {} }), /--tag/);
  const stop = new Error('stop after the fetch');
  const seen = [];
  const deps = {
    resolveTag: (tag) => { seen.push(['resolve', tag]); return tag === 'service-v1.0.0' ? sha : 'd'.repeat(40); },
    fetchRef: (ref) => { seen.push(['fetch', ref]); throw stop; },
    isOnUpstreamMain: () => { throw new Error('a tag pin does not ask for main ancestry'); },
  };
  await assert.rejects(runUpdate({ argv: ['--tag', 'service-v2.0.0', '--sha', sha], deps, write: () => {} }), /service-v2\.0\.0 resolves to d{40}, not/);
  await assert.rejects(runUpdate({ argv: ['--tag', 'service-v1.0.0', '--sha', sha], deps, write: () => {} }), stop);
  assert.deepEqual(seen, [['resolve', 'service-v2.0.0'], ['resolve', 'service-v1.0.0'], ['fetch', sha]]);
});

test('--branch overrides the label read from git; --branch without --from-repo is refused', async () => {
  const { dir, sha } = sourceRepo(TWO_DIRS);
  const core = stubCore();
  const seen = [];
  const deps = { readCommitFromRepo: (p, s) => { seen.push(s); throw new Error('stop'); } };
  await assert.rejects(runUpdate({ argv: ['--from-repo', dir, '--sha', sha, '--branch', 'my-label', '--core-from-repo', core.dir, '--core-sha', core.head], deps, write: () => {} }), /stop/);
  assert.deepEqual(seen, [sha]);
  await assert.rejects(runUpdate({ argv: ['--sha', sha, '--branch', 'my-label'], deps, write: () => {} }), /belong to --from-repo/);
});

// ---- the core commit, in process (injected seams) ------------------------------------------------------------------
test('core HEAD is recorded by default: coreSha is the core handle commit, its main ancestry asked at the core url (US2 scenario 2)', async () => {
  const root = projectRoot();
  const log = [];
  let printed = '';
  const code = await runUpdate({ argv: ['--sha', C], root, deps: networkDeps(log, { core: coreAt(E, PRODUCER_LANE_WEIGHTS, log) }), write: (t) => { printed += t; } });
  assert.equal(code, 0, printed);
  const pin = JSON.parse(readFileSync(join(root, LAYOUT.pin), 'utf8'));
  assert.equal(pin.sha, C);
  assert.equal(pin.provenance, 'main');
  assert.equal(pin.coreSha, E, 'the pin records the core commit');
  assert.deepEqual(log.filter((e) => e[0] === 'readCore'), [['readCore', { sha: undefined, fromRepo: undefined }]], 'core is read at HEAD (no --core-sha)');
  assert.deepEqual(log.filter((e) => e[0] === 'ancestryOnMain'), [['ancestryOnMain', E, { url: CORE_URL, name: 'Spec Kitty core' }]]);
  assert.deepEqual(log.filter((e) => e[0] === 'core file'), [['core file', PROGRESS_PY]], 'the lane weights are read from progress.py at the core commit');
  assert.ok(log.includes('core cleanup'), 'the core handle is cleaned up');
  assert.ok(log.includes('contract cleanup'), 'the contract handle is cleaned up');
});

test('--core-sha: a core handle whose commit differs from it is refused and nothing is written', async () => {
  const root = projectRoot();
  const before = snapshot(root);
  const log = [];
  const asked = 'a'.repeat(40);
  await assert.rejects(
    runUpdate({ argv: ['--sha', C, '--core-sha', asked], root, deps: networkDeps(log, { core: coreAt(E, PRODUCER_LANE_WEIGHTS, log) }), write: () => {} }),
    (err) => err.message.includes(asked) && err.message.includes(E) && /core/.test(err.message),
  );
  assert.deepEqual(log.filter((e) => e[0] === 'readCore'), [['readCore', { sha: asked, fromRepo: undefined }]], 'core is read at --core-sha');
  assert.ok(log.includes('core cleanup'), 'the core handle is cleaned up');
  assert.deepEqual(snapshot(root), before, 'the tree is unchanged');
});

test('a core commit that is not an ancestor of core main is refused; only the core check gets the core url (US2 scenario 8)', async () => {
  const root = projectRoot();
  const before = snapshot(root);
  const log = [];
  await assert.rejects(
    runUpdate({ argv: ['--sha', C], root, deps: networkDeps(log, { core: coreAt(E, PRODUCER_LANE_WEIGHTS, log), ancestry: false }), write: () => {} }),
    (err) => err.message === `core ${E} is not an ancestor of Spec Kitty core main`,
  );
  assert.deepEqual(log.filter((e) => e[0] === 'ancestryOnMain'), [['ancestryOnMain', E, { url: CORE_URL, name: 'Spec Kitty core' }]], 'the core ancestry check receives the core url');
  const contractChecks = log.filter((e) => e[0] === 'isOnUpstreamMain');
  assert.equal(contractChecks.length, 1, 'the contract main ancestry is still asked');
  assert.ok(!JSON.stringify(contractChecks).includes(CORE_URL), 'the contract ancestry check does not receive the core url');
  assert.ok(log.includes('core cleanup') && log.includes('contract cleanup'), 'both handles are cleaned up');
  assert.deepEqual(snapshot(root), before, 'the tree is unchanged');
});

test('core main cannot be fetched: the error propagates unchanged, never as "not an ancestor", and nothing is written (US2 scenario 11)', async () => {
  const root = projectRoot();
  const before = snapshot(root);
  const log = [];
  const unreachable = new Error('cannot fetch Spec Kitty core main');
  await assert.rejects(
    runUpdate({ argv: ['--sha', C], root, deps: networkDeps(log, { core: coreAt(E, PRODUCER_LANE_WEIGHTS, log), ancestry: unreachable }), write: () => {} }),
    (err) => err.message === 'cannot fetch Spec Kitty core main' && !/not an ancestor/.test(err.message),
  );
  assert.deepEqual(calledSeams(log).filter((s) => s === 'readCore'), ['readCore'], 'readCore succeeded first');
  assert.ok(log.includes('core cleanup'), 'the core handle cleanup() ran');
  assert.deepEqual(snapshot(root), before, 'the tree is unchanged');
});

test('a lane-weight mismatch at the core commit is refused, naming the commit and each differing lane (US2 scenario 5)', async () => {
  const root = projectRoot();
  const before = snapshot(root);
  const log = [];
  await assert.rejects(
    runUpdate({ argv: ['--sha', C], root, deps: networkDeps(log, { core: coreAt(E, MISMATCH, log) }), write: () => {} }),
    (err) => err.message.startsWith(`lane weights at core ${E} differ from PRODUCER_LANE_WEIGHTS: `)
      && err.message.includes('claimed 0.05 vs 0.1')
      && err.message.includes('done 1 vs 0.9')
      && !err.message.includes('in_progress'),
  );
  assert.ok(log.includes('core cleanup'), 'the core handle is cleaned up');
  assert.deepEqual(snapshot(root), before, 'the tree is unchanged');
});

test('--from-repo with --core-from-repo and --core-sha reads the local core checkout, no network seam, and records coreSha (US2 scenario 6)', async () => {
  const { stage, sha } = contractStage();
  const core = stubCore();
  const root = projectRoot();
  const log = [];
  const refuse = (name) => (...args) => {
    log.push([name, ...args]);
    throw new Error(`${name} must not be called on the --from-repo path`);
  };
  const deps = { fetchRef: refuse('fetchRef'), isOnUpstreamMain: refuse('isOnUpstreamMain'), ancestryOnMain: refuse('ancestryOnMain'), resolveTag: refuse('resolveTag') };
  let printed = '';
  const code = await runUpdate({ argv: ['--from-repo', stage, '--sha', sha, '--core-from-repo', core.dir, '--core-sha', core.head], root, deps, write: (t) => { printed += t; } });
  assert.equal(code, 0, printed);
  assert.deepEqual(log, [], 'no network seam was called');
  const pin = JSON.parse(readFileSync(join(root, LAYOUT.pin), 'utf8'));
  assert.equal(pin.provenance, 'branch');
  assert.equal(pin.coreSha, core.head);
});

test('the core options are checked at parse time: shape, --core-from-repo only with --from-repo, both on --from-repo (US2 scenario 7)', async () => {
  const S = 'a'.repeat(40);
  const parsed = parseUpdateArgs(['--from-repo', 'x', '--sha', S, '--core-from-repo', 'core', '--core-sha', E]);
  assert.equal(parsed.coreSha, E);
  assert.equal(parsed.coreFromRepo, 'core');
  assert.equal(parseUpdateArgs(['--sha', S, '--core-sha', E]).coreSha, E, '--core-sha is optional on the network path');
  for (const bad of ['abc', 'E'.repeat(40), 'e'.repeat(39), 'e'.repeat(41), `${'e'.repeat(39)}g`]) {
    assert.throws(() => parseUpdateArgs(['--sha', S, '--core-sha', bad]), /--core-sha must be 40 lowercase hex/, bad);
  }
  assert.throws(() => parseUpdateArgs(['--sha', S, '--core-from-repo', 'core']), /--core-from-repo belongs to --from-repo/);
  assert.throws(() => parseUpdateArgs(['--from-repo', 'x', '--sha', S]), (err) => /--from-repo needs/.test(err.message) && err.message.includes('--core-from-repo <dir>') && err.message.includes('--core-sha <sha>'));
  assert.throws(() => parseUpdateArgs(['--from-repo', 'x', '--sha', S, '--core-sha', E]), (err) => /--from-repo needs --core-from-repo <dir>/.test(err.message) && !/needs[^;]*--core-sha <sha>/.test(err.message));
  assert.throws(() => parseUpdateArgs(['--from-repo', 'x', '--sha', S, '--core-from-repo', 'core']), (err) => /--from-repo needs --core-sha <sha>/.test(err.message) && !/needs[^;]*--core-from-repo <dir>/.test(err.message));

  const log = [];
  const seam = (name) => (...args) => {
    log.push(name);
    throw new Error(`${name} called`);
  };
  const deps = {
    fetchRef: seam('fetchRef'), readCommitFromRepo: seam('readCommitFromRepo'), isOnUpstreamMain: seam('isOnUpstreamMain'),
    resolveTag: seam('resolveTag'), readCore: seam('readCore'), ancestryOnMain: seam('ancestryOnMain'),
  };
  for (const argv of [
    ['--from-repo', 'x', '--sha', S],
    ['--from-repo', 'x', '--sha', S, '--core-sha', E],
    ['--from-repo', 'x', '--sha', S, '--core-from-repo', 'core'],
    ['--sha', S, '--core-from-repo', 'core'],
    ['--sha', S, '--core-sha', 'abc'],
  ]) {
    await assert.rejects(runUpdate({ argv, deps, write: () => {} }), /--core|--from-repo/, argv.join(' '));
  }
  assert.deepEqual(log, [], 'neither the network seams nor the core seams are called');
});

test('readCoreFromRepo reads one file at a commit of a local core checkout; an unknown sha and a missing file throw without the path', () => {
  const core = stubCore();
  const handle = remote.readCoreFromRepo(core.dir, core.head);
  assert.equal(handle.commit, core.head);
  assert.equal(handle.file(PROGRESS_PY), progressPy(PRODUCER_LANE_WEIGHTS));
  handle.cleanup();
  const leak = (err) => err instanceof Error && !err.message.includes(core.dir) && !err.message.includes(basename(core.dir));
  assert.throws(() => remote.readCoreFromRepo(core.dir, 'f'.repeat(40)), leak, 'an unknown sha throws, without the path');
  assert.throws(() => handle.file('src/no/such/file.py'), leak, 'a missing file throws, without the path');
  writeFileSync(join(core.dir, PROGRESS_PY), 'DEFAULT_LANE_WEIGHTS = {}\n');
  assert.equal(remote.readCoreFromRepo(core.dir, core.head).file(PROGRESS_PY), progressPy(PRODUCER_LANE_WEIGHTS), 'the committed blob, never the working tree');
});

test('a core read that throws after the contract fetch still runs the contract handle cleanup()', async () => {
  const root = projectRoot();
  const before = snapshot(root);
  const log = [];
  const boom = new Error('injected core read failure');
  await assert.rejects(runUpdate({ argv: ['--sha', C], root, deps: networkDeps(log, { core: () => { throw boom; } }), write: () => {} }), boom);
  assert.ok(log.includes('contract cleanup'), 'at.cleanup() ran');
  assert.deepEqual(calledSeams(log), ['fetchRef', 'isOnUpstreamMain', 'readCore'], 'core is read after the contract checks');
  assert.deepEqual(snapshot(root), before, 'the tree is unchanged');
});

// ---- the core commit, spawned (real git against local stubs, private TMPDIR) --------------------------------------
/** A project copy the spawned update.mjs runs in: the scripts, what it writes and checks; node_modules is linked. */
function spawnProject() {
  const root = projectRoot();
  cpSync(join(ROOT, 'scripts'), join(root, 'scripts'), { recursive: true });
  symlinkSync(join(ROOT, 'node_modules'), join(root, 'node_modules'));
  return root;
}
/** A contract stub on `main`; its HEAD is a valid main pin for the network path. */
function contractStub() {
  const { dir, sha } = sourceRepo(TWO_DIRS, 'main');
  return { url: dir, head: sha };
}
const tempEntries = (tmp) => readdirSync(tmp).filter((n) => n.startsWith('contract-remote-') || n.startsWith('contract-main-'));
const ABSOLUTE = /(^|[\s'"(=:])\/(?:tmp|home|root|Users|var|private|usr|opt|mnt|workspace)\//;

/** Spawn update.mjs in `root` with a private TMPDIR; returns the exit code, the output and that TMPDIR. */
function spawnUpdate(root, args, env) {
  const tmp = temp('update-tmp-');
  const r = spawnSync(process.execPath, [join(root, 'scripts/contract/update.mjs'), ...args], {
    cwd: root, encoding: 'utf8', env: { ...process.env, GIT_ALLOW_PROTOCOL: 'file', TMPDIR: tmp, ...env },
  });
  return { code: r.status, out: `${r.stdout}${r.stderr}`, tmp };
}

/** The shared assertions of a refused spawned run: exit 2, nothing written, no temporary entry, no absolute path. */
function assertRefused(r, { root, before, paths, label }) {
  assert.equal(r.code, 2, `${label}: exit 2`);
  assert.ok(r.out.includes('contract:update: fail closed: '), `${label}: the fail-closed line is printed`);
  assert.deepEqual(tempEntries(r.tmp), [], `${label}: no contract-remote-* or contract-main-* entry remains`);
  assert.deepEqual(snapshot(root), before, `${label}: the tree is unchanged`);
  for (const p of [r.tmp, root, ROOT, ...paths]) assert.ok(!r.out.includes(p), `${label}: the output contains no temporary or repository path`);
  assert.doesNotMatch(r.out, ABSOLUTE, `${label}: the output contains no absolute path`);
}

test('spawned: an unreachable core remote fails closed with exit 2, no "not an ancestor", nothing written, nothing left behind', () => {
  const root = spawnProject();
  const before = snapshot(root);
  const contract = contractStub();
  const missing = join(temp('contract-gone-'), 'no-such-core');
  const r = spawnUpdate(root, ['--sha', contract.head], { CONTRACT_REMOTE_URL: contract.url, CONTRACT_CORE_URL: missing });
  assertRefused(r, { root, before, paths: [contract.url, missing], label: 'unreachable core' });
  assert.doesNotMatch(r.out, /not an ancestor/);
});

test('spawned: a stub core whose lane weights differ fails closed with exit 2, nothing written, nothing left behind', () => {
  const root = spawnProject();
  const before = snapshot(root);
  const contract = contractStub();
  const core = stubCore({ weights: MISMATCH });
  const r = spawnUpdate(root, ['--sha', contract.head], { CONTRACT_REMOTE_URL: contract.url, CONTRACT_CORE_URL: core.dir });
  assertRefused(r, { root, before, paths: [contract.url, core.dir], label: 'weights differ' });
  assert.ok(r.out.includes(`lane weights at core ${core.head} differ from PRODUCER_LANE_WEIGHTS: `), 'the mismatch names the core commit');
});

test('spawned: --core-sha of a stub-core commit outside main fails closed with exit 2, nothing written, nothing left behind', () => {
  const root = spawnProject();
  const before = snapshot(root);
  const contract = contractStub();
  const core = stubCore({ side: true });
  const r = spawnUpdate(root, ['--sha', contract.head, '--core-sha', core.sideOnly], { CONTRACT_REMOTE_URL: contract.url, CONTRACT_CORE_URL: core.dir });
  assertRefused(r, { root, before, paths: [contract.url, core.dir], label: 'core commit outside main' });
  assert.ok(r.out.includes(`contract:update: fail closed: core ${core.sideOnly} is not an ancestor of Spec Kitty core main`));
});

test('spawned: a stub core without a main branch: the fetch by sha succeeds, core main cannot be fetched, exit 2, never "not an ancestor"', () => {
  const root = spawnProject();
  const before = snapshot(root);
  const contract = contractStub();
  const core = stubCore({ main: false });
  const r = spawnUpdate(root, ['--sha', contract.head, '--core-sha', core.head], { CONTRACT_REMOTE_URL: contract.url, CONTRACT_CORE_URL: core.dir });
  assertRefused(r, { root, before, paths: [contract.url, core.dir], label: 'core without main' });
  assert.ok(r.out.split('\n').includes('contract:update: fail closed: cannot fetch Spec Kitty core main'), 'the exact fail-closed line');
  assert.doesNotMatch(r.out, /not an ancestor/);
});
