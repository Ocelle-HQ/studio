// fetchRef leaves nothing behind (US1, FR-001, FR-002, issue #26): a failure in any of the four git steps after
// mkdtempSync (init, fetch, rev-parse, show) removes the contract-remote-* directory and rethrows the original error.
// No network anywhere: every remote is a temporary local repository or a local path that does not exist, and git may
// use the file protocol only. Each fetchRef call runs with a private TMPDIR (os.tmpdir() reads it per call), so the
// count of contract-remote-* entries in it is exact. Child output is never echoed into an assertion message.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import * as remote from './remote.mjs';

process.env.GIT_ALLOW_PROTOCOL = 'file';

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
  '-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', '-c', 'init.defaultBranch=main', ...args,
], { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();

/** The module's git runner, as fetchRef's `run` seam expects it: (cwd, args, opts) -> stdout. */
const realRun = (cwd, args, opts = {}) => execFileSync('git', args, { cwd, encoding: opts.buffer ? 'buffer' : 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });

/** A local upstream repository with one contract file on main and, when asked, a lightweight tag on its root tree. */
function stubUpstream({ treeTag = null } = {}) {
  const dir = temp('remote-upstream-');
  git(dir, 'init', '-q');
  mkdirSync(join(dir, 'contracts/mission-status'), { recursive: true });
  writeFileSync(join(dir, 'contracts/mission-status/openapi.yaml'), 'openapi: 3.1.0\n');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'upstream');
  if (treeTag) git(dir, 'tag', treeTag, 'HEAD^{tree}');
  return { url: dir, head: git(dir, 'rev-parse', 'HEAD') };
}

const leftovers = (tmp) => readdirSync(tmp).filter((n) => n.startsWith('contract-remote-'));

/** Run `fn` with TMPDIR set to a fresh private directory; returns that directory and fn's result or thrown error. */
function inPrivateTmp(fn) {
  const tmp = temp('remote-tmp-');
  const before = process.env.TMPDIR;
  process.env.TMPDIR = tmp;
  try {
    assert.equal(tmpdir(), tmp, 'os.tmpdir() follows TMPDIR');
    assert.deepEqual(leftovers(tmp), [], 'the private TMPDIR starts empty');
    try {
      return { tmp, result: fn(), error: null };
    } catch (error) {
      return { tmp, result: null, error };
    }
  } finally {
    if (before === undefined) delete process.env.TMPDIR;
    else process.env.TMPDIR = before;
  }
}

/** An injected runner that throws `boom` on the git subcommand `step` and delegates every other call to real git. */
function throwingOn(step, boom) {
  const calls = [];
  const run = (cwd, args, opts) => {
    calls.push(args[0]);
    if (args[0] === step) throw boom;
    return realRun(cwd, args, opts);
  };
  return { run, calls };
}

test('init fails: the injected run error is rethrown unchanged and no directory remains', () => {
  const up = stubUpstream();
  const boom = new Error('injected init failure');
  const { run, calls } = throwingOn('init', boom);
  const { tmp, error } = inPrivateTmp(() => remote.fetchRef('HEAD', { url: up.url, run }));
  assert.ok(calls.includes('init'), 'fetchRef runs git init through the injected run');
  assert.equal(error, boom, 'the original init error is rethrown, same object');
  assert.deepEqual(leftovers(tmp), [], 'no contract-remote-* directory remains');
});

test('fetch fails on an unreachable local URL: the git error is rethrown and no directory remains', () => {
  const missing = join(temp('remote-gone-'), 'no-such-repository');
  const { tmp, error } = inPrivateTmp(() => remote.fetchRef('HEAD', { url: missing }));
  assert.ok(error instanceof Error, 'fetchRef throws');
  assert.match(error.message, /git fetch/, 'the original git fetch error is rethrown');
  assert.deepEqual(leftovers(tmp), [], 'no contract-remote-* directory remains');
});

test('fetch fails on a missing ref of a reachable repository: the git error is rethrown and no directory remains', () => {
  const up = stubUpstream();
  const { tmp, error } = inPrivateTmp(() => remote.fetchRef('refs/tags/service-v9.9.9', { url: up.url }));
  assert.ok(error instanceof Error, 'fetchRef throws');
  assert.match(error.message, /git fetch/, 'the original git fetch error is rethrown');
  assert.deepEqual(leftovers(tmp), [], 'no contract-remote-* directory remains');
});

test('rev-parse fails on a tag that names a tree: the git error is rethrown and no directory remains', () => {
  const up = stubUpstream({ treeTag: 'tree-only' });
  const { tmp, error } = inPrivateTmp(() => remote.fetchRef('refs/tags/tree-only', { url: up.url }));
  assert.ok(error instanceof Error, 'fetchRef throws');
  assert.match(error.message, /git rev-parse/, 'the original git rev-parse error is rethrown');
  assert.deepEqual(leftovers(tmp), [], 'no contract-remote-* directory remains');
});

test('show fails: the injected run error is rethrown unchanged and no directory remains', () => {
  const up = stubUpstream();
  const boom = new Error('injected show failure');
  const { run, calls } = throwingOn('show', boom);
  const { tmp, error } = inPrivateTmp(() => remote.fetchRef('HEAD', { url: up.url, run }));
  assert.deepEqual(calls, ['init', 'fetch', 'rev-parse', 'show'], 'the four steps run through the injected run, in order');
  assert.equal(error, boom, 'the original show error is rethrown, same object');
  assert.deepEqual(leftovers(tmp), [], 'no contract-remote-* directory remains');
});

test('a removal failure still rethrows the original git error', () => {
  const up = stubUpstream();
  const boom = new Error('injected show failure');
  const { run } = throwingOn('show', boom);
  const removals = [];
  const rm = (path, opts) => {
    removals.push({ path, opts });
    throw new Error('injected removal failure');
  };
  const { tmp, error } = inPrivateTmp(() => remote.fetchRef('HEAD', { url: up.url, run, rm }));
  assert.equal(error, boom, 'the original git error is rethrown, not the removal error');
  assert.equal(removals.length, 1, 'fetchRef tried to remove its directory once, through the injected rm');
  const [{ path, opts }] = removals;
  assert.equal(path, join(tmp, leftovers(tmp)[0] ?? 'none'), 'the removal targets its own contract-remote-* directory');
  assert.deepEqual(opts, { recursive: true, force: true }, 'the removal is recursive and forced');
});

test('a successful fetch keeps its directory until cleanup() and leaves none after it', () => {
  const up = stubUpstream();
  const { tmp, result, error } = inPrivateTmp(() => remote.fetchRef('HEAD', { url: up.url }));
  assert.equal(error, null, 'the fetch succeeds');
  assert.equal(result.commit, up.head, 'the fetched commit is the upstream HEAD');
  assert.equal(result.file('contracts/mission-status/openapi.yaml'), 'openapi: 3.1.0\n', 'the file reader works');
  assert.equal(leftovers(tmp).length, 1, 'one contract-remote-* directory exists before cleanup()');
  assert.ok(existsSync(result.dir), 'the returned dir exists');
  result.cleanup();
  assert.deepEqual(leftovers(tmp), [], 'no contract-remote-* directory remains after cleanup()');
});

// ---- ancestryOnMain (feature 008 Phase 3, research R4, data-model.md "Core-main ancestry outcome") ----------------
// It tells "main was fetched and the commit is not in its history" (false) apart from "main cannot be fetched" (it
// throws `cannot fetch <name> main`, without url, path or git stderr). Every call runs in a private TMPDIR, so the
// count of contract-main-* entries is exact.
const mainLeftovers = (tmp) => readdirSync(tmp).filter((n) => n.startsWith('contract-main-'));

/** A local repository with one commit on `main` (or on `trunk` only, when `main` is false) and one on a side branch. */
function stubMainRepo({ main = true } = {}) {
  const dir = temp('remote-main-');
  const trunk = main ? 'main' : 'trunk';
  git(dir, 'init', '-q', '-b', trunk);
  writeFileSync(join(dir, 'f.txt'), 'one\n');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'one');
  const onMain = git(dir, 'rev-parse', 'HEAD');
  git(dir, 'checkout', '-q', '-b', 'side');
  writeFileSync(join(dir, 'f.txt'), 'two\n');
  git(dir, 'commit', '-q', '-am', 'side only');
  const sideOnly = git(dir, 'rev-parse', 'HEAD');
  git(dir, 'checkout', '-q', trunk);
  return { url: dir, onMain, sideOnly };
}

test('ancestryOnMain: true for a commit on main, false for a side-branch commit and for an unknown sha; nothing left behind', () => {
  const up = stubMainRepo();
  for (const [label, sha, expected] of [['on main', up.onMain, true], ['side branch', up.sideOnly, false], ['unknown', 'e'.repeat(40), false]]) {
    const { tmp, result, error } = inPrivateTmp(() => remote.ancestryOnMain(sha, { url: up.url, name: 'Spec Kitty core' }));
    assert.equal(error, null, `${label}: main is fetched, no error`);
    assert.equal(result, expected, label);
    assert.deepEqual(mainLeftovers(tmp), [], `${label}: no contract-main-* entry remains`);
  }
});

test('ancestryOnMain: an unreachable url and a repository without main throw "cannot fetch <name> main", without url or path', () => {
  const missing = join(temp('remote-gone-'), 'no-such-repository');
  const noMain = stubMainRepo({ main: false });
  for (const [label, url, sha] of [['unreachable url', missing, 'e'.repeat(40)], ['no main branch', noMain.url, noMain.onMain]]) {
    const { tmp, error } = inPrivateTmp(() => remote.ancestryOnMain(sha, { url, name: 'Spec Kitty core' }));
    assert.ok(error instanceof Error, `${label}: it throws`);
    assert.equal(error.message, 'cannot fetch Spec Kitty core main', `${label}: the message names the remote, not the url`);
    assert.ok(!error.message.includes(url) && !error.message.includes(tmp), `${label}: no url or path in the message`);
    assert.ok(error.cause instanceof Error, `${label}: the git error is kept as the cause`);
    assert.deepEqual(mainLeftovers(tmp), [], `${label}: no contract-main-* entry remains`);
  }
});

test('isOnUpstreamMain keeps its behaviour over ancestryOnMain: false for an unreachable url, true on main; nothing left behind', () => {
  assert.equal(typeof remote.ancestryOnMain, 'function', 'remote.mjs exports ancestryOnMain');
  const up = stubMainRepo();
  const missing = join(temp('remote-gone-'), 'no-such-repository');
  const gone = inPrivateTmp(() => remote.isOnUpstreamMain(up.onMain, { url: missing }));
  assert.equal(gone.error, null, 'an unreachable url does not throw');
  assert.equal(gone.result, false, 'an unreachable url reads as not on main');
  assert.deepEqual(mainLeftovers(gone.tmp), []);
  const on = inPrivateTmp(() => remote.isOnUpstreamMain(up.onMain, { url: up.url }));
  assert.equal(on.result, true);
  assert.deepEqual(mainLeftovers(on.tmp), []);
});
