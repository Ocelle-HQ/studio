// Exit-code contract of tdd-check.sh (review N4 on PR #47). The workflow and units.sh read the status from
// tdd-check.json, so the default exit is 0 whatever the status; `--strict` is for a caller that reads the exit code
// alone, and exits 1 on "fail" or "unavailable".
// Run: node --test tooling/speckit/test/tdd-check.test.mjs
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1' } });
}

// A repo with the installed story extension and an op whose phase 1 was never started (no base.sha): status "fail".
function fixture() {
  const d = mkdtempSync(join(tmpdir(), 'tdd-check-'));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  for (const p of ['.specify/scripts', '.specify/extensions/story', 'tooling/speckit/bin']) cpSync(join(root, p), join(d, p), { recursive: true });
  mkdirSync(join(d, 'ops/001-a'), { recursive: true });
  writeFileSync(join(d, '.specify/feature.json'), '{"feature_directory": "ops/001-a"}\n');
  writeFileSync(join(d, 'ops/001-a/tasks.md'), '# Tasks\n');
  writeFileSync(join(d, 'ops/001-a/plan.md'), '# Plan\n');
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'base');
  return d;
}

const run = (d, ...args) => spawnSync('bash', ['.specify/extensions/story/scripts/tdd-check.sh', ...args], { cwd: d, encoding: 'utf8' });
const status = (d) => JSON.parse(readFileSync(join(d, 'ops/001-a/reviews/phase-1/tdd-check.json'), 'utf8')).status;

test('by default a failing check exits 0 and records status fail', () => {
  const d = fixture();
  const r = run(d, '1');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(status(d), 'fail');
});

test('--strict exits 1 on a failing check and still records it', () => {
  const d = fixture();
  const r = run(d, '1', '--strict');
  assert.equal(r.status, 1, r.stderr);
  assert.equal(status(d), 'fail');
  assert.match(r.stdout, /"status":"fail"/);
});
