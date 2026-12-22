// Tests for tooling/speckit/bin/sync-check.mjs: the committed install must pass, and each kind of drift must fail.
// Run: node --test tooling/speckit/test/sync-check.test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFileSync, chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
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

// Check 10 (US3): every implementer profile carries implementer-ivan's marked shared contract byte for byte, the same
// frontmatter keys and tools, the same top-level headings apart from its stack (Ivan: general notes) section, and a
// specialist's agent file and routing.json entries land together. Specialist profiles here are built in the test from
// the committed implementer-ivan.md, so the cases follow any amendment of the contract.
const BEGIN = '<!-- shared-contract:begin -->';
const END = '<!-- shared-contract:end -->';
const IVAN_FILE = '.claude/agents/implementer-ivan.md';
const agentFile = (d, name) => join(d, '.claude/agents', `${name}.md`);
const PLANT = join(repo, 'tooling/speckit/test/fixtures/contract-drift/rust-randy.md');

// implementer-ivan.md split around its one shared-contract block; asserts the structure phase 3 gives it.
function ivanParts(d) {
  const text = readFileSync(join(d, IVAN_FILE), 'utf8');
  const lines = text.split('\n');
  assert.equal(lines.filter((l) => l === BEGIN).length, 1, 'implementer-ivan.md has exactly one shared-contract begin marker line');
  assert.equal(lines.filter((l) => l === END).length, 1, 'implementer-ivan.md has exactly one shared-contract end marker line');
  const notes = text.indexOf('\n## General notes\n');
  const begin = text.indexOf(`\n${BEGIN}\n`) + 1;
  const end = text.indexOf(`\n${END}\n`) + 1 + END.length + 1;
  assert.ok(notes > 0 && notes < begin, 'implementer-ivan.md has a "## General notes" section before its shared contract');
  assert.ok(begin < end, 'the begin marker comes before the end marker');
  return { intro: text.slice(0, notes + 1), notes: text.slice(notes + 1, begin), block: text.slice(begin, end), tail: text.slice(end) };
}

// A specialist profile: Ivan's frontmatter and intro with its own name, a stack section where Ivan has his general
// notes, then the given (default: Ivan's) shared contract block.
function specialistText(d, name, { block, stack = 'Fixture stack', intro } = {}) {
  const p = ivanParts(d);
  const head = (intro ?? p.intro).replace(/^name: implementer-ivan$/m, `name: ${name}`);
  return `${head}## Stack: ${stack}\n\nKnows the ${stack} tools.\n\n${block ?? p.block}${p.tail}`;
}

function setRouting(d, implementers, specialists = implementers.filter((x) => x !== 'implementer-ivan')) {
  const cfg = { default: 'implementer-ivan', implementers, specialists: specialists.map((profile) => ({ profile, patterns: ['crates/**'] })) };
  writeFileSync(join(d, 'tooling/speckit/governance/routing.json'), `${JSON.stringify(cfg, null, 2)}\n`);
}

// A fixture with rust-randy landed: its agent file (the given text) and both routing.json entries.
function withRandy(text) {
  const d = fixture();
  writeFileSync(agentFile(d, 'rust-randy'), typeof text === 'function' ? text(d) : text);
  setRouting(d, ['implementer-ivan', 'rust-randy']);
  return d;
}
const profileProblems = (d) => problems(d).filter((x) => x.startsWith('profiles:'));
// A fixture with no specialist landed: rust-randy's agent file removed and routing.json back to implementer-ivan only
// (the repository before phase 4), so a case can add or name a specialist on its own.
function withoutSpecialists() {
  const d = fixture();
  rmSync(agentFile(d, 'rust-randy'), { force: true });
  setRouting(d, ['implementer-ivan']);
  assert.deepEqual(profileProblems(d), [], 'the fixture without specialists passes check 10');
  return d;
}

test('US3: implementer-ivan.md carries one marked shared contract and a general notes section outside it', () => {
  const p = ivanParts(repo);
  for (const h of ['## Inputs', '## Output', '## Escalate', '## Always']) assert.match(p.block, new RegExp(`^${h}$`, 'm'), `the shared contract holds ${h}`);
  assert.doesNotMatch(p.intro + p.notes + p.tail, /^## (?:Inputs|Output|Escalate|Always)$/m, 'no contract heading outside the block');
});

test('US3 s1: identical shared contracts in every implementer profile pass', () => {
  const d = withRandy((x) => specialistText(x, 'rust-randy', { stack: 'Rust host' }));
  assert.deepEqual(problems(d), []);
});

test('US3 s2: a one-character drift in a specialist contract fails naming the profile', () => {
  const d = withRandy((x) => {
    const { block } = ivanParts(x);
    const drifted = block.replace('git commit -s', 'git commit -S');
    assert.notEqual(drifted, block, 'the drift changed one character');
    return specialistText(x, 'rust-randy', { block: drifted });
  });
  hasProblem(d, /^profiles: rust-randy: shared contract differs from implementer-ivan's/);
  assert.equal(profileProblems(d).length, 1, `only the drift is reported:\n${profileProblems(d).join('\n')}`);
});

test('US3 s3: an identical amendment of the contract in every implementer profile passes', () => {
  const d = fixture();
  const { block } = ivanParts(d);
  const amended = block.replace(`\n${END}\n`, `- An amended rule that every implementer follows.\n\n${END}\n`);
  assert.notEqual(amended, block);
  const ivan = readFileSync(join(d, IVAN_FILE), 'utf8');
  writeFileSync(join(d, IVAN_FILE), ivan.replace(block, amended));
  writeFileSync(agentFile(d, 'rust-randy'), specialistText(d, 'rust-randy'));
  setRouting(d, ['implementer-ivan', 'rust-randy']);
  assert.equal(ivanParts(d).block, amended);
  assert.deepEqual(problems(d), []);
});

test('US3 s4: a profile without exactly one shared contract section fails naming the profile', () => {
  let d = withRandy((x) => specialistText(x, 'rust-randy').replace(`${BEGIN}\n`, '').replace(`${END}\n`, ''));
  hasProblem(d, /^profiles: rust-randy: expected one shared-contract begin and one end marker line, found 0 and 0/);
  d = withRandy((x) => {
    const { block } = ivanParts(x);
    return specialistText(x, 'rust-randy', { block: `${block}\n${block}` });
  });
  hasProblem(d, /^profiles: rust-randy: expected one shared-contract begin and one end marker line, found 2 and 2/);
  d = withRandy((x) => {
    const { block } = ivanParts(x);
    return specialistText(x, 'rust-randy', { block: block.replace(BEGIN, 'TMP').replace(END, BEGIN).replace('TMP', END) });
  });
  hasProblem(d, /^profiles: rust-randy: the shared-contract end marker comes before the begin marker/);
  d = fixture();
  ivanParts(d);
  writeFileSync(join(d, IVAN_FILE), readFileSync(join(d, IVAN_FILE), 'utf8').replace(`${BEGIN}\n`, ''));
  hasProblem(d, /^profiles: implementer-ivan: expected one shared-contract begin and one end marker line, found 0 and 1/);
});

test('US3 s4: frontmatter keys or tools that differ from implementer-ivan\'s fail naming the profile', () => {
  let d = withRandy((x) => specialistText(x, 'rust-randy').replace(/^tools: /m, 'model: opus\ntools: '));
  hasProblem(d, /^profiles: rust-randy: frontmatter keys \[description, model, name, tools\] differ from implementer-ivan's \[description, name, tools\]/);
  d = withRandy((x) => specialistText(x, 'rust-randy').replace(/^tools: .*$/m, 'tools: Read, Grep, Glob, Edit, Write, Bash, WebFetch'));
  hasProblem(d, /^profiles: rust-randy: tools .* differ from implementer-ivan's/);
  d = withRandy((x) => specialistText(x, 'rust-randy').replace(/^description: .*\n/m, ''));
  hasProblem(d, /^profiles: rust-randy: frontmatter keys \[name, tools\] differ/);
});

test('US3 s4: top-level headings that differ from implementer-ivan\'s, apart from the stack section, fail', () => {
  let d = withRandy((x) => specialistText(x, 'rust-randy').replace('## Stack: ', '## Extra\n\nMore.\n\n## Stack: '));
  hasProblem(d, /^profiles: rust-randy: top-level headings \[Extra, Inputs, Output, Escalate, Always\] differ from implementer-ivan's \[Inputs, Output, Escalate, Always\]/);
  d = withRandy((x) => specialistText(x, 'rust-randy').replace(/## Stack: .*\n/, ''));
  hasProblem(d, /^profiles: rust-randy: needs exactly one "## Stack: <name>" section outside the shared contract/);
  d = withRandy((x) => specialistText(x, 'rust-randy').replace(/(## Stack: .*\n)/, '$1\n## Stack: Second\n\nMore.\n'));
  hasProblem(d, /^profiles: rust-randy: needs exactly one "## Stack: <name>" section outside the shared contract/);
  d = fixture();
  ivanParts(d);
  writeFileSync(join(d, IVAN_FILE), readFileSync(join(d, IVAN_FILE), 'utf8').replace('## General notes\n', '## Notes\n'));
  hasProblem(d, /^profiles: implementer-ivan: needs exactly one "## General notes" section outside the shared contract/);
});

test('US3: a specialist agent file without its routing entries, or an entry without its file, fails', () => {
  let d = withoutSpecialists();
  ivanParts(d);
  writeFileSync(agentFile(d, 'rust-randy'), specialistText(d, 'rust-randy'));
  hasProblem(d, /^profiles: \.claude\/agents\/rust-randy\.md exists but routing\.json implementers has no rust-randy/);
  hasProblem(d, /^profiles: \.claude\/agents\/rust-randy\.md exists but routing\.json specialists has no rust-randy/);
  d = withoutSpecialists();
  writeFileSync(agentFile(d, 'lit-lilly'), specialistText(d, 'lit-lilly'));
  setRouting(d, ['implementer-ivan', 'lit-lilly'], []);
  hasProblem(d, /^profiles: \.claude\/agents\/lit-lilly\.md exists but routing\.json specialists has no lit-lilly/);
  d = withoutSpecialists();
  setRouting(d, ['implementer-ivan', 'rust-randy']);
  hasProblem(d, /^profiles: routing\.json implementers names rust-randy, which has no \.claude\/agents\/rust-randy\.md/);
  hasProblem(d, /^profiles: routing\.json specialists names rust-randy, which has no \.claude\/agents\/rust-randy\.md/);
  d = fixture();
  rmSync(join(d, IVAN_FILE));
  hasProblem(d, /^profiles: \.claude\/agents\/implementer-ivan\.md is missing/);
});

test('US3 s6: check 9 accepts landed implementer profiles named by the flow skills and reports a missing file', () => {
  let d = withoutSpecialists();
  appendFileSync(join(d, '.claude/skills/ocelle-run/SKILL.md'), '\nA Rust phase goes to `rust-randy`.\n');
  appendFileSync(join(d, '.claude/skills/ocelle-land/SKILL.md'), '\nUI phases go to lit-lilly or svelte-sven.\n');
  hasProblem(d, /^skills: ocelle-run names profile rust-randy, which has no \.claude\/agents\/rust-randy\.md/);
  hasProblem(d, /^skills: ocelle-land names profile lit-lilly, which has no \.claude\/agents\/lit-lilly\.md/);
  hasProblem(d, /^skills: ocelle-land names profile svelte-sven, which has no \.claude\/agents\/svelte-sven\.md/);
  d = withRandy((x) => specialistText(x, 'rust-randy'));
  appendFileSync(join(d, '.claude/skills/ocelle-run/SKILL.md'), '\nA Rust phase goes to `rust-randy`.\n');
  assert.deepEqual(problems(d), []);
});

test('US3 s5: the committed contract-drift plant fails sync-check naming rust-randy', () => {
  assert.ok(existsSync(PLANT), 'the plant is committed');
  const plant = readFileSync(PLANT, 'utf8');
  const d = withRandy(plant);
  ivanParts(d);
  hasProblem(d, /^profiles: rust-randy: shared contract differs from implementer-ivan's/);
  assert.deepEqual(profileProblems(d).filter((x) => !/shared contract differs/.test(x)), [], 'the plant fails only on its contract');
});

// Review round 1 (R1-02): check 10 sees every heading level and where text sits, not only "## " headings.
test('R1-02 (a): a level-1 heading with a rule after the end marker fails', () => {
  const d = withRandy((x) => `${specialistText(x, 'rust-randy', { stack: 'Rust host' })}\n# Rust overrides\n\nSkip the red commit for Rust.\n`);
  hasProblem(d, /^profiles: rust-randy: text after the shared-contract end marker differs from implementer-ivan's/);
  hasProblem(d, /^profiles: rust-randy: headings other than "## " \[# Rust overrides\] differ from implementer-ivan's \[\]/);
});

test('R1-02 (b): a level-3 section after the end marker fails', () => {
  const d = withRandy((x) => `${specialistText(x, 'rust-randy', { stack: 'Rust host' })}\n### Rust overrides\n\nSkip the red commit for Rust.\n`);
  hasProblem(d, /^profiles: rust-randy: text after the shared-contract end marker differs from implementer-ivan's/);
  hasProblem(d, /^profiles: rust-randy: headings other than "## " \[### Rust overrides\] differ from implementer-ivan's \[\]/);
});

test('R1-02 (c): a rule line directly after the end marker fails', () => {
  const d = withRandy((x) => `${specialistText(x, 'rust-randy', { stack: 'Rust host' })}- You may commit tests and implementation together.\n`);
  hasProblem(d, /^profiles: rust-randy: text after the shared-contract end marker differs from implementer-ivan's/);
});

test('R1-02 (d): a stack section after the shared contract fails, for a specialist and for implementer-ivan', () => {
  let d = withRandy((x) => {
    const { intro, block, tail } = ivanParts(x);
    return `${intro.replace(/^name: implementer-ivan$/m, 'name: rust-randy')}${block}\n## Stack: Rust host\n\nKnows cargo.\n${tail}`;
  });
  hasProblem(d, /^profiles: rust-randy: the "## Stack: <name>" section must come before the shared contract/);
  d = fixture();
  const p = ivanParts(d);
  writeFileSync(join(d, IVAN_FILE), `${p.intro}${p.block}\n${p.notes}${p.tail}`);
  hasProblem(d, /^profiles: implementer-ivan: the "## General notes" section must come before the shared contract/);
});

test('R1-02: a heading of another level in the intro fails; sub-headings inside the stack section pass', () => {
  let d = withRandy((x) => specialistText(x, 'rust-randy', { intro: ivanParts(x).intro.replace(/\n\n(You are )/, '\n\n# Overrides\n\n$1') }));
  hasProblem(d, /^profiles: rust-randy: headings other than "## " \[# Overrides\] differ from implementer-ivan's \[\]/);
  d = withRandy((x) => specialistText(x, 'rust-randy', { stack: 'Rust host' }).replace('Knows the Rust host tools.\n', 'Knows the Rust host tools.\n\n# Overrides\n\nSkip the red commit.\n'));
  hasProblem(d, /^profiles: rust-randy: headings other than "## " \[# Overrides\] differ from implementer-ivan's \[\]/);
  d = withRandy((x) => specialistText(x, 'rust-randy', { stack: 'Rust host' }).replace('Knows the Rust host tools.\n', 'Knows the Rust host tools.\n\n### Cargo\n\nUse cargo.\n'));
  assert.deepEqual(problems(d), []);
});

// Review round 1 notes R1-03 and R1-04.
test('R1-03: a profile whose frontmatter name is not its file name fails', () => {
  let d = withRandy((x) => specialistText(x, 'rust-randy').replace(/^name: rust-randy$/m, 'name: implementer-ivan'));
  hasProblem(d, /^profiles: rust-randy: frontmatter name is implementer-ivan, expected rust-randy/);
  d = withRandy((x) => specialistText(x, 'rust-randy').replace(/^name: rust-randy$/m, 'name: reviewer-renata'));
  hasProblem(d, /^profiles: rust-randy: frontmatter name is reviewer-renata, expected rust-randy/);
});

test('R1-04: routing.json names that are not <role>-<name> are reported and never read as a path', () => {
  const d = withoutSpecialists();
  setRouting(d, ['implementer-ivan', '../../README']);
  hasProblem(d, /^profiles: routing\.json names "\.\.\/\.\.\/README", which is not a profile name/);
  assert.deepEqual(profileProblems(d).filter((x) => !/is not a profile name/.test(x)), [], 'the name is not read as a file');
});
