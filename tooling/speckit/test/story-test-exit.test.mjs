// The runner's guards that need no workspace (plan D1, D6; contracts/exit-mapping.md "Before any suite"): the
// test-only file filter, STORY_TEST_ONLY against the required suites, logged overrides, the caller's Node preload,
// the configured commands' STORY_TOOLING fallback, an empty run set or a suite with no files (2), the hook's record
// format and its URL, and the spawn guard that keeps the missing-package hook in every node child of a test. Fixture repositories hold plain node:test files only, so this file runs in the hygiene gate
// (test:scripts, D13).
// Run: node --test tooling/speckit/test/story-test-exit.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { storyEnv } from './lib/story-env.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const BIN = join(root, 'tooling/speckit/bin');
const RUNNER = join(BIN, 'story-test.sh');
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

const temp = (prefix) => {
  const d = mkdtempSync(join(tmpdir(), prefix));
  temps.push(d);
  return d;
};
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', env: storyEnv({ GIT_CONFIG_NOSYSTEM: '1' }) });

// A git repository whose tracked files are `files` ({path: text}).
function repo(files) {
  const d = temp('story-exit-');
  git(d, 'init', '-q', '-b', 'main');
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(dirname(join(d, p)), { recursive: true });
    writeFileSync(join(d, p), text);
  }
  git(d, 'add', '-A');
  return d;
}

const PASSING = "import { test } from 'node:test';\ntest('passes', () => {});\n";
// One node file and one contract file, both passing: the hand-run default runs both suites.
const twoSuites = () => repo({ 'a.test.mjs': PASSING, 'scripts/contract/c.test.mjs': PASSING });
// Output quoted in an assertion message is defanged, so a failure here is never read as a missing package or a
// module error of this file by the runner that runs it.
const DEFANG = { 'Cannot find': 'Cannot·find', ERR_MODULE_NOT_FOUND: 'ERR·MODULE·NOT·FOUND', MODULE_NOT_FOUND: 'MODULE·NOT·FOUND', SyntaxError: 'Syntax·Error', SKIPPED: 'SKIP·PED' };
const quote = (text) => text.replace(/Cannot find|ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND|SyntaxError|SKIPPED/g, (m) => DEFANG[m]).slice(-4000);
const runner = (cwd, env) => spawnSync('bash', [RUNNER], { cwd, encoding: 'utf8', env: storyEnv(env) });

// ---- STORY_TEST_NODE_FILES is test-only (D1) ----
for (const flow of ['STORY_TEST_REQUIRED', 'STORY_TEST_UNCOVERED', 'STORY_TEST_SVELTE_ONLY', 'STORY_TEST_OVERLAY']) {
  test(`STORY_TEST_NODE_FILES together with ${flow} is exit 2, naming both`, () => {
    const d = twoSuites();
    const r = runner(d, { STORY_TEST_ONLY: 'node', STORY_TEST_NODE_FILES: 'a.test.mjs', [flow]: 'node' });
    assert.equal(r.status, 2, r.stdout);
    assert.match(r.stdout, new RegExp(`STORY_TEST_NODE_FILES.*${flow}`));
  });
}

test('STORY_TEST_NODE_FILES runs only the named files and says so', () => {
  const d = repo({ 'a.test.mjs': PASSING, 'b.test.mjs': PASSING });
  const r = runner(d, { STORY_TEST_ONLY: 'node', STORY_TEST_NODE_FILES: 'b.test.mjs' });
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /story-test: node: ran 1 of 1 files/);
  assert.match(r.stdout, /story-test: node: b\.test\.mjs exit 0/);
  assert.doesNotMatch(r.stdout, /a\.test\.mjs exit/);
});

// ---- STORY_TEST_ONLY restricts but cannot drop a required suite (FR-009) ----
test('STORY_TEST_ONLY dropping a required suite is exit 2, naming the suite', () => {
  const d = twoSuites();
  const r = runner(d, { STORY_TEST_REQUIRED: 'node', STORY_TEST_ONLY: 'contract' });
  assert.equal(r.status, 2, r.stdout);
  assert.match(r.stdout, /STORY_TEST_ONLY.*drops.*node/);
  assert.doesNotMatch(r.stdout, /contract: ran/);
});

test('STORY_TEST_ONLY restricts the hand-run default, and the honoured value is logged', () => {
  const d = twoSuites();
  const r = runner(d, { STORY_TEST_ONLY: 'contract' });
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /story-test: override STORY_TEST_ONLY=contract honoured/);
  assert.match(r.stdout, /story-test: contract: ran 1 of 1 files/);
  assert.doesNotMatch(r.stdout, /story-test: node: ran/);
});

test('the hand-run default runs node and contract as separate suites', () => {
  const d = twoSuites();
  const r = runner(d, {});
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /story-test: node: a\.test\.mjs exit 0/);
  assert.match(r.stdout, /story-test: node: ran 1 of 1 files/);
  assert.match(r.stdout, /story-test: contract: scripts\/contract\/c\.test\.mjs exit 0/);
  assert.match(r.stdout, /story-test: contract: ran 1 of 1 files/);
});

test('an honoured STORY_TEST_SUITES value is logged', () => {
  const d = twoSuites();
  const r = runner(d, { STORY_TEST_SUITES: 'node' });
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /story-test: override STORY_TEST_SUITES=node honoured/);
});

// ---- the caller's NODE_OPTIONS preload does not reach the suites (D1) ----
test("a caller's NODE_OPTIONS preload does not reach the suites", () => {
  const d = twoSuites();
  const marker = join(temp('story-preload-'), 'preloaded');
  const preload = join(dirname(marker), 'preload.mjs');
  writeFileSync(preload, `import { appendFileSync } from 'node:fs';\nappendFileSync(${JSON.stringify(marker)}, 'x');\n`);
  const r = runner(d, { NODE_OPTIONS: `--import=${preload}` });
  assert.equal(r.status, 0, r.stdout);
  assert.equal(existsSync(marker), false, 'the caller preload ran inside the runner');
});

// ---- the configured commands' STORY_TOOLING fallback (D1, R-01) ----
const configValue = (key) => {
  const text = readFileSync(join(root, 'tooling/speckit/extensions/story/story-config.yml'), 'utf8');
  const m = new RegExp(`^${key}:[ \\t]*(.*)$`, 'm').exec(text);
  assert.ok(m, `${key} is set in story-config.yml`);
  const v = m[1].trim();
  return v.length >= 2 && v.startsWith('"') && v.endsWith('"') ? v.slice(1, -1) : v;
};

for (const [key, script] of [['test_command', 'story-test.sh'], ['setup_command', 'story-setup.sh']]) {
  test(`${key} starts $STORY_TOOLING/${script} when set, and the worktree's own copy when unset`, () => {
    const cmd = configValue(key);
    const d = repo({ [`tooling/speckit/bin/${script}`]: 'echo worktree-copy\n' });
    const tooling = temp('story-tooling-');
    writeFileSync(join(tooling, script), 'echo main-checkout-copy\n');
    const viaTooling = spawnSync('bash', ['-c', cmd], { cwd: d, encoding: 'utf8', env: storyEnv({ STORY_TOOLING: tooling }) });
    assert.equal(viaTooling.stdout.trim(), 'main-checkout-copy', viaTooling.stderr);
    const unset = spawnSync('bash', ['-c', cmd], { cwd: d, encoding: 'utf8', env: storyEnv() });
    assert.equal(unset.stdout.trim(), 'worktree-copy', unset.stderr);
  });
}

// ---- the spawn guard (D6, PLAN-FRESH-1-008) ----
// A test that starts `node` (or process.execPath, or fork) with an `env` that drops NODE_OPTIONS would drop the
// missing-package hook in that child. Allowed: no env option (inherits), an env that spreads process.env, sets
// NODE_OPTIONS, or comes from story-env.mjs (whose children start their own runner and hook).
function balanced(text, start) {
  const open = text[start];
  const close = { '(': ')', '{': '}', '[': ']' }[open];
  let depth = 0;
  let quote = null;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === open) depth++;
    else if (c === close && --depth === 0) return text.slice(start, i + 1);
  }
  return text.slice(start);
}

const ACCEPTED = /\.\.\.process\.env\b|\bNODE_OPTIONS\b|\bstoryEnv\(/;

export function spawnEnvProblems(file, text) {
  const problems = [];
  const call = /\b(spawnSync|spawn|execFileSync|execFile|fork)\s*\(\s*('node'|"node"|process\.execPath|[^,()]+\.mjs['"]?)/g;
  for (const m of text.matchAll(call)) {
    if (m[1] !== 'fork' && /\.mjs/.test(m[2])) continue;
    const args = balanced(text, text.indexOf('(', m.index));
    const env = /[{,]\s*env(?![\w$])\s*(:\s*)?/.exec(args);
    if (!env) continue;
    let expr;
    if (env[1]) {
      const at = env.index + env[0].length;
      expr = args[at] === '{' ? balanced(args, at) : /^[^,}\n]+/.exec(args.slice(at))?.[0] ?? '';
    } else {
      expr = 'env';
    }
    if (ACCEPTED.test(expr)) continue;
    const id = /^[A-Za-z_$][\w$]*$/.exec(expr.trim())?.[0];
    const decl = id ? new RegExp(`\\b(?:const|let|var)\\s+${id}\\s*=\\s*`).exec(text) : null;
    if (decl) {
      const at = decl.index + decl[0].length;
      const init = text[at] === '{' ? balanced(text, at) : /^[^;\n]+/.exec(text.slice(at))?.[0] ?? '';
      if (ACCEPTED.test(init)) continue;
    }
    const line = text.slice(0, m.index).split('\n').length;
    problems.push(`${file}:${line}: ${m[1]} of ${m[2]} with an env that drops NODE_OPTIONS (spread process.env or use storyEnv)`);
  }
  return problems;
}

// The examples are assembled at run time, so the scan of this file's own text below does not see them.
const S = 'spawn' + 'Sync';
const E = 'execFile' + 'Sync';
const F = 'fo' + 'rk';

test('spawn guard: a node spawn whose env drops NODE_OPTIONS fails, and the allowed forms pass', () => {
  const bad = [
    `${S}('node', ['x.mjs'], { env: { PATH: process.env.PATH } });`,
    `${S}(process.execPath, [SCRIPT], { encoding: 'utf8', env: { HOME: 'x' } });`,
    `const env = { PATH: process.env.PATH };\n${E}('node', [s], { env });`,
    `${F}('child.mjs', [], { env: { A: '1' } });`,
  ];
  for (const text of bad) assert.equal(spawnEnvProblems('bad.test.mjs', text).length, 1, text);
  const good = [
    `${S}('node', ['x.mjs'], { encoding: 'utf8' });`,
    `${S}('node', ['x.mjs'], { env: { ...process.env, A: '1' } });`,
    `${S}(process.execPath, ['x.mjs'], { env: storyEnv({ A: '1' }) });`,
    `const env = { ...process.env, A: '1' };\ndelete env.B;\n${S}(process.execPath, [s], { cwd, encoding: 'utf8', env });`,
    `${S}(process.execPath, ['x.mjs'], { env: { PATH: process.env.PATH, NODE_OPTIONS: process.env.NODE_OPTIONS } });`,
    `${S}('node', ['x.mjs'], { environment: { A: '1' } });`,
    // gate-proof.test.mjs's `all` job check spawns sh, not node: the known non-node case.
    `const runAll = (needs) => ${S}('sh', ['-c', ALL_RUN], { env: { PATH: process.env.PATH, NEEDS: JSON.stringify(needs) }, encoding: 'utf8' });`,
  ];
  for (const text of good) assert.deepEqual(spawnEnvProblems('good.test.mjs', text), [], text);
});

test('spawn guard: no tracked *.test.mjs starts node with an env that drops the hook', () => {
  const files = git(root, 'ls-files', '--', '*.test.mjs', 'tooling/speckit/test/lib/*.mjs').split('\n').filter(Boolean);
  assert.ok(files.includes('scripts/gate-proof/gate-proof.test.mjs'));
  const problems = files.flatMap((f) => spawnEnvProblems(f, readFileSync(join(root, f), 'utf8')));
  assert.deepEqual(problems, []);
});

// ---- an empty run set, or a suite in it with no files, is unusable (contracts/exit-mapping.md "Before any suite";
// phase 1 review round 1, R1-06) ----
test('an empty run set is exit 2: STORY_TEST_ONLY naming no suite that is present', () => {
  const d = repo({ 'a.test.mjs': PASSING });
  const r = runner(d, { STORY_TEST_ONLY: 'contract' });
  assert.equal(r.status, 2, quote(r.stdout));
  assert.match(r.stdout, /story-test: unusable: .*empty run set/);
  assert.doesNotMatch(r.stdout, /a\.test\.mjs exit/);
});

test('an empty run set is exit 2: a hand run in a repository with no suite', () => {
  const d = repo({ 'README.md': 'no tests\n' });
  const r = runner(d, {});
  assert.equal(r.status, 2, quote(r.stdout));
  assert.match(r.stdout, /story-test: unusable: .*empty run set/);
});

for (const [suite, files] of [
  ['contract', { 'a.test.mjs': PASSING }],
  ['node', { 'scripts/contract/c.test.mjs': PASSING }],
  ['cargo', { 'a.test.mjs': PASSING }],
]) {
  test(`STORY_TEST_SUITES adding ${suite} with no ${suite === 'cargo' ? 'Cargo.toml' : 'tracked test file'} is exit 2, naming the suite`, () => {
    const d = repo(files);
    const r = runner(d, { STORY_TEST_SUITES: suite });
    assert.equal(r.status, 2, quote(r.stdout));
    assert.match(r.stdout, new RegExp(`story-test: ${suite}: .*(no files|absent|ran 0)`));
    assert.match(r.stdout, new RegExp(`story-test: ${suite}: exit 2`));
  });
}

// ---- the missing-package hook's record (plan D6, data-model.md "Missing-package log"; R1-02) ----
test('hook: each miss is one JSON record {package, in_node_modules}, with no importer path', () => {
  const d = repo({
    'node_modules/story-fixture-lib/package.json': JSON.stringify({ name: 'story-fixture-lib', version: '1.0.0', main: 'index.js' }),
    'node_modules/story-fixture-lib/index.js': "try { require('story-fixture-lib-absent/sub'); } catch {}\nmodule.exports = 1;\n",
    'main.cjs': "try { require('@story-fixture/own-absent/deep'); } catch {}\nrequire('story-fixture-lib');\n",
  });
  const log = join(temp('story-hook-log-'), 'missing.log');
  writeFileSync(log, '');
  const hook = pathToFileURL(join(BIN, 'story-missing-hook.mjs')).href;
  const r = spawnSync(process.execPath, ['main.cjs'], { cwd: d, encoding: 'utf8', env: storyEnv({ NODE_OPTIONS: `--import=${hook}`, STORY_MISSING_LOG: log }) });
  assert.equal(r.status, 0, quote(r.stderr));
  const text = readFileSync(log, 'utf8');
  const parse = (l) => {
    try {
      return JSON.parse(l);
    } catch {
      return l;
    }
  };
  const records = [...new Set(text.split('\n').filter(Boolean))].map(parse);
  assert.deepEqual(records, [
    { package: '@story-fixture/own-absent', in_node_modules: false },
    { package: 'story-fixture-lib-absent', in_node_modules: true },
  ]);
  assert.equal(text.includes(d), false, 'the log holds an importer path');
});

// ---- the hook URL (R1-07) ----
test('the hook loads from a tooling path containing #, ? and %', () => {
  const tooling = join(temp('story-tooling-'), 'a#b?c d%e');
  mkdirSync(tooling);
  for (const f of ['story-test.sh', 'story-missing-hook.mjs', 'missing-deps.mjs']) cpSync(join(BIN, f), join(tooling, f));
  const d = repo({ 'a.test.mjs': PASSING });
  const r = spawnSync('bash', [join(tooling, 'story-test.sh')], { cwd: d, encoding: 'utf8', env: storyEnv() });
  assert.equal(r.status, 0, quote(r.stdout));
  assert.match(r.stdout, /story-test: node: a\.test\.mjs exit 0/);
});
