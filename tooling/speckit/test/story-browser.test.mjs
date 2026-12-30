// The runner's offline browser start (specs/032 plan D1, data-model.md "Runner environment", contracts/exit-mapping.md
// browser rows; T001): tooling/speckit/bin/story-browser.mjs on fixture caches and stand-in provider chains
// (tooling/speckit/test/fixtures/vitest-browser): the cache lookup, the pinned revisions read through the provider
// chain by file path (never NODE_PATH, never the root), the per-run directory with its two symlinks, the launch check's
// failures, a pinned build other than the cached one, a read-only cache, the variable named but never expanded in
// the log, and the redaction of a cache outside the temp root and home. One runner case checks that the per-run
// directory lies outside the worktree and is gone after the run. No real browser starts here, so this file runs in
// the hygiene gate (test:scripts).
// Run: node --test tooling/speckit/test/story-browser.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { accessSync, chmodSync, constants, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { storyEnv } from './lib/story-env.mjs';
import { installDecoy, installProvider, installVitestStub, makeCache, makeCore, stubProject, vitestReport } from './fixtures/vitest-browser/stubs.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const BIN = join(root, 'tooling/speckit/bin');
const MODULE = join(BIN, 'story-browser.mjs');
const RUNNER = join(BIN, 'story-test.sh');
const temps = [];
after(() => temps.forEach((d) => {
  try {
    chmodSync(d, 0o755);
  } catch {
    // gone already
  }
  rmSync(d, { recursive: true, force: true });
}));
const temp = (prefix, base = tmpdir()) => {
  const d = mkdtempSync(join(base, prefix));
  temps.push(d);
  return d;
};

// The module is loaded once and guarded (T006a): while it is absent every case fails on its assertion naming the
// missing export, and no module-loading error text reaches this file's output.
const mod = existsSync(MODULE) ? await import(pathToFileURL(MODULE).href).catch(() => ({})) : {};
const need = (name) => {
  assert.equal(typeof mod[name], 'function', `tooling/speckit/bin/story-browser.mjs exports no ${name}()`);
  return mod[name];
};

// Output quoted in an assertion message is defanged, so a failure here is never read as a missing package or a
// module error of this file by the runner that runs it.
const DEFANG = { 'Cannot find': 'Cannot·find', ERR_MODULE_NOT_FOUND: 'ERR·MODULE·NOT·FOUND', MODULE_NOT_FOUND: 'MODULE·NOT·FOUND', SyntaxError: 'Syntax·Error', SKIPPED: 'SKIP·PED' };
const quote = (text) => String(text).replace(/Cannot find|ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND|SyntaxError|SKIPPED/g, (m) => DEFANG[m]).slice(-4000);

// A package directory with a vitest.config.ts under a fixture root, its provider chain in the root's node_modules.
function pkgLayout({ provider = {}, decoy = null } = {}) {
  const top = temp('story-browser-pkg-');
  const pkg = join(top, 'packages', 'mission-ui');
  mkdirSync(pkg, { recursive: true });
  writeFileSync(join(pkg, 'vitest.config.ts'), 'export default {};\n');
  const core = provider === null ? null : installProvider(join(top, 'node_modules'), provider);
  if (decoy !== null) installDecoy(join(top, 'node_modules'), decoy);
  return { top, pkg, core };
}

// The CLI as the runner calls it, with a clean environment plus `env`; returns {r, out, result}.
function cli(pkg, env = {}, extra = []) {
  const dir = join(temp('story-browser-run-'), 'browser');
  const out = join(dirname(dir), 'browser.json');
  const childEnv = storyEnv(env);
  for (const k of ['STORY_BROWSER_CACHE', 'PLAYWRIGHT_BROWSERS_PATH']) if (!(k in env)) delete childEnv[k];
  for (const [k, v] of Object.entries(env)) if (v === null) delete childEnv[k];
  const r = spawnSync(process.execPath, [MODULE, '--label', 'mission-ui', '--package', pkg, '--dir', dir, '--out', out, ...extra], { encoding: 'utf8', env: childEnv, timeout: 60_000 });
  let result = null;
  try {
    result = JSON.parse(readFileSync(out, 'utf8'));
  } catch {
    result = null;
  }
  return { r, out: `${r.stdout}${r.stderr}`, result, dir, resultText: existsSync(out) ? readFileSync(out, 'utf8') : '' };
}

// ---- the cache lookup (plan D1 "Cached build") ----
test('cachedBuild: the highest revision with both chromium-R and chromium_headless_shell-R complete', () => {
  const cachedBuild = need('cachedBuild');
  const cache = makeCache(temp('story-cache-'), [
    { rev: 1200 },
    { rev: 1243 },
    { rev: 1300, headless: null },
    { rev: 1250, headless: false },
    { rev: 1260, full: false },
  ]);
  assert.equal(cachedBuild(cache), '1243');
});

test('cachedBuild: a cache with no complete build gives null', () => {
  const cachedBuild = need('cachedBuild');
  assert.equal(cachedBuild(makeCache(temp('story-cache-'), [{ rev: 1243, headless: false }, { rev: 1300, full: null }])), null);
  assert.equal(cachedBuild(join(temp('story-cache-'), 'absent')), null);
});

test('no complete build in the cache: not started, cause no-browser, the log naming the variable and not its value', () => {
  const { pkg } = pkgLayout();
  const cache = makeCache(temp('story-cache-'), [{ rev: 1243, headless: false }]);
  const { r, out, result } = cli(pkg, { STORY_BROWSER_CACHE: cache });
  assert.equal(r.status, 2, quote(out));
  assert.deepEqual(result, { started: false, pinned: null, launched: null, cause: 'no-browser' });
  assert.match(out, /story-test: mission-ui: browser: .*no-browser.*\$STORY_BROWSER_CACHE/);
  assert.equal(out.includes(cache), false, `the log holds the cache path: ${quote(out)}`);
});

test('neither STORY_BROWSER_CACHE nor PLAYWRIGHT_BROWSERS_PATH set: not started, cause no-browser, the log naming both', () => {
  const { pkg } = pkgLayout();
  const { r, out, result } = cli(pkg, { STORY_BROWSER_CACHE: null, PLAYWRIGHT_BROWSERS_PATH: null });
  assert.equal(r.status, 2, quote(out));
  assert.deepEqual(result, { started: false, pinned: null, launched: null, cause: 'no-browser' });
  assert.match(out, /no-browser.*STORY_BROWSER_CACHE.*PLAYWRIGHT_BROWSERS_PATH|no-browser.*PLAYWRIGHT_BROWSERS_PATH.*STORY_BROWSER_CACHE/);
});

test('PLAYWRIGHT_BROWSERS_PATH alone is the cache, and the log names that variable', () => {
  const { pkg } = pkgLayout();
  const cache = makeCache(temp('story-cache-'), [{ rev: 1234 }]);
  const { r, out, result } = cli(pkg, { PLAYWRIGHT_BROWSERS_PATH: cache });
  assert.equal(r.status, 0, quote(out));
  assert.equal(result?.started, true, quote(out));
  assert.match(out, /browser: cache from \$PLAYWRIGHT_BROWSERS_PATH/);
  assert.equal(out.includes(cache), false, quote(out));
});

test('STORY_BROWSER_CACHE wins over PLAYWRIGHT_BROWSERS_PATH', () => {
  const { pkg } = pkgLayout();
  const good = makeCache(temp('story-cache-'), [{ rev: 1243 }]);
  const empty = temp('story-cache-empty-');
  const { r, out, result } = cli(pkg, { STORY_BROWSER_CACHE: good, PLAYWRIGHT_BROWSERS_PATH: empty });
  assert.equal(r.status, 0, quote(out));
  assert.equal(result?.launched, '1243');
  assert.match(out, /browser: cache from \$STORY_BROWSER_CACHE/);
});

// ---- the pinned revisions through the provider chain (plan D1 "Pinned builds", R-06) ----
test('providerChain: the revisions come from the provider chain, not from a decoy playwright at the root', () => {
  const providerChain = need('providerChain');
  const { pkg, core } = pkgLayout({ provider: { rev: 1234 }, decoy: 9999 });
  const got = providerChain(pkg);
  assert.equal(got.ok, true, JSON.stringify(got));
  assert.deepEqual(got.pinned, { chromium: '1234', headless: '1234' });
  assert.equal(realpathSync(got.core), realpathSync(core));
});

test('a provider chain carrying a revision other than the root playwright-core wins, and a NODE_PATH decoy is not read', () => {
  const { pkg } = pkgLayout({ provider: { rev: 1240 }, decoy: 9999 });
  const decoyDir = temp('story-node-path-');
  makeCore(join(decoyDir, 'playwright-core'), 8888);
  const cache = makeCache(temp('story-cache-'), [{ rev: 1243 }]);
  const { r, out, result } = cli(pkg, { STORY_BROWSER_CACHE: cache, NODE_PATH: decoyDir });
  assert.equal(r.status, 0, quote(out));
  assert.equal(result?.pinned, '1240', quote(out));
  assert.match(out, /browser: pinned 1240, launched 1243 \(159\.0\.0\.1243\)/);
});

for (const missing of ['@vitest/browser-playwright', 'playwright', 'playwright-core']) {
  test(`a provider chain without ${missing} is launch-failed naming it, with decoys at the root and on NODE_PATH unused`, () => {
    const { top, pkg } = pkgLayout({ provider: { rev: 1234, missing } });
    // A playwright at the root is hoisted for the chain's own walk when @vitest/browser-playwright is there, so the
    // root decoy goes only into the case where the chain starts nowhere: then nothing may be read from the root.
    if (missing === '@vitest/browser-playwright') installDecoy(join(top, 'node_modules'), 9999);
    const decoyDir = temp('story-node-path-');
    makeCore(join(decoyDir, 'playwright-core'), 8888);
    const cache = makeCache(temp('story-cache-'), [{ rev: 1234 }, { rev: 8888 }, { rev: 9999 }]);
    const { r, out, result } = cli(pkg, { STORY_BROWSER_CACHE: cache, NODE_PATH: decoyDir });
    assert.equal(r.status, 2, quote(out));
    assert.equal(result?.started, false, quote(out));
    assert.equal(result?.cause, 'launch-failed');
    assert.ok(out.includes(`did not resolve ${missing}`), `the log does not name ${missing}: ${quote(out)}`);
  });
}

// ---- the per-run directory (plan D1) ----
test('the per-run directory holds exactly chromium-<pinned> and chromium_headless_shell-<pinned>, linked to the cached build', () => {
  const { pkg } = pkgLayout({ provider: { rev: 1234 } });
  const cache = makeCache(temp('story-cache-'), [{ rev: 1243 }]);
  const { r, out, dir } = cli(pkg, { STORY_BROWSER_CACHE: cache });
  assert.equal(r.status, 0, quote(out));
  assert.deepEqual(readdirSync(dir).sort(), ['chromium-1234', 'chromium_headless_shell-1234']);
  for (const [name, target] of [['chromium-1234', 'chromium-1243'], ['chromium_headless_shell-1234', 'chromium_headless_shell-1243']]) {
    assert.ok(lstatSync(join(dir, name)).isSymbolicLink(), `${name} is no symlink`);
    assert.equal(realpathSync(join(dir, name)), realpathSync(join(cache, target)));
    assert.equal(resolve(dir, readlinkSync(join(dir, name))), join(resolve(cache), target));
  }
});

test('the pinned build itself cached: the symlinks point at it', () => {
  const { pkg } = pkgLayout({ provider: { rev: 1243 } });
  const cache = makeCache(temp('story-cache-'), [{ rev: 1243 }]);
  const { r, out, dir, result } = cli(pkg, { STORY_BROWSER_CACHE: cache });
  assert.equal(r.status, 0, quote(out));
  assert.deepEqual(result, { started: true, pinned: '1243', launched: '1243', cause: null });
  assert.equal(realpathSync(join(dir, 'chromium_headless_shell-1243')), realpathSync(join(cache, 'chromium_headless_shell-1243')));
});

// ---- the launch check (plan D1 "Launch check") ----
test('a launch that works: started, the log line "browser: pinned <p>, launched <R> (<version>)"', () => {
  const { pkg } = pkgLayout({ provider: { rev: 1234 } });
  const cache = makeCache(temp('story-cache-'), [{ rev: 1243, version: '159.0.8154.112' }]);
  const { r, out, result } = cli(pkg, { STORY_BROWSER_CACHE: cache });
  assert.equal(r.status, 0, quote(out));
  assert.deepEqual(result, { started: true, pinned: '1234', launched: '1243', cause: null });
  assert.match(out, /^story-test: mission-ui: browser: pinned 1234, launched 1243 \(159\.0\.8154\.112\)$/m);
});

for (const [name, provider, cacheBuild, extra, pattern] of [
  ['a spawn error', { behaviour: 'throw' }, { rev: 1243 }, [], /launch-failed\): browserType\.launch: spawn .*EAGAIN/],
  ['an executable without its x bit', {}, { rev: 1243, exec: false }, [], /launch-failed\): browserType\.launch: spawn .*EACCES/],
  ['a crash', { behaviour: 'crash' }, { rev: 1243 }, [], /launch-failed\): .*(crash|SIGKILL)/],
  ['a timeout', { behaviour: 'hang' }, { rev: 1243 }, ['--timeout-ms', '1500'], /launch-failed\): .*timeout/],
]) {
  test(`the launch check: ${name} is not started, cause launch-failed, with the first error line`, () => {
    const { pkg } = pkgLayout({ provider: { rev: 1234, ...provider } });
    const cache = makeCache(temp('story-cache-'), [cacheBuild]);
    const started = Date.now();
    const { r, out, result } = cli(pkg, { STORY_BROWSER_CACHE: cache }, extra);
    assert.equal(r.status, 2, quote(out));
    assert.deepEqual(result, { started: false, pinned: '1234', launched: null, cause: 'launch-failed' });
    assert.match(out, pattern);
    assert.ok(Date.now() - started < 30_000, 'the launch check outlived its timeout');
  });
}

test('the launch check default timeout is 30 s', () => {
  assert.equal(mod.DEFAULT_TIMEOUT_MS, 30_000, 'story-browser.mjs exports no DEFAULT_TIMEOUT_MS of 30 s');
});

// ---- a read-only cache (plan D1 "Shared-cache write (accepted)") ----
test('a read-only cache still starts, and the runner writes nothing into it but Playwright\'s own marker', () => {
  const { pkg } = pkgLayout({ provider: { rev: 1234 } });
  const cache = makeCache(temp('story-cache-ro-'), [{ rev: 1243 }]);
  const list = (d) => readdirSync(d, { recursive: true }).map(String).filter((p) => !p.endsWith('DEPENDENCIES_VALIDATED')).sort();
  const before = list(cache);
  execFileSync('chmod', ['-R', 'a-w', cache]);
  let writable = true;
  try {
    accessSync(join(cache, 'chromium_headless_shell-1243'), constants.W_OK);
  } catch {
    writable = false;
  }
  try {
    const { r, out, result } = cli(pkg, { STORY_BROWSER_CACHE: cache });
    assert.equal(r.status, 0, quote(out));
    assert.equal(result?.started, true, `a read-only cache (still writable to this user: ${writable}) did not start: ${quote(out)}`);
    assert.deepEqual(list(cache), before);
  } finally {
    execFileSync('chmod', ['-R', 'u+w', cache]);
  }
});

// ---- redaction (plan D1 "Redaction", PLAN-SECURITY-1-002) ----
// A cache outside the temp root and home: the flow's redactor does not cover it, so the module must.
function outsideCache() {
  for (const base of [['', 'var', 'tmp'].join('/'), ['', 'dev', 'shm'].join('/')]) {
    try {
      const d = temp('story-cache-outside-', base);
      return d;
    } catch {
      // try the next
    }
  }
  assert.fail('no writable directory outside the temp root and home for the redaction case');
  return null;
}

test('a cache outside the temp root and home is redacted in the log and absent from the result file', () => {
  const { pkg } = pkgLayout({ provider: { rev: 1234 } });
  const cache = makeCache(outsideCache(), [{ rev: 1243, exec: false }]);
  const { r, out, result, resultText, dir } = cli(pkg, { STORY_BROWSER_CACHE: cache });
  assert.equal(r.status, 2, quote(out));
  assert.equal(result?.cause, 'launch-failed');
  assert.match(out, /\$STORY_BROWSER_CACHE\/chromium_headless_shell-1243/);
  for (const p of [cache, realpathSync(cache), dir]) {
    assert.equal(out.includes(p), false, `the log holds ${p}: ${quote(out)}`);
    assert.equal(resultText.includes(p), false, `the result file holds ${p}`);
  }
});

test('redactor: the cache, the per-run directory and their realpaths become placeholders', () => {
  const redactor = need('redactor');
  const cache = makeCache(temp('story-cache-'), [{ rev: 1243 }]);
  const dir = temp('story-browser-dir-');
  const clean = redactor({ cache, browserDir: dir });
  const text = `${dir}/chromium_headless_shell-1234 -> ${realpathSync(cache)}/chromium_headless_shell-1243 and ${cache}/x`;
  assert.equal(clean(text), '<browser-dir>/chromium_headless_shell-1234 -> $STORY_BROWSER_CACHE/chromium_headless_shell-1243 and $STORY_BROWSER_CACHE/x');
});

// ---- through the runner: the per-run directory is outside the worktree and removed on exit ----
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', env: storyEnv({ GIT_CONFIG_NOSYSTEM: '1' }) });

test('runner: the per-run directory is outside the worktree, holds the two links while vitest runs, and is gone after the run', () => {
  const d = temp('story-browser-wt-');
  git(d, 'init', '-q', '-b', 'main');
  mkdirSync(join(d, 'packages/mission-ui/test'), { recursive: true });
  writeFileSync(join(d, '.gitignore'), 'node_modules/\n');
  writeFileSync(join(d, 'packages/mission-ui/vitest.config.ts'), 'export default {};\n');
  writeFileSync(join(d, 'packages/mission-ui/test/a.test.ts'), 'export {};\n');
  git(d, 'add', '-A');
  installProvider(join(d, 'node_modules'), { rev: 1234 });
  const data = installVitestStub(d);
  const file = join(d, 'packages/mission-ui/test/a.test.ts');
  for (const project of ['unit', 'perf']) stubProject(data, project, { report: vitestReport([{ file, assertions: ['passed'] }]) });
  const cache = makeCache(temp('story-cache-'), [{ rev: 1243 }]);
  const env = storyEnv({ STORY_TEST_ONLY: 'mission-ui', STORY_BROWSER_CACHE: cache });
  const r = spawnSync('bash', [RUNNER], { cwd: d, encoding: 'utf8', env });
  assert.equal(r.status, 0, quote(r.stdout + r.stderr));
  const seen = existsSync(join(data, 'unit.browsers')) ? readFileSync(join(data, 'unit.browsers'), 'utf8').trim().split('\n') : [];
  assert.equal(seen.length, 3, `vitest saw no per-run directory: ${quote(seen.join('\n'))}`);
  const [dir, ...links] = seen;
  assert.deepEqual(links.sort(), ['chromium-1234', 'chromium_headless_shell-1234']);
  const rel = (p) => resolve(p).startsWith(`${realpathSync(d)}/`) || resolve(p).startsWith(`${d}/`);
  assert.equal(rel(dir), false, 'the per-run directory lies inside the worktree');
  assert.equal(existsSync(dir), false, 'the per-run directory is still there after the run');
  assert.equal(r.stdout.includes(dir), false, 'the log holds the per-run directory');
  assert.equal(r.stdout.includes(cache), false, 'the log holds the cache path');
});
