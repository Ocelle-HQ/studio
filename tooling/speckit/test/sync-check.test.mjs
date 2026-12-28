// Tests for tooling/speckit/bin/sync-check.mjs: the committed install must pass, and each kind of drift must fail.
// Run: node --test tooling/speckit/test/sync-check.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { check, loopBounds, parseExtension, sectionField, sectionLines, splitFrontmatter } from '../bin/sync-check.mjs';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

// A copy of just the trees the check reads, symlinks kept as symlinks.
function fixture() {
  const d = mkdtempSync(join(tmpdir(), 'sync-check-'));
  temps.push(d);
  for (const p of ['tooling/speckit', '.specify', '.claude/skills', '.claude/agents']) {
    mkdirSync(dirname(join(d, p)), { recursive: true });
    cpSync(join(repo, p), join(d, p), { recursive: true, verbatimSymlinks: true });
  }
  return d;
}
const problems = (d) => check(d).problems;
const hasProblem = (d, re) => {
  const p = problems(d);
  assert.ok(p.some((x) => re.test(x)), `expected a problem matching ${re}, got:\n${p.join('\n')}`);
};

test('the committed install is in sync', () => {
  assert.deepEqual(problems(fixture()), []);
});

test('the CLI exits 0 in sync and prints JSON with --json', () => {
  const out = execFileSync(process.execPath, [join(repo, 'tooling/speckit/bin/sync-check.mjs'), '--json'], { encoding: 'utf8' });
  assert.deepEqual(JSON.parse(out), { ok: true, problems: [] });
});

test('a hand edit of an installed script is drift', () => {
  const d = fixture();
  appendFileSync(join(d, '.specify/extensions/story/scripts/verdict.sh'), '\n# edited\n');
  hasProblem(d, /extension story: scripts\/verdict\.sh differs/);
});

test('a canonical edit without reinstall is drift', () => {
  const d = fixture();
  appendFileSync(join(d, 'tooling/speckit/extensions/squad/scripts/evidence.mjs'), '\n// edited\n');
  hasProblem(d, /extension squad: scripts\/evidence\.mjs differs/);
});

test('a lost executable bit is drift', () => {
  const d = fixture();
  chmodSync(join(d, '.specify/extensions/triage/scripts/status.sh'), 0o644);
  hasProblem(d, /status\.sh has a different executable bit/);
});

test('an extra installed file is drift', () => {
  const d = fixture();
  writeFileSync(join(d, '.specify/extensions/story/scripts/extra.sh'), '#!/bin/sh\n');
  hasProblem(d, /extra file scripts\/extra\.sh/);
});

test('a skill that is a copy instead of a symlink is drift', () => {
  const d = fixture();
  const link = join(d, '.claude/skills/speckit-story-review/SKILL.md');
  const text = readFileSync(link, 'utf8');
  unlinkSync(link);
  writeFileSync(link, text);
  hasProblem(d, /speckit-story-review.*is a file, not a symlink/);
});

test('a symlink pointing at the wrong render is drift', () => {
  const d = fixture();
  const link = join(d, '.claude/skills/speckit-story-review/SKILL.md');
  unlinkSync(link);
  symlinkSync('../../../.specify/extensions/story/.specify-dev/agent-commands/claude/speckit-story-fix/SKILL.md', link);
  hasProblem(d, /speckit-story-review: symlink does not resolve/);
});

test('a render whose body differs from its source is drift', () => {
  const d = fixture();
  appendFileSync(join(d, '.specify/extensions/story/.specify-dev/agent-commands/claude/speckit-story-fix/SKILL.md'), '\nextra line\n');
  hasProblem(d, /render speckit-story-fix: body differs/);
});

test('a missing render is drift', () => {
  const d = fixture();
  rmSync(join(d, '.specify/extensions/squad/.specify-dev/agent-commands/claude/speckit-squad-lens'), { recursive: true });
  hasProblem(d, /render speckit-squad-lens: .* is missing/);
});

test('a registry version or hash mismatch is drift; installed_at is ignored', () => {
  const d = fixture();
  const p = join(d, '.specify/extensions/.registry');
  const reg = JSON.parse(readFileSync(p, 'utf8'));
  reg.extensions.story.installed_at = '1999-01-01T00:00:00+00:00';
  writeFileSync(p, JSON.stringify(reg));
  assert.deepEqual(problems(d), []);
  reg.extensions.story.version = '0.0.1';
  reg.extensions.triage.manifest_hash = 'sha256:00';
  writeFileSync(p, JSON.stringify(reg));
  hasProblem(d, /registry: story is version 0\.0\.1/);
  hasProblem(d, /registry: triage manifest_hash/);
});

test('an edited workflow copy or an unknown installed workflow is drift', () => {
  const d = fixture();
  appendFileSync(join(d, '.specify/workflows/studio-story/workflow.yml'), '\n# edited\n');
  mkdirSync(join(d, '.specify/workflows/rogue'));
  hasProblem(d, /workflow studio-story: installed copy differs/);
  hasProblem(d, /workflow rogue: installed but has no canonical source/);
});

test('an edited core skill is drift', () => {
  const d = fixture();
  appendFileSync(join(d, '.claude/skills/speckit-plan/SKILL.md'), '\nedited\n');
  hasProblem(d, /core: \.claude\/skills\/speckit-plan\/SKILL\.md was edited/);
});

test('a version mismatch is drift', () => {
  const d = fixture();
  writeFileSync(join(d, 'tooling/speckit/VERSION'), '9.9.9\n');
  hasProblem(d, /version: installed Spec Kit is .*, tooling\/speckit\/VERSION is 9\.9\.9/);
});

test('the Spec Kit source is pinned to a commit and its Python dependencies to exact versions (review N2)', () => {
  let d = fixture();
  writeFileSync(join(d, 'tooling/speckit/COMMIT'), 'v1.4.8\n');
  hasProblem(d, /pin: tooling\/speckit\/COMMIT must be a full 40-character commit sha/);
  d = fixture();
  rmSync(join(d, 'tooling/speckit/constraints.txt'));
  hasProblem(d, /pin: tooling\/speckit\/constraints\.txt is missing/);
  d = fixture();
  appendFileSync(join(d, 'tooling/speckit/constraints.txt'), 'rich>=13\n');
  hasProblem(d, /pin: constraints\.txt line 'rich>=13' is not name==version/);
});

test('the Ocelle run and land skills exist and name only installed workflows and existing profiles', () => {
  let d = fixture();
  rmSync(join(d, '.claude/skills/ocelle-run'), { recursive: true });
  hasProblem(d, /skills: \.claude\/skills\/ocelle-run\/SKILL\.md is missing/);
  d = fixture();
  appendFileSync(join(d, '.claude/skills/ocelle-run/SKILL.md'), '\nThen run the `studio-nope` workflow.\n');
  hasProblem(d, /skills: ocelle-run names workflow studio-nope, which is not installed/);
  d = fixture();
  appendFileSync(join(d, '.claude/skills/ocelle-land/SKILL.md'), '\nAsk `reviewer-renate` for a second pass.\n');
  hasProblem(d, /skills: ocelle-land names profile reviewer-renate, which has no \.claude\/agents\/reviewer-renate\.md/);
  d = fixture();
  mkdirSync(join(d, '.claude/skills/studio-run'));
  writeFileSync(join(d, '.claude/skills/studio-run/SKILL.md'), '---\nname: studio-run\n---\n');
  hasProblem(d, /skills: \.claude\/skills\/studio-run is retired; the flow runs through \/ocelle-run and \/ocelle-land/);
});

test('the architect role is registered: a flow skill naming architect-andy needs .claude/agents/architect-andy.md', () => {
  let d = fixture();
  rmSync(join(d, '.claude/agents/architect-andy.md'), { force: true });
  appendFileSync(join(d, '.claude/skills/ocelle-run/SKILL.md'), '\nSend `lens=architecture` to `architect-andy`.\n');
  hasProblem(d, /skills: ocelle-run names profile architect-andy, which has no \.claude\/agents\/architect-andy\.md/);
  d = fixture();
  writeFileSync(join(d, '.claude/agents/architect-andy.md'), '---\nname: architect-andy\n---\n');
  appendFileSync(join(d, '.claude/skills/ocelle-land/SKILL.md'), '\nAsk `architect-andy` for the landing receipt.\n');
  assert.ok(!problems(d).some((p) => /architect-andy/.test(p)), problems(d).join('\n'));
});

test('a workflow loop bound that differs from bounds.json is drift', () => {
  const d = fixture();
  const p = join(d, 'tooling/speckit/governance/bounds.json');
  const b = JSON.parse(readFileSync(p, 'utf8'));
  b.review_rounds_per_batch = 4;
  writeFileSync(p, JSON.stringify(b));
  hasProblem(d, /studio-story step rounds has max_iterations 3, .*review_rounds_per_batch is 4/);
});

test('every tracked tooling/speckit/test/*.test.mjs is named in package.json test:scripts (CI runs only that list)', () => {
  const list = JSON.parse(readFileSync(join(repo, 'package.json'), 'utf8')).scripts['test:scripts'].split(/\s+/);
  const tracked = execFileSync('git', ['ls-files', '--', 'tooling/speckit/test/*.test.mjs'], { cwd: repo, encoding: 'utf8' })
    .split('\n').filter(Boolean);
  assert.ok(tracked.length > 0, 'git ls-files found no tooling/speckit/test/*.test.mjs');
  assert.deepEqual(tracked.filter((f) => !list.includes(f)), []);
});

test('missing canonical sources are a usage error', () => {
  const d = mkdtempSync(join(tmpdir(), 'sync-check-empty-'));
  temps.push(d);
  assert.match(check(d).usage, /not found/);
});

test('parsers', () => {
  assert.deepEqual(loopBounds('  - id: a\n    type: do-while\n    max_iterations: 3\n  - id: b\n    type: shell\n'), { a: '3' });
  const e = parseExtension('extension:\n  id: x\n  version: "1.2.3"\nprovides:\n  commands:\n    - name: speckit.x.y\n      file: commands/speckit.x.y.md\n');
  assert.deepEqual(e, { id: 'x', version: '1.2.3', commands: [{ name: 'speckit.x.y', file: 'commands/speckit.x.y.md' }] });
  const f = splitFrontmatter("---\nname: a\ndescription: 'it''s'\nmetadata:\n  version: 1\n---\nbody\n");
  assert.equal(f.fm.description, "it's");
  assert.equal(f.nested.metadata.version, '1');
  assert.equal(f.body, 'body\n');
});

test('sectionField reads a field inside its top-level block only, quoted or not', () => {
  const yml = 'schema_version: "1.0"\nextension:\n  id: story\n  name: Story\n  version: "0.3.0"\nrequires:\n  version: ">=1.0"\n';
  assert.equal(sectionField(yml, 'extension', 'id'), 'story');
  assert.equal(sectionField(yml, 'extension', 'version'), '0.3.0');
  assert.equal(sectionField(yml, 'requires', 'version'), '>=1.0');
  assert.equal(sectionField(yml, 'workflow', 'version'), undefined);
  assert.equal(sectionField('extension:\n  name: x\nother:\n  id: y\n', 'extension', 'id'), undefined);
});

test('sectionLines stops at the next top-level key and keeps list items', () => {
  assert.deepEqual(sectionLines('installed:\n- a\n- b\nnext: 1\n', 'installed'), ['- a', '- b']);
  assert.deepEqual(sectionLines('x: 1\n', 'installed'), []);
});

// Architect Andy in the flow (plan D7, D9; FR-017, FR-018): the rendered workflows, the flow skills and triage run
// his steps with the architecture-check.sh mode each stage uses. These read the repository as committed.
const read = (p) => readFileSync(join(repo, p), 'utf8');
// Offset of a workflow step `- id: <id>` (exact id), failing when the step is missing.
function stepAt(text, id) {
  const i = text.search(new RegExp(`^\\s*- id: ${id}\\s*$`, 'm'));
  assert.ok(i >= 0, `no step ${id}`);
  return i;
}
// Offset of a literal, failing when it is missing.
function at(text, needle, from = 0) {
  const i = text.indexOf(needle, from);
  assert.ok(i >= 0, `missing ${JSON.stringify(needle)}`);
  return i;
}
// The text from a heading line to the next heading of the same or a higher level.
function section(text, heading) {
  const start = at(text, `\n${heading}\n`) + 1;
  const level = /^#+/.exec(heading)[0].length;
  const rest = text.slice(start + heading.length);
  const end = rest.search(new RegExp(`\\n#{1,${level}} `));
  return heading + (end < 0 ? rest : rest.slice(0, end));
}

test('studio-plan-squad (installed) sends lens=architecture to architect-andy, other lenses to lens-lotte', () => {
  const wf = read('.specify/workflows/studio-plan-squad/workflow.yml');
  assert.match(wf, /lens=architecture[^\n]*`?architect-andy`?/);
  assert.match(wf, /lens-lotte/);
  assert.match(wf, /architecture-check\.sh required/);
});

test('studio-sdd (installed) runs the post-task receipt (execution-input, Andy, execution-status) before review-tasks', () => {
  const wf = read('.specify/workflows/studio-sdd/workflow.yml');
  assert.match(wf, /architect-andy/);
  const input = at(wf, 'tooling/speckit/bin/architecture-check.sh execution-input');
  const andy = at(wf, 'architect-andy', input);
  const status = at(wf, 'tooling/speckit/bin/architecture-check.sh execution-status', andy);
  assert.ok(stepAt(wf, 'analysis-status') < input, 'the post-task step follows the analysis');
  assert.ok(status < stepAt(wf, 'review-tasks'), 'the post-task step comes before review-tasks');
  assert.match(wf.slice(status, stepAt(wf, 'review-tasks')), /type: gate[\s\S]*record-gate\.sh architecture execution/);
});

test('studio-story (installed) runs Andy\'s phase step after tdd-check and before review, phase-status without --head', () => {
  const wf = read('.specify/workflows/studio-story/workflow.yml');
  const input = at(wf, 'tooling/speckit/bin/architecture-check.sh phase-input {{ inputs.phase }}');
  const andy = at(wf, 'architect-andy', input);
  const status = at(wf, 'tooling/speckit/bin/architecture-check.sh phase-status {{ inputs.phase }}', andy);
  assert.ok(stepAt(wf, 'tdd-check') < input, 'phase-input follows tdd-check');
  assert.ok(status < stepAt(wf, 'review'), 'phase-status comes before the review');
  assert.doesNotMatch(wf, /--head/, 'the workflow judges the receipt at HEAD (plan amendment, option a)');
  assert.match(wf.slice(status, stepAt(wf, 'review')), /type: gate[\s\S]*record-gate\.sh architecture phase-\{\{ inputs\.phase \}\}/);
});

test('/ocelle-run routes Andy: role row, lens fan-out, post-task step, per-round phase step, fold note, independence', () => {
  const s = read('.claude/skills/ocelle-run/SKILL.md');
  assert.match(s, /^ {3}\|[^\n]*\| `architect-andy` \| `architecture`(, `lens`)? \|$/m, 'role table row for Andy');
  assert.match(section(s, '## 2. Mission'), /lens=architecture[^\n]*`architect-andy`/);
  const tasks = s.slice(at(s, '6. **Tasks.**'), at(s, '## 3. Op'));
  assert.ok(at(tasks, 'architecture-check.sh execution-input') < at(tasks, 'architecture-check.sh execution-status'));
  assert.ok(at(tasks, 'architecture-check.sh execution-status') < at(tasks, 'record-gate.sh tasks approve'));
  assert.match(tasks, /record-gate\.sh architecture execution/);
  const impl = section(s, '## 4. Implement, by phase');
  const tdd = at(impl, '$S/tdd-check.sh N');
  const input = at(impl, '$B/architecture-check.sh phase-input N', tdd);
  const status = at(impl, '$B/architecture-check.sh phase-status N', input);
  assert.ok(status < at(impl, '"review phase N"', status), 'phase-status runs before Renata\'s round');
  assert.doesNotMatch(impl.slice(input, at(impl, '"review phase N"', status)), /phase-status N --head/);
  assert.match(impl, /exit 3 or 4/);
  assert.match(impl, /record-gate\.sh architecture phase-N/);
  const fold = impl.slice(at(impl, 'Optionally fold the phase'));
  assert.match(fold, /receipt[^\n]*decision-record commits|decision-record commits[^\n]*receipt/);
  assert.match(s, /`architect-andy`[^.]*only\s+the\s+stage,\s+the\s+round,\s+the\s+feature,\s+the\s+phase\s+and\s+the\s+paths\s+of\s+the\s+committed\s+decision\s+records/);
});

test('/ocelle-land takes the Andy landing receipt after the retrospective and before CI, and checks it at handoff', () => {
  const s = read('.claude/skills/ocelle-land/SKILL.md');
  assert.match(s, /architect-andy/);
  const hand = section(s, '## 4. Hand off');
  const retro = at(hand, '**Retrospective**');
  const input = at(hand, '$B/architecture-check.sh landing-input', retro);
  const status = at(hand, '$B/architecture-check.sh landing-status', input);
  const ci = at(hand, 'Wait for CI', status);
  assert.ok(at(hand, 'landing-status', ci) > ci, 'landing-status runs again at the CI wait');
  assert.match(hand, /record-gate\.sh architecture landing/);
  assert.match(hand, /operator round[\s\S]*phase fix[\s\S]*git merge --signoff origin\/main[\s\S]*landing-input/);
  const land = section(s, '## 2. Landing pass');
  assert.match(land.slice(at(land, '7. **Fold the history**')), /receipt and decision-record commits/);
  assert.match(land.slice(at(land, '8. **Redact**')), /never[^.]*architecture-\*\.json[^.]*decision records/);
  assert.match(s, /architecture_legacy[\s\S]{0,400}012-port-architect-andy|012-port-architect-andy[\s\S]{0,400}architecture_legacy/);
});

test('triage-tara re-triages an op with architectural impact as a mission (FR-018)', () => {
  const t = read('.claude/agents/triage-tara.md');
  assert.match(t, /architectural impact[^\n]*\bop\b[^\n]*re-triage[^\n]*mission|\bop\b[^\n]*architectural impact[^\n]*re-triage[^\n]*mission/);
});

test('docs/development-workflow.md has an Architecture review section and the fold keeps receipt and decision commits', () => {
  const doc = read('docs/development-workflow.md');
  const arch = section(doc, '## Architecture review');
  for (const word of ['architect-andy', 'architecture_legacy', '53196e3f', 'record-gate.sh architecture', 'execution', 'phase', 'landing']) {
    assert.ok(arch.includes(word), `the section names ${word}`);
  }
  assert.match(doc, /\*\*History folds:\*\*[^\n]*(\n[^\n-][^\n]*)*receipt[^\n]*(\n[^\n-][^\n]*)*decision-record/);
});

// FR-017 (phase 4 review round 1, R1-03): every workflow step that delegates to Architect Andy is followed by the
// scope check for his role, against the HEAD recorded right before the delegation, so a file he writes outside his
// role fails the run. The workflows' steps as {id, indent, start, body}; a step ends at the next line indented no
// deeper than its `- id:` line.
function workflowSteps(text) {
  const lines = text.split('\n');
  const out = [];
  let offset = 0;
  const starts = lines.map((l) => { const o = offset; offset += l.length + 1; return o; });
  lines.forEach((line, n) => {
    const m = /^(\s*)- id: (\S+)\s*$/.exec(line);
    if (!m) return;
    const indent = m[1].length;
    let end = n + 1;
    while (end < lines.length && (lines[end].trim() === '' || /^\s*/.exec(lines[end])[0].length > indent)) end++;
    out.push({ id: m[2], indent, start: starts[n], body: lines.slice(n, end).join('\n') });
  });
  return out;
}
// Asserts: a shell step records HEAD after `before` and ahead of Andy's step `andy`, and a shell step after `andy`
// and ahead of `next`, in the same step list, runs scope-check.sh <role> against that recorded sha and fails the run
// on a non-zero exit (no continue_on_error).
function assertScopeChecked(wf, role, before, andy, next) {
  const steps = workflowSteps(wf);
  const byId = (id) => { const s = steps.find((x) => x.id === id); assert.ok(s, `no step ${id}`); return s; };
  const andyStep = byId(andy);
  const scopes = steps.filter((s) => new RegExp(`scope-check\\.sh ${role} "\\$BASE"`).test(s.body) && s.indent === andyStep.indent);
  assert.equal(scopes.length, 1, `one scope-check.sh ${role} step beside ${andy}`);
  const scope = scopes[0];
  assert.match(scope.body, /type: shell/);
  assert.doesNotMatch(scope.body, /continue_on_error/, 'a scope violation fails the run');
  const ref = /\n\s+BASE: "\{\{ steps\.([\w-]+)\.output\.data\.sha \}\}"/.exec(scope.body);
  assert.ok(ref, `the ${role} scope check binds BASE to a recorded sha through env`);
  const base = byId(ref[1]);
  assert.match(base.body, /type: shell/);
  assert.match(base.body, /git rev-parse HEAD/);
  assert.match(base.body, /output_format: json/);
  assert.equal(base.indent, andyStep.indent, 'HEAD is recorded in the same step list as Andy\'s step');
  assert.ok(byId(before).start < base.start, `HEAD is recorded after ${before}`);
  assert.ok(base.start < andyStep.start, `HEAD is recorded before ${andy}`);
  assert.ok(andyStep.start < scope.start, `the scope check follows ${andy}`);
  assert.ok(scope.start < byId(next).start, `the scope check comes before ${next}`);
}

test('studio-sdd (installed) scope-checks Andy\'s post-task step with role architecture (FR-017)', () => {
  assertScopeChecked(read('.specify/workflows/studio-sdd/workflow.yml'), 'architecture', 'architecture-input', 'architect', 'architecture-status');
});

test('studio-story (installed) scope-checks Andy\'s phase step with role architecture (FR-017)', () => {
  assertScopeChecked(read('.specify/workflows/studio-story/workflow.yml'), 'architecture', 'architecture-input', 'architect', 'architecture-status');
});

test('studio-plan-squad (installed) scope-checks the lens fan-out, Andy\'s lens file included, with role lens (FR-017)', () => {
  assertScopeChecked(read('.specify/workflows/studio-plan-squad/workflow.yml'), 'lens', 'round', 'lenses', 'refute');
});
