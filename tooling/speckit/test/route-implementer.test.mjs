// The router (contracts/route-cli.md, contracts/routing-config.md): the implementer of a phase is chosen from the
// phase paths against the configured specialists (FR-001..FR-006), every invalid configuration or non-implementer
// profile is refused (US2), record mode pins the choice in reviews/phase-N/route.json (FR-027) and the story script
// route.sh commits that record alone. Every case runs on a fixture repository with fixture features, so the real
// feature is never read. The routing configuration is a fixture, except in the real-config cases (T024, US5), which
// copy the committed routing.json, root-files.json and implementer profiles into the fixture repository.
// Fixture paths are built in this file from segments, so its prose names no phase path (tasks.md header, I2).
// Run: node --test tooling/speckit/test/route-implementer.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

const p = (...segments) => segments.join('/');
const tick = (s) => `\`${s}\``;
const IVAN = 'implementer-ivan';
const RANDY = 'rust-randy';
const LILLY = 'lit-lilly';
const SVEN = 'svelte-sven';
const RENATA = 'reviewer-renata';
const FEATURE = p('specs', '001-a');

const RUST = [p('crates', '**'), p('apps', 'desktop', 'src-tauri', '**'), p('apps', 'dashboard', 'server', '**'), 'Cargo.toml', 'Cargo.lock', 'rust-toolchain.toml'];
const UI = [p('packages', 'mission-ui', '**')];
const SHELL = [p('packages', 'mission-shell', '**')];
// Every specialist configured (US1 s2) and only rust-randy configured (US1 s7, this mission's real shape).
const ALL = { default: IVAN, implementers: [IVAN, RANDY, LILLY, SVEN], specialists: [{ profile: RANDY, patterns: RUST }, { profile: LILLY, patterns: UI }, { profile: SVEN, patterns: SHELL }] };
const RUST_ONLY = { default: IVAN, implementers: [IVAN, RANDY], specialists: [{ profile: RANDY, patterns: RUST }] };
const ROOT_FILES = { root_files: ['Cargo.lock', 'Cargo.toml', 'package.json', 'pnpm-lock.yaml', 'rust-toolchain.toml'] };

// Fixture paths of each kind.
const CRATE_SRC = p('crates', 'studio-core', 'src', 'lib.rs');
const CRATE_TEST = p('crates', 'studio-core', 'tests', 'supervisor.rs');
const TAURI = p('apps', 'desktop', 'src-tauri', 'src', 'main.rs');
const UI_FILE = p('packages', 'mission-ui', 'src', 'screen.ts');
const SHELL_FILE = p('packages', 'mission-shell', 'src', 'App.svelte');
const DOC = p('docs', 'guide.md');
const TOOL = p('tooling', 'x.mjs');
const TASKS_FILE = p(FEATURE, 'tasks.md');

// An agent file: frontmatter, intro, the optional stack or general notes section, then the shared contract block.
const CONTRACT = '<!-- shared-contract:begin -->\n\n## Inputs\n\nThe phase number.\n\n<!-- shared-contract:end -->\n';
const STACK = (name) => `## Stack: ${name}\n\nKnows the ${name} tools.\n\n### Detail\n\nStill the stack section.\n\n`;
const NOTES = '## General notes\n\nIvan notes.\n\n';
const agentText = (name, section = '') => `---\nname: ${name}\ndescription: fixture\ntools: Read, Bash\n---\n\nYou are ${name}.\n\n${section}${CONTRACT}`;
const hash = (s) => `sha256:${createHash('sha256').update(s).digest('hex')}`;
const DEFAULT_AGENTS = { [IVAN]: agentText(IVAN), [RANDY]: agentText(RANDY, STACK(RANDY)), [LILLY]: agentText(LILLY, STACK(LILLY)), [SVEN]: agentText(SVEN, STACK(SVEN)) };

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', env: { ...process.env, GIT_CONFIG_NOSYSTEM: '1' } });
}

const task = (id, ...paths) => `- [ ] T${String(id).padStart(3, '0')} Edit ${paths.map(tick).join(' and ')}`;

function tasksText(phases) {
  const out = ['# Tasks: fixture', ''];
  for (const [n, lines] of Object.entries(phases)) out.push(`## Phase ${n}: Fixture ${n}`, '', ...lines, '');
  out.push('## Dependencies', '', `- [ ] T999 Not a phase task ${tick(CRATE_SRC)}`, '');
  return out.join('\n');
}

// A committed fixture repository holding the router (and its lib), the story scripts as installed, a routing
// configuration, root files, agent files and one feature whose tasks.md has the given phases.
function fixture({ routing = ALL, rootFiles = ROOT_FILES, agents = DEFAULT_AGENTS, phases = {}, feature = FEATURE, featureJson = true } = {}) {
  const d = mkdtempSync(join(tmpdir(), 'route-'));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  cpSync(join(root, 'tooling/speckit/bin'), join(d, 'tooling/speckit/bin'), { recursive: true });
  cpSync(join(root, '.specify/scripts'), join(d, '.specify/scripts'), { recursive: true });
  cpSync(join(root, 'tooling/speckit/extensions/story/scripts'), join(d, '.specify/extensions/story/scripts'), { recursive: true });
  const gov = join(d, 'tooling/speckit/governance');
  mkdirSync(gov, { recursive: true });
  if (routing !== null) writeFileSync(join(gov, 'routing.json'), typeof routing === 'string' ? routing : `${JSON.stringify(routing, null, 2)}\n`);
  if (rootFiles !== null) writeFileSync(join(gov, 'root-files.json'), typeof rootFiles === 'string' ? rootFiles : `${JSON.stringify(rootFiles)}\n`);
  mkdirSync(join(d, '.claude/agents'), { recursive: true });
  for (const [name, text] of Object.entries(agents)) writeFileSync(join(d, '.claude/agents', `${name}.md`), text);
  for (const dir of ['crates', 'apps', 'packages', 'docs']) {
    mkdirSync(join(d, dir), { recursive: true });
    writeFileSync(join(d, dir, '.keep'), '');
  }
  mkdirSync(join(d, feature), { recursive: true });
  writeFileSync(join(d, feature, 'plan.md'), '# Plan\n');
  writeFileSync(join(d, feature, 'tasks.md'), tasksText(phases));
  if (featureJson) writeFileSync(join(d, '.specify/feature.json'), `{"feature_directory": "${feature}"}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'fixture');
  return d;
}

const router = (d, ...args) => spawnSync('node', ['tooling/speckit/bin/route-implementer.mjs', ...args], { cwd: d, encoding: 'utf8' });
const routeSh = (d, ...args) => spawnSync('bash', ['.specify/extensions/story/scripts/route.sh', ...args], { cwd: d, encoding: 'utf8' });

// Parses a stdout line without throwing, so a wrong output is an assertion failure.
function parsed(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// The exact line the contract prints: sorted keys, one line.
const line = (o) => `${JSON.stringify({ paths: o.paths, phase: o.phase, profile: o.profile, profile_section: o.profile_section, rule: o.rule })}\n`;

function routes(d, phase, expected, ...args) {
  const r = router(d, String(phase), ...args);
  assert.equal(r.status, 0, `exit 0 expected, stderr: ${r.stderr}`);
  assert.equal(r.stdout, line({ phase: String(phase), ...expected }));
  return r;
}

function refuses(r, ...named) {
  assert.equal(r.status, 1, `exit 1 expected, got ${r.status}; stdout: ${r.stdout}`);
  assert.equal(r.stdout, '', 'a refusal prints no profile');
  for (const n of named) assert.ok(r.stderr.includes(n), `stderr names ${n}: ${r.stderr}`);
}

const recordFile = (d, phase, feature = FEATURE) => join(d, feature, 'reviews', `phase-${phase}`, 'route.json');
const RANDY_SECTION = hash(STACK(RANDY));

// --- T006: routing rules on fixture configs and features (US1) ---

test('US1 s1: a phase naming only Rust paths routes to rust-randy with rule stack:rust-randy', () => {
  const d = fixture({ phases: { 1: [task(1, DOC)], 2: [task(2, CRATE_SRC, TAURI), task(3, CRATE_TEST)] } });
  routes(d, 2, { paths: [TAURI, CRATE_SRC, CRATE_TEST].sort(), profile: RANDY, profile_section: RANDY_SECTION, rule: `stack:${RANDY}` });
});

test('US1 s1: Rust root files and a named Rust directory belong to rust-randy', () => {
  const d = fixture({ phases: { 3: [task(1, 'Cargo.toml', 'Cargo.lock'), task(2, p('crates', 'studio-core', '**'))] } });
  routes(d, 3, { paths: ['Cargo.lock', 'Cargo.toml', p('crates', 'studio-core', '**')], profile: RANDY, profile_section: RANDY_SECTION, rule: `stack:${RANDY}` });
});

test('US1 s2: with lit-lilly and svelte-sven configured, mission-ui goes to lit-lilly and mission-shell to svelte-sven', () => {
  const d = fixture({ phases: { 1: [task(1, UI_FILE)], 2: [task(2, SHELL_FILE)] } });
  routes(d, 1, { paths: [UI_FILE], profile: LILLY, profile_section: hash(STACK(LILLY)), rule: `stack:${LILLY}` });
  routes(d, 2, { paths: [SHELL_FILE], profile: SVEN, profile_section: hash(STACK(SVEN)), rule: `stack:${SVEN}` });
});

test('US1 s3: paths of two configured specialists route to implementer-ivan with rule mixed', () => {
  const d = fixture({ phases: { 1: [task(1, CRATE_SRC, UI_FILE)] } });
  routes(d, 1, { paths: [CRATE_SRC, UI_FILE], profile: IVAN, profile_section: null, rule: 'mixed' });
});

test('US1 s4: one specialist\'s paths plus an unowned docs or tooling path is mixed', () => {
  const d = fixture({ phases: { 1: [task(1, CRATE_SRC, DOC)], 2: [task(2, TOOL), task(3, TAURI)] } });
  routes(d, 1, { paths: [CRATE_SRC, DOC], profile: IVAN, profile_section: null, rule: 'mixed' });
  routes(d, 2, { paths: [TAURI, TOOL], profile: IVAN, profile_section: null, rule: 'mixed' });
});

test('US1 s5: only unowned paths, or no path at all, is unmatched and goes to the default', () => {
  const d = fixture({ phases: { 1: [task(1, DOC)], 2: [task(2, TOOL)], 3: ['- [ ] T004 Think about it'], 4: [task(5, 'package.json', 'pnpm-lock.yaml')] } });
  routes(d, 1, { paths: [DOC], profile: IVAN, profile_section: null, rule: 'unmatched' });
  routes(d, 2, { paths: [TOOL], profile: IVAN, profile_section: null, rule: 'unmatched' });
  routes(d, 3, { paths: [], profile: IVAN, profile_section: null, rule: 'unmatched' });
  routes(d, 4, { paths: ['package.json', 'pnpm-lock.yaml'], profile: IVAN, profile_section: null, rule: 'unmatched' });
});

test('feature-record paths are ignored: a Rust phase that ticks tasks.md stays stack:rust-randy, records alone are unmatched', () => {
  const d = fixture({ phases: { 1: [task(1, CRATE_SRC, TASKS_FILE)], 2: [task(2, TASKS_FILE, p('ops', '002-b', 'op.md'))] } });
  routes(d, 1, { paths: [CRATE_SRC], profile: RANDY, profile_section: RANDY_SECTION, rule: `stack:${RANDY}` });
  routes(d, 2, { paths: [], profile: IVAN, profile_section: null, rule: 'unmatched' });
});

test('an op is routed the same way as a mission phase', () => {
  const op = p('ops', '002-b');
  const d = fixture({ feature: op, phases: { 1: [task(1, CRATE_TEST)] } });
  routes(d, 1, { paths: [CRATE_TEST], profile: RANDY, profile_section: RANDY_SECTION, rule: `stack:${RANDY}` });
});

test('US1 s6: a phase that is not in tasks.md is refused with exit 1 and no profile', () => {
  const d = fixture({ phases: { 1: [task(1, DOC)] } });
  refuses(router(d, '9'), '9');
});

test('US1 s6: no current feature (no feature.json, or one not naming specs/NNN-x or ops/NNN-x) is refused', () => {
  refuses(router(fixture({ featureJson: false, phases: { 1: [task(1, DOC)] } }), '1'));
  const d = fixture({ phases: { 1: [task(1, DOC)] } });
  writeFileSync(join(d, '.specify/feature.json'), '{"feature_directory": "docs"}\n');
  refuses(router(d, '1'), 'docs');
});

test('US1 s7: a specialist without a routing entry owns nothing: mission-ui or mission-shell only is unmatched, with Rust it is mixed', () => {
  const d = fixture({ routing: RUST_ONLY, phases: { 1: [task(1, UI_FILE)], 2: [task(2, SHELL_FILE)], 3: [task(3, CRATE_SRC, UI_FILE)] } });
  routes(d, 1, { paths: [UI_FILE], profile: IVAN, profile_section: null, rule: 'unmatched' });
  routes(d, 2, { paths: [SHELL_FILE], profile: IVAN, profile_section: null, rule: 'unmatched' });
  routes(d, 3, { paths: [CRATE_SRC, UI_FILE], profile: IVAN, profile_section: null, rule: 'mixed' });
});

test('US1 s10: an unbackticked slash word outside a top-level directory is not a phase path', () => {
  const d = fixture({ phases: { 1: [`- [ ] T001 Support in Lit/Svelte, write ${tick(CRATE_SRC)}`] } });
  routes(d, 1, { paths: [CRATE_SRC], profile: RANDY, profile_section: RANDY_SECTION, rule: `stack:${RANDY}` });
});

test('US1 s11: a path token with a ".." segment is refused, naming the token', () => {
  for (const token of [p('specs', '..', 'tooling', 'x'), p('crates', '..', 'docs', 'x.md')]) {
    const d = fixture({ phases: { 1: [task(1, token)] } });
    refuses(router(d, '1'), token);
  }
});

test('usage errors exit 2 and print nothing', () => {
  const d = fixture({ phases: { 1: [task(1, DOC)] } });
  for (const args of [['x'], [], ['0'], ['1', '--recrod'], ['1', '--record', 'extra']]) {
    const r = router(d, ...args);
    assert.equal(r.status, 2, `${JSON.stringify(args)}: ${r.stderr}`);
    assert.equal(r.stdout, '');
  }
});

// --- T007: refusals (US2) ---

test('US2 s1: reviewer-renata as the default is refused, named as not an implementer', () => {
  const d = fixture({ routing: { ...RUST_ONLY, default: RENATA, implementers: [RENATA, IVAN, RANDY] }, phases: { 1: [task(1, DOC)] } });
  const r = router(d, '1');
  refuses(r, RENATA);
  assert.match(r.stderr, /not an implementer/);
});

test('US2 s2: a stack entry outside the implementer set is refused even when no phase path matches it', () => {
  const routing = { default: IVAN, implementers: [IVAN, RENATA], specialists: [{ profile: RENATA, patterns: [p('gates', '**')] }] };
  const d = fixture({ routing, phases: { 1: [task(1, DOC)] } });
  const r = router(d, '1');
  refuses(r, RENATA);
  assert.match(r.stderr, /not an implementer/);
});

test('US2 s3: a chosen profile without an agent file is refused (specialist, and the default as a regression)', () => {
  const noRandy = { [IVAN]: DEFAULT_AGENTS[IVAN] };
  refuses(router(fixture({ routing: RUST_ONLY, agents: noRandy, phases: { 1: [task(1, CRATE_SRC)] } }), '1'), p('.claude', 'agents', `${RANDY}.md`));
  refuses(router(fixture({ routing: RUST_ONLY, agents: {}, phases: { 1: [task(1, DOC)] } }), '1'), p('.claude', 'agents', `${IVAN}.md`));
});

// Each validity rule of contracts/routing-config.md has a refusal fixture (US2 s4): [label, routing, named in stderr].
const INVALID_ROUTING = [
  ['rule 1: the file is missing', null, 'routing.json'],
  ['rule 1: not JSON', '{ "default": ', 'routing.json'],
  ['rule 1: not a JSON object', '["implementer-ivan"]\n', 'routing.json'],
  ['rule 2: no default', { implementers: [IVAN], specialists: [] }, 'default'],
  ['rule 2: default is an implementer other than implementer-ivan', { default: RANDY, implementers: [IVAN, RANDY], specialists: [] }, RANDY],
  ['rule 2: default not in implementers', { default: IVAN, implementers: [RANDY], specialists: [] }, IVAN],
  ['rule 3: implementers not an array', { default: IVAN, implementers: IVAN, specialists: [] }, 'implementers'],
  ['rule 3: an implementer outside the fixed set', { default: IVAN, implementers: [IVAN, 'bob-builder'], specialists: [] }, 'bob-builder'],
  ['rule 3: a duplicate implementer', { default: IVAN, implementers: [IVAN, RANDY, RANDY], specialists: [] }, RANDY],
  ['rule 4: specialists not an array', { default: IVAN, implementers: [IVAN], specialists: {} }, 'specialists'],
  ['rule 4: a specialist that is not an object', { default: IVAN, implementers: [IVAN, RANDY], specialists: [RANDY] }, 'specialists'],
  ['rule 5: a specialist not in implementers', { default: IVAN, implementers: [IVAN], specialists: [{ profile: RANDY, patterns: RUST }] }, RANDY],
  ['rule 5: the default as a specialist', { default: IVAN, implementers: [IVAN], specialists: [{ profile: IVAN, patterns: RUST }] }, IVAN],
  ['rule 5: one specialist twice', { default: IVAN, implementers: [IVAN, RANDY], specialists: [{ profile: RANDY, patterns: RUST }, { profile: RANDY, patterns: UI }] }, RANDY],
  ['rule 6: patterns missing', { default: IVAN, implementers: [IVAN, RANDY], specialists: [{ profile: RANDY }] }, 'patterns'],
  ['rule 6: patterns empty', { default: IVAN, implementers: [IVAN, RANDY], specialists: [{ profile: RANDY, patterns: [] }] }, 'patterns'],
  ['rule 6: an empty pattern', { default: IVAN, implementers: [IVAN, RANDY], specialists: [{ profile: RANDY, patterns: [''] }] }, 'pattern'],
  ['rule 6: a pattern that is not a string', { default: IVAN, implementers: [IVAN, RANDY], specialists: [{ profile: RANDY, patterns: [7] }] }, 'pattern'],
  ['rule 6: a pattern with a ".." segment', { default: IVAN, implementers: [IVAN, RANDY], specialists: [{ profile: RANDY, patterns: [p('crates', '..', '**')] }] }, p('crates', '..', '**')],
  ['rule 6: a pattern with a leading slash', { default: IVAN, implementers: [IVAN, RANDY], specialists: [{ profile: RANDY, patterns: [`/${p('crates', '**')}`] }] }, `/${p('crates', '**')}`],
  ['rule 7: another top-level key', { ...RUST_ONLY, fallback: IVAN }, 'fallback'],
];

for (const [label, routing, named] of INVALID_ROUTING) {
  test(`US2 s4: an invalid routing configuration is refused, naming the problem (${label})`, () => {
    const d = fixture({ routing, phases: { 1: [task(1, DOC)] } });
    refuses(router(d, '1'), named);
  });
}

const INVALID_ROOT_FILES = [
  ['missing', null],
  ['not JSON', '{ "root_files": '],
  ['root_files not an array', { root_files: 'Cargo.toml' }],
  ['an entry with a slash', { root_files: [...ROOT_FILES.root_files, p('crates', 'x')] }],
  ['a required name missing', { root_files: ['Cargo.lock', 'Cargo.toml', 'package.json', 'pnpm-lock.yaml'] }],
];

for (const [label, rootFiles] of INVALID_ROOT_FILES) {
  test(`US2 s4: an invalid root-files.json is refused, naming it (${label})`, () => {
    const d = fixture({ rootFiles, phases: { 1: [task(1, DOC)] } });
    refuses(router(d, '1'), 'root-files.json');
  });
}

test('US2 s5: a path matching two configured specialists is refused, naming the path and both specialists', () => {
  const routing = { default: IVAN, implementers: [IVAN, RANDY, LILLY], specialists: [{ profile: RANDY, patterns: [p('crates', '**')] }, { profile: LILLY, patterns: [p('crates', 'studio-core', '**')] }] };
  const d = fixture({ routing, phases: { 1: [task(1, CRATE_SRC)] } });
  refuses(router(d, '1'), CRATE_SRC, RANDY, LILLY);
});

test('unsafe tokens: a token that normalisation changes is refused, naming the token', () => {
  for (const token of [`./${CRATE_SRC}`, p('crates', '', 'x.rs'), p('crates', '.', 'x.rs')]) {
    const d = fixture({ phases: { 1: [task(1, token)] } });
    refuses(router(d, '1'), token);
  }
});

test('a route.json naming reviewer-renata is refused in either mode', () => {
  const d = fixture({ phases: { 2: [task(1, DOC)] } });
  mkdirSync(dirname(recordFile(d, 2)), { recursive: true });
  const bad = line({ paths: [DOC], phase: '2', profile: RENATA, profile_section: null, rule: 'unmatched' });
  writeFileSync(recordFile(d, 2), bad);
  refuses(router(d, '2'), RENATA);
  refuses(router(d, '2', '--record'), RENATA);
  assert.equal(readFileSync(recordFile(d, 2), 'utf8'), bad, 'the record is never rewritten');
});

// --- T008: record mode (US1 s8, s9, s13) ---

test('US1 s8: without --record nothing is written; --record writes route.json holding exactly the printed line', () => {
  const d = fixture({ phases: { 2: [task(1, CRATE_TEST, CRATE_SRC)] } });
  const expected = { paths: [CRATE_SRC, CRATE_TEST], profile: RANDY, profile_section: RANDY_SECTION, rule: `stack:${RANDY}` };
  routes(d, 2, expected);
  assert.ok(!existsSync(recordFile(d, 2)), 'a run without --record writes nothing');
  assert.equal(git(d, 'status', '--porcelain'), '', 'a run without --record leaves the tree clean');
  const r = routes(d, 2, expected, '--record');
  assert.equal(readFileSync(recordFile(d, 2), 'utf8'), r.stdout);
  const rec = parsed(readFileSync(recordFile(d, 2), 'utf8'));
  assert.deepEqual(Object.keys(rec ?? {}), ['paths', 'phase', 'profile', 'profile_section', 'rule']);
  assert.deepEqual(rec.paths, [...rec.paths].sort());
});

test('US1 s9: an existing record with the same profile wins: never rewritten, both modes exit 0 with the current hash', () => {
  const d = fixture({ phases: { 2: [task(1, CRATE_SRC)] } });
  mkdirSync(dirname(recordFile(d, 2)), { recursive: true });
  const old = line({ paths: [CRATE_SRC], phase: '2', profile: RANDY, profile_section: `sha256:${'0'.repeat(64)}`, rule: `stack:${RANDY}` });
  writeFileSync(recordFile(d, 2), old);
  const expected = { paths: [CRATE_SRC], profile: RANDY, profile_section: RANDY_SECTION, rule: `stack:${RANDY}` };
  routes(d, 2, expected);
  routes(d, 2, expected, '--record');
  assert.equal(readFileSync(recordFile(d, 2), 'utf8'), old);
});

test('US1 s9: an existing record naming another profile is refused in either mode, naming both profiles', () => {
  const d = fixture({ phases: { 2: [task(1, CRATE_SRC)] } });
  mkdirSync(dirname(recordFile(d, 2)), { recursive: true });
  const old = line({ paths: [DOC], phase: '2', profile: IVAN, profile_section: null, rule: 'unmatched' });
  writeFileSync(recordFile(d, 2), old);
  refuses(router(d, '2'), IVAN, RANDY);
  refuses(router(d, '2', '--record'), IVAN, RANDY);
  assert.equal(readFileSync(recordFile(d, 2), 'utf8'), old);
});

test('an unreadable route.json is refused, naming the file', () => {
  const d = fixture({ phases: { 2: [task(1, DOC)] } });
  mkdirSync(dirname(recordFile(d, 2)), { recursive: true });
  writeFileSync(recordFile(d, 2), '{"profile": ');
  refuses(router(d, '2'), 'route.json');
  refuses(router(d, '2', '--record'), 'route.json');
});

test('US1 s13: profile_section is the sha256 of the stack section, null for a profile without one, in line and record', () => {
  const d = fixture({ phases: { 1: [task(1, CRATE_SRC)], 2: [task(2, DOC)] } });
  routes(d, 1, { paths: [CRATE_SRC], profile: RANDY, profile_section: RANDY_SECTION, rule: `stack:${RANDY}` }, '--record');
  routes(d, 2, { paths: [DOC], profile: IVAN, profile_section: null, rule: 'unmatched' }, '--record');
  assert.equal(parsed(readFileSync(recordFile(d, 1), 'utf8'))?.profile_section, RANDY_SECTION);
  assert.equal(parsed(readFileSync(recordFile(d, 2), 'utf8'))?.profile_section, null);
});

test('US1 s13: implementer-ivan\'s general notes section is hashed when the profile has one', () => {
  const d = fixture({ agents: { ...DEFAULT_AGENTS, [IVAN]: agentText(IVAN, NOTES) }, phases: { 1: [task(1, DOC)] } });
  routes(d, 1, { paths: [DOC], profile: IVAN, profile_section: hash(NOTES), rule: 'unmatched' }, '--record');
});

test('profile_section is read at HEAD; --record refuses while the agent file differs from HEAD and writes nothing', () => {
  const d = fixture({ phases: { 1: [task(1, CRATE_SRC)] } });
  writeFileSync(join(d, '.claude/agents', `${RANDY}.md`), agentText(RANDY, STACK('edited')));
  routes(d, 1, { paths: [CRATE_SRC], profile: RANDY, profile_section: RANDY_SECTION, rule: `stack:${RANDY}` });
  refuses(router(d, '1', '--record'), `${RANDY}.md`);
  assert.ok(!existsSync(recordFile(d, 1)));
});

// --- Review round 1 notes R1-02, R1-03, R1-04: git resolution and record confinement ---

const routerUrl = pathToFileURL(join(root, 'tooling/speckit/bin/route-implementer.mjs')).href;

test('R1-02: the router never runs a git from PATH: a failing git first on PATH does not change the routing', () => {
  const d = fixture({ phases: { 1: [task(1, CRATE_SRC)] } });
  const bin = mkdtempSync(join(tmpdir(), 'route-path-'));
  temps.push(bin);
  writeFileSync(join(bin, 'git'), '#!/bin/sh\necho "fake git" >&2\nexit 1\n', { mode: 0o755 });
  const r = spawnSync(process.execPath, ['tooling/speckit/bin/route-implementer.mjs', '1'], { cwd: d, encoding: 'utf8', env: { ...process.env, PATH: bin } });
  assert.equal(r.status, 0, `exit 0 expected, stderr: ${r.stderr}`);
  assert.equal(r.stdout, line({ paths: [CRATE_SRC], phase: '1', profile: RANDY, profile_section: RANDY_SECTION, rule: `stack:${RANDY}` }));
});

test('R1-03: a missing git is its own refusal in either mode, never profile_section null or "differs from HEAD"', async () => {
  const { route, Refusal } = await import(routerUrl);
  const d = fixture({ phases: { 1: [task(1, CRATE_SRC)] } });
  for (const record of [false, true]) {
    assert.throws(
      () => route('1', { root: d, record, gitBin: null }),
      (e) => e instanceof Refusal && /git not found/.test(e.message) && !/differs from HEAD/.test(e.message),
      `record=${record}: refused because git is missing`,
    );
  }
  assert.ok(!existsSync(recordFile(d, 1)), 'nothing is written');
});

function outsideDir() {
  const o = mkdtempSync(join(tmpdir(), 'route-outside-'));
  temps.push(o);
  return o;
}

test('R1-04: a symlinked reviews/phase-N or reviews directory pointing outside the feature is refused, nothing written there', () => {
  for (const link of [join('reviews', 'phase-1'), 'reviews']) {
    const d = fixture({ phases: { 1: [task(1, CRATE_SRC)] } });
    const out = outsideDir();
    if (link !== 'reviews') mkdirSync(join(d, FEATURE, 'reviews'), { recursive: true });
    else mkdirSync(join(out, 'phase-1'));
    symlinkSync(out, join(d, FEATURE, link));
    refuses(router(d, '1', '--record'), 'route.json', 'outside');
    refuses(router(d, '1'), 'route.json', 'outside');
    assert.ok(!existsSync(join(out, 'route.json')) && !existsSync(join(out, 'phase-1', 'route.json')), `${link}: nothing written outside`);
  }
});

test('R1-04: a route.json that is a symlink outside the feature (existing or dangling) is refused, nothing written', () => {
  const d = fixture({ phases: { 1: [task(1, CRATE_SRC)] } });
  const out = outsideDir();
  const rec = line({ paths: [CRATE_SRC], phase: '1', profile: RANDY, profile_section: RANDY_SECTION, rule: `stack:${RANDY}` });
  writeFileSync(join(out, 'route.json'), rec);
  mkdirSync(dirname(recordFile(d, 1)), { recursive: true });
  symlinkSync(join(out, 'route.json'), recordFile(d, 1));
  refuses(router(d, '1'), 'route.json', 'outside');
  refuses(router(d, '1', '--record'), 'route.json', 'outside');
  const d2 = fixture({ phases: { 1: [task(1, CRATE_SRC)] } });
  const out2 = outsideDir();
  mkdirSync(dirname(recordFile(d2, 1)), { recursive: true });
  symlinkSync(join(out2, 'route.json'), recordFile(d2, 1));
  refuses(router(d2, '1', '--record'), 'route.json', 'outside');
  assert.ok(!existsSync(join(out2, 'route.json')), 'a dangling link is not followed');
});

test('R1-04: a real reviews/phase-N directory inside the feature still records', () => {
  const d = fixture({ phases: { 1: [task(1, CRATE_SRC)] } });
  mkdirSync(dirname(recordFile(d, 1)), { recursive: true });
  const r = routes(d, 1, { paths: [CRATE_SRC], profile: RANDY, profile_section: RANDY_SECTION, rule: `stack:${RANDY}` }, '--record');
  assert.equal(readFileSync(recordFile(d, 1), 'utf8'), r.stdout);
});

// Phase 2 round 3 OP-02: the trailing-slash strip of feature_directory is linear and keeps its result.
test('phase 2 round 3 OP-02: trailing slashes of feature_directory are stripped as before (relative and absolute)', () => {
  for (const tail of ['/', '///']) {
    for (const abs of [false, true]) {
      const d = fixture({ phases: { 1: [task(1, CRATE_SRC)] } });
      writeFileSync(join(d, '.specify/feature.json'), `${JSON.stringify({ feature_directory: `${abs ? `${d}/` : ''}${FEATURE}${tail}` })}\n`);
      routes(d, 1, { paths: [CRATE_SRC], profile: RANDY, profile_section: RANDY_SECTION, rule: `stack:${RANDY}` });
    }
  }
});

test('phase 2 round 3 OP-02: a feature_directory of many slashes before a last character is refused in linear time', () => {
  const d = fixture({ phases: { 1: [task(1, CRATE_SRC)] } });
  writeFileSync(join(d, '.specify/feature.json'), `${JSON.stringify({ feature_directory: `${'/'.repeat(150000)}x` })}\n`);
  const r = spawnSync(process.execPath, ['tooling/speckit/bin/route-implementer.mjs', '1'], { cwd: d, encoding: 'utf8', timeout: 4000 });
  assert.equal(r.error, undefined, 'the router finishes well inside 4 s (the backtracking strip takes several seconds)');
  refuses(r, 'no current feature');
});

// --- profile-section.mjs (R11, R13): the section bounds the hash covers ---

const sectionUrl = pathToFileURL(join(root, 'tooling/speckit/bin/lib/profile-section.mjs')).href;
async function sectionLib() {
  const mod = await import(sectionUrl).catch(() => null);
  assert.ok(mod, 'tooling/speckit/bin/lib/profile-section.mjs loads');
  return mod;
}

test('profileSection runs from the stack or general notes heading to the shared-contract marker or the next "## " heading', async () => {
  const { profileSection, sectionHash } = await sectionLib();
  assert.equal(profileSection(agentText(RANDY, STACK(RANDY))), STACK(RANDY), 'ends before the begin marker; "### " does not end it');
  assert.equal(profileSection(agentText(IVAN, NOTES)), NOTES);
  const beforeHeading = '## Stack: x\n\nbody\n\n';
  assert.equal(profileSection(`---\nname: x\n---\n\nIntro.\n\n${beforeHeading}## Output\n\nmore\n`), beforeHeading, 'ends before the next top-level heading');
  assert.equal(profileSection(`Intro.\n\n${beforeHeading}`), beforeHeading, 'runs to the end of the file');
  assert.equal(profileSection(agentText(IVAN)), null);
  assert.equal(sectionHash(agentText(RANDY, STACK(RANDY))), RANDY_SECTION);
  assert.equal(sectionHash(agentText(IVAN)), null);
});

// Phase 2 round 3 OP-03: the heading test cannot backtrack and matches exactly the lines it matched before.
const HEADING_TABLE = [
  ['## Stack: rust', true],
  ['## Stack: ', true],
  ['## Stack:  \t ', true],
  ['## Stack: x\r', true],
  ['## Stack: x \r \t', true],
  ['## Stack: x\u2028', true],
  ['## Stack: x\u2029 \r', true],
  ['## Stack: a\u00a0b\u00a0', true],
  ['## Stack: a\rb', false],
  ['## Stack: a\u2028b', false],
  ['## Stack: a\r \rb', false],
  ['## Stack:', false],
  ['## Stack:x', false],
  ['## stack: x', false],
  ['##  Stack: x', false],
  [' ## Stack: x', false],
  ['### Stack: x', false],
  ['## General notes', true],
  ['## General notes \t\r', true],
  ['## General notes\u00a0\u2028', true],
  ['## General notes x', false],
  ['## General notesx', false],
  ['## General Notes', false],
  ['## General', false],
];

test('phase 2 round 3 OP-03: the stack or general notes heading matches exactly the lines it matched before', async () => {
  const { profileSection } = await sectionLib();
  for (const [heading, matches] of HEADING_TABLE) {
    const got = profileSection(`Intro.\n\n${heading}\nbody\n`);
    assert.equal(got !== null, matches, `${JSON.stringify(heading)} matches: ${matches}`);
    if (matches) assert.equal(got, `${heading}\nbody\n`);
  }
});

test('phase 2 round 3 OP-03: an adversarial heading line is classified in linear time', async () => {
  const { profileSection } = await sectionLib();
  const heading = `## Stack: ${' '.repeat(100000)}\r\r!`;
  const start = Date.now();
  assert.equal(profileSection(`${heading}\nbody\n`), null);
  const ms = Date.now() - start;
  assert.ok(ms < 500, `classified in ${ms} ms; the backtracking heading regex takes seconds`);
});

// --- T009: route.sh commits the record alone (US1 s8, s12) ---

test('route.sh commits reviews/phase-N/route.json alone, signed off, and prints the routing line', () => {
  const d = fixture({ phases: { 2: [task(1, CRATE_SRC)] } });
  writeFileSync(join(d, DOC), 'staged elsewhere\n');
  git(d, 'add', DOC);
  const head = git(d, 'rev-parse', 'HEAD').trim();
  const r = routeSh(d, '2');
  assert.equal(r.status, 0, r.stderr);
  const expected = line({ paths: [CRATE_SRC], phase: '2', profile: RANDY, profile_section: RANDY_SECTION, rule: `stack:${RANDY}` });
  assert.equal(r.stdout, expected);
  assert.equal(git(d, 'rev-parse', 'HEAD~1').trim(), head, 'one new commit');
  assert.equal(git(d, 'show', '--format=', '--name-only', 'HEAD'), `${p(FEATURE, 'reviews', 'phase-2', 'route.json')}\n`);
  assert.equal(git(d, 'show', 'HEAD:' + p(FEATURE, 'reviews', 'phase-2', 'route.json')), expected);
  const msg = git(d, 'log', '-1', '--format=%B');
  assert.match(msg, /^chore\(phase-2\): routing record\n/);
  assert.match(msg, /^Signed-off-by: T <t@example\.invalid>$/m);
  assert.equal(git(d, 'diff', '--cached', '--name-only'), `${DOC}\n`, 'other staged changes stay staged');
});

test('route.sh commits nothing when the record already exists', () => {
  const d = fixture({ phases: { 2: [task(1, CRATE_SRC)] } });
  assert.equal(routeSh(d, '2').status, 0);
  const head = git(d, 'rev-parse', 'HEAD').trim();
  const r = routeSh(d, '2');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(parsed(r.stdout)?.profile, RANDY);
  assert.equal(git(d, 'rev-parse', 'HEAD').trim(), head);
});

test('phase 2 round 4 OP-01: after a refused commit, a re-run commits the record still missing from HEAD', () => {
  const d = fixture({ phases: { 2: [task(1, CRATE_SRC)] } });
  const rec = p(FEATURE, 'reviews', 'phase-2', 'route.json');
  const hook = join(d, '.git', 'hooks', 'pre-commit');
  mkdirSync(dirname(hook), { recursive: true });
  writeFileSync(hook, '#!/bin/sh\necho "hook refuses" >&2\nexit 1\n', { mode: 0o755 });
  const head = git(d, 'rev-parse', 'HEAD').trim();
  const first = routeSh(d, '2');
  assert.equal(first.status, 1, 'the refused commit fails the first run');
  assert.equal(git(d, 'rev-parse', 'HEAD').trim(), head);
  assert.equal(git(d, 'diff', '--cached', '--name-only'), `${rec}\n`, 'the record is left staged');
  rmSync(hook);
  const r = routeSh(d, '2');
  assert.equal(r.status, 0, r.stderr);
  const expected = line({ paths: [CRATE_SRC], phase: '2', profile: RANDY, profile_section: RANDY_SECTION, rule: `stack:${RANDY}` });
  assert.equal(r.stdout, expected);
  assert.notEqual(git(d, 'rev-parse', 'HEAD').trim(), head, 'the re-run commits the record HEAD lacks');
  assert.equal(git(d, 'rev-parse', 'HEAD~1').trim(), head, 'the re-run makes the one routing commit');
  assert.equal(git(d, 'show', '--format=', '--name-only', 'HEAD'), `${rec}\n`);
  assert.equal(git(d, 'show', `HEAD:${rec}`), expected);
  assert.match(git(d, 'log', '-1', '--format=%B'), /^chore\(phase-2\): routing record\n/);
  assert.equal(git(d, 'diff', '--cached', '--name-only'), '', 'nothing is left staged');
});

test('route.sh commits nothing and keeps the router\'s exit when the router refuses', () => {
  const d = fixture({ phases: { 2: [task(1, CRATE_SRC)] } });
  const head = git(d, 'rev-parse', 'HEAD').trim();
  const r = routeSh(d, '9');
  assert.equal(r.status, 1, r.stderr);
  assert.equal(r.stdout, '');
  assert.equal(git(d, 'rev-parse', 'HEAD').trim(), head);
  const bad = fixture({ routing: { ...RUST_ONLY, default: RENATA }, phases: { 2: [task(1, CRATE_SRC)] } });
  const badHead = git(bad, 'rev-parse', 'HEAD').trim();
  const r2 = routeSh(bad, '2');
  assert.equal(r2.status, 1, r2.stderr);
  assert.equal(git(bad, 'rev-parse', 'HEAD').trim(), badHead);
  assert.ok(!existsSync(recordFile(bad, 2)));
});

test('route.sh refuses a phase that is not a number with exit 2', () => {
  const d = fixture({ phases: { 2: [task(1, CRATE_SRC)] } });
  const r = routeSh(d, 'x');
  assert.equal(r.status, 2, r.stderr);
  assert.equal(r.stdout, '');
});

// --- T024: the real routing configuration and profiles (US1 s1, US5 s1, s2, s5, s7) ---

const REAL_ROUTING = p('tooling', 'speckit', 'governance', 'routing.json');
const REAL_ROOT_FILES = p('tooling', 'speckit', 'governance', 'root-files.json');
const realAgentFile = (name) => join(root, '.claude', 'agents', `${name}.md`);
// The committed implementer profiles that exist, copied as they are.
const realAgents = () => Object.fromEntries([IVAN, RANDY, LILLY, SVEN].filter((n) => existsSync(realAgentFile(n))).map((n) => [n, readFileSync(realAgentFile(n), 'utf8')]));
const realFixture = (phases) => fixture({ routing: readFileSync(join(root, REAL_ROUTING), 'utf8'), rootFiles: readFileSync(join(root, REAL_ROOT_FILES), 'utf8'), agents: realAgents(), phases });

function realProfile(name) {
  assert.ok(existsSync(realAgentFile(name)), `.claude/agents/${name}.md exists`);
  return readFileSync(realAgentFile(name), 'utf8');
}

test('US1 s1 (real config): a phase naming only crates and Tauri source paths routes to rust-randy, hashed by its stack section', async () => {
  const { sectionHash } = await sectionLib();
  const d = realFixture({ 1: [task(1, DOC)], 2: [task(2, CRATE_SRC, TAURI), task(3, CRATE_TEST)] });
  const r = router(d, '2');
  assert.equal(r.status, 0, `exit 0 expected, stderr: ${r.stderr}`);
  const out = parsed(r.stdout);
  assert.ok(out, `one JSON line expected: ${r.stdout}`);
  assert.equal(out.profile, RANDY);
  assert.equal(out.rule, `stack:${RANDY}`);
  assert.deepEqual(out.paths, [TAURI, CRATE_SRC, CRATE_TEST].sort());
  const section = sectionHash(realProfile(RANDY));
  assert.match(String(section), /^sha256:[0-9a-f]{64}$/, 'rust-randy has a stack section');
  assert.equal(r.stdout, line({ paths: out.paths, phase: '2', profile: RANDY, profile_section: section, rule: `stack:${RANDY}` }));
});

test('US1 s1 (real config): the dashboard server tree and the Rust root files route to rust-randy', () => {
  const server = p('apps', 'dashboard', 'server', 'src', 'main.rs');
  const d = realFixture({ 3: [task(1, server, 'Cargo.toml'), task(2, 'rust-toolchain.toml', 'Cargo.lock')] });
  const out = parsed(router(d, '3').stdout);
  assert.equal(out?.profile, RANDY);
  assert.equal(out?.rule, `stack:${RANDY}`);
});

test('US5 s5, s7 (real config): rust-randy is an implementer and a specialist with the Rust host patterns; lit-lilly and svelte-sven have no entry', () => {
  const config = JSON.parse(readFileSync(join(root, REAL_ROUTING), 'utf8'));
  assert.equal(config.default, IVAN);
  assert.deepEqual(config.implementers, [IVAN, RANDY]);
  assert.deepEqual(config.specialists, [{ profile: RANDY, patterns: RUST }]);
  for (const name of [LILLY, SVEN]) {
    assert.ok(!config.implementers.includes(name), `${name} is not an implementer`);
    assert.ok(!config.specialists.some((s) => s.profile === name), `${name} has no specialist entry`);
    assert.ok(!existsSync(realAgentFile(name)), `${name} has no profile yet`);
  }
});

test('US5 s5 (real config): mission-ui or mission-shell paths are unmatched and go to implementer-ivan; with a Rust path the phase is mixed', async () => {
  const { sectionHash } = await sectionLib();
  const ivanSection = sectionHash(realProfile(IVAN));
  const d = realFixture({ 1: [task(1, UI_FILE)], 2: [task(2, SHELL_FILE)], 3: [task(3, UI_FILE, SHELL_FILE)], 4: [task(4, CRATE_SRC, UI_FILE)], 5: [task(5, TAURI), task(6, SHELL_FILE)] });
  routes(d, 1, { paths: [UI_FILE], profile: IVAN, profile_section: ivanSection, rule: 'unmatched' });
  routes(d, 2, { paths: [SHELL_FILE], profile: IVAN, profile_section: ivanSection, rule: 'unmatched' });
  routes(d, 3, { paths: [UI_FILE, SHELL_FILE].sort(), profile: IVAN, profile_section: ivanSection, rule: 'unmatched' });
  routes(d, 4, { paths: [CRATE_SRC, UI_FILE].sort(), profile: IVAN, profile_section: ivanSection, rule: 'mixed' });
  routes(d, 5, { paths: [TAURI, SHELL_FILE].sort(), profile: IVAN, profile_section: ivanSection, rule: 'mixed' });
});

const syncUrl = pathToFileURL(join(root, 'tooling/speckit/bin/sync-check.mjs')).href;

test('US5 s1, s7 (real profile): rust-randy has implementer-ivan\'s tools, procedures and shared contract, and check 10 passes on the repository', async () => {
  const randy = realProfile(RANDY);
  const ivan = realProfile(IVAN);
  const contract = (text) => {
    const begin = text.indexOf('<!-- shared-contract:begin -->');
    const end = text.indexOf('<!-- shared-contract:end -->');
    assert.ok(begin >= 0 && end > begin, 'one shared-contract block');
    return text.slice(begin, end);
  };
  const tools = (text) => /^tools: (.*)$/m.exec(text)?.[1];
  assert.match(randy, /^---\nname: rust-randy\n/);
  assert.equal(tools(randy), tools(ivan));
  assert.equal(tools(randy), 'Read, Grep, Glob, Edit, Write, Bash');
  assert.equal(contract(randy), contract(ivan), 'the shared contract byte for byte');
  for (const procedure of ['speckit-story-implement', 'speckit-story-fix']) assert.ok(randy.includes(procedure), `names ${procedure}`);
  assert.ok(!randy.includes('speckit-story-review'), 'never the reviewer\'s procedure (FR-011)');
  const sync = await import(syncUrl).catch(() => null);
  assert.ok(sync, 'tooling/speckit/bin/sync-check.mjs loads');
  const { problems } = sync.check(root);
  assert.deepEqual(problems.filter((x) => x.startsWith('profiles:')), []);
});

test('US5 s2 (real profile): rust-randy\'s stack section covers cargo, clippy, the pinned toolchain, tokio tests, the host boundaries and red tests in tests/', async () => {
  const { profileSection } = await sectionLib();
  const section = profileSection(realProfile(RANDY));
  assert.ok(section, 'rust-randy has a stack section');
  assert.match(section, /^## Stack: /);
  for (const needle of [/cargo fmt/, /cargo clippy/, /-D warnings/, /cargo test/, /rust-toolchain\.toml/, /tokio/, /Tauri/, /loopback/, /127\.0\.0\.1/, /Host and Origin/, /`tests\/`/]) {
    assert.match(section, needle);
  }
});
