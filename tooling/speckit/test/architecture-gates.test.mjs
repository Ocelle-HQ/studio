// Gates that consume Architect Andy's evidence (spec US2 to US5, FR-013 to FR-016, SC-002; plan D1, D4 to D8, D11,
// D12). Every case runs the real scripts, copied into a temporary git repository, with node: built-ins, git and bash
// only (research R-8). The operator id in the fixtures is synthetic.
//
// Phase 2: the plan squad's architecture lens. squadStatus (squad/scripts/evidence.mjs squad-status) judges the latest
// round against architectureApplies (data-model.md `Squad round input.architecture_review`, `Architecture lens`), and
// round.sh writes the round's key and lens from the same rule (US2 scenario 3).
// Run: node --test tooling/speckit/test/architecture-gates.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const speckit = resolve(here, '..');
const CLASSES = JSON.parse(readFileSync(join(speckit, 'governance/classes.json'), 'utf8'));
const FEATURE = 'specs/001-fixture';
const EVIDENCE = 'tooling/speckit/extensions/squad/scripts/evidence.mjs';
const ROUND = 'tooling/speckit/extensions/squad/scripts/round.sh';

const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

const env = { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_DATE: '2026-12-21T00:00:00Z', GIT_COMMITTER_DATE: '2026-12-21T00:00:00Z' };
delete env.SPECIFY_FEATURE_DIRECTORY;
const git = (d, ...args) => execFileSync('git', args, { cwd: d, encoding: 'utf8', env }).trim();

function write(d, path, body) {
  const f = join(d, path);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, body);
}

function commitAll(d, message) {
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '--allow-empty', '-m', message);
}

/**
 * A repository holding copies of the flow scripts, the repository's classes.json with the given architecture_legacy
 * (or raw classes.json text), and one feature of class `cls` with an approved triage record, a spec and a plan.
 */
function repo({ legacy = [], raw, cls = 'feature', areas = [], feature = FEATURE } = {}) {
  const d = realpathSync(mkdtempSync(join(tmpdir(), 'andy-gates-')));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'Synthetic fixture');
  git(d, 'config', 'user.email', 'fixture@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  for (const p of ['bin', 'extensions', 'governance/bounds.json']) {
    cpSync(join(speckit, p), join(d, 'tooling/speckit', p), { recursive: true });
  }
  write(d, 'tooling/speckit/governance/classes.json', raw ?? `${JSON.stringify({ ...CLASSES, architecture_legacy: legacy }, null, 2)}\n`);
  const name = feature.split('/')[1];
  write(d, `triage/${name}.md`, `---\ntriage: 001\nclass: ${cls}\nareas: [${areas.join(', ')}]\nstatus: approved\n---\n# Triage fixture\n`);
  write(d, `${feature}/triage.ref`, `triage/${name}.md\n`);
  write(d, `${feature}/spec.md`, '# Spec fixture\n');
  write(d, `${feature}/plan.md`, '# Plan fixture\n');
  write(d, '.specify/feature.json', `${JSON.stringify({ feature_directory: feature })}\n`);
  commitAll(d, 'chore: fixture base');
  return d;
}

function designDigest(d) {
  return JSON.parse(execFileSync(process.execPath, [EVIDENCE, 'digest', 'design'], { cwd: d, encoding: 'utf8', env })).digest;
}

/** A lens file of round r; the architecture lens carries `reviewer` (architect-andy by default) unless it is null. */
function lensFile(d, r, lens, digest, { reviewer = 'architect-andy' } = {}) {
  const doc = { schema: 'review-findings/v1', complete: true, phase: 'plan', round: r, lens, input_digest: digest, findings: [] };
  if (lens === 'architecture' && reviewer !== null) doc.reviewer = reviewer;
  write(d, `${FEATURE}/reviews/plan/round-${r}/lens-${lens}.json`, `${JSON.stringify(doc, null, 2)}\n`);
}

/** The lens files (all of the round's lenses unless `lensFiles` names others) and an empty refute.md, committed. */
function completeRound(d, r, lenses, { lensFiles = lenses, reviewer } = {}) {
  const digest = JSON.parse(readFileSync(join(d, FEATURE, `reviews/plan/round-${r}/input.json`), 'utf8')).input_digest;
  for (const lens of lensFiles) lensFile(d, r, lens, digest, { reviewer });
  write(d, `${FEATURE}/reviews/plan/round-${r}/refute.md`, `---\nround: ${r}\n---\n# Refute round ${r}\n\nNo findings.\n`);
  commitAll(d, `docs(plan): squad round ${r}`);
}

/** A whole squad round written by hand: input.json with `key` (absent when undefined), lens files, refute.md. */
function round(d, r, { lenses, key, lensFiles, reviewer } = {}) {
  const input = { round: r, lenses, input_digest: designDigest(d), base: git(d, 'rev-parse', 'HEAD') };
  if (key !== undefined) input.architecture_review = key;
  write(d, `${FEATURE}/reviews/plan/round-${r}/input.json`, `${JSON.stringify(input)}\n`);
  completeRound(d, r, lenses, { lensFiles, reviewer });
}

function squadStatus(d) {
  const p = spawnSync(process.execPath, [EVIDENCE, 'squad-status'], { cwd: d, encoding: 'utf8', env });
  let json = null;
  try { json = JSON.parse(p.stdout); } catch { json = null; }
  return { code: p.status, out: p.stdout, err: p.stderr, json };
}

function accepted(d) {
  const s = squadStatus(d);
  assert.equal(s.code, 0, `expected squad-status to pass: ${s.out} ${s.err}`);
  assert.equal(s.json.ok, true);
}

function refused(d, re) {
  const s = squadStatus(d);
  assert.equal(s.code, 1, `expected squad-status to refuse: ${s.out} ${s.err}`);
  assert.equal(s.json?.ok, false);
  assert.ok(s.json.problems.some((p) => re.test(p)), `expected a problem matching ${re}, got ${s.json.problems.join(' | ')}`);
}

function openRound(d) {
  const p = spawnSync('bash', [ROUND], { cwd: d, encoding: 'utf8', env });
  return { code: p.status, out: p.stdout, err: p.stderr };
}

const MISSION = ['correctness', 'testability'];

test('squadStatus refuses an Andy feature whose latest round has no architecture lens file', () => {
  let d = repo();
  round(d, 1, { lenses: MISSION, key: true });
  refused(d, /input\.json does not list the architecture lens; this feature has Architect Andy/);
  d = repo();
  round(d, 1, { lenses: [...MISSION, 'architecture'], key: true, lensFiles: MISSION });
  refused(d, /lens-architecture\.json/);
});

test('squadStatus requires "reviewer": "architect-andy" on lens-architecture.json, and only there', () => {
  let d = repo();
  round(d, 1, { lenses: [...MISSION, 'architecture'], key: true, reviewer: 'lens-lotte' });
  refused(d, /lens-architecture\.json.*architect-andy/);
  d = repo();
  round(d, 1, { lenses: [...MISSION, 'architecture'], key: true, reviewer: null });
  refused(d, /lens-architecture\.json.*architect-andy/);
  d = repo();
  round(d, 1, { lenses: [...MISSION, 'architecture'], key: true });
  accepted(d);
});

test('squadStatus refuses an Andy feature whose latest round has no architecture_review key or false (one round)', () => {
  let d = repo();
  round(d, 1, { lenses: [...MISSION, 'architecture'] });
  refused(d, /architecture_review/);
  d = repo();
  round(d, 1, { lenses: [...MISSION, 'architecture'], key: false });
  refused(d, /architecture_review/);
});

test('squadStatus refuses an Andy feature whose latest round has no architecture_review key or false (two rounds)', () => {
  let d = repo();
  round(d, 1, { lenses: [...MISSION, 'architecture'], key: true });
  round(d, 2, { lenses: ['fresh', 'architecture'] });
  refused(d, /architecture_review/);
  d = repo();
  round(d, 1, { lenses: [...MISSION, 'architecture'], key: true });
  round(d, 2, { lenses: ['fresh', 'architecture'], key: false });
  refused(d, /architecture_review/);
});

test('squadStatus refuses a listed legacy feature whose latest round lists architecture or sets the key true', () => {
  let d = repo({ legacy: [FEATURE] });
  round(d, 1, { lenses: [...MISSION, 'architecture'] });
  refused(d, /input\.json lists the architecture lens, but this feature has no Architect Andy/);
  d = repo({ legacy: [FEATURE] });
  round(d, 1, { lenses: MISSION, key: true });
  refused(d, /architecture_review/);
  d = repo({ legacy: [FEATURE] });
  round(d, 1, { lenses: MISSION });
  accepted(d);
});

test('squadStatus fails closed when the feature\'s applicability cannot be decided', () => {
  const d = repo({ legacy: [FEATURE, FEATURE] });
  round(d, 1, { lenses: MISSION });
  refused(d, /architecture_legacy/);
});

test('legacy round 1, new round 2: an unlisted feature gets the key and the lens from round.sh and passes', () => {
  const d = repo();
  round(d, 1, { lenses: MISSION });
  const opened = openRound(d);
  assert.equal(opened.code, 0, opened.err);
  const input = JSON.parse(readFileSync(join(d, FEATURE, 'reviews/plan/round-2/input.json'), 'utf8'));
  assert.equal(input.architecture_review, true);
  assert.deepEqual(input.lenses, ['fresh', 'architecture']);
  completeRound(d, 2, input.lenses);
  accepted(d);
});

test('legacy round 1, new round 2: a listed feature gets no key and no lens, and today\'s input.json fields', () => {
  const d = repo({ legacy: [FEATURE] });
  round(d, 1, { lenses: MISSION });
  const opened = openRound(d);
  assert.equal(opened.code, 0, opened.err);
  const input = JSON.parse(readFileSync(join(d, FEATURE, 'reviews/plan/round-2/input.json'), 'utf8'));
  assert.deepEqual(Object.keys(input), ['round', 'lenses', 'input_digest', 'base']);
  assert.deepEqual(input.lenses, ['fresh']);
  completeRound(d, 2, input.lenses);
  accepted(d);
  // And an unlisted feature in the same state is the one that gets Andy: the list, not the round, decides.
  const u = repo();
  round(u, 1, { lenses: MISSION });
  assert.equal(openRound(u).code, 0);
  assert.equal(JSON.parse(readFileSync(join(u, FEATURE, 'reviews/plan/round-2/input.json'), 'utf8')).architecture_review, true);
});

test('round.sh writes architecture_review true and the architecture lens in round 1 of an Andy feature', () => {
  const d = repo();
  const opened = openRound(d);
  assert.equal(opened.code, 0, opened.err);
  const input = JSON.parse(readFileSync(join(d, FEATURE, 'reviews/plan/round-1/input.json'), 'utf8'));
  assert.equal(input.architecture_review, true);
  assert.deepEqual(input.lenses, [...MISSION, 'architecture']);
});

test('round.sh fails closed and opens no round when applicability cannot be decided', () => {
  const d = repo({ legacy: ['not-a-feature'] });
  const opened = openRound(d);
  assert.notEqual(opened.code, 0, `round.sh opened a round: ${opened.out}`);
  assert.equal(existsSync(join(d, FEATURE, 'reviews/plan/round-1')), false);
});
