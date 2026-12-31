// Phase paths (FR-003): the tasks.md phase parser, path extraction and normalisation, the `..` refusal, the glob
// matcher with `!` exclusions and the root-files loader, shared by the router and review-plan.mjs.
// Run: node --test tooling/speckit/test/phase-paths.test.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const libUrl = pathToFileURL(join(root, 'tooling/speckit/bin/lib/phase-paths.mjs')).href;
const rootFilesFile = join(root, 'tooling/speckit/governance/root-files.json');
const routingFile = join(root, 'tooling/speckit/governance/routing.json');
const REQUIRED = ['Cargo.lock', 'Cargo.toml', 'package.json', 'pnpm-lock.yaml', 'rust-toolchain.toml'];

// The module is created by this phase: a missing module is a failing assertion, not an unusable suite.
async function lib() {
  const mod = await import(libUrl).catch(() => null);
  assert.ok(mod, 'tooling/speckit/bin/lib/phase-paths.mjs loads');
  return mod;
}

// Fixture paths are built here, so this file's prose names no phase path.
const p = (...segments) => segments.join('/');
const tick = (s) => `\`${s}\``;
const OPTS = { rootFiles: REQUIRED, topLevelDirs: ['crates', 'apps', 'docs', 'packages', 'specs', 'ops', 'tooling'] };

const TASKS = [
  '# Tasks: fixture',
  '',
  '## Phase 1: Setup',
  '',
  `- [ ] T001 Write ${tick(p('crates', 'studio-core', 'tests', 'a.rs'))} and tick ${tick(p('specs', '001-x', 'tasks.md'))}`,
  `- [X] T002 Update ${tick('Cargo.toml')} in ${p('crates', 'studio-core', 'src', 'lib.rs')}.`,
  'Some prose in a phase that names `not/a-task-line.md` outside a task line.',
  '',
  '## Phase 2: Docs and UI',
  '',
  `- [x] T003 [P] [US1] Edit ${tick(p('docs', 'guide.md'))}, ${tick(p('packages', 'mission-ui', '**'))}`,
  '',
  '## Dependencies',
  '',
  `- [ ] T999 Not a phase task ${tick(p('tooling', 'x.mjs'))}`,
  '',
].join('\n');

test('parsePhases reads each "## Phase N:" section up to the next "## " heading, task lines only', async () => {
  const { parsePhases } = await lib();
  const phases = parsePhases(TASKS);
  assert.deepEqual(phases.map((ph) => [ph.phase, ph.title, ph.tasks.length]), [
    ['1', 'Setup', 2],
    ['2', 'Docs and UI', 1],
  ]);
  assert.match(phases[0].tasks[0], /^- \[ \] T001 /);
  assert.match(phases[0].tasks[1], /^- \[X\] T002 /);
  assert.match(phases[1].tasks[0], /^- \[x\] T003 /);
  assert.ok(!phases.flatMap((ph) => ph.tasks).some((l) => l.includes('T999')), 'a task after the phases belongs to none');
});

test('phaseTaskLines returns one phase\'s task lines, and null for an unknown phase', async () => {
  const { phaseTaskLines } = await lib();
  assert.equal(phaseTaskLines(TASKS, '2').length, 1);
  assert.equal(phaseTaskLines(TASKS, 2).length, 1);
  assert.equal(phaseTaskLines(TASKS, '7'), null);
});

// The heading rule (story_phase_table): "## Phase N:", then optional whitespace, then a title with no line terminator
// (\n, \r, U+2028, U+2029) after that whitespace. A CRLF heading has a trailing \r and is not a phase heading.
test('phase headings match as before: the title after the whitespace, no line terminator in it (review OP-02)', async () => {
  const { parsePhases } = await lib();
  const cases = [
    ['## Phase 1: Setup', ['1', 'Setup']],
    ['## Phase 12:Setup', ['12', 'Setup']],
    ['## Phase 3:', ['3', '']],
    ['## Phase 3:   \t ', ['3', '']],
    ['## Phase 4: \r Title  ', ['4', 'Title']],
    ['## Phase 5:\u2028Title', ['5', 'Title']],
    ['## Phase 6: A\tB  C ', ['6', 'A\tB  C']],
    ['## Phase 7: Title\r', null],
    ['## Phase 7: Ti\u2029tle', null],
    ['## Phase 7: \r', ['7', '']],
    ['## Phase x: Title', null],
    ['## Phase : Title', null],
    ['## Phase 8 : Title', null],
    [' ## Phase 8: Title', null],
    ['## phase 8: Title', null],
  ];
  for (const [line, want] of cases) {
    const got = parsePhases(line).map((ph) => [ph.phase, ph.title]);
    assert.deepEqual(got, want === null ? [] : [want], JSON.stringify(line));
  }
});

test('a long adversarial heading line is parsed in linear time and does not match (review OP-02)', async () => {
  const { parsePhases } = await lib();
  const line = `## Phase 1:${' '.repeat(100000)}x\r`;
  const started = performance.now();
  const phases = parsePhases(line);
  const elapsed = performance.now() - started;
  assert.deepEqual(phases, []);
  assert.ok(elapsed < 250, `parsePhases took ${Math.round(elapsed)} ms on a 100000-space heading`);
  const long = `## Phase 2:${' '.repeat(100000)}Title`;
  assert.deepEqual(parsePhases(long).map((ph) => [ph.phase, ph.title]), [['2', 'Title']]);
});

test('backticked tokens count when they contain a slash or are a root file; spaces, schemes and absolute paths do not', async () => {
  const { extractPaths } = await lib();
  const lines = [
    `- [ ] T001 ${tick(p('lib', 'x.mjs'))} ${tick('Cargo.lock')} ${tick('README.md')} ${tick('a b/c')} ${tick('https://example.org/x')}`,
    `- [ ] T002 ${tick('/etc/passwd')} ${tick('~/x/y')} ${tick('## Phase N:')} ${tick('!')} ${tick('..')} ${tick('route.json')}`,
  ];
  assert.deepEqual(extractPaths(lines, OPTS), ['Cargo.lock', p('lib', 'x.mjs')]);
});

test('an unbackticked word after "in" or "at" counts only under a top-level root or as a root file', async () => {
  const { extractPaths } = await lib();
  const lines = [
    `- [ ] T001 Support in Lit/Svelte and ${'in'} ${p('crates', 'studio-core', 'src')}, at ${p('apps', 'desktop', 'x.rs')}.`,
    `- [ ] T002 Bump in package.json; refer to ${p('docs', 'not-after-in.md')} and in ${p('nowhere', 'x.md')})`,
  ];
  assert.deepEqual(extractPaths(lines, OPTS), [p('apps', 'desktop', 'x.rs'), p('crates', 'studio-core', 'src'), 'package.json']);
});

test('paths are sorted, unique, keep a trailing slash and drop the feature records under specs and ops', async () => {
  const { extractPaths } = await lib();
  const lines = [
    `- [ ] T001 ${tick(p('docs', 'b.md'))} ${tick(p('crates', 'studio-core') + '/')} ${tick(p('docs', 'b.md'))}`,
    `- [ ] T002 ${tick(p('specs', '001-x', 'tasks.md'))} ${tick(p('ops', '004-y', 'plan.md'))} ${tick(p('crates', '**'))}`,
  ];
  assert.deepEqual(extractPaths(lines, OPTS), [p('crates', '**'), p('crates', 'studio-core') + '/', p('docs', 'b.md')]);
});

test('a token with a ".." segment is refused, naming the token, even under specs (US1 s11)', async () => {
  const { extractPaths } = await lib();
  for (const token of [p('specs', '..', 'tooling', 'x'), p('crates', '..', 'docs', 'x.md'), p('..', 'x', 'y')]) {
    assert.throws(() => extractPaths([`- [ ] T001 ${tick(token)}`], OPTS), (e) => e instanceof Error && e.message.includes(token));
  }
  const bare = p('crates', '..', 'docs', 'x.md');
  assert.throws(() => extractPaths([`- [ ] T001 Edit in ${bare}`], OPTS), (e) => e.message.includes(bare));
});

test('a trailing ".." or "." segment is refused before trailing punctuation is stripped (review R1-01)', async () => {
  const { extractPaths } = await lib();
  const backticked = [p('crates', '..'), p('crates', 'studio-core', '..'), p('specs', '..'), p('crates', 'x', '.'), p('crates', 'x', '..') + ')'];
  for (const token of backticked) {
    const shown = token.replace(/\)$/, '');
    assert.throws(() => extractPaths([`- [ ] T001 Edit ${tick(token)}`], OPTS), (e) => e instanceof Error && e.message.includes(shown), token);
  }
  for (const word of [p('crates', '..'), p('crates', '..') + ',', p('crates', 'x', '.') + ';']) {
    assert.throws(() => extractPaths([`- [ ] T001 Edit in ${word}`], OPTS), (e) => e instanceof Error && e.message.includes(p('crates', '')), word);
  }
  // Sentence punctuation after a real name is still stripped (a "." right after a "/" is a "." segment, refused above).
  const lines = [`- [ ] T001 Edit in ${p('crates', 'a.rs')}. and ${tick(p('docs', 'b.md') + '.')} and at ${p('apps', 'x') + '/'};`];
  assert.deepEqual(extractPaths(lines, OPTS), [p('apps', 'x') + '/', p('crates', 'a.rs'), p('docs', 'b.md')]);
});

test('a root-files read error names the file without an absolute path (review R1-03)', async () => {
  const { loadRootFiles } = await lib();
  withFile(undefined, (file) => assert.throws(() => loadRootFiles(file), (e) => e instanceof Error && /root-files\.json/.test(e.message) && !e.message.includes(dirname(file)) && !e.message.includes(tmpdir())));
});

test('a token that normalisation changes is refused; a normal one is returned unchanged', async () => {
  const { extractPaths, normalisePath } = await lib();
  for (const token of ['./' + p('docs', 'x.md'), p('docs', '', 'x.md'), p('docs', '.', 'x.md')]) {
    assert.throws(() => normalisePath(token), (e) => e.message.includes(token));
    assert.throws(() => extractPaths([`- [ ] T001 ${tick(token)}`], OPTS), (e) => e.message.includes(token));
  }
  assert.equal(normalisePath(p('crates', 'studio-core') + '/'), p('crates', 'studio-core') + '/');
  assert.equal(normalisePath(p('crates', '**')), p('crates', '**'));
  assert.throws(() => normalisePath(p('a', '..', 'b')), (e) => e.message.includes(p('a', '..', 'b')));
});

test('phasePaths combines the parser and the extraction, and is null for an unknown phase', async () => {
  const { phasePaths } = await lib();
  assert.deepEqual(phasePaths(TASKS, '1', OPTS), ['Cargo.toml', p('crates', 'studio-core', 'src', 'lib.rs'), p('crates', 'studio-core', 'tests', 'a.rs')]);
  assert.deepEqual(phasePaths(TASKS, '2', OPTS), [p('docs', 'guide.md'), p('packages', 'mission-ui', '**')]);
  assert.equal(phasePaths(TASKS, '9', OPTS), null);
});

test('topLevelDirs lists the tracked top-level directories at HEAD, no files', async () => {
  const { topLevelDirs } = await lib();
  const dirs = topLevelDirs(root);
  for (const d of ['crates', 'tooling', 'specs', 'docs']) assert.ok(dirs.includes(d), d);
  assert.ok(!dirs.includes('Cargo.toml'));
  assert.ok(!dirs.includes('package.json'));
});

test('the glob matcher: ** spans segments, * stays in one, literals match exactly', async () => {
  const { matchesPattern } = await lib();
  assert.equal(matchesPattern(p('crates', '**'), p('crates', 'a', 'src', 'lib.rs')), true);
  assert.equal(matchesPattern(p('crates', '**'), p('cratesx', 'a.rs')), false);
  assert.equal(matchesPattern(p('crates', '*', 'Cargo.toml'), p('crates', 'a', 'Cargo.toml')), true);
  assert.equal(matchesPattern(p('crates', '*', 'Cargo.toml'), p('crates', 'a', 'b', 'Cargo.toml')), false);
  assert.equal(matchesPattern(p('**', '*.md'), p('docs', 'x', 'y.md')), true);
  assert.equal(matchesPattern(p('**', '*.md'), 'y.md'), true);
  assert.equal(matchesPattern('Cargo.toml', 'Cargo.toml'), true);
  assert.equal(matchesPattern('Cargo.toml', p('crates', 'a', 'Cargo.toml')), false);
  assert.equal(matchesPattern(p('a', 'b.c'), p('a', 'bxc')), false, 'a dot is literal');
});

test('a named directory matches a pattern that covers its contents', async () => {
  const { matchesPattern } = await lib();
  assert.equal(matchesPattern(p('crates', '**'), p('crates', 'studio-core') + '/'), true);
  assert.equal(matchesPattern(p('crates', '**'), p('crates', 'studio-core', '**')), true);
  assert.equal(matchesPattern(p('packages', 'mission-ui', '**'), 'packages/'), false);
  assert.equal(matchesPattern(p('crates', '*', 'Cargo.toml'), p('crates', 'studio-core') + '/'), false);
});

test('a pattern list matches with at least one positive pattern and no "!" exclusion', async () => {
  const { matchesPatterns } = await lib();
  const frontend = [p('packages', '**'), '!' + p('packages', 'mission-ui', '**'), '!' + p('packages', 'mission-shell', '**')];
  assert.equal(matchesPatterns(frontend, p('packages', 'other', 'src', 'x.ts')), true);
  assert.equal(matchesPatterns(frontend, p('packages', 'mission-ui', 'src', 'x.ts')), false);
  assert.equal(matchesPatterns(frontend, p('packages', 'mission-shell', 'x.svelte')), false);
  assert.equal(matchesPatterns(frontend, p('packages', 'mission-ui') + '/'), false);
  assert.equal(matchesPatterns(frontend, 'packages/'), true);
  assert.equal(matchesPatterns(frontend, p('docs', 'x.md')), false);
  assert.equal(matchesPatterns(['!' + p('docs', '**')], p('crates', 'x')), false, 'exclusions alone match nothing');
  assert.equal(matchesPatterns([], p('crates', 'x')), false);
});

function withFile(content, fn) {
  const dir = mkdtempSync(join(tmpdir(), 'phase-paths-'));
  try {
    const file = join(dir, 'root-files.json');
    if (content !== undefined) writeFileSync(file, content);
    return fn(file);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('loadRootFiles returns root_files of a valid file', async () => {
  const { loadRootFiles } = await lib();
  const names = [...REQUIRED, 'pnpm-workspace.yaml'];
  withFile(JSON.stringify({ root_files: names }), (file) => assert.deepEqual(loadRootFiles(file), names));
});

test('loadRootFiles refuses an unreadable, unparsable or malformed file and names the problem', async () => {
  const { loadRootFiles } = await lib();
  const cases = [
    [undefined, /root-files\.json/],
    ['{ not json', /root-files\.json/],
    ['[]', /root_files/],
    [JSON.stringify({}), /root_files/],
    [JSON.stringify({ root_files: 'Cargo.toml' }), /root_files/],
    [JSON.stringify({ root_files: [...REQUIRED, 3] }), /root_files/],
    [JSON.stringify({ root_files: [...REQUIRED, ''] }), /root_files/],
    [JSON.stringify({ root_files: [...REQUIRED, p('crates', 'Cargo.toml')] }), new RegExp(p('crates', 'Cargo.toml'))],
    [JSON.stringify({ root_files: REQUIRED.filter((n) => n !== 'pnpm-lock.yaml') }), /pnpm-lock\.yaml/],
  ];
  for (const [content, problem] of cases) {
    withFile(content, (file) => assert.throws(() => loadRootFiles(file), (e) => e instanceof Error && problem.test(e.message), String(content)));
  }
});

test('the repository root-files.json is valid and holds the five required root files', async () => {
  const { loadRootFiles } = await lib();
  const names = loadRootFiles(rootFilesFile);
  for (const n of REQUIRED) assert.ok(names.includes(n), n);
  assert.deepEqual(loadRootFiles(), names, 'the default file is the repository one');
});

test('the repository routing.json is the one of contracts/routing-config.md: rust-randy with the Rust host patterns, no other specialist', () => {
  let config;
  try {
    config = JSON.parse(readFileSync(routingFile, 'utf8'));
  } catch {
    config = null;
  }
  const rust = ['crates/**', 'apps/desktop/src-tauri/**', 'apps/dashboard/server/**', 'Cargo.toml', 'Cargo.lock', 'rust-toolchain.toml'];
  assert.deepEqual(config, { default: 'implementer-ivan', implementers: ['implementer-ivan', 'rust-randy'], specialists: [{ profile: 'rust-randy', patterns: rust }] });
});
