// Fixtures with real tools (pnpm, node, git): the setup step (plan D2, FR-006) and missing packages in the Node
// suite, including in child processes (D6, FR-007). Needs the warm pnpm store, so it is in test:story-flow (D13).
// Run: node --test tooling/speckit/test/story-test-fixtures.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { storyEnv } from './lib/story-env.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const BIN = join(root, 'tooling/speckit/bin');
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

const temp = (prefix, base = tmpdir()) => {
  const d = mkdtempSync(join(base, prefix));
  temps.push(d);
  return d;
};
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', env: storyEnv({ GIT_CONFIG_NOSYSTEM: '1' }) });
// The main checkout's pnpm version, as story_run_tests_at resolves it.
const PNPM = execFileSync('pnpm', ['--version'], { cwd: root, encoding: 'utf8', env: storyEnv() }).trim();
// Output quoted in an assertion message is defanged, so a failure here is never read as a missing package or a
// module error of this file by the runner that runs it.
const DEFANG = { 'Cannot find': 'Cannot·find', ERR_MODULE_NOT_FOUND: 'ERR·MODULE·NOT·FOUND', MODULE_NOT_FOUND: 'MODULE·NOT·FOUND', SyntaxError: 'Syntax·Error', SKIPPED: 'SKIP·PED' };
const quote = (text) => text.replace(/Cannot find|ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND|SyntaxError|SKIPPED/g, (m) => DEFANG[m]).slice(-4000);

// A committed git repository with `files` ({path: text}).
function repo(files, prefix = 'story-fx-') {
  const d = temp(prefix);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(dirname(join(d, p)), { recursive: true });
    writeFileSync(join(d, p), text);
  }
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'fixture');
  return d;
}

const EMPTY_LOCK = `lockfileVersion: '9.0'

settings:
  autoInstallPeers: true
  excludeLinksFromLockfile: false

importers:

  .: {}
`;

// ---- setup (D2, FR-006) ----
const setup = (cwd, env = {}, timeout = undefined) => spawnSync('bash', [join(BIN, 'story-setup.sh')], { cwd, encoding: 'utf8', timeout, env: storyEnv({ STORY_PNPM_VERSION: PNPM, ...env }) });

// Fast: pnpm contacts no registry (--trust-lockfile, operator decision R1-01; without it a miss hangs for over 60 s).
test('setup: a store miss is exit 2, fast, and the log names the missing package', () => {
  const name = 'story-fixture-absent-package';
  const d = repo({
    'package.json': JSON.stringify({ name: 'fx', private: true, packageManager: `pnpm@${PNPM}`, dependencies: { [name]: '1.0.0' } }),
    'pnpm-lock.yaml': `lockfileVersion: '9.0'

settings:
  autoInstallPeers: true
  excludeLinksFromLockfile: false

importers:

  .:
    dependencies:
      ${name}:
        specifier: 1.0.0
        version: 1.0.0

packages:

  ${name}@1.0.0:
    resolution: {integrity: sha512-${'A'.repeat(86)}==}

snapshots:

  ${name}@1.0.0: {}
`,
  });
  const r = setup(d, { HTTPS_PROXY: 'http://127.0.0.1:9', https_proxy: 'http://127.0.0.1:9', npm_config_https_proxy: 'http://127.0.0.1:9' }, 30_000);
  assert.equal(r.status, 2, quote(`${r.error ?? ''}\n${r.stdout}${r.stderr}`));
  assert.match(r.stdout + r.stderr, new RegExp(name));
});

// pnpm would fetch and run the version a commit names (R-02); setup refuses before pnpm starts.
const NOWHERE = 'http://127.0.0.1:9';
for (const [field, manifest] of [
  ['packageManager', (v) => ({ packageManager: `pnpm@${v}` })],
  ['devEngines.packageManager', (v) => ({ devEngines: { packageManager: { name: 'pnpm', version: v } } })],
]) {
  test(`setup: ${field} naming another pnpm version is exit 2, naming it, with no download into pnpm's tools cache`, () => {
    const other = '10.0.0';
    const d = repo({ 'package.json': JSON.stringify({ name: 'fx', private: true, ...manifest(other) }), 'pnpm-lock.yaml': EMPTY_LOCK });
    const home = temp('story-pnpm-home-');
    const npmrc = join(home, 'npmrc');
    writeFileSync(npmrc, '');
    const r = setup(d, {
      HOME: home, XDG_DATA_HOME: join(home, 'data'), XDG_CACHE_HOME: join(home, 'cache'), PNPM_HOME: join(home, 'pnpm'),
      NPM_CONFIG_USERCONFIG: npmrc, HTTPS_PROXY: NOWHERE, HTTP_PROXY: NOWHERE, https_proxy: NOWHERE, http_proxy: NOWHERE,
      npm_config_https_proxy: NOWHERE, npm_config_proxy: NOWHERE,
    });
    assert.equal(r.status, 2, quote(r.stdout + r.stderr));
    assert.match(r.stdout + r.stderr, new RegExp(`pnpm ${other.replace(/[.]/g, '\\.')} not available offline`));
    const tools = [join(home, 'pnpm/.tools'), join(home, 'data/pnpm/.tools')].filter((p) => existsSync(p));
    assert.deepEqual(tools.flatMap((p) => readdirSync(p)), [], 'pnpm put a tool into its tools cache');
    assert.equal(existsSync(join(d, 'node_modules')), false, 'pnpm ran an install');
  });
}

test('setup: a root postinstall script does not run and leaves no file', () => {
  const d = repo({
    'package.json': JSON.stringify({
      name: 'fx', private: true, packageManager: `pnpm@${PNPM}`,
      scripts: { postinstall: "node -e \"require('fs').writeFileSync('postinstall-ran', 'x')\"" },
    }),
    'pnpm-lock.yaml': EMPTY_LOCK,
  });
  const r = setup(d);
  assert.equal(r.status, 0, quote(r.stdout + r.stderr));
  assert.equal(existsSync(join(d, 'postinstall-ran')), false, 'the postinstall script ran');
});

// A pnpmfile is the commit's code, not a lifecycle script: --ignore-pnpmfile keeps it from running (R1-05).
test("setup: a commit's .pnpmfile.mjs and .pnpmfile.cjs do not run and leave no file", () => {
  const hook = (marker) => `require('node:fs').writeFileSync(${JSON.stringify(marker)}, 'x');`;
  const d = repo({
    'package.json': JSON.stringify({ name: 'fx', private: true, packageManager: `pnpm@${PNPM}` }),
    'pnpm-lock.yaml': EMPTY_LOCK,
    '.pnpmfile.mjs': `import { writeFileSync } from 'node:fs';\nwriteFileSync('pnpmfile-mjs-ran', 'x');\nexport const hooks = { readPackage: (p) => { writeFileSync('pnpmfile-mjs-hook-ran', 'x'); return p; } };\n`,
    '.pnpmfile.cjs': `${hook('pnpmfile-cjs-ran')}\nmodule.exports = { hooks: {} };\n`,
  });
  const r = setup(d);
  for (const marker of ['pnpmfile-mjs-ran', 'pnpmfile-mjs-hook-ran', 'pnpmfile-cjs-ran']) {
    assert.equal(existsSync(join(d, marker)), false, `the commit's pnpmfile ran (${marker})`);
  }
  assert.equal(r.status, 0, quote(r.stdout + r.stderr));
});

// ---- where story_run_tests_at puts the worktree (D2) ----
// A fixture "main checkout" with the installed story extension, whose stub test command records where it ran and
// which pnpm store pnpm resolves there.
function flowRepo(out) {
  const files = {
    'package.json': JSON.stringify({ name: 'fx', private: true, packageManager: `pnpm@${PNPM}` }),
    'stub-test.sh': `pwd > ${JSON.stringify(out)}\npnpm store path >> ${JSON.stringify(out)}\n`,
  };
  const d = repo(files, 'story-flow-');
  for (const p of ['.specify/scripts', '.specify/extensions/story', 'tooling/speckit/bin']) cpSync(join(root, p), join(d, p), { recursive: true });
  const cfg = join(d, '.specify/extensions/story/story-config.yml');
  writeFileSync(cfg, readFileSync(cfg, 'utf8')
    .replace(/^test_command:.*$/m, 'test_command: "bash stub-test.sh"')
    .replace(/^setup_command:.*$/m, 'setup_command: ""'));
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'story extension');
  return d;
}

const runTestsAt = (d, log, env) => spawnSync('bash', ['-c', 'source .specify/extensions/story/scripts/common.sh && story_run_tests_at HEAD "$1" ""', '_', log], {
  cwd: d, encoding: 'utf8', env: storyEnv(env),
});

test("story_run_tests_at: with TMPDIR on another filesystem, the worktree's pnpm store is the main checkout's", () => {
  const shm = '/dev/shm';
  const out = join(temp('story-out-'), 'where');
  const d = flowRepo(out);
  assert.ok(existsSync(shm) && statSync(shm).dev !== statSync(d).dev, 'this fixture needs /dev/shm on another filesystem than the temp directory');
  const otherFs = temp('story-tmp-', shm);
  const r = runTestsAt(d, join(dirname(out), 'log'), { TMPDIR: otherFs });
  assert.equal(r.stdout.trim(), '0', quote(r.stderr + readFileSync(join(dirname(out), 'log'), 'utf8')));
  const [where, store] = readFileSync(out, 'utf8').trim().split('\n');
  const mainStore = execFileSync('pnpm', ['store', 'path'], { cwd: d, encoding: 'utf8', env: storyEnv() }).trim();
  assert.equal(statSync(dirname(where)).dev, statSync(d).dev, 'the worktree is not on the main checkout\'s filesystem');
  assert.equal(store, mainStore);
});

test('story_run_tests_at: a worktree location with a node_modules ancestor is exit 2 and the tests do not run', () => {
  const out = join(temp('story-out-'), 'where');
  const d = flowRepo(out);
  const parent = temp('story-anc-');
  mkdirSync(join(parent, 'node_modules'));
  const log = join(dirname(out), 'log');
  const r = runTestsAt(d, log, { TMPDIR: parent });
  assert.equal(r.stdout.trim(), '2', quote(r.stderr));
  assert.match(readFileSync(log, 'utf8'), /node_modules ancestor/);
  assert.equal(existsSync(out), false, 'the stub test command ran');
});

// ---- missing packages in the Node suite, including in children (D6, FR-007) ----
// Fixture repositories with plain node:test files, run by the runner with the hand-run default (only node present).
const runner = (cwd) => spawnSync('bash', [join(BIN, 'story-test.sh')], { cwd, encoding: 'utf8', env: storyEnv() });
// Each child misses its own package, with stderr discarded; the test only sees the child's exit code.
const childTest = (kind, pkg) => `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
test('child', () => {
  const code = ${kind === 'esm' ? `"import('${pkg}')"` : `"require('${pkg}')"`};
  const r = spawnSync(process.execPath, [${kind === 'esm' ? "'--input-type=module', " : ''}'-e', code], { stdio: ['ignore', 'ignore', 'ignore'] });
  assert.notEqual(r.status, 0);
});
`;

test('node suite: an ESM child missing a package, its stderr discarded, makes the file exit 2', () => {
  const d = repo({ 'esm-child.test.mjs': childTest('esm', 'story-fixture-esm-absent') });
  const r = runner(d);
  assert.equal(r.status, 2, quote(r.stdout));
  assert.match(r.stdout, /story-test: node: esm-child\.test\.mjs exit 2 .*story-fixture-esm-absent/);
});

test('node suite: a CommonJS child missing a package, its stderr discarded, makes the file exit 2', () => {
  const d = repo({ 'cjs-child.test.mjs': childTest('cjs', 'story-fixture-cjs-absent') });
  const r = runner(d);
  assert.equal(r.status, 2, quote(r.stdout));
  assert.match(r.stdout, /story-test: node: cjs-child\.test\.mjs exit 2 .*story-fixture-cjs-absent/);
});

test('node suite: a caught optional import of a missing package still makes the file exit 2', () => {
  const d = repo({
    'optional.test.mjs': `import { test } from 'node:test';
test('optional', async () => {
  try {
    await import('story-fixture-optional-absent');
  } catch {
    // optional: the test goes on without it
  }
});
`,
  });
  const r = runner(d);
  assert.equal(r.status, 2, quote(r.stdout));
  assert.match(r.stdout, /story-test: node: optional\.test\.mjs exit 2 .*story-fixture-optional-absent/);
});

test('node suite: two files in parallel, one with a child missing a package, give 2 for that file and 0 for the other', () => {
  const d = repo({
    'a-clean.test.mjs': `import { test } from 'node:test';
import { setTimeout as sleep } from 'node:timers/promises';
test('clean, and still running while the other file misses its package', async () => { await sleep(1500); });
`,
    'b-missing.test.mjs': childTest('esm', 'story-fixture-parallel-absent'),
  });
  const r = runner(d);
  assert.equal(r.status, 2, quote(r.stdout));
  assert.match(r.stdout, /story-test: node: a-clean\.test\.mjs exit 0/);
  assert.match(r.stdout, /story-test: node: b-missing\.test\.mjs exit 2 .*story-fixture-parallel-absent/);
  assert.match(r.stdout, /story-test: node: ran 2 of 2 files/);
});

test('node suite: a file the probe reports as needing a missing package (SKIPPED) makes the run exit 2', () => {
  const d = repo({
    'needs.test.mjs': "import 'story-fixture-static-absent';\nimport { test } from 'node:test';\ntest('x', () => {});\n",
    'fine.test.mjs': "import { test } from 'node:test';\ntest('fine', () => {});\n",
  });
  const r = runner(d);
  assert.equal(r.status, 2, quote(r.stdout));
  assert.match(r.stdout, /story-test: node: needs\.test\.mjs exit 2 .*story-fixture-static-absent/);
  assert.match(r.stdout, /story-test: node: fine\.test\.mjs exit 0/);
});

test("node suite: an installed package's own caught optional import does not count; the same import by the test does", () => {
  const lib = "let extra = null;\ntry { extra = require('story-fixture-lib-optional-absent'); } catch { extra = null; }\nmodule.exports = { extra };\n";
  const d = repo({
    'node_modules/story-fixture-lib/package.json': JSON.stringify({ name: 'story-fixture-lib', version: '1.0.0', main: 'index.js' }),
    'node_modules/story-fixture-lib/index.js': lib,
    'lib-user.test.mjs': "import { test } from 'node:test';\nimport lib from 'story-fixture-lib';\ntest('uses the library', () => { void lib; });\n",
  });
  const clean = runner(d);
  assert.equal(clean.status, 0, quote(clean.stdout));
  assert.match(clean.stdout, /story-test: node: lib-user\.test\.mjs exit 0/);
  writeFileSync(join(d, 'own.test.mjs'), `import { test } from 'node:test';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
test('own optional require', () => {
  try {
    require('story-fixture-lib-optional-absent');
  } catch {
    // optional
  }
});
`);
  git(d, 'add', 'own.test.mjs');
  const own = runner(d);
  assert.equal(own.status, 2, quote(own.stdout));
  assert.match(own.stdout, /story-test: node: own\.test\.mjs exit 2 .*story-fixture-lib-optional-absent/);
});

// R1-02 (operator decision, option a): a miss inside node_modules counts when the file exits non-zero.
const LIB = (name, body) => ({
  [`node_modules/${name}/package.json`]: JSON.stringify({ name, version: '1.0.0', main: 'index.js' }),
  [`node_modules/${name}/index.js`]: body,
});

test('node suite: a silent child of a failing test loads a library whose required package is missing: exit 2', () => {
  const d = repo({
    ...LIB('story-fixture-needy', "module.exports = require('story-fixture-needy-absent');\n"),
    'needy.test.mjs': `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
test('the child loads the library', () => {
  const r = spawnSync(process.execPath, ['-e', "require('story-fixture-needy')"], { stdio: ['ignore', 'ignore', 'ignore'] });
  assert.equal(r.status, 0);
});
`,
  });
  const r = runner(d);
  assert.equal(r.status, 2, quote(r.stdout));
  assert.match(r.stdout, /story-test: node: needy\.test\.mjs exit 2 .*story-fixture-needy-absent/);
});

test("node suite: a library's caught optional import in a failing test is exit 2, not 1", () => {
  const d = repo({
    ...LIB('story-fixture-lib', "let extra = null;\ntry { extra = require('story-fixture-lib-optional-absent'); } catch { extra = null; }\nmodule.exports = { extra };\n"),
    'lib-failing.test.mjs': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport lib from 'story-fixture-lib';\ntest('fails', () => { assert.equal(lib.extra, 'x'); });\n",
  });
  const r = runner(d);
  assert.equal(r.status, 2, quote(r.stdout));
  assert.match(r.stdout, /story-test: node: lib-failing\.test\.mjs exit 2 .*story-fixture-lib-optional-absent/);
});
