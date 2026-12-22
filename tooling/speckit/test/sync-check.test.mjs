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
