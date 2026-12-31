// The mission-ui suite with a real browser (specs/032 T007; plan D1, D2, D4, D6, D10; SC-001): the fixture package
// tooling/speckit/test/fixtures/browser-pkg (a minimal browser-mode package with `unit` and `perf` projects on the
// workspace's vitest and Playwright provider, no Lit) laid out as packages/mission-ui in a fixture checkout next to the
// mission-shell layout, installed offline by story-setup.sh. Hand runs: red and green for `unit`, red and green for
// `perf` (run after `unit`, never together), a browser killed mid-run, two runner invocations at once on two copies,
// and the cache passed from a caller that sets only PLAYWRIGHT_BROWSERS_PATH through an outer runner to an inner one.
// Flow runs: each red/green pair recorded through red.sh (exit 1) and passed through tdd-check on a fixture phase.
// mission-shell's browser `unit` project (specs/032 T023; plan D2, D10, D12; SC-001, US2): the fixture
// tooling/speckit/test/fixtures/browser-shell-pkg (its own vitest config with a Playwright `unit` project and a Node
// `logic` project, no svelte plugin and no .svelte component, so #203 does not reach it) laid out as
// packages/mission-shell. First a start test (the browser starts and the unit file's tests run, not a failed start),
// then a unit test red and green through the mission-shell suite, and the pair through red.sh and tdd-check.
// Needs the warm pnpm store and the browser cache (STORY_BROWSER_CACHE or PLAYWRIGHT_BROWSERS_PATH), so it is in
// test:story-flow (plan D10); without them it fails, it never skips.
// Run: node --test tooling/speckit/test/story-browser-real.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { storyEnv } from './lib/story-env.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const BIN = join(root, 'tooling/speckit/bin');
const RUNNER = join(BIN, 'story-test.sh');
const FIXTURE = join(root, 'tooling/speckit/test/fixtures/browser-pkg');
const SHELL_FIXTURE = join(root, 'tooling/speckit/test/fixtures/browser-shell-pkg');
const MS = 'packages/mission-shell';
const MU = 'packages/mission-ui';
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));
const temp = (prefix) => {
  const d = mkdtempSync(join(tmpdir(), prefix));
  temps.push(d);
  return d;
};
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', env: storyEnv({ GIT_CONFIG_NOSYSTEM: '1' }) });
const PNPM = execFileSync('pnpm', ['--version'], { cwd: root, encoding: 'utf8', env: storyEnv() }).trim();
// Output quoted in an assertion message is defanged, so a failure here is never read as a missing package or a
// module error of this file by the runner that runs it.
const DEFANG = { 'Cannot find': 'Cannot·find', ERR_MODULE_NOT_FOUND: 'ERR·MODULE·NOT·FOUND', MODULE_NOT_FOUND: 'MODULE·NOT·FOUND', SyntaxError: 'Syntax·Error', SKIPPED: 'SKIP·PED' };
const defang = (text) => String(text).replace(/Cannot find|ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND|SyntaxError|SKIPPED/g, (m) => DEFANG[m]);
const quote = (text) => defang(text).slice(-4000);
// The cache the runs start from, as the runner takes it (storyEnv passes it through).
const CACHE = storyEnv().STORY_BROWSER_CACHE;

test('the browser cache is named (STORY_BROWSER_CACHE or PLAYWRIGHT_BROWSERS_PATH): the real-browser cases need it', () => {
  assert.ok(CACHE, 'neither STORY_BROWSER_CACHE nor PLAYWRIGHT_BROWSERS_PATH is set; the real-browser fixture tests need a browser cache');
});

// The fixture checkout: the workspace's manifests and lockfile (so story-setup.sh installs offline), mission-shell's
// layout (svelte-check and `logic` pass on it; a mission-ui test change selects mission-shell too) and browser-pkg as
// packages/mission-ui.
const lockImporters = () => {
  const text = readFileSync(join(root, 'pnpm-lock.yaml'), 'utf8');
  const block = text.slice(text.indexOf('\nimporters:\n'), text.indexOf('\npackages:\n'));
  return [...block.matchAll(/^ {2}(\S[^:]*):/gm)].map((m) => m[1]);
};
const filesUnder = (dir) => readdirSync(dir, { recursive: true }).map(String).filter((p) => statSync(join(dir, p)).isFile());
function layout() {
  const files = {};
  const copy = (p) => { files[p] = readFileSync(join(root, p), 'utf8'); };
  for (const p of ['package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'tsconfig.base.json']) copy(p);
  for (const imp of lockImporters()) copy(imp === '.' ? 'package.json' : `${imp}/package.json`);
  for (const p of ['tsconfig.json', 'svelte.config.js', 'vitest.config.ts', 'test/setup/node.ts', 'test/setup/browser.ts']) copy(`${MS}/${p}`);
  for (const p of filesUnder(FIXTURE)) files[`${MU}/${p}`] = readFileSync(join(FIXTURE, p), 'utf8');
  return {
    ...files,
    '.gitignore': 'node_modules/\ntest-results/\n',
    [`${MS}/src/core/math.ts`]: 'export function add(a: number, b: number): number {\n  return a + b;\n}\n',
    [`${MS}/src/Hello.svelte`]: '<script lang="ts">\n  let { name }: { name: string } = $props();\n</script>\n\n<p>{name}</p>\n',
    [`${MS}/test/logic/add.test.ts`]: "import { expect, it } from 'vitest';\nimport { add } from '../../src/core/math';\n\nit('adds', () => {\n  expect(add(1, 2)).toBe(3);\n});\n",
  };
}
function repo(files, prefix) {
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
const setup = (d) => spawnSync('bash', [join(BIN, 'story-setup.sh')], { cwd: d, encoding: 'utf8', env: storyEnv({ STORY_PNPM_VERSION: PNPM }) });
function installed(prefix) {
  const d = repo(layout(), prefix);
  const s = setup(d);
  assert.equal(s.status, 0, quote(s.stdout + s.stderr));
  return d;
}
let shared = null;
const fixture = () => {
  shared ??= installed('story-mu-real-');
  return shared;
};

// The red and green files of the fixture's red/green pairs.
const RED_UNIT = { [`${MU}/test/clamp.test.ts`]: "import { expect, it } from 'vitest';\nimport { clamp } from '../src/math';\n\nit('clamps into the range', () => {\n  expect(clamp(5, 0, 3)).toBe(3);\n  expect(clamp(-1, 0, 3)).toBe(0);\n});\n" };
const RED_PERF = { [`${MU}/test/clamp.perf.test.ts`]: "import { expect, it } from 'vitest';\nimport { clamp } from '../src/math';\n\nit('clamps 10000 values within 2000 ms', () => {\n  const start = performance.now();\n  let inRange = 0;\n  for (let i = 0; i < 10000; i++) if (clamp(i, 0, 3) <= 3) inRange++;\n  expect(inRange).toBe(10000);\n  expect(performance.now() - start).toBeLessThan(2000);\n});\n" };
const GREEN = { [`${MU}/src/math.ts`]: 'export function add(a: number, b: number): number {\n  return a + b;\n}\n\nexport function clamp(x: number, lo: number, hi: number): number {\n  return Math.min(hi, Math.max(lo, x));\n}\n' };

// A hand run of the mission-ui suite on the installed fixture with `files` written for this case only.
function muCase(d, files, env = {}) {
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(dirname(join(d, p)), { recursive: true });
    writeFileSync(join(d, p), text);
  }
  const file = join(temp('story-mu-result-'), 'result.json');
  try {
    const r = spawnSync('bash', [RUNNER], { cwd: d, encoding: 'utf8', env: storyEnv({ STORY_TEST_ONLY: 'mission-ui', STORY_TEST_RESULT: file, ...env }) });
    return { r, out: defang(r.stdout), result: readResult(file) };
  } finally {
    for (const p of Object.keys(files)) rmSync(join(d, p), { force: true });
    git(d, 'checkout', '-q', '--', '.');
  }
}
function readResult(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}
const mu = (result) => result?.suites?.['mission-ui'];
const tools = (result) => mu(result)?.tools;

test('real browser: the fixture passes; unit then perf, the browser started offline from the cache (pinned, launched)', { timeout: 600_000 }, () => {
  const { r, out, result } = muCase(fixture(), {});
  assert.equal(r.status, 0, quote(out));
  assert.equal(mu(result)?.browser?.started, true, quote(out));
  assert.equal(mu(result)?.browser?.cause, null);
  assert.match(String(mu(result)?.browser?.pinned), /^\d+$/);
  assert.match(String(mu(result)?.browser?.launched), /^\d+$/);
  assert.match(out, /story-test: mission-ui: browser: pinned \d+, launched \d+ \(\d+(\.\d+)+\)/);
  assert.deepEqual(tools(result)?.unit?.files, { [`${MU}/test/add.test.ts`]: { exit: 0, signals: [] } });
  assert.deepEqual(tools(result)?.perf?.files, { [`${MU}/test/add.perf.test.ts`]: { exit: 0, signals: [] } });
  assert.ok(out.indexOf('mission-ui: unit: exit 0') < out.indexOf('mission-ui: perf: vitest run'), 'perf did not start after unit ended');
  assert.equal(r.stdout.includes(CACHE), false, 'the log holds the cache path');
});

test('real browser: a failing unit test is exit 1 (unit 1, perf 0), and passes once clamp is implemented', { timeout: 600_000 }, () => {
  const d = fixture();
  const red = muCase(d, RED_UNIT);
  assert.equal(red.r.status, 1, quote(red.out));
  assert.equal(tools(red.result)?.unit?.exit, 1);
  assert.deepEqual(tools(red.result)?.unit?.files?.[`${MU}/test/clamp.test.ts`], { exit: 1, signals: [] });
  assert.equal(tools(red.result)?.perf?.exit, 0);
  const green = muCase(d, { ...RED_UNIT, ...GREEN });
  assert.equal(green.r.status, 0, quote(green.out));
  assert.deepEqual(tools(green.result)?.unit?.files?.[`${MU}/test/clamp.test.ts`], { exit: 0, signals: [] });
});

test('real browser: a failing perf test is exit 1 (perf 1, unit 0), and passes once clamp is implemented', { timeout: 600_000 }, () => {
  const d = fixture();
  const red = muCase(d, RED_PERF);
  assert.equal(red.r.status, 1, quote(red.out));
  assert.equal(tools(red.result)?.unit?.exit, 0);
  assert.equal(tools(red.result)?.perf?.exit, 1);
  assert.deepEqual(tools(red.result)?.perf?.files?.[`${MU}/test/clamp.perf.test.ts`], { exit: 1, signals: [] });
  const green = muCase(d, { ...RED_PERF, ...GREEN });
  assert.equal(green.r.status, 0, quote(green.out));
  assert.equal(tools(green.result)?.perf?.exit, 0);
});

test('real browser: a test file importing a package that is not installed is 2 with missing-package, naming it', { timeout: 600_000 }, () => {
  const spec = '@story-' + 'absent/tokens';
  const { r, out, result } = muCase(fixture(), { [`${MU}/test/absent.test.ts`]: `import { expect, it } from 'vitest';\nimport ${JSON.stringify(spec)};\n\nit('never runs', () => {\n  expect(1).toBe(1);\n});\n` });
  assert.equal(r.status, 2, quote(out));
  assert.deepEqual(tools(result)?.unit?.files?.[`${MU}/test/absent.test.ts`], { exit: 2, signals: ['missing-package'] });
  assert.ok(out.includes(spec), `the log does not name ${spec}: ${quote(out)}`);
});

// ---- a browser killed mid-run (plan D1 "Disconnect"; the recorded probe is fixtures/vitest-browser/disconnect.*) ----
const children = (pid) => {
  const out = [];
  for (const p of readdirSync('/proc').filter((x) => /^\d+$/.test(x))) {
    try {
      const stat = readFileSync(`/proc/${p}/stat`, 'utf8');
      const ppid = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1]);
      if (ppid === pid) out.push(Number(p));
    } catch {
      // gone
    }
  }
  return out;
};
const cmdline = (pid) => {
  try {
    return readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0').join(' ');
  } catch {
    return '';
  }
};
// The main browser process vitest started below `pid` (not the launch check's: its ancestors hold no vitest).
function vitestBrowser(pid, underVitest = false) {
  for (const c of children(pid)) {
    const cmd = cmdline(c);
    const vitest = underVitest || /vitest/.test(cmd);
    if (vitest && /headless[_-]shell|chrom/i.test(cmd) && !/--type=/.test(cmd)) return c;
    const found = vitestBrowser(c, vitest);
    if (found) return found;
  }
  return null;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('real browser: a browser killed mid-run is 2, the file signal disconnected, the browser cause disconnected', { timeout: 600_000 }, async () => {
  const d = fixture();
  const wait = { [`${MU}/test/wait.test.ts`]: "import { expect, it } from 'vitest';\n\nit('waits while the browser is killed', async () => {\n  await new Promise((r) => setTimeout(r, 20000));\n  expect(1).toBe(1);\n}, 60000);\n" };
  for (const [p, text] of Object.entries(wait)) writeFileSync(join(d, p), text);
  const file = join(temp('story-mu-result-'), 'result.json');
  try {
    const child = spawn('bash', [RUNNER], { cwd: d, env: storyEnv({ STORY_TEST_ONLY: 'mission-ui', STORY_TEST_RESULT: file }) });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.stderr.on('data', (c) => { out += c; });
    const done = new Promise((r) => child.on('close', (code) => r(code)));
    let exited = null;
    done.then((code) => { exited = code; });
    let killed = null;
    for (let i = 0; i < 240 && exited === null && killed === null; i++) {
      await sleep(250);
      const b = vitestBrowser(child.pid);
      if (b) {
        // The fixture's own test ends at once; wait.test.ts holds the browser for 20 s.
        await sleep(3000);
        try {
          process.kill(b, 'SIGKILL');
          killed = b;
        } catch {
          // gone before the kill
        }
      }
    }
    const code = await done;
    assert.ok(killed, `no browser of vitest was found to kill: ${quote(out)}`);
    const result = readResult(file);
    assert.equal(code, 2, quote(out));
    assert.equal(tools(result)?.unit?.exit, 2, quote(out));
    assert.ok(tools(result)?.unit?.files?.[`${MU}/test/wait.test.ts`]?.signals?.includes('disconnected'), JSON.stringify(tools(result)?.unit));
    assert.equal(mu(result)?.browser?.cause, 'disconnected');
    assert.match(defang(out), /story-test: mission-ui: unit: browser disconnected mid-run/);
  } finally {
    for (const p of Object.keys(wait)) rmSync(join(d, p), { force: true });
  }
});

// ---- two runner invocations at once (plan D6) ----
test('real browser: two runner invocations at once on two copies give both results, with their own ports', { timeout: 900_000 }, async () => {
  const a = fixture();
  const b = installed('story-mu-real-b-');
  for (const [p, text] of Object.entries(RED_UNIT)) writeFileSync(join(b, p), text);
  const run = (d) => new Promise((done) => {
    const file = join(temp('story-mu-result-'), 'result.json');
    const child = spawn('bash', [RUNNER], { cwd: d, env: storyEnv({ STORY_TEST_ONLY: 'mission-ui', STORY_TEST_RESULT: file }) });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.stderr.on('data', (c) => { out += c; });
    child.on('close', (code) => done({ code, out, result: readResult(file) }));
  });
  const [ra, rb] = await Promise.all([run(a), run(b)]);
  assert.equal(ra.code, 0, quote(ra.out));
  assert.equal(rb.code, 1, quote(rb.out));
  assert.equal(tools(rb.result)?.unit?.files?.[`${MU}/test/clamp.test.ts`]?.exit, 1);
  const ports = (out) => [...out.matchAll(/--browser\.api\.port=(\d+)/g)].map((m) => m[1]);
  const [pa, pb] = [ports(ra.out), ports(rb.out)];
  assert.equal(pa.length, 2, quote(ra.out));
  assert.equal(pb.length, 2, quote(rb.out));
  assert.equal(pa.some((p) => pb.includes(p)), false, `the runs shared a port: ${pa} ${pb}`);
});

// ---- the cache through an outer runner (plan D10): the caller sets only PLAYWRIGHT_BROWSERS_PATH ----
test('real browser: an outer runner whose caller sets only PLAYWRIGHT_BROWSERS_PATH passes the cache to an inner run, which starts the browser', { timeout: 600_000 }, () => {
  const d = fixture();
  const result = join(temp('story-mu-inner-'), 'inner.json');
  const outer = [
    "import assert from 'node:assert/strict';",
    "import { spawnSync } from 'node:child_process';",
    "import { readFileSync } from 'node:fs';",
    "import { test } from 'node:test';",
    "test('the inner run starts the browser', () => {",
    `  const env = { ...process.env, STORY_TEST_ONLY: 'mission-ui', STORY_TEST_RESULT: ${JSON.stringify(result)} };`,
    '  delete env.STORY_TEST_NODE_FILES;',
    `  const r = spawnSync('bash', [${JSON.stringify(RUNNER)}], { cwd: ${JSON.stringify(d)}, encoding: 'utf8', env });`,
    "  const suite = JSON.parse(readFileSync(" + JSON.stringify(result) + ", 'utf8')).suites['mission-ui'];",
    '  assert.equal(suite.browser.started, true, r.stdout.slice(-2000));',
    '  assert.equal(r.status, 0, r.stdout.slice(-2000));',
    '});',
    '',
  ].join('\n');
  writeFileSync(join(d, 'outer.test.mjs'), outer);
  git(d, 'add', 'outer.test.mjs');
  try {
    const env = storyEnv({ STORY_TEST_ONLY: 'node', STORY_TEST_NODE_FILES: 'outer.test.mjs', PLAYWRIGHT_BROWSERS_PATH: CACHE });
    delete env.STORY_BROWSER_CACHE;
    const r = spawnSync('bash', [RUNNER], { cwd: d, encoding: 'utf8', env });
    assert.equal(r.status, 0, quote(r.stdout));
    assert.match(r.stdout, /story-test: node: outer\.test\.mjs exit 0/);
    assert.equal(readResult(result)?.suites?.['mission-ui']?.browser?.started, true);
  } finally {
    git(d, 'rm', '-q', '--cached', 'outer.test.mjs');
    rmSync(join(d, 'outer.test.mjs'), { force: true });
  }
});

// ---- red.sh and tdd-check with the mission-ui suite (SC-001, analysis E4) ----
// A fixture main checkout: the layout above, the installed story extension with the repository's own story-config.yml
// (test_pathspec with packages/mission-ui/test/**), and an op whose phase 1 starts at the base commit.
function flowRepo() {
  const d = repo(layout(), 'story-mu-flow-');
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
    return { unparsed: quote(text) };
  }
};
const phaseLog = (d, name) => {
  const p = join(d, 'ops/001-a/reviews/phase-1', name);
  return existsSync(p) ? defang(readFileSync(p, 'utf8')) : '';
};

for (const [tool, red] of [['unit', RED_UNIT], ['perf', RED_PERF]]) {
  test(`flow (SC-001): red.sh records a failing mission-ui ${tool} test with exit 1, and tdd-check passes after the green commit`, { timeout: 1_800_000 }, () => {
    const d = flowRepo();
    commitFiles(d, red, 'test: red');
    const rr = spawnSync('bash', ['.specify/extensions/story/scripts/red.sh', '1', 'phase'], { cwd: d, encoding: 'utf8', env: storyEnv() });
    const rec = lastJson(rr.stdout);
    const redLog = phaseLog(d, 'red-phase.log');
    assert.equal(rec.exit_code, 1, `${JSON.stringify(rec)}\n${redLog.slice(-4000)}`);
    assert.equal(rec.tests_only, true);
    assert.equal(rec.recorded, true);
    const file = Object.keys(red)[0];
    assert.match(redLog, new RegExp(`mission-ui: ${tool}: ${file.replace(/[.]/g, '\\.')} exit 1`));
    assert.match(redLog, /mission-ui: browser: pinned \d+, launched \d+/);
    assert.equal(redLog.includes(CACHE), false, 'the red log holds the cache path');
    commitFiles(d, GREEN, 'feat: green');
    const tc = spawnSync('bash', ['.specify/extensions/story/scripts/tdd-check.sh', '1'], { cwd: d, encoding: 'utf8', env: storyEnv() });
    const rep = lastJson(tc.stdout);
    assert.equal(rep.status, 'pass', `${JSON.stringify(rep)}\n${phaseLog(d, 'check-head.log').slice(-3000)}`);
    assert.equal(rep.final_tests_on_base_exit, 1);
    assert.equal(rep.head_exit, 0);
    assert.match(phaseLog(d, 'check-head.log'), new RegExp(`mission-ui: ${tool}: ${file.replace(/[.]/g, '\\.')} exit 0`));
  });
}

// ---- mission-shell `unit` with a real browser (specs/032 T023; plan D2, D10; SC-001, US2) ----
// The fixture checkout for mission-shell: the workspace's manifests and lockfile, and browser-shell-pkg as
// packages/mission-shell (its own vitest.config.ts and tsconfig.json over the copied package.json). The fixture has no
// .svelte component (T023); its tsconfig.json names a `files` entry next to `include`, so svelte-check, which the suite
// runs with --fail-on-warnings, does not warn that the project has no .svelte input.
function shellLayout() {
  const files = {};
  const copy = (p) => { files[p] = readFileSync(join(root, p), 'utf8'); };
  for (const p of ['package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'tsconfig.base.json']) copy(p);
  for (const imp of lockImporters()) copy(imp === '.' ? 'package.json' : `${imp}/package.json`);
  for (const p of filesUnder(SHELL_FIXTURE)) files[`${MS}/${p}`] = readFileSync(join(SHELL_FIXTURE, p), 'utf8');
  return {
    ...files,
    '.gitignore': 'node_modules/\ntest-results/\n',
  };
}
let shellShared = null;
const shellFixture = () => {
  if (!shellShared) {
    shellShared = repo(shellLayout(), 'story-ms-real-');
    const s = setup(shellShared);
    assert.equal(s.status, 0, quote(s.stdout + s.stderr));
  }
  return shellShared;
};
const RED_SHELL = { [`${MS}/test/clamp.test.ts`]: "import { expect, it } from 'vitest';\nimport { clamp } from '../src/math';\n\nit('clamps into the range, in a browser document', () => {\n  const el = document.createElement('output');\n  el.textContent = String(clamp(5, 0, 3));\n  document.body.append(el);\n  expect(el.textContent).toBe('3');\n  expect(clamp(-1, 0, 3)).toBe(0);\n});\n" };
const GREEN_SHELL = { [`${MS}/src/math.ts`]: 'export function add(a: number, b: number): number {\n  return a + b;\n}\n\nexport function clamp(x: number, lo: number, hi: number): number {\n  return Math.min(hi, Math.max(lo, x));\n}\n' };
// A hand run of the mission-shell suite (named in STORY_TEST_ONLY, so it runs `unit`) with `files` for this case only.
function shellCase(d, files, env = {}) {
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(dirname(join(d, p)), { recursive: true });
    writeFileSync(join(d, p), text);
  }
  const file = join(temp('story-ms-result-'), 'result.json');
  try {
    const r = spawnSync('bash', [RUNNER], { cwd: d, encoding: 'utf8', env: storyEnv({ STORY_TEST_ONLY: 'mission-shell', STORY_TEST_RESULT: file, ...env }) });
    return { r, out: defang(r.stdout), result: readResult(file) };
  } finally {
    for (const p of Object.keys(files)) rmSync(join(d, p), { force: true });
    git(d, 'checkout', '-q', '--', '.');
  }
}
const shell = (result) => result?.suites?.['mission-shell'];

test('real browser (mission-shell): the browser-shell-pkg fixture starts the browser and its unit file\'s tests run, not a failed start', { timeout: 600_000 }, () => {
  const { r, out, result } = shellCase(shellFixture(), {});
  assert.equal(shell(result)?.browser?.started, true, quote(out));
  assert.equal(shell(result)?.browser?.cause, null, quote(out));
  assert.match(out, /story-test: mission-shell: browser: pinned \d+, launched \d+ \(\d+(\.\d+)+\)/);
  assert.deepEqual(shell(result)?.tools?.unit?.files, { [`${MS}/test/add.test.ts`]: { exit: 0, signals: [] } }, quote(out));
  assert.deepEqual(shell(result)?.tools?.unit?.unhandled, [], quote(out));
  assert.equal(shell(result)?.tools?.svelte_check?.exit, 0, quote(out));
  assert.deepEqual(shell(result)?.tools?.logic?.files, { [`${MS}/test/logic/add.test.ts`]: { exit: 0, signals: [] } });
  assert.equal(r.status, 0, quote(out));
  assert.equal(r.stdout.includes(CACHE), false, 'the log holds the cache path');
});

test('real browser (mission-shell): a failing unit test is exit 1 (unit 1, svelte-check and logic 0), and passes once clamp is implemented', { timeout: 600_000 }, () => {
  const d = shellFixture();
  const red = shellCase(d, RED_SHELL);
  assert.equal(red.r.status, 1, quote(red.out));
  assert.equal(shell(red.result)?.tools?.unit?.exit, 1);
  assert.deepEqual(shell(red.result)?.tools?.unit?.files?.[`${MS}/test/clamp.test.ts`], { exit: 1, signals: [] });
  assert.equal(shell(red.result)?.tools?.svelte_check?.exit, 0);
  assert.equal(shell(red.result)?.tools?.logic?.exit, 0);
  const green = shellCase(d, { ...RED_SHELL, ...GREEN_SHELL });
  assert.equal(green.r.status, 0, quote(green.out));
  assert.deepEqual(shell(green.result)?.tools?.unit?.files?.[`${MS}/test/clamp.test.ts`], { exit: 0, signals: [] });
});

// The flow on the mission-shell fixture: the layout above as the main checkout, the installed story extension and an
// op whose phase 1 starts at the base commit (as flowRepo).
function shellFlowRepo() {
  const d = repo(shellLayout(), 'story-ms-flow-');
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

test('flow (SC-001, US2-1): red.sh records a failing mission-shell unit test with exit 1 through the unit project, and tdd-check passes after the green commit', { timeout: 1_800_000 }, () => {
  const d = shellFlowRepo();
  commitFiles(d, RED_SHELL, 'test: red');
  const rr = spawnSync('bash', ['.specify/extensions/story/scripts/red.sh', '1', 'phase'], { cwd: d, encoding: 'utf8', env: storyEnv() });
  const rec = lastJson(rr.stdout);
  const redLog = phaseLog(d, 'red-phase.log');
  assert.equal(rec.exit_code, 1, `${JSON.stringify(rec)}\n${redLog.slice(-4000)}`);
  assert.equal(rec.tests_only, true);
  assert.equal(rec.recorded, true);
  assert.match(redLog, /mission-shell: unit: packages\/mission-shell\/test\/clamp\.test\.ts exit 1/);
  assert.match(redLog, /mission-shell: browser: pinned \d+, launched \d+/);
  assert.equal(redLog.includes(CACHE), false, 'the red log holds the cache path');
  commitFiles(d, GREEN_SHELL, 'feat: green');
  const tc = spawnSync('bash', ['.specify/extensions/story/scripts/tdd-check.sh', '1'], { cwd: d, encoding: 'utf8', env: storyEnv() });
  const rep = lastJson(tc.stdout);
  assert.equal(rep.status, 'pass', `${JSON.stringify(rep)}\n${phaseLog(d, 'check-head.log').slice(-3000)}`);
  assert.equal(rep.final_tests_on_base_exit, 1);
  assert.equal(rep.head_exit, 0);
  assert.match(phaseLog(d, 'check-head.log'), /mission-shell: unit: packages\/mission-shell\/test\/clamp\.test\.ts exit 0/);
});

// ---- FR-018 on base for the browser tools through a whole tdd-check (specs/032 FR-018, plan D7; T033) ----
// The accepted case per browser tool: a scaffold commit adds a module with no behaviour (scaffold.sh records it), the
// red commit adds a test importing it, the green commit implements it. On base the overlaid test cannot load (its
// relative module is missing): raw exit 2, which FR-018 counts as 1, so tdd-check passes.
const NEUTRAL_CLAMP = 'export function clamp(x: number, lo: number, hi: number): number {\n  void lo;\n  void hi;\n  return x;\n}\n';
const REAL_CLAMP = 'export function clamp(x: number, lo: number, hi: number): number {\n  return Math.min(hi, Math.max(lo, x));\n}\n';
const D7_FLOW = [
  ['mission-ui', 'unit', flowRepo, `${MU}/src/clamp.ts`, `${MU}/test/clamp-new.test.ts`, "import { expect, it } from 'vitest';\nimport { clamp } from '../src/clamp';\n\nit('clamps into the range', () => {\n  expect(clamp(5, 0, 3)).toBe(3);\n});\n"],
  ['mission-ui', 'perf', flowRepo, `${MU}/src/clamp.ts`, `${MU}/test/clamp-new.perf.test.ts`, "import { expect, it } from 'vitest';\nimport { clamp } from '../src/clamp';\n\nit('clamps 10000 values within 2000 ms', () => {\n  const start = performance.now();\n  let inRange = 0;\n  for (let i = 0; i < 10000; i++) if (clamp(i, 0, 3) <= 3) inRange++;\n  expect(inRange).toBe(10000);\n  expect(performance.now() - start).toBeLessThan(2000);\n});\n"],
  ['mission-shell', 'unit', shellFlowRepo, `${MS}/src/clamp.ts`, `${MS}/test/clamp-new.test.ts`, "import { expect, it } from 'vitest';\nimport { clamp } from '../src/clamp';\n\nit('clamps into the range, in a browser document', () => {\n  const el = document.createElement('output');\n  el.textContent = String(clamp(5, 0, 3));\n  document.body.append(el);\n  expect(el.textContent).toBe('3');\n});\n"],
];
for (const [suite, tool, makeRepo, modulePath, testPath, testText] of D7_FLOW) {
  test(`flow (FR-018, D7): ${suite} ${tool}: a red test importing a module the scaffold adds counts as red on base, and tdd-check passes`, { timeout: 1_800_000 }, () => {
    const d = makeRepo();
    commitFiles(d, { [modulePath]: NEUTRAL_CLAMP }, 'chore: scaffold');
    const sc = spawnSync('bash', ['.specify/extensions/story/scripts/scaffold.sh', '1'], { cwd: d, encoding: 'utf8', env: storyEnv() });
    assert.equal(lastJson(sc.stdout).recorded, true, quote(sc.stdout + sc.stderr));
    git(d, 'add', '-A');
    git(d, 'commit', '-q', '-m', 'docs: scaffold record');
    commitFiles(d, { [testPath]: testText }, 'test: red');
    const rr = spawnSync('bash', ['.specify/extensions/story/scripts/red.sh', '1', 'phase'], { cwd: d, encoding: 'utf8', env: storyEnv() });
    const rec = lastJson(rr.stdout);
    assert.equal(rec.exit_code, 1, `${JSON.stringify(rec)}\n${phaseLog(d, 'red-phase.log').slice(-4000)}`);
    assert.equal(rec.recorded, true);
    commitFiles(d, { [modulePath]: REAL_CLAMP }, 'feat: green');
    const tc = spawnSync('bash', ['.specify/extensions/story/scripts/tdd-check.sh', '1'], { cwd: d, encoding: 'utf8', env: storyEnv() });
    const rep = lastJson(tc.stdout);
    const baseLog = phaseLog(d, 'check-final-tests-on-base.log');
    assert.equal(rep.final_tests_on_base_exit, 2, `${JSON.stringify(rep)}\n${baseLog.slice(-4000)}`);
    assert.equal(rep.final_tests_on_base_counted, 1, `${JSON.stringify(rep)}\n${baseLog.slice(-4000)}`);
    assert.match(rep.final_tests_on_base_reason ?? '', /missing relative module in overlaid tests/);
    assert.ok(String(rep.final_tests_on_base_reason).includes(`${suite} ${tool}: ${testPath}`), rep.final_tests_on_base_reason);
    assert.equal(rep.status, 'pass', `${JSON.stringify(rep)}\n${phaseLog(d, 'check-head.log').slice(-3000)}`);
    assert.equal(rep.head_exit, 0);
    assert.equal(JSON.stringify(rep).includes(CACHE), false, 'tdd-check.json holds the cache path');
  });
}
