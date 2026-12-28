// The landing fold keeps the landing start (research R8, data-model "Landing start", PLAN-CORRECTNESS-1-001):
// fold-history.sh adds the commit named by reviews/landing/start.sha to its keep set and remaps the file in its
// remap commit like base.sha, so landing-record.mjs `write` still finds start.sha on the folded history.
// Every case runs on a temporary fixture repository. Fixture paths are built from segments.
// Run: node --test tooling/speckit/test/fold-history.test.mjs
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const FOLD = p('tooling', 'speckit', 'bin', 'fold-history.sh');
const LANDING = join(root, 'tooling', 'speckit', 'bin', 'landing-record.mjs');
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));
function p(...segments) {
  return segments.join('/');
}

const FEATURE = p('specs', '001-a');
const START_SHA = p(FEATURE, 'reviews', 'landing', 'start.sha');
const BASE1 = p(FEATURE, 'reviews', 'phase-1', 'base.sha');

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1' } }).trim();
}

function commit(d, rel, text, msg) {
  mkdirSync(dirname(join(d, rel)), { recursive: true });
  writeFileSync(join(d, rel), text);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-s', '-m', msg);
  return git(d, 'rev-parse', 'HEAD');
}

function parsed(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// A feature branch with one phase, a landing start S after the phase's commits and three landing commits; the
// commits between the phase base and HEAD fold into one group unless S is kept.
function branch() {
  const d = mkdtempSync(join(tmpdir(), 'fold-'));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  mkdirSync(join(d, 'tooling', 'speckit', 'bin'), { recursive: true });
  cpSync(join(root, FOLD), join(d, FOLD));
  const prBase = commit(d, 'README.md', 'root\n', 'chore: root');
  git(d, 'checkout', '-q', '-b', 'feat');
  const b1 = commit(d, p(FEATURE, 'spec.md'), 'spec\n', 'docs: spec');
  commit(d, BASE1, `${b1}\n`, 'chore(phase-1): record base');
  commit(d, p('src', 'one.txt'), '1\n', 'feat: phase 1');
  const s = commit(d, p('src', 'one.txt'), '1 more\n', 'fix: phase 1 fix');
  commit(d, START_SHA, `${s}\n`, 'chore(landing): start');
  commit(d, p('src', 'one.txt'), '1 landed\n', 'fix(landing): fold a finding');
  const head = commit(d, p('docs', 'summary.md'), 's\n', 'docs(landing): summary');
  return { d, prBase, b1, s, head };
}

const fold = (d, base) => spawnSync('bash', [FOLD, base, FEATURE, 'landing'], { cwd: d, encoding: 'utf8' });

test('the landing fold keeps the commit named by start.sha and remaps the file (R8)', () => {
  const f = branch();
  const sTree = git(f.d, 'rev-parse', `${f.s}^{tree}`);
  const r = fold(f.d, f.prBase);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(parsed(r.stdout)?.ok, true, r.stdout);
  const remapped = readFileSync(join(f.d, START_SHA), 'utf8').trim();
  assert.match(remapped, /^[0-9a-f]{40}$/);
  assert.notEqual(remapped, f.s, 'start.sha names the folded commit');
  assert.equal(spawnSync('git', ['merge-base', '--is-ancestor', remapped, 'HEAD'], { cwd: f.d }).status, 0, 'start.sha is on the folded history');
  assert.equal(git(f.d, 'rev-parse', `${remapped}^{tree}`), sTree, 'the kept commit has the tree of the old start');
  const map = readFileSync(join(f.d, FEATURE, 'reviews', 'history-map.txt'), 'utf8');
  assert.ok(map.split('\n').includes(`${f.s} ${remapped}`), map);
  assert.equal(git(f.d, 'log', '-1', '--format=%s'), 'chore(landing): remap evidence SHAs after the history fold');
  const changed = git(f.d, 'diff', '--name-only', 'HEAD^', 'HEAD').split('\n').sort();
  assert.ok(changed.includes(START_SHA), changed.join(' '));
});

test('landing-record write succeeds after the landing fold', () => {
  const f = branch();
  assert.equal(fold(f.d, f.prBase).status, 0);
  assert.ok(existsSync(LANDING), 'tooling/speckit/bin/landing-record.mjs does not exist');
  const w = spawnSync(process.execPath, [LANDING, 'write', FEATURE, '--pr', '3'], { cwd: f.d, encoding: 'utf8' });
  assert.equal(w.status, 0, w.stdout + w.stderr);
  const rec = parsed(readFileSync(join(f.d, FEATURE, 'reviews', 'landing.json'), 'utf8'));
  const start = readFileSync(join(f.d, START_SHA), 'utf8').trim();
  assert.equal(rec.phases['1'].commits.at(-1), start, 'phase 1 ends at the remapped start');
  assert.ok(rec.landing.count >= 1);
  assert.ok(!rec.phases['1'].commits.includes(git(f.d, 'rev-parse', 'HEAD')), 'the remap commit is a landing commit');
});

// red-commits lines (landing L1-01, phase 5 round 6 OP-01): red.sh writes `<label> <sha> tooling=<tree>` since
// specs/014 phase 1; older lines are `<label> <sha>`. A phase fold keeps each red commit and its parent, remaps the
// SHA and writes every field after it back unchanged. The phase: base.sha, a source commit (the red commit's parent),
// the red commit (tests only), the red-commits commit, the green commit.
const RED_COMMITS = p(FEATURE, 'reviews', 'phase-1', 'red-commits');
const TOOLING = `tooling=${'a'.repeat(40)}`;

function redPhase(extra) {
  const d = mkdtempSync(join(tmpdir(), 'fold-'));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  mkdirSync(join(d, 'tooling', 'speckit', 'bin'), { recursive: true });
  cpSync(join(root, FOLD), join(d, FOLD));
  const prBase = commit(d, 'README.md', 'root\n', 'chore: root');
  git(d, 'checkout', '-q', '-b', 'feat');
  const b1 = commit(d, p(FEATURE, 'spec.md'), 'spec\n', 'docs: spec');
  commit(d, BASE1, `${b1}\n`, 'chore(phase-1): record base');
  const parent = commit(d, p('src', 'one.txt'), '1\n', 'chore: prepare phase 1');
  const red = commit(d, p('test', 'one.test.mjs'), 'red\n', 'test: phase 1 red');
  const line = extra ? `phase ${red} ${extra}` : `phase ${red}`;
  commit(d, RED_COMMITS, `${line}\n`, 'chore(phase-1): record red commit');
  commit(d, p('src', 'one.txt'), '1 green\n', 'feat: phase 1');
  return { d, prBase, parent, red };
}

// The commit of the folded history (HEAD's ancestry) with the given tree, or undefined.
function onHistoryWithTree(d, tree) {
  return git(d, 'log', '--format=%H %T', 'HEAD').split('\n').map((l) => l.split(' ')).find(([, t]) => t === tree)?.[0];
}

for (const [name, extra] of [['three-field (tooling=<tree>)', TOOLING], ['two-field', '']]) {
  test(`a phase fold keeps the red commit and its parent of a ${name} red-commits line and remaps its SHA`, () => {
    const f = redPhase(extra);
    const redTree = git(f.d, 'rev-parse', `${f.red}^{tree}`);
    const parentTree = git(f.d, 'rev-parse', `${f.parent}^{tree}`);
    const r = spawnSync('bash', [FOLD, f.prBase, FEATURE, 'phase-1'], { cwd: f.d, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(parsed(r.stdout)?.ok, true, r.stdout);
    const newRed = onHistoryWithTree(f.d, redTree);
    assert.ok(newRed, 'the red commit is kept as a commit of the folded history');
    assert.ok(onHistoryWithTree(f.d, parentTree), "the red commit's parent is kept as a commit of the folded history");
    assert.equal(git(f.d, 'rev-parse', `${newRed}^^{tree}`), parentTree, 'the kept red commit sits on its kept parent');
    const lines = readFileSync(join(f.d, RED_COMMITS), 'utf8').split('\n').filter(Boolean);
    const want = extra ? `phase ${newRed} ${extra}` : `phase ${newRed}`;
    assert.deepEqual(lines, [want], 'red-commits names the folded red commit and keeps the fields after the SHA');
    assert.notEqual(newRed, f.red);
    const map = readFileSync(join(f.d, FEATURE, 'reviews', 'history-map.txt'), 'utf8');
    assert.ok(map.split('\n').includes(`${f.red} ${newRed}`), map);
  });
}
