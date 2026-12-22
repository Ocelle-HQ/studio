// Suite selection (plan D4, contracts/story-suites.md, data-model.md "Selection"; FR-008, US3): the pure
// `select(paths, {testPathspec})` of tooling/speckit/bin/story-suites.mjs, one case per shared input and per owned
// path, uncovered test files, svelte_only, ignored paths, the empty selection, the drift guard of the mission-shell
// suite's owned directories against the transitive `workspace:` dependencies of packages/mission-shell/package.json,
// and the CLI (`--from <sha> --to <sha> [--feature <rel>]`) in fixture repositories. Needs no workspace, so it runs
// in the hygiene gate (test:scripts, D13).
// Run: node --test tooling/speckit/test/story-suites.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { storyEnv } from './lib/story-env.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const CLI = join(root, 'tooling/speckit/bin/story-suites.mjs');
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

// The module is loaded once; while it is absent every case fails on its assertion, not on a load error.
const mod = await import(pathToFileURL(CLI).href).catch(() => ({}));
const select = (paths, opts = {}) => {
  assert.equal(typeof mod.select, 'function', 'tooling/speckit/bin/story-suites.mjs exports no select(paths, {testPathspec})');
  return mod.select(paths, { testPathspec: PATHSPEC, ...opts });
};

// The repository's test_pathspec (story-config.yml), as the flow reads it.
const configValue = (key) => {
  const text = readFileSync(join(root, 'tooling/speckit/extensions/story/story-config.yml'), 'utf8');
  const m = new RegExp(`^${key}:[ \\t]*(.*)$`, 'm').exec(text);
  assert.ok(m, `${key} is set in story-config.yml`);
  const v = m[1].trim();
  return v.length >= 2 && v.startsWith('"') && v.endsWith('"') ? v.slice(1, -1) : v;
};
const PATHSPEC = configValue('test_pathspec').split(/\s+/).filter(Boolean);
const ALL = ['node', 'contract', 'cargo', 'mission-shell'];
const sel = (suites, { uncovered = [], svelteOnly = [], shared = [] } = {}) => ({ suites, uncovered, svelte_only: svelteOnly, shared });

// ---- shared inputs select every suite (D4; one case per path, PLAN-CORRECTNESS-1-001) ----
for (const path of [
  'pnpm-lock.yaml',
  'pnpm-workspace.yaml',
  'package.json',
  '.npmrc',
  '.nvmrc',
  'tsconfig.base.json',
  'contracts/fixtures/sessions.json',
  'contracts/openapi.yaml',
  'Cargo.toml',
  'Cargo.lock',
  'rust-toolchain.toml',
  'tooling/speckit/bin/story-test.sh',
  'tooling/speckit/extensions/story/scripts/common.sh',
  '.specify/extensions/story/scripts/tdd-check.sh',
]) {
  test(`shared input ${path} selects every suite and is listed in shared`, () => {
    assert.deepEqual(select([path]), sel(ALL, { shared: [path] }));
  });
}

test('a package.json below the root is not a shared input', () => {
  assert.deepEqual(select(['apps/storybook/package.json']), sel([]));
  assert.deepEqual(select(['packages/mission-shell/package.json']), sel(['mission-shell']));
});

// ---- ownership ----
for (const [path, suites] of [
  ['scripts/contract/check.mjs', ['contract']],
  ['scripts/contract/check.test.mjs', ['contract']],
  ['scripts/contract/fixtures/a.json', ['contract']],
  ['scripts/hygiene/rules.mjs', ['node']],
  ['scripts/hygiene/hygiene.test.mjs', ['node']],
  ['apps/storybook/scripts/build.test.mjs', ['node']],
  ['gates/plants/contract/plant.json', ['node']],
  ['gates/plants/no-io/fixture.ts', ['node']],
  ['crates/kitty-core/src/lib.rs', ['cargo']],
  ['crates/kitty-core/tests/supervisor.rs', ['cargo']],
  ['crates/kitty-stub/tests/common/mod.rs', ['cargo']],
  ['apps/desktop/src-tauri/src/main.rs', ['cargo']],
  ['apps/desktop/src-tauri/tests/ipc.rs', ['cargo']],
  ['apps/dashboard/server/src/main.rs', ['cargo']],
  ['apps/dashboard/server/tests/api.rs', ['cargo']],
  ['packages/mission-shell/src/core/math.ts', ['mission-shell']],
  ['packages/mission-shell/src/Shell.svelte', ['mission-shell']],
  ['packages/mission-shell/test/logic/math.test.ts', ['mission-shell']],
  ['packages/mission-shell/test/support/range.ts', ['mission-shell']],
  ['packages/mission-ui/src/elements/button.ts', ['mission-shell']],
  ['vendor/ocelle/tokens/package.json', ['mission-shell']],
  ['vendor/ocelle/VENDOR.json', ['mission-shell']],
  ['packages/mission-shell/scripts/gen.test.mjs', ['node', 'mission-shell']],
]) {
  test(`${path} selects ${suites.join(' and ')}, with nothing uncovered`, () => {
    const got = select([path]);
    assert.deepEqual(got.suites, suites, JSON.stringify(got));
    assert.deepEqual(got.uncovered, [], JSON.stringify(got));
    assert.deepEqual(got.shared, [], JSON.stringify(got));
  });
}

test('a phase changing mission-shell sources and a Node script selects mission-shell and node only (US3-2)', () => {
  assert.deepEqual(select(['packages/mission-shell/src/core/math.ts', 'scripts/hygiene/rules.mjs']), sel(['node', 'mission-shell']));
});

test('a phase changing only mission-ui sources selects mission-shell and not node (US3-9, PLAN-FRESH-1-004 b)', () => {
  assert.deepEqual(select(['packages/mission-ui/src/elements/button.ts']), sel(['mission-shell']));
});

// ---- test files no selected suite runs are uncovered (FR-008, US3-4, US3-12) ----
for (const [path, suites] of [
  ['packages/mission-ui/test/button.test.ts', ['mission-shell']],
  ['apps/storybook/tests/visual/shell.spec.ts', []],
  ['gates/no-io.selftest.ts', []],
  ['gates/plants/x.selftest.ts', ['node']],
  ['packages/mission-shell/src/core/math.test.ts', ['mission-shell']],
]) {
  test(`${path} is uncovered`, () => {
    assert.deepEqual(select([path]), sel(suites, { uncovered: [path] }));
  });
}

test('a deleted test file selects its owner but is never uncovered or svelte_only', () => {
  const spec = 'apps/storybook/tests/visual/shell.spec.ts';
  const unit = 'packages/mission-shell/test/shell/entry.test.ts';
  assert.deepEqual(select([spec, unit], { deleted: [spec, unit] }), sel(['mission-shell']));
});

// ---- svelte_only: mission-shell test/**/*.test.ts outside test/logic/ (FR-002, US1-6) ----
test('mission-shell test files outside test/logic/ are svelte_only; logic files and helpers are not', () => {
  const paths = [
    'packages/mission-shell/test/shell/entry.test.ts',
    'packages/mission-shell/test/stream.test.ts',
    'packages/mission-shell/test/logic/a.test.ts',
    'packages/mission-shell/test/support/range.ts',
  ];
  assert.deepEqual(select(paths), sel(['mission-shell'], { svelteOnly: paths.slice(0, 2) }));
});

// ---- ignored paths and the empty selection (US3-6) ----
test('knowledge/speckit-flows/runs/ is ignored', () => {
  assert.deepEqual(select(['knowledge/speckit-flows/runs/014-story-test-ts-suites.md']), sel([]));
});

test('a docs-only change and an empty change both give the empty selection', () => {
  assert.deepEqual(select(['docs/development-workflow.md', 'README.md']), sel([]));
  assert.deepEqual(select([]), sel([]));
});

test('every suite is listed once, in the order node, contract, cargo, mission-shell', () => {
  const got = select(['packages/mission-shell/src/a.ts', 'crates/kitty-core/src/lib.rs', 'scripts/contract/check.mjs', 'scripts/x.mjs', 'scripts/y.mjs']);
  assert.deepEqual(got.suites, ALL);
});

// ---- the drift guard: mission-shell owns the directories of its transitive workspace: dependencies
// (PLAN-CORRECTNESS-1-009) ----
const tracked = execFileSync('git', ['ls-files', '--', '*package.json'], { cwd: root, encoding: 'utf8', env: storyEnv() }).split('\n')
  .filter((p) => /^(packages|apps|vendor\/ocelle)\/[^/]+\/package\.json$/.test(p));
const byName = new Map(tracked.map((p) => [JSON.parse(readFileSync(join(root, p), 'utf8')).name, dirname(p)]));
function workspaceClosure(dir) {
  const seen = new Set([dir]);
  const queue = [dir];
  while (queue.length) {
    const pkg = JSON.parse(readFileSync(join(root, queue.shift(), 'package.json'), 'utf8'));
    for (const field of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
      for (const [name, range] of Object.entries(pkg[field] ?? {})) {
        if (!String(range).startsWith('workspace:')) continue;
        const d = byName.get(name);
        assert.ok(d, `${name} (workspace:) is no workspace package`);
        if (!seen.has(d)) {
          seen.add(d);
          queue.push(d);
        }
      }
    }
  }
  return [...seen].sort();
}

test('drift guard: the mission-shell suite owns exactly the directories of its transitive workspace: dependencies', () => {
  const closure = workspaceClosure('packages/mission-shell');
  assert.ok(closure.includes('packages/mission-ui'), closure.join(' '));
  assert.ok(Array.isArray(mod.MISSION_SHELL_DIRS), 'story-suites.mjs exports no MISSION_SHELL_DIRS list');
  const owned = mod.MISSION_SHELL_DIRS;
  const under = (d, o) => d === o || d.startsWith(`${o}/`);
  assert.deepEqual(closure.filter((d) => !owned.some((o) => under(d, o))), [], 'workspace dependencies of mission-shell the suite does not own');
  assert.deepEqual(owned.filter((o) => !closure.some((d) => under(d, o))), [], 'owned directories that are no workspace dependency of mission-shell');
  for (const d of closure) assert.deepEqual(select([`${d}/src/x.ts`]).suites, ['mission-shell'], d);
});

// ---- the CLI (contracts/story-suites.md) ----
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', env: storyEnv({ GIT_CONFIG_NOSYSTEM: '1' }) });
function cliRepo() {
  const d = mkdtempSync(join(tmpdir(), 'story-suites-'));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  mkdirSync(join(d, '.specify/extensions/story'), { recursive: true });
  cpSync(join(root, 'tooling/speckit/extensions/story/story-config.yml'), join(d, '.specify/extensions/story/story-config.yml'));
  writeFileSync(join(d, 'README.md'), 'fixture\n');
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'base');
  return d;
}
const commit = (d, files, remove = []) => {
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(dirname(join(d, p)), { recursive: true });
    writeFileSync(join(d, p), text);
  }
  for (const p of remove) git(d, 'rm', '-q', p);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'change');
  return git(d, 'rev-parse', 'HEAD').trim();
};
// Output quoted in an assertion message is defanged, so a failure here is never read as a missing package or a
// module error of this file by the runner that runs it.
const DEFANG = { 'Cannot find': 'Cannot·find', ERR_MODULE_NOT_FOUND: 'ERR·MODULE·NOT·FOUND', MODULE_NOT_FOUND: 'MODULE·NOT·FOUND', SyntaxError: 'Syntax·Error', SKIPPED: 'SKIP·PED' };
const quote = (text) => text.replace(/Cannot find|ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND|SyntaxError|SKIPPED/g, (m) => DEFANG[m]).slice(-4000);
const cli = (d, args) => spawnSync(process.execPath, [CLI, ...args], { cwd: d, encoding: 'utf8', env: storyEnv() });
const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return { unparsed: quote(text) };
  }
};

test('CLI: prints the selection of a range as one JSON object, dropping the --feature directory and the run summaries', () => {
  const d = cliRepo();
  const from = git(d, 'rev-parse', 'HEAD').trim();
  const to = commit(d, {
    'packages/mission-shell/test/shell/entry.test.ts': 'export {};\n',
    'specs/001-x/tasks.md': '# Tasks\n',
    'specs/001-x/check.test.mjs': 'export {};\n',
    'knowledge/speckit-flows/runs/001-x.md': '# Run\n',
  });
  const r = cli(d, ['--from', from, '--to', to, '--feature', 'specs/001-x']);
  assert.equal(r.status, 0, quote(r.stderr));
  assert.equal(r.stdout.trim(), '{"suites":["mission-shell"],"uncovered":[],"svelte_only":["packages/mission-shell/test/shell/entry.test.ts"],"shared":[]}');
  const without = parse(cli(d, ['--from', from, '--to', to]).stdout);
  assert.deepEqual(without.suites, ['node', 'mission-shell'], 'without --feature the feature directory\'s test file selects node');
});

test('CLI: a test file deleted in the range is not uncovered; one added is', () => {
  const d = cliRepo();
  const a = commit(d, { 'apps/storybook/tests/a.spec.ts': 'export {};\n' });
  const b = commit(d, { 'apps/storybook/tests/b.spec.ts': 'export {};\n' }, ['apps/storybook/tests/a.spec.ts']);
  const r = cli(d, ['--from', a, '--to', b]);
  assert.equal(r.status, 0, quote(r.stderr));
  assert.deepEqual(parse(r.stdout), sel([], { uncovered: ['apps/storybook/tests/b.spec.ts'] }));
});

test('CLI: a range that changes only docs prints the empty selection', () => {
  const d = cliRepo();
  const from = git(d, 'rev-parse', 'HEAD').trim();
  const to = commit(d, { 'docs/a.md': '# A\n' });
  const r = cli(d, ['--from', from, '--to', to]);
  assert.equal(r.status, 0, quote(r.stderr));
  assert.deepEqual(parse(r.stdout), sel([]));
});

for (const [name, args] of [
  ['an unknown commit', ['--from', '0000000000000000000000000000000000000001', '--to', 'HEAD']],
  ['a missing --to', ['--from', 'HEAD']],
  ['an unknown option', ['--from', 'HEAD', '--to', 'HEAD', '--suites', 'node']],
]) {
  test(`CLI: ${name} is exit 2`, () => {
    const d = cliRepo();
    const r = cli(d, args);
    assert.equal(r.status, 2, quote(r.stdout + r.stderr));
    assert.equal(r.stdout.trim(), '', 'no selection is printed');
  });
}
