// Gates that consume Architect Andy's evidence (spec US2 to US5, FR-013 to FR-016, SC-002; plan D1, D4 to D8, D11,
// D12). Every case runs the real scripts, copied into a temporary git repository, with node: built-ins, git and bash
// only (research R-8). The operator id in the fixtures is synthetic.
//
// Phase 2: the plan squad's architecture lens. squadStatus (squad/scripts/evidence.mjs squad-status) judges the latest
// round against architectureApplies (data-model.md `Squad round input.architecture_review`, `Architecture lens`), and
// round.sh writes the round's key and lens from the same rule (US2 scenario 3).
//
// Phase 3: the gates for the post-task, phase and landing receipts (US3 to US5; plan D5 to D8, D11, D12 and the D6
// amendment). record-gate.sh (tasks check, operator architecture decision), verdict.sh, summary.sh, units.sh,
// landing-status, scope-check.sh and fold-history.sh, each in a temporary repository.
// Run: node --test tooling/speckit/test/architecture-gates.test.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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
  let json;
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

test('evidence.mjs exits 2 with a one-line error, not an unhandled rejection, when squad-status throws', () => {
  const d = repo();
  round(d, 1, { lenses: [...MISSION, 'architecture'], key: true });
  rmSync(join(d, 'tooling/speckit/governance/bounds.json'));
  const s = squadStatus(d);
  assert.equal(s.code, 2, `expected exit 2: ${s.out} ${s.err}`);
  assert.equal(s.out, '');
  assert.equal(s.err, 'evidence: tooling/speckit/governance/bounds.json is missing\n');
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

// ---- Phase 3: gates for the post-task, phase and landing receipts ----

const root = resolve(speckit, '../..');
const AE = 'tooling/speckit/bin/architecture-evidence.mjs';
const RECORD = 'tooling/speckit/bin/record-gate.sh';
const SCOPE = 'tooling/speckit/bin/scope-check.sh';
const FOLD = 'tooling/speckit/bin/fold-history.sh';
const STORY = 'tooling/speckit/extensions/story/scripts';
const OPERATOR_ID = 'fixture-operator';
const OPERATOR = `human:${OPERATOR_ID}`;
const TOPICS = ['boundaries', 'compatibility', 'sequencing', 'graph-and-inventory', 'enforcement', 'integration'];
// A user home path, built so that this file holds no literal one (public-repo hygiene).
const HOME_PATH = `${'/'}${'home'}/fixture-user/work/notes.txt`;
const sha256 = (s) => `sha256:${createHash('sha256').update(s).digest('hex')}`;
const PHASE_DIR = `${FEATURE}/reviews/phase-1`;

function spawn(d, cmd, args, extra = {}) {
  const p = spawnSync(cmd, args, { cwd: d, encoding: 'utf8', env: { ...env, STUDIO_OPERATOR: OPERATOR_ID, ...extra } });
  let json;
  try { json = JSON.parse(p.stdout.trim().split('\n').at(-1)); } catch { json = null; }
  return { code: p.status, out: p.stdout, err: p.stderr, json };
}
const andy = (d, ...args) => spawn(d, process.execPath, [AE, ...args]);
const recordGate = (d, ...args) => spawn(d, 'bash', [RECORD, ...args]);
const verdict = (d) => spawn(d, 'bash', [`${STORY}/verdict.sh`, '1']);
const units = (d) => spawn(d, 'bash', [`${STORY}/units.sh`, '--require-phase', '1']);
const head = (d) => git(d, 'rev-parse', 'HEAD');

/** Writes one file and commits it alone; returns the new HEAD. */
function commitFile(d, path, body, message) {
  write(d, path, body);
  git(d, 'add', '--', path);
  git(d, 'commit', '-q', '-m', message, '--', path);
  return head(d);
}

/** An Andy feature (class feature) with the story extension's prerequisites and a tasks.md whose phase 1 is done. */
function storyRepo(opts) {
  const d = repo(opts);
  cpSync(join(root, '.specify/scripts'), join(d, '.specify/scripts'), { recursive: true });
  write(d, `${FEATURE}/tasks.md`, '# Tasks fixture\n\n## Phase 1: Fixture\n\n- [X] T001 fixture task\n');
  commitAll(d, 'chore: story fixture');
  return d;
}

/** storyRepo plus base.sha (the fixture base) and one code commit. */
function phaseRepo(opts) {
  const d = storyRepo(opts);
  const base = head(d);
  commitFile(d, `${PHASE_DIR}/base.sha`, `${base}\n`, 'chore(phase-1): record base');
  commitFile(d, 'src/app.txt', 'version 1\n', 'feat: phase 1 work');
  return { d, base };
}

const blocker = (id = 'ARCH-001', route = 'remediate', severity = 'blocking') => ({
  id, severity, route, claim: 'fixture claim', evidence: 'fixture evidence', remedy: 'fixture remedy',
});

/** Runs <stage>-input, writes the receipt for its pin with `findings`, commits it alone. */
function receiptFor(d, mode, findings = [], extra = []) {
  const pin = andy(d, mode, FEATURE, ...extra);
  assert.equal(pin.code, 0, `${mode}: ${pin.err}`);
  const p = pin.json;
  const r = { schema: 'ocelle-architecture-review/v1', reviewer: 'architect-andy', complete: true, stage: p.stage, round: p.round };
  if (p.stage === 'phase') r.phase = p.phase;
  if (p.base) r.base = p.base;
  r.head = p.head ?? head(d);
  if (p.input_digest) r.input_digest = p.input_digest;
  r.topics = TOPICS.map((id) => ({ id, assessment: 'checked', evidence: 'synthetic fixture evidence' }));
  r.findings = findings;
  const body = `${JSON.stringify(r, null, 2)}\n`;
  commitFile(d, p.file, body, `docs(architecture): ${p.stage} receipt ${p.round}`);
  return { pin: p, body, name: p.file.split('/').at(-1), digest: sha256(body) };
}
const phaseReceipt = (d, findings) => receiptFor(d, 'phase-input', findings, ['1']);
const execReceipt = (d, findings) => receiptFor(d, 'execution-input', findings);

/** A review round of phase 1, committed alone: frontmatter fields and finding rows ([id, severity]). */
function reviewRound(d, k, fields, rows = []) {
  const fm = Object.entries({ phase: 1, round: k, tdd_check: 'pass', ...fields }).map(([key, v]) => `${key}: ${v}`).join('\n');
  const table = rows.map(([id, sev]) => `| ${id} | ${sev} | src/app.txt | fixture finding | fixture change |`);
  const body = `---\n${fm}\n---\n# Review round ${k}\n\n## Findings\n\n| ID | Severity | Where | Finding | Required change |\n|----|----------|-------|---------|-----------------|\n${table.join('\n')}\n`;
  return commitFile(d, `${PHASE_DIR}/round-${k}.md`, body, `docs(review): phase 1 round ${k}`);
}

/** A reviewer-renata round binding receipt `rc` at `h`. */
const renata = (d, k, v, base, h, rc, rows = []) => reviewRound(d, k,
  { reviewer: 'reviewer-renata', verdict: v, head: h, base, architecture_receipt: rc.name, architecture_digest: rc.digest }, rows);

/** A decision record written as record-gate.sh writes it, committed alone under its subject. */
function decisionRecord(d, stage, k, digest, rows) {
  const lines = ['# Operator architecture decision', '', 'Recorded by tooling/speckit/bin/record-gate.sh', '',
    `Receipt: \`architecture-${k}.json\` \`${digest}\``, '', '| At | Finding | Choice | Operator | HEAD | Note |', '|---|---|---|---|---|---|',
    ...rows.map(([id, choice]) => `| 2026-12-21T00:00:00Z | ${id} | ${choice} | ${OPERATOR} | ${'0'.repeat(40)} | - |`), ''];
  return commitFile(d, `${FEATURE}/reviews/${stage}/architecture-${k}-decision.md`, lines.join('\n'), `docs(gate): architecture ${stage} ${k} by the operator`);
}

function valid(v, want) {
  assert.equal(v.code, 0, `expected a valid verdict: ${v.out} ${v.err}`);
  assert.equal(v.json.verdict, want);
}
function invalid(v, re) {
  assert.equal(v.code, 1, `expected an invalid verdict: ${v.out} ${v.err}`);
  assert.equal(v.json.verdict, 'invalid');
  assert.ok(v.json.problems.some((p) => re.test(p)), `expected a problem matching ${re}, got ${v.json.problems.join(' | ')}`);
}

// -- record-gate.sh tasks (T019; plan D5) --

test('record-gate.sh tasks approve and tasks accept refuse without a clean, current execution receipt; reject is recorded', () => {
  const d = storyRepo();
  const before = head(d);
  for (const choice of ['approve', 'accept']) {
    const r = recordGate(d, 'tasks', choice);
    assert.notEqual(r.code, 0, `tasks ${choice} was recorded without a receipt: ${r.out}`);
    assert.equal(head(d), before);
  }
  assert.equal(existsSync(join(d, FEATURE, 'approvals.md')), false);
  const rej = recordGate(d, 'tasks', 'reject');
  assert.equal(rej.code, 0, rej.err);
  assert.match(readFileSync(join(d, FEATURE, 'approvals.md'), 'utf8'), /\| tasks \| reject \|/);
  // Blocking receipt: refused.
  execReceipt(d, [blocker()]);
  let at = head(d);
  assert.notEqual(recordGate(d, 'tasks', 'approve').code, 0);
  assert.equal(head(d), at);
  // Clean receipt for the fixed tasks: recorded.
  commitFile(d, `${FEATURE}/tasks.md`, '# Tasks fixture\n\n## Phase 1: Fixture\n\n- [X] T001 fixed task\n', 'docs(tasks): fix ARCH-001');
  execReceipt(d);
  const ok = recordGate(d, 'tasks', 'approve');
  assert.equal(ok.code, 0, ok.err);
  assert.ok(!ok.out.includes(OPERATOR_ID));
  // Stale receipt (tasks changed afterwards): refused.
  commitFile(d, `${FEATURE}/tasks.md`, '# Tasks fixture\n\n## Phase 1: Fixture\n\n- [X] T001 changed again\n', 'docs(tasks): change');
  at = head(d);
  assert.notEqual(recordGate(d, 'tasks', 'approve').code, 0);
  assert.equal(head(d), at);
});

// -- record-gate.sh architecture (T019; plan D11) --

test('record-gate.sh architecture writes the decision record alone under its subject, and the overrule counts', () => {
  const d = storyRepo();
  const rc = execReceipt(d, [blocker('ARCH-001', 'operator'), blocker('ARCH-002', 'remediate'), blocker('ARCH-003', 'remediate', 'note')]);
  assert.equal(andy(d, 'execution-status', FEATURE).code, 4);
  const r = recordGate(d, 'architecture', 'execution', '1', 'ARCH-001=overrule,ARCH-002=remediate', 'fixture note');
  assert.equal(r.code, 0, r.err);
  const file = `${FEATURE}/reviews/execution/architecture-1-decision.md`;
  assert.deepEqual(r.json, { feature: FEATURE, file, overruled: ['ARCH-001'], remediate: ['ARCH-002'] });
  assert.ok(!r.out.includes(OPERATOR_ID), 'the operator id leaked to stdout');
  assert.equal(git(d, 'log', '-1', '--format=%s'), 'docs(gate): architecture execution 1 by the operator');
  assert.equal(git(d, 'diff-tree', '--no-commit-id', '-r', '--name-only', 'HEAD'), file);
  assert.match(git(d, 'log', '-1', '--format=%B'), /Signed-off-by: /);
  const text = readFileSync(join(d, file), 'utf8');
  assert.ok(text.split('\n').includes('Recorded by tooling/speckit/bin/record-gate.sh'));
  assert.ok(text.split('\n').includes(`Receipt: \`architecture-1.json\` \`${rc.digest}\``));
  assert.ok(text.split('\n').includes('| At | Finding | Choice | Operator | HEAD | Note |'));
  assert.match(text, new RegExp(`\\| ARCH-001 \\| overrule \\| ${OPERATOR} \\| [0-9a-f]{40} \\| fixture note \\|`));
  const s = andy(d, 'execution-status', FEATURE);
  assert.equal(s.code, 2, s.err);
  assert.deepEqual([s.json.overruled, s.json.remediate, s.json.blocking, s.json.operator_required], [['ARCH-001'], ['ARCH-002'], 1, 0]);
});

test('record-gate.sh architecture writes a phase decision record that phase-status reads', () => {
  const { d } = phaseRepo();
  phaseReceipt(d, [blocker('ARCH-001', 'operator')]);
  assert.equal(andy(d, 'phase-status', FEATURE, '1').code, 4);
  const r = recordGate(d, 'architecture', 'phase-1', '1', 'ARCH-001=overrule');
  assert.equal(r.code, 0, r.err);
  assert.equal(r.json.file, `${PHASE_DIR}/architecture-1-decision.md`);
  assert.equal(git(d, 'log', '-1', '--format=%s'), 'docs(gate): architecture phase-1 1 by the operator');
  assert.ok(!r.out.includes(OPERATOR_ID));
  const s = andy(d, 'phase-status', FEATURE, '1');
  assert.equal(s.code, 0, s.err);
  assert.deepEqual(s.json.overruled, ['ARCH-001']);
});

test('record-gate.sh architecture refuses a bad decision and writes nothing', () => {
  const d = storyRepo();
  execReceipt(d, [blocker('ARCH-001', 'operator'), blocker('ARCH-002', 'operator'), blocker('ARCH-003', 'remediate', 'note')]);
  const cases = {
    'an id that is not a finding': ['execution', '1', 'ARCH-001=overrule,ARCH-002=overrule,ARCH-009=overrule'],
    'a note finding': ['execution', '1', 'ARCH-001=overrule,ARCH-002=overrule,ARCH-003=overrule'],
    'a duplicate id': ['execution', '1', 'ARCH-001=overrule,ARCH-001=remediate,ARCH-002=overrule'],
    'an operator-routed id left undecided': ['execution', '1', 'ARCH-001=overrule'],
    'a note with a machine path': ['execution', '1', 'ARCH-001=overrule,ARCH-002=overrule', `see ${HOME_PATH}`],
    'a missing receipt': ['execution', '2', 'ARCH-001=overrule'],
    'an unknown choice': ['execution', '1', 'ARCH-001=accept,ARCH-002=overrule'],
    'an unknown stage': ['tasks', '1', 'ARCH-001=overrule,ARCH-002=overrule'],
  };
  const before = head(d);
  for (const [what, args] of Object.entries(cases)) {
    const r = recordGate(d, 'architecture', ...args);
    assert.equal(r.code, 2, `${what}: expected exit 2, got ${r.code}: ${r.out} ${r.err}`);
    assert.ok(!r.out.includes(OPERATOR_ID), `${what}: the operator id leaked to stdout`);
    assert.equal(head(d), before, `${what}: a commit was made`);
    assert.equal(existsSync(join(d, FEATURE, 'reviews/execution/architecture-1-decision.md')), false, `${what}: a record was written`);
  }
  // A second record for the same receipt.
  assert.equal(recordGate(d, 'architecture', 'execution', '1', 'ARCH-001=overrule,ARCH-002=remediate').code, 0);
  const at = head(d);
  const again = recordGate(d, 'architecture', 'execution', '1', 'ARCH-001=remediate,ARCH-002=remediate');
  assert.equal(again.code, 2, again.out);
  assert.equal(head(d), at);
});

test('record-gate.sh architecture refuses an uncommitted receipt', () => {
  const d = storyRepo();
  const pin = andy(d, 'execution-input', FEATURE).json;
  const r = { schema: 'ocelle-architecture-review/v1', reviewer: 'architect-andy', complete: true, stage: 'execution', round: 1,
    head: head(d), input_digest: pin.input_digest, topics: TOPICS.map((id) => ({ id, assessment: 'checked', evidence: 'e' })), findings: [blocker('ARCH-001', 'operator')] };
  write(d, pin.file, `${JSON.stringify(r, null, 2)}\n`);
  const before = head(d);
  const out = recordGate(d, 'architecture', 'execution', '1', 'ARCH-001=overrule');
  assert.equal(out.code, 2, out.out);
  assert.equal(head(d), before);
});

// Review phase 3 round 1, R1-02: receipt K must also pass the validator's D3 history rules (added alone, never
// changed, never deleted), not only its format and pin.
function refusedByHistory(d, stage, statusArgs, re) {
  const s = andy(d, ...statusArgs);
  assert.equal(s.code, 2, `the validator should refuse the fixture: ${s.out} ${s.err}`);
  assert.match(s.err, re);
  const before = head(d);
  const r = recordGate(d, 'architecture', stage, '1', 'ARCH-001=overrule');
  assert.equal(r.code, 2, `expected exit 2, got ${r.code}: ${r.out} ${r.err}`);
  assert.match(r.err, re);
  assert.ok(!r.out.includes(OPERATOR_ID), 'the operator id leaked to stdout');
  assert.equal(head(d), before, 'a commit was made');
  assert.equal(existsSync(join(d, FEATURE, `reviews/${stage}/architecture-1-decision.md`)), false, 'a record was written');
  assert.equal(git(d, 'status', '--porcelain', '--untracked-files=all'), '', 'the tree is not clean');
}

test('record-gate.sh architecture refuses a receipt that was not added alone', () => {
  const { d } = phaseRepo();
  phaseReceipt(d, [blocker('ARCH-001', 'operator')]);
  git(d, 'reset', '-q', '--soft', 'HEAD~1');
  write(d, 'src/other.txt', 'committed with the receipt\n');
  commitAll(d, 'docs(architecture): phase receipt 1 with another file');
  refusedByHistory(d, 'phase-1', ['phase-status', FEATURE, '1'], /was not added alone/);
});

test('record-gate.sh architecture refuses a receipt changed after its commit', () => {
  const d = storyRepo();
  const rc = execReceipt(d, [blocker('ARCH-001', 'operator')]);
  commitFile(d, rc.pin.file, rc.body.replace('synthetic fixture evidence', 'edited fixture evidence'), 'docs(architecture): edit receipt 1');
  refusedByHistory(d, 'execution', ['execution-status', FEATURE], /was changed by commit/);
});

// -- verdict.sh (T020; plan D6 and its amendment) --

test('verdict.sh refuses an approval without architecture_receipt and architecture_digest', () => {
  const { d, base } = phaseRepo();
  phaseReceipt(d);
  reviewRound(d, 1, { reviewer: 'reviewer-renata', verdict: 'approved', head: head(d), base });
  invalid(verdict(d), /architecture_receipt/);
});

test('verdict.sh refuses a digest that is not the bound receipt\'s', () => {
  const { d, base } = phaseRepo();
  const rc = phaseReceipt(d);
  renata(d, 1, 'approved', base, head(d), { ...rc, digest: sha256('another receipt') });
  invalid(verdict(d), /architecture_digest/);
});

test('verdict.sh refuses a receipt that is not current for the round\'s head', () => {
  const { d, base } = phaseRepo();
  const rc = phaseReceipt(d);
  const h2 = commitFile(d, 'src/app.txt', 'version 2\n', 'fix: unreviewed by Andy');
  renata(d, 1, 'approved', base, h2, rc);
  invalid(verdict(d), /stale/);
});

test('verdict.sh refuses an approval that binds a blocking receipt', () => {
  const { d, base } = phaseRepo();
  const rc = phaseReceipt(d, [blocker()]);
  renata(d, 1, 'approved', base, head(d), rc);
  invalid(verdict(d), /blocking/);
});

test('verdict.sh refuses a round whose receipt is not the one phase-status --head <round head> judges', () => {
  const { d, base } = phaseRepo();
  const rc1 = phaseReceipt(d, [blocker()]);
  renata(d, 1, 'changes_requested', base, rc1.pin.head, rc1, [['ARCH-001', 'blocking']]);
  valid(verdict(d), 'changes_requested');
  commitFile(d, 'src/app.txt', 'version 2\n', 'fix: ARCH-001');
  phaseReceipt(d);
  renata(d, 2, 'approved', base, head(d), rc1);
  invalid(verdict(d), /architecture-2\.json/);
});

test('verdict.sh refuses a changes_requested round that leaves out an ARCH blocker that is not overruled', () => {
  const { d, base } = phaseRepo();
  const rc = phaseReceipt(d, [blocker('ARCH-001', 'operator'), blocker('ARCH-002')]);
  decisionRecord(d, 'phase-1', 1, rc.digest, [['ARCH-001', 'overrule']]);
  renata(d, 1, 'changes_requested', base, rc.pin.head, rc, [['R1-01', 'blocking']]);
  invalid(verdict(d), /ARCH-002/);
  // The same round with the ARCH-002 row is valid; the overruled ARCH-001 needs no row.
  const e = phaseRepo();
  const rc2 = phaseReceipt(e.d, [blocker('ARCH-001', 'operator'), blocker('ARCH-002')]);
  decisionRecord(e.d, 'phase-1', 1, rc2.digest, [['ARCH-001', 'overrule']]);
  renata(e.d, 1, 'changes_requested', e.base, rc2.pin.head, rc2, [['R1-01', 'blocking'], ['ARCH-002', 'blocking']]);
  valid(verdict(e.d), 'changes_requested');
});

test('verdict.sh counts ARCH rows as blocking: an approval with an ARCH blocking row is invalid', () => {
  const { d, base } = phaseRepo();
  const rc = phaseReceipt(d);
  renata(d, 1, 'approved', base, head(d), rc, [['ARCH-001', 'blocking']]);
  invalid(verdict(d), /approved with 1 blocking/);
});

test('round 2 at HEAD: a receipt written at HEAD after round 1 passes phase-status and gives a valid verdict', () => {
  const { d, base } = phaseRepo();
  const rc1 = phaseReceipt(d, [blocker()]);
  const h1 = rc1.pin.head;
  renata(d, 1, 'changes_requested', base, h1, rc1, [['ARCH-001', 'blocking']]);
  commitFile(d, 'src/app.txt', 'version 2\n', 'fix: ARCH-001');
  const rc2 = phaseReceipt(d);
  // /ocelle-run judges the new receipt at HEAD before Renata writes round 2.
  const s = andy(d, 'phase-status', FEATURE, '1');
  assert.equal(s.code, 0, s.err);
  assert.equal(s.json.file, `${PHASE_DIR}/architecture-2.json`);
  const h = head(d);
  assert.notEqual(h, h1);
  renata(d, 2, 'approved', base, h, rc2);
  valid(verdict(d), 'approved');
});

test('verdict.sh accepts an operator round between two Andy rounds', () => {
  const { d, base } = phaseRepo();
  const rc1 = phaseReceipt(d, [blocker()]);
  renata(d, 1, 'changes_requested', base, rc1.pin.head, rc1, [['ARCH-001', 'blocking']]);
  reviewRound(d, 2, { reviewer: OPERATOR, verdict: 'changes_requested', head: rc1.pin.head, base });
  valid(verdict(d), 'changes_requested');
  commitFile(d, 'src/app.txt', 'version 2\n', 'fix: operator round 2');
  const rc2 = phaseReceipt(d);
  assert.equal(rc2.pin.round, 2);
  renata(d, 3, 'approved', base, head(d), rc2);
  valid(verdict(d), 'approved');
  // An approved operator round needs phase-status --head <its head> to exit 0: blocking receipt.
  const b = phaseRepo();
  const rb = phaseReceipt(b.d, [blocker()]);
  renata(b.d, 1, 'changes_requested', b.base, rb.pin.head, rb, [['ARCH-001', 'blocking']]);
  reviewRound(b.d, 2, { reviewer: OPERATOR, verdict: 'approved', head: rb.pin.head, base: b.base });
  invalid(verdict(b.d), /architecture/);
  // Stale for the operator round's head.
  const s = phaseRepo();
  phaseReceipt(s.d);
  const h2 = commitFile(s.d, 'src/app.txt', 'version 2\n', 'fix: after the receipt');
  reviewRound(s.d, 1, { reviewer: OPERATOR, verdict: 'approved', head: h2, base: s.base });
  invalid(verdict(s.d), /stale/);
});

test('verdict.sh is unchanged for a listed legacy feature, and fails closed when applicability cannot be decided', () => {
  const { d, base } = phaseRepo({ legacy: [FEATURE] });
  reviewRound(d, 1, { reviewer: 'reviewer-renata', verdict: 'approved', head: head(d), base }, [['ARCH-001', 'note']]);
  valid(verdict(d), 'approved');
  write(d, 'tooling/speckit/governance/classes.json', `${JSON.stringify({ ...CLASSES, architecture_legacy: [FEATURE, FEATURE] }, null, 2)}\n`);
  commitAll(d, 'chore: break the legacy list');
  invalid(verdict(d), /architecture/);
});

// -- summary.sh (T020; plan D6) --

test('summary.sh counts ARCH blocking rows', () => {
  const { d, base } = phaseRepo();
  const rc = phaseReceipt(d, [blocker()]);
  renata(d, 1, 'changes_requested', base, rc.pin.head, rc, [['R1-01', 'blocking'], ['ARCH-001', 'blocking'], ['R1-02', 'note']]);
  commitFile(d, `${PHASE_DIR}/tdd-check.json`, `{"status":"pass","head":"${head(d)}"}\n`, 'docs(review): tdd check');
  const r = spawn(d, 'bash', [`${STORY}/summary.sh`]);
  assert.equal(r.code, 0, r.err);
  const text = readFileSync(join(d, 'knowledge/speckit-flows/runs/001-fixture.md'), 'utf8');
  assert.match(text, /^\| 1 \| 1 \| 2 \| 0 \| 0 \|/m);
  assert.match(text, /^\| 1 \| Fixture \| 1\/1 \| 1 \| 2 \| changes_requested \|/m);
});

// -- units.sh, operator-accepted branch (T020; plan D6 and its amendment) --

function accept(d, k) {
  commitFile(d, `${PHASE_DIR}/tdd-check.json`, `{"status":"pass","head":"${head(d)}"}\n`, 'docs(review): tdd check');
  commitFile(d, `${PHASE_DIR}/operator-accepted.md`,
    `---\nphase: 1\naccepted_round: ${k}\naccepted_at: 2026-12-21T00:00:00Z\naccepted_by: "${OPERATOR}"\n---\n\nAccepted.\n`,
    `docs(review): operator accepts phase 1 at round ${k}`);
}

test('units.sh keeps an operator-accepted phase incomplete when the latest receipt is blocking', () => {
  const { d, base } = phaseRepo();
  const rc = phaseReceipt(d, [blocker()]);
  renata(d, 1, 'changes_requested', base, rc.pin.head, rc, [['ARCH-001', 'blocking']]);
  accept(d, 1);
  const u = units(d);
  assert.equal(u.code, 1, u.out);
  assert.ok(u.json.problems.includes(`phase 1: accepted by the operator but architecture receipt ${PHASE_DIR}/architecture-1.json is blocking`), u.out);
});

test('units.sh judges an operator-accepted phase\'s receipt at the accepted round\'s head', () => {
  const { d, base } = phaseRepo();
  phaseReceipt(d);
  const h2 = commitFile(d, 'src/app.txt', 'version 2\n', 'fix: after the receipt');
  reviewRound(d, 1, { reviewer: OPERATOR, verdict: 'changes_requested', head: h2, base });
  accept(d, 1);
  const u = units(d);
  assert.equal(u.code, 1, u.out);
  assert.ok(u.json.problems.includes(`phase 1: accepted by the operator but architecture receipt ${PHASE_DIR}/architecture-1.json is stale`), u.out);
  // A receipt that is clean and current for the accepted round's head completes the phase, judged at that head and
  // not at HEAD: a later code commit does not change it.
  const c = phaseRepo();
  const rc = phaseReceipt(c.d);
  reviewRound(c.d, 1, { reviewer: OPERATOR, verdict: 'changes_requested', head: rc.pin.head, base: c.base });
  accept(c.d, 1);
  commitFile(c.d, 'src/app.txt', 'version 2\n', 'fix: after the acceptance');
  const done = units(c.d);
  assert.equal(done.code, 0, done.out);
  assert.equal(done.json.ok, true);
  assert.deepEqual(done.json.problems, []);
});

test('units.sh keeps an operator-accepted phase incomplete when its receipt is missing', () => {
  const { d, base } = phaseRepo();
  reviewRound(d, 1, { reviewer: OPERATOR, verdict: 'changes_requested', head: head(d), base });
  accept(d, 1);
  const u = units(d);
  assert.equal(u.code, 1, u.out);
  assert.ok(u.json.problems.includes(`phase 1: accepted by the operator but architecture receipt ${PHASE_DIR}/architecture-1.json is missing`), u.out);
});

// -- gate rows in approvals.md after the approved round (spec 026 US1, US2; plan D1, D7 "End to end, review") --

const unitsAll = (d) => spawn(d, 'bash', [`${STORY}/units.sh`, '--require-all']);
const architectureCheck = (d, ...args) => spawn(d, 'bash', ['tooling/speckit/bin/architecture-check.sh', ...args]);
const tddCheckAt = (d, h) => commitFile(d, `${PHASE_DIR}/tdd-check.json`, `{"phase":"1","status":"pass","head":"${h}"}\n`, 'docs(review): tdd check');

/**
 * A complete phase 1 of an Andy feature: approvals.md from the spec gate on (as in every run), a clean phase receipt,
 * a tdd-check.json written with head = HEAD (as tdd-check.sh does) and an approved reviewer-renata round. With
 * `branch`, the phase is on claude/fixture and main stays at the base, so fold-history.sh may fold the range.
 * With `gateFirst`, the feature gate is recorded before the receipt, so the receipt's and the round's heads hold its row.
 */
function approvedPhase({ branch = false, gateFirst = false } = {}) {
  const { d, base } = phaseRepo();
  if (branch) {
    git(d, 'checkout', '-q', '-b', 'claude/fixture');
    git(d, 'branch', '-f', 'main', base);
  }
  const spec = recordGate(d, 'spec', 'approve');
  assert.equal(spec.code, 0, spec.err);
  if (gateFirst) assert.equal(recordGate(d, 'feature', 'approve').code, 0);
  const rc = phaseReceipt(d);
  tddCheckAt(d, head(d));
  renata(d, 1, 'approved', base, head(d), rc);
  const before = unitsAll(d);
  assert.equal(before.code, 0, `phase 1 is complete before the gate row: ${before.out} ${before.err}`);
  return { d, base };
}

test('E1 a feature gate row after the approved round keeps units.sh, verdict.sh and phase-status passing', () => {
  const { d } = approvedPhase();
  const g = recordGate(d, 'feature', 'approve');
  assert.equal(g.code, 0, g.err);
  assert.equal(git(d, 'diff-tree', '--no-commit-id', '-r', '--name-only', 'HEAD'), `${FEATURE}/approvals.md`);
  const phase = units(d);
  assert.equal(phase.code, 0, phase.out);
  assert.deepEqual(phase.json.problems, []);
  const all = unitsAll(d);
  assert.equal(all.code, 0, all.out);
  assert.deepEqual(all.json.problems, []);
  const v = verdict(d);
  assert.equal(v.json.fresh, true, v.out);
  valid(v, 'approved');
  const s = andy(d, 'phase-status', FEATURE, '1');
  assert.equal(s.code, 0, s.err);
  const c = architectureCheck(d, 'phase-status', '1');
  assert.equal(c.code, 0, `${c.out} ${c.err}`);
});

test('E2 landing re-runs tdd-check.sh at the HEAD holding the gate row: units.sh --require-all passes', () => {
  const { d } = approvedPhase();
  assert.equal(recordGate(d, 'feature', 'approve').code, 0);
  tddCheckAt(d, head(d));
  const all = unitsAll(d);
  assert.equal(all.code, 0, all.out);
  assert.deepEqual(all.json.problems, []);
});

test('E2 landing re-runs tdd-check.sh after fold-history.sh: units.sh --require-all passes', () => {
  const { d, base } = approvedPhase({ branch: true });
  assert.equal(recordGate(d, 'feature', 'approve').code, 0);
  const f = spawn(d, 'bash', [FOLD, base, FEATURE]);
  assert.equal(f.code, 0, `${f.out} ${f.err}`);
  tddCheckAt(d, head(d));
  const all = unitsAll(d);
  assert.equal(all.code, 0, all.out);
  assert.deepEqual(all.json.problems, []);
});

test('E3 a gate row plus a source change after the approved round is stale', () => {
  const { d } = approvedPhase();
  assert.equal(recordGate(d, 'feature', 'approve').code, 0);
  commitFile(d, 'src/app.txt', 'version 2\n', 'fix: after the review');
  assert.equal(verdict(d).json.fresh, false);
  const all = unitsAll(d);
  assert.notEqual(all.code, 0, all.out);
  assert.ok(all.json.problems.some((p) => /code changed after review round 1/.test(p)), all.out);
});

test('E3 a gate row held by the round\'s head and removed later is stale, with tdd-check.json at that later HEAD', () => {
  const { d } = approvedPhase({ gateFirst: true });
  const path = join(d, FEATURE, 'approvals.md');
  const lines = readFileSync(path, 'utf8').split('\n');
  assert.match(lines.at(-2), /\| feature \| approve \|/);
  commitFile(d, `${FEATURE}/approvals.md`, `${lines.slice(0, -2).join('\n')}\n`, 'docs: drop the feature gate row');
  tddCheckAt(d, head(d));
  const all = unitsAll(d);
  assert.notEqual(all.code, 0, all.out);
  assert.equal(all.json.ok, false);
});

// -- landing-status (T021; plan D7) --

test('landing-status refuses a receipt followed by a later merge of origin/main', () => {
  const d = storyRepo();
  git(d, 'checkout', '-q', '-b', 'claude/fixture');
  git(d, 'update-ref', 'refs/remotes/origin/main', 'main');
  receiptFor(d, 'landing-input');
  assert.equal(andy(d, 'landing-status', FEATURE).code, 0);
  git(d, 'checkout', '-q', 'main');
  commitFile(d, 'docs/main.md', '# Main moved\n', 'docs: main moves on');
  git(d, 'update-ref', 'refs/remotes/origin/main', 'main');
  git(d, 'checkout', '-q', 'claude/fixture');
  git(d, 'merge', '-q', '--no-edit', 'origin/main');
  const s = andy(d, 'landing-status', FEATURE);
  assert.equal(s.code, 2, s.out);
  assert.match(s.err, /stale|base/);
});

test('landing-status refuses a receipt followed by a non-review docs commit', () => {
  const d = storyRepo();
  git(d, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  receiptFor(d, 'landing-input');
  assert.equal(andy(d, 'landing-status', FEATURE).code, 0);
  commitFile(d, 'docs/development-workflow.md', '# Docs after the receipt\n', 'docs: landing docs');
  const s = andy(d, 'landing-status', FEATURE);
  assert.equal(s.code, 2, s.out);
  assert.match(s.err, /stale/);
});

// -- scope-check.sh (T022; plan D8) --

const RECEIPTS = ['specs/012-x/reviews/execution/architecture-1.json', 'specs/012-x/reviews/phase-1/architecture-1.json',
  'specs/012-x/reviews/landing/architecture-1.json', 'ops/013-y/reviews/execution/architecture-1.json',
  'ops/013-y/reviews/phase-2/architecture-3.json', 'ops/013-y/reviews/landing/architecture-2.json'];
const DECISIONS = ['specs/012-x/reviews/execution/architecture-1-decision.md', 'specs/012-x/reviews/phase-1/architecture-1-decision.md',
  'specs/012-x/reviews/landing/architecture-1-decision.md', 'ops/013-y/reviews/phase-2/architecture-3-decision.md'];
const ROLES = ['triage', 'review', 'landing', 'spec-check', 'analyze', 'lens', 'refute', 'verify', 'planner', 'implement', 'architecture'];

/** scope-check.sh <role> on a repository whose only change since the base is `path`. */
function scope(role, path) {
  const d = realpathSync(mkdtempSync(join(tmpdir(), 'andy-scope-')));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'Synthetic fixture');
  git(d, 'config', 'user.email', 'fixture@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  cpSync(join(speckit, 'bin'), join(d, 'tooling/speckit/bin'), { recursive: true });
  commitAll(d, 'chore: base');
  const base = head(d);
  write(d, path, '{}\n');
  return spawn(d, 'bash', [SCOPE, role, base]);
}

test('scope-check.sh role architecture accepts all six receipt globs and refuses other files', () => {
  for (const p of RECEIPTS) {
    const r = scope('architecture', p);
    assert.equal(r.code, 0, `${p}: ${r.out} ${r.err}`);
    assert.equal(r.json.ok, true);
  }
  for (const p of ['src/app.txt', 'specs/012-x/reviews/phase-1/round-1.md', 'specs/012-x/plan.md']) {
    assert.equal(scope('architecture', p).code, 1, p);
  }
});

test('scope-check.sh: review, implement, planner and landing refuse a receipt', () => {
  for (const role of ['review', 'implement', 'planner', 'landing']) {
    for (const p of RECEIPTS) {
      const r = scope(role, p);
      assert.equal(r.code, 1, `${role} ${p}: ${r.out} ${r.err}`);
      assert.deepEqual(r.json.outside, [p]);
    }
  }
});

test('scope-check.sh: every role refuses an operator architecture decision record', () => {
  for (const role of ROLES) {
    for (const p of DECISIONS) {
      const r = scope(role, p);
      assert.equal(r.code, 1, `${role} ${p}: ${r.out} ${r.err}`);
    }
  }
});

test('scope-check.sh: every role refuses approvals.md, an operator record (spec 026 FR-011, plan D10)', () => {
  for (const role of ROLES) {
    for (const p of ['specs/012-x/approvals.md', 'ops/013-y/approvals.md']) {
      const r = scope(role, p);
      assert.equal(r.code, 1, `${role} ${p}: ${r.out} ${r.err}`);
      assert.deepEqual(r.json.outside, [p]);
    }
  }
});

// -- fold-history.sh (T023; plan D12) --

/** Commits touched by the commit that added `path` on the current branch, and its subject. */
function adder(d, path) {
  const sha = git(d, 'log', '--diff-filter=A', '--format=%H', '--', path);
  return { paths: git(d, 'diff-tree', '--no-commit-id', '--root', '-r', '--name-only', '--no-renames', sha).split('\n'), subject: git(d, 'log', '-1', '--format=%s', sha) };
}

const pick = (r, keys) => [r.code, ...keys.map((k) => JSON.stringify(r.json?.[k]))];

test('a phase fold keeps the receipt and decision-record commits by themselves, and the gates give the same results', () => {
  const d = storyRepo();
  git(d, 'checkout', '-q', '-b', 'claude/fixture');
  const base = head(d);
  commitFile(d, `${PHASE_DIR}/base.sha`, `${base}\n`, 'chore(phase-1): record base');
  commitFile(d, 'src/app.txt', 'version 1\n', 'feat: phase 1 work');
  commitFile(d, 'src/app.txt', 'version 2\n', 'fix: phase 1 work');
  const rc = phaseReceipt(d, [blocker('ARCH-001', 'operator')]);
  decisionRecord(d, 'phase-1', 1, rc.digest, [['ARCH-001', 'overrule']]);
  commitFile(d, `${PHASE_DIR}/notes.md`, '# Notes\n', 'chore(phase-1): notes');
  commitFile(d, `${PHASE_DIR}/tdd-check.json`, `{"status":"pass","head":"${head(d)}"}\n`, 'docs(review): tdd check');
  renata(d, 1, 'approved', base, head(d), rc);
  const results = () => [pick(andy(d, 'phase-status', FEATURE, '1'), ['file', 'digest', 'ready', 'blocking', 'overruled']),
    pick(verdict(d), ['ok', 'verdict', 'fresh', 'problems']), pick(units(d), ['ok', 'problems'])];
  const before = results();
  assert.equal(before[0][0], 0, 'phase-status passes before the fold');
  const count = Number(git(d, 'rev-list', '--count', `${base}..HEAD`));
  const f = spawn(d, 'bash', [FOLD, base, FEATURE, 'phase-1']);
  assert.equal(f.code, 0, `${f.out} ${f.err}`);
  assert.ok(f.json.commits_after < count, `the fold kept ${f.json.commits_after} of ${count} commits`);
  const receipt = adder(d, `${PHASE_DIR}/architecture-1.json`);
  assert.deepEqual(receipt.paths, [`${PHASE_DIR}/architecture-1.json`]);
  assert.equal(receipt.subject, 'docs(architecture): phase receipt 1');
  const record = adder(d, `${PHASE_DIR}/architecture-1-decision.md`);
  assert.deepEqual(record.paths, [`${PHASE_DIR}/architecture-1-decision.md`]);
  assert.equal(record.subject, 'docs(gate): architecture phase-1 1 by the operator');
  assert.deepEqual(results(), before);
});

test('a landing fold keeps an execution receipt and its decision record, and execution-status gives the same result', () => {
  const d = storyRepo();
  git(d, 'checkout', '-q', '-b', 'claude/fixture');
  const base = head(d);
  commitFile(d, 'src/app.txt', 'version 1\n', 'feat: work');
  commitFile(d, 'docs/a.md', '# A\n', 'docs: a');
  const rc = execReceipt(d, [blocker('ARCH-001', 'operator')]);
  decisionRecord(d, 'execution', 1, rc.digest, [['ARCH-001', 'overrule']]);
  commitFile(d, 'docs/b.md', '# B\n', 'docs: b');
  commitFile(d, 'docs/c.md', '# C\n', 'docs: c');
  const status = () => pick(andy(d, 'execution-status', FEATURE), ['file', 'digest', 'ready', 'blocking', 'overruled']);
  const before = status();
  assert.equal(before[0], 0);
  const count = Number(git(d, 'rev-list', '--count', `${base}..HEAD`));
  const f = spawn(d, 'bash', [FOLD, base, FEATURE]);
  assert.equal(f.code, 0, `${f.out} ${f.err}`);
  assert.ok(f.json.commits_after < count);
  assert.deepEqual(adder(d, `${FEATURE}/reviews/execution/architecture-1.json`).paths, [`${FEATURE}/reviews/execution/architecture-1.json`]);
  const record = adder(d, `${FEATURE}/reviews/execution/architecture-1-decision.md`);
  assert.deepEqual(record.paths, [`${FEATURE}/reviews/execution/architecture-1-decision.md`]);
  assert.equal(record.subject, 'docs(gate): architecture execution 1 by the operator');
  assert.deepEqual(status(), before);
});

test('a design-tasks fold whose range adds an architecture receipt exits 2 and leaves HEAD unchanged', () => {
  const d = storyRepo();
  git(d, 'checkout', '-q', '-b', 'claude/fixture');
  const base = head(d);
  commitFile(d, `${FEATURE}/tasks.md`, '# Tasks fixture\n\n## Phase 1: Fixture\n\n- [ ] T001 first\n', 'docs(tasks): tasks');
  execReceipt(d);
  commitFile(d, `${FEATURE}/analysis-report.md`, '# Analysis\n', 'docs(tasks): analysis');
  const before = head(d);
  const f = spawn(d, 'bash', [FOLD, base, FEATURE, 'design-tasks']);
  assert.equal(f.code, 2, `${f.out} ${f.err}`);
  assert.equal(f.json.ok, false);
  assert.equal(head(d), before);
});
