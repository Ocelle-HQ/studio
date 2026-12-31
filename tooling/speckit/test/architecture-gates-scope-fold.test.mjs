// Gates that consume Architect Andy's evidence: scope-check.sh (plan D8) and fold-history.sh (plan D12), each in a
// temporary repository. Moved from architecture-gates.test.mjs when it was split (specs/028-hygiene-leg-cpu, plan D9);
// the shared fixtures are in lib/architecture-gates-fixtures.mjs.
// Run: node --test tooling/speckit/test/architecture-gates-scope-fold.test.mjs
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import {
  andy, blocker, commitAll, commitFile, decisionRecord, execReceipt, FEATURE, FOLD, git, head, PHASE_DIR, phaseReceipt,
  renata, SCOPE, spawn, speckit, storyRepo, temps, units, verdict, write,
} from './lib/architecture-gates-fixtures.mjs';

after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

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
