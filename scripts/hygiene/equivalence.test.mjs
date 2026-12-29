// The equivalence tool (specs/028-hygiene-leg-cpu, contracts/equivalence-cli.md, plan D4 and D7), small form only:
// tiny git trees (`--tree`), scanner copies (`--baseline-scanner`, `--new-scanner`) and a tiny fixture module
// (`--fixtures`). The full evidence run (clean tree, every plant) is never run here. The tool is spawned and judged by
// its exit status, its output and the files it writes; a child's own error text never goes into an assertion message.
// Every value that would trip a hygiene rule is built from fragments at run time. Test titles avoid the bracketed rule
// ids.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir, userInfo } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { forbiddenNames } from './rules.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..', '..');
const TOOL = join(HERE, 'equivalence.mjs');
const work = mkdtempSync(join(tmpdir(), 'equivalence-test-'));
after(() => rmSync(work, { recursive: true, force: true }));

const TOKEN = 'tok=' + 'gh' + 'p_' + 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8';
const OLD_MESSAGE = 'token-shaped string with a body (value withheld)';
const NEW_MESSAGE = 'token-shaped string with a body (changed)';
const PARENT_NAME = 'quux' + 'wobble';
const PARENT_REPO = 'secret' + '-repo-x';
const CASE_NAME = 'zorb' + 'laxian';

// The tool gets the parent environment (the tests add HYGIENE_* values to it); it must keep them from every scanner
// spawn (plan D8). NODE_TEST_CONTEXT is the runner's own and is dropped.
const tool = (args, env = {}) =>
  spawnSync(process.execPath, [TOOL, ...args], { encoding: 'utf8', cwd: ROOT, env: { ...process.env, NODE_TEST_CONTEXT: undefined, ...env }, maxBuffer: 1 << 26 });
const git = (cwd, ...a) => execFileSync('git', a, { cwd, stdio: 'ignore' }); // NOSONAR S4036: git from PATH, test-only
const readJson = (p) => JSON.parse(readFileSync(p, 'utf8'));
const gitBlob = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

// A scanner directory: a copy of the repository's scripts/ modules (no tests), with node_modules beside it for yaml.
function scannerCopy(name) {
  const base = join(work, name);
  const scripts = join(base, 'scripts');
  mkdirSync(scripts, { recursive: true });
  cpSync(join(ROOT, 'scripts', 'check-hygiene.mjs'), join(scripts, 'check-hygiene.mjs'));
  for (const sub of ['hygiene', 'supply-chain', 'vendor']) {
    cpSync(join(ROOT, 'scripts', sub), join(scripts, sub), {
      recursive: true,
      filter: (src) => !src.endsWith('.test.mjs') && !src.includes(`${join('hygiene', 'fixtures')}`),
    });
  }
  symlinkSync(join(ROOT, 'node_modules'), join(base, 'node_modules'), 'dir');
  return scripts;
}

function tree(name, files) {
  const dir = join(work, name);
  mkdirSync(dir, { recursive: true });
  git(dir, 'init', '-q');
  for (const [p, c] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), c);
  }
  git(dir, 'add', '-A');
  return dir;
}

const A = scannerCopy('scanner-a');
const B = scannerCopy('scanner-b');
const CHANGED = scannerCopy('scanner-changed');
const rulesFile = join(CHANGED, 'hygiene', 'rules.mjs');
writeFileSync(rulesFile, readFileSync(rulesFile, 'utf8').replace(`'${OLD_MESSAGE}'`, `'${NEW_MESSAGE}'`));
const TREE = tree('tree-token', { 'a.txt': `first\n${TOKEN}\n`, 'b.md': `${PARENT_NAME} and ${PARENT_REPO}\n` });

// A tiny fixture module in the shape equivalence-fixtures.mjs exports.
const EXPECTED = join(work, 'expected.json');
const FIXTURES = join(work, 'tiny-fixtures.mjs');
writeFileSync(FIXTURES, `import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
export const expectedFile = ${JSON.stringify(EXPECTED)};
export function buildFixtures(dir) {
  const root = join(dir, 'tiny');
  mkdirSync(root, { recursive: true });
  execFileSync('git', ['init', '-q'], { cwd: root, stdio: 'ignore' });
  writeFileSync(join(root, 'a.txt'), ${JSON.stringify(`${TOKEN}\n${CASE_NAME} ${PARENT_NAME} ${PARENT_REPO}\n`)});
  execFileSync('git', ['add', '-A'], { cwd: root, stdio: 'ignore' });
  return {
    cli: [
      { fixture: 'tiny', mode: 'default', argv: ['--root', '.'], env: {} },
      { fixture: 'tiny', mode: 'default-names', argv: ['--root', '.'], env: { HYGIENE_FORBIDDEN_NAMES: ${JSON.stringify(CASE_NAME)} } },
    ],
    inProcess: [{ fixture: 'tiny/a.txt', file: 'a.txt', text: ${JSON.stringify(`${TOKEN}\n`)}, options: {} }],
  };
}
`);

const once = (fn) => { let v; let done = false; return () => { if (!done) { v = fn(); done = true; } return v; }; };
const smallTree = (extra = [], env = {}) => tool(['compare', '--baseline-scanner', A, '--new-scanner', B, '--tree', TREE, ...extra], env);
const evidencePath = (name) => join(work, `${name}.json`);
const repoBlobs = () => {
  const out = {};
  const walk = (d) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      const p = join(d, e.name);
      if (e.isDirectory()) walk(p);
      else out[relative(ROOT, p).split('\\').join('/')] = gitBlob(readFileSync(p));
    }
  };
  walk(join(ROOT, 'scripts'));
  return out;
};
const usernames = () => {
  let name = '';
  try { name = userInfo().username; } catch { name = ''; }
  return forbiddenNames(name);
};

// Shared runs, each spawned once however many tests read them.
const equalRun = once(() => {
  const ev = evidencePath('equal');
  return { r: smallTree(['--evidence', ev]), ev };
});
const recordRun = once(() => {
  rmSync(EXPECTED, { force: true });
  return tool(['record', '--baseline', 'HEAD', '--fixtures', FIXTURES, '--out', EXPECTED], { HYGIENE_FORBIDDEN_NAMES: PARENT_NAME, HYGIENE_PRIVATE_REPOS: PARENT_REPO });
});

test('two identical scanners compare equal on a tree, and the evidence records every case as the same', () => {
  const { r, ev } = equalRun();
  assert.equal(r.status, 0, 'compare exits 0 when every output is the same');
  assert.ok(existsSync(ev), 'compare writes the evidence file');
  const e = readJson(ev);
  assert.equal(e.differences, 0);
  assert.ok(e.cases.length >= 1);
  for (const c of e.cases) {
    assert.equal(c.same, true);
    assert.match(c.baseline.stdout, /^sha256:[0-9a-f]{64}$/, 'outputs are stored by digest');
    assert.equal(c.baseline.exit, 1);
    assert.equal(c.expected_exit, 1);
    assert.match(c.baseline.count_line, /^hygiene: \d+ finding\(s\)$/);
  }
  const paths = e.scanners.baseline.blobs.map((b) => b.path);
  for (const p of ['scripts/check-hygiene.mjs', 'scripts/hygiene/rules.mjs', 'scripts/hygiene/crate-names.mjs', 'scripts/vendor/integrity.mjs', 'scripts/supply-chain/workspace.mjs']) {
    assert.ok(paths.includes(p), `the module set holds ${p}`);
  }
  assert.ok(!paths.some((p) => p.endsWith('.test.mjs')), 'tests are not scanner modules');
  assert.deepEqual(e.scanners.new.blobs, e.scanners.baseline.blobs);
});

test('a one-line difference fails and names the tree, the mode and both lines', () => {
  const r = tool(['compare', '--baseline-scanner', A, '--new-scanner', CHANGED, '--tree', TREE]);
  assert.equal(r.status, 1, 'compare exits 1 at the first difference');
  assert.ok(r.stdout.includes('tree-token'), 'the tree is named');
  assert.ok(r.stdout.includes('default'), 'the mode is named');
  assert.ok(r.stdout.includes(`a.txt:2: ${OLD_MESSAGE}`), 'the baseline line is printed');
  assert.ok(r.stdout.includes(`a.txt:2: ${NEW_MESSAGE}`), 'the new line is printed');
});

test('record writes the expected file from the baseline revision, and compare round-trips against it', () => {
  const r = recordRun();
  assert.equal(r.status, 0, 'record exits 0');
  assert.ok(existsSync(EXPECTED), 'record writes the expected file');
  const x = readJson(EXPECTED);
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(); // NOSONAR S4036: test-only
  assert.equal(x.baseline.revision, head);
  assert.ok(x.baseline.scanner.some((s) => s.path === 'scripts/hygiene/rules.mjs' && /^[0-9a-f]{40}$/.test(s.blob)));
  assert.deepEqual(x.cli.map((c) => c.mode), ['default', 'default-names']);
  for (const c of x.cli) {
    assert.equal(c.exit, 1);
    assert.match(c.stdout, /\nhygiene: \d+ finding\(s\)\n$/, 'the complete stdout with its count line');
    assert.ok(c.stdout.includes('FINDING [plant-hygiene-token] a.txt:1:'));
    assert.ok(!c.stdout.includes('[private-repo-ref]'), 'a parent HYGIENE_PRIVATE_REPOS value never reaches a spawn');
  }
  assert.ok(!x.cli[0].stdout.includes('[os-username]'), 'a parent HYGIENE_FORBIDDEN_NAMES value never reaches a spawn');
  assert.ok(x.cli[1].stdout.includes('FINDING [os-username] a.txt:2:'), 'the case\'s own fake value does');
  assert.deepEqual(x.in_process.map((p) => [p.fixture, p.options, p.findings.map((f) => f.rule)]), [['tiny/a.txt', {}, ['plant-hygiene-token']]]);
  const ev = evidencePath('round-trip');
  const c = tool(['compare', '--baseline', 'HEAD', '--new-scanner', B, '--fixtures', FIXTURES, '--evidence', ev]);
  assert.equal(c.status, 0, 'compare against the recorded fixtures exits 0');
  const e = readJson(ev);
  assert.equal(e.differences, 0);
  assert.deepEqual(e.cases.filter((k) => k.tree === 'fixture:tiny').map((k) => [k.mode, k.expected_exit]), [['default', 1], ['default-names', 1]]);
});

test('record refuses to overwrite an existing expected file without --force', () => {
  const out = join(work, 'refuse.json');
  writeFileSync(out, '{"keep": true}\n');
  const r = tool(['record', '--baseline', 'HEAD', '--fixtures', FIXTURES, '--out', out]);
  assert.equal(r.status, 2, 'a refused overwrite is a tool error');
  assert.equal(readFileSync(out, 'utf8'), '{"keep": true}\n', 'the file is left as it was');
  const f = tool(['record', '--baseline', 'HEAD', '--fixtures', FIXTURES, '--out', out, '--force']);
  assert.equal(f.status, 0, 'with --force it is rewritten');
  assert.ok(Array.isArray(readJson(out).cli));
});

test('a control with a rule disabled in its emitting module fails the check, for a rule of rules.mjs and of another module', () => {
  const blobs = repoBlobs();
  for (const [rule, emitter] of [['plant-hygiene-token', 'scripts/hygiene/rules.mjs'], ['workflow-missing', 'scripts/check-hygiene.mjs']]) {
    const ev = evidencePath(`control-${rule}`);
    const r = smallTree(['--control', rule, '--evidence', ev]);
    assert.equal(r.status, 1, `${rule}: the control is detected`);
    assert.ok(!r.stdout.includes('control not detected'), rule);
    const e = readJson(ev);
    assert.equal(e.control.rule, rule);
    assert.equal(e.control.exit, 1);
    assert.ok(e.control.first_difference.tree.includes('tree-token'), rule);
    assert.equal(e.scanners.control.emitter, emitter);
    const changed = e.scanners.control.blobs.filter((b) => b.blob !== blobs[b.path]).map((b) => b.path);
    assert.deepEqual(changed, [emitter], `${rule}: the control differs from HEAD in the emitting module only`);
    assert.ok(e.scanners.control.blobs.length >= 9, 'the control records the whole module set');
  }
});

test('a control that changes no output is reported as not detected, and an unknown rule is a tool error', () => {
  const r = smallTree(['--control', 'npmrc-auth']);
  assert.equal(r.status, 1);
  assert.ok(r.stdout.includes('control not detected'));
  assert.equal(smallTree(['--control', 'no-such-rule']).status, 2);
});

test('two scanners that both fail closed on a tree are a tool error, never a pass', () => {
  const plain = join(work, 'not-a-repository');
  mkdirSync(plain, { recursive: true });
  writeFileSync(join(plain, 'a.txt'), 'x\n');
  const r = tool(['compare', '--baseline-scanner', A, '--new-scanner', B, '--tree', plain]);
  assert.equal(r.status, 2);
});

test('the same scanner directory on both sides is refused', () => {
  assert.equal(tool(['compare', '--baseline-scanner', A, '--new-scanner', A, '--tree', TREE]).status, 2);
});

test('parent HYGIENE_* values do not change the output', () => {
  const { r, ev: quiet } = equalRun();
  const loud = evidencePath('env-loud');
  assert.equal(r.status, 0);
  assert.equal(smallTree(['--evidence', loud], { HYGIENE_FORBIDDEN_NAMES: PARENT_NAME, HYGIENE_PRIVATE_REPOS: PARENT_REPO }).status, 0);
  const digests = (p) => readJson(p).cases.map((c) => [c.baseline.stdout, c.new.stdout]);
  assert.deepEqual(digests(loud), digests(quiet));
  assert.equal(JSON.stringify(readJson(loud).env).includes(PARENT_NAME), false, 'values are withheld');
});

test('the OS username is absent from what record and compare write', () => {
  const names = usernames();
  const { r, ev } = equalRun();
  assert.equal(recordRun().status, 0);
  assert.equal(r.status, 0);
  for (const p of [EXPECTED, ev]) {
    const text = readFileSync(p, 'utf8').toLowerCase();
    for (const n of names) assert.equal(text.includes(n), false, `${relative(work, p)} holds the OS username`);
    assert.equal(text.includes(work.toLowerCase()), false, `${relative(work, p)} holds a temporary path`);
  }
  assert.equal(typeof readJson(ev).env.username_forbidden, 'boolean');
});
