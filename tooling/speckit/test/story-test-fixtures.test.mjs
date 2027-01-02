// Fixtures with real tools (pnpm, node, git): the setup step (plan D2, FR-006), missing packages in the Node suite,
// including in child processes (D6, FR-007), and the mission-shell suite with real svelte-check and vitest in a
// mission-shell layout, alone and through red.sh and tdd-check (D5, US1, SC-001, SC-005), and the node suite's gates
// tool with real vitest on a red then green gate self-test (specs/032 plan D11, T024). Needs the warm pnpm store, so it
// is in test:story-flow (D13). Since specs/032 a mission-shell test file or helper outside test/logic/ selects the
// browser `unit` project, which this layout cannot start while #203 is open (mission-shell's svelte vs the root's
// svelte plugin), so the flow cases whose red evidence is svelte-check alone keep their files under test/logic/ as
// helpers (not *.test.ts), where svelte-check covers them and neither `logic` nor `unit` runs them.
// Run: node --test tooling/speckit/test/story-test-fixtures.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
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

// ---- the suite studio-rules with the real Vite (specs/030 plan D17, contracts/story-suite.md) ----
// The repository's installed Vite, linked into the fixture, tries bufferutil and fsevents from its own bundle. The same
// failing test is usable red in the suite studio-rules only.
const VITE_TEST = `import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';
test('a real server starts, then an assertion fails', async () => {
  const server = await createServer({ configFile: false, logLevel: 'silent', server: { middlewareMode: true, ws: false } });
  await server.close();
  assert.equal(typeof server.close, 'story-fixture-red');
});
`;
function viteRun(file, suite) {
  const d = repo({ '.gitignore': 'node_modules\n', [file]: VITE_TEST });
  mkdirSync(join(d, 'node_modules'));
  symlinkSync(realpathSync(join(root, 'node_modules/vite')), join(d, 'node_modules/vite'), 'dir');
  return spawnSync('bash', [join(BIN, 'story-test.sh')], { cwd: d, encoding: 'utf8', env: storyEnv({ STORY_TEST_REQUIRED: suite }) });
}

test('studio-rules suite: a failing assertion in a test that uses the real Vite is exit 1', () => {
  const r = viteRun('packages/studio-rules/test/browser/vite.test.mjs', 'studio-rules');
  assert.equal(r.status, 1, quote(r.stdout));
  assert.match(quote(r.stdout), /story-fixture-red/, 'the test failed on its own assertion');
  assert.match(quote(r.stdout), /story-test: studio-rules: packages\/studio-rules\/test\/browser\/vite\.test\.mjs exit 1 \(assertion failures\)/);
});

test('node suite: the same test with the real Vite is still exit 2, naming the optional package', () => {
  const r = viteRun('vite.test.mjs', 'node');
  assert.equal(r.status, 2, quote(r.stdout));
  assert.match(quote(r.stdout), /story-fixture-red/, 'the test failed on its own assertion');
  assert.match(quote(r.stdout), /story-test: node: vite\.test\.mjs exit 2 \(missing packages, imported inside node_modules, in a failing file: .*bufferutil/);
});

// ---- the mission-shell suite with real tools (plan D5, US1, SC-005) ----
// A scratch repository with the mission-shell layout: the repository's root manifests, lockfile and workspace file,
// every lockfile importer's package.json (so the frozen offline install of story-setup.sh links the real
// svelte-check and vitest from the store), mission-shell's own tsconfig, svelte and vitest configs and setup files,
// and a small source tree with one passing logic test. packages/studio-rules has one passing test: its package.json
// alone would make a hand run select that suite without a file to run, which is exit 2. Output and result text are
// matched after defanging, so a failure here never prints a phrase the runner that runs this file reads as a missing
// package or a module error.
const MS = 'packages/mission-shell';
const HAND_RUN_NO_UNIT = 'story-test: hand run: mission-shell unit not run (name mission-shell in STORY_TEST_ONLY or STORY_TEST_SUITES to run it)';
const defang = (text) => text.replace(/Cannot find|ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND|SyntaxError|SKIPPED/g, (m) => DEFANG[m]);
const lockImporters = () => {
  const text = readFileSync(join(root, 'pnpm-lock.yaml'), 'utf8');
  const block = text.slice(text.indexOf('\nimporters:\n'), text.indexOf('\npackages:\n'));
  return [...block.matchAll(/^ {2}(\S[^:]*):/gm)].map((m) => m[1]);
};
function msLayout() {
  const files = {};
  const copy = (p) => { files[p] = readFileSync(join(root, p), 'utf8'); };
  for (const p of ['package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'tsconfig.base.json']) copy(p);
  for (const imp of lockImporters()) copy(imp === '.' ? 'package.json' : `${imp}/package.json`);
  for (const p of ['tsconfig.json', 'svelte.config.js', 'vitest.config.ts', 'test/setup/node.ts', 'test/setup/browser.ts']) copy(`${MS}/${p}`);
  return {
    ...files,
    '.gitignore': 'node_modules/\n',
    'packages/studio-rules/fx.test.mjs': "import { test } from 'node:test';\ntest('passes', () => {});\n",
    [`${MS}/src/core/math.ts`]: 'export function add(a: number, b: number): number {\n  return a + b;\n}\n\nexport function clamp(x: number, lo: number, hi: number): number {\n  void lo;\n  void hi;\n  return x;\n}\n',
    [`${MS}/src/Hello.svelte`]: '<script lang="ts">\n  let { name }: { name: string } = $props();\n</script>\n\n<p>{name}</p>\n',
    [`${MS}/test/logic/add.test.ts`]: "import { expect, it } from 'vitest';\nimport { add } from '../../src/core/math';\n\nit('adds', () => {\n  expect(add(1, 2)).toBe(3);\n});\n",
  };
}

let installed = null;
// One installed mission-shell fixture for the runner cases; each case writes its files and removes them afterwards.
function msFixture() {
  if (installed) return installed;
  const d = repo(msLayout(), 'story-ms-');
  const s = setup(d);
  assert.equal(s.status, 0, defang(s.stdout + s.stderr).slice(-4000));
  installed = d;
  return d;
}
function msCase(files, env = {}) {
  const d = msFixture();
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(dirname(join(d, p)), { recursive: true });
    writeFileSync(join(d, p), text);
  }
  const file = join(temp('story-result-'), 'result.json');
  try {
    const r = spawnSync('bash', [join(BIN, 'story-test.sh')], { cwd: d, encoding: 'utf8', env: storyEnv({ STORY_TEST_RESULT: file, ...env }) });
    let result = null;
    try {
      result = JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      result = null;
    }
    return { r, out: defang(r.stdout), result };
  } finally {
    for (const p of Object.keys(files)) rmSync(join(d, p), { force: true });
    git(d, 'checkout', '-q', '--', '.');
  }
}
const msTools = (result) => result?.suites?.['mission-shell']?.tools;

test('mission-shell: a failing logic expectation is exit 1', () => {
  const { r, out, result } = msCase({
    [`${MS}/test/logic/clamp.test.ts`]: "import { expect, it } from 'vitest';\nimport { clamp } from '../../src/core/math';\n\nit('clamps', () => {\n  expect(clamp(5, 0, 3)).toBe(3);\n});\n",
  });
  assert.equal(r.status, 1, out.slice(-4000));
  assert.equal(msTools(result)?.logic?.exit, 1);
  assert.equal(msTools(result)?.svelte_check?.exit, 0);
  assert.match(out, /story-test: mission-shell: logic: packages\/mission-shell\/test\/logic\/clamp\.test\.ts exit 1/);
});

test('mission-shell: a type test is exit 1', () => {
  const { r, out, result } = msCase({
    [`${MS}/test/types.test.ts`]: "import { add } from '../src/core/math';\n\nconst text: string = add(1, 2);\nvoid text;\n",
  });
  assert.equal(r.status, 1, out.slice(-4000));
  assert.equal(msTools(result)?.svelte_check?.exit, 1);
  assert.equal(msTools(result)?.logic?.exit, 0);
  assert.match(out, /story-test: mission-shell: svelte-check: packages\/mission-shell\/test\/types\.test\.ts exit 1/);
});

for (const [name, text] of [
  ['type error', "export const wrong: number = 'x';\n"],
  ['syntax error', 'export const broken = (;\n'],
]) {
  test(`mission-shell: a source ${name} is exit 2`, () => {
    const { r, out, result } = msCase({ [`${MS}/src/core/bad.ts`]: text });
    assert.equal(r.status, 2, out.slice(-4000));
    assert.equal(msTools(result)?.svelte_check?.exit, 2);
    assert.match(out, /story-test: mission-shell: svelte-check: packages\/mission-shell\/src\/core\/bad\.ts exit 2/);
  });
}

test('mission-shell: a relative import that does not resolve is exit 2 in both tools, naming the module', () => {
  const { r, out, result } = msCase({
    [`${MS}/test/logic/nope.test.ts`]: "import { expect, it } from 'vitest';\nimport { nope } from '../../src/core/nope';\n\nit('nope', () => {\n  expect(nope).toBe(1);\n});\n",
  });
  assert.equal(r.status, 2, out.slice(-4000));
  assert.equal(msTools(result)?.svelte_check?.exit, 2);
  assert.equal(msTools(result)?.logic?.exit, 2);
  assert.match(out, /svelte-check: packages\/mission-shell\/test\/logic\/nope\.test\.ts exit 2 .*src\/core\/nope/);
  assert.match(out, /logic: packages\/mission-shell\/test\/logic\/nope\.test\.ts exit 2 .*src\/core\/nope/);
});

test('mission-shell: a package import that is not installed is exit 2 in both tools', () => {
  const { r, out, result } = msCase({
    [`${MS}/test/logic/pkg.test.ts`]: "import { expect, it } from 'vitest';\nimport absent from 'story-fixture-absent-pkg';\n\nit('pkg', () => {\n  expect(absent).toBe(1);\n});\n",
  });
  assert.equal(r.status, 2, out.slice(-4000));
  assert.equal(msTools(result)?.svelte_check?.exit, 2);
  assert.equal(msTools(result)?.logic?.exit, 2);
  assert.match(out, /story-fixture-absent-pkg/);
});

// R1-01 (operator decision option a, phase 2 review round 1): a specifier the type checker does not see (a cast) gets
// past svelte-check, so vitest's report alone must give 2, also next to a real assertion failure.
const REAL_FAIL_TEST = "import { expect, it } from 'vitest';\n\nit('fails on an expectation', () => {\n  expect(1).toBe(2);\n});\n";
for (const [name, specifier, signal] of [
  ['a package that is not installed', 'story-fixture-absent-pkg', 'missing-package'],
  ['a relative module that does not exist', '../../src/core/story-absent', 'module-not-found'],
]) {
  test(`mission-shell: a dynamic import of ${name} in a test body is exit 2 with ${signal}, not 1`, () => {
    const file = `${MS}/test/logic/dyn.test.ts`;
    const { r, out, result } = msCase({
      [file]: `import { expect, it } from 'vitest';\n\nit('imports at run time', async () => {\n  const mod: unknown = await import('${specifier}' as string);\n  expect(mod).toBeTruthy();\n});\n`,
      [`${MS}/test/logic/real.test.ts`]: REAL_FAIL_TEST,
    });
    assert.equal(r.status, 2, out.slice(-4000));
    assert.equal(msTools(result)?.svelte_check?.exit, 0);
    assert.equal(msTools(result)?.logic?.exit, 2);
    assert.deepEqual(msTools(result)?.logic?.files?.[file], { exit: 2, signals: [signal] });
    assert.deepEqual(msTools(result)?.logic?.files?.[`${MS}/test/logic/real.test.ts`], { exit: 1, signals: [] });
  });
}

test('mission-shell: a beforeAll importing a missing package, next to a real assertion failure, is exit 2, not 1', () => {
  const file = `${MS}/test/logic/hook.test.ts`;
  const { r, out, result } = msCase({
    [file]: "import { beforeAll, expect, it } from 'vitest';\n\nbeforeAll(async () => {\n  await import('story-fixture-absent-pkg' as string);\n});\n\nit('runs after the hook', () => {\n  expect(1).toBe(1);\n});\n",
    [`${MS}/test/logic/real.test.ts`]: REAL_FAIL_TEST,
  });
  assert.equal(r.status, 2, out.slice(-4000));
  assert.equal(msTools(result)?.logic?.exit, 2);
  assert.deepEqual(msTools(result)?.logic?.files?.[file], { exit: 2, signals: ['missing-package'] });
  assert.deepEqual(msTools(result)?.logic?.files?.[`${MS}/test/logic/real.test.ts`], { exit: 1, signals: [] });
  assert.deepEqual(msTools(result)?.logic?.unhandled, []);
});

// specs/032 fork 2-002 a, T021: a hand run that names mission-shell in neither STORY_TEST_ONLY nor STORY_TEST_SUITES
// runs svelte-check and `logic` only, logs that it left `unit` out, and never logs a file as covered by svelte-check.
test('mission-shell: a hand run not naming mission-shell runs no unit project: a unit test with a runtime-only failure is exit 0, and the log says unit did not run', () => {
  const file = `${MS}/test/unit.test.ts`;
  const { r, out, result } = msCase({
    [file]: "import { expect, it } from 'vitest';\nimport { add } from '../src/core/math';\n\nit('fails only at run time', () => {\n  expect(add(1, 2)).toBe(4);\n});\n",
  });
  assert.equal(r.status, 0, out.slice(-4000));
  assert.equal(msTools(result)?.svelte_check?.exit, 0);
  assert.deepEqual(Object.keys(msTools(result) ?? {}), ['svelte_check', 'logic'], JSON.stringify(result));
  assert.ok(r.stdout.split('\n').includes(HAND_RUN_NO_UNIT), out.slice(-4000));
  assert.doesNotMatch(out, /covered by svelte-check only/, out.slice(-4000));
});

test('mission-shell: an unchanged green layout is exit 0', () => {
  const { r, out, result } = msCase({});
  assert.equal(r.status, 0, out.slice(-4000));
  assert.equal(result?.suites?.['mission-shell']?.exit, 0);
  assert.match(out, /story-test: mission-shell: exit 0/);
});

// ---- the node suite's gates tool with real vitest (specs/032 plan D2, D11; US5-12; T024) ----
// The mission-shell layout (so the frozen offline install links the workspace's vitest) with one passing node test and
// tooling/speckit/test/fixtures/gates-selftest laid out as gates/: a gates/vitest.config.ts of the real one's shape and
// a self-test of a rule that is not implemented yet. The node suite runs it through its gates tool, red then green.
const GATES_FIXTURE = join(root, 'tooling/speckit/test/fixtures/gates-selftest');
const GATE_PASSING = "import { test } from 'node:test';\ntest('passes', () => {});\n";
const GATE_GREEN = { 'gates/rules/clamp.mjs': 'export function clamp(x, lo, hi) {\n  return Math.min(hi, Math.max(lo, x));\n}\n' };
const GATES_FLOW = { STORY_TEST_REQUIRED: 'node', STORY_TEST_GATES: '1', STORY_TEST_BROWSER: '', STORY_TEST_BROWSER_SKIPPED: '' };
function gatesLayout() {
  const files = msLayout();
  for (const p of readdirSync(GATES_FIXTURE, { recursive: true }).map(String).filter((x) => statSync(join(GATES_FIXTURE, x)).isFile())) {
    files[`gates/${p}`] = readFileSync(join(GATES_FIXTURE, p), 'utf8');
  }
  return { ...files, 'a.test.mjs': GATE_PASSING };
}
let gatesInstalled = null;
function gatesCase(files, env) {
  if (!gatesInstalled) {
    const d = repo(gatesLayout(), 'story-gates-');
    const s = setup(d);
    assert.equal(s.status, 0, defang(s.stdout + s.stderr).slice(-4000));
    gatesInstalled = d;
  }
  const d = gatesInstalled;
  for (const [p, text] of Object.entries(files)) writeFileSync(join(d, p), text);
  const file = join(temp('story-result-'), 'result.json');
  try {
    const r = spawnSync('bash', [join(BIN, 'story-test.sh')], { cwd: d, encoding: 'utf8', env: storyEnv({ STORY_TEST_RESULT: file, ...env }) });
    let result = null;
    try {
      result = JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      result = null;
    }
    return { r, out: defang(r.stdout), result };
  } finally {
    git(d, 'checkout', '-q', '--', '.');
  }
}
const gatesTool = (result) => result?.suites?.node?.tools?.gates;
const SELFTEST = 'gates/clamp.selftest.ts';

test('gates (real vitest): a failing gate self-test is exit 1 through the node suite\'s gates tool, and 0 once the rule is implemented', () => {
  const red = gatesCase({}, GATES_FLOW);
  assert.equal(red.r.status, 1, red.out.slice(-4000));
  assert.equal(gatesTool(red.result)?.exit, 1, JSON.stringify(red.result?.suites?.node));
  assert.deepEqual(gatesTool(red.result)?.files?.[SELFTEST], { exit: 1, signals: [] });
  assert.deepEqual(gatesTool(red.result)?.unhandled, []);
  assert.equal(red.result?.suites?.node?.files?.['a.test.mjs']?.exit, 0);
  assert.match(red.out, /story-test: node: gates: gates\/clamp\.selftest\.ts exit 1/);
  const green = gatesCase(GATE_GREEN, GATES_FLOW);
  assert.equal(green.r.status, 0, green.out.slice(-4000));
  assert.deepEqual(gatesTool(green.result)?.files?.[SELFTEST], { exit: 0, signals: [] });
  assert.equal(green.result?.suites?.node?.exit, 0);
});

test('gates (real vitest): a hand run of the node suite runs the gate self-tests; a flow run without STORY_TEST_GATES does not, and says so', () => {
  const hand = gatesCase(GATE_GREEN, { STORY_TEST_ONLY: 'node' });
  assert.equal(hand.r.status, 0, hand.out.slice(-4000));
  assert.equal(gatesTool(hand.result)?.exit, 0, JSON.stringify(hand.result?.suites?.node));
  const flow = gatesCase({}, { ...GATES_FLOW, STORY_TEST_GATES: '' });
  assert.equal(flow.r.status, 0, flow.out.slice(-4000));
  assert.equal(gatesTool(flow.result), undefined, JSON.stringify(flow.result?.suites?.node));
  assert.ok(flow.r.stdout.split('\n').includes('story-test: gate self-tests not selected (no change under gates/)'), flow.out.slice(-4000));
});

// ---- red.sh and tdd-check with the mission-shell suite (SC-001, US1-8) ----
// A fixture main checkout: the mission-shell layout, the installed story extension with the repository's own
// story-config.yml (test_pathspec with packages/mission-shell/test/**, the real test and setup commands), and an op
// whose phase 1 starts at the base commit.
function msFlowRepo() {
  const d = repo(msLayout(), 'story-msflow-');
  for (const p of ['.specify/scripts', '.specify/extensions/story', 'tooling/speckit/bin']) cpSync(join(root, p), join(d, p), { recursive: true });
  cpSync(join(root, 'tooling/speckit/extensions/story/story-config.yml'), join(d, '.specify/extensions/story/story-config.yml'));
  mkdirSync(join(d, 'ops/001-a'), { recursive: true });
  writeFileSync(join(d, '.specify/feature.json'), '{"feature_directory": "ops/001-a"}\n');
  writeFileSync(join(d, 'ops/001-a/tasks.md'), '# Tasks\n');
  writeFileSync(join(d, 'ops/001-a/plan.md'), '# Plan\n');
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'story extension');
  const base = git(d, 'rev-parse', 'HEAD').trim();
  mkdirSync(join(d, 'ops/001-a/reviews/phase-1'), { recursive: true });
  writeFileSync(join(d, 'ops/001-a/reviews/phase-1/base.sha'), `${base}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: phase 1 base');
  return d;
}
const commitFiles = (d, files, message) => {
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(dirname(join(d, p)), { recursive: true });
    writeFileSync(join(d, p), text);
  }
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', message);
};
const lastJson = (text) => {
  try {
    return JSON.parse(text.trim().split('\n').pop() ?? '');
  } catch {
    return { unparsed: defang(text).slice(-2000) };
  }
};
const redSh = (d) => spawnSync('bash', ['.specify/extensions/story/scripts/red.sh', '1', 'phase'], { cwd: d, encoding: 'utf8', env: storyEnv() });
const tddCheck = (d) => spawnSync('bash', ['.specify/extensions/story/scripts/tdd-check.sh', '1'], { cwd: d, encoding: 'utf8', env: storyEnv() });
const phaseLog = (d, name) => {
  const p = join(d, 'ops/001-a/reviews/phase-1', name);
  return existsSync(p) ? defang(readFileSync(p, 'utf8')) : '';
};
const GREEN_MATH = 'export function add(a: number, b: number): number {\n  return a + b;\n}\n\nexport function clamp(x: number, lo: number, hi: number): number {\n  return Math.min(hi, Math.max(lo, x));\n}\n\nexport function sub(a: number, b: number): number {\n  return a - b;\n}\n';

for (const [name, red, evidence] of [
  ['a failing logic expectation', {
    [`${MS}/test/logic/clamp.test.ts`]: "import { expect, it } from 'vitest';\nimport { clamp } from '../../src/core/math';\n\nit('clamps', () => {\n  expect(clamp(5, 0, 3)).toBe(3);\n});\n",
  }, /logic: packages\/mission-shell\/test\/logic\/clamp\.test\.ts exit 1/],
  ['a type check whose only red evidence is svelte-check (a missing export, 2305)', {
    [`${MS}/test/logic/support/sub.check.ts`]: "import { sub } from '../../../src/core/math';\n\nconst n: number = sub(3, 1);\nvoid n;\n",
  }, /svelte-check: packages\/mission-shell\/test\/logic\/support\/sub\.check\.ts exit 1/],
]) {
  test(`flow (SC-001): red.sh records ${name} with exit 1, and tdd-check passes after the green commit`, () => {
    const d = msFlowRepo();
    commitFiles(d, red, 'test: red');
    const rr = redSh(d);
    const rec = lastJson(rr.stdout);
    assert.equal(rec.exit_code, 1, `${JSON.stringify(rec)}\n${phaseLog(d, 'red-phase.log').slice(-4000)}`);
    assert.equal(rec.tests_only, true);
    assert.equal(rec.recorded, true);
    assert.match(phaseLog(d, 'red-phase.log'), evidence);
    commitFiles(d, { [`${MS}/src/core/math.ts`]: GREEN_MATH }, 'feat: green');
    const tc = tddCheck(d);
    const rep = lastJson(tc.stdout);
    assert.equal(rep.status, 'pass', `${JSON.stringify(rep)}\n${phaseLog(d, 'check-head.log').slice(-3000)}`);
    assert.equal(rep.final_tests_on_base_exit, 1);
    assert.equal(rep.head_exit, 0);
  });
}

test('flow (US1-8): a red commit changing a helper under test/ with a non-unresolved diagnostic is tests-only and exit 1', () => {
  const d = msFlowRepo();
  commitFiles(d, {
    [`${MS}/test/logic/support/range.ts`]: "import type { Range } from '../../../src/core/math';\n\nexport const unit: Range = { lo: 0, hi: 1 };\n",
    [`${MS}/test/logic/support/range.check.ts`]: "import { unit } from './range';\n\nconst width: number = unit.hi - unit.lo;\nvoid width;\n",
  }, 'test: red with a helper');
  const rr = redSh(d);
  const rec = lastJson(rr.stdout);
  assert.equal(rec.tests_only, true, JSON.stringify(rec));
  assert.equal(rec.exit_code, 1, `${JSON.stringify(rec)}\n${phaseLog(d, 'red-phase.log').slice(-4000)}`);
  assert.equal(rec.recorded, true);
  assert.match(phaseLog(d, 'red-phase.log'), /svelte-check: packages\/mission-shell\/test\/logic\/support\/range\.ts exit 1/);
});

// ---- D3: base and scaffold runs install with HEAD's dependencies and test with the run commit's manifests ----
// A fixture main checkout with every suite's root (a shared input such as pnpm-lock.yaml selects all five suites,
// and a selected suite whose root is absent is exit 2): the mission-shell layout, passing node and contract tests, a
// one-crate cargo workspace, and src/conf.mjs, whose parse() returns null until the phase implements it with `yaml`.
// At the base commit `yaml` is no root dependency; the phase adds it (root package.json and lockfile importer).
const ROOT_YAML = '      yaml:\n        specifier: 2.9.1\n        version: 2.9.1\n';
const D3_PASSING = "import { test } from 'node:test';\ntest('passes', () => {});\n";
function d3Layout() {
  const files = msLayout();
  const pkg = JSON.parse(files['package.json']);
  assert.equal(pkg.devDependencies?.yaml, '2.9.1', 'the root package.json lists yaml 2.9.1');
  delete pkg.devDependencies.yaml;
  const lock = files['pnpm-lock.yaml'];
  const at = lock.indexOf(ROOT_YAML);
  assert.ok(at > 0 && at < lock.indexOf('\n  apps/'), 'the lockfile root importer lists yaml 2.9.1');
  return {
    ...files,
    'package.json': `${JSON.stringify(pkg, null, 2)}\n`,
    'pnpm-lock.yaml': lock.slice(0, at) + lock.slice(at + ROOT_YAML.length),
    '.gitignore': 'node_modules/\ntarget/\n',
    'Cargo.toml': '[workspace]\nmembers = ["crates/fx"]\nresolver = "2"\n',
    'Cargo.lock': '# This file is automatically @generated by Cargo.\n# It is not intended for manual editing.\nversion = 4\n\n[[package]]\nname = "fx"\nversion = "0.1.0"\n',
    'crates/fx/Cargo.toml': '[package]\nname = "fx"\nversion = "0.1.0"\nedition = "2021"\n',
    'crates/fx/src/lib.rs': 'pub fn one() -> u32 {\n    1\n}\n',
    'scripts/contract/c.test.mjs': D3_PASSING,
    'scripts/fx.test.mjs': D3_PASSING,
    'src/conf.mjs': 'export function parse(text) {\n  void text;\n  return null;\n}\n',
  };
}
// The layout's manifests with `yaml` added back: the repository's own root package.json and lockfile.
const WITH_YAML = () => ({ 'package.json': readFileSync(join(root, 'package.json'), 'utf8'), 'pnpm-lock.yaml': readFileSync(join(root, 'pnpm-lock.yaml'), 'utf8') });
const YAML_RED = "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\nimport YAML from 'yaml';\nimport { parse } from './src/conf.mjs';\n\ntest('parses YAML', () => {\n  assert.deepEqual(parse('a: 1\\n'), YAML.parse('a: 1\\n'));\n});\n";
const YAML_GREEN = "import YAML from 'yaml';\n\nexport function parse(text) {\n  return YAML.parse(text);\n}\n";

// The layout as a fixture main checkout with the installed story extension (the repository's story-config.yml) and
// an op whose phase 1 starts at the base commit.
function d3FlowRepo(files) {
  const d = repo(files, 'story-d3-');
  for (const p of ['.specify/scripts', '.specify/extensions/story', 'tooling/speckit/bin']) cpSync(join(root, p), join(d, p), { recursive: true });
  cpSync(join(root, 'tooling/speckit/extensions/story/story-config.yml'), join(d, '.specify/extensions/story/story-config.yml'));
  mkdirSync(join(d, 'ops/001-a/reviews/phase-1'), { recursive: true });
  writeFileSync(join(d, '.specify/feature.json'), '{"feature_directory": "ops/001-a"}\n');
  writeFileSync(join(d, 'ops/001-a/tasks.md'), '# Tasks\n');
  writeFileSync(join(d, 'ops/001-a/plan.md'), '# Plan\n');
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'story extension');
  writeFileSync(join(d, 'ops/001-a/reviews/phase-1/base.sha'), `${git(d, 'rev-parse', 'HEAD').trim()}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: phase 1 base');
  return d;
}
// A scaffold commit (scaffold.sh's record written directly): the files, then reviews/phase-1/scaffold.sha.
const scaffoldCommit = (d, files) => {
  commitFiles(d, files, 'chore: phase 1 scaffold');
  writeFileSync(join(d, 'ops/001-a/reviews/phase-1/scaffold.sha'), `${git(d, 'rev-parse', 'HEAD').trim()}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: phase 1 scaffold');
};
const d3Report = (d, tc) => `${JSON.stringify(lastJson(tc.stdout))}\n${phaseLog(d, 'check-final-tests-on-base.log').slice(-3000)}`;

test('D3: a package added in the scaffold commit, used by the red test, is exit 1 at the red commit, on base and on the scaffold, and tdd-check passes', () => {
  const d = d3FlowRepo(d3Layout());
  scaffoldCommit(d, WITH_YAML());
  commitFiles(d, { 'a.test.mjs': YAML_RED }, 'test: red');
  const rec = lastJson(redSh(d).stdout);
  assert.equal(rec.exit_code, 1, `${JSON.stringify(rec)}\n${phaseLog(d, 'red-phase.log').slice(-3000)}`);
  assert.equal(rec.recorded, true);
  commitFiles(d, { 'src/conf.mjs': YAML_GREEN }, 'feat: green');
  const tc = tddCheck(d);
  const rep = lastJson(tc.stdout);
  assert.equal(rep.final_tests_on_base_exit, 1, d3Report(d, tc));
  assert.equal(rep.final_tests_on_scaffold_exit, 1, `${JSON.stringify(rep)}\n${phaseLog(d, 'check-final-tests-on-scaffold.log').slice(-3000)}`);
  assert.equal(rep.red_commits?.[0]?.exit_code, 1, JSON.stringify(rep));
  assert.equal(rep.head_exit, 0, `${JSON.stringify(rep)}\n${phaseLog(d, 'check-head.log').slice(-3000)}`);
  assert.equal(rep.status, 'pass', JSON.stringify(rep));
});

test('D3: the same package added after the red commit gives "unusable red evidence" for the red commit, while the base run is red', () => {
  const d = d3FlowRepo(d3Layout());
  commitFiles(d, { 'a.test.mjs': YAML_RED }, 'test: red');
  const sha = git(d, 'rev-parse', 'HEAD').trim();
  writeFileSync(join(d, 'ops/001-a/reviews/phase-1/red-commits'), `phase ${sha}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: red commit');
  commitFiles(d, WITH_YAML(), 'chore: add yaml after the red commit');
  commitFiles(d, { 'src/conf.mjs': YAML_GREEN }, 'feat: green');
  const tc = tddCheck(d);
  const rep = lastJson(tc.stdout);
  assert.equal(rep.status, 'fail', JSON.stringify(rep));
  assert.ok((rep.problems ?? []).includes(`red commit phase (${sha}): unusable red evidence (exit 2, expected assertion exit 1)`), JSON.stringify(rep.problems));
  assert.equal(rep.final_tests_on_base_exit, 1, d3Report(d, tc));
  assert.equal(rep.head_exit, 0, JSON.stringify(rep));
});

// A type test of an `exports` entry: packages/mission-shell's "./v" names src/v-a.ts (v: string) before the phase and
// src/v-b.ts (v: number) after it. The type test also imports a type from `yaml`, which the scaffold adds to
// mission-shell's dependencies, so the base run needs HEAD's install; with HEAD's package.json left in place the test
// would type-check on base (0), with the base commit's restored it is red (TS2322, 1).
const MS_YAML = '      yaml:\n        specifier: 2.9.1\n        version: 2.9.1\n';
const msManifest = (target, yaml) => {
  const pkg = JSON.parse(readFileSync(join(root, MS, 'package.json'), 'utf8'));
  pkg.exports = { ...pkg.exports, './v': target };
  if (yaml) pkg.dependencies = { ...pkg.dependencies, yaml: '2.9.1' };
  return `${JSON.stringify(pkg, null, 2)}\n`;
};
const msLockWithYaml = (lock) => {
  const anchor = '\n\n  packages/mission-ui:';
  const start = lock.indexOf('\n  packages/mission-shell:\n');
  const end = lock.indexOf(anchor, start);
  assert.ok(start > 0 && end > start, 'the lockfile has the mission-shell importer');
  return `${lock.slice(0, end)}\n${MS_YAML.slice(0, -1)}${lock.slice(end)}`;
};

test('D3: a phase that changes an exports entry, with a type test of it, is red on base', () => {
  const layout = d3Layout();
  const d = d3FlowRepo({
    ...layout,
    [`${MS}/package.json`]: msManifest('./src/v-a.ts', false),
    [`${MS}/src/v-a.ts`]: "export const v: string = 'a';\n",
    [`${MS}/src/v-b.ts`]: 'export const v: number = 1;\n',
  });
  scaffoldCommit(d, { [`${MS}/package.json`]: msManifest('./src/v-a.ts', true), 'pnpm-lock.yaml': msLockWithYaml(layout['pnpm-lock.yaml']) });
  commitFiles(d, {
    [`${MS}/test/logic/support/v.check.ts`]: "import type { Scalar } from 'yaml';\nimport { v } from '@moes-media/mission-shell/v';\n\nconst n: number = v;\nconst s: Scalar | null = null;\nvoid n;\nvoid s;\n",
  }, 'test: red');
  const rec = lastJson(redSh(d).stdout);
  assert.equal(rec.exit_code, 1, `${JSON.stringify(rec)}\n${phaseLog(d, 'red-phase.log').slice(-3000)}`);
  commitFiles(d, { [`${MS}/package.json`]: msManifest('./src/v-b.ts', true) }, 'feat: green');
  const tc = tddCheck(d);
  const rep = lastJson(tc.stdout);
  assert.equal(rep.final_tests_on_base_exit, 1, d3Report(d, tc));
  assert.match(phaseLog(d, 'check-final-tests-on-base.log'), /svelte-check: packages\/mission-shell\/test\/logic\/support\/v\.check\.ts exit 1 \(ERROR TS2322/);
  assert.equal(rep.head_exit, 0, `${JSON.stringify(rep)}\n${phaseLog(d, 'check-head.log').slice(-3000)}`);
  assert.equal(rep.status, 'pass', JSON.stringify(rep));
});

// ---- FR-016: Rust compile-red on base through tdd-check, with real fixture crates (plan D12, US5) ----
// Small crates with no registry dependency, so they build offline; each fixture repository builds into its own
// target/ (the runner's default, beside the fixture's .git), never into the shared one. The layout has every suite's
// root, because a phase that changes Cargo.toml or Cargo.lock (a shared input) selects every suite: a passing node
// and contract test, and a mission-shell stand-in whose committed stub tools report a clean svelte-check and a passing
// `logic` run (the D12 cases concern cargo; the real mission-shell tools are covered above). crates/fz has a test
// that reads crates/fz/state.txt, the stand-in for a non-overlaid binary that fails on the scaffold (#62).
// Not covered here: the refused case of a binary that exists on base. Cargo 1.98 still defines
// CARGO_BIN_EXE_<name> for a bin target with `required-features` the test build does not enable (recorded under
// "R-09" in specs/014-story-test-ts-suites/reviews/phase-4/measurements.md), so no fixture produces that error for
// an existing binary; the pure compileRed tests in story-suites.test.mjs prove the refusal.
const D12_PASS = "import { test } from 'node:test';\ntest('passes', () => {});\n";
const crateToml = (name, extra = '') => `[package]\nname = "${name}"\nversion = "0.1.0"\nedition = "2021"\n${extra}`;
const workspaceToml = (members) => `[workspace]\nmembers = [${members.map((m) => `"${m}"`).join(', ')}]\nresolver = "2"\n`;
const lockOf = (pkgs) => `# This file is automatically @generated by Cargo.\n# It is not intended for manual editing.\nversion = 4\n${[...pkgs]
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((p) => `\n[[package]]\nname = "${p.name}"\nversion = "0.1.0"\n${p.deps ? `dependencies = [\n${p.deps.map((x) => ` "${x}",\n`).join('')}]\n` : ''}`)
  .join('')}`;
const MS_STAND_IN_SC = `#!/usr/bin/env bash
echo "1797900200379 START \\"$PWD\\""
echo "1797900200381 COMPLETED 1 FILES 0 ERRORS 0 WARNINGS 0 FILES_WITH_PROBLEMS"
`;
const MS_STAND_IN_VT = `#!/usr/bin/env bash
out=""
for a in "$@"; do case "$a" in --outputFile=*) out="\${a#--outputFile=}" ;; esac; done
printf '{"numTotalTests":1,"numFailedTests":0,"numPassedTests":1,"success":true,"testResults":[{"name":"%s/test/logic/a.test.ts","status":"passed","message":"","assertionResults":[{"fullName":"a","status":"passed","failureMessages":[]}]}]}' "$PWD" > "$out"
if [ -n "\${STORY_VITEST_UNHANDLED:-}" ]; then printf '{"unhandled":[]}' > "$STORY_VITEST_UNHANDLED"; fi
`;
const MS_STAND_IN_TOOLS = [`${MS}/node_modules/.bin/svelte-check`, `${MS}/node_modules/.bin/vitest`];
const cargoLayout = (extra = {}) => ({
  'Cargo.toml': workspaceToml(['crates/fx', 'crates/fz']),
  'Cargo.lock': lockOf([{ name: 'fx' }, { name: 'fz' }]),
  'crates/fx/Cargo.toml': crateToml('fx'),
  'crates/fx/src/lib.rs': 'pub fn one() -> u32 {\n    1\n}\n',
  'crates/fz/Cargo.toml': crateToml('fz'),
  'crates/fz/src/lib.rs': 'pub fn z() {}\n',
  'crates/fz/state.txt': 'ok\n',
  'crates/fz/tests/state.rs': '#[test]\nfn state_is_ok() {\n    assert_eq!(include_str!("../state.txt"), "ok\\n");\n}\n',
  'fx-base.test.mjs': D12_PASS,
  'scripts/contract/c.test.mjs': D12_PASS,
  'src/flag.mjs': 'export const flag = () => false;\n',
  [MS_STAND_IN_TOOLS[0]]: MS_STAND_IN_SC,
  [MS_STAND_IN_TOOLS[1]]: MS_STAND_IN_VT,
  ...extra,
});
// The fixture main checkout: the layout, the story extension with the repository's story-config.yml, an op whose
// phase 1 starts at the base commit.
function d12FlowRepo(layout) {
  const d = temp('story-d12-');
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  for (const [p, text] of Object.entries({ '.gitignore': 'target/\n', ...layout })) {
    mkdirSync(dirname(join(d, p)), { recursive: true });
    writeFileSync(join(d, p), text);
  }
  for (const p of MS_STAND_IN_TOOLS) execFileSync('chmod', ['755', join(d, p)]);
  for (const p of ['.specify/scripts', '.specify/extensions/story', 'tooling/speckit/bin']) cpSync(join(root, p), join(d, p), { recursive: true });
  cpSync(join(root, 'tooling/speckit/extensions/story/story-config.yml'), join(d, '.specify/extensions/story/story-config.yml'));
  mkdirSync(join(d, 'ops/001-a/reviews/phase-1'), { recursive: true });
  writeFileSync(join(d, '.specify/feature.json'), '{"feature_directory": "ops/001-a"}\n');
  writeFileSync(join(d, 'ops/001-a/tasks.md'), '# Tasks\n');
  writeFileSync(join(d, 'ops/001-a/plan.md'), '# Plan\n');
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'fixture and story extension');
  writeFileSync(join(d, 'ops/001-a/reviews/phase-1/base.sha'), `${git(d, 'rev-parse', 'HEAD').trim()}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: phase 1 base');
  return d;
}
// One phase: an optional scaffold commit (scaffold.sha), the red commit (recorded in red-commits), the green commit;
// then tdd-check. Returns {d, rep, why} where `why` is the report and the base and scaffold logs for a failure.
function d12Phase({ layout = {}, scaffold = null, red, green }) {
  const d = d12FlowRepo(cargoLayout(layout));
  if (scaffold) scaffoldCommit(d, scaffold);
  commitFiles(d, red, 'test: red');
  writeFileSync(join(d, 'ops/001-a/reviews/phase-1/red-commits'), `phase ${git(d, 'rev-parse', 'HEAD').trim()}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: red commit');
  commitFiles(d, green, 'feat: green');
  const tc = tddCheck(d);
  const rep = lastJson(tc.stdout);
  const why = `${JSON.stringify(rep)}\n--- base ---\n${phaseLog(d, 'check-final-tests-on-base.log').slice(-2500)}\n--- scaffold ---\n${phaseLog(d, 'check-final-tests-on-scaffold.log').slice(-1500)}\n--- head ---\n${phaseLog(d, 'check-head.log').slice(-1000)}`;
  return { d, rep, why };
}
const counted1 = ({ rep, why }, reason, files) => {
  assert.equal(rep.final_tests_on_base_exit, 2, why);
  assert.equal(rep.final_tests_on_base_counted, 1, why);
  assert.match(rep.final_tests_on_base_reason ?? '', reason, why);
  for (const f of files) assert.ok(rep.final_tests_on_base_reason.includes(f), why);
  assert.equal(rep.head_exit, 0, why);
  assert.equal(rep.status, 'pass', why);
};
const counted2 = ({ rep, why }, reason) => {
  assert.equal(rep.final_tests_on_base_exit, 2, why);
  assert.equal(rep.final_tests_on_base_counted, 2, why);
  assert.match(rep.final_tests_on_base_reason ?? '', reason, why);
  assert.equal(rep.status, 'fail', why);
};
const TWO_TEST = 'crates/fx/tests/two.rs';
const TWO_RED = { [TWO_TEST]: '#[test]\nfn two_is_two() {\n    assert_eq!(fx::two(), 2);\n}\n' };
const LIB_WITH_TWO = (n) => ({ 'crates/fx/src/lib.rs': `pub fn one() -> u32 {\n    1\n}\n\npub fn two() -> u32 {\n    ${n}\n}\n` });

test('D12 fixture: unresolved items (E0425) in an overlaid test, its binary red on the scaffold, count 1 and pass (US5-1)', () => {
  const r = d12Phase({ scaffold: LIB_WITH_TWO(0), red: TWO_RED, green: LIB_WITH_TWO(2) });
  counted1(r, /^rust compile-red: unresolved items in overlaid tests/, ['E0425', TWO_TEST]);
  assert.match(phaseLog(r.d, 'check-final-tests-on-base.log'), /story-test: cargo: .*(unusable|build error)/, r.why);
});

test('D12 fixture: a syntax error in the overlaid test stays 2 (US5-2)', () => {
  const r = d12Phase({ scaffold: LIB_WITH_TWO(0), red: { [TWO_TEST]: '#[test]\nfn two_is_two() {\n    assert_eq!(fx::two(), 2) let x = 1;\n}\n' }, green: LIB_WITH_TWO(2) });
  counted2(r, /without a code|unattributed/);
});

test('D12 fixture: a type mismatch (E0308) in the overlaid test stays 2 (US5-3)', () => {
  const label = (ty, body) => ({ 'crates/fx/src/lib.rs': `pub fn one() -> u32 {\n    1\n}\n\npub fn label() -> ${ty} {\n    ${body}\n}\n` });
  const r = d12Phase({
    layout: label('u32', '0'),
    scaffold: label('String', 'String::new()'),
    red: { 'crates/fx/tests/label.rs': '#[test]\nfn label_is_fx() {\n    let s: String = fx::label();\n    assert_eq!(s, "fx");\n}\n' },
    green: label('String', 'String::from("fx")'),
  });
  counted2(r, /E0308/);
});

test('D12 fixture: an unresolved item located in src/ stays 2, naming the file (US5-4)', () => {
  const snippet = (body) => ({ 'crates/fx/src/snippet.rs': body });
  const r = d12Phase({
    layout: snippet('pub fn snippet() -> u32 {\n    missing()\n}\n'),
    scaffold: snippet('pub fn snippet() -> u32 {\n    missing()\n}\n\nfn missing() -> u32 {\n    0\n}\n'),
    red: { 'crates/fx/tests/snippet.rs': '#[path = "../src/snippet.rs"]\nmod snippet;\n\n#[test]\nfn snippet_is_three() {\n    assert_eq!(snippet::snippet(), 3);\n}\n' },
    green: snippet('pub fn snippet() -> u32 {\n    missing()\n}\n\nfn missing() -> u32 {\n    3\n}\n'),
  });
  counted2(r, /crates\/fx\/src\/snippet\.rs/);
});

test('D12 fixture: an accepted-shaped compile-red without a scaffold stays 2 (US5-5)', () => {
  const r = d12Phase({ red: TWO_RED, green: LIB_WITH_TWO(2) });
  counted2(r, /scaffold/);
});

test('D12 fixture: a crate added in the scaffold and used by the final test (E0432/E0433 on base) counts 1 (O2)', () => {
  const fy = (n) => ({ 'crates/fy/src/lib.rs': `pub fn why() -> u32 {\n    ${n}\n}\n` });
  const r = d12Phase({
    scaffold: {
      'crates/fx/Cargo.toml': crateToml('fx', '\n[dependencies]\nfy = { path = "../fy" }\n'),
      'crates/fy/Cargo.toml': crateToml('fy'),
      'Cargo.lock': lockOf([{ name: 'fx', deps: ['fy'] }, { name: 'fy' }, { name: 'fz' }]),
      ...fy(0),
    },
    red: { 'crates/fx/tests/why.rs': 'use fy::why;\n\n#[test]\nfn why_is_42() {\n    assert_eq!(why(), 42);\n}\n' },
    green: fy(42),
  });
  counted1(r, /^rust compile-red: unresolved items in overlaid tests/, ['crates/fx/tests/why.rs']);
  assert.match(r.rep.final_tests_on_base_reason, /E043[23]/, r.why);
});

test('D12 fixture: CARGO_BIN_EXE_<name> of a binary the scaffold adds counts 1 (amendment 4, US5-7)', () => {
  const fxbin = (n) => ({ 'crates/fx/src/bin/fxbin.rs': `fn main() {\n    println!("${n}");\n}\n` });
  const r = d12Phase({
    scaffold: fxbin(0),
    red: { 'crates/fx/tests/fxbin.rs': '#[test]\nfn fxbin_prints_42() {\n    let out = std::process::Command::new(env!("CARGO_BIN_EXE_fxbin")).output().unwrap();\n    assert_eq!(String::from_utf8_lossy(&out.stdout).trim(), "42");\n}\n' },
    green: fxbin(42),
  });
  counted1(r, /^rust compile-red: unresolved items in overlaid tests/, ['fxbin', 'crates/fx/tests/fxbin.rs']);
});

test('D12 fixture: Rust final tests green on the scaffold next to a red *.test.mjs stay 2 (PLAN-FRESH-2-004 b, US5-9)', () => {
  const r = d12Phase({
    scaffold: LIB_WITH_TWO(2),
    red: { ...TWO_RED, 'flag.test.mjs': "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\nimport { flag } from './src/flag.mjs';\n\ntest('flag is set', () => {\n  assert.equal(flag(), true);\n});\n" },
    green: { 'src/flag.mjs': 'export const flag = () => true;\n' },
  });
  assert.equal(r.rep.final_tests_on_scaffold_exit, 1, r.why);
  counted2(r, /scaffold/);
});

test('D12 fixture: a scaffold on which the overlaid binary passes and only another crate\'s test fails stays 2 (PLAN-FRESH-2-004 b, US5-10)', () => {
  const r = d12Phase({
    scaffold: { ...LIB_WITH_TWO(2), 'crates/fz/state.txt': 'bad\n' },
    red: TWO_RED,
    green: { 'crates/fz/state.txt': 'ok\n' },
  });
  assert.equal(r.rep.final_tests_on_scaffold_exit, 1, r.why);
  counted2(r, /crates\/fx\/tests\/two\.rs/);
});

const FNEW_TEST = 'crates/fnew/tests/value.rs';
const FNEW = (n) => ({
  'Cargo.toml': workspaceToml(['crates/fnew', 'crates/fx', 'crates/fz']),
  'Cargo.lock': lockOf([{ name: 'fnew' }, { name: 'fx' }, { name: 'fz' }]),
  'crates/fnew/Cargo.toml': crateToml('fnew'),
  'crates/fnew/src/lib.rs': `pub fn value() -> u32 {\n    ${n}\n}\n`,
});
const FNEW_RED = { [FNEW_TEST]: '#[test]\nfn value_is_seven() {\n    assert_eq!(fnew::value(), 7);\n}\n' };

test('D12 fixture: the tests of a crate the phase adds, red on the scaffold, are 2 on base naming the file and count 1 (amendment 5, US5-11)', () => {
  const r = d12Phase({ scaffold: FNEW(0), red: FNEW_RED, green: { 'crates/fnew/src/lib.rs': 'pub fn value() -> u32 {\n    7\n}\n' } });
  assert.match(phaseLog(r.d, 'check-final-tests-on-base.log'), /story-test: cargo: crates\/fnew\/tests\/value\.rs: not in a workspace member package; its tests did not run/, r.why);
  counted1(r, /^rust new package: overlaid tests of a package the phase adds/, [FNEW_TEST]);
});

test('D12 fixture: the tests of a crate the phase adds that pass on the scaffold stay 2, naming the file (amendment 5, US5-12)', () => {
  const r = d12Phase({ scaffold: FNEW(7), red: FNEW_RED, green: { 'crates/fnew/src/lib.rs': 'pub fn value() -> u32 {\n    3 + 4\n}\n' } });
  counted2(r, /crates\/fnew\/tests\/value\.rs/);
});

test('D12 fixture: the tests of a crate the phase adds with no scaffold stay 2, naming the file (amendment 5, US5-12)', () => {
  const r = d12Phase({ red: FNEW_RED, green: FNEW(7) });
  counted2(r, /crates\/fnew\/tests\/value\.rs/);
});

// ---- FR-018 with real tools (plan D14 "Tests"; US6, SC-005 FR-018 rows; operator scope amendments 2 (ii) and 3, O3, O5)
// One phase per case in a fixture main checkout: an optional scaffold commit (scaffold.sha), the red commit (recorded in
// red-commits), the green commit; then tdd-check. Node cases use a node-only layout; mission-shell cases the real
// mission-shell layout with svelte-check and vitest installed offline by the setup step.
function d14Phase(d, { scaffold = null, red, green }) {
  if (scaffold) scaffoldCommit(d, scaffold);
  commitFiles(d, red, 'test: red');
  writeFileSync(join(d, 'ops/001-a/reviews/phase-1/red-commits'), `phase ${git(d, 'rev-parse', 'HEAD').trim()}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: red commit');
  commitFiles(d, green, 'feat: green');
  const tc = tddCheck(d);
  const rep = lastJson(tc.stdout);
  const why = `${JSON.stringify(rep)}\n--- base ---\n${phaseLog(d, 'check-final-tests-on-base.log').slice(-2500)}\n--- scaffold ---\n${phaseLog(d, 'check-final-tests-on-scaffold.log').slice(-1500)}\n--- head ---\n${phaseLog(d, 'check-head.log').slice(-1000)}`;
  const text = existsSync(join(d, 'ops/001-a/reviews/phase-1/tdd-check.json')) ? readFileSync(join(d, 'ops/001-a/reviews/phase-1/tdd-check.json'), 'utf8') : '';
  assert.equal(text.includes(d), false, `tdd-check.json holds the fixture path: ${defang(text)}`);
  return { d, rep, why };
}

// Node (the node suite; contract follows the same per-file entries).
const NODE_NEW_T = 'test/new.test.mjs';
const valueModule = (n) => `export const value = () => ${n};\n`;
const nodeValueTest = (from) => `import assert from 'node:assert/strict';\nimport { test } from 'node:test';\nimport { value } from '${from}';\n\ntest('value is seven', () => {\n  assert.equal(value(), 7);\n});\n`;
// d12FlowRepo installs the mission-shell stand-in tools, so the layout carries them (mission-shell is not selected).
const nodeD14 = (extra = {}) => d12FlowRepo({ 'base.test.mjs': D12_PASS, [MS_STAND_IN_TOOLS[0]]: MS_STAND_IN_SC, [MS_STAND_IN_TOOLS[1]]: MS_STAND_IN_VT, ...extra });

test('D14 fixture: a Node test importing a relative module the scaffold adds counts 1 on base and passes (US6-1)', () => {
  const r = d14Phase(nodeD14(), { scaffold: { 'lib/new.mjs': valueModule(0) }, red: { [NODE_NEW_T]: nodeValueTest('../lib/new.mjs') }, green: { 'lib/new.mjs': valueModule(7) } });
  counted1(r, /^missing relative module in overlaid tests/, [NODE_NEW_T, '../lib/new.mjs']);
  assert.match(phaseLog(r.d, 'check-final-tests-on-base.log'), /story-test: node: test\/new\.test\.mjs exit 2/, r.why);
});

test('D14 fixture: a Node test importing a bare package that is not installed stays 2 (US6-2)', () => {
  const red = { [NODE_NEW_T]: "import absent from 'story-fixture-absent-pkg';\nimport assert from 'node:assert/strict';\nimport { test } from 'node:test';\n\ntest('absent', () => {\n  assert.ok(absent);\n});\n" };
  const r = d14Phase(nodeD14(), { scaffold: { 'lib/new.mjs': valueModule(0) }, red, green: { 'lib/new.mjs': valueModule(7) } });
  counted2(r, /skipped|missing-package/);
});

test('D14 fixture: a Node miss raised for an import in a source file stays 2, naming the source file (US6-3)', () => {
  const r = d14Phase(nodeD14({ 'src/use.mjs': "import { value } from './new.mjs';\n\nexport const use = () => value();\n" }), {
    scaffold: { 'src/new.mjs': valueModule(0) },
    red: { [NODE_NEW_T]: "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\nimport { use } from '../src/use.mjs';\n\ntest('use is seven', () => {\n  assert.equal(use(), 7);\n});\n" },
    green: { 'src/new.mjs': valueModule(7) },
  });
  counted2(r, /src\/use\.mjs/);
});

test('D14 fixture: a Node miss of a module HEAD does not have either stays 2 (US6-4)', () => {
  const r = d14Phase(nodeD14(), { scaffold: { 'lib/new.mjs': valueModule(0) }, red: { [NODE_NEW_T]: nodeValueTest('../lib/absent.mjs') }, green: { 'lib/new.mjs': valueModule(7) } });
  counted2(r, /HEAD/);
});

test('D14 fixture: a Node miss without a scaffold stays 2 (US6-5)', () => {
  const r = d14Phase(nodeD14(), { red: { [NODE_NEW_T]: nodeValueTest('../lib/new.mjs') }, green: { 'lib/new.mjs': valueModule(7) } });
  // FR-018's own refusal, naming the file (countBase alone would only say that no rule counts without a scaffold).
  counted2(r, /node: no scaffold\.sha.*test\/new\.test\.mjs/);
});

test('D14 fixture: a Node miss raised in a child process the test starts stays 2 (US6-6)', () => {
  const r = d14Phase(nodeD14(), {
    scaffold: { 'lib/new.mjs': valueModule(0) },
    red: {
      'gates/plants/child.mjs': "import { value } from '../../lib/new.mjs';\n\nprocess.stdout.write(String(value()));\n",
      [NODE_NEW_T]: "import assert from 'node:assert/strict';\nimport { spawnSync } from 'node:child_process';\nimport { test } from 'node:test';\n\ntest('the child prints seven', () => {\n  const r = spawnSync(process.execPath, ['gates/plants/child.mjs'], { encoding: 'utf8' });\n  process.stdout.write(r.stderr);\n  assert.equal(r.stdout, '7');\n});\n",
    },
    green: { 'lib/new.mjs': valueModule(7) },
  });
  counted2(r, /child process/);
});

// O5 (analysis U4): an accepted cargo compile-red and an accepted Node import error in the same base run.
test('D14 fixture: an accepted cargo compile-red next to an accepted Node import error counts 1 with both reasons (O5 a)', () => {
  const r = d12Phase({
    scaffold: { ...LIB_WITH_TWO(0), 'src/new.mjs': valueModule(0) },
    red: { ...TWO_RED, 'new.test.mjs': nodeValueTest('./src/new.mjs') },
    green: { ...LIB_WITH_TWO(2), 'src/new.mjs': valueModule(7) },
  });
  counted1(r, /rust compile-red: unresolved items in overlaid tests/, [TWO_TEST, 'new.test.mjs']);
  assert.match(r.rep.final_tests_on_base_reason, /missing relative module in overlaid tests/, r.why);
});

// mission-shell: vitest `logic` and svelte-check TS2307 (O3 a).
function msD14Repo(extra = {}) {
  const d = repo({ ...msLayout(), ...extra }, 'story-d14ms-');
  for (const p of ['.specify/scripts', '.specify/extensions/story', 'tooling/speckit/bin']) cpSync(join(root, p), join(d, p), { recursive: true });
  cpSync(join(root, 'tooling/speckit/extensions/story/story-config.yml'), join(d, '.specify/extensions/story/story-config.yml'));
  mkdirSync(join(d, 'ops/001-a/reviews/phase-1'), { recursive: true });
  writeFileSync(join(d, '.specify/feature.json'), '{"feature_directory": "ops/001-a"}\n');
  writeFileSync(join(d, 'ops/001-a/tasks.md'), '# Tasks\n');
  writeFileSync(join(d, 'ops/001-a/plan.md'), '# Plan\n');
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'story extension');
  writeFileSync(join(d, 'ops/001-a/reviews/phase-1/base.sha'), `${git(d, 'rev-parse', 'HEAD').trim()}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: phase 1 base');
  return d;
}
const LOGIC_NEW_T = `${MS}/test/logic/new.test.ts`;
const NEW_TS = `${MS}/src/core/new.ts`;
const newTs = (n) => `export function value(): number {\n  return ${n};\n}\n`;
const logicValueTest = (from) => `import { expect, it } from 'vitest';\nimport { value } from '${from}';\n\nit('value is seven', () => {\n  expect(value()).toBe(7);\n});\n`;

test('D14 fixture: a logic test importing an extensionless module the scaffold adds, red at runtime only there, counts 1: logic and svelte-check accepted (US6-7)', () => {
  const r = d14Phase(msD14Repo(), { scaffold: { [NEW_TS]: newTs(0) }, red: { [LOGIC_NEW_T]: logicValueTest('../../src/core/new') }, green: { [NEW_TS]: newTs(7) } });
  counted1(r, /^missing relative module in overlaid tests/, [LOGIC_NEW_T, '../../src/core/new']);
  assert.match(r.rep.final_tests_on_base_reason, /logic/, r.why);
  assert.match(r.rep.final_tests_on_base_reason, /svelte_check/, r.why);
  assert.match(phaseLog(r.d, 'check-final-tests-on-base.log'), /svelte-check: packages\/mission-shell\/test\/logic\/new\.test\.ts exit 2 .*TS2307/, r.why);
  // svelte-check is accepted through the file's failed vitest assertion: no diagnostic for it on the scaffold.
  const scaffoldLog = phaseLog(r.d, 'check-final-tests-on-scaffold.log');
  assert.match(scaffoldLog, /story-test: mission-shell: svelte-check: exit 0/, r.why);
  assert.match(scaffoldLog, /logic: packages\/mission-shell\/test\/logic\/new\.test\.ts exit 1/, r.why);
});

// The type-only file is a helper under test/logic/support/ (no vitest project includes it), so svelte-check is its only
// evidence: at test/types/*.test.ts it would also select mission-shell `unit` (specs/032 plan D3 rule 2), which this
// layout cannot start while #203 is open.
test('D14 fixture: a type-only test helper importing ./x.js counts 1 through svelte-check alone (the .js to .ts candidate, US6-9)', () => {
  const TT = `${MS}/test/logic/support/label.check.ts`;
  const label = (type, value) => ({ [`${MS}/src/core/label.ts`]: `export const label: ${type} = ${value};\n` });
  const r = d14Phase(msD14Repo(), {
    scaffold: label('number', '0'),
    red: { [TT]: "import { label } from '../../../src/core/label.js';\n\nconst text: string = label;\nvoid text;\n" },
    green: label('string', "'seven'"),
  });
  counted1(r, /^missing relative module in overlaid tests/, [TT, '../../../src/core/label.js']);
  assert.match(r.rep.final_tests_on_base_reason, /svelte_check/, r.why);
});

for (const [name, opts, reason] of [
  ['a bare package that is not installed', { scaffold: { [NEW_TS]: newTs(0) }, red: { [LOGIC_NEW_T]: "import absent from 'story-fixture-absent-pkg';\nimport { expect, it } from 'vitest';\n\nit('absent', () => {\n  expect(absent).toBeTruthy();\n});\n" } }, /missing-package/],
  ['an error from a source file', { layout: { [`${MS}/src/core/use.ts`]: "import { value } from './new';\n\nexport const use = (): number => value();\n" }, scaffold: { [NEW_TS]: newTs(0) }, red: { [LOGIC_NEW_T]: "import { expect, it } from 'vitest';\nimport { use } from '../../src/core/use';\n\nit('use is seven', () => {\n  expect(use()).toBe(7);\n});\n" } }, /src\/core\/use\.ts/],
  ['an extensionless specifier with no candidate at HEAD', { scaffold: { [NEW_TS]: newTs(0) }, red: { [LOGIC_NEW_T]: logicValueTest('../../src/core/none') } }, /HEAD/],
  ['no scaffold', { red: { [LOGIC_NEW_T]: logicValueTest('../../src/core/new') } }, /mission-shell logic: no scaffold\.sha.*test\/logic\/new\.test\.ts/],
  ['an unhandled rejection in another logic test file', {
    scaffold: { [NEW_TS]: newTs(0) },
    red: { [LOGIC_NEW_T]: logicValueTest('../../src/core/new'), [`${MS}/test/logic/late.test.ts`]: "import { expect, it } from 'vitest';\n\nit('rejects late', () => {\n  void Promise.reject(new Error('story-unhandled'));\n  expect(1).toBe(1);\n});\n" },
  }, /unhandled/],
]) {
  test(`D14 fixture: a logic import error with ${name} stays 2 (US6-7)`, () => {
    const r = d14Phase(msD14Repo(opts.layout), { scaffold: opts.scaffold ?? null, red: opts.red, green: { [NEW_TS]: newTs(7) } });
    counted2(r, reason);
  });
}

for (const [name, opts, reason] of [
  ['a bare package', { red: { [`${MS}/test/types/absent.test.ts`]: "import absent from 'story-fixture-absent-pkg';\n\nconst n: number = absent;\nvoid n;\n" } }, /missing-package/],
  ['the diagnostic located in a source file', { layout: { [`${MS}/src/core/use.ts`]: "import { value } from './new';\n\nexport const use = (): number => value();\n" }, red: { [`${MS}/test/types/use.test.ts`]: "import { use } from '../../src/core/use';\n\nconst text: string = use();\nvoid text;\n" } }, /src\/core\/use\.ts/],
  ['a module missing at HEAD (no candidate exists)', { red: { [`${MS}/test/types/none.test.ts`]: "import { value } from '../../src/core/none.js';\n\nconst text: string = value();\nvoid text;\n" } }, /HEAD/],
  ['no scaffold', { noScaffold: true, red: { [`${MS}/test/types/new.test.ts`]: "import { value } from '../../src/core/new.js';\n\nconst text: string = value();\nvoid text;\n" } }, /mission-shell svelte_check: no scaffold\.sha.*test\/types\/new\.test\.ts/],
]) {
  test(`D14 fixture: svelte-check TS2307 with ${name} stays 2 (US6-9)`, () => {
    const r = d14Phase(msD14Repo(opts.layout), { scaffold: opts.noScaffold ? null : { [NEW_TS]: newTs(0) }, red: opts.red, green: { [NEW_TS]: newTs(7) } });
    counted2(r, reason);
  });
}

// ---- FR-018 on base for the gate self-tests through a whole tdd-check (specs/032 FR-018, plan D7, D11; T034) ----
// The gates-selftest fixture as a phase: the base has gates/vitest.config.ts and no rule; the scaffold commit adds the
// fixture's rule module with no behaviour (scaffold.sh records it), the red commit adds its self-test, the green commit
// implements the rule. On base the overlaid self-test cannot load ./rules/clamp.mjs: raw exit 2 in the node suite's
// gates tool, which FR-018 counts as 1 under node.gates, so tdd-check passes.
function gatesFlowRepo() {
  const layout = gatesLayout();
  delete layout['gates/rules/clamp.mjs'];
  delete layout[SELFTEST];
  const d = repo(layout, 'story-gatesflow-');
  for (const p of ['.specify/scripts', '.specify/extensions/story', 'tooling/speckit/bin']) cpSync(join(root, p), join(d, p), { recursive: true });
  cpSync(join(root, 'tooling/speckit/extensions/story/story-config.yml'), join(d, '.specify/extensions/story/story-config.yml'));
  mkdirSync(join(d, 'ops/001-a'), { recursive: true });
  writeFileSync(join(d, '.specify/feature.json'), '{"feature_directory": "ops/001-a"}\n');
  writeFileSync(join(d, 'ops/001-a/tasks.md'), '# Tasks\n');
  writeFileSync(join(d, 'ops/001-a/plan.md'), '# Plan\n');
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'story extension');
  const base = git(d, 'rev-parse', 'HEAD').trim();
  mkdirSync(join(d, 'ops/001-a/reviews/phase-1'), { recursive: true });
  writeFileSync(join(d, 'ops/001-a/reviews/phase-1/base.sha'), `${base}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: phase 1 base');
  return d;
}

test('flow (FR-018, D7): node gates: a red self-test importing a rule module the scaffold adds counts as red on base, and tdd-check passes', () => {
  const d = gatesFlowRepo();
  commitFiles(d, { 'gates/rules/clamp.mjs': readFileSync(join(GATES_FIXTURE, 'rules/clamp.mjs'), 'utf8') }, 'chore: scaffold');
  const sc = spawnSync('bash', ['.specify/extensions/story/scripts/scaffold.sh', '1'], { cwd: d, encoding: 'utf8', env: storyEnv() });
  assert.equal(lastJson(sc.stdout).recorded, true, defang(sc.stdout + sc.stderr).slice(-2000));
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: scaffold record');
  commitFiles(d, { [SELFTEST]: readFileSync(join(GATES_FIXTURE, 'clamp.selftest.ts'), 'utf8') }, 'test: red');
  const rr = redSh(d);
  const rec = lastJson(rr.stdout);
  assert.equal(rec.exit_code, 1, `${JSON.stringify(rec)}\n${phaseLog(d, 'red-phase.log').slice(-4000)}`);
  assert.equal(rec.recorded, true);
  assert.match(phaseLog(d, 'red-phase.log'), /node: gates: gates\/clamp\.selftest\.ts exit 1/);
  commitFiles(d, GATE_GREEN, 'feat: green');
  const tc = tddCheck(d);
  const rep = lastJson(tc.stdout);
  const baseLog = phaseLog(d, 'check-final-tests-on-base.log');
  assert.equal(rep.final_tests_on_base_exit, 2, `${JSON.stringify(rep)}\n${baseLog.slice(-4000)}`);
  assert.equal(rep.final_tests_on_base_counted, 1, `${JSON.stringify(rep)}\n${baseLog.slice(-4000)}`);
  assert.match(rep.final_tests_on_base_reason ?? '', /missing relative module in overlaid tests/);
  assert.ok(String(rep.final_tests_on_base_reason).includes(`node gates: ${SELFTEST}`), rep.final_tests_on_base_reason);
  assert.equal(rep.status, 'pass', `${JSON.stringify(rep)}\n${phaseLog(d, 'check-head.log').slice(-3000)}`);
  assert.equal(rep.head_exit, 0);
});

// ---- FR-017 (#194): a workspace-package deep import on base, one whole tdd-check run (specs/032 plan D8, US7; T040) ----
// tooling/speckit/test/fixtures/workspace-deep holds a pnpm workspace in stages, each file named as its path in the
// fixture repository plus `.in` (so this repository's own tools never read it as a manifest, a lockfile or a test):
// base/ (a root that depends on the workspace member @fx/lib, packages/lib with its manifest and no src/value.mjs),
// scaffold/ (src/value.mjs whose value() gives 0), red/ (test/deep.test.mjs, which imports @fx/lib/src/value.mjs by
// its deep path and expects 7) and green/ (value() gives 7). On base the package is installed and the deep target is
// absent, so the test file's own import fails with ERR_MODULE_NOT_FOUND: FR-017 counts it as red.
const WS_FIXTURE = join(root, 'tooling/speckit/test/fixtures/workspace-deep');
function wsStage(stage) {
  const dir = join(WS_FIXTURE, stage);
  const files = {};
  for (const p of readdirSync(dir, { recursive: true }).map(String).filter((x) => statSync(join(dir, x)).isFile())) {
    assert.ok(p.endsWith('.in'), `fixture file without .in: ${stage}/${p}`);
    files[p.slice(0, -'.in'.length)] = readFileSync(join(dir, p), 'utf8');
  }
  return files;
}
function wsFlowRepo() {
  // The main checkout's pnpm, as the other fixture roots name it (story-setup.sh then installs with it).
  const files = wsStage('base');
  files['package.json'] = `${JSON.stringify({ ...JSON.parse(files['package.json']), packageManager: `pnpm@${PNPM}` }, null, 2)}\n`;
  const d = repo({ ...files, '.gitignore': 'node_modules/\n' }, 'story-wsdeep-');
  for (const p of ['.specify/scripts', '.specify/extensions/story', 'tooling/speckit/bin']) cpSync(join(root, p), join(d, p), { recursive: true });
  cpSync(join(root, 'tooling/speckit/extensions/story/story-config.yml'), join(d, '.specify/extensions/story/story-config.yml'));
  mkdirSync(join(d, 'ops/001-a'), { recursive: true });
  writeFileSync(join(d, '.specify/feature.json'), '{"feature_directory": "ops/001-a"}\n');
  writeFileSync(join(d, 'ops/001-a/tasks.md'), '# Tasks\n');
  writeFileSync(join(d, 'ops/001-a/plan.md'), '# Plan\n');
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'story extension');
  mkdirSync(join(d, 'ops/001-a/reviews/phase-1'), { recursive: true });
  writeFileSync(join(d, 'ops/001-a/reviews/phase-1/base.sha'), `${git(d, 'rev-parse', 'HEAD').trim()}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: phase 1 base');
  return d;
}

test('flow (FR-017, D8): node: a red test importing a workspace member by a deep path the scaffold adds counts as red on base (workspace-deep), and tdd-check passes', () => {
  const d = wsFlowRepo();
  commitFiles(d, wsStage('scaffold'), 'chore: scaffold');
  const sc = spawnSync('bash', ['.specify/extensions/story/scripts/scaffold.sh', '1'], { cwd: d, encoding: 'utf8', env: storyEnv() });
  assert.equal(lastJson(sc.stdout).recorded, true, defang(sc.stdout + sc.stderr).slice(-2000));
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: scaffold record');
  commitFiles(d, wsStage('red'), 'test: red');
  const rec = lastJson(redSh(d).stdout);
  assert.equal(rec.exit_code, 1, `${JSON.stringify(rec)}\n${phaseLog(d, 'red-phase.log').slice(-4000)}`);
  assert.equal(rec.recorded, true);
  commitFiles(d, wsStage('green'), 'feat: green');
  const tc = tddCheck(d);
  const rep = lastJson(tc.stdout);
  const baseLog = phaseLog(d, 'check-final-tests-on-base.log');
  assert.equal(rep.final_tests_on_base_exit, 2, `${JSON.stringify(rep)}\n${baseLog.slice(-4000)}`);
  assert.equal(rep.final_tests_on_base_counted, 1, `${JSON.stringify(rep)}\n${baseLog.slice(-4000)}`);
  assert.match(rep.final_tests_on_base_reason ?? '', /workspace-deep/);
  assert.ok(String(rep.final_tests_on_base_reason).includes('test/deep.test.mjs imports @fx/lib/src/value.mjs'), rep.final_tests_on_base_reason);
  assert.equal(rep.final_tests_on_scaffold_exit, 1, JSON.stringify(rep));
  assert.equal(rep.status, 'pass', `${JSON.stringify(rep)}\n${phaseLog(d, 'check-head.log').slice(-3000)}`);
  assert.equal(rep.head_exit, 0);
  assert.equal(readFileSync(join(d, 'ops/001-a/reviews/phase-1/tdd-check.json'), 'utf8').includes(d), false, 'tdd-check.json holds the fixture path');
});
