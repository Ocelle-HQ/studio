// Review depth with Architect Andy: tooling/speckit/bin/review-plan.mjs (spec US2, FR-010, FR-011, SC-003; plan D1
// and "Andy's calls per class"; data-model.md `Class configuration`).
//
// Op classes keep today's output byte for byte: the snapshots below are the output of `review-plan.mjs plan <class>`
// on main at 753b212, before this feature. Mission classes gain the architecture lens, the three architect-andy steps
// and their costs. `current` and `lenses R` honour the committed architecture_legacy list (tasks.md refinement of
// plan D1): a listed feature keeps its class's plan without Andy, and a malformed list fails closed (exit 1).
// Tests run the CLI, the current/lenses cases in temporary git repositories with node: built-ins and git only.
// Run: node --test tooling/speckit/test/review-plan.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const speckit = resolve(here, '..');
const CLI = join(speckit, 'bin/review-plan.mjs');
const CLASSES = JSON.parse(readFileSync(join(speckit, 'governance/classes.json'), 'utf8'));
const OP_CLASSES = ['docs-only', 'bounded-op', 'bug-fix'];

// `review-plan.mjs plan <class>` on main at 753b212 (SC-003), one line each, without the trailing newline.
const SNAPSHOT = {
  "docs-only":
    "{\"class\":\"docs-only\",\"route\":\"op\",\"summary\":\"Prose and documentation only: no code, no configuration that a tool reads, no workflow, no governance file.\",\"tdd\":\"exempt:docs-only\",\"areas\":[],\"missing_required_areas\":[],\"squad_lenses_round1\":[],\"squad_lenses_later\":[],\"review_lenses\":[\"docs-hygiene\"],\"landing_review\":false,\"steps\":[{\"step\":\"triage\",\"agent\":\"triage-tara\",\"calls\":1},{\"step\":\"operator gate: triage\",\"agent\":null,\"calls\":0},{\"step\":\"op scaffold (op-new.sh --scaffold)\",\"agent\":null,\"calls\":0},{\"step\":\"operator gate: op\",\"agent\":null,\"calls\":0},{\"step\":\"implement phase (per phase)\",\"agent\":\"implementer-ivan\",\"calls\":1},{\"step\":\"tdd-check.sh (script)\",\"agent\":null,\"calls\":0},{\"step\":\"phase review (per phase; lenses: docs-hygiene)\",\"agent\":\"reviewer-renata\",\"calls\":1},{\"step\":\"operator gate: feature\",\"agent\":null,\"calls\":0}],\"agents_min_one_phase\":3,\"agents_per_extra_phase\":2,\"agents_per_review_fix_round\":2,\"agents_per_squad_fix_pass\":0,\"agents_per_later_squad_round\":0,\"bounds\":{\"$comment\":\"Loop bounds of the Studio flow. Scripts read these values; the workflow YAML repeats them as max_iterations literals because the engine needs literals, and sync-check.mjs fails when the two disagree.\",\"spec_checks\":3,\"squad_rounds\":3,\"fork_prompts\":5,\"fix_verify_passes\":3,\"squad_batches\":5,\"review_rounds_per_batch\":3,\"review_batches\":5,\"landing_rounds\":1,\"scope_redo\":1}}",
  "bounded-op":
    "{\"class\":\"bounded-op\",\"route\":\"op\",\"summary\":\"One bounded change to tooling, configuration or CI with no product behaviour change, no new public surface and no open design question.\",\"tdd\":\"required-or-justified-exemption\",\"areas\":[],\"missing_required_areas\":[],\"squad_lenses_round1\":[],\"squad_lenses_later\":[],\"review_lenses\":[],\"landing_review\":false,\"steps\":[{\"step\":\"triage\",\"agent\":\"triage-tara\",\"calls\":1},{\"step\":\"operator gate: triage\",\"agent\":null,\"calls\":0},{\"step\":\"op setup\",\"agent\":\"planner-pim\",\"calls\":1},{\"step\":\"operator gate: op\",\"agent\":null,\"calls\":0},{\"step\":\"implement phase (per phase)\",\"agent\":\"implementer-ivan\",\"calls\":1},{\"step\":\"tdd-check.sh (script)\",\"agent\":null,\"calls\":0},{\"step\":\"phase review (per phase; lenses: none)\",\"agent\":\"reviewer-renata\",\"calls\":1},{\"step\":\"operator gate: feature\",\"agent\":null,\"calls\":0}],\"agents_min_one_phase\":4,\"agents_per_extra_phase\":2,\"agents_per_review_fix_round\":2,\"agents_per_squad_fix_pass\":0,\"agents_per_later_squad_round\":0,\"bounds\":{\"$comment\":\"Loop bounds of the Studio flow. Scripts read these values; the workflow YAML repeats them as max_iterations literals because the engine needs literals, and sync-check.mjs fails when the two disagree.\",\"spec_checks\":3,\"squad_rounds\":3,\"fork_prompts\":5,\"fix_verify_passes\":3,\"squad_batches\":5,\"review_rounds_per_batch\":3,\"review_batches\":5,\"landing_rounds\":1,\"scope_redo\":1}}",
  "bug-fix":
    "{\"class\":\"bug-fix\",\"route\":\"op\",\"summary\":\"A local fix with a clear expected behaviour; the defect is reproduced by a red test before the fix.\",\"tdd\":\"required\",\"areas\":[],\"missing_required_areas\":[],\"squad_lenses_round1\":[],\"squad_lenses_later\":[],\"review_lenses\":[],\"landing_review\":false,\"steps\":[{\"step\":\"triage\",\"agent\":\"triage-tara\",\"calls\":1},{\"step\":\"operator gate: triage\",\"agent\":null,\"calls\":0},{\"step\":\"op setup\",\"agent\":\"planner-pim\",\"calls\":1},{\"step\":\"operator gate: op\",\"agent\":null,\"calls\":0},{\"step\":\"implement phase (per phase)\",\"agent\":\"implementer-ivan\",\"calls\":1},{\"step\":\"tdd-check.sh (script)\",\"agent\":null,\"calls\":0},{\"step\":\"phase review (per phase; lenses: none)\",\"agent\":\"reviewer-renata\",\"calls\":1},{\"step\":\"operator gate: feature\",\"agent\":null,\"calls\":0}],\"agents_min_one_phase\":4,\"agents_per_extra_phase\":2,\"agents_per_review_fix_round\":2,\"agents_per_squad_fix_pass\":0,\"agents_per_later_squad_round\":0,\"bounds\":{\"$comment\":\"Loop bounds of the Studio flow. Scripts read these values; the workflow YAML repeats them as max_iterations literals because the engine needs literals, and sync-check.mjs fails when the two disagree.\",\"spec_checks\":3,\"squad_rounds\":3,\"fork_prompts\":5,\"fix_verify_passes\":3,\"squad_batches\":5,\"review_rounds_per_batch\":3,\"review_batches\":5,\"landing_rounds\":1,\"scope_redo\":1}}",
};

const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

const env = { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_DATE: '2026-12-21T00:00:00Z', GIT_COMMITTER_DATE: '2026-12-21T00:00:00Z' };
delete env.SPECIFY_FEATURE_DIRECTORY;
const git = (d, ...args) => execFileSync('git', args, { cwd: d, encoding: 'utf8', env }).trim();

function run(cwd, ...args) {
  const cli = cwd === null ? CLI : join(cwd, 'tooling/speckit/bin/review-plan.mjs');
  const p = spawnSync(process.execPath, [cli, ...args], { cwd: cwd ?? speckit, encoding: 'utf8', env });
  let json;
  try { json = JSON.parse(p.stdout); } catch { json = null; }
  return { code: p.status, out: p.stdout, err: p.stderr, json };
}

// An any-of group of required_areas (#52, FR-012) is satisfied by its first member, frontend for
// cross-runtime-contract, the area these costs were written for.
const planOf = (cls, areas = (CLASSES.classes[cls].required_areas ?? []).map((a) => (Array.isArray(a) ? a[0] : a))) => {
  const r = run(null, 'plan', cls, ...(areas.length ? ['--areas', areas.join(',')] : []));
  assert.equal(r.code, 0, r.err);
  return r.json;
};

function write(d, path, body) {
  const f = join(d, path);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, body);
}

/**
 * A repository holding copies of the review-plan tooling, the repository's classes.json with the given
 * architecture_legacy (or raw classes.json text), and one feature of class `cls` with an approved triage record.
 */
function repo({ legacy = [], raw, cls = 'feature', areas = [], feature = 'specs/001-fixture' } = {}) {
  const d = realpathSync(mkdtempSync(join(tmpdir(), 'review-plan-')));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'Synthetic fixture');
  git(d, 'config', 'user.email', 'fixture@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  for (const p of ['bin', 'extensions/squad/scripts', 'governance/bounds.json']) {
    cpSync(join(speckit, p), join(d, 'tooling/speckit', p), { recursive: true });
  }
  write(d, 'tooling/speckit/governance/classes.json', raw ?? `${JSON.stringify({ ...CLASSES, architecture_legacy: legacy }, null, 2)}\n`);
  const name = feature.split('/')[1];
  write(d, `triage/${name}.md`, `---\ntriage: 001\nclass: ${cls}\nareas: [${areas.join(', ')}]\nstatus: approved\n---\n# Triage fixture\n`);
  write(d, `${feature}/triage.ref`, `triage/${name}.md\n`);
  write(d, `${feature}/spec.md`, '# Spec fixture\n');
  write(d, `${feature}/plan.md`, '# Plan fixture\n');
  write(d, '.specify/feature.json', `${JSON.stringify({ feature_directory: feature })}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'chore: fixture base');
  return d;
}

test('op classes are configured without Andy and print exactly the output of main at 753b212 (SC-003)', () => {
  for (const cls of OP_CLASSES) {
    assert.equal(CLASSES.classes[cls].architecture_review, false, `classes.json ${cls}.architecture_review`);
    const r = run(null, 'plan', cls);
    assert.equal(r.code, 0, r.err);
    assert.equal(r.out, `${SNAPSHOT[cls]}\n`, `review-plan.mjs plan ${cls} changed`);
    for (const key of ['architecture_review', 'landing_architecture_review']) assert.equal(key in r.json, false, `${cls} has ${key}`);
    assert.equal(r.json.steps.some((s) => s.agent === 'architect-andy'), false, `${cls} lists an architect-andy step`);
  }
});

test('classes.json switches Andy on for the four mission classes and describes the architecture lens and its cost', () => {
  for (const cls of ['feature', 'architectural', 'cross-runtime-contract', 'governance-security']) {
    assert.equal(CLASSES.classes[cls].architecture_review, true, `classes.json ${cls}.architecture_review`);
  }
  assert.equal(typeof CLASSES.lenses.architecture, 'string');
  assert.ok(CLASSES.lenses.architecture.length > 0);
  assert.equal(CLASSES.agent_cost.architecture_review, 1);
  assert.ok(Array.isArray(CLASSES.architecture_legacy), 'architecture_legacy is a list');
  assert.ok(CLASSES.architecture_legacy.includes('specs/012-port-architect-andy'), 'this feature is listed (bootstrapping)');
  assert.equal(new Set(CLASSES.architecture_legacy).size, CLASSES.architecture_legacy.length, 'entries are unique');
  for (const e of CLASSES.architecture_legacy) assert.match(e, /^specs\/[0-9]{3,}-[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.equal(typeof CLASSES.architecture_legacy_comment, 'string', 'the probe is recorded in architecture_legacy_comment');
  assert.match(CLASSES.architecture_legacy_comment, /git for-each-ref refs\/remotes\/origin/);
});

// Plan D1, re-probed at landing (phase 2 round 3, OP-01): the legacy list is exactly the features whose plan gate
// was approved before Andy landed, in directory order, and the comment states their count.
test('architecture_legacy pins the landing re-probe result, 021 included, and the comment counts it', () => {
  const expected = [
    'specs/001-stack-specialist-implementers',
    'specs/003-security-age-exceptions',
    'specs/005-rust-crate-rename',
    'specs/006-studio-core-follow-ups',
    'specs/008-contract-remote-hardening',
    'specs/009-mission-shell-follow-ups',
    'specs/010-community-files-and-licence-check',
    'specs/011-hygiene-operator-id-exception',
    'specs/012-port-architect-andy',
    'specs/014-story-test-ts-suites',
    'specs/016-desktop-host',
    'specs/017-dashboard-host',
    'specs/018-spec-kit-read-model',
    'specs/021-constitution-ii-spec-kit-reader',
  ];
  assert.deepEqual(CLASSES.architecture_legacy, expected);
  assert.match(CLASSES.architecture_legacy_comment, new RegExp(`Result: ${expected.length} directories`));
});

// Plan "Andy's calls per class": one phase / extra phase / review fix round, with the required areas only.
const ANDY_COSTS = {
  feature: [12, 3, 3],
  architectural: [14, 3, 3],
  'cross-runtime-contract': [16, 3, 3],
  'governance-security': [14, 3, 3],
};

for (const [cls, [one, extra, fix]] of Object.entries(ANDY_COSTS)) {
  test(`mission class ${cls} gets the architecture lens, the three architect-andy steps and costs ${one}/${extra}/${fix}`, () => {
    const p = planOf(cls);
    assert.ok(p.squad_lenses_round1.includes('architecture'), `round 1 lenses: ${p.squad_lenses_round1}`);
    assert.ok(p.squad_lenses_later.includes('architecture'), `later lenses: ${p.squad_lenses_later}`);
    assert.ok(p.squad_lenses_later.includes('fresh'), `later lenses: ${p.squad_lenses_later}`);
    assert.deepEqual(
      p.steps.filter((s) => s.agent === 'architect-andy').map((s) => [s.step, s.calls]),
      [['architecture post-task review', 1], ['architecture phase review (per phase)', 1], ['architecture landing review', 1]],
    );
    assert.equal(p.architecture_review, true);
    assert.equal(p.landing_architecture_review, true);
    assert.equal(p.agents_min_one_phase, one);
    assert.equal(p.agents_per_extra_phase, extra);
    assert.equal(p.agents_per_review_fix_round, fix);
    assert.equal(p.agents_per_later_squad_round, 3);
    assert.equal(p.steps.reduce((n, s) => n + (s.agent ? s.calls : 0), 0), one, 'the steps add up to the minimum');
  });
}

const TODAY_CURRENT = '{"ok":true,"feature":"specs/001-fixture","record":"triage/001-fixture.md","class":"feature","areas":[],"route":"mission","tdd":"required","review_lenses":[],"landing_review":false,"agents_min_one_phase":8}\n';

test('current: a listed legacy feature prints today\'s values for its class; an unlisted one prints the Andy values', () => {
  const listed = run(repo({ legacy: ['specs/001-fixture'] }), 'current');
  assert.equal(listed.code, 0, listed.err);
  assert.equal(listed.out, TODAY_CURRENT);
  const unlisted = run(repo({ legacy: ['specs/012-port-architect-andy'] }), 'current');
  assert.equal(unlisted.code, 0, unlisted.err);
  assert.deepEqual(unlisted.json, {
    ...JSON.parse(TODAY_CURRENT),
    agents_min_one_phase: 12,
    architecture_review: true,
    landing_architecture_review: true,
  });
});

test('lenses R: a listed legacy feature leaves out architecture; an unlisted one gets it in every round', () => {
  const listed = repo({ legacy: ['specs/001-fixture'] });
  assert.equal(run(listed, 'lenses', '1').out, '{"ok":true,"round":1,"class":"feature","lenses":["correctness","testability"]}\n');
  assert.equal(run(listed, 'lenses', '2').out, '{"ok":true,"round":2,"class":"feature","lenses":["fresh"]}\n');
  const unlisted = repo({ legacy: [] });
  const r1 = run(unlisted, 'lenses', '1');
  assert.equal(r1.code, 0, r1.err);
  assert.deepEqual(r1.json.lenses, ['correctness', 'testability', 'architecture']);
  const r2 = run(unlisted, 'lenses', '2');
  assert.equal(r2.code, 0, r2.err);
  assert.deepEqual(r2.json.lenses, ['fresh', 'architecture']);
});

test('a malformed or duplicate architecture_legacy entry makes current and lenses R exit 1 (fail closed)', () => {
  const bad = [
    ['duplicate', repo({ legacy: ['specs/001-fixture', 'specs/001-fixture'] })],
    ['not specs/NNN-x', repo({ legacy: ['ops/001-fixture'] })],
    ['not a list', repo({ raw: `${JSON.stringify({ ...CLASSES, architecture_legacy: 'specs/001-fixture' })}\n` })],
    ['missing', repo({ raw: `${JSON.stringify(Object.fromEntries(Object.entries(CLASSES).filter(([k]) => k !== 'architecture_legacy')))}\n` })],
  ];
  for (const [what, d] of bad) {
    for (const args of [['current'], ['lenses', '1']]) {
      const r = run(d, ...args);
      assert.equal(r.code, 1, `${what}: ${args.join(' ')} exited ${r.code}: ${r.out}`);
      assert.equal(r.json?.ok, false, `${what}: ${args.join(' ')} printed ${r.out}`);
      assert.match(r.out, /architecture_legacy/);
    }
  }
});

test('plan <class> without a feature stays class-only, whatever the legacy list holds', () => {
  const d = repo({ legacy: ['specs/001-fixture'] });
  const r = run(d, 'plan', 'feature');
  assert.equal(r.code, 0, r.err);
  assert.equal(r.json.agents_min_one_phase, 12);
  assert.equal(r.json.architecture_review, true);
});

// specs/022-pnpmfile-age-override plan Design 10 (T011): every lower-case pnpmfile name routes to the security area,
// at the root and nested, since suggestAreas matches each pattern against the whole path and its basename.
test('a changed pnpmfile, root or nested, of any lower-case extension routes to the security area (022 Design 10)', async () => {
  const { loadGovernance, suggestAreas } = await import('../bin/review-plan.mjs');
  const gov = loadGovernance();
  const name = ['.pnpm', 'file'].join('');
  const paths = [`${name}.mjs`, `packages/x/${name}.cjs.js`, `${name}.cjs`];
  assert.deepEqual(paths.filter((path) => !suggestAreas(gov, [path]).includes('security')), [], 'paths that do not route to security');
});
