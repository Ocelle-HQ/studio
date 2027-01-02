// Red cases of contracts/no-copy.md § Tests (FR-017, research R12). Each case builds a small scratch repository (a few
// tracked files per side) and runs the check on it, by importing no-copy.mjs directly (analysis U6) or as a command;
// only the first case reads the real checkout. Every "not flagged" case carries a control that is flagged, so a check
// that reports nothing fails here too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { NO_COPY_WINDOW, ROOT, normalize, runNoCopy, slugOf } from './no-copy.mjs';

const CLI = join(ROOT, 'scripts/spec-kit-contract/no-copy.mjs');
const RAW = 'contracts/spec-kit/fixtures/raw/demo';
const MODEL = 'contracts/spec-kit/fixtures/model/demo';

const gitEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
const git = (root, ...args) => {
  const r = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', env: gitEnv() });
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
};

/** A paragraph of 262 characters, as a Studio research.md would hold it; no stock file has it. */
const PARAGRAPH =
  'Decision: the ledger keeps one row per harvest crate, keyed by the picker and the field, and the nightly export ' +
  'writes the rows in the order the crates were weighed, so that a buyer who reads the export sees the same order as ' +
  'the scale printout at the gate.';

/** Text the stock /speckit.specify prompt holds and every generated spec quality checklist repeats. */
const STOCK_CHECKLIST = [
  '## Content Quality',
  '',
  '- [ ] No implementation details (languages, frameworks, APIs)',
  '- [ ] Focused on user value and business needs',
  '- [ ] Written for non-technical stakeholders',
  '- [ ] All mandatory sections completed',
  '',
  '## Requirement Completeness',
  '',
  '- [ ] No [NEEDS CLARIFICATION] markers remain',
  '- [ ] Requirements are testable and unambiguous',
  '',
].join('\n');

/** The base scratch tree: every side present, nothing copied. */
function baseFiles() {
  return {
    [`${RAW}/.agent-commands/speckit.specify.md`]: `# Specify\n\nWrite the checklist:\n\n${STOCK_CHECKLIST}\nDone.\n`,
    [`${RAW}/.specify/templates/spec-template.md`]: '# Feature Specification: [FEATURE NAME]\n\n## User Scenarios\n',
    [`${RAW}/specs/001-garden-plan/spec.md`]: '# Feature Specification: Garden plan\n\nPlot owners sketch their beds.\n',
    [`${MODEL}/feature.yaml`]: 'op: getFeature\nparams:\n  featureId: 001-garden-plan\n',
    'contracts/spec-kit/fixtures/PROVENANCE.md': '# Provenance\n\nGenerated in a scratch directory.\n',
    'specs/005-alpha-thing/research.md': `# Research\n\n${PARAGRAPH}\n\nMore notes follow here.\n`,
    'specs/005-alpha-thing/checklists/requirements.md': `# Specification Quality Checklist: Alpha\n\n${STOCK_CHECKLIST}`,
    'ops/001-dock-repair/README.md': '# Dock repair\n\nReplace two planks.\n',
    'triage/007-beta-idea.md': '# Beta idea\n\nA short triage record.\n',
    '.specify/templates/plan-template.md': '# Implementation Plan: [FEATURE]\n\n## Summary\n',
  };
}

/** A scratch repository holding `files` (path -> text, or null to leave a base file out), all tracked. */
function scratch(t, files = {}) {
  const root = mkdtempSync(join(tmpdir(), 'spec-kit-no-copy-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q');
  for (const [rel, text] of Object.entries({ ...baseFiles(), ...files })) {
    if (text === null) continue;
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), text);
  }
  git(root, 'add', '-A');
  return root;
}

function cli(root, extraEnv = {}) {
  // process.env spread, so NODE_OPTIONS (the story runner's hook) reaches the child; the GIT_* variables are dropped.
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith('GIT_')) delete env[k];
  delete env.NODE_TEST_CONTEXT;
  Object.assign(env, extraEnv);
  const r = spawnSync(process.execPath, [CLI, root], { encoding: 'utf8', env });
  return { code: r.status, out: `${r.stdout}${r.stderr}` };
}

const bodies = (result) => result.findings.filter((f) => f.kind === 'body');
const names = (result) => result.findings.filter((f) => f.kind === 'name');

test('the module states the window and the normalization of contracts/no-copy.md', () => {
  assert.equal(NO_COPY_WINDOW, 200);
  assert.equal(normalize('  a\r\nb \t\n\n c  '), 'a b c');
  assert.equal(normalize('Case Kept'), 'Case Kept');
  assert.equal(slugOf('001-photo-albums'), 'photo-albums');
  assert.equal(slugOf('20260319-143022-user-auth'), 'user-auth');
  assert.equal(slugOf('007-beta-idea.md'), 'beta-idea');
  assert.equal(slugOf('01-short-prefix'), null);
  assert.equal(slugOf('spec.md'), null);
});

test('the clean corpus of the checkout passes, over non-empty sides', () => {
  const result = runNoCopy({ root: ROOT });
  assert.deepEqual(result.findings, [], result.lines.join('\n'));
  assert.equal(result.code, 0, result.lines.join('\n'));
  const m = /^no-copy: 0 findings \((\d+) corpus files, (\d+) Studio files, (\d+) stock-set files\)$/.exec(result.lines.at(-1) ?? '');
  assert.ok(m, result.lines.join('\n'));
  assert.ok(Number(m[1]) > 0 && Number(m[2]) > 0 && Number(m[3]) > 0, result.lines.at(-1));
});

test('a clean scratch tree passes and counts its sides', (t) => {
  const result = runNoCopy({ root: scratch(t) });
  assert.equal(result.code, 0, result.lines.join('\n'));
  assert.deepEqual(result.findings, []);
  assert.equal(result.lines.at(-1), 'no-copy: 0 findings (5 corpus files, 4 Studio files, 3 stock-set files)');
});

test('a Studio feature directory name used as a corpus directory fails, as a name copy', (t) => {
  const corpus = `${RAW}/specs/003-alpha-thing/spec.md`;
  const result = runNoCopy({ root: scratch(t, { [corpus]: '# Feature Specification: Alpha\n\nA different body.\n' }) });
  assert.equal(result.code, 1, result.lines.join('\n'));
  assert.deepEqual(names(result).map((f) => [f.corpus, f.studio]), [[corpus, 'specs/005-alpha-thing']]);
  assert.ok(result.lines.includes(`no-copy: ${corpus}: feature name copied from specs/005-alpha-thing`), result.lines.join('\n'));
});

test('a name copy of a triage file (.md dropped) and of a timestamp prefix fails', (t) => {
  const fromTriage = `${RAW}/specs/002-beta-idea/spec.md`;
  const fromOps = `${MODEL}/20260101-120000-dock-repair/feature.yaml`;
  const result = runNoCopy({ root: scratch(t, { [fromTriage]: 'one\n', [fromOps]: 'two\n' }) });
  assert.equal(result.code, 1, result.lines.join('\n'));
  const pairs = names(result).map((f) => [f.corpus, f.studio]).sort();
  assert.deepEqual(pairs, [[fromOps, 'ops/001-dock-repair'], [fromTriage, 'triage/007-beta-idea.md']].sort());
});

test('a paragraph of 250 characters or more from a Studio research.md, pasted into a corpus file, fails as a body copy', (t) => {
  assert.ok(PARAGRAPH.length >= 250);
  const corpus = `${MODEL}/feature.yaml`;
  const result = runNoCopy({ root: scratch(t, { [corpus]: `op: getFeature\nnote: |\n  ${PARAGRAPH}\n` }) });
  assert.equal(result.code, 1, result.lines.join('\n'));
  const [hit, ...rest] = bodies(result);
  assert.deepEqual(rest, []);
  assert.equal(hit.corpus, corpus);
  assert.equal(hit.studio, 'specs/005-alpha-thing/research.md');
  assert.ok(hit.chars >= 250, `chars ${hit.chars}`);
  const line = result.lines.find((l) => l.includes('text copied from'));
  assert.equal(line, `no-copy: ${corpus}: text copied from specs/005-alpha-thing/research.md (${hit.chars} chars)`);
  assert.ok(!result.lines.some((l) => l.includes('harvest crate')), 'the output prints no matched text');
});

test('whitespace and line endings do not hide a body copy', (t) => {
  const reflowed = PARAGRAPH.replace(/ /g, '\r\n   ');
  const corpus = `${RAW}/specs/001-garden-plan/plan.md`;
  const result = runNoCopy({ root: scratch(t, { [corpus]: `# Plan\n\n${reflowed}\n` }) });
  assert.equal(result.code, 1, result.lines.join('\n'));
  assert.deepEqual(bodies(result).map((f) => [f.corpus, f.studio]), [[corpus, 'specs/005-alpha-thing/research.md']]);
});

test('the stock quality-checklist text, in a raw tree and in specs/*/checklists/requirements.md, does not fail', (t) => {
  const corpus = `${RAW}/specs/001-garden-plan/checklists/requirements.md`;
  const text = `# Specification Quality Checklist: Garden plan\n\n${STOCK_CHECKLIST}`;
  assert.ok(normalize(STOCK_CHECKLIST).length >= 250);
  const stock = runNoCopy({ root: scratch(t, { [corpus]: text }) });
  assert.equal(stock.code, 0, stock.lines.join('\n'));
  assert.deepEqual(stock.findings, []);
  // Control: without the stock prompt the same text is a body copy.
  const control = runNoCopy({ root: scratch(t, { [corpus]: text, [`${RAW}/.agent-commands/speckit.specify.md`]: 'Specify.\n' }) });
  assert.equal(control.code, 1, control.lines.join('\n'));
  assert.deepEqual(bodies(control).map((f) => [f.corpus, f.studio]), [[corpus, 'specs/005-alpha-thing/checklists/requirements.md']]);
});

test('the ticked stock checklist, in a raw tree and in specs/*/checklists/requirements.md, does not fail (review R1-02)', (t) => {
  // The stock prompt tells the agent to tick each item it validates, so a generated checklist holds `- [x]` where the
  // stock set holds `- [ ]`. The checkbox state is normalized before the comparison (operator answer A).
  const ticked = STOCK_CHECKLIST.replace(/- \[ \]/g, '- [x]');
  assert.notEqual(ticked, STOCK_CHECKLIST);
  const corpus = `${RAW}/specs/001-garden-plan/checklists/requirements.md`;
  const studio = 'specs/005-alpha-thing/checklists/requirements.md';
  const files = {
    [corpus]: `# Specification Quality Checklist: Garden plan\n\n${ticked}`,
    [studio]: `# Specification Quality Checklist: Alpha\n\n${ticked.replace(/- \[x\]/, '- [X]').replace(/\n/g, '\r\n')}`,
  };
  const stock = runNoCopy({ root: scratch(t, files) });
  assert.equal(stock.code, 0, stock.lines.join('\n'));
  assert.deepEqual(stock.findings, []);
  // Control: without the stock prompt the same ticked text is a body copy.
  const control = runNoCopy({ root: scratch(t, { ...files, [`${RAW}/.agent-commands/speckit.specify.md`]: 'Specify.\n' }) });
  assert.equal(control.code, 1, control.lines.join('\n'));
  assert.deepEqual(bodies(control).map((f) => [f.corpus, f.studio]), [[corpus, studio]]);
});

test('the checkbox state hides no body copy: a ticked copy of unticked Studio task lines is still found (review R1-02)', (t) => {
  const tasks = PARAGRAPH.split(', ').map((part, i) => `- [ ] T00${i + 1} ${part}`).join('\n');
  assert.ok(normalize(tasks).length >= 250);
  const corpus = `${RAW}/specs/001-garden-plan/tasks.md`;
  const files = { 'specs/005-alpha-thing/tasks.md': `# Tasks\n\n${tasks}\n`, [corpus]: `# Tasks\n\n${tasks.replace(/- \[ \]/g, '- [x]')}\n` };
  const result = runNoCopy({ root: scratch(t, files) });
  assert.equal(result.code, 1, result.lines.join('\n'));
  assert.deepEqual(bodies(result).map((f) => [f.corpus, f.studio]), [[corpus, 'specs/005-alpha-thing/tasks.md']]);
});

test("text found only in Studio's .specify/templates/ is stock too", (t) => {
  const corpus = `${RAW}/specs/001-garden-plan/plan.md`;
  const files = { [corpus]: `# Plan\n\n${PARAGRAPH}\n`, '.specify/templates/plan-template.md': `# Implementation Plan\n\n${PARAGRAPH}\n` };
  const result = runNoCopy({ root: scratch(t, files) });
  assert.equal(result.code, 0, result.lines.join('\n'));
  assert.deepEqual(result.findings, []);
  // Control: without the template holding it, the paragraph is a body copy.
  const control = runNoCopy({ root: scratch(t, { [corpus]: `# Plan\n\n${PARAGRAPH}\n` }) });
  assert.equal(control.code, 1, control.lines.join('\n'));
});

test('a 199-character shared run does not fail; a 200-character one does', (t) => {
  const run = (n) => PARAGRAPH.replace(/\s/g, '_').slice(0, n);
  for (const [n, code] of [[199, 0], [200, 1]]) {
    const shared = run(n);
    assert.equal(normalize(shared).length, n);
    const files = {
      'specs/005-alpha-thing/research.md': `Q${shared}R\n`,
      [`${MODEL}/feature.yaml`]: `J${shared}K\n`,
    };
    const result = runNoCopy({ root: scratch(t, files) });
    assert.equal(result.code, code, `${n} chars: ${result.lines.join('\n')}`);
    assert.equal(bodies(result).length, code, `${n} chars`);
    if (code) assert.equal(bodies(result)[0].chars, 200);
  }
});

test('an untracked file dropped into the corpus is not seen', (t) => {
  const root = scratch(t);
  writeFileSync(join(root, MODEL, 'untracked.yaml'), `${PARAGRAPH}\n`);
  const result = runNoCopy({ root });
  assert.equal(result.code, 0, result.lines.join('\n'));
  // Control: the same file, tracked, is a body copy.
  git(root, 'add', '-A');
  assert.equal(runNoCopy({ root }).code, 1);
});

test('an empty corpus exits 2', (t) => {
  const files = Object.fromEntries(Object.keys(baseFiles()).filter((k) => k.startsWith('contracts/')).map((k) => [k, null]));
  const result = runNoCopy({ root: scratch(t, files) });
  assert.equal(result.code, 2, result.lines.join('\n'));
  assert.match(result.lines.join('\n'), /no-copy: fail closed: .*corpus/);
});

test('an empty Studio side exits 2', (t) => {
  const files = Object.fromEntries(Object.keys(baseFiles()).filter((k) => /^(specs|ops|triage)\//.test(k)).map((k) => [k, null]));
  const result = runNoCopy({ root: scratch(t, files) });
  assert.equal(result.code, 2, result.lines.join('\n'));
  assert.match(result.lines.join('\n'), /no-copy: fail closed: .*Studio/);
});

test('an empty stock set exits 2', (t) => {
  const files = { [`${RAW}/.agent-commands/speckit.specify.md`]: null, [`${RAW}/.specify/templates/spec-template.md`]: null, '.specify/templates/plan-template.md': null };
  const result = runNoCopy({ root: scratch(t, files) });
  assert.equal(result.code, 2, result.lines.join('\n'));
  assert.match(result.lines.join('\n'), /no-copy: fail closed: .*stock/);
});

test('as a command: exit 1 and the finding on a seeded copy, exit 0 and the clean line without it', (t) => {
  const seeded = cli(scratch(t, { [`${MODEL}/feature.yaml`]: `${PARAGRAPH}\n` }));
  assert.equal(seeded.code, 1, seeded.out);
  assert.match(seeded.out, /^no-copy: contracts\/spec-kit\/fixtures\/model\/demo\/feature\.yaml: text copied from specs\/005-alpha-thing\/research\.md \(\d+ chars\)$/m);
  const root = scratch(t);
  unlinkSync(join(root, 'ops/001-dock-repair/README.md'));
  git(root, 'add', '-A');
  const clean = cli(root);
  assert.equal(clean.code, 0, clean.out);
  assert.match(clean.out, /^no-copy: 0 findings \(5 corpus files, 3 Studio files, 3 stock-set files\)$/m);
  assert.ok(!clean.out.includes('text copied from') && !clean.out.includes('feature name copied from'), clean.out);
});

test('as a command: git comes from a fixed location, never from PATH (SonarCloud S4036)', (t) => {
  // A PATH that holds only a git which always fails: the check must not run it.
  const bin = mkdtempSync(join(tmpdir(), 'spec-kit-no-copy-path-'));
  t.after(() => rmSync(bin, { recursive: true, force: true }));
  writeFileSync(join(bin, 'git'), '#!/bin/sh\necho "the git on PATH ran" >&2\nexit 97\n');
  chmodSync(join(bin, 'git'), 0o755);
  const clean = cli(scratch(t), { PATH: bin });
  assert.equal(clean.code, 0, clean.out);
  assert.match(clean.out, /^no-copy: 0 findings \(5 corpus files, 4 Studio files, 3 stock-set files\)$/m);
  assert.ok(!clean.out.includes('the git on PATH ran'), clean.out);
});
