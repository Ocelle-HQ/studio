// Custody of the routing record (FR-027, research R13): scope-check.sh treats reviews/phase-N/route.json as an
// anchor, so neither the implement role nor the review role may write it; only the orchestrator's route.sh does.
// Each case runs scope-check.sh on a fixture repository. Fixture paths are built from segments.
// Run: node --test tooling/speckit/test/scope-check.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));
const p = (...segments) => segments.join('/');

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1' } });
}

// A repository with the scope script and a base commit; returns the directory and the base sha.
function fixture() {
  const d = mkdtempSync(join(tmpdir(), 'scope-'));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  cpSync(join(root, 'tooling/speckit/bin/scope-check.sh'), join(d, 'tooling/speckit/bin/scope-check.sh'));
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'base');
  return { d, base: git(d, 'rev-parse', 'HEAD').trim() };
}

function write(d, rel, text = 'x\n') {
  mkdirSync(dirname(join(d, rel)), { recursive: true });
  writeFileSync(join(d, rel), text);
}

const scope = (d, role, base) => spawnSync('bash', ['tooling/speckit/bin/scope-check.sh', role, base], { cwd: d, encoding: 'utf8' });

function parsed(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

const ROUTE = (feature, n) => p(feature, 'reviews', `phase-${n}`, 'route.json');
const FEATURES = [p('specs', '001-a'), p('ops', '002-b')];

for (const role of ['implement', 'review']) {
  test(`the ${role} role may not write reviews/phase-N/route.json, committed or not`, () => {
    for (const feature of FEATURES) {
      const committed = fixture();
      write(committed.d, ROUTE(feature, 2), '{"profile":"implementer-ivan"}\n');
      git(committed.d, 'add', '-A');
      git(committed.d, 'commit', '-q', '-m', 'route');
      const r = scope(committed.d, role, committed.base);
      assert.equal(r.status, 1, `${feature}: ${r.stdout}${r.stderr}`);
      assert.deepEqual(parsed(r.stdout)?.outside, [ROUTE(feature, 2)]);

      const untracked = fixture();
      write(untracked.d, ROUTE(feature, 12));
      const u = scope(untracked.d, role, untracked.base);
      assert.equal(u.status, 1, `${feature}: ${u.stdout}${u.stderr}`);
      assert.deepEqual(parsed(u.stdout)?.outside, [ROUTE(feature, 12)]);
    }
  });
}

test('the roles keep what they may write: implement a source file and base evidence, review its round file', () => {
  const impl = fixture();
  write(impl.d, p('tooling', 'x.mjs'));
  write(impl.d, p('specs', '001-a', 'reviews', 'phase-2', 'red-commits'));
  const ri = scope(impl.d, 'implement', impl.base);
  assert.equal(ri.status, 0, ri.stdout + ri.stderr);

  const rev = fixture();
  write(rev.d, p('specs', '001-a', 'reviews', 'phase-2', 'round-1.md'));
  const rr = scope(rev.d, 'review', rev.base);
  assert.equal(rr.status, 0, rr.stdout + rr.stderr);
});

test('route.json is one of the anchors in scope-check.sh', () => {
  const text = readFileSync(join(root, 'tooling/speckit/bin/scope-check.sh'), 'utf8');
  const anchors = /^anchors="([^"]*)"$/m.exec(text)?.[1] ?? '';
  assert.ok(anchors.split(' ').includes('*/reviews/phase-*/route.json'), anchors);
});

// Landing record and the squash and scorecard roles (contracts/landing-record.md, contracts/scorecard-cli.md, T044).
const LANDING_RECORD = (feature) => p(feature, 'reviews', 'landing.json');
const GOVERNANCE = (name) => p('docs', 'governance', name);
const SCORECARD_FILES = [GOVERNANCE('profile-scorecard.md'), GOVERNANCE('remote-signals.json'), GOVERNANCE('scorecard-approvals.md')];

const scopeEnv = (d, role, base, extra = {}) => {
  const env = { ...process.env, ...extra };
  if (!('SPECIFY_FEATURE_DIRECTORY' in extra)) delete env.SPECIFY_FEATURE_DIRECTORY;
  return spawnSync('bash', ['tooling/speckit/bin/scope-check.sh', role, base], { cwd: d, encoding: 'utf8', env });
};

test('the implement role may not write reviews/landing.json, committed or not', () => {
  for (const feature of FEATURES) {
    const committed = fixture();
    write(committed.d, LANDING_RECORD(feature), '{}\n');
    write(committed.d, p('tooling', 'x.mjs'));
    git(committed.d, 'add', '-A');
    git(committed.d, 'commit', '-q', '-m', 'landing');
    const r = scope(committed.d, 'implement', committed.base);
    assert.equal(r.status, 1, `${feature}: ${r.stdout}${r.stderr}`);
    assert.deepEqual(parsed(r.stdout)?.outside, [LANDING_RECORD(feature)]);

    const untracked = fixture();
    write(untracked.d, LANDING_RECORD(feature));
    const u = scope(untracked.d, 'implement', untracked.base);
    assert.equal(u.status, 1, `${feature}: ${u.stdout}${u.stderr}`);
    assert.deepEqual(parsed(u.stdout)?.outside, [LANDING_RECORD(feature)]);
  }
});

test("the squash role allows exactly the current feature's landing.json and approvals.md", () => {
  for (const feature of FEATURES) {
    const ok = fixture();
    write(ok.d, LANDING_RECORD(feature), '{}\n');
    write(ok.d, p(feature, 'approvals.md'), '# Operator decisions\n');
    git(ok.d, 'add', '-A');
    git(ok.d, 'commit', '-q', '-m', 'squash record');
    const r = scopeEnv(ok.d, 'squash', ok.base, { SPECIFY_FEATURE_DIRECTORY: feature });
    assert.equal(r.status, 0, `${feature}: ${r.stdout}${r.stderr}`);
    assert.deepEqual(parsed(r.stdout), { role: 'squash', ok: true, outside: [] });
  }

  const other = fixture();
  const own = FEATURES[0];
  const foreign = [LANDING_RECORD(p('specs', '009-z')), p('specs', '009-z', 'approvals.md'), p(own, 'reviews', 'landing', 'start.sha'), p(own, 'tasks.md'), p('tooling', 'x.mjs')];
  for (const f of [LANDING_RECORD(own), ...foreign]) write(other.d, f, '{}\n');
  const r = scopeEnv(other.d, 'squash', other.base, { SPECIFY_FEATURE_DIRECTORY: own });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.deepEqual(parsed(r.stdout)?.outside, [...foreign].sort());
});

test('the squash role resolves the feature from .specify/feature.json and cannot run without one', () => {
  const feature = FEATURES[1];
  const viaFile = fixture();
  write(viaFile.d, p('.specify', 'feature.json'), `{"feature_directory": "${feature}"}\n`);
  git(viaFile.d, 'add', '-A');
  git(viaFile.d, 'commit', '-q', '-m', 'feature pointer');
  const base = git(viaFile.d, 'rev-parse', 'HEAD').trim();
  write(viaFile.d, LANDING_RECORD(feature), '{}\n');
  const r = scopeEnv(viaFile.d, 'squash', base);
  assert.equal(r.status, 0, r.stdout + r.stderr);

  const none = fixture();
  write(none.d, LANDING_RECORD(feature), '{}\n');
  const n = scopeEnv(none.d, 'squash', none.base);
  assert.equal(n.status, 2, n.stdout + n.stderr);
});

test('the scorecard role allows exactly the scorecard, the snapshot and the scorecard gate record', () => {
  const ok = fixture();
  for (const f of SCORECARD_FILES) write(ok.d, f);
  const r = scope(ok.d, 'scorecard', ok.base);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(parsed(r.stdout), { role: 'scorecard', ok: true, outside: [] });

  const out = fixture();
  const outside = [p(FEATURES[0], 'approvals.md'), p(FEATURES[1], 'approvals.md'), GOVERNANCE('other-approvals.md'), GOVERNANCE('profile-scorecard.json'), p('tooling', 'speckit', 'bin', 'profile-scorecard.mjs')];
  for (const f of [...SCORECARD_FILES, ...outside]) write(out.d, f);
  const o = scope(out.d, 'scorecard', out.base);
  assert.equal(o.status, 1, o.stdout + o.stderr);
  assert.deepEqual(parsed(o.stdout)?.outside, [...outside].sort());
});
