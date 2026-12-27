// The verdict script accepts only reviewer-renata (or a human operator round) as a review's author (FR-014, US4 s4).
// Regression test (FR-007): the rejection exists already; this suite pins it for every implementer profile of the
// committed routing configuration, so a specialist that lands later is covered without a change here. Each case
// runs verdict.sh on a fixture repository holding the story scripts as installed, one fixture feature, a phase base
// and one committed review round whose only difference between cases is its `reviewer` field.
// Run: node --test tooling/speckit/test/verdict.test.mjs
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
const FEATURE = p('specs', '001-a');
const PHASE_DIR = p(FEATURE, 'reviews', 'phase-1');
const routing = JSON.parse(readFileSync(join(root, 'tooling/speckit/governance/routing.json'), 'utf8'));

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1' } });
}

function write(d, rel, text) {
  mkdirSync(dirname(join(d, rel)), { recursive: true });
  writeFileSync(join(d, rel), text);
}

// A fixture repository with phase 1 based and implemented, and round 1 of its review written by `reviewer`.
function fixture(reviewer) {
  const d = mkdtempSync(join(tmpdir(), 'verdict-'));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  cpSync(join(root, 'tooling/speckit/bin'), join(d, 'tooling/speckit/bin'), { recursive: true });
  // review-plan.mjs imports architecture-evidence.mjs, which imports the squad's evidence.mjs (Architect Andy, #136).
  cpSync(join(root, 'tooling/speckit/extensions/squad/scripts'), join(d, 'tooling/speckit/extensions/squad/scripts'), { recursive: true });
  cpSync(join(root, 'tooling/speckit/governance'), join(d, 'tooling/speckit/governance'), { recursive: true });
  cpSync(join(root, '.specify/scripts'), join(d, '.specify/scripts'), { recursive: true });
  cpSync(join(root, '.specify/extensions/story/scripts'), join(d, '.specify/extensions/story/scripts'), { recursive: true });
  write(d, p(FEATURE, 'plan.md'), '# Plan\n');
  // verdict.sh asks architecture-check.sh whether the feature has Architect Andy (#136): a class without him.
  write(d, p('triage', '001-a.md'), '---\nclass: bounded-op\nareas: []\nstatus: approved\n---\n\n# Triage fixture\n');
  write(d, p(FEATURE, 'triage.ref'), 'triage/001-a.md\n');
  write(d, p(FEATURE, 'tasks.md'), '# Tasks: fixture\n\n## Phase 1: Fixture\n\n- [X] T001 Edit a file\n');
  write(d, p('.specify', 'feature.json'), `{"feature_directory": "${FEATURE}"}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'fixture');
  const base = git(d, 'rev-parse', 'HEAD').trim();
  write(d, p(PHASE_DIR, 'base.sha'), `${base}\n`);
  write(d, p('docs', 'a.md'), '# A\n');
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'phase 1 work');
  const head = git(d, 'rev-parse', 'HEAD').trim();
  write(d, p(PHASE_DIR, 'round-1.md'), [
    '---', 'phase: 1', 'round: 1', `reviewer: ${reviewer}`, 'verdict: approved', `base: ${base}`, `head: ${head}`,
    'tdd_check: pass', 'lenses: []', '---', '', '# Phase 1 review, round 1', '', '## Findings', '',
  ].join('\n'));
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs(review): phase 1 round 1');
  return d;
}

function verdict(d) {
  const r = spawnSync('bash', ['.specify/extensions/story/scripts/verdict.sh', '1'], { cwd: d, encoding: 'utf8' });
  let out = null;
  try {
    out = JSON.parse(r.stdout);
  } catch {
    out = null;
  }
  return { status: r.status, out, stderr: r.stderr };
}

test('control: the same review by reviewer-renata is accepted', () => {
  const r = verdict(fixture('reviewer-renata'));
  assert.equal(r.status, 0, `exit 0 expected, stdout problems: ${JSON.stringify(r.out?.problems)} stderr: ${r.stderr}`);
  assert.equal(r.out?.ok, true);
  assert.equal(r.out.verdict, 'approved');
});

test('US4 s4: a review whose reviewer is an implementer profile is not accepted', () => {
  assert.ok(routing.implementers.length >= 2, 'the routing configuration names the implementer profiles');
  for (const profile of routing.implementers) {
    const r = verdict(fixture(profile));
    assert.equal(r.status, 1, `${profile}: exit 1 expected`);
    assert.equal(r.out?.ok, false, `${profile}: ok is false`);
    assert.equal(r.out.verdict, 'invalid', `${profile}: the verdict is invalid, not approved`);
    assert.ok(r.out.problems.some((m) => m.includes(`reviewer '${profile}'`)), `${profile}: the problem names the reviewer`);
  }
});
