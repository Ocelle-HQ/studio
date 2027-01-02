import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import {
  closeSync, existsSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { ALL_NEEDS_ENV, ALL_RUN, NON_GATE_JOBS, activePlantDirs, assemble, coverageCheck, coverageProblems, dormantGates, dormantProblems, invariantOk, isNonGateJob, loadPlants, renderProofMd, restorePlant, runLeg, sanitise } from './lib.mjs';
// Seams that phase 1 adds are read through the namespace, so a missing one fails an assertion, not the import.
import * as lib from './lib.mjs';

// Every path-, token- and credential-shaped string is assembled at run time from fragments.
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const HOME_DIR = '/' + 'home' + '/';
const AUTH = '_auth' + 'Token';
const GATES = ['typecheck', 'eslint', 'stylelint', 'storybook-build', 'unit-tests', 'visual', 'manifest', 'no-io', 'hygiene', 'contract', 'data-driven', 'rust', 'mission-shell', 'vendor', 'studio-rules'];
const ctx = { cwd: '/w/cwd', home: HOME_DIR + 'someone', repoRoot: '/w/main', user: '' };

test('sanitiser replaces a home path, cwd and the repository root', () => {
  const out = sanitise(`${HOME_DIR}someone/.npmrc and /w/cwd/src/a.ts and /w/main/x`, ctx);
  assert.equal(out, '<home>/.npmrc and <repo>/src/a.ts and <repo>/x');
});

test('sanitiser handles CI roots (/__w, /github/workspace, /github/home)', () => {
  const ci = '/' + '__w';
  assert.equal(sanitise(`${ci}/repo/repo/a.ts`, { ...ctx, home: '' }), '<repo>/a.ts');
  assert.equal(sanitise(`at ${ci} end`, { ...ctx, home: '' }), 'at <repo> end');
  assert.equal(sanitise('/github/workspace/a /github/home/.npmrc', { ...ctx, home: '' }), '<repo>/a <home>/.npmrc');
});

test('sanitiser redacts a non-placeholder token assignment, in both separators', () => {
  const secret = 'Zx9' + 'Qw8Er7Ty6';
  for (const sep of ['=', ': ']) {
    const out = sanitise(`//npm.pkg.github.com/:${AUTH}${sep}${secret}`, ctx);
    assert.ok(!out.includes(secret));
    assert.ok(out.includes(`${AUTH}${sep}<redacted>`), out);
  }
});

test('sanitiser consumes QUOTED token values (JSON, = and single-quote forms)', () => {
  const secret = 'Zx9' + 'Qw8Er7Ty6';
  const forms = [`"${AUTH}": "${secret}"`, `${AUTH} = "${secret}"`, `${AUTH}='${secret}'`, `"${AUTH}":"${secret}",`];
  for (const f of forms) {
    const out = sanitise(f, ctx);
    assert.ok(!out.includes(secret), out);
    assert.ok(!/<redacted>["']/.test(out), out);
    assert.ok(out.includes('<redacted>'), out);
  }
});

test('a quoted token value in a fragment excerpt never reaches the record (fail closed or redacted)', async () => {
  const secret = 'Zx9' + 'Qw8Er7Ty6';
  const dir = mkdtempSync(join(tmpdir(), 'gp-test-'));
  try {
    // Unsanitised fragment: assemble must refuse it.
    writeFragments(join(dir, 'raw'), (g) => (g === 'hygiene' ? { excerpt: `"${AUTH}": "${secret}"` } : {}));
    const raw = await assemble({ root: ROOT, fragmentsDir: join(dir, 'raw'), outDir: join(dir, 'o1'), snapshotOf: 'head' });
    assert.equal(raw.ok, false);
    // Sanitised fragment: assemble accepts it and the secret is absent from the output.
    writeFragments(join(dir, 'ok'), (g) => (g === 'hygiene' ? { excerpt: sanitise(`"${AUTH}": "${secret}"`, ctx) } : {}));
    const ok = await assemble({ root: ROOT, fragmentsDir: join(dir, 'ok'), outDir: join(dir, 'o2'), snapshotOf: 'head' });
    assert.equal(ok.ok, true, ok.problems.join('|'));
    assert.ok(!readFileSync(join(dir, 'o2', 'proof-record.json'), 'utf8').includes(secret));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('sanitiser removes unknown absolute user paths and token bodies as a last resort', () => {
  const body = 'A1b2C3d4E5f6G7h8I9j0K1l2M3n4O5p6Q7r8';
  const out = sanitise(`${HOME_DIR}other/x ${'ghp'}_${body}`, ctx);
  assert.ok(!out.includes(HOME_DIR) && !out.includes(body), out);
});

/**
 * A valid `runs` (data-model.md Run record): one clean run, then one planted run per plant in ascending id, each with
 * that plant's expectFailPattern, exit 1 and matched. `stage` is the planted runs' refusingStage.
 */
const validRuns = (plants, stage = null) => [
  { id: 'clean', exit: 0, ms: 2, startMs: 0, worker: 0, refusingStage: null },
  ...plants.map((p, id) => ({
    id, expectFailPattern: p.expectFailPattern, exit: 1, ms: 1, startMs: 2 + id, worker: 0, refusingStage: stage, matched: true,
  })),
];
const realPlants = (gate) => (existsSync(join(ROOT, 'gates/plants', gate, 'plant.json')) ? loadPlants(ROOT, gate) : []);

// Every fragment carries jobs and a valid runs for the real plants of its gate; hygiene (stage-traced) records an
// integer refusing stage, every other gate null.
const fragmentFor = (gate, extra = {}) => ({
  gate, cleanExit: 0, plantedExit: 1, patternMatched: true, tokenAbsentFromCleanOutput: true, durationMs: 5,
  excerpt: 'ok', jobs: 1, runs: validRuns(realPlants(gate), gate === 'hygiene' ? 1 : null), ...extra,
});

// assemble checks coverage against the real repository, so the fragment set is the real ACTIVE gate set.
function writeFragments(dir, mutate) {
  mkdirSync(dir, { recursive: true });
  for (const g of activePlantDirs(ROOT)) writeFileSync(join(dir, `${g}.json`), JSON.stringify(fragmentFor(g, mutate?.(g) ?? {})));
}

test('assemble merges fragments into a schema-valid, hygiene-clean record', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gp-test-'));
  try {
    writeFragments(join(dir, 'frag'));
    const res = await assemble({ root: ROOT, fragmentsDir: join(dir, 'frag'), outDir: join(dir, 'out'), snapshotOf: 'head' });
    assert.deepEqual(res.problems, []);
    const rec = JSON.parse(readFileSync(join(dir, 'out', 'proof-record.json'), 'utf8'));
    assert.equal(rec.verdict, 'pass');
    assert.equal(rec.gates.length, activePlantDirs(ROOT).length);
    assert.match(readFileSync(join(dir, 'out', 'PROOF.md'), 'utf8'), /Verdict: \*\*pass\*\*/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// Exception X-1 widened the proof-record schema's gate enum and GATES by `contract` and `data-driven`. The widening adds ids; it must not
// let a registered id pass without a real proof entry, so each way of having no real entry is asserted to fail.
test('a registered gate id without a real proof entry still fails: no fragment, a non-proof fragment, a phantom id', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gp-test-'));
  try {
    const assembleFrom = (name) =>
      assemble({ root: ROOT, fragmentsDir: join(dir, name), outDir: join(dir, `out-${name}`), snapshotOf: 'head' });
    // positive control: with a real entry for every registered id, assemble passes
    writeFragments(join(dir, 'real'));
    const real = await assembleFrom('real');
    assert.deepEqual(real.problems, []);
    for (const id of activePlantDirs(ROOT)) {
      assert.equal(real.record.gates.some((g) => g.gate === id), true, id);
      // no entry for the newly registered id
      writeFragments(join(dir, `none-${id}`));
      rmSync(join(dir, `none-${id}`, `${id}.json`));
      const none = await assembleFrom(`none-${id}`);
      assert.equal(none.ok, false, id);
      assert.ok(none.problems.some((p) => p.includes('coverage') && p.includes(id)), none.problems.join('\n'));
      // an entry that proves nothing: the planted run exited 0 / the token never matched
      for (const bad of [{ plantedExit: 0 }, { patternMatched: false }, { cleanExit: 1 }]) {
        writeFragments(join(dir, `weak-${id}`), (g) => (g === id ? bad : {}));
        const weak = await assembleFrom(`weak-${id}`);
        assert.equal(weak.ok, false, `${id} ${JSON.stringify(bad)}`);
      }
    }
    // an id the schema enum does not list and no job or plant backs
    writeFragments(join(dir, 'phantom'));
    writeFileSync(join(dir, 'phantom', 'phantom-gate.json'), JSON.stringify(fragmentFor('phantom-gate')));
    const phantom = await assembleFrom('phantom');
    assert.equal(phantom.ok, false);
    assert.ok(phantom.problems.some((p) => p.includes('phantom-gate')), phantom.problems.join('\n'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('assemble fails closed on a home path planted in a fragment and writes nothing', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gp-test-'));
  try {
    writeFragments(join(dir, 'frag'), (g) => (g === 'hygiene' ? { excerpt: `see ${HOME_DIR}someone/x.ts` } : {}));
    const res = await assemble({ root: ROOT, fragmentsDir: join(dir, 'frag'), outDir: join(dir, 'out'), snapshotOf: 'head' });
    assert.equal(res.ok, false);
    const rec = spawnSync('test', ['-e', join(dir, 'out', 'proof-record.json')]);
    assert.notEqual(rec.status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('assemble fails closed on a failing invariant and on a missing gate', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gp-test-'));
  try {
    writeFragments(join(dir, 'bad'), (g) => (g === 'hygiene' ? { tokenAbsentFromCleanOutput: false } : {}));
    const bad = await assemble({ root: ROOT, fragmentsDir: join(dir, 'bad'), outDir: join(dir, 'o1'), snapshotOf: 'head' });
    assert.equal(bad.ok, false);
    writeFragments(join(dir, 'few'));
    rmSync(join(dir, 'few', 'rust.json'));
    const few = await assemble({ root: ROOT, fragmentsDir: join(dir, 'few'), outDir: join(dir, 'o2'), snapshotOf: 'head' });
    assert.equal(few.ok, false);
    assert.ok(few.problems.some((p) => p.includes('coverage')));
    const none = await assemble({ root: ROOT, fragmentsDir: join(dir, 'absent'), outDir: join(dir, 'o3'), snapshotOf: 'head' });
    assert.equal(none.ok, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('invariantOk rejects each broken field', () => {
  assert.ok(invariantOk(fragmentFor('eslint')));
  for (const bad of [{ cleanExit: 1 }, { plantedExit: 0 }, { patternMatched: false }, { tokenAbsentFromCleanOutput: false },
    { localWorktreeCleanAfterRestore: false }]) assert.ok(!invariantOk(fragmentFor('eslint', bad)), JSON.stringify(bad));
});

// --- coverage -------------------------------------------------------------------------------------------------

const workflow = () => ({
  jobs: {
    ...Object.fromEntries(GATES.map((g) => [g, { name: `Gate: ${g}`, steps: [{ name: 'setup', run: 'true' }, { id: 'gate', run: `cmd ${g}` }] }])),
    'proof-leg': { name: 'Gate: proof', strategy: { matrix: { gate: [...GATES] } } },
    proof: { name: 'Gate: proof' },
    all: { name: 'Gate: all', needs: [...GATES, 'proof-leg', 'proof'], if: 'always()', steps: [{ name: 'Require', env: { NEEDS: ALL_NEEDS_ENV }, run: ALL_RUN }] },
  },
});
const ciCmds = () => Object.fromEntries(GATES.map((g) => [g, [`cmd ${g}`]]));
const cov = (doc, plants = GATES, fragmentIds = null, ciCommands = ciCmds()) =>
  coverageProblems({ doc, plantDirs: plants, fragmentIds, ciCommands });

test('coverage holds for matching job ids, matrix, plant dirs and fragments', () => {
  assert.deepEqual(cov(workflow(), GATES, [...GATES]), []);
  assert.deepEqual([...NON_GATE_JOBS].sort(), ['all', 'proof']);
  for (const id of ['proof-leg', 'proof-leg-a', 'proof-leg-c']) assert.equal(isNonGateJob(id), true, id);
  for (const id of ['proof-legs', 'proof-leg-', 'proof-leg-A', 'rust']) assert.equal(isNonGateJob(id), false, id);
});

// A split proof matrix (`proof-leg-<name>` jobs) reads as one: the union of their gate lists is the proven set.
const splitWorkflow = () => {
  const doc = workflow();
  const legs = doc.jobs['proof-leg'];
  delete doc.jobs['proof-leg'];
  doc.jobs['proof-leg-runner'] = { ...legs, strategy: { matrix: { gate: GATES.slice(0, 5) } } };
  doc.jobs['proof-leg-image'] = { ...legs, strategy: { matrix: { gate: GATES.slice(5) } } };
  doc.jobs.all.needs = [...GATES, 'proof-leg-runner', 'proof-leg-image', 'proof'];
  return doc;
};

test('coverage holds for a split proof matrix and fails on a gap or a duplicate across the split', () => {
  assert.deepEqual(cov(splitWorkflow(), GATES, [...GATES]), []);
  const dup = splitWorkflow();
  dup.jobs['proof-leg-runner'].strategy.matrix.gate.push('rust');
  assert.ok(cov(dup).some((m) => m.includes('matrix.gate are not pairwise distinct: rust')));
  const noMatrix = splitWorkflow();
  delete noMatrix.jobs['proof-leg-image'].strategy;
  assert.ok(cov(noMatrix).some((m) => m.includes("job 'proof-leg-image' has no matrix.gate list")));
  const lostNeed = splitWorkflow();
  lostNeed.jobs.all.needs = lostNeed.jobs.all.needs.filter((n) => n !== 'proof-leg-image');
  assert.ok(cov(lostNeed).some((m) => m.includes("'all' needs lacks: proof-leg-image")));
  const none = workflow();
  delete none.jobs['proof-leg'];
  assert.ok(cov(none).some((m) => m.includes('no proof-leg job')));
});

// Dormant gates (gates/dormant.json): plant kept, no job, never coverage.
test('dormant: a dormant plant does not count as coverage, and an active gate without a plant still fails', () => {
  const active = ['hygiene', 'rust'];
  const lean = workflow();
  for (const g of GATES) if (!active.includes(g)) delete lean.jobs[g];
  lean.jobs['proof-leg'].strategy.matrix.gate = [...active];
  lean.jobs.all.needs = [...active, 'proof-leg', 'proof'];
  const leanCmds = { hygiene: ['cmd hygiene'], rust: ['cmd rust'] };
  assert.deepEqual(coverageProblems({ doc: lean, plantDirs: active, ciCommands: leanCmds }), []);
  // counting a dormant plant as active is a coverage failure (it has no job)
  assert.ok(coverageProblems({ doc: lean, plantDirs: [...active, 'visual'], ciCommands: leanCmds }).some((m) => m.includes('gates/plants dirs has extra: visual')));
  // an active gate whose plant directory is missing (or listed dormant) fails
  assert.ok(coverageProblems({ doc: lean, plantDirs: ['rust'], ciCommands: leanCmds }).some((m) => m.includes('gates/plants dirs lacks: hygiene')));
});

test('dormant: a listed id without a plant directory, or still with a job or matrix entry, is a problem', () => {
  const doc = workflow();
  assert.deepEqual(dormantProblems({ doc: { jobs: {} }, allPlantDirs: ['visual'], dormant: ['visual'] }), []);
  assert.ok(dormantProblems({ doc: { jobs: {} }, allPlantDirs: [], dormant: ['visual'] }).some((m) => m.includes("dormant gate 'visual' has no gates/plants/visual directory")));
  const p = dormantProblems({ doc, allPlantDirs: GATES, dormant: ['visual'] });
  assert.ok(p.some((m) => m.includes("dormant gate 'visual' still has a job")));
  assert.ok(p.some((m) => m.includes("dormant gate 'visual' is still in a proof-leg matrix")));
});

test('dormant: the real list is read, every entry has a reason and a plant, and the active set is exactly the gates that run honestly', async () => {
  const dormant = dormantGates(ROOT);
  assert.ok(dormant.includes('visual') && !dormant.includes('preflight') && !dormant.includes('contract'));
  assert.deepEqual(activePlantDirs(ROOT), ['contract', 'data-driven', 'eslint', 'hygiene', 'manifest', 'mission-shell', 'no-io', 'rust', 'studio-rules', 'stylelint', 'supply-chain', 'vendor']);
  assert.deepEqual(await coverageCheck(ROOT, null), []);
  const dir = mkdtempSync(join(tmpdir(), 'gp-dormant-'));
  try {
    mkdirSync(join(dir, 'gates'), { recursive: true });
    writeFileSync(join(dir, 'gates/dormant.json'), JSON.stringify({ gates: { visual: '' } }));
    assert.throws(() => dormantGates(dir), /needs a reason/);
    writeFileSync(join(dir, 'gates/dormant.json'), JSON.stringify({ gates: { visual: 'needs the install, gone now' } }));
    assert.throws(() => dormantGates(dir), /must name an issue/);
    writeFileSync(join(dir, 'gates/dormant.json'), JSON.stringify({ gates: { visual: 'Blocked (#8).' } }));
    assert.throws(() => dormantGates(dir), /at least a sentence/);
    writeFileSync(join(dir, 'gates/dormant.json'), JSON.stringify({ gates: ['visual'] }));
    assert.throws(() => dormantGates(dir), /must be an object/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// The `all` job's run script, executed: a skipped, failed or cancelled need is never a success. jq is on every GitHub
// runner; its absence here is a failure, not a skip.
const runAll = (needs) => spawnSync('sh', ['-c', ALL_RUN], { env: { PATH: process.env.PATH, NEEDS: JSON.stringify(needs) }, encoding: 'utf8' });
const needsOf = (result, over = {}) => Object.fromEntries(['hygiene', 'rust', 'proof-leg', 'proof'].map((id) => [id, { result: over[id] ?? result }]));

test("the 'all' script passes only when every need succeeded", () => {
  assert.equal(spawnSync('jq', ['--version']).status, 0, 'jq is required to run the all-job check');
  const ok = runAll(needsOf('success'));
  assert.equal(ok.status, 0, ok.stderr);
  for (const bad of ['skipped', 'failure', 'cancelled']) {
    const r = runAll(needsOf('success', { rust: bad }));
    assert.notEqual(r.status, 0, bad);
    assert.match(r.stdout, new RegExp(`rust: ${bad}`));
  }
  assert.notEqual(runAll({}).status, 0, 'an empty needs object must not pass');
});

test('coverage fails on a missing plant directory', () => {
  const p = cov(workflow(), GATES.filter((g) => g !== 'visual'));
  assert.ok(p.some((m) => m.includes('gates/plants dirs lacks: visual')), p.join('|'));
});

test('coverage fails on an extra matrix id and on a gate job without a matrix entry', () => {
  const extra = workflow();
  extra.jobs['proof-leg'].strategy.matrix.gate.push('ghost');
  assert.ok(cov(extra).some((m) => m.includes('matrix.gate has extra: ghost')));
  const dropped = workflow();
  dropped.jobs['proof-leg'].strategy.matrix.gate.pop();
  assert.ok(cov(dropped).some((m) => m.includes('matrix.gate lacks')));
});

test('coverage fails on a job-id mismatch and on a fragment mismatch', () => {
  const doc = workflow();
  doc.jobs.lint2 = { name: 'Gate: lint2' };
  assert.ok(cov(doc).length > 0);
  assert.ok(cov(workflow(), GATES, GATES.slice(1)).some((m) => m.includes('fragments lacks')));
});

test('coverage fails on duplicate ids', () => {
  const doc = workflow();
  doc.jobs['proof-leg'].strategy.matrix.gate = [...GATES, 'eslint'];
  assert.ok(cov(doc).some((m) => m.includes('not pairwise distinct')));
});

test('renaming display names does not change the coverage result', () => {
  const renamed = workflow();
  for (const job of Object.values(renamed.jobs)) job.name = `Renamed ${Math.random()}`;
  assert.deepEqual(cov(renamed), cov(workflow()));
  const broken = workflow();
  broken.jobs['proof-leg'].strategy.matrix.gate.pop();
  const brokenRenamed = JSON.parse(JSON.stringify(broken));
  for (const job of Object.values(brokenRenamed.jobs)) job.name = 'Gate: same';
  assert.deepEqual(cov(brokenRenamed), cov(broken));
});

test('coverage: all.needs must be exactly the gate jobs plus proof-leg and proof', () => {
  const dropped = workflow();
  dropped.jobs.all.needs = dropped.jobs.all.needs.filter((n) => n !== 'visual');
  assert.ok(cov(dropped).some((m) => m.includes("'all' needs lacks: visual")));
  const noProof = workflow();
  noProof.jobs.all.needs = noProof.jobs.all.needs.filter((n) => n !== 'proof' && n !== 'proof-leg');
  assert.ok(cov(noProof).some((m) => m.includes('needs lacks: proof-leg, proof')));
  const extra = workflow();
  extra.jobs.all.needs = [...extra.jobs.all.needs, 'ghost'];
  assert.ok(cov(extra).some((m) => m.includes("'all' needs has extra: ghost")));
  const str = workflow();
  str.jobs.all.needs = 'typecheck';
  assert.ok(cov(str).some((m) => m.includes("'all' needs lacks")));
});

test('coverage: a gate ciCommand must equal the run of the single gating step', () => {
  assert.deepEqual(cov(workflow()), []);
  const drift = workflow();
  drift.jobs.visual.steps[1].run = 'cmd visual --repeat-each=5';
  assert.ok(cov(drift).some((m) => m.includes("job 'visual' gating step runs") && m.includes('ciCommand')));
  const trimmed = workflow();
  trimmed.jobs.eslint.steps[1].run = 'cmd eslint\n';
  assert.deepEqual(cov(trimmed), []);
});

test('coverage: the gating step must exist exactly once and carry no if: or continue-on-error', () => {
  const none = workflow();
  delete none.jobs.hygiene.steps[1].id;
  assert.ok(cov(none).some((m) => m.includes("job 'hygiene' must have exactly one step with id 'gate' (found 0)")));
  const two = workflow();
  two.jobs.hygiene.steps.push({ id: 'gate', run: 'cmd hygiene' });
  assert.ok(cov(two).some((m) => m.includes('(found 2)')));
  const cond = workflow();
  cond.jobs.manifest.steps[1].if = "github.event_name == 'push'";
  assert.ok(cov(cond).some((m) => m.includes("job 'manifest' gating step must not have an 'if:'")));
  const soft = workflow();
  soft.jobs.manifest.steps[1]['continue-on-error'] = true;
  assert.ok(cov(soft).some((m) => m.includes('must not set continue-on-error')));
});

test('coverage: the gating step may only carry id, name, run and env', () => {
  for (const key of ['working-directory', 'shell', 'timeout-minutes', 'uses', 'with']) {
    const doc = workflow();
    doc.jobs.typecheck.steps[1][key] = 'x';
    assert.ok(cov(doc).some((m) => m.includes("job 'typecheck' gating step has disallowed keys") && m.includes(key)), key);
  }
  const ok = workflow();
  ok.jobs.typecheck.steps[1].name = 'typecheck';
  ok.jobs.typecheck.steps[1].env = { A: '1' };
  assert.deepEqual(cov(ok), []);
});

test("coverage: the 'all' aggregation step is pinned to the jq all-success check", () => {
  const mutate = (fn) => { const d = workflow(); fn(d.jobs.all); return cov(d); };
  assert.ok(mutate((a) => { a.steps[0].run = 'true'; }).some((m) => m.includes('exactly the jq all-success check')));
  assert.ok(mutate((a) => { a.steps[0].run = ALL_RUN.replace('"success"', '"skipped"'); }).some((m) => m.includes('exactly the jq')));
  assert.ok(mutate((a) => { a.steps[0].if = 'false'; }).some((m) => m.includes("step must not have an 'if:'")));
  assert.ok(mutate((a) => { a.steps[0]['continue-on-error'] = true; }).some((m) => m.includes('continue-on-error')));
  assert.ok(mutate((a) => { a.steps[0].shell = 'bash'; }).some((m) => m.includes('disallowed keys: shell')));
  assert.ok(mutate((a) => { a.steps[0].env = { NEEDS: '{}' }; }).some((m) => m.includes('NEEDS')));
  assert.ok(mutate((a) => { a.steps.push({ run: 'true' }); }).some((m) => m.includes('exactly one step')));
  assert.ok(mutate((a) => { delete a.if; }).some((m) => m.includes('if: always()')));
  assert.ok(mutate((a) => { a['continue-on-error'] = true; }).some((m) => m.includes("job 'all' must not set continue-on-error")));
});

test('coverage: continue-on-error is rejected by presence, at step and job level, literal or expression', () => {
  const step = workflow();
  step.jobs.manifest.steps[1]['continue-on-error'] = '${{ true }}';
  assert.ok(cov(step).some((m) => m.includes("job 'manifest' gating step must not set continue-on-error")));
  for (const id of [...GATES, 'proof-leg', 'proof', 'all']) {
    for (const v of [true, '${{ true }}', false]) {
      const doc = workflow();
      doc.jobs[id]['continue-on-error'] = v;
      assert.ok(cov(doc).some((m) => m.includes(`job '${id}' must not set continue-on-error`)), `${id} ${v}`);
    }
  }
});

test('coverage: plants must declare exactly one distinct ciCommand per gate', () => {
  const missing = ciCmds();
  missing.typecheck = [];
  assert.ok(cov(workflow(), GATES, null, missing).some((m) => m.includes('gates/plants/typecheck: plants must declare exactly one')));
  const split = ciCmds();
  split.typecheck = ['cmd typecheck', 'cmd other'];
  assert.ok(cov(workflow(), GATES, null, split).some((m) => m.includes('found 2')));
});

test('the real ci.yml, plant directories and plant ciCommands satisfy coverage', async () => {
  const { coverageCheck } = await import('./lib.mjs');
  assert.deepEqual(await coverageCheck(ROOT, null), []);
});

test('no plant can override the command the proof runs', async () => {
  const { loadPlants, commandOf } = await import('./lib.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'gp-test-'));
  try {
    mkdirSync(join(dir, 'gates/plants/x'), { recursive: true });
    const file = join(dir, 'gates/plants/x/plant.json');
    writeFileSync(file, JSON.stringify({ gate: 'x', ciCommand: 'pnpm a', command: 'pnpm b', expectFailPattern: 't' }));
    assert.throws(() => loadPlants(dir, 'x'), /must not override command/);
    writeFileSync(file, JSON.stringify({ gate: 'x', command: 'pnpm b', expectFailPattern: 't' }));
    assert.throws(() => loadPlants(dir, 'x'), /needs ciCommand/);
    writeFileSync(file, JSON.stringify({ gate: 'x', ciCommand: 'pnpm a', expectFailPattern: 't' }));
    assert.equal(commandOf(loadPlants(dir, 'x')[0]), 'pnpm a');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the dormant visual plant keeps the gate command and its build, and has no job', () => {
  const doc = parse(readFileSync(join(ROOT, '.github/workflows/ci.yml'), 'utf8'));
  assert.equal(doc.jobs.visual, undefined);
  assert.ok(dormantGates(ROOT).includes('visual'));
  const plant = JSON.parse(readFileSync(join(ROOT, 'gates/plants/visual/plant.json'), 'utf8'));
  assert.equal(plant.command, undefined);
  assert.equal(plant.ciCommand, 'bash scripts/visual.sh -- --repeat-each=5');
  assert.equal(plant.prepare, 'pnpm storybook:build-only');
});

test('leg-mode entry points import only Node built-ins at top level', () => {
  for (const f of ['scripts/gate-proof.mjs', 'scripts/gate-proof/lib.mjs']) {
    const tops = [...readFileSync(join(ROOT, f), 'utf8').matchAll(/^import [^\n]*from '([^']+)'/gm)].map((m) => m[1]);
    for (const spec of tops) assert.ok(spec.startsWith('node:') || spec.startsWith('./'), `${f} imports ${spec}`);
  }
});

// --- anchored plant edits ---------------------------------------------------------------------------------------

test('an anchored plant edit replaces only the anchor and survives unrelated edits to the file', async () => {
  const { applyPlant, applyEdit } = await import('./lib.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'gp-test-'));
  try {
    const target = 'src/a.ts';
    mkdirSync(join(dir, 'src'), { recursive: true });
    const plant = { gate: 'x', overlays: [{ target, edits: [{ find: 'const v = 1;', replace: 'const v = 2;' }] }] };
    for (const body of ['const v = 1;\n', '// unrelated churn\nimport x from "y";\nconst v = 1;\nexport {};\n']) {
      writeFileSync(join(dir, target), body);
      const written = await applyPlant(dir, dir, plant);
      assert.deepEqual(written, [target]);
      assert.equal(readFileSync(join(dir, target), 'utf8'), body.replace('const v = 1;', 'const v = 2;'));
    }
    assert.equal(applyEdit('a b c', { find: 'b', replace: 'z' }, 't'), 'a z c');
    assert.throws(() => applyEdit('a b a', { find: 'a', replace: 'z' }, 't'), /ambiguous/);
    assert.throws(() => applyEdit('a b', { find: 'a', replace: 'a' }, 't'), /changes nothing/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a plant edit fails when its anchor is missing, and on malformed edits', async () => {
  const { applyPlant } = await import('./lib.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'gp-test-'));
  try {
    writeFileSync(join(dir, 'a.ts'), 'const w = 1;\n');
    await assert.rejects(
      applyPlant(dir, dir, { gate: 'x', overlays: [{ target: 'a.ts', edits: [{ find: 'const v = 1;', replace: 'q' }] }] }),
      /plant anchor not found in a\.ts/);
    await assert.rejects(
      applyPlant(dir, dir, { gate: 'x', overlays: [{ target: 'a.ts', edits: [{ find: '', replace: 'q' }] }] }), /needs string find/);
    await assert.rejects(
      applyPlant(dir, dir, { gate: 'x', overlays: [{ target: 'missing.ts', edits: [{ find: 'a', replace: 'b' }] }] }),
      /plant target missing/);
    assert.equal(readFileSync(join(dir, 'a.ts'), 'utf8'), 'const w = 1;\n');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('every committed edit-overlay anchor occurs exactly once in its target (all plant dirs)', () => {
  const dirs = readdirSync(join(ROOT, 'gates/plants'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  let checked = 0;
  for (const gate of dirs) {
    const plants = [JSON.parse(readFileSync(join(ROOT, 'gates/plants', gate, 'plant.json'), 'utf8'))].flat();
    for (const o of plants.flatMap((p) => p.overlays ?? []).filter((x) => x.edits)) {
      const text = readFileSync(join(ROOT, o.target), 'utf8');
      for (const e of o.edits) {
        assert.equal(text.split(e.find).length - 1, 1, `${gate}: anchor ${JSON.stringify(e.find)} in ${o.target}`);
        assert.notEqual(e.find, e.replace, gate);
        checked += 1;
      }
    }
  }
  assert.ok(checked >= 2, 'at least the unit-tests and visual edits are checked');
});

test('a failing clean run reports a sanitised output excerpt in the problems', async () => {
  const { runLeg } = await import('./lib.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'gp-test-'));
  try {
    mkdirSync(join(dir, 'gates/plants/x'), { recursive: true });
    const cmd = `sh -c 'echo clean-boom at ${HOME_DIR}someone/f.ts; exit 3'`;
    writeFileSync(join(dir, 'gates/plants/x/plant.json'), JSON.stringify({ gate: 'x', ciCommand: cmd, expectFailPattern: 'never-appears' }));
    const { problems } = await runLeg({ cwd: dir, gate: 'x', ctx: { cwd: dir, home: HOME_DIR + 'someone', user: '' } });
    const msg = problems.find((p) => p.startsWith('clean run exited 3'));
    assert.ok(msg, problems.join('|'));
    assert.ok(msg.includes('clean-boom at <home>/f.ts'), msg);
    assert.ok(!msg.includes(HOME_DIR), msg);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

/** A throwaway repository with one commit; git runs with the ambient GIT_* variables removed so it cannot touch another repository. */
function scratchRepo(files) {
  const dir = mkdtempSync(join(tmpdir(), 'gp-test-'));
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));
  const git = (...args) => {
    const r = spawnSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.invalid', '-c', 'commit.gpgsign=false', ...args], { cwd: dir, env, encoding: 'utf8' });
    assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  };
  git('init', '-q');
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  git('add', '--', ...Object.keys(files));
  git('commit', '-q', '-m', 'base');
  return dir;
}

test('restorePlant puts a tracked file back from HEAD and removes an untracked one', () => {
  const dir = scratchRepo({ 'tracked.ts': 'original\n' });
  try {
    writeFileSync(join(dir, 'tracked.ts'), 'planted\n');
    writeFileSync(join(dir, 'created.ts'), 'planted\n');
    restorePlant(dir, ['tracked.ts', 'created.ts']);
    assert.equal(readFileSync(join(dir, 'tracked.ts'), 'utf8'), 'original\n');
    assert.equal(existsSync(join(dir, 'created.ts')), false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('restorePlant treats the target literally: an untracked [a].ts is removed, the tracked a.ts it would glob-match is kept', () => {
  const dir = scratchRepo({ 'a.ts': 'original\n', '[b].ts': 'original\n' });
  try {
    writeFileSync(join(dir, '[a].ts'), 'planted\n');
    writeFileSync(join(dir, '[b].ts'), 'planted\n');
    restorePlant(dir, ['[a].ts', '[b].ts']);
    assert.equal(existsSync(join(dir, '[a].ts')), false, 'an untracked file whose name is a glob is removed');
    assert.equal(readFileSync(join(dir, 'a.ts'), 'utf8'), 'original\n');
    assert.equal(readFileSync(join(dir, '[b].ts'), 'utf8'), 'original\n', 'a tracked file with brackets in its name is restored');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('restorePlant throws and keeps the file when git cannot say whether it is tracked', () => {
  // Not a repository: `git ls-files` fails (exit 128), as it does in a container whose checkout belongs to another
  // user ("dubious ownership"). The old restore read that failure as "untracked" and deleted the tracked file.
  const dir = mkdtempSync(join(tmpdir(), 'gp-test-'));
  try {
    writeFileSync(join(dir, 'tracked.ts'), 'planted\n');
    assert.throws(() => restorePlant(dir, ['tracked.ts']), /cannot restore tracked\.ts/);
    assert.ok(existsSync(join(dir, 'tracked.ts')), 'the file must survive a git failure');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// --- plant-created directories ---------------------------------------------------------------------------------

const dirPlant = () => ({
  gate: 'x',
  overlays: [
    { target: 'ops/999-p/approvals.md', generator: "mkdir -p ops/999-p && printf 'a\\n' > ops/999-p/approvals.md" },
    { target: 'ops/999-p/contracts/x.md', generator: "mkdir -p ops/999-p/contracts && printf 'c\\n' > ops/999-p/contracts/x.md" },
    { target: 'ops/001-a/new.md', generator: "printf 'n\\n' > ops/001-a/new.md" },
  ],
});
const porcelain = (dir) => {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')));
  const r = spawnSync('git', ['status', '--porcelain'], { cwd: dir, env, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
};

test('restoring a plant removes the directories it created, deepest first, and keeps those that existed', async () => {
  const { applyPlant } = await import('./lib.mjs');
  const dir = scratchRepo({ 'ops/001-a/x.md': 'tracked\n' });
  try {
    const created = [];
    const written = await applyPlant(dir, dir, dirPlant(), created);
    assert.deepEqual(written, ['ops/999-p/approvals.md', 'ops/999-p/contracts/x.md', 'ops/001-a/new.md']);
    assert.deepEqual(created, ['ops/999-p', 'ops/999-p/contracts']);
    restorePlant(dir, written, created);
    assert.equal(existsSync(join(dir, 'ops/999-p')), false);
    assert.ok(existsSync(join(dir, 'ops/001-a/x.md')));
    assert.ok(existsSync(join(dir, 'ops')));
    assert.equal(porcelain(dir), '');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('restoring a plant keeps a created directory that is not empty, and the file in it', async () => {
  const { applyPlant } = await import('./lib.mjs');
  const dir = scratchRepo({ 'ops/001-a/x.md': 'tracked\n' });
  try {
    const created = [];
    const written = await applyPlant(dir, dir, dirPlant(), created);
    assert.deepEqual(created, ['ops/999-p', 'ops/999-p/contracts']);
    writeFileSync(join(dir, 'ops/999-p/keep.txt'), 'extra\n');
    restorePlant(dir, written, created);
    assert.equal(existsSync(join(dir, 'ops/999-p/contracts')), false);
    assert.equal(readFileSync(join(dir, 'ops/999-p/keep.txt'), 'utf8'), 'extra\n');
    assert.equal(existsSync(join(dir, 'ops/999-p/approvals.md')), false);
    assert.equal(porcelain(dir), '?? ops/999-p/\n');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ===============================================================================================================
// Mission 027 phase 1: per-run evidence, refusing stage (traced runner), identity checks, coverage of default shells.
// No test asserts a wall-clock bound: signals are ordered by marker files, and waits only bound a poll.
// ===============================================================================================================

const CLI = join(ROOT, 'scripts/gate-proof.mjs');
const TRACE_VARS = new Set(['PS4', 'BASH_XTRACEFD', 'BASH_ENV']);
/**
 * Scrub a spawned leg's environment (built from `...process.env`, so NODE_OPTIONS stays): no ambient GIT_* (the leg
 * must not touch another repository) and no trace variables, except those the test sets on purpose (`keep`).
 */
function scrubEnv(env, keep = {}) {
  for (const n of Object.keys(env)) if ((n.startsWith('GIT_') || TRACE_VARS.has(n)) && !(n in keep)) delete env[n];
  return env;
}
const CLEAN_KEYS = ['exit', 'id', 'ms', 'refusingStage', 'startMs', 'worker'];
const PLANT_KEYS = ['exit', 'expectFailPattern', 'id', 'matched', 'ms', 'refusingStage', 'startMs', 'worker'];

/**
 * Stage scripts s0.sh to s<n-1>.sh. Stage k refuses (prints refused-at-s<k>, exits 1) when the file planted-<k> exists.
 * s0.sh also appends its parent's command line to $CMDLINE and a listing of $TMPDIR to $LISTING, when they are set.
 */
function stageScripts(n) {
  const files = {};
  for (let k = 0; k < n; k += 1) {
    const probe = k === 0 ? [
      'if [ -n "$CMDLINE" ]; then cat /proc/$PPID/cmdline >> "$CMDLINE"; printf \'\\n\' >> "$CMDLINE"; fi',
      'if [ -n "$LISTING" ]; then ls -a "$TMPDIR" >> "$LISTING"; fi',
    ] : [];
    files[`s${k}.sh`] = [...probe, `if [ -f planted-${k} ]; then echo refused-at-s${k}; exit 1; fi`, `echo s${k} ok`, ''].join('\n');
  }
  return files;
}

/** A plant whose generator creates planted-<k>, so stage k of stageScripts refuses it. */
const flagPlant = (gate, ciCommand, k, expectFailPattern = `refused-at-s${k}`, extra = {}) => ({
  gate, ciCommand, expectFailPattern, overlays: [{ target: `planted-${k}`, generator: `touch planted-${k}` }], ...extra,
});

/** A committed fixture repository holding gates/plants/<gate>/plant.json and the given files. */
const fixtureGate = (gate, plants, files) => scratchRepo({ ...files, [`gates/plants/${gate}/plant.json`]: `${JSON.stringify(plants, null, 2)}\n` });

/** `gate-proof.mjs leg` run as a child process with the fixture as cwd; returns its streams and the fragment, if written. */
function legCli(cwd, gate, out, extra = {}) {
  const legEnv = { ...process.env, ...extra };
  scrubEnv(legEnv, extra);
  const r = spawnSync(process.execPath, [CLI, 'leg', '--gate', gate, '--out', out], { cwd, env: legEnv, encoding: 'utf8' });
  const file = join(out, `${gate}.json`);
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, fragment: existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null };
}

/** The same, with stdout and stderr written to one file, so the order of the two streams is kept. */
function legCliMerged(cwd, gate, out, extra = {}) {
  const log = join(out, 'merged.log');
  const fd = openSync(log, 'w');
  try {
    const legEnv = { ...process.env, ...extra };
    scrubEnv(legEnv, extra);
    const r = spawnSync(process.execPath, [CLI, 'leg', '--gate', gate, '--out', out], { cwd, env: legEnv, stdio: ['ignore', fd, fd] });
    return { status: r.status, text: readFileSync(log, 'utf8') };
  } finally {
    closeSync(fd);
  }
}

/** The fragment's runs, asserted to exist first (so a missing breakdown fails an assertion). */
function runsOf(fragment) {
  assert.ok(fragment, 'the leg wrote a fragment');
  assert.ok(Array.isArray(fragment.runs), `the fragment has a runs array: ${JSON.stringify(fragment)}`);
  return fragment.runs;
}

/** The contracts/leg-cli.md log line of one run record. */
function runLine(gate, ciCommand, r) {
  const stage = r.refusingStage === null ? '-' : String(r.refusingStage);
  const tail = `worker ${r.worker} start ${r.startMs} ms exit ${r.exit} ${r.ms} ms stage ${stage}`;
  if (r.id === 'clean') return `gate-proof: ${gate} run clean ${tail}`;
  const head = r.refusingStage === null ? ''
    : ` (${r.refusingStage === 'prepare' ? 'prepare' : ciCommand.split(' && ')[r.refusingStage].split(/\s+/).slice(0, 3).join(' ')})`;
  return `gate-proof: ${gate} run plant ${r.id} '${r.expectFailPattern}' ${tail}${head}`;
}

/** Split the lines /proc/<pid>/cmdline probes appended to a file into argument vectors. */
const cmdlines = (file) => readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => l.split('\0').slice(0, -1));

const gpTraceEntries = (dir) => readdirSync(dir).filter((n) => n.startsWith('gp-trace-'));

// --- per-run breakdown (T001) ---------------------------------------------------------------------------------

test('a leg records one run record per run, clean first then plants by id, with exactly the fields of its shape', () => {
  const ci = 'sh s0.sh && sh s1.sh && sh s2.sh';
  const dir = fixtureGate('hygiene', [0, 1, 2].map((k) => flagPlant('hygiene', ci, k)), stageScripts(3));
  const out = mkdtempSync(join(tmpdir(), 'gp-out-'));
  try {
    const r = legCli(dir, 'hygiene', out);
    assert.equal(r.status, 0, r.stderr);
    const runs = runsOf(r.fragment);
    assert.equal(r.fragment.jobs, 1);
    assert.deepEqual(runs.map((x) => x.id), ['clean', 0, 1, 2]);
    assert.deepEqual(Object.keys(runs[0]).sort(), CLEAN_KEYS);
    for (const p of runs.slice(1)) assert.deepEqual(Object.keys(p).sort(), PLANT_KEYS, JSON.stringify(p));
    assert.deepEqual(runs.map((x) => x.exit), [0, 1, 1, 1]);
    assert.deepEqual(runs.slice(1).map((x) => x.expectFailPattern), ['refused-at-s0', 'refused-at-s1', 'refused-at-s2']);
    assert.deepEqual(runs.slice(1).map((x) => x.matched), [true, true, true]);
    // refused at different stages: the last-started stage of each planted run
    assert.deepEqual(runs.map((x) => x.refusingStage), [null, 0, 1, 2]);
    for (const x of runs) {
      assert.equal(x.worker, 0);
      for (const k of ['ms', 'startMs']) assert.ok(Number.isInteger(x[k]) && x[k] >= 0, `${k} ${x[k]}`);
    }
    // one line per run, then the summary line, then the unchanged final line
    const f = r.fragment;
    const sum = runs.reduce((s, x) => s + x.ms, 0);
    assert.deepEqual(r.stdout.trimEnd().split('\n'), [
      ...runs.map((x) => runLine('hygiene', ci, x)),
      `gate-proof: hygiene runs 4, sum ${sum} ms, jobs 1, leg ${f.durationMs} ms`,
      `gate-proof: hygiene proven (clean 0, planted ${f.plantedExit}, ${f.durationMs} ms)`,
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});

test('a failing leg prints the lines of the runs that completed before its problems', () => {
  const ci = 'sh s0.sh && sh s1.sh';
  const dir = fixtureGate('hygiene', [flagPlant('hygiene', ci, 0), flagPlant('hygiene', ci, 1, 'never-printed')], stageScripts(2));
  const out = mkdtempSync(join(tmpdir(), 'gp-out-'));
  try {
    const { status, text } = legCliMerged(dir, 'hygiene', out);
    assert.equal(status, 1, text);
    const failedAt = text.indexOf("gate-proof: leg 'hygiene' failed:");
    assert.ok(failedAt >= 0, text);
    const lines = [
      /^gate-proof: hygiene run clean worker 0 start \d+ ms exit 0 \d+ ms stage -$/m,
      /^gate-proof: hygiene run plant 0 'refused-at-s0' worker 0 start \d+ ms exit 1 \d+ ms stage 0 \(sh s0\.sh\)$/m,
      /^gate-proof: hygiene run plant 1 'never-printed' worker 0 start \d+ ms exit 1 \d+ ms stage 1 \(sh s1\.sh\)$/m,
    ];
    for (const re of lines) {
      const m = re.exec(text);
      assert.ok(m, `${re} in:\n${text}`);
      assert.ok(m.index < failedAt, `${re} is printed before the problems:\n${text}`);
    }
    assert.ok(text.indexOf("planted run 1 'never-printed' not matched") > failedAt, text);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});

// --- refusing stage and the traced runner (T002) ----------------------------------------------------------------
// These pass whether the tests run as root or not: the trace settings travel through BASH_ENV, which bash reads
// whatever the uid (research.md R4). There is deliberately no uid skip.

test('traced gate: a failing prepare records "prepare" as the refusing stage, and prepare runs without xtrace', async () => {
  const ci = 'sh s0.sh && sh s1.sh';
  const prep = 'if [ -f planted-0 ]; then echo prep-refused; exit 4; fi\necho prep ok\n';
  const dir = fixtureGate('hygiene', [flagPlant('hygiene', ci, 0, 'prep-refused', { prepare: 'sh prep.sh' })], { ...stageScripts(2), 'prep.sh': prep });
  try {
    const { fragment, problems } = await runLeg({ cwd: dir, gate: 'hygiene', ctx: { cwd: dir, user: '' } });
    assert.deepEqual(problems, []);
    const runs = runsOf(fragment);
    assert.deepEqual(runs.map((x) => x.refusingStage), [null, 'prepare']);
    assert.equal(runs[1].exit, 4);
    assert.equal(runs[1].matched, true);
    assert.equal(runLine('hygiene', ci, runs[1]).endsWith('stage prepare (prepare)'), true);
    assert.ok(!fragment.excerpt.includes('+ echo') && !fragment.excerpt.includes('gate-proof-stage'), fragment.excerpt);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('traced gate: a planted run whose trace shows no stage fails the leg, naming the plant', async () => {
  // The first stage carries a trailing space, so its xtrace text never equals it: no stage 0, so no stage at all.
  const ci = 'sh s0.sh  && sh s1.sh';
  const dir = fixtureGate('hygiene', [flagPlant('hygiene', ci, 0)], stageScripts(2));
  try {
    const { problems } = await runLeg({ cwd: dir, gate: 'hygiene', ctx: { cwd: dir, user: '' } });
    assert.ok(problems.includes('no refusing stage in the trace of plant 0'), problems.join('\n'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('traced gate: a clean run that exits 0 with a stage missing from its trace fails the leg', async () => {
  // Stage 1 carries a trailing space: the clean run traces stages 0 and 2, so only stage 0 is in order.
  const ci = 'sh s0.sh && sh s1.sh  && sh s2.sh';
  const dir = fixtureGate('hygiene', [flagPlant('hygiene', ci, 0)], stageScripts(3));
  try {
    const { fragment, problems } = await runLeg({ cwd: dir, gate: 'hygiene', ctx: { cwd: dir, user: '' } });
    assert.equal(fragment.cleanExit, 0);
    assert.ok(problems.includes('clean run trace shows 1 of 3 stages'), problems.join('\n'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('traced gate: a hostile PS4, BASH_XTRACEFD and BASH_ENV in the parent environment change nothing', () => {
  const ci = 'sh s0.sh && sh s1.sh && sh s2.sh';
  const dir = fixtureGate('hygiene', [0, 1, 2].map((k) => flagPlant('hygiene', ci, k)), stageScripts(3));
  const out = mkdtempSync(join(tmpdir(), 'gp-out-'));
  try {
    const hostile = join(out, 'hostile-env.sh');
    writeFileSync(hostile, 'echo hostile-bash-env\nset +x\n');
    const r = legCli(dir, 'hygiene', out, { PS4: '+hostile-ps4+ ', BASH_XTRACEFD: '2', BASH_ENV: hostile });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(runsOf(r.fragment).map((x) => x.refusingStage), [null, 0, 1, 2]);
    for (const text of [r.stdout, r.stderr, r.fragment.excerpt]) assert.ok(!text.includes('hostile'), text);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});

test("traced gate: a stage's own `bash -c 'set -x; ...'` keeps its trace on its stderr and adds no marker line", async () => {
  const ci = "bash -c 'set -x; echo child' && sh s1.sh";
  const dir = fixtureGate('hygiene', [flagPlant('hygiene', ci, 1)], stageScripts(2));
  try {
    const { fragment, problems } = await runLeg({ cwd: dir, gate: 'hygiene', ctx: { cwd: dir, user: '' } });
    assert.deepEqual(problems, []);
    assert.deepEqual(runsOf(fragment).map((x) => x.refusingStage), [null, 1]);
    assert.ok(fragment.excerpt.includes('+ echo child'), fragment.excerpt);
    assert.ok(!fragment.excerpt.includes('gate-proof-stage'), fragment.excerpt);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('traced gate: the trace file exists during the leg and is gone after a proven and after a failing leg', () => {
  const ci = 'sh s0.sh && sh s1.sh';
  for (const pattern of ['refused-at-s1', 'never-printed']) {
    const dir = fixtureGate('hygiene', [flagPlant('hygiene', ci, 1, pattern)], stageScripts(2));
    const out = mkdtempSync(join(tmpdir(), 'gp-out-'));
    try {
      const owned = join(out, 'tmp');
      mkdirSync(owned);
      const listing = join(out, 'listing.txt');
      const r = legCli(dir, 'hygiene', out, { TMPDIR: owned, LISTING: listing });
      assert.equal(r.status, pattern === 'never-printed' ? 1 : 0, r.stderr);
      const seen = new Set(readFileSync(listing, 'utf8').split('\n').filter((n) => n.startsWith('gp-trace-')));
      assert.equal(seen.size, 1, `one trace directory during the leg (${pattern}): ${[...seen].join(', ')}`);
      assert.deepEqual(gpTraceEntries(owned), [], pattern);
    } finally {
      rmSync(dir, { recursive: true, force: true });
      rmSync(out, { recursive: true, force: true });
    }
  }
});

/** pgrp and state of a live pid from /proc/<pid>/stat, or null when it is gone. */
function procStat(pid) {
  try {
    const text = readFileSync(`/proc/${pid}/stat`, 'utf8');
    const fields = text.slice(text.lastIndexOf(')') + 2).split(' ');
    return { state: fields[0], pgrp: Number(fields[2]) };
  } catch {
    return null;
  }
}
/** Whether any process of the group is still alive (a zombie awaiting its reaper does not count). */
function groupAlive(pgid) {
  return readdirSync('/proc').filter((n) => /^\d+$/.test(n)).some((n) => {
    const st = procStat(n);
    return st !== null && st.pgrp === pgid && st.state !== 'Z';
  });
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
/** Poll until `cond()` holds or the bound passes (the bound only stops a broken run; nothing asserts on time). */
async function until(cond, bound = 60000) {
  for (let waited = 0; waited < bound; waited += 50) {
    if (cond()) return true;
    await pause(50);
  }
  return cond();
}

for (const sig of ['SIGINT', 'SIGTERM']) {
  test(`traced gate: ${sig} stops the run's process group and removes the trace file`, async () => {
    const hang = [
      'if [ -f planted-0 ]; then',
      '  ls -a "$TMPDIR" > "$MARK.ls"',
      '  echo $$ > "$MARK.tmp" && mv "$MARK.tmp" "$MARK"',
      '  sleep 600',
      'fi',
      '',
    ].join('\n');
    const ci = 'sh s1.sh && sh hang.sh';
    const plant = { gate: 'hygiene', ciCommand: ci, expectFailPattern: 'never-printed', overlays: [{ target: 'planted-0', generator: 'touch planted-0' }] };
    const dir = fixtureGate('hygiene', [plant], { ...stageScripts(2), 'hang.sh': hang });
    const out = mkdtempSync(join(tmpdir(), 'gp-out-'));
    const owned = join(out, 'tmp');
    mkdirSync(owned);
    const mark = join(out, 'started');
    const self = procStat(process.pid).pgrp;
    const extra = { TMPDIR: owned, MARK: mark };
    const legEnv = { ...process.env, ...extra };
    scrubEnv(legEnv, extra);
    const leg = spawn(process.execPath, [CLI, 'leg', '--gate', 'hygiene', '--out', join(out, 'frag')], {
      cwd: dir, env: legEnv, stdio: 'ignore', detached: true,
    });
    const exited = new Promise((r) => leg.on('exit', r));
    let pgid = null;
    try {
      assert.ok(await until(() => existsSync(mark)), 'the planted run started');
      const st = procStat(Number(readFileSync(mark, 'utf8').trim()));
      assert.ok(st, 'the planted command is running');
      pgid = st.pgrp;
      assert.notEqual(pgid, self, "the run has a process group of its own, not the test's");
      const listed = readFileSync(`${mark}.ls`, 'utf8').split('\n').filter((n) => n.startsWith('gp-trace-'));
      assert.equal(listed.length, 1, 'the trace directory exists while the run runs');
      process.kill(leg.pid, sig);
      await exited;
      assert.ok(await until(() => !groupAlive(pgid)), `no process of group ${pgid} is left after ${sig}`);
      assert.deepEqual(gpTraceEntries(owned), []);
    } finally {
      for (const g of [pgid, leg.pid]) {
        if (g && g !== self) {
          try {
            process.kill(-g, 'SIGKILL');
          } catch { /* already gone */ }
        }
      }
      rmSync(dir, { recursive: true, force: true });
      rmSync(out, { recursive: true, force: true });
    }
  });
}

// --- untraced gates, the in-place path and the command bytes (T003) -----------------------------------------

test('an untraced gate runs ciCommand byte for byte through sh -c and records no refusing stage', () => {
  assert.ok(lib.STAGE_TRACED_GATES instanceof Set, 'lib exports STAGE_TRACED_GATES');
  assert.equal(lib.STAGE_TRACED_GATES.has('x'), false);
  const ci = `sh s0.sh && sh s1.sh 'two  spaces' "q"`;
  const dir = fixtureGate('x', [flagPlant('x', ci, 0), flagPlant('x', ci, 1)], stageScripts(2));
  const out = mkdtempSync(join(tmpdir(), 'gp-out-'));
  try {
    const cmd = join(out, 'cmdline');
    const r = legCli(dir, 'x', out, { CMDLINE: cmd });
    assert.equal(r.status, 0, r.stderr);
    const runs = runsOf(r.fragment);
    assert.deepEqual(runs.map((x) => x.refusingStage), [null, null, null]);
    assert.ok(r.stdout.includes("gate-proof: x run plant 1 'refused-at-s1' worker 0 start "), r.stdout);
    assert.match(r.stdout, /^gate-proof: x run plant 1 'refused-at-s1' worker 0 start \d+ ms exit 1 \d+ ms stage -$/m);
    // the clean run and both planted runs reach s0.sh, whose parent is the runner
    assert.deepEqual(cmdlines(cmd), [['sh', '-c', ci], ['sh', '-c', ci], ['sh', '-c', ci]]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});

test('a traced gate runs ciCommand byte for byte through bash -c, while prepare and generators keep sh -c without trace settings', () => {
  assert.ok(lib.STAGE_TRACED_GATES instanceof Set && lib.STAGE_TRACED_GATES.has('hygiene'), 'hygiene is stage-traced');
  const ci = 'sh s0.sh && sh s1.sh';
  // prepare and the generator record their parent's command line and whether a BASH_ENV reached them
  const aux = 'printf "%s\\n" "${BASH_ENV:-no-bash-env}" >> "$CMDLINE.env"\ncat /proc/$PPID/cmdline >> "$CMDLINE.aux"\nprintf \'\\n\' >> "$CMDLINE.aux"\n';
  // Two-command lists, so no shell replaces itself with aux.sh (exec of a last simple command) and hides the runner.
  const plant = { gate: 'hygiene', ciCommand: ci, expectFailPattern: 'refused-at-s1', prepare: 'sh aux.sh && true', overlays: [{ target: 'planted-1', generator: 'sh aux.sh && touch planted-1' }] };
  const dir = fixtureGate('hygiene', [plant], { ...stageScripts(2), 'aux.sh': aux });
  const out = mkdtempSync(join(tmpdir(), 'gp-out-'));
  try {
    const cmd = join(out, 'cmdline');
    const r = legCli(dir, 'hygiene', out, { CMDLINE: cmd });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(runsOf(r.fragment).map((x) => x.refusingStage), [null, 1]);
    // the traced runner is /bin/bash, never a PATH lookup (phase 2 round 2, OP-01)
    assert.deepEqual(cmdlines(cmd), [['/bin/bash', '-c', ci], ['/bin/bash', '-c', ci]]);
    // clean run's prepare, the generator, the planted run's prepare
    assert.deepEqual(cmdlines(`${cmd}.aux`), [['sh', '-c', 'sh aux.sh && true'], ['sh', '-c', 'sh aux.sh && touch planted-1'], ['sh', '-c', 'sh aux.sh && true']]);
    assert.deepEqual(readFileSync(`${cmd}.env`, 'utf8').trim().split('\n'), ['no-bash-env', 'no-bash-env', 'no-bash-env']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});

// --- the traced runner is /bin/bash, and needs bash 4.1 or later there (phase 2 round 2, OP-01 and OP-02) ---------

/** The absolute path of a command found on the test's own PATH. */
const which = (name) => {
  const r = spawnSync('sh', ['-c', `command -v ${name}`], { encoding: 'utf8' });
  assert.equal(r.status, 0, `${name} is on the test's PATH`);
  return r.stdout.trim();
};

test('traced gate: a traced leg whose PATH holds no bash still runs, with ciCommand seeing that PATH (OP-01)', () => {
  const ci = 'sh s0.sh && sh s1.sh';
  const dir = fixtureGate('hygiene', [flagPlant('hygiene', ci, 1)], stageScripts(2));
  const out = mkdtempSync(join(tmpdir(), 'gp-out-'));
  try {
    // a PATH of only sh, touch and git: no bash by any name the runner could look up
    const bin = join(out, 'bin');
    mkdirSync(bin);
    for (const name of ['sh', 'touch', 'git']) symlinkSync(which(name), join(bin, name));
    const r = legCli(dir, 'hygiene', out, { PATH: bin });
    assert.equal(r.status, 0, `${r.stdout}\n${r.stderr}`);
    assert.deepEqual(runsOf(r.fragment).map((x) => [x.id, x.exit, x.refusingStage]), [['clean', 0, null], [0, 1, 1]]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});

test('traced gate: the leg probes the version of /bin/bash itself', () => {
  assert.equal(typeof lib.probeBashVersion, 'function', 'lib exports probeBashVersion');
  const r = spawnSync('/bin/bash', ['-c', 'echo "${BASH_VERSINFO[0]}.${BASH_VERSINFO[1]}"'], { encoding: 'utf8' });
  assert.equal(lib.probeBashVersion(), r.stdout.trim());
  assert.match(lib.probeBashVersion(), /^\d+\.\d+$/);
});

for (const found of ['3.2', '4.0', '2.05']) {
  test(`traced gate: a /bin/bash of version ${found} refuses the leg, naming the cause, before any run starts (OP-02)`, async () => {
    // stage 0 leaves a marker file, so any run that started would show
    const ci = 'touch started && sh s0.sh';
    const dir = fixtureGate('hygiene', [flagPlant('hygiene', ci, 0)], stageScripts(1));
    try {
      const seen = [];
      const { fragment, problems } = await runLeg({ cwd: dir, gate: 'hygiene', ctx: { cwd: dir, user: '' }, onRun: (x) => seen.push(x), probeBash: () => found });
      assert.deepEqual(problems, [`stage tracing needs bash 4.1 or later at /bin/bash (found ${found})`]);
      assert.equal(fragment, null);
      assert.deepEqual(seen, []);
      assert.equal(existsSync(join(dir, 'started')), false, 'no run started');
      assert.equal(existsSync(join(dir, 'planted-0')), false, 'no plant applied');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

test('traced gate: a /bin/bash whose version cannot be read refuses the leg before any run starts (OP-02)', async () => {
  const ci = 'touch started && sh s0.sh';
  const dir = fixtureGate('hygiene', [flagPlant('hygiene', ci, 0)], stageScripts(1));
  try {
    const { fragment, problems } = await runLeg({ cwd: dir, gate: 'hygiene', ctx: { cwd: dir, user: '' }, probeBash: () => null });
    assert.deepEqual(problems, ['stage tracing needs bash 4.1 or later at /bin/bash (found none)']);
    assert.equal(fragment, null);
    assert.equal(existsSync(join(dir, 'started')), false, 'no run started');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

for (const found of ['4.1', '5.2', '10.0']) {
  test(`traced gate: a /bin/bash of version ${found} runs the leg (OP-02)`, async () => {
    const ci = 'sh s0.sh && sh s1.sh';
    const dir = fixtureGate('hygiene', [flagPlant('hygiene', ci, 1)], stageScripts(2));
    try {
      let probed = 0;
      const { fragment, problems } = await runLeg({ cwd: dir, gate: 'hygiene', ctx: { cwd: dir, user: '' }, probeBash: () => { probed += 1; return found; } });
      assert.deepEqual(problems, []);
      assert.equal(probed, 1, 'probed once per leg');
      assert.deepEqual(runsOf(fragment).map((x) => x.refusingStage), [null, 1]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
}

test('an untraced gate never probes /bin/bash (OP-02)', async () => {
  const plants = [{ gate: 'x', ciCommand: 'sh gate.sh', expectFailPattern: 'refused', overlays: [{ target: 'planted', generator: 'touch planted' }] }];
  const dir = fixtureGate('x', plants, { 'gate.sh': 'if [ -f planted ]; then echo refused; exit 1; fi\n' });
  try {
    const { problems } = await runLeg({ cwd: dir, gate: 'x', ctx: { cwd: dir, user: '' }, probeBash: () => { throw new Error('probed'); } });
    assert.deepEqual(problems, []);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('without --jobs the leg runs the same plants in plant.json order, in place in the checkout, with the same exits and matches', () => {
  const gate = [
    'pwd >> "$LOG"',
    'for k in 0 1 2; do',
    '  if [ -f planted-$k ]; then echo "plant $k" >> "$LOG"; echo "refused-$k"; exit $((3 + k)); fi',
    'done',
    'echo clean >> "$LOG"',
    '',
  ].join('\n');
  const plants = [0, 1, 2].map((k) => ({ gate: 'x', ciCommand: 'sh gate.sh', expectFailPattern: `refused-${k}`, overlays: [{ target: `planted-${k}`, generator: `touch planted-${k}` }] }));
  const dir = fixtureGate('x', plants, { 'gate.sh': gate });
  const out = mkdtempSync(join(tmpdir(), 'gp-out-'));
  try {
    const log = join(out, 'log');
    const r = legCli(dir, 'x', out, { LOG: log });
    assert.equal(r.status, 0, r.stderr);
    const runs = runsOf(r.fragment);
    assert.equal(r.fragment.jobs, 1);
    assert.deepEqual(runs.map((x) => [x.id, x.exit, x.matched ?? null, x.worker]), [['clean', 0, null, 0], [0, 3, true, 0], [1, 4, true, 0], [2, 5, true, 0]]);
    assert.equal(r.fragment.plantedExit, 3);
    assert.equal(r.fragment.patternMatched, true);
    const here = realpathSync(dir);
    const lines = readFileSync(log, 'utf8').trim().split('\n');
    assert.deepEqual(lines, [here, 'clean', here, 'plant 0', here, 'plant 1', here, 'plant 2']);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});

// --- identity checks in the leg and in assemble, PROOF.md (T004) -----------------------------------------------

// Two stages, so the refusing stage 1 of the traced cases below is in range (phase 2, R1-02).
const idPlants = [0, 1, 2].map((k) => ({ gate: 'x', ciCommand: 'c0 && c1', expectFailPattern: `p${k}` }));

test('run checks name a missing, duplicated or unknown run, a wrong pattern, an exit 0 and an unmatched run', () => {
  assert.equal(typeof lib.runProblems, 'function', 'lib exports runProblems (shared by runLeg and assemble)');
  const check = (runs, traced = false) => lib.runProblems({ runs, jobs: 1, plants: idPlants, traced });
  const edit = (fn) => {
    const runs = validRuns(idPlants);
    fn(runs);
    return runs;
  };
  assert.deepEqual(check(validRuns(idPlants)), []);
  assert.deepEqual(check(edit((r) => r.splice(2, 1))), ["run missing for plant 1 'p1'"]);
  assert.deepEqual(check(edit((r) => r.push({ ...r[2] }))), ["run duplicated for plant 1 'p1'"]);
  assert.deepEqual(check(edit((r) => r.push({ ...r[2], id: 7 }))), ['unknown run 7']);
  assert.deepEqual(check(edit((r) => { r[2].expectFailPattern = 'other'; })), ["run 1 expectFailPattern 'other' differs from plant 'p1'"]);
  assert.deepEqual(check(edit((r) => { r[2].exit = 0; })), ["planted run 1 'p1' exited 0"]);
  assert.deepEqual(check(edit((r) => { r[2].matched = false; })), ["planted run 1 'p1' not matched"]);
  assert.deepEqual(check(edit((r) => r.push({ ...r[0] }))), ['expected exactly one clean run, got 2']);
  // as many runs as plants, but one twice and another skipped: both are named (spec US3 AS4)
  const swapped = check(edit((r) => { r[3] = { ...r[2] }; }));
  assert.ok(swapped.includes("run duplicated for plant 1 'p1'") && swapped.includes("run missing for plant 2 'p2'"), swapped.join('|'));
  // a stage-traced gate's planted run must name its refusing stage
  assert.deepEqual(check(validRuns(idPlants), true), ['no refusing stage in the trace of plant 0', 'no refusing stage in the trace of plant 1', 'no refusing stage in the trace of plant 2']);
  assert.deepEqual(check(validRuns(idPlants, 1), true), []);
});

test('assemble applies the run checks against the real plants, prefixed with the gate', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gp-test-'));
  try {
    const p1 = realPlants('hygiene')[1].expectFailPattern;
    const cases = [
      [(r) => r.splice(2, 1), `hygiene: run missing for plant 1 '${p1}'`],
      [(r) => r.push({ ...r[2] }), `hygiene: run duplicated for plant 1 '${p1}'`],
      [(r) => r.push({ ...r[2], id: 999 }), 'hygiene: unknown run 999'],
      [(r) => { r[2].expectFailPattern = 'other'; }, `hygiene: run 1 expectFailPattern 'other' differs from plant '${p1}'`],
      [(r) => { r[2].exit = 0; }, `hygiene: planted run 1 '${p1}' exited 0`],
      [(r) => { r[2].matched = false; }, `hygiene: planted run 1 '${p1}' not matched`],
      [(r) => { r[1].refusingStage = null; }, 'hygiene: no refusing stage in the trace of plant 0'],
    ];
    for (const [i, [fn, want]] of cases.entries()) {
      writeFragments(join(dir, `c${i}`), (g) => {
        if (g !== 'hygiene') return {};
        const runs = validRuns(realPlants(g), 1);
        fn(runs);
        return { runs };
      });
      const res = await assemble({ root: ROOT, fragmentsDir: join(dir, `c${i}`), outDir: join(dir, `o${i}`), snapshotOf: 'head' });
      assert.equal(res.ok, false, want);
      assert.ok(res.problems.includes(want), `${want}\nin:\n${res.problems.join('\n')}`);
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('assemble accepts a fragment with runs and jobs, and refuses one without runs, without jobs or with an unknown run key', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gp-test-'));
  try {
    const from = (name, mutate) => {
      writeFragments(join(dir, name), mutate);
      return assemble({ root: ROOT, fragmentsDir: join(dir, name), outDir: join(dir, `out-${name}`), snapshotOf: 'head' });
    };
    const ok = await from('ok');
    assert.deepEqual(ok.problems, []);
    assert.equal(ok.record.gates.every((g) => Array.isArray(g.runs) && g.jobs === 1), true);
    const noRuns = await from('no-runs', (g) => (g === 'eslint' ? { runs: undefined } : {}));
    assert.equal(noRuns.ok, false);
    assert.ok(noRuns.problems.some((p) => p.includes('runs')), noRuns.problems.join('\n'));
    const noJobs = await from('no-jobs', (g) => (g === 'eslint' ? { jobs: undefined } : {}));
    assert.equal(noJobs.ok, false);
    assert.ok(noJobs.problems.some((p) => p.includes('jobs')), noJobs.problems.join('\n'));
    const surplus = await from('surplus', (g) => {
      if (g !== 'eslint') return {};
      const runs = validRuns(realPlants(g));
      runs[1].surplus = 1;
      return { runs };
    });
    assert.equal(surplus.ok, false);
    assert.ok(surplus.problems.some((p) => p.includes("'surplus'")), surplus.problems.join('\n'));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('PROOF.md shows each gate\'s slowest run, labelled as contended wall time only when jobs > 1', () => {
  const run = (id, ms) => (id === 'clean'
    ? { id, exit: 0, ms, startMs: 0, worker: 0, refusingStage: null }
    : { id, expectFailPattern: `p${id}`, exit: 1, ms, startMs: 0, worker: 0, refusingStage: null, matched: true });
  const gate = (g, jobs, runs) => ({ gate: g, cleanExit: 0, plantedExit: 1, patternMatched: true, tokenAbsentFromCleanOutput: true, durationMs: 9999, excerpt: 'ok', jobs, runs });
  const md = renderProofMd({
    verdict: 'pass', commit: 'a'.repeat(40), snapshotOf: 'head', image: 'img', generatedAt: '2026-12-28T00:00:00Z',
    gates: [gate('eslint', 1, [run('clean', 100), run(0, 900), run(1, 300)]), gate('hygiene', 4, [run('clean', 2000), run(0, 50)])],
  });
  const row = (g) => md.split('\n').find((l) => l.startsWith(`| ${g} |`)) ?? '';
  assert.ok(row('eslint').includes('plant 0 (900 ms)'), md);
  assert.ok(!row('eslint').includes('contended'), md);
  assert.ok(row('hygiene').includes('clean (2000 ms, contended wall time)'), md);
});

// --- coverage: no default shell or container under a gating step (T005, plan D10) -----------------------------

test('coverage refuses a workflow or gate-job default shell or working directory and a gate-job container', () => {
  const realDoc = () => parse(readFileSync(join(ROOT, '.github/workflows/ci.yml'), 'utf8'));
  const dirs = activePlantDirs(ROOT);
  const ciCommands = Object.fromEntries(dirs.map((g) => [g, loadPlants(ROOT, g).map((p) => p.ciCommand)]));
  const covOf = (doc) => coverageProblems({ doc, plantDirs: dirs, ciCommands });
  assert.deepEqual(covOf(realDoc()), []);
  const mutated = (fn) => {
    const doc = realDoc();
    fn(doc);
    return covOf(doc);
  };
  for (const key of ['shell', 'working-directory']) {
    const wf = mutated((d) => { d.defaults = { run: { [key]: 'x' } }; });
    assert.ok(wf.some((m) => m.startsWith('workflow') && m.includes(`defaults.run.${key}`)), `workflow ${key}: ${wf.join('|')}`);
    for (const job of ['hygiene', 'rust']) {
      const jp = mutated((d) => { d.jobs[job].defaults = { run: { [key]: 'x' } }; });
      assert.ok(jp.some((m) => m.includes(`job '${job}'`) && m.includes(`defaults.run.${key}`)), `${job} ${key}: ${jp.join('|')}`);
    }
  }
  for (const job of ['hygiene', 'rust']) {
    const c = mutated((d) => { d.jobs[job].container = 'node:22'; });
    assert.ok(c.some((m) => m.includes(`job '${job}'`) && m.includes('container')), `${job} container: ${c.join('|')}`);
  }
});

// ===============================================================================================================
// Phase 2: the worktree pool, the deadline, the leg options and the ci.yml wiring (plan D1, D2, D4, D5, D6, D9)
// No test asserts a wall-clock bound: overlap and order are shown by marker files, and waits only bound a poll.
// ===============================================================================================================

// --- phase 1 review notes carried into phase 2 (R1-02, R1-04) --------------------------------------------------

test('run checks refuse a traced planted run whose refusing stage is past the last stage (R1-02)', () => {
  assert.equal(typeof lib.runProblems, 'function', 'lib exports runProblems');
  const plants = [0, 1].map((k) => ({ gate: 'x', ciCommand: 'a && b', expectFailPattern: `p${k}` }));
  const check = (stage) => lib.runProblems({ runs: validRuns(plants, stage), jobs: 1, plants, traced: true });
  assert.deepEqual(check(1), []);
  assert.deepEqual(check('prepare'), []);
  assert.deepEqual(check(2), ['refusing stage 2 of plant 0 is out of range (2 stages)', 'refusing stage 2 of plant 1 is out of range (2 stages)']);
  assert.deepEqual(check(99), ['refusing stage 99 of plant 0 is out of range (2 stages)', 'refusing stage 99 of plant 1 is out of range (2 stages)']);
});

test('assemble refuses a hygiene planted run whose refusing stage is past the last stage (R1-02)', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gp-test-'));
  try {
    const stages = realPlants('hygiene')[0].ciCommand.split(' && ').length;
    writeFragments(join(dir, 'frag'), (g) => {
      if (g !== 'hygiene') return {};
      const runs = validRuns(realPlants(g), 1);
      runs[1].refusingStage = stages;
      return { runs };
    });
    const res = await assemble({ root: ROOT, fragmentsDir: join(dir, 'frag'), outDir: join(dir, 'out'), snapshotOf: 'head' });
    assert.equal(res.ok, false);
    const want = `hygiene: refusing stage ${stages} of plant 0 is out of range (${stages} stages)`;
    assert.ok(res.problems.includes(want), `${want}\nin:\n${res.problems.join('\n')}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a planted run that exits 0 or does not match is reported once, in the contract wording only (R1-04)', async () => {
  const ci = 'sh s0.sh && sh s1.sh';
  const plants = [
    flagPlant('hygiene', ci, 1, 'never-printed'),
    { gate: 'hygiene', ciCommand: ci, expectFailPattern: 'exits-zero', overlays: [{ target: 'other-flag', generator: 'touch other-flag' }] },
  ];
  const dir = fixtureGate('hygiene', plants, stageScripts(2));
  try {
    const { problems } = await runLeg({ cwd: dir, gate: 'hygiene', ctx: { cwd: dir, user: '' } });
    assert.deepEqual(problems.filter((p) => p.includes('never-printed')), ["planted run 0 'never-printed' not matched"]);
    assert.deepEqual(problems.filter((p) => p.includes('exits-zero')), ["planted run 1 'exits-zero' exited 0", "planted run 1 'exits-zero' not matched"]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// --- the worktree pool (T014) ----------------------------------------------------------------------------------

const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The pool fixture's one-stage gate. It names the plants applied in its tree (flag-<k>.txt holding `planted`), logs
 * `start <id> <pwd>` to $LOG, and holds a directory in $RUN while it runs, logging how many are held. The first
 * commands wait, bounded, until $N are held at once (so a pool of N shows N overlapping), and plant 0 waits, bounded,
 * when $LATE0 is set, until the leg has restored plant 1's flag in plant 1's worktree (named in $RUN.dir-1). The leg
 * restores a plant only after it has recorded and printed that plant's run, so plant 1's run line always comes before
 * plant 0's, with no race against plant 1's exit (plan D9). Optional probes: $LISTING gets a
 * listing of $TMPDIR, $STRAY names the plant that leaves an untracked file behind, $SHOWPATHS prints the working
 * directory and the trace directory, $FAILCLEAN makes the clean run fail after printing the pool worktree paths.
 */
const POOL_GATE = [
  'ids=""',
  'for f in flag-*.txt; do if grep -qx planted "$f"; then k=${f#flag-}; ids="$ids${ids:+,}${k%.txt}"; fi; done',
  'id=${ids:-clean}',
  'echo "start $id $(pwd)" >> "$LOG"',
  'if [ -n "$LISTING" ]; then ls -a "$TMPDIR" >> "$LISTING"; fi',
  'mkdir "$RUN/$$"',
  'echo "count $(ls "$RUN" | wc -l)" >> "$LOG"',
  'if [ ! -e "$RUN.open" ]; then',
  '  i=0',
  '  while [ "$(ls "$RUN" | wc -l)" -lt "$N" ] && [ ! -e "$RUN.open" ] && [ "$i" -lt 600 ]; do sleep 0.05; i=$((i+1)); done',
  '  touch "$RUN.open"',
  'fi',
  'echo "count $(ls "$RUN" | wc -l)" >> "$LOG"',
  'if [ "$id" = 0 ] && [ -n "$LATE0" ]; then',
  '  i=0',
  '  while { [ ! -s "$RUN.dir-1" ] || grep -qx planted "$(cat "$RUN.dir-1")/flag-1.txt"; } && [ "$i" -lt 600 ]; do sleep 0.05; i=$((i+1)); done',
  'fi',
  'rmdir "$RUN/$$"',
  'if [ "$id" = 1 ]; then pwd > "$RUN.dir-1.tmp"; mv "$RUN.dir-1.tmp" "$RUN.dir-1"; fi',
  'if [ -n "$STRAY" ] && [ "$id" = "$STRAY" ]; then touch stray.txt; fi',
  'if [ -n "$SHOWPATHS" ]; then pwd; ls -d "$TMPDIR"/gp-trace-*; fi',
  'if [ "$id" = clean ] && [ -n "$FAILCLEAN" ]; then pwd; ls -d "$PWD"/proof-output/worktrees/gp-pool-*/w*; ls -d "$TMPDIR"/gp-trace-*; exit 3; fi',
  'if [ "$id" != clean ]; then echo "refused-$id"; exit 1; fi',
  'echo clean ok',
  '',
].join('\n');

/** Plant k of the pool fixture: an anchored edit of flag-<k>.txt (synchronous), refused as refused-<k>. */
const poolPlant = (k) => ({
  gate: 'hygiene', ciCommand: 'sh gate.sh', expectFailPattern: `refused-${k}`,
  overlays: [{ target: `flag-${k}.txt`, edits: [{ find: 'none', replace: 'planted' }] }],
});

/** A committed hygiene fixture of k pool plants; proof-output/ is ignored, as in the repository. */
function poolFixture(k, files = {}) {
  const all = { '.gitignore': 'proof-output/\n', 'gate.sh': POOL_GATE, ...files };
  for (let i = 0; i < k; i += 1) all[`flag-${i}.txt`] = 'none\n';
  return fixtureGate('hygiene', Array.from({ length: k }, (_, i) => poolPlant(i)), all);
}

/** `gate-proof.mjs leg --gate <gate> <args> --out <out>` as a child process with the fixture as cwd. */
function legArgs(cwd, gate, out, args, extra = {}) {
  const legEnv = { ...process.env, ...extra };
  scrubEnv(legEnv, extra);
  const r = spawnSync(process.execPath, [CLI, 'leg', '--gate', gate, ...args, '--out', out], { cwd, env: legEnv, encoding: 'utf8' });
  const file = join(out, `${gate}.json`);
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, fragment: existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null };
}

/** Pool base directories left under the fixture's proof-output/worktrees. */
const poolBases = (dir) => {
  const parent = join(dir, 'proof-output', 'worktrees');
  return existsSync(parent) ? readdirSync(parent).filter((n) => n.startsWith('gp-pool-')) : [];
};
/** The worktrees git knows for the fixture (the checkout itself is the first). */
const worktreesOf = (dir) => spawnSync('git', ['worktree', 'list', '--porcelain'], { cwd: dir, encoding: 'utf8' }).stdout
  .split('\n').filter((l) => l.startsWith('worktree '));
const statusOf = (dir) => spawnSync('git', ['status', '--porcelain'], { cwd: dir, encoding: 'utf8' }).stdout.trim();

/** Assert the leg left the fixture as it found it: no pool base, only the checkout as worktree, a clean status. */
function assertPoolGone(dir, what) {
  assert.deepEqual(poolBases(dir), [], `${what}: no pool base is left`);
  assert.equal(worktreesOf(dir).length, 1, `${what}: only the checkout is a worktree:\n${worktreesOf(dir).join('\n')}`);
  assert.equal(statusOf(dir), '', `${what}: the checkout is clean`);
}

/** Per-test scratch: an out dir with run/ (the overlap counter) and the env the pool gate reads. */
function poolScratch(n, extra = {}) {
  const out = mkdtempSync(join(tmpdir(), 'gp-out-'));
  const run = join(out, 'run');
  mkdirSync(run);
  const log = join(out, 'log');
  return { out, log, env: { LOG: log, RUN: run, N: String(n), ...extra } };
}
const logLines = (log) => (existsSync(log) ? readFileSync(log, 'utf8').split('\n').filter(Boolean) : []);

test('pool: every plant runs once, alone, in its worker\'s worktree; the clean run first on worker 0 in the checkout; at most N at once; runs sorted', () => {
  const N = 3;
  const dir = poolFixture(5);
  const { out, log, env } = poolScratch(N, { LATE0: '1' });
  try {
    const r = legArgs(dir, 'hygiene', join(out, 'frag'), ['--jobs', String(N)], env);
    assert.equal(r.status, 0, r.stderr);
    const runs = runsOf(r.fragment);
    assert.equal(r.fragment.jobs, N);
    // keyed by identity and in data-model.md order, although plant 0 finished after plant 1
    assert.deepEqual(runs.map((x) => x.id), ['clean', 0, 1, 2, 3, 4]);
    assert.deepEqual(runs.map((x) => x.exit), [0, 1, 1, 1, 1, 1]);
    assert.deepEqual(runs.slice(1).map((x) => [x.expectFailPattern, x.matched]), [0, 1, 2, 3, 4].map((k) => [`refused-${k}`, true]));
    assert.deepEqual(runs.map((x) => x.refusingStage), [null, 0, 0, 0, 0, 0]);
    assert.deepEqual(Object.keys(runs[0]).sort(), CLEAN_KEYS);
    for (const p of runs.slice(1)) assert.deepEqual(Object.keys(p).sort(), PLANT_KEYS);
    // each run once, each planted run sees exactly its own plant
    const here = realpathSync(dir);
    const starts = logLines(log).filter((l) => l.startsWith('start ')).map((l) => l.split(' '));
    assert.deepEqual(starts.map((s) => s[1]).sort(), ['0', '1', '2', '3', '4', 'clean']);
    const pwdOf = Object.fromEntries(starts.map((s) => [s[1], s.slice(2).join(' ')]));
    // the clean run: worker 0, in the checkout, before every other worker-0 run
    const clean = runs[0];
    assert.equal(clean.worker, 0);
    assert.equal(pwdOf.clean, here);
    const bases = new Set();
    for (const p of runs.slice(1)) {
      assert.ok(Number.isInteger(p.worker) && p.worker >= 0 && p.worker < N, `worker ${p.worker}`);
      const m = new RegExp(`^${escRe(here)}/proof-output/worktrees/(gp-pool-[A-Za-z0-9]{6})/w${p.worker}$`).exec(pwdOf[String(p.id)]);
      assert.ok(m, `plant ${p.id} ran in w${p.worker} of a pool base: ${pwdOf[String(p.id)]}`);
      bases.add(m[1]);
      if (p.worker === 0) assert.ok(p.startMs >= clean.startMs + clean.ms, `worker 0 takes plant ${p.id} after the clean run`);
    }
    assert.equal(bases.size, 1, 'one pool base per leg');
    // the queue is plant.json order
    const startsById = runs.slice(1).map((p) => p.startMs);
    for (let i = 1; i < startsById.length; i += 1) assert.ok(startsById[i - 1] <= startsById[i], `plant ${i - 1} is taken before plant ${i}: ${startsById}`);
    // at most N commands at once, the clean run counted, and N did overlap
    const counts = logLines(log).filter((l) => l.startsWith('count ')).map((l) => Number(l.split(' ')[1]));
    assert.equal(Math.max(...counts), N, `overlap counts ${counts}`);
    // run lines are printed as runs end: plant 1 before plant 0
    const ended = [...r.stdout.matchAll(/^gate-proof: hygiene run plant (\d+) /gm)].map((m) => Number(m[1]));
    assert.ok(ended.indexOf(1) < ended.indexOf(0), r.stdout);
    assert.match(r.stdout, new RegExp(`^gate-proof: hygiene runs 6, sum \\d+ ms, jobs ${N}, leg \\d+ ms$`, 'm'));
    assertPoolGone(dir, 'after a proven leg');
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});

test('pool: a dirty checkout is refused before anything runs (D2)', () => {
  const dir = poolFixture(2);
  const { out, log, env } = poolScratch(2);
  try {
    writeFileSync(join(dir, 'untracked.txt'), 'x\n');
    const r = legArgs(dir, 'hygiene', join(out, 'frag'), ['--jobs', '2'], env);
    assert.equal(r.status, 1, r.stdout);
    assert.ok(r.stderr.includes('checkout not clean; commit first (--jobs > 1 runs plants in worktrees of HEAD)'), r.stderr);
    assert.deepEqual(logLines(log), [], 'no run started');
    assert.deepEqual(poolBases(dir), []);
    assert.equal(r.fragment, null);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});

test('pool: a worktree left dirty after restoring a plant fails the leg, naming the plant, and the pool is removed (D4)', () => {
  const dir = poolFixture(3);
  const { out, env } = poolScratch(2, { STRAY: '1' });
  try {
    const r = legArgs(dir, 'hygiene', join(out, 'frag'), ['--jobs', '2'], env);
    assert.equal(r.status, 1, r.stdout);
    assert.ok(r.stderr.includes('worktree not clean after restoring plant 1'), r.stderr);
    assertPoolGone(dir, 'after a failing leg');
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});

test('pool: a clean command that walks the filesystem from the root sees a planted worktree, and the leg fails closed (D1, R3)', () => {
  // The token is assembled at run time, so neither the script nor a grep of gates/ shows it.
  const walk = [
    't=walk-token',
    'if grep -q "$t-0" flag-0.txt; then',
    '  touch "$RUN.applied"',
    '  i=0; while [ ! -e "$RUN.walked" ] && [ "$i" -lt 600 ]; do sleep 0.05; i=$((i+1)); done',
    '  echo "$t-0"; exit 1',
    'fi',
    'i=0; while [ ! -e "$RUN.applied" ] && [ "$i" -lt 600 ]; do sleep 0.05; i=$((i+1)); done',
    'grep -r --exclude-dir=gates --exclude-dir=.git "$t-0" . || true',
    'touch "$RUN.walked"',
    '',
  ].join('\n');
  const token = 'walk-' + 'token-0';
  const plant = { gate: 'hygiene', ciCommand: 'sh walk.sh', expectFailPattern: token, overlays: [{ target: 'flag-0.txt', edits: [{ find: 'none', replace: token }] }] };
  const dir = fixtureGate('hygiene', [plant], { '.gitignore': 'proof-output/\n', 'walk.sh': walk, 'flag-0.txt': 'none\n' });
  const { out, env } = poolScratch(2);
  try {
    const r = legArgs(dir, 'hygiene', join(out, 'frag'), ['--jobs', '2'], env);
    assert.equal(r.status, 1, r.stdout);
    assert.ok(r.stderr.includes('a plant token appears in the clean output'), r.stderr);
    assertPoolGone(dir, 'after the walk');
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});

test('pool: fixed costs once per leg, and one more plant adds exactly one run (SC-004)', () => {
  const N = 2;
  const realGit = spawnSync('sh', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim();
  assert.ok(realGit, 'git is on PATH');
  const got = {};
  for (const k of [3, 4]) {
    const dir = poolFixture(k);
    const { out, env } = poolScratch(N);
    try {
      const bin = join(out, 'bin');
      mkdirSync(bin);
      const gitLog = join(out, 'git.log');
      writeFileSync(join(bin, 'git'), `#!/bin/sh\nif [ "$1" = worktree ] && [ "$2" = add ]; then echo add >> "$GITLOG"; fi\nexec '${realGit}' "$@"\n`, { mode: 0o755 });
      const owned = join(out, 'tmp');
      mkdirSync(owned);
      const listing = join(out, 'listing');
      const r = legArgs(dir, 'hygiene', join(out, 'frag'), ['--jobs', String(N)], {
        ...env, PATH: `${bin}:${process.env.PATH}`, GITLOG: gitLog, TMPDIR: owned, LISTING: listing,
      });
      assert.equal(r.status, 0, r.stderr);
      const traces = new Set(readFileSync(listing, 'utf8').split('\n').filter((n) => n.startsWith('gp-trace-')));
      got[k] = {
        runs: runsOf(r.fragment).length,
        lines: (r.stdout.match(/^gate-proof: hygiene run /gm) ?? []).length,
        adds: logLines(gitLog).length,
        traces: traces.size,
      };
      assert.deepEqual(gpTraceEntries(owned), [], 'the trace directory is removed');
    } finally {
      rmSync(dir, { recursive: true, force: true });
      rmSync(out, { recursive: true, force: true });
    }
  }
  assert.deepEqual(got[3], { runs: 4, lines: 4, adds: N, traces: 1 });
  assert.deepEqual(got[4], { runs: 5, lines: 5, adds: N, traces: 1 });
});

test('pool: excerpts, log lines and problems hold no pool base or trace directory path (Constitution VII)', () => {
  const dir = poolFixture(2);
  const here = realpathSync(dir);
  try {
    for (const failing of [false, true]) {
      const { out, env } = poolScratch(2, { SHOWPATHS: '1', ...(failing ? { FAILCLEAN: '1' } : {}) });
      const owned = join(out, 'tmp');
      mkdirSync(owned);
      try {
        const r = legArgs(dir, 'hygiene', join(out, 'frag'), ['--jobs', '2'], { ...env, TMPDIR: owned });
        assert.equal(r.status, failing ? 1 : 0, r.stderr);
        const texts = failing ? [r.stdout, r.stderr] : [r.stdout, r.stderr, r.fragment.excerpt];
        for (const text of texts) {
          for (const abs of [here, dir, owned]) assert.ok(!text.includes(abs), `no ${abs} in:\n${text}`);
        }
        if (failing) {
          assert.ok(r.stderr.includes('<repo>/proof-output/worktrees/'), r.stderr);
        } else {
          // a planted run's working directory is its worktree, shown as <repo> like the checkout's
          assert.ok(r.fragment.excerpt.split('\n').includes('<repo>'), r.fragment.excerpt);
          assert.ok(!r.fragment.excerpt.includes('gp-pool-'), r.fragment.excerpt);
        }
      } finally {
        rmSync(out, { recursive: true, force: true });
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// --- the deadline, the leg options and signals (T015) --------------------------------------------------------

/** Processes still alive (not zombies) whose environment carries LEG_TAG=<tag>: every descendant of the leg inherits it. */
function taggedAlive(tag) {
  return readdirSync('/proc').filter((n) => /^\d+$/.test(n)).some((n) => {
    try {
      if (!readFileSync(`/proc/${n}/environ`, 'utf8').split('\0').includes(`LEG_TAG=${tag}`)) return false;
    } catch {
      return false;
    }
    const st = procStat(n);
    return st !== null && st.state !== 'Z';
  });
}

/** A one-plant hygiene fixture whose planted run (and, with $HANGCLEAN, its clean run) marks itself and never ends. */
function hangFixture() {
  const hang = [
    'id=clean',
    'if grep -qx planted flag-0.txt; then id=0; fi',
    'if [ "$id" = 0 ] || [ -n "$HANGCLEAN" ]; then echo $$ > "$MARK.$id.tmp" && mv "$MARK.$id.tmp" "$MARK.$id"; sleep 600; fi',
    'echo "$id done"',
    '',
  ].join('\n');
  const plant = { gate: 'hygiene', ciCommand: 'sh hang.sh', expectFailPattern: 'never-printed', overlays: [{ target: 'flag-0.txt', edits: [{ find: 'none', replace: 'planted' }] }] };
  return fixtureGate('hygiene', [plant], { '.gitignore': 'proof-output/\n', 'hang.sh': hang, 'flag-0.txt': 'none\n' });
}

for (const [label, args, extra, want] of [
  ['in place (--jobs 1)', ['--jobs', '1'], {}, /^gate-proof: {3}deadline reached; unfinished: (clean, )?0 'never-printed'$/m],
  ['pooled, the clean run unfinished too', ['--jobs', '2'], { HANGCLEAN: '1' }, /^gate-proof: {3}deadline reached; unfinished: clean, 0 'never-printed'$/m],
]) {
  test(`deadline: ${label}, the leg fails naming the unfinished runs and leaves no process (D5)`, async () => {
    const dir = hangFixture();
    const out = mkdtempSync(join(tmpdir(), 'gp-out-'));
    const owned = join(out, 'tmp');
    mkdirSync(owned);
    const tag = `deadline-${process.pid}-${Math.random().toString(36).slice(2)}`;
    try {
      const r = legArgs(dir, 'hygiene', join(out, 'frag'), [...args, '--deadline-ms', '2000'], { MARK: join(out, 'mark'), LEG_TAG: tag, TMPDIR: owned, ...extra });
      assert.equal(r.status, 1, r.stdout);
      assert.match(r.stderr, want);
      assert.ok(await until(() => !taggedAlive(tag)), 'no process of the leg is left');
      assert.deepEqual(gpTraceEntries(owned), []);
      assertPoolGone(dir, 'after the deadline');
    } finally {
      rmSync(dir, { recursive: true, force: true });
      rmSync(out, { recursive: true, force: true });
    }
  });
}

test('leg options: without --deadline-ms no deadline is armed, and the defaults are --jobs 1', () => {
  assert.equal(typeof lib.legOptions, 'function', 'lib exports legOptions');
  assert.deepEqual(lib.legOptions({ gate: 'hygiene' }), { jobs: 1, deadlineMs: null, problems: [] });
  assert.deepEqual(lib.legOptions({ gate: 'hygiene', jobs: '4', deadlineMs: '480000' }), { jobs: 4, deadlineMs: 480000, problems: [] });
  assert.deepEqual(lib.legOptions({ gate: 'rust', jobs: '1' }), { jobs: 1, deadlineMs: null, problems: [] });
});

test('leg options: --jobs > 1 and --deadline-ms are refused for an untraced gate, --jobs 1 is accepted', () => {
  const ci = 'sh s0.sh && sh s1.sh';
  const dir = fixtureGate('x', [flagPlant('x', ci, 1)], stageScripts(2));
  const out = mkdtempSync(join(tmpdir(), 'gp-out-'));
  try {
    for (const args of [['--jobs', '2'], ['--deadline-ms', '1000'], ['--jobs', '2', '--deadline-ms', '1000']]) {
      const listing = join(out, `listing-${args.join('')}`);
      const r = legArgs(dir, 'x', join(out, 'frag'), args, { LISTING: listing });
      assert.equal(r.status, 1, args.join(' '));
      assert.ok(r.stderr.includes('--jobs > 1 and --deadline-ms need the stage-traced runner; gate x has none'), r.stderr);
      assert.equal(existsSync(listing), false, `nothing ran for ${args.join(' ')}`);
    }
    const ok = legArgs(dir, 'x', join(out, 'frag'), ['--jobs', '1']);
    assert.equal(ok.status, 0, ok.stderr);
    assert.equal(ok.fragment.jobs, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});

test('leg options: values outside the contract are refused with its messages, and the bounds are accepted', () => {
  const ci = 'sh s0.sh && sh s1.sh';
  const dir = fixtureGate('hygiene', [flagPlant('hygiene', ci, 1)], { ...stageScripts(2), '.gitignore': 'proof-output/\n' });
  const out = mkdtempSync(join(tmpdir(), 'gp-out-'));
  try {
    const refused = [
      [['--jobs', '0'], '--jobs must be an integer from 1 to 32, got 0'],
      [['--jobs', '33'], '--jobs must be an integer from 1 to 32, got 33'],
      [['--jobs', '2.5'], '--jobs must be an integer from 1 to 32, got 2.5'],
      [['--jobs', 'x'], '--jobs must be an integer from 1 to 32, got x'],
      [['--deadline-ms', '0'], '--deadline-ms must be an integer greater than 0, got 0'],
      [['--deadline-ms', '-1'], '--deadline-ms must be an integer greater than 0, got -1'],
      [['--deadline-ms', 'x'], '--deadline-ms must be an integer greater than 0, got x'],
    ];
    for (const [args, message] of refused) {
      const listing = join(out, `listing-${args.join('')}`);
      const r = legArgs(dir, 'hygiene', join(out, 'frag'), args, { LISTING: listing });
      assert.equal(r.status, 1, args.join(' '));
      assert.ok(r.stderr.includes(message), `${message} in:\n${r.stderr}`);
      assert.equal(existsSync(listing), false, `nothing ran for ${args.join(' ')}`);
    }
    for (const n of ['1', '32']) {
      const r = legArgs(dir, 'hygiene', join(out, `frag-${n}`), ['--jobs', n]);
      assert.equal(r.status, 0, `--jobs ${n}: ${r.stderr}`);
      assert.equal(r.fragment.jobs, Number(n));
      assertPoolGone(dir, `after --jobs ${n}`);
    }
    const d = legArgs(dir, 'hygiene', join(out, 'frag-d'), ['--deadline-ms', '1']);
    assert.ok(!d.stderr.includes('--deadline-ms must be'), d.stderr);
    assert.ok(!d.stderr.includes('unknown argument'), d.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
    rmSync(out, { recursive: true, force: true });
  }
});

for (const sig of ['SIGINT', 'SIGTERM']) {
  test(`pool: ${sig} stops every run's process group and removes the worktrees and the trace file`, async () => {
    const dir = hangFixture();
    const out = mkdtempSync(join(tmpdir(), 'gp-out-'));
    const owned = join(out, 'tmp');
    mkdirSync(owned);
    const mark = join(out, 'mark');
    const tag = `signal-${process.pid}-${Math.random().toString(36).slice(2)}`;
    const extra = { TMPDIR: owned, MARK: mark, HANGCLEAN: '1', LEG_TAG: tag };
    const legEnv = { ...process.env, ...extra };
    scrubEnv(legEnv, extra);
    const self = procStat(process.pid).pgrp;
    const leg = spawn(process.execPath, [CLI, 'leg', '--gate', 'hygiene', '--jobs', '2', '--out', join(out, 'frag')], {
      cwd: dir, env: legEnv, stdio: 'ignore', detached: true,
    });
    const exited = new Promise((r) => leg.on('exit', r));
    const groups = [];
    try {
      assert.ok(await until(() => existsSync(`${mark}.clean`) && existsSync(`${mark}.0`)), 'the clean and the planted run started');
      for (const id of ['clean', '0']) {
        const st = procStat(Number(readFileSync(`${mark}.${id}`, 'utf8').trim()));
        assert.ok(st, `the ${id} run is running`);
        assert.notEqual(st.pgrp, self);
        groups.push(st.pgrp);
      }
      assert.notEqual(groups[0], groups[1], 'each run has a process group of its own');
      assert.equal(poolBases(dir).length, 1, 'the pool exists while the runs run');
      process.kill(leg.pid, sig);
      await exited;
      assert.ok(await until(() => !taggedAlive(tag)), `no process of the leg is left after ${sig}`);
      for (const g of groups) assert.equal(groupAlive(g), false, `group ${g} is gone`);
      assert.deepEqual(gpTraceEntries(owned), []);
      assertPoolGone(dir, `after ${sig}`);
    } finally {
      for (const g of [...groups, leg.pid]) {
        if (g && g !== self) {
          try {
            process.kill(-g, 'SIGKILL');
          } catch { /* already gone */ }
        }
      }
      rmSync(dir, { recursive: true, force: true });
      rmSync(out, { recursive: true, force: true });
    }
  });
}

// --- the ci.yml wiring (T016, plan D6) -------------------------------------------------------------------------

test('ci.yml: every proof-leg entry sets jobs and deadline_ms, and the leg step passes --jobs and --deadline-ms only when set', () => {
  const doc = parse(readFileSync(join(ROOT, '.github/workflows/ci.yml'), 'utf8'));
  const leg = doc.jobs['proof-leg'];
  const entries = leg.strategy.matrix.include;
  assert.deepEqual(entries.map((e) => e.gate).sort(), [...leg.strategy.matrix.gate].sort());
  for (const e of entries) {
    assert.ok(Number.isInteger(e.jobs) && e.jobs >= 1 && e.jobs <= 32, `${e.gate} jobs ${e.jobs}`);
    if (e.gate === 'hygiene') {
      // FR-006: no raised timeout. The leg keeps its 10 minutes (the #168 stopgap of 15 is undone by this mission).
      assert.equal(e.timeout, 10, `hygiene proof-leg timeout ${e.timeout}`);
      assert.ok(e.jobs > 1, `hygiene runs a pool: jobs ${e.jobs}`);
      assert.ok(Number.isInteger(e.deadline_ms) && e.deadline_ms > 0, `hygiene deadline_ms ${e.deadline_ms}`);
      assert.ok(e.deadline_ms <= e.timeout * 60000 - 120000, `hygiene deadline_ms ${e.deadline_ms} within timeout ${e.timeout} min minus 120000 ms`);
    } else {
      assert.equal(e.jobs, 1, `${e.gate} has no stage-traced runner`);
      assert.equal(e.deadline_ms, '', `${e.gate} has no deadline`);
    }
  }
  // Run the leg step's command for each entry with a stand-in `node` that prints its arguments.
  const steps = leg.steps.filter((s) => String(s.run ?? '').includes('gate-proof.mjs leg'));
  assert.equal(steps.length, 1, 'one leg step');
  const [step] = steps;
  const bin = mkdtempSync(join(tmpdir(), 'gp-bin-'));
  try {
    writeFileSync(join(bin, 'node'), '#!/bin/sh\nfor a in "$@"; do printf "%s\\n" "$a"; done\n', { mode: 0o755 });
    const subst = (text, e) => String(text).replace(/\$\{\{\s*matrix\.([a-z_]+)\s*\}\}/g, (_, k) => String(e[k]));
    for (const e of entries) {
      const stepEnv = Object.fromEntries(Object.entries(step.env ?? {}).map(([k, v]) => [k, subst(v, e)]));
      const r = spawnSync('bash', ['-e', '-c', subst(step.run, e)], { env: { PATH: `${bin}:${process.env.PATH}`, ...stepEnv }, encoding: 'utf8' });
      assert.equal(r.status, 0, r.stderr);
      const want = ['scripts/gate-proof.mjs', 'leg', '--gate', e.gate, '--jobs', String(e.jobs),
        ...(e.deadline_ms === '' ? [] : ['--deadline-ms', String(e.deadline_ms)]), '--out', 'proof-output/fragments'];
      assert.deepEqual(r.stdout.trimEnd().split('\n'), want, e.gate);
    }
  } finally {
    rmSync(bin, { recursive: true, force: true });
  }
});

// --- the gate `studio-rules` and its browser (specs/030 contracts/ci-gate.md) -----------------------------------

test('ci.yml: studio-rules is a gate like the others, and only its job and its proof leg install a browser', () => {
  const doc = parse(readFileSync(join(ROOT, '.github/workflows/ci.yml'), 'utf8'));
  const INSTALL = 'pnpm exec playwright install --only-shell chromium';
  const leg = doc.jobs['proof-leg'];
  const gateJobs = Object.keys(doc.jobs).filter((id) => !isNonGateJob(id));
  assert.ok(gateJobs.includes('studio-rules'), `the active gates of ci.yml have studio-rules: ${gateJobs.join(', ')}`);
  assert.ok(leg.strategy.matrix.gate.includes('studio-rules'), 'the proof matrix has studio-rules');
  assert.ok(doc.jobs.all.needs.includes('studio-rules'), 'all needs studio-rules');
  const schema = JSON.parse(readFileSync(join(ROOT, 'kitty-specs/storybook-scaffold-01M3SYDA/contracts/gate-proof-record.schema.json'), 'utf8'));
  assert.ok(JSON.stringify(schema).includes('"studio-rules"'), 'the proof record can name studio-rules');

  const job = doc.jobs['studio-rules'];
  const setUp = job.steps.find((step) => step.uses === './.github/actions/node');
  assert.deepEqual(setUp.with, { pnpm: 'true', install: 'true' });
  const at = (steps, is) => steps.findIndex(is);
  const isInstall = (step) => String(step.run ?? '').includes('playwright');
  const ownInstall = at(job.steps, isInstall);
  assert.ok(ownInstall > job.steps.indexOf(setUp) && ownInstall < at(job.steps, (step) => step.id === 'gate'), 'the browser comes after the packages and before the gate step');
  assert.deepEqual([job.steps[ownInstall].run, job.steps[ownInstall].if], [INSTALL, undefined]);

  // The shared proof job: one step, which runs for the one entry that asks for a browser.
  assert.equal(leg.steps.filter(isInstall).length, 1, 'one browser step in the proof leg');
  const legInstall = at(leg.steps, isInstall);
  assert.deepEqual([leg.steps[legInstall].run, leg.steps[legInstall].if], [INSTALL, "matrix.browser == 'true'"]);
  assert.ok(legInstall > at(leg.steps, (step) => step.uses === './.github/actions/node') && legInstall < at(leg.steps, (step) => String(step.run ?? '').includes('gate-proof.mjs leg')), 'and before the proof');
  assert.deepEqual(leg.strategy.matrix.include.filter((entry) => entry.browser !== undefined).map(({ gate, browser, install }) => [gate, browser, install]), [['studio-rules', 'true', 'true']]);

  const others = Object.entries(doc.jobs).filter(([id, { steps }]) => id !== 'studio-rules' && id !== 'proof-leg' && steps.some(isInstall)).map(([id]) => id);
  assert.deepEqual(others, [], 'no other job installs a browser');
});

test('the plants of studio-rules: a wrong type, a comparison that sees no change, and three columns at every width', () => {
  const plants = loadPlants(ROOT, 'studio-rules');
  assert.deepEqual(plants.map((plant) => plant.expectFailPattern), ['plantRulesType', 'plant check: an answer was offered for a changed state', 'plant check: wrong number of columns']);
  assert.deepEqual([...new Set(plants.map((plant) => plant.ciCommand))], ['pnpm --filter @ocelle/studio-rules check']);
});
