// Tests for tooling/speckit/bin/guard-commit.sh, the PreToolUse hook that blocks merges, pushes to main, unsigned or
// unverified commits, and code commits without an approved triage record.
// Run: node --test tooling/speckit/test/guard-commit.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const guard = resolve(dirname(fileURLToPath(import.meta.url)), '../bin/guard-commit.sh');
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1' } });
}

// A repo whose origin/main has (governed) or lacks (bootstrap) the constitution, with an uncommitted code change.
function repo({ governed }) {
  const d = mkdtempSync(join(tmpdir(), 'guard-'));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  writeFileSync(join(d, 'README.md'), 'x\n');
  if (governed) {
    mkdirSync(join(d, '.specify/memory'), { recursive: true });
    writeFileSync(join(d, '.specify/memory/constitution.md'), '# C\n');
  }
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'base');
  git(d, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  mkdirSync(join(d, 'lib'));
  writeFileSync(join(d, 'lib/a.mjs'), 'export const a = 1;\n');
  return d;
}

function run(cwd, command) {
  const r = spawnSync('bash', [guard], { cwd, input: JSON.stringify({ tool_input: { command } }), encoding: 'utf8' });
  return { code: r.status, err: r.stderr };
}

function link(d, status) {
  mkdirSync(join(d, 'triage'));
  writeFileSync(join(d, 'triage/001-a.md'), `---\ntriage: 1\ndecision: op\nstatus: ${status}\n---\n`);
  mkdirSync(join(d, 'ops/001-a'), { recursive: true });
  writeFileSync(join(d, 'ops/001-a/op.md'), '---\ntriage: triage/001-a.md\n---\n');
  writeFileSync(join(d, '.specify/feature.json'), '{"feature_directory": "ops/001-a"}\n');
}

test('merges through gh are blocked', () => {
  const d = repo({ governed: true });
  assert.equal(run(d, 'gh pr merge 5 --squash').code, 2);
  assert.equal(run(d, 'gh api -X PUT repos/o/r/pulls/5/merge').code, 2);
});

test('pushes to main are blocked; a feature branch push passes', () => {
  const d = repo({ governed: true });
  assert.equal(run(d, 'git push origin main').code, 2);
  assert.equal(run(d, 'git push origin HEAD:refs/heads/main').code, 2);
  assert.equal(run(d, 'git push -u origin feature/x').code, 0);
});

test('--no-verify and --no-signoff are blocked', () => {
  const d = repo({ governed: true });
  assert.equal(run(d, 'git commit --no-verify -m x').code, 2);
  assert.equal(run(d, 'git commit --no-signoff -m x').code, 2);
});

test('a code commit without an approved triage link is blocked once governance has landed', () => {
  const d = repo({ governed: true });
  const r = run(d, 'git commit -s -m "feat: a"');
  assert.equal(r.code, 2);
  assert.match(r.err, /not linked to an approved triage record/);
});

test('a proposed (unapproved) record does not unlock code commits', () => {
  const d = repo({ governed: true });
  link(d, 'proposed');
  assert.equal(run(d, 'git commit -s -m "feat: a"').code, 2);
});

test('an approved, linked record unlocks code commits', () => {
  const d = repo({ governed: true });
  link(d, 'approved');
  assert.equal(run(d, 'git commit -s -m "feat: a"').code, 0);
});

test('docs-only changes need no triage link', () => {
  const d = repo({ governed: true });
  rmSync(join(d, 'lib'), { recursive: true });
  writeFileSync(join(d, 'README.md'), 'y\n');
  assert.equal(run(d, 'git commit -s -am "docs: y"').code, 0);
});

test('bootstrap: before the constitution is on origin/main the triage link is not required', () => {
  const d = repo({ governed: false });
  assert.equal(run(d, 'git commit -s -m "feat: a"').code, 0);
  // the other rules still apply during bootstrap
  assert.equal(run(d, 'git commit --no-verify -m x').code, 2);
  assert.equal(run(d, 'git push origin main').code, 2);
});

test('without an origin/main ref the guard applies (fails closed)', () => {
  const d = repo({ governed: false });
  git(d, 'update-ref', '-d', 'refs/remotes/origin/main');
  assert.equal(run(d, 'git commit -s -m "feat: a"').code, 2);
});
