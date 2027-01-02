// Gates that consume Architect Andy's evidence: units.sh on an operator-accepted phase (plan D6 and its amendment),
// gate rows in approvals.md after the approved round (spec 026 US1, US2; plan D1, D7) and landing-status (plan D7),
// each in a temporary repository. Moved from architecture-gates.test.mjs when it was split
// (specs/028-hygiene-leg-cpu, plan D9); the shared fixtures are in lib/architecture-gates-fixtures.mjs.
// Run: node --test tooling/speckit/test/architecture-gates-units.test.mjs
import assert from 'node:assert/strict';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import {
  andy, blocker, commitFile, FEATURE, FOLD, git, head, OPERATOR, PHASE_DIR, phaseReceipt, phaseRepo, receiptFor, recordGate,
  renata, reviewRound, spawn, STORY, storyRepo, temps, units, valid, verdict,
} from './lib/architecture-gates-fixtures.mjs';

after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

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
