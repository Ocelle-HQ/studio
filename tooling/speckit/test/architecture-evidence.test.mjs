// Architect Andy receipt validator: tooling/speckit/bin/architecture-evidence.mjs and architecture-check.sh
// (spec US1, FR-005 to FR-011; plan D1, D2, D3, D11; contracts/cli.md).
//
// Provenance: ported from Ocelle-HQ/ocelle-components tooling/speckit/test/architecture-evidence.test.mjs at
// 53196e3f0c44a02e12defddb05e8a98fc4751522, adapted to Studio (research R-1 to R-4):
//   seam 1 (R-1) activation comes from the triage record's class in tooling/speckit/governance/classes.json and the
//                committed architecture_legacy list, not from 161's execution-contract.json marker;
//   seam 2 (R-2) the execution receipt binds input_digest to `evidence.mjs digest tasks` (sha256:<hex>), not to 161's
//                design-evidence input digest;
//   seam 3 (R-3) phase receipts number in their own series; a reviewer-renata round binds one by file and digest;
//   seam 4 (R-4) Studio names; the schema id ocelle-architecture-review/v1 and the reviewer id stay.
// The source's unit tests of the module's exports become CLI tests: every case runs the CLI in a temporary git
// repository, with node: built-ins, git and bash only (research R-8). Every FR-007 refusal is its own test. The
// operator id in the fixtures is synthetic; no fixture holds a real one.
// Run: node --test tooling/speckit/test/architecture-evidence.test.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const CLI = resolve(here, '../bin/architecture-evidence.mjs');
const CHECK = resolve(here, '../bin/architecture-check.sh');
const FEATURE = 'specs/001-fixture';
const OPERATOR_ID = 'fixture-operator';
const OPERATOR = `human:${OPERATOR_ID}`;
const TOPICS = ['boundaries', 'compatibility', 'sequencing', 'graph-and-inventory', 'enforcement', 'integration'];
// A user home path, built so that this file holds no literal one (public-repo hygiene).
const HOME_PATH = `${'/'}${'home'}/fixture-user/work/notes.txt`;

const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

const env = { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_DATE: '2026-12-21T00:00:00Z', GIT_COMMITTER_DATE: '2026-12-21T00:00:00Z' };
const git = (d, ...args) => execFileSync('git', args, { cwd: d, encoding: 'utf8', env }).trim();
const sha256 = (s) => `sha256:${createHash('sha256').update(s).digest('hex')}`;

function write(d, path, body) {
  const f = join(d, path);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, body);
}

/** Commits exactly the given paths (all staged changes when none are given) and returns the new HEAD. */
function commit(d, message, ...paths) {
  if (paths.length) git(d, 'add', '-A', '--', ...paths);
  else git(d, 'add', '-A');
  git(d, 'commit', '-q', '--allow-empty', '-m', message);
  return git(d, 'rev-parse', 'HEAD');
}

/** Writes one file and commits it alone. */
function commitFile(d, path, body, message = 'docs(architecture): receipt') {
  write(d, path, body);
  return commit(d, message, path);
}

function classes({ legacy = [], extra = {} } = {}) {
  return {
    classes: {
      'governance-security': { route: 'mission', architecture_review: true },
      feature: { route: 'mission', architecture_review: true },
      'bug-fix': { route: 'op', architecture_review: false },
    },
    lenses: { security: 'fixture lens', correctness: 'fixture lens' },
    architecture_legacy: legacy,
    ...extra,
  };
}

/**
 * A repository with a fixture classes.json, a triage record, .specify/feature.json and a feature directory, one
 * commit, and refs/remotes/origin/main at that commit.
 */
function repo({ feature = FEATURE, cls = 'governance-security', areas = ['security'], legacy = [], config } = {}) {
  const d = realpathSync(mkdtempSync(join(tmpdir(), 'andy-')));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'Synthetic fixture');
  git(d, 'config', 'user.email', 'fixture@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  const name = feature.split('/')[1];
  write(d, 'tooling/speckit/governance/classes.json', typeof config === 'string' ? config : `${JSON.stringify(config ?? classes({ legacy }), null, 2)}\n`);
  write(d, `triage/${name}.md`, `---\ntriage: 001\nclass: ${cls}\nareas: [${areas.join(', ')}]\nstatus: approved\n---\n# Triage fixture\n`);
  if (feature.startsWith('specs/')) write(d, `${feature}/triage.ref`, `triage/${name}.md\n`);
  else write(d, `${feature}/op.md`, `---\ntriage: triage/${name}.md\n---\n# Op fixture\n`);
  write(d, '.specify/feature.json', `${JSON.stringify({ feature_directory: feature })}\n`);
  write(d, `${feature}/spec.md`, '# Spec fixture\n');
  write(d, `${feature}/plan.md`, '# Plan fixture\n');
  write(d, `${feature}/tasks.md`, '# Tasks fixture\n\n## Phase 1: Fixture\n\n- [ ] T001 fixture task\n');
  write(d, 'src/app.txt', 'version 1\n');
  commit(d, 'chore: fixture base');
  git(d, 'update-ref', 'refs/remotes/origin/main', 'HEAD');
  return d;
}

function run(d, ...args) {
  const p = spawnSync(process.execPath, [CLI, ...args], { cwd: d, encoding: 'utf8', env });
  let json;
  try { json = JSON.parse(p.stdout.trim().split('\n').at(-1)); } catch { json = null; }
  return { code: p.status, out: p.stdout, err: p.stderr, json };
}

const ok = (r) => { assert.equal(r.code, 0, `expected exit 0, got ${r.code}: ${r.err}`); return r.json; };

function refused(r, re, code = 2) {
  assert.equal(r.code, code, `expected exit ${code}, got ${r.code}: ${r.out} ${r.err}`);
  assert.match(r.err, re);
}

/** A receipt object for the pin an *-input mode printed. */
function receipt(d, pin, over = {}) {
  const r = { schema: 'ocelle-architecture-review/v1', reviewer: 'architect-andy', complete: true, stage: pin.stage, round: pin.round };
  if (pin.stage === 'phase') r.phase = pin.phase;
  if (pin.base) r.base = pin.base;
  r.head = pin.head ?? git(d, 'rev-parse', 'HEAD');
  if (pin.input_digest) r.input_digest = pin.input_digest;
  r.topics = TOPICS.map((id) => ({ id, assessment: 'checked', evidence: 'synthetic fixture evidence' }));
  r.findings = [];
  return { ...r, ...over };
}

const encode = (r) => `${JSON.stringify(r, null, 2)}\n`;
const blocker = (id = 'ARCH-001', route = 'remediate', severity = 'blocking') => ({
  id, severity, route, claim: 'fixture claim', evidence: 'fixture evidence', remedy: 'fixture remedy',
});

/** execution-input, then a receipt built by `edit` (object to object or object to string), committed alone. */
function execReceipt(d, edit = (r) => r) {
  const pin = ok(run(d, 'execution-input', FEATURE));
  const out = edit(receipt(d, pin));
  const body = typeof out === 'string' ? out : encode(out);
  commitFile(d, pin.file, body);
  return { pin, body };
}

/** A phase-1 fixture: base.sha committed, then one code commit. */
function phaseRepo(opts) {
  const d = repo(opts);
  const base = git(d, 'rev-parse', 'HEAD');
  commitFile(d, `${FEATURE}/reviews/phase-1/base.sha`, `${base}\n`, 'chore(phase-1): record phase base');
  commitFile(d, 'src/app.txt', 'version 2\n', 'feat: phase 1 work');
  return { d, base };
}

function phaseReceipt(d, edit = (r) => r) {
  const pin = ok(run(d, 'phase-input', FEATURE, '1'));
  const out = edit(receipt(d, pin));
  const body = typeof out === 'string' ? out : encode(out);
  commitFile(d, pin.file, body);
  return { pin, body };
}

function round(d, k, fields) {
  const fm = Object.entries({ phase: 1, round: k, tdd_check: 'pass', ...fields }).map(([key, v]) => `${key}: ${v}`).join('\n');
  return commitFile(d, `${FEATURE}/reviews/phase-1/round-${k}.md`, `---\n${fm}\n---\n# Review round ${k}\n`, `docs(review): phase 1 round ${k}`);
}

function decision(stage, k, digest, rows) {
  const table = rows.map(([id, choice]) => `| 2026-12-21T00:00:00Z | ${id} | ${choice} | ${OPERATOR} | 0000000 | fixture note |`);
  return [`# Operator architecture decision: ${stage} receipt ${k}`, '', 'Recorded by tooling/speckit/bin/record-gate.sh', '',
    `Receipt: \`architecture-${k}.json\` \`${digest}\``, '',
    '| At | Finding | Choice | Operator | HEAD | Note |', '|---|---|---|---|---|---|', ...table, ''].join('\n');
}

function commitDecision(d, k, digest, rows, { subject = `docs(gate): architecture execution ${k} by the operator` } = {}) {
  const path = `${FEATURE}/reviews/execution/architecture-${k}-decision.md`;
  commitFile(d, path, decision('execution', k, digest, rows), subject);
  return path;
}

// ---- Pass case (US1 scenario 1) ----

test('a clean, current, committed execution receipt passes and prints its digest', () => {
  const d = repo();
  const pin = ok(run(d, 'execution-input', FEATURE));
  assert.deepEqual(
    { applicable: pin.applicable, stage: pin.stage, round: pin.round, file: pin.file, reused: pin.reused, decisions: pin.decisions },
    { applicable: true, stage: 'execution', round: 1, file: `${FEATURE}/reviews/execution/architecture-1.json`, reused: false, decisions: [] },
  );
  assert.match(pin.input_digest, /^sha256:[0-9a-f]{64}$/);
  const body = encode(receipt(d, pin));
  commitFile(d, pin.file, body);
  const s = ok(run(d, 'execution-status', FEATURE));
  assert.equal(s.ready, true);
  assert.equal(s.blocking, 0);
  assert.equal(s.operator_required, 0);
  assert.equal(s.round, 1);
  assert.equal(s.file, pin.file);
  assert.equal(s.digest, sha256(body));
  assert.deepEqual([s.overruled, s.remediate], [[], []]);
  const again = ok(run(d, 'execution-input', FEATURE));
  assert.equal(again.reused, true);
  assert.equal(again.round, 1);
});

test('a clean, current, committed phase receipt passes', () => {
  const { d, base } = phaseRepo();
  const { pin, body } = phaseReceipt(d);
  assert.equal(pin.base, base);
  assert.equal(pin.phase, 1);
  assert.equal(pin.file, `${FEATURE}/reviews/phase-1/architecture-1.json`);
  const s = ok(run(d, 'phase-status', FEATURE, '1'));
  assert.equal(s.ready, true);
  assert.equal(s.digest, sha256(body));
  assert.equal(ok(run(d, 'phase-input', FEATURE, '1')).reused, true);
});

// ---- FR-007 refusals, one test each (SC-001) ----

test('refuses a missing receipt', () => {
  const d = repo();
  refused(run(d, 'execution-status', FEATURE), /missing/);
});

test('refuses a receipt with a missing topic', () => {
  const d = repo();
  execReceipt(d, (r) => ({ ...r, topics: r.topics.slice(1) }));
  refused(run(d, 'execution-status', FEATURE), /topic/);
});

test('refuses a receipt with a duplicate topic', () => {
  const d = repo();
  execReceipt(d, (r) => ({ ...r, topics: [...r.topics.slice(0, 5), { ...r.topics[0] }] }));
  refused(run(d, 'execution-status', FEATURE), /topic/);
});

test('refuses a receipt with an unknown topic', () => {
  const d = repo();
  execReceipt(d, (r) => ({ ...r, topics: [...r.topics.slice(0, 5), { id: 'performance', assessment: 'checked', evidence: 'x' }] }));
  refused(run(d, 'execution-status', FEATURE), /topic/);
});

test('refuses a duplicate key (noncanonical JSON)', () => {
  const d = repo();
  execReceipt(d, (r) => encode(r).replace('"complete": true', '"complete": false,\n  "complete": true'));
  refused(run(d, 'execution-status', FEATURE), /duplicate key|noncanonical/);
});

test('refuses a reviewer other than architect-andy', () => {
  const d = repo();
  execReceipt(d, (r) => ({ ...r, reviewer: 'reviewer-renata' }));
  refused(run(d, 'execution-status', FEATURE), /reviewer/);
});

test('refuses a receipt whose complete is not true', () => {
  const d = repo();
  execReceipt(d, (r) => ({ ...r, complete: false }));
  refused(run(d, 'execution-status', FEATURE), /incomplete/);
});

test('refuses the wrong stage', () => {
  const d = repo();
  execReceipt(d, (r) => ({ ...r, stage: 'landing', base: git(d, 'rev-parse', 'HEAD') }));
  refused(run(d, 'execution-status', FEATURE), /stage/);
});

test('refuses the wrong round', () => {
  const d = repo();
  execReceipt(d, (r) => ({ ...r, round: 2 }));
  refused(run(d, 'execution-status', FEATURE), /round/);
});

test('refuses the wrong phase', () => {
  const { d } = phaseRepo();
  phaseReceipt(d, (r) => ({ ...r, phase: 2 }));
  refused(run(d, 'phase-status', FEATURE, '1'), /phase mismatch/);
});

test('refuses a stale head', () => {
  const { d } = phaseRepo();
  phaseReceipt(d);
  commitFile(d, 'src/app.txt', 'version 3\n', 'feat: unreviewed change');
  refused(run(d, 'phase-status', FEATURE, '1'), /stale/);
});

test('refuses a stale base', () => {
  const { d } = phaseRepo();
  phaseReceipt(d, (r) => ({ ...r, base: r.head }));
  refused(run(d, 'phase-status', FEATURE, '1'), /base/);
});

test('refuses a stale input_digest', () => {
  const d = repo();
  execReceipt(d);
  commitFile(d, `${FEATURE}/tasks.md`, '# Tasks fixture\n\n## Phase 1: Fixture\n\n- [ ] T001 changed task\n', 'docs(tasks): change');
  refused(run(d, 'execution-status', FEATURE), /stale/);
});

test('refuses an uncommitted receipt', () => {
  const d = repo();
  const pin = ok(run(d, 'execution-input', FEATURE));
  write(d, pin.file, encode(receipt(d, pin)));
  refused(run(d, 'execution-status', FEATURE), /uncommitted/);
});

test('refuses a receipt that differs from its committed bytes', () => {
  const d = repo();
  const { pin, body } = execReceipt(d);
  write(d, pin.file, body.replace('synthetic fixture evidence', 'edited evidence'));
  refused(run(d, 'execution-status', FEATURE), /uncommitted/);
});

test('refuses a gap in the receipt series', () => {
  const d = repo();
  const { pin } = execReceipt(d);
  const third = receipt(d, { ...pin, round: 3 });
  commitFile(d, `${FEATURE}/reviews/execution/architecture-3.json`, encode(third));
  refused(run(d, 'execution-status', FEATURE), /series/);
});

test('refuses an unknown topic without a blocking finding', () => {
  const d = repo();
  execReceipt(d, (r) => {
    r.topics[0] = { id: 'boundaries', assessment: 'unknown', evidence: 'not determinable', finding: 'ARCH-001' };
    return { ...r, findings: [blocker('ARCH-001', 'remediate', 'note')] };
  });
  refused(run(d, 'execution-status', FEATURE), /unknown topic/);
});

test('refuses an operator route marked note', () => {
  const d = repo();
  execReceipt(d, (r) => ({ ...r, findings: [blocker('ARCH-001', 'operator', 'note')] }));
  refused(run(d, 'execution-status', FEATURE), /operator route/);
});

test('refuses an invalid ARCH id', () => {
  const d = repo();
  execReceipt(d, (r) => ({ ...r, findings: [blocker('R1-001')] }));
  refused(run(d, 'execution-status', FEATURE), /finding id/);
});

test('refuses a duplicate ARCH id', () => {
  const d = repo();
  execReceipt(d, (r) => ({ ...r, findings: [blocker('ARCH-001'), blocker('ARCH-001', 'operator')] }));
  refused(run(d, 'execution-status', FEATURE), /finding id/);
});

test('refuses a receipt modified by a later commit', () => {
  const d = repo();
  const { pin, body } = execReceipt(d);
  commitFile(d, pin.file, body.replace('synthetic fixture evidence', 'rewritten evidence'), 'docs: rewrite');
  refused(run(d, 'execution-status', FEATURE), /changed by commit/);
});

test('refuses a receipt deleted by a later commit', () => {
  const d = repo();
  const { pin } = execReceipt(d);
  unlinkSync(join(d, pin.file));
  commit(d, 'docs: drop receipt', pin.file);
  refused(run(d, 'execution-status', FEATURE), /deleted by commit/);
});

test('refuses a receipt added together with another file', () => {
  const d = repo();
  const pin = ok(run(d, 'execution-input', FEATURE));
  write(d, pin.file, encode(receipt(d, pin)));
  write(d, 'src/other.txt', 'smuggled\n');
  commit(d, 'docs(architecture): receipt and more', pin.file, 'src/other.txt');
  refused(run(d, 'execution-status', FEATURE), /not added alone/);
});

test('refuses a receipt whose bytes differ from the redactor output', () => {
  const d = repo();
  execReceipt(d, (r) => { r.topics[0].evidence = `read ${HOME_PATH}`; return r; });
  refused(run(d, 'execution-status', FEATURE), /redact/);
});

test('refuses a receipt containing human:', () => {
  const d = repo();
  execReceipt(d, (r) => { r.topics[0].evidence = `asked ${OPERATOR}`; return r; });
  const r = run(d, 'execution-status', FEATURE);
  refused(r, /operator id/);
  assert.ok(!r.out.includes(OPERATOR_ID) && !r.err.includes(OPERATOR_ID), 'the operator id leaked to the output');
});

// ---- Applicability (plan D1) ----

test('a listed legacy feature is not applicable in any mode', () => {
  const d = repo({ legacy: [FEATURE] });
  assert.deepEqual(ok(run(d, 'required', FEATURE)), { applicable: false });
  assert.deepEqual(ok(run(d, 'execution-status', FEATURE)), { applicable: false });
  assert.deepEqual(ok(run(d, 'landing-status', FEATURE)), { applicable: false });
});

test('an unlisted feature of an Andy class is applicable', () => {
  const d = repo({ legacy: ['specs/005-other'] });
  assert.deepEqual(ok(run(d, 'required', FEATURE)), { applicable: true });
  const f = repo({ cls: 'feature', areas: [] });
  assert.deepEqual(ok(run(f, 'required', FEATURE)), { applicable: true });
});

test('trailing slashes on the feature path are stripped, and a path of only slashes is refused', () => {
  const d = repo({ legacy: ['specs/005-other'] });
  assert.deepEqual(ok(run(d, 'required', `${FEATURE}/`)), { applicable: true });
  assert.deepEqual(ok(run(d, 'required', `${FEATURE}///`)), { applicable: true });
  refused(run(d, 'required', '///'), /invalid architecture feature path ''/);
  refused(run(d, 'required', `/${FEATURE}`), /invalid architecture feature path/);
});

test('an ops/ feature is not applicable', () => {
  const d = repo({ feature: 'ops/002-fixture-op', cls: 'bug-fix', areas: [] });
  assert.deepEqual(ok(run(d, 'required', 'ops/002-fixture-op')), { applicable: false });
  assert.deepEqual(ok(run(d, 'phase-status', 'ops/002-fixture-op', '1')), { applicable: false });
});

test('an unknown class exits 2', () => {
  const d = repo({ cls: 'mystery', areas: [] });
  refused(run(d, 'required', FEATURE), /class/);
  refused(run(d, 'execution-status', FEATURE), /class/);
});

test('a malformed architecture_legacy entry exits 2', () => {
  for (const legacy of [['specs/../x'], ['ops/001-fixture'], [42]]) {
    const d = repo({ legacy });
    refused(run(d, 'required', FEATURE), /architecture_legacy/);
  }
  const notList = repo({ config: classes({ extra: { architecture_legacy: 'specs/001-fixture' } }) });
  refused(run(notList, 'required', FEATURE), /architecture_legacy/);
});

test('a duplicate architecture_legacy entry exits 2', () => {
  const d = repo({ legacy: ['specs/005-other', 'specs/005-other'] });
  refused(run(d, 'required', FEATURE), /architecture_legacy/);
});

test('an unreadable classes.json exits 2', () => {
  const d = repo({ config: '{ not json' });
  refused(run(d, 'required', FEATURE), /classes\.json/);
});

for (const rounds of [1, 2]) {
  test(`deleting the round-1 architecture_review key changes nothing (${rounds} round${rounds > 1 ? 's' : ''})`, () => {
    const d = repo();
    for (let k = 1; k <= rounds; k += 1) {
      commitFile(d, `${FEATURE}/reviews/plan/round-${k}/input.json`, `${JSON.stringify({ round: k, architecture_review: true, lenses: ['correctness', 'architecture'] })}\n`, `docs(plan): open squad round ${k}`);
    }
    assert.deepEqual(ok(run(d, 'required', FEATURE)), { applicable: true });
    commitFile(d, `${FEATURE}/reviews/plan/round-1/input.json`, `${JSON.stringify({ round: 1, lenses: ['correctness'] })}\n`, 'docs(plan): drop the key');
    assert.deepEqual(ok(run(d, 'required', FEATURE)), { applicable: true });
    refused(run(d, 'execution-status', FEATURE), /missing/);
  });
}

// ---- Currency (plan D2) ----

test('review-only commits keep a receipt current', () => {
  const { d } = phaseRepo();
  phaseReceipt(d);
  commitFile(d, `${FEATURE}/reviews/phase-1/tdd-check.json`, '{"status":"pass"}\n', 'docs(review): tdd check');
  commitFile(d, 'knowledge/speckit-flows/runs/001-fixture.md', '# Run\n', 'docs(knowledge): run summary');
  assert.equal(ok(run(d, 'phase-status', FEATURE, '1')).ready, true);
  const l = repo();
  const pin = ok(run(l, 'landing-input', FEATURE));
  commitFile(l, pin.file, encode(receipt(l, pin)));
  commitFile(l, `${FEATURE}/reviews/phase-1/round-1.md`, '---\nverdict: approved\n---\n', 'docs(review): round');
  assert.equal(ok(run(l, 'landing-status', FEATURE)).ready, true);
});

test('a code commit makes a receipt stale', () => {
  const d = repo();
  const pin = ok(run(d, 'landing-input', FEATURE));
  commitFile(d, pin.file, encode(receipt(d, pin)));
  assert.equal(ok(run(d, 'landing-status', FEATURE)).ready, true);
  commitFile(d, 'src/app.txt', 'version 9\n', 'feat: code after the receipt');
  refused(run(d, 'landing-status', FEATURE), /stale/);
});

// ---- Gate rows in approvals.md (spec 026 US1 scenario 4, US2 scenario 3; plan D2 to D4, D7 "End to end, receipt") ----

const RECORD = resolve(here, '../bin/record-gate.sh');

/** The real record-gate.sh <gate> <choice> in the fixture, with the operator id in the child environment only. */
function recordGate(d, ...args) {
  const p = spawnSync('bash', [RECORD, ...args], { cwd: d, encoding: 'utf8', env: { ...env, STUDIO_OPERATOR: OPERATOR_ID } });
  assert.equal(p.status, 0, `record-gate.sh ${args.join(' ')}: ${p.stdout} ${p.stderr}`);
  return git(d, 'rev-parse', 'HEAD');
}

/** A phase receipt written when approvals.md already holds the spec gate row. */
function phaseWithApprovals() {
  const { d } = phaseRepo();
  recordGate(d, 'spec', 'approve');
  phaseReceipt(d);
  assert.equal(ok(run(d, 'phase-status', FEATURE, '1')).ready, true);
  return d;
}

test('a phase receipt stays current after a commit holding only a record-gate.sh gate row (CLI)', () => {
  const d = phaseWithApprovals();
  recordGate(d, 'feature', 'approve');
  assert.equal(git(d, 'diff-tree', '--no-commit-id', '-r', '--name-only', 'HEAD'), `${FEATURE}/approvals.md`);
  assert.equal(ok(run(d, 'phase-status', FEATURE, '1')).ready, true);
});

test('a phase receipt goes stale after a commit editing an existing approvals.md row (CLI)', () => {
  const d = phaseWithApprovals();
  const path = `${FEATURE}/approvals.md`;
  const text = readFileSync(join(d, path), 'utf8');
  assert.match(text, /\| spec \| approve \|/);
  commitFile(d, path, text.replace('| spec | approve |', '| spec | reject |'), 'docs: edit a gate row');
  refused(run(d, 'phase-status', FEATURE, '1'), /stale/);
});

// ---- Stale partial round (plan D3) ----

test('an unbound, stale phase receipt makes phase-input exit 3', () => {
  const { d } = phaseRepo();
  phaseReceipt(d);
  commitFile(d, 'src/app.txt', 'version 3\n', 'feat: more work');
  refused(run(d, 'phase-input', FEATURE, '1'), /stale partial architecture round: operator recovery/, 3);
});

test('a bound, stale phase receipt gives J+1', () => {
  const { d, base } = phaseRepo();
  const { pin, body } = phaseReceipt(d);
  round(d, 1, { reviewer: 'reviewer-renata', verdict: 'changes_requested', head: pin.head, base, architecture_receipt: 'architecture-1.json', architecture_digest: sha256(body) });
  commitFile(d, 'src/app.txt', 'version 3\n', 'fix: review round 1');
  const next = ok(run(d, 'phase-input', FEATURE, '1'));
  assert.equal(next.round, 2);
  assert.equal(next.reused, false);
  assert.equal(next.file, `${FEATURE}/reviews/phase-1/architecture-2.json`);
});

test('a stale execution receipt after a tasks.md change gives N+1 with exit 0', () => {
  const d = repo();
  execReceipt(d, (r) => ({ ...r, findings: [blocker()] }));
  refused(run(d, 'execution-status', FEATURE), /blocking/);
  commitFile(d, `${FEATURE}/tasks.md`, '# Tasks fixture\n\n## Phase 1: Fixture\n\n- [ ] T001 fixed task\n', 'docs(tasks): fix ARCH-001');
  const next = ok(run(d, 'execution-input', FEATURE));
  assert.equal(next.round, 2);
  assert.equal(next.reused, false);
  assert.equal(next.file, `${FEATURE}/reviews/execution/architecture-2.json`);
});

// ---- Numbering (plan D3, fork PLAN-FRESH-1-004 a) ----

test('a phase receipt series stays gap-free across an operator round', () => {
  const { d, base } = phaseRepo();
  const { pin, body } = phaseReceipt(d);
  round(d, 1, { reviewer: 'reviewer-renata', verdict: 'changes_requested', head: pin.head, base, architecture_receipt: 'architecture-1.json', architecture_digest: sha256(body) });
  round(d, 2, { reviewer: OPERATOR, verdict: 'changes_requested', head: pin.head, base });
  commitFile(d, 'src/app.txt', 'version 3\n', 'fix: operator round 2');
  const { pin: second, body: body2 } = phaseReceipt(d);
  assert.equal(second.round, 2);
  assert.equal(second.file, `${FEATURE}/reviews/phase-1/architecture-2.json`);
  round(d, 3, { reviewer: 'reviewer-renata', verdict: 'approved', head: second.head, base, architecture_receipt: 'architecture-2.json', architecture_digest: sha256(body2) });
  const s = run(d, 'phase-status', FEATURE, '1');
  assert.equal(ok(s).round, 2);
  assert.ok(!s.out.includes(OPERATOR_ID), 'the operator id leaked to stdout');
});

// ---- Decision records (plan D11) ----

test('an overrule makes the id non-blocking for receipt K only', () => {
  const d = repo();
  const outputs = [];
  const r = (...a) => { const x = run(d, ...a); outputs.push(x.out, x.err); return x; };
  const { body } = execReceipt(d, (x) => ({ ...x, findings: [blocker('ARCH-001', 'operator')] }));
  const before = r('execution-status', FEATURE);
  refused(before, /operator/, 4);
  assert.equal(before.json.operator_required, 1);
  const path = commitDecision(d, 1, sha256(body), [['ARCH-001', 'overrule']]);
  const after1 = ok(r('execution-status', FEATURE));
  assert.equal(after1.ready, true);
  assert.equal(after1.blocking, 0);
  assert.deepEqual(after1.overruled, ['ARCH-001']);
  commitFile(d, `${FEATURE}/tasks.md`, '# Tasks fixture\n\n## Phase 1: Fixture\n\n- [ ] T001 next task\n', 'docs(tasks): change');
  const pin = ok(r('execution-input', FEATURE));
  assert.equal(pin.round, 2);
  assert.deepEqual(pin.decisions, [path]);
  commitFile(d, pin.file, encode(receipt(d, pin, { findings: [blocker('ARCH-001', 'operator')] })));
  refused(r('execution-status', FEATURE), /operator/, 4);
  assert.ok(outputs.every((o) => !o.includes(OPERATOR_ID)), 'the operator id leaked to the output');
});

test('a remediate decision gives exit 2', () => {
  const d = repo();
  const { body } = execReceipt(d, (x) => ({ ...x, findings: [blocker('ARCH-001', 'operator')] }));
  commitDecision(d, 1, sha256(body), [['ARCH-001', 'remediate']]);
  const s = run(d, 'execution-status', FEATURE);
  refused(s, /blocking/);
  assert.deepEqual(s.json.remediate, ['ARCH-001']);
  assert.ok(!s.out.includes(OPERATOR_ID) && !s.err.includes(OPERATOR_ID));
});

test('an undecided operator route gives exit 4', () => {
  const d = repo();
  const { body } = execReceipt(d, (x) => ({ ...x, findings: [blocker('ARCH-001', 'operator'), blocker('ARCH-002', 'operator')] }));
  commitDecision(d, 1, sha256(body), [['ARCH-001', 'overrule']]);
  const s = run(d, 'execution-status', FEATURE);
  refused(s, /operator/, 4);
  assert.equal(s.json.operator_required, 1);
});

test('a decision record edited later is refused', () => {
  const d = repo();
  const { body } = execReceipt(d, (x) => ({ ...x, findings: [blocker('ARCH-001', 'operator')] }));
  const path = commitDecision(d, 1, sha256(body), [['ARCH-001', 'remediate']]);
  commitFile(d, path, readFileSync(join(d, path), 'utf8').replace('remediate', 'overrule'), 'docs: flip the decision');
  refused(run(d, 'execution-status', FEATURE), /changed by commit/);
});

test('a decision record added with another file is refused', () => {
  const d = repo();
  const { body } = execReceipt(d, (x) => ({ ...x, findings: [blocker('ARCH-001', 'operator')] }));
  const path = `${FEATURE}/reviews/execution/architecture-1-decision.md`;
  write(d, path, decision('execution', 1, sha256(body), [['ARCH-001', 'overrule']]));
  write(d, 'src/other.txt', 'smuggled\n');
  commit(d, 'docs(gate): architecture execution 1 by the operator', path, 'src/other.txt');
  refused(run(d, 'execution-status', FEATURE), /not added alone/);
});

test('a decision record that binds another digest is refused', () => {
  const d = repo();
  execReceipt(d, (x) => ({ ...x, findings: [blocker('ARCH-001', 'operator')] }));
  commitDecision(d, 1, sha256('another receipt'), [['ARCH-001', 'overrule']]);
  refused(run(d, 'execution-status', FEATURE), /digest/);
});

test('a decision record naming an unknown id is refused', () => {
  const d = repo();
  const { body } = execReceipt(d, (x) => ({ ...x, findings: [blocker('ARCH-001', 'operator')] }));
  commitDecision(d, 1, sha256(body), [['ARCH-001', 'overrule'], ['ARCH-009', 'overrule']]);
  refused(run(d, 'execution-status', FEATURE), /not a blocking finding/);
});

test('a decision record naming a non-blocking id is refused', () => {
  const d = repo();
  const { body } = execReceipt(d, (x) => ({ ...x, findings: [blocker('ARCH-001', 'operator'), blocker('ARCH-002', 'remediate', 'note')] }));
  commitDecision(d, 1, sha256(body), [['ARCH-001', 'overrule'], ['ARCH-002', 'overrule']]);
  refused(run(d, 'execution-status', FEATURE), /not a blocking finding/);
});

test('a decision record with the wrong commit subject is refused', () => {
  const d = repo();
  const { body } = execReceipt(d, (x) => ({ ...x, findings: [blocker('ARCH-001', 'operator')] }));
  commitDecision(d, 1, sha256(body), [['ARCH-001', 'overrule']], { subject: 'docs: my own decision' });
  refused(run(d, 'execution-status', FEATURE), /subject/);
});

// ---- Merge commits (FR-007, FR-008; plan D3, D11; review phase 1 round 1, R1-01) ----

/**
 * Starts a --no-ff merge of a side branch with one commit (`sideFile` changed there, or an empty commit when it is
 * null), lets `inMerge` change the work tree, and commits the merge with `subject`.
 */
function mergeWith(d, { sideFile = 'src/side.txt', inMerge = () => [], subject = "Merge branch 'side'" } = {}) {
  git(d, 'checkout', '-q', '-b', 'side');
  if (sideFile) commitFile(d, sideFile, 'side work\n', 'feat: side work');
  else commit(d, 'chore: empty side commit');
  git(d, 'checkout', '-q', 'main');
  git(d, 'merge', '-q', '--no-ff', '--no-commit', 'side');
  const paths = inMerge();
  if (paths.length) git(d, 'add', '-A', '--', ...paths);
  git(d, 'commit', '-q', '-m', subject);
  return git(d, 'rev-parse', 'HEAD');
}

test('refuses a receipt changed inside a merge commit', () => {
  const d = repo();
  const { pin, body } = execReceipt(d, (x) => ({ ...x, findings: [blocker('ARCH-001')] }));
  refused(run(d, 'execution-status', FEATURE), /blocking/);
  const clean = encode({ ...JSON.parse(body), findings: [] });
  mergeWith(d, { inMerge: () => { write(d, pin.file, clean); return [pin.file]; } });
  refused(run(d, 'execution-status', FEATURE), /merge commit/);
});

test('refuses a receipt added inside a merge commit with another file', () => {
  const d = repo();
  const pin = ok(run(d, 'execution-input', FEATURE));
  mergeWith(d, { inMerge: () => { write(d, pin.file, encode(receipt(d, pin))); write(d, 'src/other.txt', 'smuggled\n'); return [pin.file, 'src/other.txt']; } });
  refused(run(d, 'execution-status', FEATURE), /merge commit/);
});

test('refuses a receipt deleted inside a merge commit', () => {
  const d = repo();
  const { pin } = execReceipt(d);
  mergeWith(d, { inMerge: () => { unlinkSync(join(d, pin.file)); return [pin.file]; } });
  refused(run(d, 'execution-status', FEATURE), /merge commit/);
});

test('refuses a decision record added inside a merge commit with another file', () => {
  const d = repo();
  const { body } = execReceipt(d, (x) => ({ ...x, findings: [blocker('ARCH-001', 'operator')] }));
  refused(run(d, 'execution-status', FEATURE), /operator/, 4);
  const path = `${FEATURE}/reviews/execution/architecture-1-decision.md`;
  mergeWith(d, { inMerge: () => { write(d, path, decision('execution', 1, sha256(body), [['ARCH-001', 'overrule']])); return [path]; } });
  const s = run(d, 'execution-status', FEATURE);
  refused(s, /merge commit/);
  assert.ok(!s.out.includes(OPERATOR_ID) && !s.err.includes(OPERATOR_ID), 'the operator id leaked to the output');
});

test('refuses a decision record added alone inside a merge commit, even under the gate subject', () => {
  const d = repo();
  const { body } = execReceipt(d, (x) => ({ ...x, findings: [blocker('ARCH-001', 'operator')] }));
  const path = `${FEATURE}/reviews/execution/architecture-1-decision.md`;
  mergeWith(d, {
    sideFile: null,
    subject: 'docs(gate): architecture execution 1 by the operator',
    inMerge: () => { write(d, path, decision('execution', 1, sha256(body), [['ARCH-001', 'overrule']])); return [path]; },
  });
  refused(run(d, 'execution-status', FEATURE), /merge commit/);
});

test('a merge that does not touch receipts or decision records keeps a receipt valid', () => {
  const d = repo();
  execReceipt(d);
  mergeWith(d);
  assert.equal(ok(run(d, 'execution-status', FEATURE)).ready, true);
});

// ---- Merges that drop a parent's committed file (review phase 1 round 2, R2-01) ----

/**
 * Branches `side` from HEAD, runs `onMain` on main and `onSide` on side, merges main into side with `mergeMain`
 * (run on side), and fast-forwards main to side, so the merge keeps side's file and drops main's.
 */
function dropMainParent(d, { onMain, onSide, mergeMain }) {
  git(d, 'branch', 'side');
  onMain();
  git(d, 'checkout', '-q', 'side');
  onSide();
  mergeMain();
  git(d, 'checkout', '-q', 'main');
  git(d, 'merge', '-q', '--ff-only', 'side');
}

test('refuses a merge -s ours that drops the other parent\'s blocking receipt', () => {
  const d = repo();
  const pin = ok(run(d, 'execution-input', FEATURE));
  dropMainParent(d, {
    onMain: () => {
      commitFile(d, pin.file, encode(receipt(d, pin, { findings: [blocker('ARCH-001')] })));
      refused(run(d, 'execution-status', FEATURE), /blocking/);
    },
    onSide: () => commitFile(d, pin.file, encode(receipt(d, pin))),
    mergeMain: () => git(d, 'merge', '-q', '-s', 'ours', '--no-edit', 'main'),
  });
  refused(run(d, 'execution-status', FEATURE), /merge commit/);
});

test('refuses a merge whose conflict is resolved with --ours, dropping the other parent\'s operator-routed receipt', () => {
  const d = repo();
  const pin = ok(run(d, 'execution-input', FEATURE));
  dropMainParent(d, {
    onMain: () => {
      commitFile(d, pin.file, encode(receipt(d, pin, { findings: [blocker('ARCH-001', 'operator')] })));
      refused(run(d, 'execution-status', FEATURE), /operator/, 4);
    },
    onSide: () => commitFile(d, pin.file, encode(receipt(d, pin))),
    mergeMain: () => {
      const m = spawnSync('git', ['merge', '-q', '--no-edit', 'main'], { cwd: d, encoding: 'utf8', env });
      assert.notEqual(m.status, 0, 'the fixture merge was expected to conflict');
      git(d, 'checkout', '--ours', '--', pin.file);
      git(d, 'add', '--', pin.file);
      git(d, 'commit', '-q', '--no-edit');
    },
  });
  refused(run(d, 'execution-status', FEATURE), /merge commit/);
});

test('refuses a merge -s ours that drops the other parent\'s decision record', () => {
  const d = repo();
  const { body } = execReceipt(d, (x) => ({ ...x, findings: [blocker('ARCH-001', 'operator')] }));
  refused(run(d, 'execution-status', FEATURE), /operator/, 4);
  dropMainParent(d, {
    onMain: () => {
      commitDecision(d, 1, sha256(body), [['ARCH-001', 'remediate']]);
      refused(run(d, 'execution-status', FEATURE), /blocking/);
    },
    onSide: () => commitDecision(d, 1, sha256(body), [['ARCH-001', 'overrule']]),
    mergeMain: () => git(d, 'merge', '-q', '-s', 'ours', '--no-edit', 'main'),
  });
  const s = run(d, 'execution-status', FEATURE);
  refused(s, /merge commit/);
  assert.ok(!s.out.includes(OPERATOR_ID) && !s.err.includes(OPERATOR_ID), 'the operator id leaked to the output');
});

test('a merge of a main that lacks the feature\'s receipts keeps a receipt valid', () => {
  const d = repo();
  git(d, 'branch', 'upstream');
  execReceipt(d);
  git(d, 'checkout', '-q', 'upstream');
  commitFile(d, 'src/upstream.txt', 'upstream work\n', 'feat: upstream work');
  git(d, 'checkout', '-q', 'main');
  git(d, 'merge', '-q', '--no-ff', '--no-edit', 'upstream');
  assert.equal(ok(run(d, 'execution-status', FEATURE)).ready, true);
});

// ---- Timing (plan Technical Context) ----

test('each status mode finishes in under 2 s on the fixture repository', () => {
  const { d } = phaseRepo();
  execReceipt(d);
  phaseReceipt(d);
  const pin = ok(run(d, 'landing-input', FEATURE));
  commitFile(d, pin.file, encode(receipt(d, pin)));
  for (const args of [['execution-status', FEATURE], ['phase-status', FEATURE, '1'], ['landing-status', FEATURE]]) {
    const t = process.hrtime.bigint();
    const r = run(d, ...args);
    const ms = Number(process.hrtime.bigint() - t) / 1e6;
    assert.equal(ok(r).ready, true, args[0]);
    assert.ok(ms < 2000, `${args[0]} took ${ms} ms`);
  }
});

// ---- Landing (plan D7) ----

test('landing-input refuses a dirty tree', () => {
  const d = repo();
  write(d, 'src/app.txt', 'uncommitted\n');
  refused(run(d, 'landing-input', FEATURE), /clean/);
});

test('landing-input refuses a candidate that does not include origin/main', () => {
  const d = repo();
  const tree = git(d, 'rev-parse', 'HEAD^{tree}');
  const side = execFileSync('git', ['commit-tree', tree, '-m', 'side'], { cwd: d, encoding: 'utf8', env }).trim();
  git(d, 'update-ref', 'refs/remotes/origin/main', side);
  refused(run(d, 'landing-input', FEATURE), /origin\/main/);
});

test('landing-status refuses a base that is not the included origin/main', () => {
  const d = repo();
  const old = git(d, 'rev-parse', 'HEAD');
  const next = commit(d, 'chore: empty main commit');
  git(d, 'update-ref', 'refs/remotes/origin/main', next);
  const pin = ok(run(d, 'landing-input', FEATURE));
  assert.equal(pin.base, next);
  commitFile(d, pin.file, encode(receipt(d, pin, { base: old })));
  refused(run(d, 'landing-status', FEATURE), /base/);
});

test('a clean landing receipt passes landing-status', () => {
  const d = repo();
  const pin = ok(run(d, 'landing-input', FEATURE));
  assert.deepEqual([pin.stage, pin.round, pin.base, pin.reused], ['landing', 1, git(d, 'rev-parse', 'refs/remotes/origin/main'), false]);
  commitFile(d, pin.file, encode(receipt(d, pin)));
  const s = ok(run(d, 'landing-status', FEATURE));
  assert.equal(s.ready, true);
  assert.equal(s.base, pin.base);
});

// ---- architecture-check.sh (T004) ----

test('architecture-check.sh resolves the feature from .specify/feature.json', () => {
  const d = repo();
  const p = spawnSync('bash', [CHECK, 'required'], { cwd: d, encoding: 'utf8', env });
  assert.equal(p.status, 0, p.stderr);
  assert.deepEqual(JSON.parse(p.stdout), { applicable: true });
  const s = spawnSync('bash', [CHECK, 'execution-status'], { cwd: d, encoding: 'utf8', env });
  assert.equal(s.status, 2);
  assert.match(s.stderr, /missing/);
});

test('architecture-check.sh refuses a feature outside specs/ or ops/', () => {
  const d = repo();
  write(d, '.specify/feature.json', '{"feature_directory": "specs/../../elsewhere"}\n');
  const p = spawnSync('bash', [CHECK, 'required'], { cwd: d, encoding: 'utf8', env });
  assert.equal(p.status, 2);
  assert.match(p.stderr, /feature/);
});

// ---- Judged head of phase-status N (plan D6 amendment, D10; contracts/cli.md; T042) ----

const checkRun = (d, ...args) => {
  const p = spawnSync('bash', [CHECK, ...args], { cwd: d, encoding: 'utf8', env });
  let json;
  try { json = JSON.parse(p.stdout.trim().split('\n').at(-1)); } catch { json = null; }
  return { code: p.status, out: p.stdout, err: p.stderr, json };
};

/** A usage or commit refusal: exit 2 and nothing on stdout. */
function refusedSilently(r, what) {
  assert.equal(r.code, 2, `${what}: expected exit 2, got ${r.code}: ${r.out} ${r.err}`);
  assert.equal(r.out, '', `${what}: expected nothing on stdout, got ${r.out}`);
}

/**
 * Receipt 1 for the phase's first candidate H1, bound by a reviewer-renata round 1 at H1, then a code fix (H2).
 * Returns the fixture with H1 and receipt 1's body.
 */
function reviewedThenFixed() {
  const { d, base } = phaseRepo();
  const { pin, body } = phaseReceipt(d);
  round(d, 1, { reviewer: 'reviewer-renata', verdict: 'changes_requested', head: pin.head, base, architecture_receipt: 'architecture-1.json', architecture_digest: sha256(body) });
  commitFile(d, 'src/app.txt', 'version 3\n', 'fix: review round 1');
  return { d, base, h1: pin.head, body };
}

test('phase-status without --head judges HEAD: a receipt written at HEAD after an older round passes', () => {
  const { d, h1 } = reviewedThenFixed();
  const { pin: second, body: body2 } = phaseReceipt(d);
  assert.equal(second.round, 2);
  assert.notEqual(second.head, h1);
  const s = ok(run(d, 'phase-status', FEATURE, '1'));
  assert.equal(s.file, `${FEATURE}/reviews/phase-1/architecture-2.json`);
  assert.equal(s.digest, sha256(body2));
  assert.equal(s.head, git(d, 'rev-parse', 'HEAD'));
  assert.equal(s.ready, true);
});

test('phase-status without --head refuses as stale a receipt for an older round head followed by a code commit', () => {
  const { d } = reviewedThenFixed();
  const s = run(d, 'phase-status', FEATURE, '1');
  refused(s, /stale/);
});

test('phase-status --head <sha> judges that commit and prints its full SHA, also for a 7-character prefix', () => {
  const { d, base, h1, body } = reviewedThenFixed();
  // A later operator round at the fixed code: no lookup of the latest round's head may decide the judged commit.
  round(d, 2, { reviewer: OPERATOR, verdict: 'changes_requested', head: git(d, 'rev-parse', 'HEAD'), base });
  for (const sha of [h1, h1.slice(0, 7)]) {
    const s = ok(run(d, 'phase-status', FEATURE, '1', '--head', sha));
    assert.equal(s.head, h1, `--head ${sha}`);
    assert.equal(s.file, `${FEATURE}/reviews/phase-1/architecture-1.json`);
    assert.equal(s.digest, sha256(body));
    assert.ok(!s.head.includes(OPERATOR_ID));
  }
});

test('phase-status --head <sha> refuses a receipt that is stale for the judged commit', () => {
  const { d } = phaseRepo();
  const older = git(d, 'rev-parse', 'HEAD');
  commitFile(d, 'src/app.txt', 'version 3\n', 'feat: more phase work');
  phaseReceipt(d);
  assert.equal(ok(run(d, 'phase-status', FEATURE, '1')).ready, true);
  refused(run(d, 'phase-status', FEATURE, '1', '--head', older), /stale/);
});

test('phase-status --head <sha> keeps a receipt current when the judged commit differs only in review-only paths', () => {
  const { d } = phaseRepo();
  phaseReceipt(d);
  const reviewOnly = commitFile(d, `${FEATURE}/reviews/phase-1/tdd-check.json`, '{"status":"pass"}\n', 'docs(review): tdd check');
  commitFile(d, 'src/app.txt', 'version 3\n', 'feat: code after the review');
  refused(run(d, 'phase-status', FEATURE, '1'), /stale/);
  const s = ok(run(d, 'phase-status', FEATURE, '1', '--head', reviewOnly));
  assert.equal(s.head, reviewOnly);
  assert.equal(s.ready, true);
});

test('phase-status --head refuses a value that is not a commit, with nothing on stdout', () => {
  const { d } = phaseRepo();
  phaseReceipt(d);
  const head = git(d, 'rev-parse', 'HEAD');
  assert.equal(ok(run(d, 'phase-status', FEATURE, '1')).ready, true);
  const tree = git(d, 'rev-parse', 'HEAD^{tree}');
  const blob = git(d, 'rev-parse', 'HEAD:src/app.txt');
  const cases = {
    'not hex': ['--head', 'zzzzzzz'],
    'a ref name': ['--head', 'HEAD'],
    'upper-case hex': ['--head', head.toUpperCase()],
    'a 6-character prefix': ['--head', head.slice(0, 6)],
    'an unknown sha': ['--head', 'deadbeef'.repeat(5)],
    'a tree': ['--head', tree],
    'a blob': ['--head', blob],
    'no value': ['--head'],
    'an extra argument': ['--head', head, 'extra'],
  };
  for (const [what, extra] of Object.entries(cases)) refusedSilently(run(d, 'phase-status', FEATURE, '1', ...extra), what);
});

test('--head on any mode other than phase-status is a usage error (exit 2)', () => {
  const { d } = phaseRepo();
  execReceipt(d);
  phaseReceipt(d);
  const pin = ok(run(d, 'landing-input', FEATURE));
  commitFile(d, pin.file, encode(receipt(d, pin)));
  const head = git(d, 'rev-parse', 'HEAD');
  const modes = [['required', FEATURE], ['execution-input', FEATURE], ['execution-status', FEATURE], ['phase-input', FEATURE, '1'],
    ['landing-input', FEATURE], ['landing-status', FEATURE]];
  for (const args of modes) {
    assert.equal(run(d, ...args).code, 0, `${args[0]} without --head`);
    refusedSilently(run(d, ...args, '--head', head), `${args[0]} --head`);
  }
});

test('architecture-check.sh phase-status 1 --head <sha> forwards the option', () => {
  const { d, h1 } = reviewedThenFixed();
  const direct = run(d, 'phase-status', FEATURE, '1', '--head', h1);
  const wrapped = checkRun(d, 'phase-status', '1', '--head', h1);
  assert.equal(direct.code, 0, direct.err);
  assert.equal(wrapped.code, 0, wrapped.err);
  assert.equal(wrapped.out, direct.out);
  assert.equal(wrapped.json.head, h1);
  refusedSilently(checkRun(d, 'phase-status', '1', '--head', 'zzzzzzz'), 'wrapper, not hex');
  refusedSilently(checkRun(d, 'execution-status', '--head', h1), 'wrapper, other mode');
});
