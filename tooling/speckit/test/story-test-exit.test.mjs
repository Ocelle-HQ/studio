// The runner's guards that need no workspace (plan D1, D6; contracts/exit-mapping.md "Before any suite"): the
// test-only file filter, STORY_TEST_ONLY against the required suites, logged overrides, the caller's Node preload,
// the configured commands' STORY_TOOLING fallback, an empty run set or a suite with no files (2), the hook's record
// format and its URL, and the spawn guard that keeps the missing-package hook in every node child of a test; and the
// mission-shell suite's exit mapping (plan D5, contracts/exit-mapping.md) fed recorded svelte-check machine-verbose
// lines and vitest JSON reports by stub tools; and the mission-ui suite of specs/032 (plan D1, D2, D4, D5, D6;
// contracts/exit-mapping.md, data-model.md): its browser start through a stand-in provider chain and fixture cache,
// recorded vitest reports per tool (tooling/speckit/test/fixtures/vitest-browser), the cleared environment, the
// flow's browser variables and their refusals. Fixture repositories hold plain node:test files and stub tools only,
// so this file runs in the hygiene gate (test:scripts, D13).
// Run: node --test tooling/speckit/test/story-test-exit.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { storyEnv } from './lib/story-env.mjs';
import { installProvider, installVitestStub, makeCache, recorded, stubProject, vitestReport } from './fixtures/vitest-browser/stubs.mjs';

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
// STORY_TEST_GATES replaces the removed STORY_TEST_SVELTE_ONLY in the refused list (specs/032 plan D5; T020).
for (const flow of ['STORY_TEST_REQUIRED', 'STORY_TEST_UNCOVERED', 'STORY_TEST_GATES', 'STORY_TEST_OVERLAY']) {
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

// ---- the mission-shell suite's exit mapping (plan D5, contracts/exit-mapping.md, data-model.md "Run result file")
// Stub svelte-check and vitest in the fixture's node_modules/.bin replay recorded machine output: svelte-check's
// machine-verbose lines (as probed on svelte-check 4 in a mission-shell layout) and vitest 4's JSON report, written
// to the --outputFile the runner passes. Each stub records its working directory and arguments.
const MS = 'packages/mission-shell';
const MS_TEST = `${MS}/test`;
const TYPECHECK = JSON.parse(readFileSync(join(root, MS, 'package.json'), 'utf8')).scripts.typecheck;
const SVELTE_ONLY_LINE = 'covered by svelte-check only; runtime assertions did not run (unit project dormant, #69)';
// Output and result text are matched after defanging, so a failure here never prints a phrase the runner that runs
// this file reads as a missing package or a module error.
const defang = (text) => text.replace(/Cannot find|ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND|SyntaxError|SKIPPED/g, (m) => DEFANG[m]);

const SC_STUB = `#!/usr/bin/env bash
data="$(cd "$(dirname "$0")/../.stub" && pwd)"
{ pwd; printf '%s\\n' "$@"; } > "$data/sc.args"
cat "$data/sc.out"
exit "$(cat "$data/sc.code")"
`;
const VT_STUB = `#!/usr/bin/env bash
data="$(cd "$(dirname "$0")/../.stub" && pwd)"
{ pwd; printf '%s\\n' "$@"; } > "$data/vt.args"
out=""
for a in "$@"; do case "$a" in --outputFile=*) out="\${a#--outputFile=}" ;; esac; done
if [ -f "$data/vt.json" ] && [ -n "$out" ]; then cp "$data/vt.json" "$out"; fi
if [ -n "\${STORY_VITEST_UNHANDLED:-}" ] && [ -f "$data/vt.unhandled" ]; then cp "$data/vt.unhandled" "$STORY_VITEST_UNHANDLED"; fi
exit "$(cat "$data/vt.code")"
`;

// A fixture repository with the mission-shell layout and no other suite (the hand-run default runs mission-shell).
function msRepo(files = {}) {
  return repo({
    '.gitignore': 'node_modules/\n',
    [`${MS}/package.json`]: JSON.stringify({ name: 'fx-mission-shell', private: true, scripts: { typecheck: TYPECHECK } }),
    [`${MS}/src/core/math.ts`]: 'export const add = (a: number, b: number): number => a + b;\n',
    ...files,
  });
}

// One svelte-check machine-verbose diagnostic line; `file` is relative to the package, as svelte-check prints it.
const diag = (file, code, message = 'Type error.', type = 'ERROR') =>
  `1797900200380 ${JSON.stringify({ type, filename: file, start: { line: 0, character: 6 }, end: { line: 0, character: 7 }, message, code })}`;
const scOutput = (d, diags, { completed = true } = {}) => {
  const errors = diags.filter((l) => l.includes('"type":"ERROR"')).length;
  const lines = [`1797900200379 START ${JSON.stringify(join(d, MS))}`, ...diags];
  if (completed) lines.push(`1797900200381 COMPLETED 241 FILES ${errors} ERRORS ${diags.length - errors} WARNINGS ${new Set(diags.map((l) => JSON.parse(l.slice(l.indexOf('{'))).filename)).size} FILES_WITH_PROBLEMS`);
  return `${lines.join('\n')}\n`;
};
// A vitest 4 JSON report; each file is {file (package-relative, or `name` absolute), status, message, assertions[]}.
// An assertion is its status, or {status, failure} to give a failed assertion its own failure message.
const vtReport = (d, files) => {
  const st = (a) => (typeof a === 'string' ? a : a.status);
  const all = files.flatMap((f) => (f.assertions ?? []).map(st));
  const failedFiles = files.filter((f) => f.status === 'failed').length;
  return JSON.stringify({
    numTotalTestSuites: files.length, numPassedTestSuites: files.length - failedFiles, numFailedTestSuites: failedFiles,
    numPendingTestSuites: 0, numTotalTests: all.length, numPassedTests: all.filter((s) => s === 'passed').length,
    numFailedTests: all.filter((s) => s === 'failed').length, numPendingTests: 0, numTodoTests: 0, startTime: 1797900200946,
    success: failedFiles === 0 && all.length > 0,
    testResults: files.map((f) => ({
      assertionResults: (f.assertions ?? []).map((a, i) => ({
        ancestorTitles: [], fullName: `case ${i}`, status: st(a), title: `case ${i}`, duration: 1,
        failureMessages: st(a) === 'failed' ? [a.failure ?? `AssertionError: expected 3 to be 4 // Object.is equality\n    at ${join(d, MS, f.file ?? 'x')}:3:40`] : [], meta: {}, tags: [],
      })),
      startTime: 1797900201108, endTime: 1797900201115, status: f.status ?? 'passed', message: f.message ?? '', name: f.name ?? join(d, MS, f.file),
    })),
  });
};
const LOGIC_PASS = [{ file: 'test/logic/a.test.ts', assertions: ['passed', 'passed'] }];

// Installs the stub tools: `diags` (svelte-check lines), `scCode`, `completed`; `report` (vitest files, or null for
// no report), `vtCode`; `unhandled` (the messages the story reporter records, D14; null: it writes no record);
// `svelteCheck: false` leaves svelte-check out.
function stubs(d, { diags = [], scCode, completed = true, report = LOGIC_PASS, vtCode, svelteCheck = true, unhandled = [] } = {}) {
  const bin = join(d, 'node_modules/.bin');
  const data = join(d, 'node_modules/.stub');
  mkdirSync(bin, { recursive: true });
  mkdirSync(data, { recursive: true });
  if (svelteCheck) {
    writeFileSync(join(bin, 'svelte-check'), SC_STUB);
    chmodSync(join(bin, 'svelte-check'), 0o755);
  }
  writeFileSync(join(bin, 'vitest'), VT_STUB);
  chmodSync(join(bin, 'vitest'), 0o755);
  writeFileSync(join(data, 'sc.out'), scOutput(d, diags, { completed }));
  writeFileSync(join(data, 'sc.code'), String(scCode ?? (diags.length ? 1 : 0)));
  if (report) writeFileSync(join(data, 'vt.json'), vtReport(d, report));
  if (unhandled) writeFileSync(join(data, 'vt.unhandled'), JSON.stringify({ unhandled }));
  const failing = (report ?? []).some((f) => f.status === 'failed');
  writeFileSync(join(data, 'vt.code'), String(vtCode ?? (failing || !report ? 1 : 0)));
  return data;
}

// Runs the runner with a result file; returns {r, out (defanged stdout), result (parsed), text (result file text)}.
function msRun(d, env = {}) {
  const file = join(temp('story-result-'), 'result.json');
  const r = runner(d, { STORY_TEST_RESULT: file, ...env });
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  let result;
  try {
    result = JSON.parse(text);
  } catch {
    result = null;
  }
  return { r, out: defang(r.stdout), result, text };
}
const ms = (result) => result?.suites?.['mission-shell'];
const tools = (result) => ms(result)?.tools;

test('mission-shell: no diagnostics and a passing logic run give exit 0, and the result file records both tools', () => {
  const d = msRepo();
  stubs(d);
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 0, out);
  assert.match(out, /story-test: mission-shell: exit 0/);
  assert.deepEqual(result, {
    suites: {
      'mission-shell': {
        exit: 0,
        tools: {
          svelte_check: { exit: 0, files: {}, outside: [] },
          logic: { exit: 0, unhandled: [], files: { [`${MS_TEST}/logic/a.test.ts`]: { exit: 0, signals: [] } }, outside: [] },
        },
      },
    },
  });
});

for (const [name, lines, file] of [
  ['a test-located type mismatch (2322)', [diag('test/types.test.ts', 2322, "Type 'number' is not assignable to type 'string'.")], 'types.test.ts'],
  ['a missing export from an existing module (2305 and 2724)', [
    diag('test/types.test.ts', 2305, "Module '\"../src/core/math\"' has no exported member 'sub'."),
    diag('test/types.test.ts', 2724, "'\"../src/core/math\"' has no exported member named 'ad'. Did you mean 'add'?"),
  ], 'types.test.ts'],
  ['a diagnostic in a helper under test/', [diag('test/support/helper.ts', 2322, "Type 'string' is not assignable to type 'number'.")], 'support/helper.ts'],
]) {
  test(`mission-shell: svelte-check with ${name} is exit 1`, () => {
    const d = msRepo();
    stubs(d, { diags: lines });
    const { r, out, result } = msRun(d);
    assert.equal(r.status, 1, out);
    assert.equal(tools(result)?.svelte_check?.exit, 1, out);
    assert.deepEqual(tools(result)?.svelte_check?.files, { [`${MS_TEST}/${file}`]: { exit: 1, signals: [] } });
    assert.equal(ms(result)?.exit, 1);
    assert.match(out, new RegExp(`story-test: mission-shell: svelte-check: ${MS_TEST}/${file.replace(/[.]/g, '\\.')} exit 1`));
  });
}

for (const code of [2307, 2792, 7016, 2688, 6053, 2306]) {
  test(`mission-shell: svelte-check code ${code} (unresolved set) in a test file is exit 2`, () => {
    const d = msRepo();
    stubs(d, { diags: [diag('test/logic/a.test.ts', code, `Unresolved ${code}.`)] });
    const { r, out, result } = msRun(d);
    assert.equal(r.status, 2, out);
    assert.equal(tools(result)?.svelte_check?.exit, 2, out);
    assert.equal(tools(result)?.svelte_check?.files?.[`${MS_TEST}/logic/a.test.ts`]?.exit, 2);
    assert.equal(ms(result)?.exit, 2);
  });
}

test('mission-shell: svelte-check 2307 records module-not-found for a relative specifier and missing-package for a bare one', () => {
  const d = msRepo();
  stubs(d, {
    diags: [
      diag('test/logic/a.test.ts', 2307, "Cannot find module '../../src/core/nope' or its corresponding type declarations."),
      diag('test/logic/b.test.ts', 2307, "Cannot find module 'story-absent-pkg' or its corresponding type declarations."),
    ],
  });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.deepEqual(tools(result)?.svelte_check?.files, {
    [`${MS_TEST}/logic/a.test.ts`]: {
      exit: 2,
      signals: ['module-not-found'],
      module_errors: [{ specifier: '../../src/core/nope', importer: `${MS_TEST}/logic/a.test.ts`, candidates: [`${MS}/src/core/nope`, `${MS}/src/core/nope.ts`, `${MS}/src/core/nope.tsx`, `${MS}/src/core/nope/index.ts`] }],
    },
    [`${MS_TEST}/logic/b.test.ts`]: { exit: 2, signals: ['missing-package'] },
  });
  assert.match(out, /svelte-check: packages\/mission-shell\/test\/logic\/a\.test\.ts exit 2 .*\.\.\/\.\.\/src\/core\/nope/);
});

// specs/032 FR-017 (plan D8): a workspace member's deep path in a test file's own import. The member is installed as
// pnpm does (packages/mission-shell/node_modules/@moes-media/mission-ui, a link to packages/mission-ui); the TS2307 and
// the logic import error record module-not-found with the subpath's candidates in the member's directory, while the
// deep path of a package that is not installed stays missing-package.
test('mission-shell: a TS2307 and a logic import error of a workspace member\'s deep path record module-not-found with the member\'s candidates (FR-017)', () => {
  const d = msRepo({ 'packages/mission-ui/package.json': JSON.stringify({ name: '@moes-media/mission-ui', private: true }) });
  mkdirSync(join(d, MS, 'node_modules/@moes-media'), { recursive: true });
  symlinkSync('../../../mission-ui', join(d, MS, 'node_modules/@moes-media/mission-ui'));
  const deep = '@moes-media/mission-ui/src/contract/settings/index';
  stubs(d, {
    diags: [
      diag('test/logic/a.test.ts', 2307, `Cannot find module '${deep}' or its corresponding type declarations.`),
      diag('test/logic/b.test.ts', 2307, "Cannot find module 'story-absent-pkg/sub' or its corresponding type declarations."),
    ],
    report: [
      { file: 'test/logic/a.test.ts', status: 'failed', message: `Cannot find package '${deep}' imported from ${join(d, MS, 'test/logic/a.test.ts')}` },
      { file: 'test/logic/b.test.ts', status: 'failed', message: `Cannot find package 'story-absent-pkg/sub' imported from ${join(d, MS, 'test/logic/b.test.ts')}` },
    ],
  });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  const a = `${MS_TEST}/logic/a.test.ts`;
  const candidates = ['packages/mission-ui/src/contract/settings/index', 'packages/mission-ui/src/contract/settings/index.ts', 'packages/mission-ui/src/contract/settings/index.tsx', 'packages/mission-ui/src/contract/settings/index/index.ts'];
  const err = { specifier: deep, importer: a, candidates };
  assert.deepEqual(tools(result)?.svelte_check?.files?.[a], { exit: 2, signals: ['module-not-found'], module_errors: [err] });
  assert.deepEqual(tools(result)?.logic?.files?.[a], { exit: 2, signals: ['module-not-found'], module_errors: [err] });
  assert.deepEqual(tools(result)?.svelte_check?.files?.[`${MS_TEST}/logic/b.test.ts`], { exit: 2, signals: ['missing-package'] });
  assert.deepEqual(tools(result)?.logic?.files?.[`${MS_TEST}/logic/b.test.ts`]?.signals, ['missing-package']);
});

for (const [name, file, code] of [
  ['a source file (a type error)', 'src/core/math.ts', 2322],
  ['a source file (a syntax error)', 'src/core/math.ts', 1109],
  ['the package tsconfig.json (a warning)', 'tsconfig.json', 100001],
]) {
  test(`mission-shell: a svelte-check diagnostic in ${name} is exit 2`, () => {
    const d = msRepo();
    stubs(d, { diags: [diag(file, code, 'Located outside test.', code === 100001 ? 'WARNING' : 'ERROR')] });
    const { r, out, result } = msRun(d);
    assert.equal(r.status, 2, out);
    assert.deepEqual(tools(result)?.svelte_check?.files, { [`${MS}/${file}`]: { exit: 2, signals: ['other'] } });
    assert.match(out, new RegExp(`svelte-check: ${MS}/${file.replace(/[.]/g, '\\.')} exit 2`));
  });
}

test('mission-shell: svelte-check output with no COMPLETED line is exit 2, saying so', () => {
  const d = msRepo();
  stubs(d, { completed: false, scCode: 0 });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.equal(tools(result)?.svelte_check?.exit, 2);
  assert.match(out, /story-test: mission-shell: svelte-check: unusable: .*no COMPLETED/);
});

test('mission-shell: svelte-check exiting with neither 0 nor 1 is exit 2, saying so', () => {
  const d = msRepo();
  stubs(d, { scCode: 3 });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.equal(tools(result)?.svelte_check?.exit, 2);
  assert.match(out, /story-test: mission-shell: svelte-check: unusable: .*exit 3/);
});

// The three fail-closed rows (operator decision R1-02, phase 2 review round 1). Each output trips only its own rule:
// without it the case would read 0 or 1.
const START = (d) => `1797900200379 START ${JSON.stringify(join(d, MS))}`;
const COMPLETED = (errors) => `1797900200381 COMPLETED 241 FILES ${errors} ERRORS 0 WARNINGS ${errors ? 1 : 0} FILES_WITH_PROBLEMS`;
for (const [name, lines, code, said] of [
  ['tool exit 1 with no diagnostic', () => [COMPLETED(0)], 1, /tool exit 1 with no diagnostic/],
  ['a COMPLETED count that disagrees with the diagnostics parsed', () => [diag('test/types.test.ts', 2322), COMPLETED(2)], 1, /COMPLETED counts 2 diagnostics, 1 parsed/],
  ['a diagnostic line that cannot be parsed', () => ['1797900200380 {"type":"ERROR","filename":"test/types.test.ts",}', '1797900200380 {not json}', COMPLETED(0)], 0, /2 diagnostic lines could not be parsed/],
]) {
  test(`mission-shell: svelte-check with ${name} is exit 2, saying so`, () => {
    const d = msRepo();
    const data = stubs(d);
    writeFileSync(join(data, 'sc.out'), `${[START(d), ...lines()].join('\n')}\n`);
    writeFileSync(join(data, 'sc.code'), String(code));
    const { r, out, result } = msRun(d);
    assert.equal(r.status, 2, out);
    assert.equal(tools(result)?.svelte_check?.exit, 2);
    assert.match(out, /story-test: mission-shell: svelte-check: unusable: /);
    assert.match(out, said);
    assert.match(out, /story-test: mission-shell: svelte-check: exit 2/);
  });
}

test('mission-shell: svelte-check not installed is exit 2, naming the tool', () => {
  const d = msRepo();
  stubs(d, { svelteCheck: false });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.equal(tools(result)?.svelte_check?.exit, 2);
  assert.match(out, /story-test: mission-shell: svelte-check: unusable: .*not installed/);
});

test('mission-shell: a failed logic expectation is exit 1, the file recorded with exit 1', () => {
  const d = msRepo();
  stubs(d, { report: [...LOGIC_PASS, { file: 'test/logic/b.test.ts', status: 'failed', assertions: ['passed', 'failed'] }] });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 1, out);
  assert.equal(tools(result)?.logic?.exit, 1);
  assert.deepEqual(tools(result)?.logic?.files?.[`${MS_TEST}/logic/b.test.ts`], { exit: 1, signals: [] });
  assert.match(out, /story-test: mission-shell: logic: packages\/mission-shell\/test\/logic\/b\.test\.ts exit 1/);
});

test('mission-shell: a logic file that failed with a message and no assertions is exit 2, naming the module', () => {
  const d = msRepo();
  const importer = join(d, MS, 'test/logic/b.test.ts');
  stubs(d, {
    report: [...LOGIC_PASS, { file: 'test/logic/b.test.ts', status: 'failed', message: `Cannot find module '../../src/core/nope' imported from ${importer}`, assertions: [] }],
    vtCode: 1,
  });
  const { r, out, result, text } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.equal(tools(result)?.logic?.exit, 2);
  assert.deepEqual(tools(result)?.logic?.files?.[`${MS_TEST}/logic/b.test.ts`], {
    exit: 2,
    signals: ['module-not-found'],
    module_errors: [{ specifier: '../../src/core/nope', importer: `${MS_TEST}/logic/b.test.ts`, candidates: [`${MS}/src/core/nope`, `${MS}/src/core/nope.ts`, `${MS}/src/core/nope.tsx`, `${MS}/src/core/nope/index.ts`] }],
  });
  assert.match(out, /logic: packages\/mission-shell\/test\/logic\/b\.test\.ts exit 2 .*\.\.\/\.\.\/src\/core\/nope/);
  assert.equal(text.includes(d), false, 'the result file holds an absolute path');
});

test('mission-shell: a logic file failing on a missing package is exit 2 with missing-package', () => {
  const d = msRepo();
  stubs(d, {
    report: [{ file: 'test/logic/b.test.ts', status: 'failed', message: `Cannot find package 'story-absent-pkg' imported from ${join(d, MS, 'test/logic/b.test.ts')}`, assertions: [] }],
    vtCode: 1,
  });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.deepEqual(tools(result)?.logic?.files?.[`${MS_TEST}/logic/b.test.ts`], { exit: 2, signals: ['missing-package'] });
});

test('mission-shell: a logic run with zero tests is exit 2, and the log says no tests ran', () => {
  const d = msRepo();
  stubs(d, { report: [], vtCode: 1 });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.equal(tools(result)?.logic?.exit, 2);
  assert.match(out, /story-test: mission-shell: logic: unusable: no tests ran/);
});

test('mission-shell: a missing vitest report is exit 2, saying so', () => {
  const d = msRepo();
  stubs(d, { report: null, vtCode: 1 });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.equal(tools(result)?.logic?.exit, 2);
  assert.match(out, /story-test: mission-shell: logic: unusable: .*report/);
});

test('mission-shell: vitest exiting non-zero with no failed test and no file-level error is exit 2, recorded as unhandled', () => {
  const d = msRepo();
  stubs(d, { vtCode: 1 });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.equal(tools(result)?.logic?.exit, 2);
  assert.equal(tools(result)?.logic?.unhandled?.length, 1, JSON.stringify(tools(result)?.logic));
  assert.equal(typeof tools(result)?.logic?.unhandled?.[0], 'string');
});

// ---- vitest resolution errors and hook errors (operator decision R1-01 option a, R1-07; phase 2 review round 1).
// Each case sits next to a file with a real assertion failure, so without the rule the run reads 1. The failure
// texts are the forms vitest 4.1 and vite 7 print (probed with real tools for the first three; the rest are the
// wordings in their sources).
const REAL_FAIL = { file: 'test/logic/real.test.ts', status: 'failed', assertions: ['failed'] };
const B = 'test/logic/b.test.ts';
// Built in two parts, so missing-deps.mjs does not read the recorded text as a static import of this file.
const RESOLVE_IMPORT = 'Failed to resolve ' + 'import';
for (const [name, failure, signal] of [
  ['Cannot find package (a dynamic import of a package in a test body)', (imp) => `Error: Cannot find package 'story-absent-pkg' imported from ${imp}\n    at reviveInvokeError (x.js:1:1)`, 'missing-package'],
  ["vitest 4's Cannot find module with the specifier as vite rewrote it", (imp) => `Error: Cannot find module '/src/core/nope' imported from ${imp}\n    at reviveInvokeError (x.js:1:1)`, 'module-not-found'],
  ["vitest 4's unquoted Cannot find module wording", (imp) => `Error: Cannot find module ../../src/core/nope imported from ${imp}`, 'module-not-found'],
  ["vite's Failed to load url", (imp) => `Error: Failed to load url /src/core/nope (resolved id: /src/core/nope) in ${imp}. Does the file exist?`, 'module-not-found'],
  ["vite's Failed to resolve import of a relative module", () => `Error: ${RESOLVE_IMPORT} "../../src/core/nope" from "${B}". Does the file exist?`, 'module-not-found'],
  ["vite's Failed to resolve import of a package", () => `Error: ${RESOLVE_IMPORT} "story-absent-pkg" from "${B}". Does the file exist?`, 'missing-package'],
  ['a module-not-found error code with no specifier to parse', () => 'Error [ERR_MODULE_NOT_FOUND]: the module did not load', 'other'],
  ["vitest 4's Failed to resolve module specifier", (imp) => `TypeError: Failed to resolve module specifier "x:y" from "${imp}": Invalid relative URL or base scheme is not hierarchical.`, 'other'],
]) {
  test(`mission-shell: a failed logic assertion carrying ${name} is exit 2 with ${signal}, never 1`, () => {
    const d = msRepo();
    const importer = join(d, MS, B);
    stubs(d, { report: [REAL_FAIL, { file: B, status: 'failed', assertions: ['passed', { status: 'failed', failure: failure(importer) }] }] });
    const { r, out, result, text } = msRun(d);
    assert.equal(r.status, 2, out);
    assert.equal(tools(result)?.logic?.exit, 2);
    assert.deepEqual(tools(result)?.logic?.files?.[`${MS_TEST}/logic/b.test.ts`], { exit: 2, signals: [signal] });
    assert.deepEqual(tools(result)?.logic?.files?.[`${MS_TEST}/logic/real.test.ts`], { exit: 1, signals: [] });
    assert.deepEqual(tools(result)?.logic?.unhandled, []);
    assert.match(out, /story-test: mission-shell: logic: packages\/mission-shell\/test\/logic\/b\.test\.ts exit 2 \(resolution error/);
    assert.equal(text.includes(d), false, 'the result file holds an absolute path');
  });
}

for (const [name, assertions] of [
  ['every assertion skipped (a failing beforeAll)', ['skipped', 'skipped']],
  ['its assertions skipped or todo', ['skipped', 'todo']],
  ['its assertions passed (a failing afterAll)', ['passed']],
]) {
  test(`mission-shell: a failed logic file whose message is a resolution error and ${name} is exit 2 next to a real failure`, () => {
    const d = msRepo();
    const importer = join(d, MS, B);
    stubs(d, { report: [REAL_FAIL, { file: B, status: 'failed', message: `Cannot find package 'story-absent-pkg' imported from ${importer}`, assertions }] });
    const { r, out, result } = msRun(d);
    assert.equal(r.status, 2, out);
    assert.equal(tools(result)?.logic?.exit, 2);
    assert.deepEqual(tools(result)?.logic?.files?.[`${MS_TEST}/logic/b.test.ts`], { exit: 2, signals: ['missing-package'] });
    assert.deepEqual(tools(result)?.logic?.unhandled, []);
    assert.match(out, /logic: packages\/mission-shell\/test\/logic\/b\.test\.ts exit 2 \(file-level error: .*story-absent-pkg/);
  });
}

test('mission-shell: a failed logic file with a failed assertion and a resolution error in its message is exit 2', () => {
  const d = msRepo();
  stubs(d, { report: [{ file: B, status: 'failed', message: `Cannot find module '../../src/core/nope' imported from ${join(d, MS, B)}`, assertions: ['failed'] }] });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.deepEqual(tools(result)?.logic?.files?.[`${MS_TEST}/logic/b.test.ts`], { exit: 2, signals: ['module-not-found'] });
});

// R1-07: a hook error alone is a file-level error with its own signal, not an unhandled error.
for (const [name, assertions] of [['a failing beforeAll (assertions skipped)', ['skipped']], ['a failing afterAll (assertions passed)', ['passed']]]) {
  test(`mission-shell: ${name} alone is exit 2 as a file-level error with signal other, and unhandled stays empty`, () => {
    const d = msRepo();
    stubs(d, { report: [...LOGIC_PASS, { file: B, status: 'failed', message: 'Error: hook broke', assertions }], vtCode: 1 });
    const { r, out, result } = msRun(d);
    assert.equal(r.status, 2, out);
    assert.equal(tools(result)?.logic?.exit, 2);
    assert.deepEqual(tools(result)?.logic?.unhandled, []);
    assert.deepEqual(tools(result)?.logic?.files?.[`${MS_TEST}/logic/b.test.ts`], { exit: 2, signals: ['other'] });
    assert.match(out, /logic: packages\/mission-shell\/test\/logic\/b\.test\.ts exit 2 \(file-level error: Error: hook broke\)/);
    assert.doesNotMatch(out, /logic: unusable: vitest exited/);
  });
}

test('mission-shell: a failing beforeAll next to a real assertion failure is exit 2, not 1', () => {
  const d = msRepo();
  stubs(d, { report: [REAL_FAIL, { file: B, status: 'failed', message: 'Error: hook broke', assertions: ['skipped'] }] });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.deepEqual(tools(result)?.logic?.files?.[`${MS_TEST}/logic/b.test.ts`], { exit: 2, signals: ['other'] });
  assert.deepEqual(tools(result)?.logic?.files?.[`${MS_TEST}/logic/real.test.ts`], { exit: 1, signals: [] });
});

test('mission-shell: a failed assertion next to a non-resolution file message (afterAll) stays exit 1', () => {
  const d = msRepo();
  stubs(d, { report: [{ file: B, status: 'failed', message: 'Error: after broke', assertions: ['passed', 'failed'] }] });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 1, out);
  assert.deepEqual(tools(result)?.logic?.files?.[`${MS_TEST}/logic/b.test.ts`], { exit: 1, signals: [] });
});

for (const [sc, vt, want] of [[1, 0, 1], [0, 1, 1], [1, 2, 2], [2, 1, 2], [2, 0, 2], [0, 2, 2]]) {
  test(`mission-shell: svelte-check ${sc} and logic ${vt} give the suite ${want} (worst of the two), each tool recorded`, () => {
    const d = msRepo();
    const diags = { 0: [], 1: [diag('test/types.test.ts', 2322)], 2: [diag('src/core/math.ts', 2322)] }[sc];
    const report = {
      0: LOGIC_PASS,
      1: [{ file: 'test/logic/a.test.ts', status: 'failed', assertions: ['failed'] }],
      2: [...LOGIC_PASS, { file: 'test/logic/b.test.ts', status: 'failed', message: 'Transform failed.', assertions: [] }],
    }[vt];
    stubs(d, { diags, report });
    const { r, out, result } = msRun(d);
    assert.equal(r.status, want, out);
    assert.equal(ms(result)?.exit, want);
    assert.equal(tools(result)?.svelte_check?.exit, sc);
    assert.equal(tools(result)?.logic?.exit, vt);
    assert.match(out, new RegExp(`story-test: mission-shell: exit ${want}`));
  });
}

// specs/032 US2-2, T019: STORY_TEST_SVELTE_ONLY is removed; no file is logged as covered by svelte-check only, also
// when a caller still sets it, and neither the runner nor its header names it any more.
test('mission-shell: no file is logged as covered by svelte-check only, also with a leftover STORY_TEST_SVELTE_ONLY', () => {
  const d = msRepo();
  stubs(d);
  const files = [`${MS_TEST}/stream.test.ts`, `${MS_TEST}/shell/view.test.ts`];
  const r = runner(d, { STORY_TEST_SVELTE_ONLY: files.join('\n') });
  assert.equal(r.status, 0, defang(r.stdout));
  assert.equal(r.stdout.includes('covered by svelte-check only'), false, defang(r.stdout));
  assert.equal(r.stdout.includes(SVELTE_ONLY_LINE), false, defang(r.stdout));
  const text = readFileSync(RUNNER, 'utf8');
  assert.equal(/SVELTE_ONLY|covered by svelte-check only/.test(text), false, 'story-test.sh still names STORY_TEST_SVELTE_ONLY or the covered-by-svelte-check-only line');
});

test("mission-shell: the runner's svelte-check flags are the package typecheck script's, apart from --output", () => {
  const d = msRepo();
  const data = stubs(d);
  const r = runner(d, {});
  assert.equal(r.status, 0, defang(r.stdout));
  const [cwd, ...args] = readFileSync(join(data, 'sc.args'), 'utf8').trim().split('\n');
  const script = TYPECHECK.split(/\s+/);
  assert.equal(script[0], 'svelte-check');
  const want = [];
  for (let i = 1; i < script.length; i++) {
    if (script[i] === '--output') i++;
    else if (!script[i].startsWith('--output=')) want.push(script[i]);
  }
  assert.deepEqual(args, [...want, '--output', 'machine-verbose']);
  assert.equal(cwd, join(d, MS));
  const [vcwd, ...vargs] = readFileSync(join(data, 'vt.args'), 'utf8').trim().split('\n');
  assert.equal(vcwd, join(d, MS));
  assert.deepEqual(vargs.slice(0, 4), ['run', '--project', 'logic', '--reporter=json']);
  assert.match(vargs[4] ?? '', /^--outputFile=.+/);
  // D14: the story reporter records the run's unhandled errors, which the JSON report does not carry.
  assert.equal(vargs[5], `--reporter=${join(BIN, 'story-vitest-reporter.mjs')}`);
  assert.equal(vargs.length, 6);
});

test('mission-shell: result file paths are worktree-relative, and a path outside the worktree is recorded as null', () => {
  const d = msRepo();
  const elsewhere = temp('story-elsewhere-');
  stubs(d, {
    diags: [diag(join(elsewhere, 'outside.d.ts'), 2322), diag('test/types.test.ts', 2322)],
    report: [...LOGIC_PASS, { name: join(elsewhere, 'other.test.ts'), status: 'failed', assertions: ['failed'] }],
  });
  const { r, out, result, text } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.deepEqual(tools(result)?.svelte_check?.outside, [{ file: null, exit: 2, signals: ['other'] }]);
  assert.deepEqual(tools(result)?.svelte_check?.files, { [`${MS_TEST}/types.test.ts`]: { exit: 1, signals: [] } });
  assert.deepEqual(tools(result)?.logic?.outside, [{ file: null, exit: 1, signals: [] }]);
  for (const key of [...Object.keys(tools(result)?.svelte_check?.files ?? {}), ...Object.keys(tools(result)?.logic?.files ?? {})]) {
    assert.doesNotMatch(key, /^\/|^\.\./, `not worktree-relative: ${key}`);
  }
  assert.equal(text.includes(d), false, 'the result file holds the worktree path');
  assert.equal(text.includes(elsewhere), false, 'the result file holds a path outside the worktree');
});

// R1-04 (phase 2 review round 1): data-model.md "Run result file" names each tool's outside[] entry as
// {"file": null, "exit", "signals"}, and its exit is part of the tool's exit.
test('mission-shell: an outside[] entry has exactly file null, exit and signals, and its 2 is the tool exit', () => {
  const d = msRepo();
  const elsewhere = temp('story-elsewhere-');
  stubs(d, {
    diags: [diag(join(elsewhere, 'outside.d.ts'), 2322)],
    report: [...LOGIC_PASS, { name: join(elsewhere, 'other.test.ts'), status: 'failed', message: 'Transform failed.', assertions: [] }],
  });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  for (const tool of ['svelte_check', 'logic']) {
    const t = tools(result)?.[tool];
    assert.ok(Array.isArray(t?.outside), `${tool}.outside is not an array`);
    assert.equal(t.outside.length, 1, `${tool}: ${JSON.stringify(t)}`);
    assert.deepEqual(Object.keys(t.outside[0]).sort(), ['exit', 'file', 'signals'], tool);
    assert.equal(t.outside[0].file, null, tool);
    assert.deepEqual(t.outside[0].signals, ['other'], tool);
    assert.equal(t.outside[0].exit, 2, tool);
    assert.equal(t.exit, 2, `${tool}: the outside entry's 2 is not the tool exit`);
    assert.deepEqual(Object.keys(t.files), tool === 'logic' ? [`${MS_TEST}/logic/a.test.ts`] : [], tool);
  }
  assert.match(out, /story-test: mission-shell: svelte-check: <outside the worktree> exit 2/);
  assert.match(out, /story-test: mission-shell: logic: <outside the worktree> exit 2/);
});

test('STORY_TEST_SUITES adding mission-shell with no packages/mission-shell is exit 2, naming the suite', () => {
  const d = repo({ 'a.test.mjs': PASSING });
  const r = runner(d, { STORY_TEST_SUITES: 'mission-shell' });
  assert.equal(r.status, 2, quote(r.stdout));
  assert.match(r.stdout, /story-test: mission-shell: unusable: .*absent/);
  assert.match(r.stdout, /story-test: mission-shell: exit 2/);
});

// ---- the flow's selection in the runner (plan D4, contracts/exit-mapping.md "Before any suite"; FR-001, FR-008,
// FR-009, SC-006; phase 1 review R1-06 and phase 2 review R1-06) ----
// With STORY_TEST_REQUIRED set (a flow run), the run set is REQUIRED ∪ STORY_TEST_SUITES and nothing else: a suite
// that is present but not selected does not run. packages/mission-shell without its tools is such a suite here: if
// it ran, it would be exit 2 (svelte-check not installed).
const MS_PRESENT = { 'packages/mission-shell/package.json': '{"name":"fx-mission-shell","private":true}\n' };
const didNotRun = (out, suite) => assert.doesNotMatch(out, new RegExp(`story-test: ${suite}: (exit|ran|unusable)`), `${suite} ran: ${quote(out)}`);

test('flow: an uncovered test file is exit 2, naming every uncovered file, and no suite runs', () => {
  const d = twoSuites();
  const files = ['apps/storybook/tests/visual/shell.spec.ts', 'packages/mission-ui/test/button.test.ts'];
  const r = runner(d, { STORY_TEST_REQUIRED: 'node', STORY_TEST_UNCOVERED: files.join('\n') });
  assert.equal(r.status, 2, quote(r.stdout));
  assert.match(r.stdout, /story-test: unusable: .*uncovered/);
  for (const f of files) assert.ok(r.stdout.split('\n').some((l) => l.startsWith('story-test: ') && l.includes(f)), `${f} is not named: ${quote(r.stdout)}`);
  didNotRun(r.stdout, 'node');
});

test('flow: an empty selection is exit 2 and no suite runs (US3-6)', () => {
  const d = twoSuites();
  const r = runner(d, { STORY_TEST_REQUIRED: '' });
  assert.equal(r.status, 2, quote(r.stdout));
  assert.match(r.stdout, /story-test: unusable: .*empty (selection|run set)/);
  didNotRun(r.stdout, 'node');
  didNotRun(r.stdout, 'contract');
});

// Phase 3 design note 1 (review R1-05, R1-02): STORY_TEST_SUITES cannot turn an empty selection into evidence. The
// empty check comes before the union with STORY_TEST_SUITES, so the override is never honoured and no suite runs.
test('flow: an empty selection with STORY_TEST_SUITES set is still exit 2, and the added suite does not run (US3-6)', () => {
  const d = twoSuites();
  const r = runner(d, { STORY_TEST_REQUIRED: '', STORY_TEST_SUITES: 'node' });
  assert.equal(r.status, 2, quote(r.stdout));
  assert.match(r.stdout, /story-test: unusable: empty selection/);
  assert.doesNotMatch(r.stdout, /override STORY_TEST_SUITES/, quote(r.stdout));
  assert.doesNotMatch(r.stdout, /story-test: run set:/, quote(r.stdout));
  didNotRun(r.stdout, 'node');
  didNotRun(r.stdout, 'contract');
});

for (const [suite, files, present] of [
  ['cargo', { 'a.test.mjs': PASSING, ...MS_PRESENT }, ['node', 'mission-shell']],
  ['mission-shell', { 'a.test.mjs': PASSING }, ['node']],
  ['node', { 'scripts/contract/c.test.mjs': PASSING, ...MS_PRESENT }, ['contract', 'mission-shell']],
  ['contract', { 'a.test.mjs': PASSING, ...MS_PRESENT }, ['node', 'mission-shell']],
]) {
  test(`flow: required ${suite} whose root is absent is exit 2 naming it, and the unselected suites do not run (US3-10)`, () => {
    const d = repo(files);
    const r = runner(d, { STORY_TEST_REQUIRED: suite });
    assert.equal(r.status, 2, quote(r.stdout));
    assert.match(r.stdout, new RegExp(`story-test: ${suite}: .*(absent|no files|ran 0)`));
    assert.match(r.stdout, new RegExp(`story-test: ${suite}: exit 2`));
    for (const s of present) didNotRun(r.stdout, s);
  });
}

test('flow: a required suite that ran zero files is exit 2 naming it, and the unselected suites do not run', () => {
  const d = repo({ 'a.test.mjs': PASSING, ...MS_PRESENT });
  rmSync(join(d, 'a.test.mjs'));
  const r = runner(d, { STORY_TEST_REQUIRED: 'node' });
  assert.equal(r.status, 2, quote(r.stdout));
  assert.match(r.stdout, /story-test: node: ran 0 of 1 files/);
  assert.match(r.stdout, /story-test: node: exit 2/);
  didNotRun(r.stdout, 'mission-shell');
});

test('flow: STORY_TEST_SUITES adds a suite to the required set, is logged, and an unselected suite still does not run (FR-009)', () => {
  const d = repo({ 'a.test.mjs': PASSING, 'scripts/contract/c.test.mjs': PASSING, ...MS_PRESENT });
  const r = runner(d, { STORY_TEST_REQUIRED: 'node', STORY_TEST_SUITES: 'contract' });
  assert.equal(r.status, 0, quote(r.stdout));
  assert.match(r.stdout, /story-test: override STORY_TEST_SUITES=contract honoured/);
  assert.match(r.stdout, /story-test: node: ran 1 of 1 files/);
  assert.match(r.stdout, /story-test: contract: ran 1 of 1 files/);
  didNotRun(r.stdout, 'mission-shell');
});

test('flow: the run set is logged with the required suites', () => {
  const d = twoSuites();
  const r = runner(d, { STORY_TEST_REQUIRED: 'contract' });
  assert.equal(r.status, 0, quote(r.stdout));
  assert.match(r.stdout, /story-test: run set: contract \(required: contract\)/);
  didNotRun(r.stdout, 'node');
});

test('hand run: the default leaves out a suite whose root is absent and logs that it did (D4)', () => {
  const d = repo({ 'a.test.mjs': PASSING });
  const r = runner(d, {});
  assert.equal(r.status, 0, quote(r.stdout));
  assert.match(r.stdout, /story-test: hand run: left out cargo \(no Cargo\.toml\)/);
  assert.match(r.stdout, /story-test: hand run: left out contract \(no tracked scripts\/contract\/\*\.test\.mjs\)/);
  assert.match(r.stdout, /story-test: hand run: left out mission-shell \(no packages\/mission-shell\)/);
  assert.match(r.stdout, /story-test: run set: node\b/);
});

// ---- the cargo suite's records (plan D12, data-model.md "Run result file", exit-mapping.md cargo row) ----
// A stub `cargo` on PATH serves recorded output: the `--no-run --message-format=json` build (JSON lines on stdout,
// cargo's own lines on stderr, its exit), the `--no-fail-fast` test run (cargo's human output, its exit) and
// `cargo metadata --no-deps --offline --format-version 1`. `@WT@` in the recorded output stands for the worktree and
// `@TD@` for CARGO_TARGET_DIR, as real cargo prints them. Every invocation is appended to `args`.
const CARGO_STUB = `#!/usr/bin/env bash
data="$STUB_CARGO_DATA"
printf '%s\\n' "$*" >> "$data/args"
sub() { sed -e "s#@WT@#$PWD#g" -e "s#@TD@#\${CARGO_TARGET_DIR:-}#g" "$1"; }
case "$1" in
  metadata)
    if [ -f "$data/metadata.json" ]; then sub "$data/metadata.json"; exit 0; fi
    echo "error: stub: no metadata" >&2; exit 101 ;;
  test)
    for a in "$@"; do
      if [ "$a" = --no-run ]; then
        [ -f "$data/build.err" ] && sub "$data/build.err" >&2
        [ -f "$data/build.json" ] && sub "$data/build.json"
        exit "$(cat "$data/build.code")"
      fi
    done
    [ -f "$data/test.out" ] && sub "$data/test.out"
    exit "$(cat "$data/test.code")" ;;
esac
echo "error: stub: unexpected cargo $*" >&2
exit 101
`;
const pkgId = (dir) => `path+file://@WT@/${dir}#0.1.0`;
const crateDir = (src) => src.split('/').slice(0, 2).join('/');
const hash = (name) => `${name}-${Buffer.from(name).toString('hex').padEnd(16, '0').slice(0, 16)}`;
// A compiler-artifact record of a test target (`target.kind` test) with its executable.
const artifact = (src, kind = ['test']) => {
  const name = src.split('/').pop().replace(/\.rs$/, '');
  return JSON.stringify({
    reason: 'compiler-artifact', package_id: pkgId(crateDir(src)), manifest_path: `@WT@/${crateDir(src)}/Cargo.toml`,
    target: { kind, crate_types: ['bin'], name, src_path: `@WT@/${src}`, edition: '2021', doc: false, doctest: false, test: true },
    profile: { opt_level: '0', debuginfo: 2, debug_assertions: true, overflow_checks: true, test: true }, features: [],
    filenames: [`@TD@/debug/deps/${hash(name)}`], executable: `@TD@/debug/deps/${hash(name)}`, fresh: false,
  });
};
// A compiler-message record, reported while compiling the test target `target`; spans are [file, is_primary].
const cmsg = (target, { level = 'error', code = null, message = 'cannot find function `two` in crate `fx`', spans = [[target, true]] } = {}) => JSON.stringify({
  reason: 'compiler-message', package_id: pkgId(crateDir(target)), manifest_path: `@WT@/${crateDir(target)}/Cargo.toml`,
  target: { kind: ['test'], crate_types: ['bin'], name: target.split('/').pop().replace(/\.rs$/, ''), src_path: `@WT@/${target}`, edition: '2021', doc: false, doctest: false, test: true },
  message: {
    rendered: `${level}${code ? `[${code}]` : ''}: ${message}\n`, $message_type: 'diagnostic', children: [], level, message,
    code: code ? { code, explanation: null } : null,
    spans: spans.map(([file_name, is_primary]) => ({ file_name, is_primary, byte_start: 0, byte_end: 1, line_start: 2, line_end: 2, column_start: 5, column_end: 9, text: [], label: null, suggested_replacement: null, suggestion_applicability: null, expansion: null })),
  },
});
const finished = (success) => JSON.stringify({ reason: 'build-finished', success });
const metadataOf = (dirs) => JSON.stringify({
  packages: dirs.map((dir) => ({ name: dir.split('/').pop(), version: '0.1.0', id: pkgId(dir), manifest_path: `@WT@/${dir}/Cargo.toml`, targets: [{ kind: ['lib'], crate_types: ['lib'], name: dir.split('/').pop(), src_path: `@WT@/${dir}/src/lib.rs` }] })),
  workspace_members: dirs.map(pkgId), workspace_default_members: dirs.map(pkgId), resolve: null, target_directory: '@TD@', version: 1, workspace_root: '@WT@',
});
// cargo's human output of the --no-fail-fast run: `binaries` are [src, failing], run in order, then the doc-tests.
const testOutput = (binaries, { docFail = false } = {}) => {
  const lines = ['    Finished `test` profile [unoptimized + debuginfo] target(s) in 0.02s'];
  const failedTargets = [];
  for (const [src, failing] of binaries) {
    const name = src.split('/').pop().replace(/\.rs$/, '');
    const shown = src.split('/').slice(2).join('/');
    lines.push(`     Running ${shown} (target/debug/deps/${hash(name)})`, '', 'running 1 test');
    if (failing) {
      lines.push(`test ${name}_case ... FAILED`, '', 'failures:', '', `---- ${name}_case stdout ----`, `thread '${name}_case' panicked at ${src}:2:10:`, 'assertion `left == right` failed', '', 'failures:', `    ${name}_case`, '', 'test result: FAILED. 0 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s', '', `error: test failed, to rerun pass \`-p ${src.split('/')[1]} --test ${name}\``);
      failedTargets.push(`-p ${src.split('/')[1]} --test ${name}`);
    } else {
      lines.push(`test ${name}_case ... ok`, '', 'test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.00s', '');
    }
  }
  lines.push('   Doc-tests fx', '', 'running 1 test');
  if (docFail) {
    lines.push('test crates/fx/src/lib.rs - one (line 1) ... FAILED', '', 'test result: FAILED. 0 passed; 1 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.10s', '', 'error: doctest failed, to rerun pass `-p fx --doc`');
    failedTargets.push('-p fx --doc');
  } else {
    lines.push('test crates/fx/src/lib.rs - one (line 1) ... ok', '', 'test result: ok. 1 passed; 0 failed; 0 ignored; 0 measured; 0 filtered out; finished in 0.10s', '');
  }
  if (failedTargets.length) lines.push(`error: ${failedTargets.length} target${failedTargets.length > 1 ? 's' : ''} failed:`, ...failedTargets.map((t) => `    \`${t}\``));
  return `${lines.join('\n')}\n`;
};
const FX_A = 'crates/fx/tests/a.rs';
const FX_B = 'crates/fx/tests/b.rs';
const FZ_FLAKY = 'crates/fz/tests/flaky.rs';
const FX_COMMON = 'crates/fx/tests/common/mod.rs';

// A cargo fixture repository (members crates/fx and crates/fz) with the stub cargo first on PATH. `build` is the
// recorded build ({json: [lines], err, code}); `test` the recorded run ({out, code}); `members` the metadata.
function cargoRepo({ build = { json: [], code: 0 }, test: run = { out: testOutput([]), code: 0 }, members = ['crates/fx', 'crates/fz'] } = {}) {
  const d = repo({
    'Cargo.toml': '[workspace]\nmembers = ["crates/fx", "crates/fz"]\nresolver = "2"\n',
    'crates/fx/Cargo.toml': '[package]\nname = "fx"\nversion = "0.1.0"\nedition = "2021"\n',
    'crates/fx/src/lib.rs': 'pub fn one() -> u32 {\n    1\n}\n',
    'crates/fz/Cargo.toml': '[package]\nname = "fz"\nversion = "0.1.0"\nedition = "2021"\n',
    'crates/fz/src/lib.rs': 'pub fn z() {}\n',
  });
  const stubBin = temp('story-cargo-bin-');
  const data = temp('story-cargo-data-');
  writeFileSync(join(stubBin, 'cargo'), CARGO_STUB);
  chmodSync(join(stubBin, 'cargo'), 0o755);
  writeFileSync(join(data, 'build.json'), build.json.map((l) => `${l}\n`).join(''));
  writeFileSync(join(data, 'build.err'), build.err ?? '');
  writeFileSync(join(data, 'build.code'), String(build.code));
  writeFileSync(join(data, 'test.out'), run.out);
  writeFileSync(join(data, 'test.code'), String(run.code));
  if (members) writeFileSync(join(data, 'metadata.json'), metadataOf(members));
  return { d, data, env: { PATH: `${stubBin}:${process.env.PATH}`, STUB_CARGO_DATA: data } };
}
// Runs the cargo suite with a result file; returns {r, out, cargo (the result file's cargo entry), text, args}.
function cargoRun({ d, data, env }, extra = {}) {
  const file = join(temp('story-result-'), 'result.json');
  const r = runner(d, { STORY_TEST_ONLY: 'cargo', STORY_TEST_RESULT: file, ...env, ...extra });
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  let cargo;
  try {
    cargo = JSON.parse(text).suites.cargo;
  } catch {
    cargo = null;
  }
  const args = existsSync(join(data, 'args')) ? readFileSync(join(data, 'args'), 'utf8') : '';
  return { r, out: quote(r.stdout), cargo, text, args };
}
const okBuild = (...srcs) => ({ json: [...srcs.map((s) => artifact(s)), finished(true)], code: 0 });
const failedBuild = (lines, err = 'error: could not compile `fx` (test "a") due to 1 previous error\n') => ({ json: [...lines, finished(false)], err, code: 101 });

test('cargo: builds with --no-run --message-format=json, then runs with --no-fail-fast, both --workspace --locked --offline', () => {
  const fx = cargoRepo({ build: okBuild(FX_A), test: { out: testOutput([[FX_A, false]]), code: 0 } });
  const { r, out, args, cargo } = cargoRun(fx);
  assert.equal(r.status, 0, out);
  const calls = args.split('\n').filter((l) => l.startsWith('test '));
  assert.deepEqual(calls, ['test --workspace --locked --offline --no-run --message-format=json', 'test --workspace --locked --offline --no-fail-fast'], args);
  assert.equal(cargo?.exit, 0, out);
});

test('cargo: two failing binaries under --no-fail-fast are both attributed through their Running lines (failed_binaries[])', () => {
  const fx = cargoRepo({ build: okBuild(FX_A, FX_B, FZ_FLAKY), test: { out: testOutput([[FX_A, true], [FX_B, false], [FZ_FLAKY, true]]), code: 101 } });
  const { r, out, cargo } = cargoRun(fx);
  assert.equal(r.status, 1, out);
  assert.equal(cargo?.exit, 1, out);
  assert.deepEqual(cargo?.test_targets, [{ package: 'fx', src: FX_A }, { package: 'fx', src: FX_B }, { package: 'fz', src: FZ_FLAKY }]);
  assert.deepEqual(cargo?.failed_binaries, [{ package: 'fx', src: FX_A }, { package: 'fz', src: FZ_FLAKY }]);
  assert.deepEqual(cargo?.orphan_tests, []);
  assert.equal(cargo?.build_errors, undefined, 'a successful build records no build_errors');
});

test('cargo: a doc-test failure alone keeps exit 1 and adds no failed binary', () => {
  const fx = cargoRepo({ build: okBuild(FX_A), test: { out: testOutput([[FX_A, false]], { docFail: true }), code: 101 } });
  const { r, out, cargo } = cargoRun(fx);
  assert.equal(r.status, 1, out);
  assert.equal(cargo?.exit, 1, out);
  assert.deepEqual(cargo?.test_targets, [{ package: 'fx', src: FX_A }]);
  assert.deepEqual(cargo?.failed_binaries, []);
});

test('cargo: a build error is exit 2 with its code, primary-span files and test targets; the failure note is no error', () => {
  const fx = cargoRepo({
    build: failedBuild([
      cmsg(FX_A, { code: 'E0425', spans: [[FX_A, true], ['crates/fx/src/lib.rs', false]] }),
      cmsg(FX_A, { level: 'failure-note', message: 'For more information about this error, try `rustc --explain E0425`.', spans: [] }),
    ]),
  });
  const { r, out, cargo } = cargoRun(fx, { STORY_TEST_OVERLAY: FX_A });
  assert.equal(r.status, 2, out);
  assert.equal(cargo?.exit, 2, out);
  assert.deepEqual(cargo?.build_errors, [{ code: 'E0425', files: [FX_A], targets: [FX_A] }]);
  assert.equal(cargo?.unattributed, 0);
  assert.deepEqual(cargo?.orphan_tests, []);
});

test('cargo: one error in a test module reported by two test targets is one error with both targets', () => {
  const fx = cargoRepo({
    build: failedBuild([
      cmsg(FX_A, { code: 'E0412', message: 'cannot find type `Gone` in this scope', spans: [[FX_COMMON, true]] }),
      cmsg(FX_B, { code: 'E0412', message: 'cannot find type `Gone` in this scope', spans: [[FX_COMMON, true]] }),
    ]),
  });
  const { r, out, cargo } = cargoRun(fx);
  assert.equal(r.status, 2, out);
  assert.deepEqual(cargo?.build_errors, [{ code: 'E0412', files: [FX_COMMON], targets: [FX_A, FX_B] }]);
});

for (const suffix of [' at compile time', '']) {
  test(`cargo: rustc's codeless "environment variable \`CARGO_BIN_EXE_<name>\` not defined${suffix}" is recorded with bin_exe and package`, () => {
    const fx = cargoRepo({ build: failedBuild([cmsg(FX_A, { message: `environment variable \`CARGO_BIN_EXE_fxbin\` not defined${suffix}` })]) });
    const { r, out, cargo } = cargoRun(fx);
    assert.equal(r.status, 2, out);
    assert.deepEqual(cargo?.build_errors, [{ code: null, bin_exe: 'fxbin', package: 'fx', files: [FX_A], targets: [FX_A] }]);
    assert.equal(cargo?.unattributed, 0);
  });
}

for (const [name, line] of [
  ['a syntax error (no code)', cmsg(FX_A, { message: 'expected one of `!`, `.`, `::`, `;`, `?`, `{`, `}`, or an operator, found `x`' })],
  ['another codeless environment-variable error', cmsg(FX_A, { message: 'environment variable `FX_HOME` not defined at compile time' })],
  ['an error without a primary span', cmsg(FX_A, { code: 'E0425', spans: [[FX_A, false]] })],
]) {
  test(`cargo: ${name} counts in unattributed and is no build error`, () => {
    const fx = cargoRepo({ build: failedBuild([line]) });
    const { r, out, cargo } = cargoRun(fx);
    assert.equal(r.status, 2, out);
    assert.deepEqual(cargo?.build_errors, []);
    assert.equal(cargo?.unattributed, 1, out);
  });
}

test('cargo: a failed build with no compiler message (cargo itself failed) is exit 2 and never reads as attributed', () => {
  const fx = cargoRepo({ build: { json: [], err: 'error: failed to load manifest for workspace member `crates/fx`\n', code: 101 } });
  const { r, out, cargo } = cargoRun(fx);
  assert.equal(r.status, 2, out);
  assert.deepEqual(cargo?.build_errors, []);
  assert.ok(cargo?.unattributed >= 1, `unattributed: ${JSON.stringify(cargo)}`);
});

test('cargo: an overlaid test file in no workspace member is exit 2 with the file named, never 0 (amendment 5)', () => {
  const orphan = 'crates/fn/tests/a.rs';
  const fx = cargoRepo({ build: okBuild(FX_A), test: { out: testOutput([[FX_A, false]]), code: 0 } });
  const { r, out, cargo, args } = cargoRun(fx, { STORY_TEST_OVERLAY: `${FX_A}\n${orphan}\ncrates/fx/src/lib.rs\n` });
  assert.equal(r.status, 2, out);
  assert.equal(cargo?.exit, 2, out);
  assert.deepEqual(cargo?.orphan_tests, [orphan]);
  assert.deepEqual(cargo?.test_targets, [{ package: 'fx', src: FX_A }]);
  assert.deepEqual(cargo?.failed_binaries, []);
  assert.match(r.stdout, /story-test: cargo: crates\/fn\/tests\/a\.rs: not in a workspace member package; its tests did not run/);
  assert.match(args, /^metadata --no-deps --offline --format-version 1$/m);
});

test('cargo: overlaid test files of workspace members are no orphans', () => {
  const fx = cargoRepo({ build: okBuild(FX_A, FZ_FLAKY), test: { out: testOutput([[FX_A, false], [FZ_FLAKY, false]]), code: 0 } });
  const { r, out, cargo } = cargoRun(fx, { STORY_TEST_OVERLAY: `${FX_A}\n${FZ_FLAKY}\n` });
  assert.equal(r.status, 0, out);
  assert.deepEqual(cargo?.orphan_tests, []);
});

test('cargo: with STORY_TEST_OVERLAY set and cargo metadata failing, the suite is exit 2, saying so', () => {
  const fx = cargoRepo({ build: okBuild(FX_A), test: { out: testOutput([[FX_A, false]]), code: 0 }, members: null });
  const { r, out, cargo } = cargoRun(fx, { STORY_TEST_OVERLAY: FX_A });
  assert.equal(r.status, 2, out);
  assert.equal(cargo?.exit, 2, out);
  assert.match(r.stdout, /story-test: cargo: .*cargo metadata/);
});

test('cargo: every path in the cargo entry is worktree-relative; a path outside the worktree is written as null (C7)', () => {
  const elsewhere = join(temp('story-elsewhere-'), 'src/x.rs');
  const outsideTarget = JSON.parse(cmsg(FX_B, { code: 'E0433', spans: [[FX_B, true]] }));
  outsideTarget.target.src_path = elsewhere;
  const fx = cargoRepo({
    build: failedBuild([
      cmsg(FX_A, { code: 'E0425', spans: [[elsewhere, true]] }),
      JSON.stringify(outsideTarget),
    ]),
  });
  const { r, out, cargo, text } = cargoRun(fx);
  assert.equal(r.status, 2, out);
  assert.deepEqual(cargo?.build_errors, [
    { code: 'E0425', files: [null], targets: [FX_A] },
    { code: 'E0433', files: [FX_B], targets: [null] },
  ]);
  assert.equal(text.includes(fx.d), false, 'the result file holds the worktree path');
  assert.equal(text.includes(dirname(elsewhere)), false, 'the result file holds a path outside the worktree');
});

test('cargo: the test targets and failed binaries of a run are worktree-relative even with CARGO_TARGET_DIR outside the worktree', () => {
  const fx = cargoRepo({ build: okBuild(FX_A), test: { out: testOutput([[FX_A, true]]), code: 101 } });
  const { r, out, cargo, text } = cargoRun(fx, { STORY_CARGO_TARGET_DIR: temp('story-target-') });
  assert.equal(r.status, 1, out);
  assert.deepEqual(cargo?.failed_binaries, [{ package: 'fx', src: FX_A }]);
  assert.equal(text.includes(tmpdir()), false, text);
});

// ---- FR-018's records (plan D14, D6 STORY_MODULE_LOG; data-model.md "Run result file"; analysis C1) ----
// The hook's second per-file log: one JSON line per ERR_MODULE_NOT_FOUND for a relative or path specifier, with the
// specifier as written, the importer, the resolved path and own_process (the process's entry is the test file in
// STORY_TEST_FILE; a child the test starts records false). It changes no exit.
test('hook: each relative miss is one STORY_MODULE_LOG record {specifier, importer, resolved, own_process}; the exit is unchanged', () => {
  const d = repo({
    'main.mjs': [
      "import { spawnSync } from 'node:child_process';",
      "import { createRequire } from 'node:module';",
      'const require = createRequire(import.meta.url);',
      "try { await import('./lib/absent.mjs'); } catch {}",
      "try { await import('story-fixture-bare-absent'); } catch {}",
      "try { require('./lib/cjs-absent.js'); } catch {}",
      "const r = spawnSync(process.execPath, ['child.mjs'], { stdio: 'ignore' });",
      "process.stdout.write(`child ${r.status}\\n`);",
      '',
    ].join('\n'),
    'child.mjs': "await import('./lib/gone.mjs');\n",
  });
  const logs = temp('story-module-log-');
  const [modules, missing] = [join(logs, 'modules.log'), join(logs, 'missing.log')];
  writeFileSync(modules, '');
  writeFileSync(missing, '');
  const hook = pathToFileURL(join(BIN, 'story-missing-hook.mjs')).href;
  const r = spawnSync(process.execPath, ['main.mjs'], { cwd: d, encoding: 'utf8', env: storyEnv({ NODE_OPTIONS: `--import=${hook}`, STORY_MISSING_LOG: missing, STORY_MODULE_LOG: modules, STORY_TEST_FILE: 'main.mjs' }) });
  assert.equal(r.status, 0, quote(r.stderr));
  assert.match(r.stdout, /child 1/);
  const records = readFileSync(modules, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  // Paths are compared with the fixture directory as its real path (the resolved files do not exist).
  const rd = realpathSync(d);
  const real = (p) => (typeof p === 'string' && p.startsWith(`${d}/`) ? `${rd}${p.slice(d.length)}` : p);
  assert.deepEqual(records.map((rec) => ({ ...rec, importer: real(rec.importer), resolved: real(rec.resolved) })), [
    { specifier: './lib/absent.mjs', importer: join(rd, 'main.mjs'), resolved: join(rd, 'lib/absent.mjs'), own_process: true },
    { specifier: './lib/gone.mjs', importer: join(rd, 'child.mjs'), resolved: join(rd, 'lib/gone.mjs'), own_process: false },
  ]);
  assert.match(readFileSync(missing, 'utf8'), /story-fixture-bare-absent/, 'the bare miss still goes to the missing-package log only');
});

// The runner's per-file node and contract entries, from real node --test runs of plain fixture files.
const NODE_MOD = {
  'test/new.test.mjs': "import { test } from 'node:test';\nimport { value } from '../lib/new.mjs';\ntest('new', () => { value(); });\n",
  'test/ok.test.mjs': PASSING,
  'test/fail.test.mjs': "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\ntest('fails', () => { assert.equal(1, 2); });\n",
  'test/child.mjs': "await import('../lib/gone.mjs');\n",
  'test/child.test.mjs': "import assert from 'node:assert/strict';\nimport { spawnSync } from 'node:child_process';\nimport { test } from 'node:test';\ntest('child', () => {\n  const r = spawnSync(process.execPath, ['test/child.mjs'], { encoding: 'utf8' });\n  process.stdout.write(r.stderr);\n  assert.equal(r.status, 0);\n});\n",
  // An ESM module-not-found line that no hook record matches (as from a child that dropped the hook).
  'test/fake.test.mjs': "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\ntest('fake', () => {\n  const wt = process.cwd();\n  console.log(`Error [ERR_MODULE_NOT_FOUND]: Cannot find module '${wt}/lib/fake.mjs' imported from ${wt}/test/fake.test.mjs`);\n  assert.equal(1, 2);\n});\n",
  'scripts/contract/c.test.mjs': "import { test } from 'node:test';\nimport { c } from './absent.mjs';\ntest('c', () => { c(); });\n",
};
test('node and contract: the result file has a per-file entry {exit, signals, module_errors} with own_process, worktree-relative', () => {
  const d = repo(NODE_MOD);
  const file = join(temp('story-result-'), 'result.json');
  const r = runner(d, { STORY_TEST_RESULT: file });
  assert.equal(r.status, 2, quote(r.stdout));
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const result = text ? JSON.parse(text) : null;
  const none = { signals: [], module_errors: [] };
  assert.deepEqual(result?.suites?.node?.files, {
    'test/new.test.mjs': { exit: 2, signals: ['module-not-found'], module_errors: [{ specifier: '../lib/new.mjs', importer: 'test/new.test.mjs', resolved: 'lib/new.mjs', own_process: true }] },
    'test/ok.test.mjs': { exit: 0, ...none },
    'test/fail.test.mjs': { exit: 1, ...none },
    'test/child.test.mjs': { exit: 2, signals: ['module-not-found'], module_errors: [{ specifier: '../lib/gone.mjs', importer: 'test/child.mjs', resolved: 'lib/gone.mjs', own_process: false }] },
    'test/fake.test.mjs': { exit: 2, signals: ['other'], module_errors: [] },
  }, defang(text));
  assert.deepEqual(result?.suites?.contract?.files, {
    'scripts/contract/c.test.mjs': { exit: 2, signals: ['module-not-found'], module_errors: [{ specifier: './absent.mjs', importer: 'scripts/contract/c.test.mjs', resolved: 'scripts/contract/absent.mjs', own_process: true }] },
  }, defang(text));
  assert.equal(result?.suites?.node?.exit, 2);
  assert.equal(text.includes(d), false, 'the result file holds the worktree path');
  assert.equal(text.includes(realpathSync(d)), false, 'the result file holds the worktree real path');
  assert.match(r.stdout, /story-test: node: test\/new\.test\.mjs exit 2/);
  assert.match(r.stdout, /story-test: node: test\/fail\.test\.mjs exit 1 \(assertion failures\)/);
});

test('node: a skipped file and a CommonJS miss get their own signals', () => {
  const d = repo({
    'needs.test.mjs': "import 'story-fixture-static-absent';\nimport { test } from 'node:test';\ntest('x', () => {});\n",
    'cjs.test.mjs': "import { createRequire } from 'node:module';\nimport { test } from 'node:test';\nconst require = createRequire(import.meta.url);\ntest('cjs', () => { require('./absent.cjs'); });\n",
  });
  const file = join(temp('story-result-'), 'result.json');
  const r = runner(d, { STORY_TEST_RESULT: file });
  assert.equal(r.status, 2, quote(r.stdout));
  const files = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8'))?.suites?.node?.files : null;
  assert.deepEqual(files?.['needs.test.mjs'], { exit: 2, signals: ['skipped'], module_errors: [] }, JSON.stringify(files));
  assert.deepEqual(files?.['cjs.test.mjs'], { exit: 2, signals: ['commonjs-module-not-found'], module_errors: [] }, JSON.stringify(files));
});

// svelte-check TS2307: the specifier's TypeScript candidates (FR-018 condition 2), worktree-relative; a candidate
// outside the worktree is dropped.
for (const [name, file, spec, want] of [
  ['a .js specifier', 'test/types/a.test.ts', './helper.js', ['test/types/helper.js', 'test/types/helper.ts', 'test/types/helper.tsx']],
  ['a .mjs specifier', 'test/types/a.test.ts', './helper.mjs', ['test/types/helper.mjs', 'test/types/helper.mts']],
  ['a .cjs specifier', 'test/types/a.test.ts', './helper.cjs', ['test/types/helper.cjs', 'test/types/helper.cts']],
  ['an extensionless specifier', 'test/logic/a.test.ts', '../../src/core/new', ['src/core/new', 'src/core/new.ts', 'src/core/new.tsx', 'src/core/new/index.ts']],
  ['a specifier that leaves the worktree', 'test/logic/a.test.ts', '../../../../../../../../../../../../story-outside', []],
]) {
  test(`mission-shell: svelte-check TS2307 for ${name} records its candidates`, () => {
    const d = msRepo();
    stubs(d, { diags: [diag(file, 2307, `Cannot find module '${spec}' or its corresponding type declarations.`)] });
    const { r, out, result, text } = msRun(d);
    assert.equal(r.status, 2, out);
    assert.deepEqual(tools(result)?.svelte_check?.files?.[`${MS}/${file}`], {
      exit: 2,
      signals: ['module-not-found'],
      module_errors: [{ specifier: spec, importer: `${MS}/${file}`, candidates: want.map((p) => `${MS}/${p}`) }],
    }, defang(text));
    assert.equal(text.includes(d), false, 'the result file holds the worktree path');
  });
}

test('mission-shell: a svelte-check problem at tool level is recorded in problems next to the files', () => {
  const d = msRepo();
  const data = stubs(d);
  writeFileSync(join(data, 'sc.out'), `${[START(d), diag('test/logic/a.test.ts', 2307, "Cannot find module '../../src/core/new' or its corresponding type declarations."), COMPLETED(2)].join('\n')}\n`);
  writeFileSync(join(data, 'sc.code'), '1');
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.deepEqual(tools(result)?.svelte_check?.problems, ['COMPLETED counts 2 diagnostics, 1 parsed']);
});

// vitest `logic`: the module errors of a file-level import error, from vitest 4's wording (and vite's second form).
test('mission-shell: a logic file-level import error of a .js specifier records its candidates', () => {
  const d = msRepo();
  stubs(d, { report: [...LOGIC_PASS, { file: B, status: 'failed', message: `Cannot find module '../../src/core/new.js' imported from ${join(d, MS, B)}`, assertions: [] }] });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.deepEqual(tools(result)?.logic?.files?.[`${MS}/${B}`]?.module_errors, [{ specifier: '../../src/core/new.js', importer: `${MS}/${B}`, candidates: [`${MS}/src/core/new.js`, `${MS}/src/core/new.ts`, `${MS}/src/core/new.tsx`] }]);
});

test("mission-shell: a logic file-level import error in vite's Failed to resolve import form records its module error", () => {
  const d = msRepo();
  stubs(d, { report: [...LOGIC_PASS, { file: B, status: 'failed', message: `${RESOLVE_IMPORT} "../../src/core/new" from "${B}". Does the file exist?`, assertions: [] }] });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.deepEqual(tools(result)?.logic?.files?.[`${MS}/${B}`], {
    exit: 2,
    signals: ['module-not-found'],
    module_errors: [{ specifier: '../../src/core/new', importer: `${MS}/${B}`, candidates: [`${MS}/src/core/new`, `${MS}/src/core/new.ts`, `${MS}/src/core/new.tsx`, `${MS}/src/core/new/index.ts`] }],
  });
});

for (const [name, message] of [
  ['an importer outside the worktree', () => `Cannot find module '../../src/core/new' imported from ${join(tmpdir(), 'story-elsewhere/b.test.ts')}`],
  ['a message whose importer cannot be parsed', () => 'Error: Failed to load url /src/core/new (resolved id: /src/core/new). Does the file exist?'],
]) {
  test(`mission-shell: a logic file-level module-not-found with ${name} gets signal other and no module error`, () => {
    const d = msRepo();
    stubs(d, { report: [...LOGIC_PASS, { file: B, status: 'failed', message: message(), assertions: [] }] });
    const { r, out, result, text } = msRun(d);
    assert.equal(r.status, 2, out);
    assert.deepEqual(tools(result)?.logic?.files?.[`${MS}/${B}`], { exit: 2, signals: ['other'] }, defang(text));
    assert.equal(text.includes(tmpdir()), false, 'the result file holds a temporary path');
  });
}

// Unhandled errors (PLAN-FRESH-2-002): the story reporter's record, apart from the JSON report.
test('mission-shell: an unhandled error the story reporter records makes logic 2 next to an import error, worktree-relative', () => {
  const d = msRepo();
  stubs(d, {
    report: [...LOGIC_PASS, { file: B, status: 'failed', message: `Cannot find module '../../src/core/new' imported from ${join(d, MS, B)}`, assertions: [] }],
    unhandled: [`Error: boom at ${join(d, MS, 'test/logic/a.test.ts')}:3:9`],
  });
  const { r, out, result, text } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.deepEqual(tools(result)?.logic?.unhandled, [`Error: boom at ${MS}/test/logic/a.test.ts:3:9`]);
  assert.equal(tools(result)?.logic?.exit, 2);
  assert.match(out, /story-test: mission-shell: logic: unusable: unhandled error: Error: boom/);
  assert.equal(text.includes(d), false, 'the result file holds the worktree path');
});

test('mission-shell: an unhandled error alone, with every file passing, makes logic 2', () => {
  const d = msRepo();
  stubs(d, { unhandled: ['Error: late rejection'], vtCode: 1 });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.deepEqual(tools(result)?.logic?.unhandled, ['Error: late rejection']);
});

test('mission-shell: no record from the story reporter fails closed: logic 2 with an unhandled entry saying so', () => {
  const d = msRepo();
  stubs(d, { unhandled: null });
  const { r, out, result } = msRun(d);
  assert.equal(r.status, 2, out);
  assert.equal(tools(result)?.logic?.unhandled?.length, 1, JSON.stringify(tools(result)?.logic));
  assert.match(tools(result).logic.unhandled[0], /story reporter/);
});

test('story-vitest-reporter: onTestRunEnd writes the unhandled errors (message only) to STORY_VITEST_UNHANDLED', async () => {
  const out = join(temp('story-reporter-'), 'unhandled.json');
  const reporter = await import(pathToFileURL(join(BIN, 'story-vitest-reporter.mjs')).href).catch(() => ({}));
  assert.equal(typeof reporter.default, 'function', 'tooling/speckit/bin/story-vitest-reporter.mjs has no default export (the reporter class)');
  const before = process.env.STORY_VITEST_UNHANDLED;
  process.env.STORY_VITEST_UNHANDLED = out;
  try {
    await new reporter.default().onTestRunEnd([], [{ name: 'Error', message: 'zz-unhandled', type: 'Unhandled Rejection', stack: 'at x' }], 'failed');
  } finally {
    if (before === undefined) delete process.env.STORY_VITEST_UNHANDLED;
    else process.env.STORY_VITEST_UNHANDLED = before;
  }
  assert.deepEqual(JSON.parse(readFileSync(out, 'utf8')), { unhandled: ['zz-unhandled'] });
});

// The per-file classification prints every file's output and verdict through a pipe that a slow reader drains (the
// flow's redactor): a large output must not cut the suite's summary lines from the log.
test('node: a large file output read through a slow pipe keeps every verdict and the suite summary in the log', () => {
  const big = "import { test } from 'node:test';\ntest('loud', () => { for (let i = 0; i < 4000; i++) console.log(`line ${i} ${'x'.repeat(200)}`); });\n";
  const d = repo({ 'a-loud.test.mjs': big, 'b-quiet.test.mjs': PASSING });
  const r = spawnSync('bash', ['-c', 'bash "$1" | { sleep 2; cat; }', '_', RUNNER], { cwd: d, encoding: 'utf8', env: storyEnv(), maxBuffer: 64 * 1024 * 1024 });
  assert.equal(r.status, 0, quote(r.stderr));
  assert.match(r.stdout, /story-test: node: a-loud\.test\.mjs exit 0/);
  assert.match(r.stdout, /story-test: node: b-quiet\.test\.mjs exit 0/);
  assert.match(r.stdout, /story-test: node: ran 2 of 2 files/);
  assert.match(r.stdout, /story-test: node: exit 0/);
});

// ---- the suite studio-rules (specs/030 plan D17, contracts/story-suite.md "Tests") ----
// Made-up packages stand in for Playwright and Vite, so no browser and no install is needed. Each bundle tries its
// packages and goes on without them, as the real two do with bufferutil and fsevents.
const RULES = 'packages/studio-rules';
const RULES_TEST = `${RULES}/test/browser/a.test.mjs`;
const HELPERS = ['bufferutil', 'fsevents'];
const tries = (names) => `for (const name of ${JSON.stringify(names)}) {\n  try { require(name); } catch { /* optional */ }\n}\n`;
const cjsLib = (name, file, names) => ({
  [`node_modules/${name}/package.json`]: JSON.stringify({ name, version: '1.0.0', main: file }),
  [`node_modules/${name}/${file}`]: `${tries(names)}module.exports = { ready: true };\n`,
});
const esmLib = (name, file, names, dir = `node_modules/${name}`) => ({
  [`${dir}/package.json`]: JSON.stringify({ name, version: '1.0.0', type: 'module', main: 'main.js' }),
  [`${dir}/main.js`]: `export { default } from './${file}';\n`,
  [`${dir}/${file}`]: `import { createRequire } from 'node:module';\nconst require = createRequire(import.meta.url);\n${tries(names)}for (const name of ${JSON.stringify(names)}) await import(name).catch(() => null);\nexport default { ready: true };\n`,
});
// The two importers of the exception: [package, its files for the packages it tries].
const BUNDLES = [
  ['playwright-core', (names) => cjsLib('playwright-core', 'lib/utilsBundle.js', names)],
  ['vite', (names) => esmLib('vite', 'dist/node/chunks/chunk.js', names)],
];
const libTest = (lib, { fails }) => `import assert from 'node:assert/strict';\nimport { test } from 'node:test';\nimport lib from '${lib}';\ntest('uses the library', () => { assert.equal(lib.ready, ${!fails}); });\n`;
// Runs the runner (a flow run of the suite studio-rules unless `env` says otherwise); its log is defanged, and the
// result file is parsed.
function rulesRun(d, env = { STORY_TEST_REQUIRED: 'studio-rules' }) {
  const file = join(temp('story-result-'), 'result.json');
  const r = runner(d, { STORY_TEST_RESULT: file, ...env });
  return { status: r.status, out: defang(r.stdout), suites: existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).suites : null };
}
const escaped = (text) => text.replace(/[.+^${}()|[\]\\/]/g, '\\$&');
const fileExit = (out, suite, file, exit) => assert.match(out, new RegExp(`story-test: ${suite}: ${escaped(file)} exit ${exit}\\b`));
// The file is 2 because of exactly these missing packages.
const missingExit = (out, suite, file, names) => assert.match(out, new RegExp(`story-test: ${suite}: ${escaped(file)} exit 2 \\(missing packages[^:]*: ${names.join(' ')}\\)`));

for (const [lib, files] of BUNDLES) {
  test(`studio-rules: an assertion fails and ${lib} tried bufferutil and fsevents: exit 1`, () => {
    const { status, out, suites } = rulesRun(repo({ ...files(HELPERS), [RULES_TEST]: libTest(lib, { fails: true }) }));
    assert.equal(status, 1, out);
    fileExit(out, 'studio-rules', RULES_TEST, 1);
    assert.deepEqual(suites, { 'studio-rules': { exit: 1, files: { [RULES_TEST]: { exit: 1, signals: [], module_errors: [] } } } });
  });

  test(`studio-rules: the test passes and ${lib} tried bufferutil and fsevents: exit 0`, () => {
    const { status, out } = rulesRun(repo({ ...files(HELPERS), [RULES_TEST]: libTest(lib, { fails: false }) }));
    assert.equal(status, 0, out);
    fileExit(out, 'studio-rules', RULES_TEST, 0);
    assert.match(out, /story-test: studio-rules: ran 1 of 1 files/);
  });

  test(`studio-rules: an assertion fails and ${lib} tried another missing package too: exit 2, naming only that one`, () => {
    const { status, out } = rulesRun(repo({ ...files([...HELPERS, 'story-fixture-other-absent']), [RULES_TEST]: libTest(lib, { fails: true }) }));
    assert.equal(status, 2, out);
    missingExit(out, 'studio-rules', RULES_TEST, ['story-fixture-other-absent']);
  });

  test(`node: an assertion fails and ${lib} tried bufferutil and fsevents: exit 2, as before`, () => {
    const { status, out } = rulesRun(repo({ ...files(HELPERS), 'a.test.mjs': libTest(lib, { fails: true }) }), { STORY_TEST_REQUIRED: 'node' });
    assert.equal(status, 2, out);
    missingExit(out, 'node', 'a.test.mjs', HELPERS);
  });
}

test('studio-rules: its tests get the browser cache as PLAYWRIGHT_BROWSERS_PATH; the tests of node do not', () => {
  const source = (want) => `import assert from 'node:assert/strict';\nimport { test } from 'node:test';\ntest('the cache', () => { assert.equal(process.env.PLAYWRIGHT_BROWSERS_PATH, ${want}); });\n`;
  const d = repo({ [RULES_TEST]: source("'/made-up/cache'"), 'a.test.mjs': source('undefined') });
  for (const cache of [{ STORY_BROWSER_CACHE: '/made-up/cache' }, { STORY_BROWSER_CACHE: '', PLAYWRIGHT_BROWSERS_PATH: '/made-up/cache' }]) {
    const { status, out } = rulesRun(d, { STORY_TEST_REQUIRED: 'node,studio-rules', ...cache });
    assert.equal(status, 0, out);
  }
});

test('studio-rules: the importer counts by its real path: vite in a pnpm store, reached through a link, is exit 1', () => {
  const store = 'node_modules/.pnpm/vite@1.0.0/node_modules/vite';
  const d = repo({ ...esmLib('vite', 'dist/node/chunks/chunk.js', HELPERS, store), [RULES_TEST]: libTest('vite', { fails: true }) });
  mkdirSync(join(d, RULES, 'node_modules'), { recursive: true });
  symlinkSync(join(d, store), join(d, RULES, 'node_modules/vite'), 'dir');
  const { status, out } = rulesRun(d);
  assert.equal(status, 1, out);
  fileExit(out, 'studio-rules', RULES_TEST, 1);
});

for (const [name, lib, files] of [
  ['another package', 'story-fixture-ws', cjsLib('story-fixture-ws', 'index.js', HELPERS)],
  ['a package whose name only ends in playwright-core', 'story-playwright-core', cjsLib('story-playwright-core', 'lib/utilsBundle.js', HELPERS)],
  ['a directory playwright-core/lib inside another package', 'story-fixture-wrap', cjsLib('story-fixture-wrap', 'playwright-core/lib/utilsBundle.js', HELPERS)],
  ['playwright-core outside its lib directory', 'playwright-core', cjsLib('playwright-core', 'index.js', HELPERS)],
  ['vite outside its dist/node directory', 'vite', esmLib('vite', 'dist/client/chunk.js', HELPERS)],
]) {
  test(`studio-rules: an assertion fails and bufferutil and fsevents are tried by ${name}: exit 2`, () => {
    const { status, out } = rulesRun(repo({ ...files, [RULES_TEST]: libTest(lib, { fails: true }) }));
    assert.equal(status, 2, out);
    missingExit(out, 'studio-rules', RULES_TEST, HELPERS);
  });
}

// The package's own files never use the exception, also when the test passes because the import is caught.
const OWN = `${RULES}/src/logic/own.mjs`;
const OWN_USER = "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\nimport { load } from '../../src/logic/own.mjs';\ntest('own', async () => { assert.equal(await load(), 1); });\n";
for (const helper of HELPERS) {
  for (const [name, files] of [
    ['a test, caught', { [RULES_TEST]: `import { test } from 'node:test';\ntest('own', async () => { await import('${helper}').catch(() => null); });\n` }],
    ['a test, not caught', { [RULES_TEST]: `import { test } from 'node:test';\ntest('own', async () => { await import('${helper}'); });\n` }],
    ['a source file, caught', { [OWN]: `export const load = () => import('${helper}').then(() => 0, () => 1);\n`, [RULES_TEST]: OWN_USER }],
    ['a source file, not caught', { [OWN]: `export const load = () => import('${helper}');\n`, [RULES_TEST]: OWN_USER }],
  ]) {
    test(`studio-rules: ${helper} imported by ${name}: exit 2`, () => {
      const { status, out } = rulesRun(repo(files));
      assert.equal(status, 2, out);
      missingExit(out, 'studio-rules', RULES_TEST, [helper]);
    });
  }
}

test('studio-rules: a source file of the package behind a link named playwright-core is no exception: exit 2', () => {
  const d = repo({ [`${RULES}/src/fake/package.json`]: '{"name":"playwright-core","main":"lib/utilsBundle.js"}\n', [`${RULES}/src/fake/lib/utilsBundle.js`]: `${tries(HELPERS)}module.exports = { ready: true };\n`, [RULES_TEST]: libTest('playwright-core', { fails: true }) });
  mkdirSync(join(d, 'node_modules'));
  symlinkSync(join(d, RULES, 'src/fake'), join(d, 'node_modules/playwright-core'), 'dir');
  const { status, out } = rulesRun(d);
  assert.equal(status, 2, out);
  missingExit(out, 'studio-rules', RULES_TEST, HELPERS);
});

// The runner tells the hook the suite in STORY_HOOK_SUITE, which it clears first and sets for each file.
test('hook: STORY_HOOK_SUITE=studio-rules leaves out only the exception; any other value, or none, leaves out nothing', () => {
  const d = repo({ ...cjsLib('playwright-core', 'lib/utilsBundle.js', [...HELPERS, 'story-fixture-other-absent']), 'main.cjs': "require('playwright-core');\n" });
  const hook = pathToFileURL(join(BIN, 'story-missing-hook.mjs')).href;
  const logged = (env) => {
    const log = join(temp('story-hook-log-'), 'missing.log');
    writeFileSync(log, '');
    const r = spawnSync(process.execPath, ['main.cjs'], { cwd: d, encoding: 'utf8', env: storyEnv({ NODE_OPTIONS: `--import=${hook}`, STORY_MISSING_LOG: log, ...env }) });
    assert.equal(r.status, 0, quote(r.stderr));
    return [...new Set(readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).package))];
  };
  const everything = [...HELPERS, 'story-fixture-other-absent'];
  assert.deepEqual(logged({}), everything);
  assert.deepEqual(logged({ STORY_HOOK_SUITE: 'node' }), everything);
  assert.deepEqual(logged({ STORY_HOOK_SUITE: 'studio-rules' }), ['story-fixture-other-absent']);
});

test("a caller's STORY_HOOK_SUITE has no effect: node stays 2 and studio-rules stays 1", () => {
  const [lib, files] = BUNDLES[0];
  const d = repo({ ...files(HELPERS), 'a.test.mjs': libTest(lib, { fails: true }), 'scripts/contract/c.test.mjs': libTest(lib, { fails: true }), [RULES_TEST]: libTest(lib, { fails: true }) });
  for (const [suite, file] of [['node', 'a.test.mjs'], ['contract', 'scripts/contract/c.test.mjs']]) {
    const other = rulesRun(d, { STORY_TEST_REQUIRED: suite, STORY_HOOK_SUITE: 'studio-rules' });
    assert.equal(other.status, 2, other.out);
    missingExit(other.out, suite, file, HELPERS);
  }
  const rules = rulesRun(d, { STORY_TEST_REQUIRED: 'studio-rules', STORY_HOOK_SUITE: 'node' });
  assert.equal(rules.status, 1, rules.out);
});

test('node, contract and studio-rules in one run: each file runs once in its own suite, and only studio-rules has the exception', () => {
  const [lib, files] = BUNDLES[1];
  const { status, out, suites } = rulesRun(repo({ ...files(HELPERS), 'a.test.mjs': libTest(lib, { fails: true }), 'scripts/contract/c.test.mjs': PASSING, 'packages/studio-rules-other/b.test.mjs': PASSING, [`${RULES}/root.test.mjs`]: PASSING, [RULES_TEST]: libTest(lib, { fails: true }) }), {});
  assert.equal(status, 2, out);
  const exits = Object.fromEntries(Object.entries(suites ?? {}).map(([id, s]) => [id, Object.fromEntries(Object.entries(s.files).map(([f, e]) => [f, e.exit]))]));
  assert.deepEqual(exits, {
    node: { 'a.test.mjs': 2, 'packages/studio-rules-other/b.test.mjs': 0 },
    contract: { 'scripts/contract/c.test.mjs': 0 },
    'studio-rules': { [`${RULES}/root.test.mjs`]: 0, [RULES_TEST]: 1 },
  });
});

test('studio-rules: a missing relative module is exit 2 with the record node gets', () => {
  const { status, out, suites } = rulesRun(repo({ [RULES_TEST]: "import { test } from 'node:test';\nimport { value } from '../../src/new.mjs';\ntest('new', () => { value(); });\n" }));
  assert.equal(status, 2, out);
  assert.deepEqual(suites?.['studio-rules']?.files, {
    [RULES_TEST]: { exit: 2, signals: ['module-not-found'], module_errors: [{ specifier: '../../src/new.mjs', importer: RULES_TEST, resolved: `${RULES}/src/new.mjs`, own_process: true }] },
  });
});

test('STORY_TEST_NODE_FILES picks files of studio-rules as it does for node', () => {
  const d = repo({ [RULES_TEST]: PASSING, [`${RULES}/root.test.mjs`]: PASSING });
  const { status, out } = rulesRun(d, { STORY_TEST_ONLY: 'studio-rules', STORY_TEST_NODE_FILES: RULES_TEST });
  assert.equal(status, 0, out);
  assert.match(out, /story-test: studio-rules: ran 1 of 1 files/);
  fileExit(out, 'studio-rules', RULES_TEST, 0);
});

test('hand run: without packages/studio-rules the suite is left out and named', () => {
  const { status, out } = rulesRun(repo({ 'a.test.mjs': PASSING }), {});
  assert.equal(status, 0, out);
  assert.match(out, /story-test: hand run: left out studio-rules \(no packages\/studio-rules\)/);
  didNotRun(out, 'studio-rules');
});

for (const [name, files, env] of [
  ['the package but no test file, in a hand run', { 'a.test.mjs': PASSING, [`${RULES}/package.json`]: '{"name":"fx-rules","private":true}\n' }, {}],
  ['the package but no test file, in a flow run', { [`${RULES}/package.json`]: '{"name":"fx-rules","private":true}\n' }, { STORY_TEST_REQUIRED: 'studio-rules' }],
  ['no package, in a flow run', { 'a.test.mjs': PASSING }, { STORY_TEST_REQUIRED: 'studio-rules' }],
]) {
  test(`studio-rules with ${name} is exit 2, naming the suite`, () => {
    const { status, out } = rulesRun(repo(files), env);
    assert.equal(status, 2, out);
    assert.match(out, /story-test: studio-rules: .*(no files|absent|ran 0)/);
    assert.match(out, /story-test: studio-rules: exit 2/);
  });
}

// ---- the mission-ui suite (specs/032 plan D1, D2, D4, D5, D6; contracts/exit-mapping.md, data-model.md) ----
// A fixture repository laid out as packages/mission-ui with a stand-in provider chain in its node_modules, a fixture
// browser cache (STORY_BROWSER_CACHE) and a stub vitest that replays, per project, the recorded report, story-reporter
// record, output and exit (tooling/speckit/test/fixtures/vitest-browser). The browser start runs for real against
// them; no browser starts.
const MU = 'packages/mission-ui';
const MU_TEST = `${MU}/test`;
// Built in two parts, so missing-deps.mjs does not read the recorded text as a static import of this file.
const VITE_RESOLVE = 'Failed to resolve ' + 'import';

function muRepo({ files = {}, chain = {} } = {}) {
  const d = repo({
    '.gitignore': 'node_modules/\n',
    [`${MU}/vitest.config.ts`]: 'export default {};\n',
    [`${MU}/test/a.test.ts`]: 'export {};\n',
    ...files,
  });
  installProvider(join(d, 'node_modules'), { rev: 1234, ...chain });
  const data = installVitestStub(d);
  const cache = makeCache(temp('story-mu-cache-'), [{ rev: 1243, version: '159.0.8154.112' }]);
  return { d, data, cache, pkg: join(d, MU) };
}
const muFile = (fx, name) => join(fx.pkg, 'test', name);
const PASS_A = (fx) => vitestReport([{ file: muFile(fx, 'a.test.ts'), assertions: ['passed', 'passed'] }]);
const PASS_PERF = (fx) => vitestReport([{ file: muFile(fx, 'a.perf.test.ts'), assertions: ['passed'] }]);
// Both tools passing unless a project's replay is given.
function muStubs(fx, { unit = {}, perf = {} } = {}) {
  stubProject(fx.data, 'unit', { report: PASS_A(fx), ...unit });
  stubProject(fx.data, 'perf', { report: PASS_PERF(fx), ...perf });
}
// The environment of a mission-ui run with a result file: the fixture cache unless `env` overrides it (null deletes).
function muEnv(fx, env, file) {
  const childEnv = storyEnv({ STORY_TEST_RESULT: file, STORY_BROWSER_CACHE: fx.cache, ...env });
  delete childEnv.PLAYWRIGHT_BROWSERS_PATH;
  for (const [k, v] of Object.entries(env)) if (v === null) delete childEnv[k];
  if (!('STORY_TEST_REQUIRED' in env) && !('STORY_TEST_ONLY' in env)) childEnv.STORY_TEST_ONLY = 'mission-ui';
  return childEnv;
}
const readResult = (file) => {
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  try {
    return { text, result: JSON.parse(text) };
  } catch {
    return { text, result: null };
  }
};
// A run with a result file. `runner` runs another copy of the runner; `timeout` bounds a run whose stub may hang.
function muRun(fx, env = {}, { runner: script = RUNNER, timeout } = {}) {
  const file = join(temp('story-result-'), 'result.json');
  const r = spawnSync('bash', [script], { cwd: fx.d, encoding: 'utf8', env: muEnv(fx, env, file), ...(timeout ? { timeout } : {}) });
  const { text, result } = readResult(file);
  return { r, out: defang(r.stdout ?? ''), result, text };
}
const mu = (result) => result?.suites?.['mission-ui'];
const muTools = (result) => mu(result)?.tools;
const stubSaw = (fx, project, kind) => (existsSync(join(fx.data, `${project}.${kind}`)) ? readFileSync(join(fx.data, `${project}.${kind}`), 'utf8') : null);

test('mission-ui: unit and perf passing give 0; the result file records the browser start and both tools, keyed unit and perf', () => {
  const fx = muRepo();
  muStubs(fx);
  const { r, out, result, text } = muRun(fx);
  assert.equal(r.status, 0, out);
  assert.deepEqual(mu(result), {
    exit: 0,
    browser: { started: true, pinned: '1234', launched: '1243', cause: null },
    tools: {
      unit: { exit: 0, cause: null, unhandled: [], files: { [`${MU_TEST}/a.test.ts`]: { exit: 0, signals: [] } }, outside: [] },
      perf: { exit: 0, cause: null, unhandled: [], files: { [`${MU_TEST}/a.perf.test.ts`]: { exit: 0, signals: [] } }, outside: [] },
    },
  });
  assert.match(out, /^story-test: mission-ui: browser: pinned 1234, launched 1243 \(159\.0\.8154\.112\)$/m);
  assert.match(out, /story-test: mission-ui: exit 0/);
  assert.equal(text.includes(fx.d), false, 'the result file holds an absolute path');
  assert.equal(text.includes(fx.cache), false, 'the result file holds the cache path');
  assert.equal(r.stdout.includes(fx.cache), false, 'the log holds the cache path');
});

test('mission-ui: unit runs before perf, each in the package directory with its own report, story reporter, record and free port', () => {
  const fx = muRepo();
  muStubs(fx);
  const { r, out } = muRun(fx);
  assert.equal(r.status, 0, out);
  const args = { unit: stubSaw(fx, 'unit', 'args'), perf: stubSaw(fx, 'perf', 'args') };
  for (const [project, text] of Object.entries(args)) {
    assert.ok(text, `vitest --project ${project} did not run`);
    const [cwd, ...argv] = text.trim().split('\n');
    assert.equal(realpathSync(cwd), realpathSync(fx.pkg), `${project} ran outside the package directory`);
    assert.deepEqual(argv.slice(0, 3), ['run', '--project', project]);
    assert.ok(argv.includes('--reporter=json'), argv.join(' '));
    assert.ok(argv.some((a) => /^--outputFile=.+/.test(a)), argv.join(' '));
    assert.ok(argv.includes(`--reporter=${join(BIN, 'story-vitest-reporter.mjs')}`), argv.join(' '));
    assert.ok(argv.some((a) => /^--browser\.api\.port=[1-9]\d*$/.test(a)), argv.join(' '));
    assert.match(stubSaw(fx, project, 'env'), /^STORY_VITEST_UNHANDLED=.+$/m);
  }
  const report = (t) => t.split('\n').find((a) => a.startsWith('--outputFile='));
  assert.notEqual(report(args.unit), report(args.perf), 'unit and perf share a report file');
  const unitAt = out.indexOf('story-test: mission-ui: unit: exit');
  const perfAt = out.indexOf('story-test: mission-ui: perf: vitest run');
  assert.ok(unitAt >= 0 && perfAt > unitAt, `perf did not start after unit ended: ${out}`);
});

test('mission-ui: a unit run with zero tests is 2, saying no tests ran', () => {
  const fx = muRepo();
  muStubs(fx, { unit: { report: vitestReport([]), code: 1 } });
  const { r, out, result } = muRun(fx);
  assert.equal(r.status, 2, out);
  assert.equal(muTools(result)?.unit?.exit, 2);
  assert.equal(mu(result)?.exit, 2);
  assert.match(out, /story-test: mission-ui: unit: unusable: no tests ran/);
});

test('mission-ui: a failing beforeAll (assertions skipped) is a file-level error, 2 with signal other', () => {
  const fx = muRepo();
  muStubs(fx, { unit: { report: vitestReport([{ file: muFile(fx, 'a.test.ts'), status: 'failed', message: 'Error: hook broke', assertions: ['skipped'] }]), code: 1 } });
  const { r, out, result } = muRun(fx);
  assert.equal(r.status, 2, out);
  assert.deepEqual(muTools(result)?.unit?.files?.[`${MU_TEST}/a.test.ts`], { exit: 2, signals: ['other'] });
  assert.match(out, /mission-ui: unit: packages\/mission-ui\/test\/a\.test\.ts exit 2 \(file-level error: Error: hook broke\)/);
});

test("mission-ui: a missing package in vite's import-analysis wording (recorded browser run) is 2 with missing-package, naming it", () => {
  const fx = muRepo({ files: { [`${MU}/test/missing.test.ts`]: 'export {};\n' } });
  muStubs(fx, {
    unit: {
      report: recorded('missing-package.report.json', { pkg: fx.pkg }),
      unhandled: JSON.parse(recorded('missing-package.unhandled.json', { pkg: fx.pkg })).unhandled,
      out: recorded('missing-package.out', { pkg: fx.pkg }),
      code: 1,
    },
  });
  const { r, out, result } = muRun(fx);
  assert.equal(r.status, 2, out);
  assert.deepEqual(muTools(result)?.unit?.files?.[`${MU_TEST}/missing.test.ts`], { exit: 2, signals: ['missing-package'] });
  assert.deepEqual(muTools(result)?.unit?.files?.[`${MU_TEST}/add.test.ts`], { exit: 0, signals: [] });
  assert.match(out, /mission-ui: unit: packages\/mission-ui\/test\/missing\.test\.ts exit 2 \(file-level error: .*@story-absent\/tokens/);
});

test("mission-ui: a file that fails to load through a source file, with vite's dependency scan wording, is 2 with missing-package", () => {
  const fx = muRepo();
  const file = muFile(fx, 'a.test.ts');
  const scan = `The following dependencies are imported but could not be resolved:\n\n  @story-absent/elements (imported by ${join(fx.pkg, 'src/x.ts')})\n\nAre they installed?\n`;
  muStubs(fx, { unit: { report: vitestReport([{ file, status: 'failed', message: `Failed to import test file ${file}` }]), code: 1, out: scan } });
  const { r, out, result } = muRun(fx);
  assert.equal(r.status, 2, out);
  assert.deepEqual(muTools(result)?.unit?.files?.[`${MU_TEST}/a.test.ts`], { exit: 2, signals: ['missing-package'] });
  assert.match(out, /mission-ui: unit: packages\/mission-ui\/test\/a\.test\.ts exit 2 \(file-level error: .*@story-absent\/elements/);
});

test("mission-ui: a file that fails to load through a source file, with vite's import-analysis line naming the source, is 2 with missing-package", () => {
  const fx = muRepo();
  const file = muFile(fx, 'a.test.ts');
  const line = `10:28:28 PM [vite] Internal server error: ${VITE_RESOLVE} "@story-absent/elements" from "src/elements/x.ts". Does the file exist?\n`;
  muStubs(fx, { unit: { report: vitestReport([{ file, status: 'failed', message: `Failed to import test file ${file}` }]), code: 1, out: line } });
  const { r, out, result } = muRun(fx);
  assert.equal(r.status, 2, out);
  assert.deepEqual(muTools(result)?.unit?.files?.[`${MU_TEST}/a.test.ts`], { exit: 2, signals: ['missing-package'] });
  assert.match(out, /a\.test\.ts exit 2 \(file-level error: .*@story-absent\/elements/);
});

test('mission-ui: a file that fails to load with no import error in the output is 2 with signal other, never missing-package', () => {
  const fx = muRepo();
  const file = muFile(fx, 'a.test.ts');
  muStubs(fx, { unit: { report: vitestReport([{ file, status: 'failed', message: `Failed to import test file ${file}` }]), code: 1, out: 'Transform failed\n' } });
  const { r, out, result } = muRun(fx);
  assert.equal(r.status, 2, out);
  assert.deepEqual(muTools(result)?.unit?.files?.[`${MU_TEST}/a.test.ts`], { exit: 2, signals: ['other'] });
});

test('mission-ui: a missing package in the "cannot find package" wording of a file message is 2 with missing-package', () => {
  const fx = muRepo();
  const file = muFile(fx, 'a.test.ts');
  muStubs(fx, { unit: { report: vitestReport([{ file, status: 'failed', message: `Error: Cannot find package '@story-absent/x' imported from ${file}` }]), code: 1 } });
  const { r, out, result } = muRun(fx);
  assert.equal(r.status, 2, out);
  assert.deepEqual(muTools(result)?.unit?.files?.[`${MU_TEST}/a.test.ts`], { exit: 2, signals: ['missing-package'] });
});

test('mission-ui: a missing package inside a failed assertion message is 2 with missing-package, never 1, next to a real failure', () => {
  const fx = muRepo({ files: { [`${MU}/test/b.test.ts`]: 'export {};\n' } });
  const failure = `Error: ${VITE_RESOLVE} "@story-absent/x" from "test/b.test.ts". Does the file exist?`;
  muStubs(fx, {
    unit: {
      report: vitestReport([
        { file: muFile(fx, 'a.test.ts'), status: 'failed', assertions: ['failed'] },
        { file: muFile(fx, 'b.test.ts'), status: 'failed', assertions: ['passed', { status: 'failed', failure }] },
      ]),
      code: 1,
    },
  });
  const { r, out, result } = muRun(fx);
  assert.equal(r.status, 2, out);
  assert.deepEqual(muTools(result)?.unit?.files?.[`${MU_TEST}/b.test.ts`], { exit: 2, signals: ['missing-package'] });
  assert.deepEqual(muTools(result)?.unit?.files?.[`${MU_TEST}/a.test.ts`], { exit: 1, signals: [] });
});

test('mission-ui: a failed assertion and nothing unusable is 1', () => {
  const fx = muRepo();
  muStubs(fx, { unit: { report: vitestReport([{ file: muFile(fx, 'a.test.ts'), status: 'failed', assertions: ['passed', 'failed'] }]), code: 1 } });
  const { r, out, result } = muRun(fx);
  assert.equal(r.status, 1, out);
  assert.equal(mu(result)?.exit, 1);
  assert.deepEqual(muTools(result)?.unit?.files?.[`${MU_TEST}/a.test.ts`], { exit: 1, signals: [] });
  assert.equal(muTools(result)?.perf?.exit, 0);
});

test('mission-ui: an unhandled error the story reporter recorded is 2, recorded in an unhandled array without the worktree path', () => {
  const fx = muRepo();
  muStubs(fx, { unit: { unhandled: [`Error: boom in ${join(fx.pkg, 'test/a.test.ts')}`] } });
  const { r, out, result, text } = muRun(fx);
  assert.equal(r.status, 2, out);
  assert.equal(muTools(result)?.unit?.exit, 2);
  assert.ok(Array.isArray(muTools(result)?.unit?.unhandled), 'unhandled is no array');
  assert.equal(muTools(result)?.unit?.unhandled?.length, 1);
  assert.ok(Array.isArray(muTools(result)?.perf?.unhandled), 'perf unhandled is no array');
  assert.deepEqual(muTools(result)?.perf?.unhandled, []);
  assert.equal(text.includes(fx.d), false, 'the result file holds an absolute path');
});

test("mission-ui: a run whose browser never started (recorded: success true, zero tests, the launch error) is 2, success unread", () => {
  const fx = muRepo();
  const browserDir = temp('story-mu-nobrowser-');
  muStubs(fx, {
    unit: {
      report: recorded('no-browser.report.json', { pkg: fx.pkg, browserDir }),
      unhandled: JSON.parse(recorded('no-browser.unhandled.json', { pkg: fx.pkg, browserDir })).unhandled,
      code: 1,
    },
  });
  const { r, out, result } = muRun(fx);
  assert.equal(JSON.parse(recorded('no-browser.report.json', { pkg: fx.pkg })).success, true, 'the recording is not the success-true shape');
  assert.equal(r.status, 2, out);
  assert.equal(muTools(result)?.unit?.exit, 2);
  assert.match(out, /mission-ui: unit: unusable: no tests ran/);
});

test('mission-ui: a browser killed mid-run (recorded probe) is 2 with signal disconnected and browser cause disconnected', () => {
  const fx = muRepo({ files: { [`${MU}/test/wait.test.ts`]: 'export {};\n' } });
  muStubs(fx, {
    unit: {
      report: recorded('disconnect.report.json', { pkg: fx.pkg }),
      unhandled: JSON.parse(recorded('disconnect.unhandled.json', { pkg: fx.pkg })).unhandled,
      out: recorded('disconnect.out', { pkg: fx.pkg }),
      code: 1,
    },
  });
  const { r, out, result } = muRun(fx);
  assert.equal(r.status, 2, out);
  assert.equal(muTools(result)?.unit?.exit, 2);
  assert.equal(muTools(result)?.unit?.files?.[`${MU_TEST}/wait.test.ts`]?.exit, 2);
  assert.ok(muTools(result)?.unit?.files?.[`${MU_TEST}/wait.test.ts`]?.signals?.includes('disconnected'), JSON.stringify(muTools(result)?.unit));
  assert.equal(mu(result)?.browser?.cause, 'disconnected');
  assert.match(out, /story-test: mission-ui: unit: browser disconnected mid-run/);
});

test("mission-ui: Playwright's closed wording in a file message is a file-level error with signal disconnected", () => {
  const fx = muRepo();
  muStubs(fx, { unit: { report: vitestReport([{ file: muFile(fx, 'a.test.ts'), status: 'failed', message: 'Error: Target page, context or browser has been closed' }]), code: 1 } });
  const { r, out, result } = muRun(fx);
  assert.equal(r.status, 2, out);
  assert.deepEqual(muTools(result)?.unit?.files?.[`${MU_TEST}/a.test.ts`], { exit: 2, signals: ['disconnected'] });
  assert.equal(mu(result)?.browser?.cause, 'disconnected');
});

test('mission-ui: no record from the story reporter is 2, failing closed', () => {
  const fx = muRepo();
  muStubs(fx, { perf: { unhandled: null } });
  const { r, out, result } = muRun(fx);
  assert.equal(r.status, 2, out);
  assert.equal(muTools(result)?.perf?.exit, 2);
  assert.match(muTools(result)?.perf?.unhandled?.[0] ?? '', /no record from the story reporter/);
});

test('mission-ui: perf 2 with unit 0 is a suite of 2, each tool recorded', () => {
  const fx = muRepo();
  muStubs(fx, { perf: { report: vitestReport([]), code: 1 } });
  const { r, out, result } = muRun(fx);
  assert.equal(r.status, 2, out);
  assert.equal(muTools(result)?.unit?.exit, 0);
  assert.equal(muTools(result)?.perf?.exit, 2);
  assert.equal(mu(result)?.exit, 2);
  assert.match(out, /story-test: mission-ui: exit 2/);
});

test('mission-ui: tdd-check judges the tools under the keys mission-ui.unit and mission-ui.perf', async () => {
  const { countBase } = await import(pathToFileURL(join(BIN, 'story-suites.mjs')).href).catch(() => ({}));
  assert.equal(typeof countBase, 'function', 'story-suites.mjs exports no countBase');
  const fx = muRepo();
  muStubs(fx, { unit: { report: vitestReport([]), code: 1 } });
  const { result } = muRun(fx);
  assert.equal(mu(result)?.exit, 2, JSON.stringify(result));
  const scaffold = { suites: { 'mission-ui': { exit: 1 } } };
  assert.deepEqual(countBase(result, scaffold, { 'mission-ui.unit': { accepted: true, reason: 'unit accepted' } }), { exit: 1, reasons: ['unit accepted'] });
  assert.equal(countBase(result, scaffold, { 'mission-ui.perf': { accepted: true, reason: 'wrong key' } }).exit, 2);
});

test('mission-ui: with no browser cache, neither tool runs: each 2, browser cause no-browser, the log naming both variables', () => {
  const fx = muRepo();
  muStubs(fx);
  const { r, out, result } = muRun(fx, { STORY_BROWSER_CACHE: null, PLAYWRIGHT_BROWSERS_PATH: null });
  assert.equal(r.status, 2, out);
  assert.deepEqual(mu(result)?.browser, { started: false, pinned: null, launched: null, cause: 'no-browser' });
  assert.equal(muTools(result)?.unit?.exit, 2);
  assert.equal(muTools(result)?.perf?.exit, 2);
  assert.equal(stubSaw(fx, 'unit', 'args'), null, 'vitest ran without a browser');
  assert.match(out, /mission-ui: browser: .*no-browser.*STORY_BROWSER_CACHE.*PLAYWRIGHT_BROWSERS_PATH/);
});

test('mission-ui: a launch check that fails is 2 with cause launch-failed, and vitest does not run', () => {
  const fx = muRepo({ chain: { behaviour: 'throw' } });
  muStubs(fx);
  const { r, out, result } = muRun(fx);
  assert.equal(r.status, 2, out);
  assert.equal(mu(result)?.browser?.cause, 'launch-failed');
  assert.equal(mu(result)?.browser?.started, false);
  assert.equal(stubSaw(fx, 'unit', 'args'), null, 'vitest ran after a failed launch check');
  assert.equal(r.stdout.includes(fx.cache), false, 'the log holds the cache path');
});

test('mission-ui: a hand run with no packages/mission-ui/vitest.config.ts leaves the suite out and logs it', () => {
  const d = repo({ 'a.test.mjs': PASSING });
  const r = runner(d, {});
  assert.equal(r.status, 0, quote(r.stdout));
  assert.match(r.stdout, /story-test: hand run: left out mission-ui \(no packages\/mission-ui\/vitest\.config\.ts\)/);
});

test('mission-ui: a hand run runs the suite when packages/mission-ui/vitest.config.ts is there', () => {
  const fx = muRepo({ files: { 'b.test.mjs': PASSING } });
  muStubs(fx);
  const file = join(temp('story-result-'), 'result.json');
  const r = spawnSync('bash', [RUNNER], { cwd: fx.d, encoding: 'utf8', env: storyEnv({ STORY_TEST_RESULT: file, STORY_BROWSER_CACHE: fx.cache }) });
  assert.equal(r.status, 0, quote(r.stdout));
  assert.match(r.stdout, /story-test: run set: node mission-ui$/m);
  assert.match(r.stdout, /story-test: mission-ui: exit 0/);
});

// ---- the cleared environment (specs/032 plan D5, data-model.md "Runner environment"; T004) ----
const CLEARED = {
  PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH: '/nowhere/chrome', PW_TEST_HTML_REPORT_OPEN: 'always', PWTEST_SKIP_TEST_OUTPUT: '1',
  VITEST_POOL_ID: '7', VITE_CJS_IGNORE_WARNING: '1', PWDEBUG: '1', DEBUG: 'pw:browser*', DEBUG_FILE: '/nowhere/debug.log', BROWSER: 'none',
};

test('env: one variable of each cleared prefix and PWDEBUG, DEBUG, DEBUG_FILE, BROWSER reach neither vitest nor a node test', () => {
  const dump = join(temp('story-env-dump-'), 'node.env');
  const fx = muRepo({ files: { 'env.test.mjs': `import { writeFileSync } from 'node:fs';\nimport { test } from 'node:test';\ntest('dumps', () => { writeFileSync(${JSON.stringify(dump)}, Object.keys(process.env).join('\\n')); });\n` } });
  muStubs(fx);
  const file = join(temp('story-result-'), 'result.json');
  const env = storyEnv({ STORY_TEST_RESULT: file, ...CLEARED, PLAYWRIGHT_BROWSERS_PATH: fx.cache });
  delete env.STORY_BROWSER_CACHE;
  const r = spawnSync('bash', [RUNNER], { cwd: fx.d, encoding: 'utf8', env });
  assert.equal(r.status, 0, quote(r.stdout));
  const seen = Object.fromEntries((stubSaw(fx, 'unit', 'env') ?? '').split('\n').filter(Boolean).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
  for (const k of Object.keys(CLEARED)) assert.equal(k in seen, false, `${k} reached vitest`);
  assert.equal(seen.STORY_BROWSER_CACHE, fx.cache, 'STORY_BROWSER_CACHE was not set from PLAYWRIGHT_BROWSERS_PATH and kept');
  assert.ok(seen.PLAYWRIGHT_BROWSERS_PATH && seen.PLAYWRIGHT_BROWSERS_PATH !== fx.cache, 'vitest did not get the per-run directory as PLAYWRIGHT_BROWSERS_PATH');
  assert.equal(seen.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD, '1');
  const nodeKeys = existsSync(dump) ? readFileSync(dump, 'utf8').split('\n') : [];
  assert.ok(nodeKeys.length > 0, 'the node test did not run');
  for (const k of [...Object.keys(CLEARED), 'PLAYWRIGHT_BROWSERS_PATH', 'PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD']) assert.equal(nodeKeys.includes(k), false, `${k} reached the node suite`);
  assert.ok(nodeKeys.includes('STORY_BROWSER_CACHE'), 'STORY_BROWSER_CACHE did not reach the node suite');
  assert.match(r.stdout, /mission-ui: browser: cache from \$PLAYWRIGHT_BROWSERS_PATH/);
});

test("env: the flow's worktree runs (story_run_tests_at) pass the caller's PLAYWRIGHT_BROWSERS_PATH on as STORY_BROWSER_CACHE to the suites", () => {
  const cache = temp('story-env-cache-');
  const d = repo({
    'env.test.mjs': `import assert from 'node:assert/strict';\nimport { test } from 'node:test';\ntest('the cache arrives', () => {\n  assert.equal(process.env.STORY_BROWSER_CACHE, ${JSON.stringify(cache)});\n  assert.equal(process.env.PLAYWRIGHT_BROWSERS_PATH, undefined);\n});\n`,
    '.specify/extensions/story/story-config.yml': 'test_command: bash "${STORY_TOOLING:-tooling/speckit/bin}/story-test.sh"\n',
  });
  cpSync(BIN, join(d, 'tooling/speckit/bin'), { recursive: true });
  git(d, 'add', '-A');
  execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'fixture'], { cwd: d, env: storyEnv({ GIT_CONFIG_NOSYSTEM: '1' }) });
  const log = join(temp('story-env-log-'), 'run.log');
  const common = join(root, 'tooling/speckit/extensions/story/scripts/common.sh');
  const env = storyEnv({ PLAYWRIGHT_BROWSERS_PATH: cache });
  delete env.STORY_BROWSER_CACHE;
  const r = spawnSync('bash', ['-c', 'source "$1"; set +e; story_run_tests_at HEAD "$2" ""', '_', common, log], { cwd: d, encoding: 'utf8', env });
  const text = existsSync(log) ? readFileSync(log, 'utf8') : '';
  assert.equal(r.stdout.trim(), '0', `the worktree run did not pass: ${quote(text)}${quote(r.stderr)}`);
  assert.match(text, /story-test: node: env\.test\.mjs exit 0/);
});

// ---- the flow's browser variables and the runner checks (specs/032 plan D5, contracts/story-suites.md; T006) ----
for (const flow of ['STORY_TEST_BROWSER', 'STORY_TEST_BROWSER_SKIPPED']) {
  test(`STORY_TEST_NODE_FILES together with ${flow} is exit 2, naming both`, () => {
    const d = twoSuites();
    const r = runner(d, { STORY_TEST_ONLY: 'node', STORY_TEST_NODE_FILES: 'a.test.mjs', [flow]: '' });
    assert.equal(r.status, 2, quote(r.stdout));
    assert.match(r.stdout, new RegExp(`STORY_TEST_NODE_FILES.*${flow}`));
    didNotRun(r.stdout, 'node');
  });
}

for (const [name, env, cause] of [
  ['an unknown <suite>:<tool> in STORY_TEST_BROWSER', { STORY_TEST_REQUIRED: 'node,mission-ui', STORY_TEST_BROWSER: 'mission-ui:unit,mission-ui:perf,mission-ui:e2e' }, /unusable: STORY_TEST_BROWSER names unknown browser tool 'mission-ui:e2e'/],
  ['a malformed STORY_TEST_BROWSER_SKIPPED line', { STORY_TEST_REQUIRED: 'node', STORY_TEST_BROWSER_SKIPPED: 'mission-ui source-only' }, /unusable: malformed STORY_TEST_BROWSER_SKIPPED line/],
  ['a STORY_TEST_BROWSER_SKIPPED line with an unknown reason', { STORY_TEST_REQUIRED: 'node', STORY_TEST_BROWSER_SKIPPED: 'mission-ui\tbecause' }, /unusable: malformed STORY_TEST_BROWSER_SKIPPED line/],
  ['a required mission-ui named in neither STORY_TEST_BROWSER nor STORY_TEST_BROWSER_SKIPPED', { STORY_TEST_REQUIRED: 'node,mission-ui' }, /unusable: required mission-ui named in neither STORY_TEST_BROWSER nor STORY_TEST_BROWSER_SKIPPED/],
  ['a browser entry whose suite is in neither STORY_TEST_REQUIRED nor STORY_TEST_SUITES', { STORY_TEST_REQUIRED: 'node', STORY_TEST_BROWSER: 'mission-ui:unit,mission-ui:perf' }, /unusable: STORY_TEST_BROWSER names mission-ui:unit, but mission-ui is in neither STORY_TEST_REQUIRED nor STORY_TEST_SUITES/],
  ['a required mission-ui with only some of its tools', { STORY_TEST_REQUIRED: 'node,mission-ui', STORY_TEST_BROWSER: 'mission-ui:unit' }, /unusable: required mission-ui without both of its tools/],
]) {
  test(`flow: ${name} is exit 2 with its cause, and no suite runs`, () => {
    const fx = muRepo({ files: { 'b.test.mjs': PASSING } });
    muStubs(fx);
    const { r, out } = muRun(fx, env);
    assert.equal(r.status, 2, out);
    assert.ok(cause.test(r.stdout), `${cause} does not match: ${out}`);
    didNotRun(r.stdout, 'node');
    didNotRun(r.stdout, 'mission-ui');
  });
}

test('flow: a required mission-ui in which no tool ran (named only in STORY_TEST_BROWSER_SKIPPED) is 2, "mission-ui: no tool ran"', () => {
  const fx = muRepo({ files: { 'b.test.mjs': PASSING } });
  muStubs(fx);
  const { r, out, result } = muRun(fx, { STORY_TEST_REQUIRED: 'node,mission-ui', STORY_TEST_BROWSER_SKIPPED: 'mission-ui\tsource-only' });
  assert.equal(r.status, 2, out);
  assert.match(out, /story-test: mission-ui: no tool ran/);
  assert.match(out, /story-test: mission-ui: exit 2/);
  assert.equal(mu(result)?.exit, 2);
  assert.equal(stubSaw(fx, 'unit', 'args'), null, 'a tool ran');
});

test('flow: a required mission-ui with both tools runs unit then perf, and every skipped line is logged', () => {
  const fx = muRepo({ files: { 'b.test.mjs': PASSING } });
  muStubs(fx);
  const { r, out, result } = muRun(fx, {
    STORY_TEST_REQUIRED: 'node,mission-ui',
    STORY_TEST_BROWSER: 'mission-ui:unit,mission-ui:perf',
    STORY_TEST_BROWSER_SKIPPED: 'mission-shell\tsource-only',
  });
  assert.equal(r.status, 0, out);
  assert.deepEqual(Object.keys(muTools(result) ?? {}), ['unit', 'perf']);
  assert.match(out, /^story-test: browser projects not selected: mission-shell \(source-only\)$/m);
});

test('flow: each STORY_TEST_BROWSER_SKIPPED line is logged as "browser projects not selected: <package> (<reason>)"', () => {
  const d = twoSuites();
  const r = runner(d, { STORY_TEST_REQUIRED: 'node', STORY_TEST_BROWSER: '', STORY_TEST_BROWSER_SKIPPED: 'mission-ui\tshared input only\nmission-shell\tshared input only' });
  assert.equal(r.status, 0, quote(r.stdout));
  assert.match(r.stdout, /^story-test: browser projects not selected: mission-ui \(shared input only\)$/m);
  assert.match(r.stdout, /^story-test: browser projects not selected: mission-shell \(shared input only\)$/m);
  didNotRun(r.stdout, 'mission-ui');
});

test('flow: a mission-ui the caller adds with STORY_TEST_SUITES runs both tools and is logged as added by the caller', () => {
  const fx = muRepo({ files: { 'b.test.mjs': PASSING } });
  muStubs(fx);
  const { r, out, result } = muRun(fx, { STORY_TEST_REQUIRED: 'node', STORY_TEST_SUITES: 'mission-ui', STORY_TEST_BROWSER: '', STORY_TEST_BROWSER_SKIPPED: 'mission-ui\tshared input only' });
  assert.equal(r.status, 0, out);
  assert.match(out, /story-test: mission-ui: added by the caller \(STORY_TEST_SUITES\); running all its tools/);
  assert.deepEqual(Object.keys(muTools(result) ?? {}), ['unit', 'perf']);
  assert.ok(stubSaw(fx, 'unit', 'args') && stubSaw(fx, 'perf', 'args'), 'not both tools ran');
});

// ---- the wall-clock bound on each browser tool run (specs/032 plan D12, spec FR-019, contracts/exit-mapping.md the
// timeout, interrupted and bound rows; T017a) ----
// A stub vitest that hangs writes its pid; every case that starts one kills it in a finally (before the shared after
// removes the fixture), so a red run (no bound yet) whose own spawnSync timeout stopped the runner leaves nothing
// running.
// Runs fn on a fresh fixture, then kills any stub it left hanging.
async function withHang(fn) {
  const fx = muRepo();
  try {
    return await fn(fx);
  } finally {
    reap(fx);
  }
}
function reap(fx) {
  for (const project of ['unit', 'perf']) {
    const f = join(fx.data, `${project}.pid`);
    if (!existsSync(f)) continue;
    const pid = Number(readFileSync(f, 'utf8').trim());
    // Only the stub itself (bash, then sleep after its exec), never a process that reused a gone stub's pid.
    const comm = String(spawnSync('ps', ['-o', 'comm=', '-p', String(pid)], { encoding: 'utf8', env: storyEnv() }).stdout ?? '').trim();
    if (!/(^|\/)(sleep|bash)$/.test(comm)) continue;
    try {
      process.kill(pid, 'SIGKILL');
    } catch {
      // gone already
    }
  }
}
// A process counts as running unless ps no longer lists it or lists it as a zombie.
function stillRunning(pid) {
  const r = spawnSync('ps', ['-o', 'stat=', '-p', String(pid)], { encoding: 'utf8', env: storyEnv() });
  const st = String(r.stdout ?? '').trim();
  return st !== '' && !st.startsWith('Z');
}
const stubPid = (fx, project) => {
  const text = stubSaw(fx, project, 'pid');
  return text === null ? null : Number(text.trim());
};
const BOUND_RANGE = /unusable: STORY_BROWSER_TOOL_TIMEOUT must be a whole number of seconds from 1 to 3600/;
const UNREAD = { exit: 2, cause: null, unhandled: [], files: {}, outside: [] };
const TIMED_OUT = { exit: 2, cause: 'timeout', unhandled: [], files: {}, outside: [] };
// A copy of the runner's directory whose story-bound.mjs is a stub: it runs nothing, writes `status` (null: no status
// file) and exits 0.
function stubHelperRunner(status) {
  const dir = join(temp('story-bound-stub-'), 'bin');
  cpSync(BIN, dir, { recursive: true });
  const write = status === null ? '' : `writeFileSync(a[a.indexOf('--status') + 1], ${JSON.stringify(JSON.stringify(status))});\n`;
  writeFileSync(join(dir, 'story-bound.mjs'), `import { writeFileSync } from 'node:fs';\nconst a = process.argv.slice(2);\n${write}`);
  return join(dir, 'story-test.sh');
}

test('mission-ui: a unit run that passes and then hangs is ended at STORY_BROWSER_TOOL_TIMEOUT=1: 2 cause timeout, its report not read, perf still run, nothing left', () => withHang(async (fx) => {
  muStubs(fx, { unit: { hang: 'hang' } });
  const t0 = Date.now();
  const { r, out, result } = muRun(fx, { STORY_BROWSER_TOOL_TIMEOUT: '1' }, { timeout: 30_000 });
  const took = Date.now() - t0;
  assert.equal(r.status, 2, out);
  assert.match(out, /^story-test: browser tool bound: 1 s \(STORY_BROWSER_TOOL_TIMEOUT\)$/m);
  assert.match(out, /^story-test: mission-ui: unit: unusable: tool timed out \(1 s, STORY_BROWSER_TOOL_TIMEOUT\)$/m);
  assert.deepEqual(muTools(result)?.unit, TIMED_OUT);
  assert.equal(muTools(result)?.perf?.exit, 0, JSON.stringify(muTools(result)?.perf));
  assert.equal(muTools(result)?.perf?.cause, null);
  assert.ok(stubSaw(fx, 'perf', 'args'), 'perf did not run after the timed-out unit');
  assert.ok(took < 1000 + 5000 + 15_000, `the runner took ${took} ms, more than bound + grace + margin`);
  const pid = stubPid(fx, 'unit');
  assert.ok(pid, 'the hanging stub wrote no pid');
  assert.equal(stillRunning(pid), false, `the hanging stub (${pid}) is still running`);
}));

test('mission-ui: with STORY_BROWSER_TOOL_TIMEOUT unset or empty the bound is logged once as 300 s (default)', () => {
  for (const env of [{}, { STORY_BROWSER_TOOL_TIMEOUT: '' }]) {
    const fx = muRepo();
    muStubs(fx);
    const { r, out } = muRun(fx, env);
    assert.equal(r.status, 0, out);
    assert.equal((out.match(/^story-test: browser tool bound: 300 s \(default\)$/gm) ?? []).length, 1, out);
  }
});

for (const value of ['0', '-1', '1.5', 'abc', '3601']) {
  test(`STORY_BROWSER_TOOL_TIMEOUT=${value} is exit 2 before any suite, naming the variable and the range`, () => {
    const fx = muRepo({ files: { 'b.test.mjs': PASSING } });
    muStubs(fx);
    const { r, out } = muRun(fx, { STORY_BROWSER_TOOL_TIMEOUT: value, STORY_TEST_ONLY: 'node,mission-ui' });
    assert.equal(r.status, 2, out);
    assert.match(r.stdout, BOUND_RANGE);
    didNotRun(r.stdout, 'node');
    didNotRun(r.stdout, 'mission-ui');
    assert.equal(stubSaw(fx, 'unit', 'args'), null, 'vitest ran');
  });
}

test("flow: the worktree runs (story_run_tests_at) pass the caller's STORY_BROWSER_TOOL_TIMEOUT through to the runner", () => {
  const d = repo({
    'a.test.mjs': PASSING,
    '.specify/extensions/story/story-config.yml': 'test_command: bash "${STORY_TOOLING:-tooling/speckit/bin}/story-test.sh"\n',
  });
  cpSync(BIN, join(d, 'tooling/speckit/bin'), { recursive: true });
  git(d, 'add', '-A');
  execFileSync('git', ['-c', 'user.name=T', '-c', 'user.email=t@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-q', '-m', 'fixture'], { cwd: d, env: storyEnv({ GIT_CONFIG_NOSYSTEM: '1' }) });
  const log = join(temp('story-bound-log-'), 'run.log');
  const common = join(root, 'tooling/speckit/extensions/story/scripts/common.sh');
  const r = spawnSync('bash', ['-c', 'source "$1"; set +e; story_run_tests_at HEAD "$2" ""', '_', common, log], { cwd: d, encoding: 'utf8', env: storyEnv({ STORY_BROWSER_TOOL_TIMEOUT: 'abc' }) });
  const text = existsSync(log) ? readFileSync(log, 'utf8') : '';
  assert.equal(r.stdout.trim(), '2', `the worktree run did not refuse the caller's value: ${quote(text)}${quote(r.stderr)}`);
  assert.match(text, BOUND_RANGE);
});

test('mission-ui: a unit stub that signals SIGTERM to its parent (the bound helper) is 2 cause null, report and record not read; perf still run, nothing left', () => withHang(async (fx) => {
  muStubs(fx, { unit: { hang: 'term-parent' } });
  const { r, out, result } = muRun(fx, {}, { timeout: 30_000 });
  assert.equal(r.status, 2, out);
  assert.match(out, /^story-test: mission-ui: unit: unusable: the bound helper was interrupted \(SIGTERM\)$/m);
  assert.deepEqual(muTools(result)?.unit, UNREAD);
  assert.equal(muTools(result)?.perf?.exit, 0, JSON.stringify(muTools(result)?.perf));
  assert.equal(muTools(result)?.perf?.cause, null);
  const pid = stubPid(fx, 'unit');
  assert.ok(pid, 'the stub wrote no pid');
  assert.equal(stillRunning(pid), false, `the stub (${pid}) is still running`);
}));

test('mission-ui: SIGTERM to the runner alone, while a browser tool runs, ends the tool through its bound helper: nothing left, runner exit 2 (ARCH-009)', () => withHang(async (fx) => {
  muStubs(fx, { unit: { hang: 'hang' } });
  const file = join(temp('story-result-'), 'result.json');
  const child = spawn('bash', [RUNNER], { cwd: fx.d, env: muEnv(fx, { STORY_BROWSER_TOOL_TIMEOUT: '600' }, file), stdio: ['ignore', 'pipe', 'pipe'] });
  let stdout = '';
  child.stdout.on('data', (c) => { stdout += c; });
  child.stderr.on('data', () => {});
  const closed = new Promise((done) => child.on('close', (code, signal) => done({ code, signal })));
  const t0 = Date.now();
  while (!stubPid(fx, 'unit') && Date.now() - t0 < 20_000) await new Promise((done) => setTimeout(done, 50));
  const pid = stubPid(fx, 'unit');
  child.kill('SIGTERM');
  const killer = setTimeout(() => child.kill('SIGKILL'), 30_000);
  const { code, signal } = await closed;
  clearTimeout(killer);
  assert.ok(pid, `the hanging stub wrote no pid: ${defang(stdout)}`);
  assert.deepEqual({ code, signal }, { code: 2, signal: null }, defang(stdout));
  assert.match(stdout, /^story-test: unusable: interrupted \(SIGTERM\)/m);
  assert.equal(stillRunning(pid), false, `the hanging stub (${pid}) is still running after the runner was stopped`);
}));

test('mission-ui: a bound helper that writes no status gives the tool 2 cause null, logged, and the runner 2', () => {
  const fx = muRepo();
  muStubs(fx);
  const { r, out, result } = muRun(fx, {}, { runner: stubHelperRunner(null) });
  assert.equal(r.status, 2, out);
  assert.match(out, /^story-test: mission-ui: unit: unusable: the bound helper wrote no status$/m);
  assert.deepEqual(muTools(result)?.unit, UNREAD);
  assert.deepEqual(muTools(result)?.perf, UNREAD);
});

test('mission-ui: a timed-out status with survivors gives the tool 2 timeout, the timeout line and the survivors line, runner 2', () => {
  const fx = muRepo();
  muStubs(fx);
  const { r, out, result } = muRun(fx, { STORY_BROWSER_TOOL_TIMEOUT: '1' }, { runner: stubHelperRunner({ timed_out: true, seconds: 1, survivors: 2 }) });
  assert.equal(r.status, 2, out);
  assert.match(out, /^story-test: mission-ui: unit: unusable: tool timed out \(1 s, STORY_BROWSER_TOOL_TIMEOUT\)$/m);
  assert.match(out, /^story-test: mission-ui: unit: 2 processes still running after the kill$/m);
  assert.deepEqual(muTools(result)?.unit, TIMED_OUT);
});

// ---- mission-shell `unit` (specs/032 plan D2, D4, D5, D12; contracts/story-suites.md, exit-mapping.md; T019-T021) --
// A fixture laid out as packages/mission-shell with the stand-in provider chain and fixture cache of the mission-ui
// cases, the stub svelte-check above, and the per-project stub vitest (fixtures/vitest-browser), which replays `logic`
// and `unit` separately. The browser start runs for real against them; no browser starts.
const MS_SHELL = `${MS_TEST}/shell/a.test.ts`;
const MS_LOGIC = `${MS_TEST}/logic/a.test.ts`;
function msuRepo(files = {}) {
  const d = repo({
    '.gitignore': 'node_modules/\n',
    [`${MS}/package.json`]: JSON.stringify({ name: 'fx-mission-shell', private: true, scripts: { typecheck: TYPECHECK } }),
    [`${MS}/vitest.config.ts`]: 'export default {};\n',
    [`${MS}/src/core/math.ts`]: 'export const add = (a: number, b: number): number => a + b;\n',
    [MS_SHELL]: 'export {};\n',
    [MS_LOGIC]: 'export {};\n',
    ...files,
  });
  installProvider(join(d, 'node_modules'), { rev: 1234 });
  const data = installVitestStub(d);
  writeFileSync(join(d, 'node_modules/.bin/svelte-check'), SC_STUB);
  chmodSync(join(d, 'node_modules/.bin/svelte-check'), 0o755);
  const cache = makeCache(temp('story-ms-cache-'), [{ rev: 1243, version: '159.0.8154.112' }]);
  return { d, data, cache, pkg: join(d, MS) };
}
const msuFile = (fx, rel) => join(fx.d, rel);
// svelte-check's diagnostics (`diags`) and each project's replay; every tool passes unless given.
function msuStubs(fx, { diags = [], logic = {}, unit = {} } = {}) {
  writeFileSync(join(fx.data, 'sc.out'), scOutput(fx.d, diags));
  writeFileSync(join(fx.data, 'sc.code'), String(diags.length ? 1 : 0));
  stubProject(fx.data, 'logic', { report: vitestReport([{ file: msuFile(fx, MS_LOGIC), assertions: ['passed'] }]), ...logic });
  stubProject(fx.data, 'unit', { report: vitestReport([{ file: msuFile(fx, MS_SHELL), assertions: ['passed', 'passed'] }]), ...unit });
}
// A run with a result file and the fixture cache; a hand run naming mission-shell in STORY_TEST_ONLY unless `env` sets
// STORY_TEST_ONLY or STORY_TEST_REQUIRED itself (null deletes a variable).
function msuRun(fx, env = {}, { timeout } = {}) {
  const file = join(temp('story-result-'), 'result.json');
  const childEnv = storyEnv({ STORY_TEST_RESULT: file, STORY_BROWSER_CACHE: fx.cache, ...env });
  delete childEnv.PLAYWRIGHT_BROWSERS_PATH;
  for (const [k, v] of Object.entries(env)) if (v === null) delete childEnv[k];
  if (!('STORY_TEST_REQUIRED' in env) && !('STORY_TEST_ONLY' in env)) childEnv.STORY_TEST_ONLY = 'mission-shell';
  const r = spawnSync('bash', [RUNNER], { cwd: fx.d, encoding: 'utf8', env: childEnv, ...(timeout ? { timeout } : {}) });
  const { text, result } = readResult(file);
  return { r, out: defang(r.stdout ?? ''), result, text };
}
const HAND_RUN_NO_UNIT = 'story-test: hand run: mission-shell unit not run (name mission-shell in STORY_TEST_ONLY or STORY_TEST_SUITES to run it)';
const envOf = (fx, project) => Object.fromEntries((stubSaw(fx, project, 'env') ?? '').split('\n').filter(Boolean).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));

test('mission-shell: a hand run naming mission-shell runs svelte-check, logic and the browser unit project; all passing give 0, unit recorded with the browser start', () => {
  const fx = msuRepo();
  msuStubs(fx);
  const { r, out, result, text } = msuRun(fx);
  assert.equal(r.status, 0, out);
  assert.deepEqual(Object.keys(tools(result) ?? {}), ['svelte_check', 'logic', 'unit'], JSON.stringify(result));
  assert.deepEqual(tools(result)?.unit, { exit: 0, cause: null, unhandled: [], files: { [MS_SHELL]: { exit: 0, signals: [] } }, outside: [] });
  assert.deepEqual(ms(result)?.browser, { started: true, pinned: '1234', launched: '1243', cause: null });
  assert.equal(ms(result)?.exit, 0);
  assert.match(out, /^story-test: mission-shell: browser: pinned 1234, launched 1243 \(159\.0\.8154\.112\)$/m);
  assert.equal((out.match(/^story-test: browser tool bound: 300 s \(default\)$/gm) ?? []).length, 1, out);
  assert.match(out, /^story-test: mission-shell: unit: exit 0$/m);
  assert.equal(out.includes(HAND_RUN_NO_UNIT), false, out);
  const [cwd, ...argv] = (stubSaw(fx, 'unit', 'args') ?? '').trim().split('\n');
  assert.equal(realpathSync(cwd), realpathSync(fx.pkg), 'unit ran outside the package directory');
  assert.deepEqual(argv.slice(0, 3), ['run', '--project', 'unit']);
  assert.ok(argv.includes('--reporter=json'), argv.join(' '));
  assert.ok(argv.some((a) => /^--outputFile=.+/.test(a)), argv.join(' '));
  assert.ok(argv.includes(`--reporter=${join(BIN, 'story-vitest-reporter.mjs')}`), argv.join(' '));
  assert.ok(argv.some((a) => /^--browser\.api\.port=[1-9]\d*$/.test(a)), argv.join(' '));
  const unitEnv = envOf(fx, 'unit');
  assert.ok(unitEnv.STORY_VITEST_UNHANDLED, 'unit has no STORY_VITEST_UNHANDLED');
  assert.ok(unitEnv.PLAYWRIGHT_BROWSERS_PATH && unitEnv.PLAYWRIGHT_BROWSERS_PATH !== fx.cache, 'unit did not get the per-run directory');
  assert.equal(unitEnv.PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD, '1');
  assert.equal('PLAYWRIGHT_BROWSERS_PATH' in envOf(fx, 'logic'), false, 'the Node logic project got the browser directory');
  assert.notEqual(envOf(fx, 'logic').STORY_VITEST_UNHANDLED, unitEnv.STORY_VITEST_UNHANDLED, 'logic and unit share a story-reporter record');
  assert.ok(out.indexOf('mission-shell: logic: exit') < out.indexOf('mission-shell: unit: vitest run'), `unit did not run after logic: ${out}`);
  assert.equal(text.includes(fx.d), false, 'the result file holds an absolute path');
  assert.equal(r.stdout.includes(fx.cache), false, 'the log holds the cache path');
});

test('mission-shell: a hand run naming mission-shell in STORY_TEST_SUITES runs unit too', () => {
  const fx = msuRepo();
  msuStubs(fx);
  const { r, out, result } = msuRun(fx, { STORY_TEST_ONLY: null, STORY_TEST_SUITES: 'mission-shell' });
  assert.equal(r.status, 0, out);
  assert.equal(tools(result)?.unit?.exit, 0, JSON.stringify(result));
  assert.ok(stubSaw(fx, 'unit', 'args'), 'unit did not run');
});

test('mission-shell: a hand run that names mission-shell in neither STORY_TEST_ONLY nor STORY_TEST_SUITES runs no unit and logs it', () => {
  const fx = msuRepo({ 'b.test.mjs': PASSING });
  msuStubs(fx);
  const { r, out, result } = msuRun(fx, { STORY_TEST_ONLY: null });
  assert.equal(r.status, 0, out);
  assert.ok(out.split('\n').includes(HAND_RUN_NO_UNIT), out);
  assert.deepEqual(Object.keys(tools(result) ?? {}), ['svelte_check', 'logic'], JSON.stringify(result));
  assert.equal(stubSaw(fx, 'unit', 'args'), null, 'unit ran');
  assert.equal(ms(result)?.exit, 0);
});

for (const [sc, logic, unit, want] of [[0, 0, 1, 1], [1, 0, 0, 1], [0, 1, 0, 1], [0, 0, 2, 2], [1, 1, 2, 2], [2, 0, 1, 2], [0, 2, 1, 2]]) {
  test(`mission-shell: svelte-check ${sc}, logic ${logic} and unit ${unit} give the suite ${want} (worst of the three), each tool recorded`, () => {
    const fx = msuRepo();
    const diags = { 0: [], 1: [diag('test/types.test.ts', 2322)], 2: [diag('src/core/math.ts', 2322)] }[sc];
    const replay = (rel, v) => ({
      0: {},
      1: { report: vitestReport([{ file: msuFile(fx, rel), status: 'failed', assertions: ['passed', 'failed'] }]), code: 1 },
      2: { report: vitestReport([]), code: 1 },
    }[v]);
    msuStubs(fx, { diags, logic: replay(MS_LOGIC, logic), unit: replay(MS_SHELL, unit) });
    const { r, out, result } = msuRun(fx);
    assert.equal(r.status, want, out);
    assert.equal(ms(result)?.exit, want);
    assert.equal(tools(result)?.svelte_check?.exit, sc);
    assert.equal(tools(result)?.logic?.exit, logic);
    assert.equal(tools(result)?.unit?.exit, unit);
    assert.match(out, new RegExp(`^story-test: mission-shell: exit ${want}$`, 'm'));
  });
}

test('mission-shell: a failed unit assertion records the file 1; a file that fails on a missing package is 2 with missing-package', () => {
  const fx = msuRepo({ [`${MS_TEST}/shell/b.test.ts`]: 'export {};\n' });
  const b = msuFile(fx, `${MS_TEST}/shell/b.test.ts`);
  msuStubs(fx, { unit: { report: vitestReport([
    { file: msuFile(fx, MS_SHELL), status: 'failed', assertions: ['failed'] },
    { file: b, status: 'failed', message: `Error: Cannot find package '@story-absent/x' imported from ${b}` },
  ]), code: 1 } });
  const { r, out, result } = msuRun(fx);
  assert.equal(r.status, 2, out);
  assert.deepEqual(tools(result)?.unit?.files?.[MS_SHELL], { exit: 1, signals: [] });
  assert.deepEqual(tools(result)?.unit?.files?.[`${MS_TEST}/shell/b.test.ts`], { exit: 2, signals: ['missing-package'] });
});

test('mission-shell: a unit run with no record from the story reporter is 2, failing closed', () => {
  const fx = msuRepo();
  msuStubs(fx, { unit: { unhandled: null } });
  const { r, out, result } = msuRun(fx);
  assert.equal(r.status, 2, out);
  assert.equal(tools(result)?.unit?.exit, 2);
  assert.match(String(tools(result)?.unit?.unhandled?.[0]), /no record from the story reporter/);
  assert.equal(tools(result)?.logic?.exit, 0);
});

test('mission-shell: a unit run with zero tests is 2, saying no tests ran', () => {
  const fx = msuRepo();
  msuStubs(fx, { unit: { report: vitestReport([]), code: 1 } });
  const { r, out, result } = msuRun(fx);
  assert.equal(r.status, 2, out);
  assert.equal(tools(result)?.unit?.exit, 2);
  assert.match(out, /story-test: mission-shell: unit: unusable: no tests ran/);
});

test('mission-shell: with no browser cache unit does not run: 2, browser cause no-browser; svelte-check and logic still run and are recorded', () => {
  const fx = msuRepo();
  msuStubs(fx);
  const { r, out, result } = msuRun(fx, { STORY_BROWSER_CACHE: null, PLAYWRIGHT_BROWSERS_PATH: null });
  assert.equal(r.status, 2, out);
  assert.deepEqual(ms(result)?.browser, { started: false, pinned: null, launched: null, cause: 'no-browser' });
  assert.equal(tools(result)?.unit?.exit, 2);
  assert.equal(tools(result)?.svelte_check?.exit, 0);
  assert.equal(tools(result)?.logic?.exit, 0);
  assert.equal(stubSaw(fx, 'unit', 'args'), null, 'vitest unit ran without a browser');
  assert.match(out, /mission-shell: browser: .*no-browser.*STORY_BROWSER_CACHE.*PLAYWRIGHT_BROWSERS_PATH/);
});

test('mission-shell: a unit run that hangs is ended at STORY_BROWSER_TOOL_TIMEOUT=1: 2 cause timeout, report not read, nothing left (FR-019)', async () => {
  const fx = msuRepo();
  try {
    msuStubs(fx, { unit: { hang: 'hang' } });
    const t0 = Date.now();
    const { r, out, result } = msuRun(fx, { STORY_BROWSER_TOOL_TIMEOUT: '1' }, { timeout: 30_000 });
    const took = Date.now() - t0;
    assert.equal(r.status, 2, out);
    assert.match(out, /^story-test: browser tool bound: 1 s \(STORY_BROWSER_TOOL_TIMEOUT\)$/m);
    assert.match(out, /^story-test: mission-shell: unit: unusable: tool timed out \(1 s, STORY_BROWSER_TOOL_TIMEOUT\)$/m);
    assert.deepEqual(tools(result)?.unit, TIMED_OUT);
    assert.equal(tools(result)?.logic?.exit, 0);
    assert.equal(tools(result)?.svelte_check?.exit, 0);
    assert.equal(ms(result)?.exit, 2);
    assert.ok(took < 1000 + 5000 + 15_000, `the runner took ${took} ms, more than bound + grace + margin`);
    const pid = stubPid(fx, 'unit');
    assert.ok(pid, 'the hanging stub wrote no pid');
    assert.equal(stillRunning(pid), false, `the hanging stub (${pid}) is still running`);
  } finally {
    reap(fx);
  }
});

// ---- the flow's mission-shell `unit` and the runner checks (specs/032 plan D5; T020) ----
test('flow: a required mission-shell runs unit only when STORY_TEST_BROWSER names mission-shell:unit; a skipped line is logged', () => {
  const fx = msuRepo();
  msuStubs(fx);
  const { r, out, result } = msuRun(fx, { STORY_TEST_REQUIRED: 'mission-shell', STORY_TEST_BROWSER: 'mission-shell:unit', STORY_TEST_BROWSER_SKIPPED: '' });
  assert.equal(r.status, 0, out);
  assert.deepEqual(Object.keys(tools(result) ?? {}), ['svelte_check', 'logic', 'unit']);
  const fx2 = msuRepo();
  msuStubs(fx2);
  const off = msuRun(fx2, { STORY_TEST_REQUIRED: 'mission-shell', STORY_TEST_BROWSER: '', STORY_TEST_BROWSER_SKIPPED: 'mission-shell\tsource-only' });
  assert.equal(off.r.status, 0, off.out);
  assert.deepEqual(Object.keys(tools(off.result) ?? {}), ['svelte_check', 'logic'], JSON.stringify(off.result));
  assert.equal(stubSaw(fx2, 'unit', 'args'), null, 'unit ran');
  assert.match(off.out, /^story-test: browser projects not selected: mission-shell \(source-only\)$/m);
  assert.equal(off.out.includes('browser tool bound'), false, `a bound was logged for a run with no browser tool: ${off.out}`);
});

test('flow: a mission-shell the caller adds with STORY_TEST_SUITES runs all three tools and is logged as added by the caller', () => {
  const fx = msuRepo({ 'b.test.mjs': PASSING });
  msuStubs(fx);
  const { r, out, result } = msuRun(fx, { STORY_TEST_REQUIRED: 'node', STORY_TEST_SUITES: 'mission-shell', STORY_TEST_BROWSER: '', STORY_TEST_BROWSER_SKIPPED: '' });
  assert.equal(r.status, 0, out);
  assert.match(out, /^story-test: mission-shell: added by the caller \(STORY_TEST_SUITES\); running all its tools$/m);
  assert.deepEqual(Object.keys(tools(result) ?? {}), ['svelte_check', 'logic', 'unit']);
  assert.ok(stubSaw(fx, 'unit', 'args'), 'unit did not run');
});

test('flow: a mission-shell in both STORY_TEST_REQUIRED and STORY_TEST_SUITES runs the flow\'s tools, logging that the caller\'s entry adds nothing', () => {
  const fx = msuRepo();
  msuStubs(fx);
  const { r, out, result } = msuRun(fx, { STORY_TEST_REQUIRED: 'mission-shell', STORY_TEST_SUITES: 'mission-shell', STORY_TEST_BROWSER: '', STORY_TEST_BROWSER_SKIPPED: '' });
  assert.equal(r.status, 0, out);
  assert.match(out, /^story-test: mission-shell: in STORY_TEST_REQUIRED and STORY_TEST_SUITES; the caller's entry adds nothing \(running the flow's tools\)$/m);
  assert.deepEqual(Object.keys(tools(result) ?? {}), ['svelte_check', 'logic']);
});

test('flow: STORY_TEST_BROWSER naming a mission-shell tool other than unit is exit 2 as an unknown browser tool', () => {
  const fx = msuRepo();
  msuStubs(fx);
  const { r, out } = msuRun(fx, { STORY_TEST_REQUIRED: 'mission-shell', STORY_TEST_BROWSER: 'mission-shell:unit,mission-shell:perf' });
  assert.equal(r.status, 2, out);
  assert.match(out, /unusable: STORY_TEST_BROWSER names unknown browser tool 'mission-shell:perf'/);
  didNotRun(r.stdout, 'mission-shell');
});

for (const [name, env, cause] of [
  ['STORY_TEST_GATES set without node required', { STORY_TEST_REQUIRED: 'contract', STORY_TEST_GATES: '1' }, /unusable: STORY_TEST_GATES set without node required/],
  ['a STORY_TEST_GATES other than 1 or empty', { STORY_TEST_REQUIRED: 'node,contract', STORY_TEST_GATES: 'yes' }, /unusable: STORY_TEST_GATES must be 1 or empty/],
  ['STORY_TEST_GATES in a hand run', { STORY_TEST_GATES: '1' }, /unusable: STORY_TEST_GATES set without node required/],
]) {
  test(`flow: ${name} is exit 2 with its cause, and no suite runs`, () => {
    const d = twoSuites();
    const r = runner(d, env);
    assert.equal(r.status, 2, quote(r.stdout));
    assert.ok(cause.test(r.stdout), `${cause} does not match: ${quote(r.stdout)}`);
    didNotRun(r.stdout, 'node');
    didNotRun(r.stdout, 'contract');
  });
}

// ---- the node suite's `gates` tool (specs/032 plan D2, D4, D11; contracts/story-suites.md; T019, T020, T025) ----
// A fixture with a node test, gates/vitest.config.ts and a stub vitest at the root that replays a recorded report for
// `vitest run --config gates/vitest.config.ts` and records its working directory, arguments and environment.
const GATES_STUB = `#!/usr/bin/env bash
data="$(cd "$(dirname "$0")/../.stub" && pwd)"
{ pwd; printf '%s\\n' "$@"; } > "$data/gates.args"
env > "$data/gates.env"
out=""
for a in "$@"; do case "$a" in --outputFile=*) out="\${a#--outputFile=}" ;; esac; done
if [ -f "$data/gates.json" ] && [ -n "$out" ]; then cp "$data/gates.json" "$out"; fi
if [ -n "\${STORY_VITEST_UNHANDLED:-}" ] && [ -f "$data/gates.unhandled" ]; then cp "$data/gates.unhandled" "$STORY_VITEST_UNHANDLED"; fi
exit "$(cat "$data/gates.code" 2>/dev/null || echo 0)"
`;
const SELFTEST = 'gates/a.selftest.ts';
function gatesRepo({ config = true, files = {} } = {}) {
  const d = repo({
    '.gitignore': 'node_modules/\n',
    'a.test.mjs': PASSING,
    [SELFTEST]: 'export {};\n',
    ...(config ? { 'gates/vitest.config.ts': 'export default {};\n' } : {}),
    ...files,
  });
  const bin = join(d, 'node_modules/.bin');
  const data = join(d, 'node_modules/.stub');
  mkdirSync(bin, { recursive: true });
  mkdirSync(data, { recursive: true });
  writeFileSync(join(bin, 'vitest'), GATES_STUB);
  chmodSync(join(bin, 'vitest'), 0o755);
  return { d, data };
}
// The gates replay: `files` ({file (repository-relative), status, message, assertions}), `code`, `unhandled` (null:
// no story-reporter record), `report: false` for no report.
function gatesStub(fx, { files = [{ file: SELFTEST, assertions: ['passed', 'passed'] }], code, unhandled = [], report = true } = {}) {
  if (report) writeFileSync(join(fx.data, 'gates.json'), vitestReport(files.map((f) => ({ ...f, file: join(fx.d, f.file) }))));
  if (unhandled !== null) writeFileSync(join(fx.data, 'gates.unhandled'), JSON.stringify({ unhandled }));
  const failing = files.some((f) => f.status === 'failed');
  writeFileSync(join(fx.data, 'gates.code'), String(code ?? (failing || !report ? 1 : 0)));
}
const GATES_FLOW = { STORY_TEST_REQUIRED: 'node', STORY_TEST_GATES: '1', STORY_TEST_BROWSER: '', STORY_TEST_BROWSER_SKIPPED: '' };
function gatesRun(fx, env = GATES_FLOW) {
  const file = join(temp('story-result-'), 'result.json');
  const r = runner(fx.d, { STORY_TEST_RESULT: file, ...env });
  const { text, result } = readResult(file);
  return { r, out: defang(r.stdout), result, text };
}
const nodeEntry = (result) => result?.suites?.node;
const gatesRan = (fx) => existsSync(join(fx.data, 'gates.args'));
const NOT_SELECTED_GATES = 'story-test: gate self-tests not selected (no change under gates/)';

test('gates: a flow run with STORY_TEST_GATES=1 runs the gate self-tests from the root with the common invocation; passing gives 0, recorded as tool gates of node', () => {
  const fx = gatesRepo();
  gatesStub(fx);
  const { r, out, result, text } = gatesRun(fx);
  assert.equal(r.status, 0, out);
  assert.deepEqual(nodeEntry(result)?.tools?.gates, { exit: 0, unhandled: [], files: { [SELFTEST]: { exit: 0, signals: [] } }, outside: [] });
  assert.deepEqual(nodeEntry(result)?.files?.['a.test.mjs']?.exit, 0, JSON.stringify(nodeEntry(result)));
  assert.equal(nodeEntry(result)?.exit, 0);
  const [cwd, ...argv] = readFileSync(join(fx.data, 'gates.args'), 'utf8').trim().split('\n');
  assert.equal(realpathSync(cwd), realpathSync(fx.d), 'gates did not run from the repository root');
  assert.deepEqual(argv.slice(0, 3), ['run', '--config', 'gates/vitest.config.ts']);
  assert.ok(argv.includes('--reporter=json'), argv.join(' '));
  assert.ok(argv.some((a) => /^--outputFile=.+/.test(a)), argv.join(' '));
  assert.ok(argv.includes(`--reporter=${join(BIN, 'story-vitest-reporter.mjs')}`), argv.join(' '));
  assert.equal(argv.some((a) => a.startsWith('--browser')), false, `gates got a browser option: ${argv.join(' ')}`);
  assert.match(readFileSync(join(fx.data, 'gates.env'), 'utf8'), /^STORY_VITEST_UNHANDLED=.+$/m);
  assert.match(out, /^story-test: node: gates: gates\/a\.selftest\.ts exit 0$/m);
  assert.match(out, /^story-test: node: gates: exit 0$/m);
  assert.equal(out.includes(NOT_SELECTED_GATES), false, out);
  assert.equal(text.includes(fx.d), false, 'the result file holds an absolute path');
});

test('gates: a failed self-test assertion is 1, the file recorded 1', () => {
  const fx = gatesRepo();
  gatesStub(fx, { files: [{ file: SELFTEST, status: 'failed', assertions: ['passed', 'failed'] }] });
  const { r, out, result } = gatesRun(fx);
  assert.equal(r.status, 1, out);
  assert.equal(nodeEntry(result)?.tools?.gates?.exit, 1);
  assert.deepEqual(nodeEntry(result)?.tools?.gates?.files?.[SELFTEST], { exit: 1, signals: [] });
  assert.equal(nodeEntry(result)?.exit, 1);
});

test('gates: no record from the story reporter is 2, failing closed', () => {
  const fx = gatesRepo();
  gatesStub(fx, { unhandled: null });
  const { r, out, result } = gatesRun(fx);
  assert.equal(r.status, 2, out);
  assert.equal(nodeEntry(result)?.tools?.gates?.exit, 2);
  assert.match(String(nodeEntry(result)?.tools?.gates?.unhandled?.[0]), /no record from the story reporter/);
});

test('gates: zero tests, or no report, is 2', () => {
  for (const opts of [{ files: [], code: 1 }, { report: false }]) {
    const fx = gatesRepo();
    gatesStub(fx, opts);
    const { r, out, result } = gatesRun(fx);
    assert.equal(r.status, 2, out);
    assert.equal(nodeEntry(result)?.tools?.gates?.exit, 2, JSON.stringify(opts));
  }
});

test('gates: a self-test that fails to import a package is 2 with missing-package', () => {
  const fx = gatesRepo();
  gatesStub(fx, { files: [{ file: SELFTEST, status: 'failed', message: `Error: Cannot find package '@story-absent/x' imported from ${join(fx.d, SELFTEST)}` }] });
  const { r, out, result } = gatesRun(fx);
  assert.equal(r.status, 2, out);
  assert.deepEqual(nodeEntry(result)?.tools?.gates?.files?.[SELFTEST], { exit: 2, signals: ['missing-package'] });
});

const FAILING_NODE = "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\ntest('fails', () => { assert.equal(1, 2); });\n";
for (const [files, gates, want] of [[1, 0, 1], [0, 2, 2], [1, 2, 2], [0, 1, 1]]) {
  test(`gates: node files ${files} and gates ${gates} give the node suite ${want} (worst of its files and the tool)`, () => {
    const fx = gatesRepo({ files: files ? { 'b.test.mjs': FAILING_NODE } : {} });
    gatesStub(fx, { 0: {}, 1: { files: [{ file: SELFTEST, status: 'failed', assertions: ['failed'] }] }, 2: { unhandled: null } }[gates]);
    const { r, out, result } = gatesRun(fx);
    assert.equal(r.status, want, out);
    assert.equal(nodeEntry(result)?.exit, want);
    assert.equal(nodeEntry(result)?.tools?.gates?.exit, gates);
    assert.match(out, new RegExp(`^story-test: node: exit ${want}`, 'm'));
  });
}

// Review round 1, R1-01: the node entry keeps its files part's own exit (files_exit) beside the gates tool, so the
// files part's 2 is not lost when the suite's exit becomes the worst of the files and the tool.
for (const [files, gates] of [[0, 0], [1, 0], [1, 2], [0, 2]]) {
  test(`gates (R1-01): node files ${files} and gates ${gates} record the files part's own exit ${files} as files_exit`, () => {
    const fx = gatesRepo({ files: files ? { 'b.test.mjs': FAILING_NODE } : {} });
    gatesStub(fx, { 0: {}, 2: { unhandled: null } }[gates]);
    const { out, result } = gatesRun(fx);
    assert.equal(nodeEntry(result)?.files_exit, files, `${out}\n${JSON.stringify(nodeEntry(result))}`);
    assert.equal(nodeEntry(result)?.tools?.gates?.exit, gates);
  });
}

test('gates (R1-01): no node file ran and gates 0 record the files part as 2 (files_exit 2, files {}), the suite 2', () => {
  const fx = gatesRepo();
  rmSync(join(fx.d, 'a.test.mjs'));
  gatesStub(fx);
  const { r, out, result } = gatesRun(fx);
  assert.equal(r.status, 2, out);
  assert.deepEqual({ exit: nodeEntry(result)?.exit, files_exit: nodeEntry(result)?.files_exit, files: nodeEntry(result)?.files }, { exit: 2, files_exit: 2, files: {} }, out);
  assert.equal(nodeEntry(result)?.tools?.gates?.exit, 0);
  assert.match(out, /^story-test: node: unusable: no files ran/m);
});

test('gates: STORY_TEST_GATES=1 with no gates/vitest.config.ts is 2, naming the config', () => {
  const fx = gatesRepo({ config: false });
  gatesStub(fx);
  const { r, out, result } = gatesRun(fx);
  assert.equal(r.status, 2, out);
  assert.equal(nodeEntry(result)?.tools?.gates?.exit, 2);
  assert.match(out, /story-test: node: gates: unusable: .*gates\/vitest\.config\.ts/);
  assert.equal(gatesRan(fx), false, 'vitest ran without the gates config');
});

test('gates: a hand run of the node suite runs the gate self-tests when gates/vitest.config.ts is there', () => {
  const fx = gatesRepo();
  gatesStub(fx);
  const { r, out, result } = gatesRun(fx, { STORY_TEST_ONLY: 'node' });
  assert.equal(r.status, 0, out);
  assert.equal(nodeEntry(result)?.tools?.gates?.exit, 0, JSON.stringify(nodeEntry(result)));
  assert.ok(gatesRan(fx), 'the gates tool did not run');
});

test('gates: a hand run with no gates/vitest.config.ts runs no gates tool and logs it', () => {
  const fx = gatesRepo({ config: false });
  gatesStub(fx);
  const { r, out, result } = gatesRun(fx, { STORY_TEST_ONLY: 'node' });
  assert.equal(r.status, 0, out);
  assert.equal(gatesRan(fx), false, 'the gates tool ran');
  assert.equal(nodeEntry(result)?.tools, undefined, JSON.stringify(nodeEntry(result)));
  assert.match(out, /^story-test: hand run: gate self-tests not run \(no gates\/vitest\.config\.ts\)$/m);
});

// SPEC-4-03 (T025): when no file under gates/** changed, the flow gives no STORY_TEST_GATES and the tool does not run.
for (const [name, env] of [
  ['STORY_TEST_GATES empty', { ...GATES_FLOW, STORY_TEST_GATES: '' }],
  ['STORY_TEST_GATES unset', { STORY_TEST_REQUIRED: 'node', STORY_TEST_BROWSER: '', STORY_TEST_BROWSER_SKIPPED: '' }],
]) {
  test(`gates: a flow run with ${name} runs no gates tool and logs "gate self-tests not selected (no change under gates/)"`, () => {
    const fx = gatesRepo();
    gatesStub(fx);
    const { r, out, result } = gatesRun(fx, env);
    assert.equal(r.status, 0, out);
    assert.equal(gatesRan(fx), false, 'the gates tool ran');
    assert.ok(out.split('\n').includes(NOT_SELECTED_GATES), out);
    assert.equal(nodeEntry(result)?.tools, undefined, JSON.stringify(nodeEntry(result)));
  });
}

test('gates: STORY_TEST_NODE_FILES runs only the named files, never the gates tool, and logs it', () => {
  const fx = gatesRepo();
  gatesStub(fx);
  const { r, out, result } = gatesRun(fx, { STORY_TEST_ONLY: 'node', STORY_TEST_NODE_FILES: 'a.test.mjs' });
  assert.equal(r.status, 0, out);
  assert.equal(gatesRan(fx), false, 'the gates tool ran');
  assert.ok(out.split('\n').includes('story-test: gate self-tests not run (STORY_TEST_NODE_FILES)'), out);
  assert.equal(nodeEntry(result)?.tools, undefined);
});

test('gates: a node suite the caller adds with STORY_TEST_SUITES runs its files and not the gates tool, logged as not selected', () => {
  const fx = gatesRepo({ files: { 'scripts/contract/c.test.mjs': PASSING } });
  gatesStub(fx);
  const { r, out, result } = gatesRun(fx, { STORY_TEST_REQUIRED: 'contract', STORY_TEST_SUITES: 'node', STORY_TEST_BROWSER: '', STORY_TEST_BROWSER_SKIPPED: '' });
  assert.equal(r.status, 0, out);
  assert.match(out, /story-test: node: a\.test\.mjs exit 0/);
  assert.equal(gatesRan(fx), false, 'the gates tool ran');
  assert.ok(out.split('\n').includes(NOT_SELECTED_GATES), out);
  const node = nodeEntry(result);
  assert.equal(node?.exit, 0, JSON.stringify(result));
  assert.equal(node?.files?.['a.test.mjs']?.exit, 0, JSON.stringify(node));
  assert.equal(node?.tools, undefined, JSON.stringify(node));
});

// ---- the mappings' log tail through a slow pipe (phase 3 review round 1, ARCH-002) ----
// Each suite's mapping prints its tools' output and then its verdict lines to a pipe that a slow reader drains (the
// flow's redactor). Output past the pipe's 64 KiB must not cut those lines from the log: the cause of a timed-out tool
// with its bound and source (spec FR-019), the per-file verdicts and the per-tool exit lines.
const LOUD = Array.from({ length: 3000 }, (_, i) => `loud line ${i} ${'x'.repeat(80)}`).join('\n');
// Runs the runner in `cwd` with `env` (null deletes a variable, PLAYWRIGHT_BROWSERS_PATH is dropped), its
// stdout read through a pipe whose reader starts two seconds late; returns {r, out, result}.
function slowPipeRun(cwd, env, { timeout = 60_000 } = {}) {
  const file = join(temp('story-result-'), 'result.json');
  const childEnv = storyEnv({ STORY_TEST_RESULT: file, ...env });
  delete childEnv.PLAYWRIGHT_BROWSERS_PATH;
  for (const [k, v] of Object.entries(env)) if (v === null) delete childEnv[k];
  const r = spawnSync('bash', ['-c', 'bash "$1" | { sleep 2; cat; }', '_', RUNNER], { cwd, encoding: 'utf8', env: childEnv, timeout, maxBuffer: 64 * 1024 * 1024 });
  const { result } = readResult(file);
  return { r, out: defang(r.stdout ?? ''), result };
}

test('mission-ui: a large tool output read through a slow pipe keeps the timed-out cause, every verdict and each tool exit in the log (ARCH-002)', () => withHang(async (fx) => {
  muStubs(fx, { unit: { hang: 'hang', out: LOUD } });
  const { r, out, result } = slowPipeRun(fx.d, { STORY_BROWSER_CACHE: fx.cache, STORY_TEST_ONLY: 'mission-ui', STORY_BROWSER_TOOL_TIMEOUT: '1' });
  assert.equal(r.error, undefined, String(r.error));
  assert.deepEqual(muTools(result)?.unit, TIMED_OUT);
  assert.match(out, /^story-test: mission-ui: unit: unusable: tool timed out \(1 s, STORY_BROWSER_TOOL_TIMEOUT\)$/m, out.slice(-2000));
  assert.match(out, /^story-test: mission-ui: unit: exit 2$/m, out.slice(-2000));
  assert.match(out, /^story-test: mission-ui: perf: packages\/mission-ui\/test\/a\.perf\.test\.ts exit 0$/m, out.slice(-2000));
  assert.match(out, /^story-test: mission-ui: perf: exit 0$/m, out.slice(-2000));
  assert.match(out, /^story-test: mission-ui: exit 2$/m, out.slice(-2000));
  assert.ok(out.length > 64 * 1024, `the log is only ${out.length} bytes`);
  assert.match(out, /^loud line 2999 x+$/m, 'the tool output lost its tail');
}));

test('mission-shell: a large unit output read through a slow pipe keeps the unit verdicts and exit in the log (ARCH-002)', () => {
  const fx = msuRepo();
  msuStubs(fx, { unit: { out: LOUD } });
  const { r, out, result } = slowPipeRun(fx.d, { STORY_BROWSER_CACHE: fx.cache, STORY_TEST_ONLY: 'mission-shell' });
  assert.equal(r.error, undefined, String(r.error));
  assert.equal(tools(result)?.unit?.exit, 0, JSON.stringify(result));
  assert.match(out, /^story-test: mission-shell: unit: packages\/mission-shell\/test\/shell\/a\.test\.ts exit 0$/m, out.slice(-2000));
  assert.match(out, /^story-test: mission-shell: unit: exit 0$/m, out.slice(-2000));
  assert.match(out, /^story-test: mission-shell: exit 0$/m, out.slice(-2000));
  assert.ok(out.length > 64 * 1024, `the log is only ${out.length} bytes`);
  assert.match(out, /^loud line 2999 x+$/m, 'the tool output lost its tail');
});

test('gates: a large verdict line read through a slow pipe keeps the gates exit and the suite line in the log (ARCH-002)', () => {
  const fx = gatesRepo();
  gatesStub(fx, { files: [{ file: SELFTEST, status: 'failed', assertions: ['passed', { status: 'failed', failure: `AssertionError: ${'y'.repeat(200 * 1024)}` }] }] });
  const { r, out, result } = slowPipeRun(fx.d, GATES_FLOW);
  assert.equal(r.error, undefined, String(r.error));
  assert.equal(nodeEntry(result)?.tools?.gates?.exit, 1, JSON.stringify(nodeEntry(result)?.tools?.gates?.files));
  assert.match(out, /^story-test: node: gates: gates\/a\.selftest\.ts exit 1 \(failed: case 1: AssertionError: y+\)$/m, out.slice(-2000));
  assert.match(out, /^story-test: node: gates: exit 1$/m, out.slice(-2000));
  assert.match(out, /^story-test: node: exit 1 \(the worst of its files and the gates tool\)$/m, out.slice(-2000));
  assert.ok(out.length > 200 * 1024, `the log is only ${out.length} bytes`);
});

test('cargo: a large test output read through a slow pipe keeps the verdict and the suite exit in the log (ARCH-002)', () => {
  const fx = cargoRepo({ build: okBuild(FX_A), test: { out: `${LOUD}\n${testOutput([[FX_A, false]])}`, code: 0 } });
  const { r, out, result } = slowPipeRun(fx.d, { STORY_TEST_ONLY: 'cargo', ...fx.env });
  assert.equal(r.error, undefined, String(r.error));
  assert.equal(result?.suites?.cargo?.exit, 0, JSON.stringify(result?.suites?.cargo));
  assert.match(out, /^story-test: cargo: pass$/m, out.slice(-2000));
  assert.match(out, /^story-test: cargo: exit 0$/m, out.slice(-2000));
  assert.ok(out.length > 64 * 1024, `the log is only ${out.length} bytes`);
});
