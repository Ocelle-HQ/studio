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
// Split (specs/028-hygiene-leg-cpu, plan D9): the units.sh, gate-row and landing-status tests are in
// architecture-gates-units.test.mjs, the scope-check.sh and fold-history.sh tests in
// architecture-gates-scope-fold.test.mjs; the shared fixtures are in lib/architecture-gates-fixtures.mjs.
// Run: node --test tooling/speckit/test/architecture-gates.test.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { after, test } from 'node:test';
import {
  accepted, andy, blocker, CLASSES, commitAll, commitFile, completeRound, decisionRecord, execReceipt, FEATURE, git,
  head, HOME_PATH, invalid, MISSION, OPERATOR, OPERATOR_ID, openRound, PHASE_DIR, phaseReceipt, phaseRepo, recordGate,
  refused, renata, repo, reviewRound, round, sha256, spawn, squadStatus, STORY, storyRepo, temps, TOPICS, valid,
  verdict, write,
} from './lib/architecture-gates-fixtures.mjs';

after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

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
