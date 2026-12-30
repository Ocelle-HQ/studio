// Stack lenses and areas (US4, FR-012, FR-013, research R5): `review-plan.mjs phase N` computes a phase's review lenses
// from its tasks paths and the files it changed since its base.sha (feature records under specs/ and ops/ dropped
// from the diff half); `lit` and `svelte` are lenses and areas, `frontend` no longer matches their packages, and the
// class's required frontend area is an any-of group. The phase cases run the CLI on a fixture repository holding a
// copy of the committed review-plan.mjs, its lib and the committed governance files, with one fixture feature and
// its triage record, so the real feature is never read. The config cases read the committed classes.json.
// Fixture paths are built in this file from segments, so its prose names no phase path (tasks.md header, I2).
// Run: node --test tooling/speckit/test/review-plan-phase.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

const p = (...segments) => segments.join('/');
const tick = (s) => `\`${s}\``;
const GOV = p('tooling', 'speckit', 'governance');
const classes = () => JSON.parse(readFileSync(join(root, GOV, 'classes.json'), 'utf8'));

const FEATURE = p('specs', '001-a');
const TRIAGE = p('triage', '001-a.md');

// Fixture paths of each kind.
const CRATE_SRC = p('crates', 'studio-core', 'src', 'lib.rs');
const CRATE_TEST = p('crates', 'studio-core', 'tests', 'supervisor.rs');
const TAURI = p('apps', 'desktop', 'src-tauri', 'src', 'main.rs');
const UI_FILE = p('packages', 'mission-ui', 'src', 'screen.ts');
const UI_TEST = p('packages', 'mission-ui', 'src', 'screen.test.ts');
const SHELL_FILE = p('packages', 'mission-shell', 'src', 'App.svelte');
const RULES_FILE = p('packages', 'studio-rules', 'src', 'index.ts');
const RULES_TEST = p('packages', 'studio-rules', 'test', 'logic', 'hidden.test.mjs');
const NEW_PKG = p('packages', 'new-pkg', 'x.ts');
const DOC = p('docs', 'guide.md');
const TASKS_FILE = p(FEATURE, 'tasks.md');
const REVIEW_RECORD = p(FEATURE, 'reviews', 'phase-2', 'round-1.md');
const OP_RECORD = p('ops', '002-b', 'op.md');

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1' } });
}

const task = (id, ...paths) => `- [ ] T${String(id).padStart(3, '0')} Edit ${paths.map(tick).join(' and ')}`;

function tasksText(phases) {
  const out = ['# Tasks: fixture', ''];
  for (const [n, lines] of Object.entries(phases)) out.push(`## Phase ${n}: Fixture ${n}`, '', ...lines, '');
  return out.join('\n');
}

function write(d, rel, text) {
  mkdirSync(dirname(join(d, rel)), { recursive: true });
  writeFileSync(join(d, rel), text);
}

// A committed fixture repository: review-plan.mjs and its lib, the committed classes.json, bounds.json and
// root-files.json (and routing.json, which review-plan.mjs must not need for lenses), one feature linked to an
// approved triage record of class `cls` with areas `areas`, and a tasks.md with `phases`. Phase 2's base.sha is
// committed (unless `base` is false), then each entry of `changes` is committed after it, so it is in the diff half.
function fixture({ cls = 'feature', areas = [], phases = {}, changes = [], base = true } = {}) {
  const d = mkdtempSync(join(tmpdir(), 'review-plan-'));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  cpSync(join(root, 'tooling/speckit/bin'), join(d, 'tooling/speckit/bin'), { recursive: true });
  // review-plan.mjs imports architecture-evidence.mjs, which imports the squad's evidence.mjs (Architect Andy, #136).
  cpSync(join(root, 'tooling/speckit/extensions/squad/scripts'), join(d, 'tooling/speckit/extensions/squad/scripts'), { recursive: true });
  for (const f of ['classes.json', 'bounds.json', 'root-files.json', 'routing.json']) {
    cpSync(join(root, GOV, f), join(d, GOV, f));
  }
  for (const dir of ['crates', 'apps', 'packages', 'docs', 'ops']) write(d, p(dir, '.keep'), '');
  write(d, TRIAGE, `---\nclass: ${cls}\nareas: [${areas.join(', ')}]\nstatus: approved\n---\n\n# Triage fixture\n`);
  write(d, p(FEATURE, 'triage.ref'), `${TRIAGE}\n`);
  write(d, p(FEATURE, 'plan.md'), '# Plan\n');
  write(d, TASKS_FILE, tasksText(phases));
  write(d, p('.specify', 'feature.json'), `{"feature_directory": "${FEATURE}"}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'fixture');
  if (base) {
    write(d, p(FEATURE, 'reviews', 'phase-2', 'base.sha'), `${git(d, 'rev-parse', 'HEAD').trim()}\n`);
    git(d, 'add', '-A');
    git(d, 'commit', '-q', '-m', 'base');
  }
  for (const [i, change] of changes.entries()) {
    for (const [rel, text] of Object.entries(change)) write(d, rel, text);
    git(d, 'add', '-A');
    git(d, 'commit', '-q', '-m', `change ${i + 1}`);
  }
  return d;
}

const reviewPlan = (d, ...args) => spawnSync('node', ['tooling/speckit/bin/review-plan.mjs', ...args], { cwd: d, encoding: 'utf8' });

// Parses a stdout line without throwing, so a wrong output is an assertion failure.
function parsed(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// The lenses `phase 2` prints; asserts exit 0 and ok.
function phaseLenses(d, phase = '2') {
  const r = reviewPlan(d, 'phase', phase);
  assert.equal(r.status, 0, `exit 0 expected, stdout: ${r.stdout} stderr: ${r.stderr}`);
  const out = parsed(r.stdout);
  assert.ok(out, `one JSON line expected, got: ${r.stdout}`);
  assert.equal(out.ok, true);
  assert.equal(out.phase, phase);
  assert.ok(Array.isArray(out.lenses), 'lenses is an array');
  return out;
}

const sorted = (a) => [...a].sort();
const baseOf = (d) => readFileSync(join(d, FEATURE, 'reviews', 'phase-2', 'base.sha'), 'utf8').trim();

// A tasks.md whose phase 1 names other stacks, so a case proves only phase N's own tasks count.
const OTHER_PHASE = [task(1, SHELL_FILE, UI_FILE, DOC)];

test('US4 s1: a Rust-only phase gets rust-host plus the class review lenses', () => {
  const d = fixture({ phases: { 1: OTHER_PHASE, 2: [task(2, CRATE_SRC), task(3, CRATE_TEST, TAURI)] } });
  assert.deepEqual(phaseLenses(d).lenses, ['rust-host']);
  const g = fixture({ cls: 'governance-security', areas: ['security'], phases: { 1: OTHER_PHASE, 2: [task(2, CRATE_SRC)] } });
  assert.deepEqual(sorted(phaseLenses(g).lenses), ['rust-host', 'security'], 'the class review lens security is always kept');
});

test('US4 s2: a mission-ui-only phase gets lit, a mission-shell-only phase gets svelte, neither gets frontend', () => {
  const ui = phaseLenses(fixture({ phases: { 1: [task(1, SHELL_FILE)], 2: [task(2, UI_FILE, UI_TEST)] } }));
  assert.deepEqual(ui.lenses, ['lit']);
  const shell = phaseLenses(fixture({ phases: { 1: [task(1, UI_FILE)], 2: [task(2, SHELL_FILE)] } }));
  assert.deepEqual(shell.lenses, ['svelte']);
});

test('US4 s3: a mixed phase gets the stack lens of every stack it touches', () => {
  const out = phaseLenses(fixture({ phases: { 2: [task(2, CRATE_SRC, UI_FILE), task(3, SHELL_FILE, DOC)] } }));
  assert.deepEqual(sorted(out.lenses), ['lit', 'rust-host', 'svelte']);
  assert.ok(!out.lenses.includes('frontend'));
});

test('US4 s5: a mission-ui-only phase gets lit while lit-lilly is not a configured specialist', () => {
  const routing = JSON.parse(readFileSync(join(root, GOV, 'routing.json'), 'utf8'));
  assert.ok(!routing.specialists.some((s) => s.profile === 'lit-lilly'), 'precondition: lit-lilly has no routing entry');
  assert.deepEqual(phaseLenses(fixture({ phases: { 2: [task(2, UI_FILE)] } })).lenses, ['lit']);
});

test('US4 s6: a docs-only phase whose diff since base.sha changes a crates file gets rust-host from the diff', () => {
  const quiet = phaseLenses(fixture({ phases: { 2: [task(2, DOC)] } }));
  assert.ok(!quiet.lenses.includes('rust-host'), 'without the diff there is no Rust path');
  const out = phaseLenses(fixture({ phases: { 2: [task(2, DOC)] }, changes: [{ [CRATE_SRC]: 'pub fn a() {}\n' }] }));
  assert.ok(out.lenses.includes('rust-host'), `rust-host expected from the diff, got ${out.lenses}`);
  assert.deepEqual(out.paths, [CRATE_SRC, DOC], 'the phase paths are the tasks paths and the changed files');
});

test('US4 s7: cross-runtime-contract with area lit on a mission-ui phase gets lit and contract, not frontend', () => {
  const out = phaseLenses(fixture({ cls: 'cross-runtime-contract', areas: ['contract', 'rust-host', 'lit'], phases: { 2: [task(2, UI_FILE)] } }));
  assert.deepEqual(sorted(out.lenses), ['contract', 'lit'], 'the required frontend group counts as satisfied by lit');
  assert.ok(!out.lenses.includes('frontend'));
});

test('cross-runtime-contract without any of frontend, lit, svelte fails closed', () => {
  const d = fixture({ cls: 'cross-runtime-contract', areas: ['contract', 'rust-host'], phases: { 2: [task(2, UI_FILE)] } });
  const r = reviewPlan(d, 'phase', '2');
  assert.equal(r.status, 1, `exit 1 expected, stdout: ${r.stdout}`);
  const out = parsed(r.stdout);
  assert.equal(out?.ok, false);
  assert.match(out.problems.join(' '), /frontend.*lit.*svelte/);
});

test('US4 s8: areas suggests frontend for a new package and lit, not frontend, for mission-ui', () => {
  const areasOf = (d) => parsed(reviewPlan(d, 'areas', baseOf(d)).stdout)?.areas;
  const both = areasOf(fixture({ changes: [{ [NEW_PKG]: 'export {};\n', [UI_FILE]: 'export {};\n' }] }));
  assert.ok(both?.includes('frontend'), `frontend expected for the new package, got ${both}`);
  assert.ok(both.includes('lit'), `lit expected for mission-ui, got ${both}`);
  const ui = areasOf(fixture({ changes: [{ [UI_FILE]: 'export {};\n' }] }));
  assert.ok(ui?.includes('lit'), `lit expected, got ${ui}`);
  assert.ok(!ui.includes('frontend'), `no frontend for a mission-ui-only change, got ${ui}`);
  assert.ok(!ui.includes('svelte'));
  const shell = areasOf(fixture({ changes: [{ [SHELL_FILE]: '<p></p>\n' }] }));
  assert.ok(shell?.includes('svelte'), `svelte expected, got ${shell}`);
  assert.ok(!shell.includes('frontend'), `no frontend for a mission-shell-only change, got ${shell}`);
  assert.ok(!shell.includes('lit'));
});

test('US4 s9: approved areas frontend and lit on a mission-ui-only phase give lit and not frontend', () => {
  const out = phaseLenses(fixture({ areas: ['frontend', 'lit'], phases: { 2: [task(2, UI_FILE)] }, changes: [{ [UI_TEST]: 'x\n' }] }));
  assert.deepEqual(out.lenses, ['lit']);
  assert.ok(out.dropped_areas.includes('frontend'), 'frontend is reported as dropped for this phase');
});

// specs/030 plan D18: the Lit package of the Rules screens has the lens of mission-ui.
test('a phase that changes only packages/studio-rules gets lit and not frontend', () => {
  const planned = phaseLenses(fixture({ phases: { 1: [task(1, SHELL_FILE)], 2: [task(2, RULES_FILE, RULES_TEST)] } }));
  assert.deepEqual(planned.lenses, ['lit'], 'from the paths of the tasks');
  const approved = phaseLenses(fixture({ areas: ['frontend', 'lit'], phases: { 2: [task(2, RULES_FILE)] }, changes: [{ [RULES_TEST]: 'x\n' }] }));
  assert.deepEqual(approved.lenses, ['lit'], 'with both areas approved');
  assert.ok(approved.dropped_areas.includes('frontend'), 'frontend is reported as dropped for this phase');
});

test('areas suggests lit, not frontend and not svelte, for a change of only packages/studio-rules', () => {
  const d = fixture({ changes: [{ [RULES_FILE]: 'export {};\n' }] });
  const areas = parsed(reviewPlan(d, 'areas', baseOf(d)).stdout)?.areas;
  assert.ok(areas?.includes('lit'), `lit expected, got ${areas}`);
  assert.ok(!areas.includes('frontend'), `no frontend, got ${areas}`);
  assert.ok(!areas.includes('svelte'), `no svelte, got ${areas}`);
});

test('a phase on another package keeps the approved frontend lens and gets no stack lens', () => {
  assert.deepEqual(phaseLenses(fixture({ areas: ['frontend', 'lit'], phases: { 2: [task(2, NEW_PKG)] } })).lenses, ['frontend']);
});

test('the lit lens text names both Lit packages', () => {
  for (const name of ['mission-ui', 'studio-rules']) assert.ok(classes().lenses.lit.includes(p('packages', name)), `the lit lens does not name ${name}`);
});

test('an approved area lens without area_paths is kept on every phase', () => {
  const out = phaseLenses(fixture({ areas: ['testability'], phases: { 2: [task(2, UI_FILE)] } }));
  assert.deepEqual(sorted(out.lenses), ['lit', 'testability']);
});

test('an approved area lens whose area_paths match a changed file is kept', () => {
  const out = phaseLenses(fixture({ areas: ['docs-hygiene'], phases: { 2: [task(2, CRATE_SRC)] }, changes: [{ [DOC]: '# Guide\n' }] }));
  assert.deepEqual(sorted(out.lenses), ['docs-hygiene', 'rust-host']);
});

test('US4 s11: docs-hygiene is not applied to a crates-only phase for its tasks.md tick and review records', () => {
  const d = fixture({
    areas: ['docs-hygiene'],
    phases: { 2: [task(2, CRATE_SRC, TASKS_FILE)] },
    changes: [
      { [CRATE_SRC]: 'pub fn a() {}\n' },
      { [TASKS_FILE]: tasksText({ 2: [task(2, CRATE_SRC, TASKS_FILE).replace('- [ ]', '- [X]')] }) },
      { [REVIEW_RECORD]: '---\nphase: 2\n---\n', [OP_RECORD]: '# Op\n' },
    ],
  });
  const out = phaseLenses(d);
  assert.deepEqual(out.lenses, ['rust-host']);
  assert.deepEqual(out.paths, [CRATE_SRC], 'feature-record paths are dropped from both halves');
});

test('phase N fails closed without base.sha, for a phase tasks.md lacks, and on a bad argument', () => {
  const noBase = fixture({ phases: { 2: [task(2, CRATE_SRC)] }, base: false });
  const r1 = reviewPlan(noBase, 'phase', '2');
  assert.equal(r1.status, 1, `exit 1 without base.sha, stdout: ${r1.stdout} stderr: ${r1.stderr}`);
  assert.equal(parsed(r1.stdout)?.ok, false);
  assert.match(parsed(r1.stdout).problems.join(' '), /base\.sha/);
  const d = fixture({ phases: { 2: [task(2, CRATE_SRC)] } });
  const r2 = reviewPlan(d, 'phase', '7');
  assert.equal(r2.status, 1, `exit 1 for a missing phase, stdout: ${r2.stdout}`);
  assert.equal(parsed(r2.stdout)?.ok, false);
  const r3 = reviewPlan(d, 'phase', '0');
  assert.equal(r3.status, 2, 'exit 2 on a usage error');
  const r4 = reviewPlan(d, 'phase', '2');
  assert.equal(r4.status, 0, `the same fixture with a good argument works, stderr: ${r4.stderr}`);
});

// Config cases (T028): the committed classes.json.

// The clauses of a lens text: split at the colon and commas, trailing period dropped.
const clauses = (text) => text.split(/[:,]/).map((s) => s.trim().replace(/\.$/, '')).filter(Boolean);

test('lit and svelte lens texts contain every clause of frontend plus their stack additions', () => {
  const { lenses } = classes();
  const frontend = clauses(lenses.frontend ?? '');
  assert.ok(frontend.length >= 5, `frontend has its clauses, got ${frontend.length}`);
  for (const name of ['lit', 'svelte']) {
    const text = lenses[name];
    assert.equal(typeof text, 'string', `lens ${name} exists`);
    for (const c of frontend) assert.ok(text.includes(c), `lens ${name} contains frontend's clause "${c}"`);
    assert.ok(text.length > lenses.frontend.length, `lens ${name} adds to frontend's text`);
  }
  for (const add of [/visual baselines/i, /accessib/i, /properties in/i, /events out/i]) assert.match(lenses.lit, add);
  for (const add of [/runes/i, /svelte-check/, /intent table/i, /client port/i]) assert.match(lenses.svelte, add);
});

test('stack_lenses names rust-host, lit and svelte, each with a lens and an area_paths entry', () => {
  const c = classes();
  assert.deepEqual(c.stack_lenses, ['rust-host', 'lit', 'svelte']);
  for (const name of c.stack_lenses) {
    assert.equal(typeof c.lenses[name], 'string', `lens ${name} exists`);
    const entry = c.area_paths.find((e) => e.area === name);
    assert.ok(entry && entry.patterns.length > 0, `area_paths has an entry for ${name}`);
  }
});

test('area_paths: lit and svelte own their packages, frontend excludes them and keeps its other patterns', () => {
  const c = classes();
  const of = (area) => c.area_paths.find((e) => e.area === area)?.patterns;
  assert.deepEqual(of('lit'), [p('packages', 'mission-ui', '**'), p('packages', 'studio-rules', '**')]);
  assert.deepEqual(of('svelte'), [p('packages', 'mission-shell', '**')]);
  const frontend = of('frontend') ?? [];
  for (const pat of [p('packages', '**'), `!${p('packages', 'mission-ui', '**')}`, `!${p('packages', 'mission-shell', '**')}`,
    `!${p('packages', 'studio-rules', '**')}`,
    p('apps', 'storybook', '**'), p('eslint-rules', '**'), 'stylelint.config.mjs', 'eslint*.mjs']) {
    assert.ok(frontend.includes(pat), `frontend keeps or gains ${pat}`);
  }
  assert.equal(frontend.length, 8, 'no other frontend pattern was added or removed');
});

test('cross-runtime-contract requires contract, rust-host and any one of frontend, lit, svelte', async () => {
  const mod = await import(pathToFileURL(join(root, 'tooling/speckit/bin/review-plan.mjs')).href).catch(() => null);
  assert.ok(mod, 'review-plan.mjs loads');
  const gov = mod.loadGovernance();
  const group = ['frontend', 'lit', 'svelte'];
  assert.deepEqual(gov.classes.classes['cross-runtime-contract'].required_areas, ['contract', 'rust-host', group]);
  for (const member of group) {
    const pl = mod.plan(gov, 'cross-runtime-contract', ['contract', 'rust-host', member]);
    assert.deepEqual(pl.missing_required_areas, [], `${member} satisfies the group`);
    assert.ok(pl.review_lenses.includes(member));
    for (const other of group.filter((m) => m !== member)) {
      assert.ok(!pl.review_lenses.includes(other), `${other} is not added when the feature holds ${member}`);
      assert.ok(!pl.areas.includes(other));
    }
  }
  const none = mod.plan(gov, 'cross-runtime-contract', ['contract', 'rust-host']);
  assert.deepEqual(none.missing_required_areas, [group], 'the unmet group is reported as missing');
  for (const m of group) assert.ok(!none.review_lenses.includes(m) && !none.areas.includes(m), `${m} is not added`);
});
