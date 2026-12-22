// Fixtures with real tools (pnpm, node, git): the setup step (plan D2, FR-006), missing packages in the Node suite,
// including in child processes (D6, FR-007), and the mission-shell suite with real svelte-check and vitest in a
// mission-shell layout, alone and through red.sh and tdd-check (D5, US1, SC-001, SC-005). Needs the warm pnpm store,
// so it is in test:story-flow (D13).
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

// ---- the mission-shell suite with real tools (plan D5, US1, SC-005) ----
// A scratch repository with the mission-shell layout: the repository's root manifests, lockfile and workspace file,
// every lockfile importer's package.json (so the frozen offline install of story-setup.sh links the real
// svelte-check and vitest from the store), mission-shell's own tsconfig, svelte and vitest configs and setup files,
// and a small source tree with one passing logic test. Output and result text are matched after defanging, so a
// failure here never prints a phrase the runner that runs this file reads as a missing package or a module error.
const MS = 'packages/mission-shell';
const SVELTE_ONLY_LINE = 'covered by svelte-check only; runtime assertions did not run (unit project dormant, #69)';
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

test('mission-shell: a unit-project test file with a runtime-only failure is exit 0, and the log says it did not run (SC-005)', () => {
  const file = `${MS}/test/unit.test.ts`;
  const { r, out, result } = msCase({
    [file]: "import { expect, it } from 'vitest';\nimport { add } from '../src/core/math';\n\nit('fails only at run time', () => {\n  expect(add(1, 2)).toBe(4);\n});\n",
  }, { STORY_TEST_SVELTE_ONLY: file });
  assert.equal(r.status, 0, out.slice(-4000));
  assert.equal(msTools(result)?.svelte_check?.exit, 0);
  assert.ok(r.stdout.split('\n').includes(`story-test: mission-shell: ${file}: ${SVELTE_ONLY_LINE}`), out.slice(-4000));
});

test('mission-shell: an unchanged green layout is exit 0', () => {
  const { r, out, result } = msCase({});
  assert.equal(r.status, 0, out.slice(-4000));
  assert.equal(result?.suites?.['mission-shell']?.exit, 0);
  assert.match(out, /story-test: mission-shell: exit 0/);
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
  ['a type test whose only red evidence is svelte-check (a missing export, 2305)', {
    [`${MS}/test/sub.test.ts`]: "import { sub } from '../src/core/math';\n\nconst n: number = sub(3, 1);\nvoid n;\n",
  }, /svelte-check: packages\/mission-shell\/test\/sub\.test\.ts exit 1/],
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
    [`${MS}/test/support/range.ts`]: "import type { Range } from '../../src/core/math';\n\nexport const unit: Range = { lo: 0, hi: 1 };\n",
    [`${MS}/test/range.test.ts`]: "import { unit } from './support/range';\n\nconst width: number = unit.hi - unit.lo;\nvoid width;\n",
  }, 'test: red with a helper');
  const rr = redSh(d);
  const rec = lastJson(rr.stdout);
  assert.equal(rec.tests_only, true, JSON.stringify(rec));
  assert.equal(rec.exit_code, 1, `${JSON.stringify(rec)}\n${phaseLog(d, 'red-phase.log').slice(-4000)}`);
  assert.equal(rec.recorded, true);
  assert.match(phaseLog(d, 'red-phase.log'), /svelte-check: packages\/mission-shell\/test\/support\/range\.ts exit 1/);
});

// ---- D3: base and scaffold runs install with HEAD's dependencies and test with the run commit's manifests ----
// A fixture main checkout with every suite's root (a shared input such as pnpm-lock.yaml selects all four suites,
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
    [`${MS}/test/v.test.ts`]: "import type { Scalar } from 'yaml';\nimport { v } from '@moes-media/mission-shell/v';\n\nconst n: number = v;\nconst s: Scalar | null = null;\nvoid n;\nvoid s;\n",
  }, 'test: red');
  const rec = lastJson(redSh(d).stdout);
  assert.equal(rec.exit_code, 1, `${JSON.stringify(rec)}\n${phaseLog(d, 'red-phase.log').slice(-3000)}`);
  commitFiles(d, { [`${MS}/package.json`]: msManifest('./src/v-b.ts', true) }, 'feat: green');
  const tc = tddCheck(d);
  const rep = lastJson(tc.stdout);
  assert.equal(rep.final_tests_on_base_exit, 1, d3Report(d, tc));
  assert.match(phaseLog(d, 'check-final-tests-on-base.log'), /svelte-check: packages\/mission-shell\/test\/v\.test\.ts exit 1 \(ERROR TS2322/);
  assert.equal(rep.head_exit, 0, `${JSON.stringify(rep)}\n${phaseLog(d, 'check-head.log').slice(-3000)}`);
  assert.equal(rep.status, 'pass', JSON.stringify(rep));
});
