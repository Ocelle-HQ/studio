// record-gate.sh with an explicit approvals file (PLAN-FRESH-2-002 option a, research R9, data-model "Scorecard gate
// record"): `--approvals docs/governance/<name>-approvals.md` writes the header and the row there and commits only that
// file; any other path, a `..` or a feature's approvals.md is refused; without the option the row still goes to the
// current feature. Each case runs the canonical script on a temporary fixture repository. Fixture paths are built from
// segments.
// Run: node --test tooling/speckit/test/record-gate.test.mjs
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const p = (...segments) => segments.join('/');
const GATE = p('tooling', 'speckit', 'bin', 'record-gate.sh');
const FEATURE = p('specs', '001-a');
const SCORECARD_APPROVALS = p('docs', 'governance', 'scorecard-approvals.md');
const HEADER = '| At | Gate | Choice | Operator | HEAD | Note |\n|---|---|---|---|---|---|\n';
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1' } }).trim();
}

function parsed(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function fixture() {
  const d = mkdtempSync(join(tmpdir(), 'gate-'));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  mkdirSync(join(d, dirname(GATE)), { recursive: true });
  cpSync(join(root, GATE), join(d, GATE));
  mkdirSync(join(d, FEATURE), { recursive: true });
  writeFileSync(join(d, FEATURE, 'spec.md'), 'spec\n');
  mkdirSync(join(d, '.specify'));
  writeFileSync(join(d, '.specify', 'feature.json'), `{"feature_directory": "${FEATURE}"}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'base');
  return d;
}

const env = { ...process.env, GIT_CONFIG_NOSYSTEM: '1', STUDIO_OPERATOR: 'op-1' };
delete env.SPECIFY_FEATURE_DIRECTORY;
const gate = (d, ...args) => spawnSync('bash', [GATE, ...args], { cwd: d, encoding: 'utf8', env });
const rows = (text) => text.split('\n').filter((l) => /^\| \d{4}-/.test(l)).map((l) => l.split('|').slice(1, -1).map((c) => c.trim()));

test('--approvals docs/governance/scorecard-approvals.md writes the header and the row there and commits only that file', () => {
  const d = fixture();
  const before = git(d, 'rev-parse', 'HEAD');
  const r = gate(d, '--approvals', SCORECARD_APPROVALS, 'scorecard', 'approve');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const text = readFileSync(join(d, SCORECARD_APPROVALS), 'utf8');
  assert.ok(text.includes(HEADER), text);
  const [row] = rows(text);
  assert.deepEqual(row.slice(1), ['scorecard', 'approve', 'human:op-1', before, '-']);
  assert.match(row[0], /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
  assert.equal(git(d, 'rev-parse', 'HEAD^'), before, 'one commit');
  assert.deepEqual(git(d, 'show', '--name-only', '--format=', 'HEAD').split('\n'), [SCORECARD_APPROVALS]);
  assert.match(git(d, 'log', '-1', '--format=%B'), /Signed-off-by: /);
  assert.ok(!existsSync(join(d, FEATURE, 'approvals.md')), "no feature's approvals.md is touched");
  assert.equal(parsed(r.stdout)?.approvals, SCORECARD_APPROVALS, r.stdout);

  // A second gate appends a row under the same header; its HEAD is the commit before the row.
  const mid = git(d, 'rev-parse', 'HEAD');
  const again = gate(d, '--approvals', SCORECARD_APPROVALS, 'scorecard', 'reject', 'stale data');
  assert.equal(again.status, 0, again.stdout + again.stderr);
  const text2 = readFileSync(join(d, SCORECARD_APPROVALS), 'utf8');
  assert.equal(text2.split(HEADER).length, 2, 'one header');
  assert.deepEqual(rows(text2).map((x) => x.slice(1)), [
    ['scorecard', 'approve', 'human:op-1', before, '-'],
    ['scorecard', 'reject', 'human:op-1', mid, 'stale data'],
  ]);
});

test('another docs/governance/<name>-approvals.md is accepted', () => {
  const d = fixture();
  const file = p('docs', 'governance', 'release-train-approvals.md');
  const r = gate(d, '--approvals', file, 'release', 'approve');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(rows(readFileSync(join(d, file), 'utf8')).length, 1);
  assert.deepEqual(git(d, 'show', '--name-only', '--format=', 'HEAD').split('\n'), [file]);
});

test('an approvals path outside the pattern, with .., or a feature approvals.md is refused and nothing is committed', () => {
  for (const bad of [
    p(FEATURE, 'approvals.md'),
    p('docs', 'governance', '..', 'governance', 'x-approvals.md'),
    p('docs', 'governance', 'sub', 'x-approvals.md'),
    p('docs', 'governance', 'approvals.md'),
    p('docs', 'governance', 'Scorecard-approvals.md'),
    p('docs', 'governance', 'scorecard-approvals.txt'),
    p('docs', 'other', 'scorecard-approvals.md'),
    `./${SCORECARD_APPROVALS}`,
    `/${SCORECARD_APPROVALS}`,
    '',
  ]) {
    const d = fixture();
    const head = git(d, 'rev-parse', 'HEAD');
    const r = gate(d, '--approvals', bad, 'scorecard', 'approve');
    assert.equal(r.status, 2, `${bad}: ${r.stdout}${r.stderr}`);
    assert.match(r.stderr, /--approvals/, `${bad}: the refusal names the option`);
    assert.equal(git(d, 'rev-parse', 'HEAD'), head, `${bad}: no commit`);
    assert.equal(git(d, 'status', '--porcelain'), '', `${bad}: no file written`);
  }
});

test('with and without the option: the governance file gets its row, and without it the row goes to the current feature', () => {
  const d = fixture();
  assert.equal(gate(d, '--approvals', SCORECARD_APPROVALS, 'scorecard', 'approve').status, 0);
  const r = gate(d, 'plan', 'approve');
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(git(d, 'show', '--name-only', '--format=', 'HEAD').split('\n'), [p(FEATURE, 'approvals.md')]);
  assert.deepEqual(rows(readFileSync(join(d, FEATURE, 'approvals.md'), 'utf8')).map((x) => x[1]), ['plan']);
  assert.deepEqual(rows(readFileSync(join(d, SCORECARD_APPROVALS), 'utf8')).map((x) => x[1]), ['scorecard']);
});
