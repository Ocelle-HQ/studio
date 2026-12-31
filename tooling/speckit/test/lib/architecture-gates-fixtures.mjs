// Shared fixtures of the Architect Andy gate tests (architecture-gates.test.mjs, architecture-gates-units.test.mjs and
// architecture-gates-scope-fold.test.mjs), moved here unchanged from architecture-gates.test.mjs when it was split
// (specs/028-hygiene-leg-cpu, plan D9). Each test file removes the temporary directories in `temps` after its run.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const here = dirname(fileURLToPath(import.meta.url));
export const speckit = resolve(here, '../..');
export const CLASSES = JSON.parse(readFileSync(join(speckit, 'governance/classes.json'), 'utf8'));
export const FEATURE = 'specs/001-fixture';
export const EVIDENCE = 'tooling/speckit/extensions/squad/scripts/evidence.mjs';
export const ROUND = 'tooling/speckit/extensions/squad/scripts/round.sh';

export const temps = [];

export const env = { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_DATE: '2026-12-21T00:00:00Z', GIT_COMMITTER_DATE: '2026-12-21T00:00:00Z' };
delete env.SPECIFY_FEATURE_DIRECTORY;
export const git = (d, ...args) => execFileSync('git', args, { cwd: d, encoding: 'utf8', env }).trim(); // NOSONAR S4036: PATH trusted as for node; test-only

export function write(d, path, body) {
  const f = join(d, path);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, body);
}

export function commitAll(d, message) {
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '--allow-empty', '-m', message);
}

/**
 * A repository holding copies of the flow scripts, the repository's classes.json with the given architecture_legacy
 * (or raw classes.json text), and one feature of class `cls` with an approved triage record, a spec and a plan.
 */
export function repo({ legacy = [], raw, cls = 'feature', areas = [], feature = FEATURE } = {}) {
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

export function designDigest(d) {
  return JSON.parse(execFileSync(process.execPath, [EVIDENCE, 'digest', 'design'], { cwd: d, encoding: 'utf8', env })).digest;
}

/** A lens file of round r; the architecture lens carries `reviewer` (architect-andy by default) unless it is null. */
export function lensFile(d, r, lens, digest, opts = {}) {
  // Same as a `reviewer = 'architect-andy'` default: only `undefined` takes the default, an explicit null stays null.
  const reviewer = opts.reviewer === undefined ? 'architect-andy' : opts.reviewer;
  const doc = { schema: 'review-findings/v1', complete: true, phase: 'plan', round: r, lens, input_digest: digest, findings: [] };
  if (lens === 'architecture' && reviewer !== null) doc.reviewer = reviewer;
  write(d, `${FEATURE}/reviews/plan/round-${r}/lens-${lens}.json`, `${JSON.stringify(doc, null, 2)}\n`);
}

/** The lens files (all of the round's lenses unless `lensFiles` names others) and an empty refute.md, committed. */
export function completeRound(d, r, lenses, { lensFiles = lenses, reviewer } = {}) {
  const digest = JSON.parse(readFileSync(join(d, FEATURE, `reviews/plan/round-${r}/input.json`), 'utf8')).input_digest;
  for (const lens of lensFiles) lensFile(d, r, lens, digest, { reviewer });
  write(d, `${FEATURE}/reviews/plan/round-${r}/refute.md`, `---\nround: ${r}\n---\n# Refute round ${r}\n\nNo findings.\n`);
  commitAll(d, `docs(plan): squad round ${r}`);
}

/** A whole squad round written by hand: input.json with `key` (absent when undefined), lens files, refute.md. */
export function round(d, r, { lenses, key, lensFiles, reviewer } = {}) {
  const input = { round: r, lenses, input_digest: designDigest(d), base: git(d, 'rev-parse', 'HEAD') };
  if (key !== undefined) input.architecture_review = key;
  write(d, `${FEATURE}/reviews/plan/round-${r}/input.json`, `${JSON.stringify(input)}\n`);
  completeRound(d, r, lenses, { lensFiles, reviewer });
}

export function squadStatus(d) {
  const p = spawnSync(process.execPath, [EVIDENCE, 'squad-status'], { cwd: d, encoding: 'utf8', env });
  let json;
  try { json = JSON.parse(p.stdout); } catch { json = null; }
  return { code: p.status, out: p.stdout, err: p.stderr, json };
}

export function accepted(d) {
  const s = squadStatus(d);
  assert.equal(s.code, 0, `expected squad-status to pass: ${s.out} ${s.err}`);
  assert.equal(s.json.ok, true);
}

export function refused(d, re) {
  const s = squadStatus(d);
  assert.equal(s.code, 1, `expected squad-status to refuse: ${s.out} ${s.err}`);
  assert.equal(s.json?.ok, false);
  assert.ok(s.json.problems.some((p) => re.test(p)), `expected a problem matching ${re}, got ${s.json.problems.join(' | ')}`);
}

export function openRound(d) {
  const p = spawnSync('bash', [ROUND], { cwd: d, encoding: 'utf8', env }); // NOSONAR S4036: PATH trusted as for node; test-only
  return { code: p.status, out: p.stdout, err: p.stderr };
}

export const MISSION = ['correctness', 'testability'];

export const root = resolve(speckit, '../..');
export const AE = 'tooling/speckit/bin/architecture-evidence.mjs';
export const RECORD = 'tooling/speckit/bin/record-gate.sh';
export const SCOPE = 'tooling/speckit/bin/scope-check.sh';
export const FOLD = 'tooling/speckit/bin/fold-history.sh';
export const STORY = 'tooling/speckit/extensions/story/scripts';
export const OPERATOR_ID = 'fixture-operator';
export const OPERATOR = `human:${OPERATOR_ID}`;
export const TOPICS = ['boundaries', 'compatibility', 'sequencing', 'graph-and-inventory', 'enforcement', 'integration'];
// A user home path, built so that this file holds no literal one (public-repo hygiene).
export const HOME_PATH = `${'/'}${'home'}/fixture-user/work/notes.txt`;
export const sha256 = (s) => `sha256:${createHash('sha256').update(s).digest('hex')}`;
export const PHASE_DIR = `${FEATURE}/reviews/phase-1`;

export function spawn(d, cmd, args, extra = {}) {
  const p = spawnSync(cmd, args, { cwd: d, encoding: 'utf8', env: { ...env, STUDIO_OPERATOR: OPERATOR_ID, ...extra } });
  let json;
  try { json = JSON.parse(p.stdout.trim().split('\n').at(-1)); } catch { json = null; }
  return { code: p.status, out: p.stdout, err: p.stderr, json };
}
export const andy = (d, ...args) => spawn(d, process.execPath, [AE, ...args]);
export const recordGate = (d, ...args) => spawn(d, 'bash', [RECORD, ...args]);
export const verdict = (d) => spawn(d, 'bash', [`${STORY}/verdict.sh`, '1']);
export const units = (d) => spawn(d, 'bash', [`${STORY}/units.sh`, '--require-phase', '1']);
export const head = (d) => git(d, 'rev-parse', 'HEAD');

/** Writes one file and commits it alone; returns the new HEAD. */
export function commitFile(d, path, body, message) {
  write(d, path, body);
  git(d, 'add', '--', path);
  git(d, 'commit', '-q', '-m', message, '--', path);
  return head(d);
}

/** An Andy feature (class feature) with the story extension's prerequisites and a tasks.md whose phase 1 is done. */
export function storyRepo(opts) {
  const d = repo(opts);
  cpSync(join(root, '.specify/scripts'), join(d, '.specify/scripts'), { recursive: true });
  write(d, `${FEATURE}/tasks.md`, '# Tasks fixture\n\n## Phase 1: Fixture\n\n- [X] T001 fixture task\n');
  commitAll(d, 'chore: story fixture');
  return d;
}

/** storyRepo plus base.sha (the fixture base) and one code commit. */
export function phaseRepo(opts) {
  const d = storyRepo(opts);
  const base = head(d);
  commitFile(d, `${PHASE_DIR}/base.sha`, `${base}\n`, 'chore(phase-1): record base');
  commitFile(d, 'src/app.txt', 'version 1\n', 'feat: phase 1 work');
  return { d, base };
}

export const blocker = (id = 'ARCH-001', route = 'remediate', severity = 'blocking') => ({
  id, severity, route, claim: 'fixture claim', evidence: 'fixture evidence', remedy: 'fixture remedy',
});

/** Runs <stage>-input, writes the receipt for its pin with `findings`, commits it alone. */
export function receiptFor(d, mode, findings = [], extra = []) {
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
export const phaseReceipt = (d, findings) => receiptFor(d, 'phase-input', findings, ['1']);
export const execReceipt = (d, findings) => receiptFor(d, 'execution-input', findings);

/** A review round of phase 1, committed alone: frontmatter fields and finding rows ([id, severity]). */
export function reviewRound(d, k, fields, rows = []) {
  const fm = Object.entries({ phase: 1, round: k, tdd_check: 'pass', ...fields }).map(([key, v]) => `${key}: ${v}`).join('\n');
  const table = rows.map(([id, sev]) => `| ${id} | ${sev} | src/app.txt | fixture finding | fixture change |`);
  const body = `---\n${fm}\n---\n# Review round ${k}\n\n## Findings\n\n| ID | Severity | Where | Finding | Required change |\n|----|----------|-------|---------|-----------------|\n${table.join('\n')}\n`;
  return commitFile(d, `${PHASE_DIR}/round-${k}.md`, body, `docs(review): phase 1 round ${k}`);
}

/** A reviewer-renata round binding receipt `rc` at `h`. */
export const renata = (d, k, v, base, h, rc, rows = []) => reviewRound(d, k,
  { reviewer: 'reviewer-renata', verdict: v, head: h, base, architecture_receipt: rc.name, architecture_digest: rc.digest }, rows);

/** A decision record written as record-gate.sh writes it, committed alone under its subject. */
export function decisionRecord(d, stage, k, digest, rows) {
  const lines = ['# Operator architecture decision', '', 'Recorded by tooling/speckit/bin/record-gate.sh', '',
    `Receipt: \`architecture-${k}.json\` \`${digest}\``, '', '| At | Finding | Choice | Operator | HEAD | Note |', '|---|---|---|---|---|---|',
    ...rows.map(([id, choice]) => `| 2026-12-21T00:00:00Z | ${id} | ${choice} | ${OPERATOR} | ${'0'.repeat(40)} | - |`), ''];
  return commitFile(d, `${FEATURE}/reviews/${stage}/architecture-${k}-decision.md`, lines.join('\n'), `docs(gate): architecture ${stage} ${k} by the operator`);
}

export function valid(v, want) {
  assert.equal(v.code, 0, `expected a valid verdict: ${v.out} ${v.err}`);
  assert.equal(v.json.verdict, want);
}
export function invalid(v, re) {
  assert.equal(v.code, 1, `expected an invalid verdict: ${v.out} ${v.err}`);
  assert.equal(v.json.verdict, 'invalid');
  assert.ok(v.json.problems.some((p) => re.test(p)), `expected a problem matching ${re}, got ${v.json.problems.join(' | ')}`);
}
