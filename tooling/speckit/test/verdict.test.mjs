// The verdict script accepts only reviewer-renata (or a human operator round) as a review's author (FR-014, US4 s4).
// Regression test (FR-007): the rejection exists already; this suite pins it for every implementer profile of the
// committed routing configuration, so a specialist that lands later is covered without a change here. Each case
// runs verdict.sh on a fixture repository holding the story scripts as installed, one fixture feature, a phase base
// and one committed review round whose only difference between cases is its `reviewer` field.
// Op 019 (#241): the integrity rule counts only review rounds (`round-<digits>.md`), so fix notes and other
// `round-<digits>-*` evidence may change without invalidating a phase, while a changed review round still does.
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
  let out;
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

// Op 019 (#241) helpers: commit everything, edit or delete a file of the phase's review directory.
function commitAll(d, message) {
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', message);
}

const edit = (d, name, text) => write(d, p(PHASE_DIR, name), text);
const remove = (d, name) => rmSync(join(d, PHASE_DIR, name));

// Adds review rounds 2..n, each a copy of round 1 with its `round` field set (the head stays the reviewed commit).
function addRounds(d, n) {
  const first = readFileSync(join(d, PHASE_DIR, 'round-1.md'), 'utf8');
  for (let k = 2; k <= n; k++) {
    edit(d, `round-${k}.md`, first.replace(/^round: 1$/m, `round: ${k}`).replace('round 1', `round ${k}`));
  }
  commitAll(d, `docs(review): phase 1 rounds 2-${n}`);
}

function detail(r) {
  return `problems: ${JSON.stringify(r.out?.problems)} stderr: ${r.stderr}`;
}

function assertApproved(r) {
  assert.equal(r.status, 0, `exit 0 expected, ${detail(r)}`);
  assert.equal(r.out?.ok, true, detail(r));
  assert.equal(r.out.verdict, 'approved', detail(r));
  assert.deepEqual(r.out.problems ?? [], [], detail(r));
}

function assertInvalid(r, fragment) {
  assert.equal(r.status, 1, `exit 1 expected, ${detail(r)}`);
  assert.equal(r.out?.ok, false, detail(r));
  assert.equal(r.out.verdict, 'invalid', detail(r));
  assert.ok(r.out.problems.some((m) => m.includes(fragment)), `a problem contains '${fragment}', ${detail(r)}`);
}

function withFixNotes() {
  const d = fixture('reviewer-renata');
  edit(d, 'round-1-fixes.md', '# Round 1 fixes\n');
  edit(d, 'round-1-equivalence.md', '# Round 1 equivalence\n');
  commitAll(d, 'docs(fix): phase 1 round 1 fix notes');
  return d;
}

test('op 019 s1: editing round-1-fixes.md and round-1-equivalence.md after their commit leaves the phase approved', () => {
  const d = withFixNotes();
  edit(d, 'round-1-fixes.md', '# Round 1 fixes\n\nUpdated.\n');
  edit(d, 'round-1-equivalence.md', '# Round 1 equivalence\n\nUpdated.\n');
  commitAll(d, 'docs(fix): update phase 1 fix notes');
  assertApproved(verdict(d));
});

test('op 019 s2: deleting round-1-fixes.md after its commit leaves the phase approved', () => {
  const d = withFixNotes();
  remove(d, 'round-1-fixes.md');
  commitAll(d, 'docs(fix): drop phase 1 fix note');
  assertApproved(verdict(d));
});

test('op 019 s3: an uncommitted round-1-fixes.md and an untracked round-2-fixes.md leave the phase approved', () => {
  const d = withFixNotes();
  edit(d, 'round-1-fixes.md', '# Round 1 fixes\n\nUncommitted.\n');
  edit(d, 'round-2-fixes.md', '# Round 2 fixes\n');
  assertApproved(verdict(d));
});

test('op 019 s4: editing round-1.md after its commit makes the phase invalid', () => {
  const d = fixture('reviewer-renata');
  edit(d, 'round-1.md', readFileSync(join(d, PHASE_DIR, 'round-1.md'), 'utf8') + '\nRewritten.\n');
  commitAll(d, 'docs(review): rewrite round 1');
  assertInvalid(verdict(d), 'changed a committed review file of phase 1 (docs(review): rewrite round 1)');
});

test('op 019 s5: deleting round-1.md after its commit makes the phase invalid', () => {
  const d = fixture('reviewer-renata');
  remove(d, 'round-1.md');
  commitAll(d, 'docs(review): drop round 1');
  assertInvalid(verdict(d), 'deleted a review file of phase 1');
});

test('op 019 s6: an uncommitted change to round-1.md makes the phase invalid', () => {
  const d = fixture('reviewer-renata');
  edit(d, 'round-1.md', readFileSync(join(d, PHASE_DIR, 'round-1.md'), 'utf8') + '\nUncommitted.\n');
  assertInvalid(verdict(d), 'uncommitted change to a review file:');
});

test('op 019 s7: editing round-10.md after its commit is reported', () => {
  const d = fixture('reviewer-renata');
  addRounds(d, 10);
  edit(d, 'round-10.md', readFileSync(join(d, PHASE_DIR, 'round-10.md'), 'utf8') + '\nRewritten.\n');
  commitAll(d, 'docs(review): rewrite round 10');
  const r = verdict(d);
  assert.ok(
    r.out?.problems?.some((m) => m.includes('changed a committed review file of phase 1 (docs(review): rewrite round 10)')),
    `the round-10.md change is reported, ${detail(r)}`,
  );
});

test('op 019 s8: the landing redaction may edit round-1.md', () => {
  const d = fixture('reviewer-renata');
  edit(d, 'round-1.md', readFileSync(join(d, PHASE_DIR, 'round-1.md'), 'utf8') + '\nRedacted.\n');
  commitAll(d, 'chore(landing): redact sandbox paths');
  assertApproved(verdict(d));
});

// Review round 1 of op 019, R1-01: a staged rename of a review round to another round-* name is reported, because
// the source path of the porcelain line is a review round, even though its destination is not.
test('op 019 R1-01: a staged git mv of round-2.md to round-2-old.md makes the phase invalid', () => {
  const d = fixture('reviewer-renata');
  addRounds(d, 2);
  git(d, 'mv', p(PHASE_DIR, 'round-2.md'), p(PHASE_DIR, 'round-2-old.md'));
  assertInvalid(verdict(d), 'uncommitted change to a review file:');
});

// R1-01, the other side: a staged rename between two names that are not review rounds is not reported.
test('op 019 R1-01: a staged git mv of round-1-fixes.md to round-1-notes.md leaves the phase approved', () => {
  const d = withFixNotes();
  git(d, 'mv', p(PHASE_DIR, 'round-1-fixes.md'), p(PHASE_DIR, 'round-1-notes.md'));
  assertApproved(verdict(d));
});

// R1-02: the message keeps its base form, with no leading space before an unstaged status code.
test('op 019 R1-02: an unstaged deletion of round-2.md is reported as "D <path>"', () => {
  const d = fixture('reviewer-renata');
  addRounds(d, 2);
  remove(d, 'round-2.md');
  assertInvalid(verdict(d), `uncommitted change to a review file: D ${p(PHASE_DIR, 'round-2.md')}`);
});

// R1-03: the spec edge case, a commit that touches both a fix note and a review round is still reported.
test('op 019 R1-03: a commit that edits both round-1-fixes.md and round-1.md makes the phase invalid', () => {
  const d = withFixNotes();
  edit(d, 'round-1-fixes.md', '# Round 1 fixes\n\nUpdated.\n');
  edit(d, 'round-1.md', readFileSync(join(d, PHASE_DIR, 'round-1.md'), 'utf8') + '\nRewritten.\n');
  commitAll(d, 'docs(review): rewrite round 1 and its fix note');
  assertInvalid(verdict(d), 'changed a committed review file of phase 1 (docs(review): rewrite round 1 and its fix note)');
});
