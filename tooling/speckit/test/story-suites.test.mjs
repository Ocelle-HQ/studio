// Suite selection (plan D4, contracts/story-suites.md, data-model.md "Selection"; FR-008, US3; and specs/032 plan D3,
// contracts/story-suites.md: the browser projects of mission-ui and mission-shell `unit`, `browser`,
// `browser_not_selected`, the transition flag, and the node suite's `gates` tool): the pure
// `select(paths, {testPathspec, browserSelectsSource})` of tooling/speckit/bin/story-suites.mjs, one case per shared
// input and per owned path, uncovered test files, ignored paths, the empty selection, the drift guard of the
// mission-shell suite's owned directories against the transitive `workspace:` dependencies of
// packages/mission-shell/package.json (and of the browser and `gates` mappings against the vitest configs), and the CLI (`--from <sha> --to <sha> [--feature <rel>]`) in fixture repositories. Needs no workspace, so it runs
// in the hygiene gate (test:scripts, D13).
// Run: node --test tooling/speckit/test/story-suites.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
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
// The suites every shared input selects, and all suites: studio-rules needs a Chromium, so only the shared inputs its
// package is built from select it (specs/030 plan D17, contracts/story-suite.md).
const ALL = ['node', 'contract', 'cargo', 'mission-shell'];
const ALL_AND_RULES = [...ALL, 'studio-rules'];
// The whole selection (specs/032 contracts/story-suites.md): `browser` defaults to no browser project of either
// package, `notSelected` to no entry, `gates` to false; `svelte_only` is gone.
const NO_BROWSER = { 'mission-ui': [], 'mission-shell': [] };
const sel = (suites, { uncovered = [], shared = [], browser = {}, notSelected = [], gates = false } = {}) => ({
  suites, uncovered, shared, browser: { ...NO_BROWSER, ...browser }, browser_not_selected: notSelected, gates,
});
const entry = (pkg, reason) => ({ package: pkg, reason });
// Rule 5: a shared input alone, or a mission-ui / vendor/ocelle source change (paths mission-shell owns too), gives an
// entry for both browser packages, mission-ui first.
const SHARED_ONLY = [entry('mission-ui', 'shared input only'), entry('mission-shell', 'shared input only')];
const SOURCE_ONLY = [entry('mission-ui', 'source-only'), entry('mission-shell', 'source-only')];
const MS_SOURCE_ONLY = [entry('mission-shell', 'source-only')];
const MU_BOTH = { 'mission-ui': ['unit', 'perf'] };
const MS_UNIT = { 'mission-shell': ['unit'] };

// ---- shared inputs select every suite (D4; one case per path, PLAN-CORRECTNESS-1-001) ----
for (const path of ['pnpm-lock.yaml', 'pnpm-workspace.yaml', '.nvmrc', 'tsconfig.base.json']) {
  test(`shared input ${path} selects every non-browser suite, studio-rules included, and is listed in shared`, () => {
    assert.deepEqual(select([path]), sel(ALL_AND_RULES, { shared: [path], notSelected: SHARED_ONLY }));
  });
}

for (const path of [
  'package.json',
  '.npmrc',
  'contracts/fixtures/sessions.json',
  'contracts/openapi.yaml',
  'Cargo.toml',
  'Cargo.lock',
  'rust-toolchain.toml',
  'tooling/speckit/bin/story-test.sh',
  'tooling/speckit/extensions/story/scripts/common.sh',
  '.specify/extensions/story/scripts/tdd-check.sh',
]) {
  test(`shared input ${path} selects every non-browser suite but studio-rules, is listed in shared, and selects no browser project`, () => {
    assert.deepEqual(select([path]), sel(ALL, { shared: [path], notSelected: SHARED_ONLY }));
  });
}

test('a package.json below the root is not a shared input', () => {
  assert.deepEqual(select(['apps/storybook/package.json']), sel([]));
  assert.deepEqual(select(['packages/mission-shell/package.json']), sel(['mission-shell'], { notSelected: MS_SOURCE_ONLY }));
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
  ['gates/no-io.selftest.ts', ['node']],
  ['gates/fixtures/no-io/fetch.ts.txt', ['node']],
  ['gates/vitest.config.ts', ['node']],
  ['crates/studio-core/src/lib.rs', ['cargo']],
  ['crates/studio-core/tests/supervisor.rs', ['cargo']],
  ['crates/studio-stub/tests/common/mod.rs', ['cargo']],
  ['apps/desktop/src-tauri/src/main.rs', ['cargo']],
  ['apps/desktop/src-tauri/tests/ipc.rs', ['cargo']],
  ['apps/dashboard/server/src/main.rs', ['cargo']],
  ['apps/dashboard/server/tests/api.rs', ['cargo']],
  ['packages/mission-shell/src/core/math.ts', ['mission-shell']],
  ['packages/mission-shell/src/Shell.svelte', ['mission-shell']],
  ['packages/mission-shell/test/logic/math.test.ts', ['mission-shell']],
  ['packages/mission-shell/test/support/range.ts', ['mission-shell']],
  ['packages/mission-ui/src/elements/button.ts', ['mission-shell']],
  ['vendor/ocelle/tokens/package.json', ['mission-shell', 'studio-rules']],
  ['vendor/ocelle/VENDOR.json', ['mission-shell', 'studio-rules']],
  ['packages/studio-rules/package.json', ['studio-rules']],
  ['packages/studio-rules/src/logic/hidden.ts', ['studio-rules']],
  ['packages/studio-rules/gallery/index.html', ['studio-rules']],
  ['packages/studio-rules/test/support/gallery.mjs', ['studio-rules']],
  ['packages/studio-rules/test/logic/hidden.test.mjs', ['studio-rules']],
  ['packages/studio-rules/root.test.mjs', ['studio-rules']],
  ['packages/studio-rules-other/a.test.mjs', ['node']],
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
  assert.deepEqual(select(['packages/mission-shell/src/core/math.ts', 'scripts/hygiene/rules.mjs']), sel(['node', 'mission-shell'], { notSelected: MS_SOURCE_ONLY }));
});

test('a phase changing only mission-ui sources selects mission-shell and not node (US3-9, PLAN-FRESH-1-004 b)', () => {
  assert.deepEqual(select(['packages/mission-ui/src/elements/button.ts']), sel(['mission-shell'], { notSelected: SOURCE_ONLY }));
});

test('a phase changing the rules package and a Node script selects node and studio-rules only', () => {
  assert.deepEqual(select(['packages/studio-rules/test/logic/hidden.test.mjs', 'scripts/hygiene/rules.mjs']), sel(['node', 'studio-rules']));
});

// ---- test files no selected suite runs are uncovered (FR-008, US3-4, US3-12; specs/032 contracts rule 7) ----
for (const [path, suites, extra] of [
  ['apps/storybook/tests/visual/shell.spec.ts', [], {}],
  ['gates/plants/x.selftest.ts', ['node'], { gates: true }],
  ['gates/fixtures/no-io/x.selftest.ts', ['node'], { gates: true }],
  ['packages/mission-shell/src/core/math.test.ts', ['mission-shell'], {}],
  ['packages/studio-rules/test/logic/hidden.test.ts', ['studio-rules'], {}],
]) {
  test(`${path} is uncovered`, () => {
    assert.deepEqual(select([path]), sel(suites, { uncovered: [path], ...extra }));
  });
}

test('a deleted test file selects its owner (and a browser project by its path) but is never uncovered', () => {
  const spec = 'apps/storybook/tests/visual/shell.spec.ts';
  const unit = 'packages/mission-shell/test/shell/entry.test.ts';
  assert.deepEqual(select([spec, unit], { deleted: [spec, unit] }), sel(['mission-shell'], { browser: MS_UNIT }));
});

// ---- mission-shell `unit` (specs/032 plan D3 rules 2, 3, 5; US5 scenarios 5-7, 9-11; T018) ----
test('mission-shell test files and helpers outside test/logic/ select mission-shell with unit; svelte_only is gone (US5-6, US5-7)', () => {
  for (const p of ['packages/mission-shell/test/shell/entry.test.ts', 'packages/mission-shell/test/stream.test.ts', 'packages/mission-shell/test/support/range.ts', 'packages/mission-shell/test/setup/browser.ts']) {
    const got = select([p]);
    assert.deepEqual(got, sel(['mission-shell'], { browser: MS_UNIT }), p);
    assert.equal('svelte_only' in got, false, `${p}: the selection still has svelte_only`);
  }
});

test('a mission-shell logic test or logic helper selects mission-shell without unit and no not-selected entry', () => {
  for (const p of ['packages/mission-shell/test/logic/a.test.ts', 'packages/mission-shell/test/logic/support/clock.ts']) {
    assert.deepEqual(select([p]), sel(['mission-shell']), p);
  }
});

test('flag off: a mission-shell source change alone selects mission-shell without unit and logs mission-shell as source-only (US5-5)', () => {
  assert.deepEqual(select(['packages/mission-shell/src/core/math.ts']), sel(['mission-shell'], { notSelected: MS_SOURCE_ONLY }));
  assert.deepEqual(select(['packages/mission-shell/src/Shell.svelte']), sel(['mission-shell'], { notSelected: MS_SOURCE_ONLY }));
});

test('flag off: mission-shell source with a mission-shell test outside test/logic/ selects unit and no entry (US5-6)', () => {
  assert.deepEqual(select(['packages/mission-shell/src/core/math.ts', 'packages/mission-shell/test/shell/entry.test.ts']), sel(['mission-shell'], { browser: MS_UNIT }));
});

test('flag off: mission-shell source with only a logic test keeps the source-only entry for mission-shell', () => {
  assert.deepEqual(select(['packages/mission-shell/src/core/math.ts', 'packages/mission-shell/test/logic/a.test.ts']), sel(['mission-shell'], { notSelected: MS_SOURCE_ONLY }));
});

test('a shared input with a mission-shell unit test selects unit and every non-browser suite, mission-ui logged as shared input only', () => {
  assert.deepEqual(select(['pnpm-lock.yaml', 'packages/mission-shell/test/stream.test.ts']), sel(ALL_AND_RULES, { shared: ['pnpm-lock.yaml'], browser: MS_UNIT, notSelected: [entry('mission-ui', 'shared input only')] }));
});

// ---- the mission-ui browser projects (specs/032 plan D3 rules 1, 2, 4, 5; contracts/story-suites.md; US5, T003) ----
test('the suites list mission-ui, a browser suite, and the transition flag is declared false', () => {
  assert.ok(Array.isArray(mod.SUITES) && mod.SUITES.includes('mission-ui'), 'story-suites.mjs SUITES has no mission-ui');
  assert.equal(mod.BROWSER_SELECTS_SOURCE, false, 'story-suites.mjs declares no BROWSER_SELECTS_SOURCE = false');
});

test('a mission-ui test file selects mission-ui (unit and perf) and mission-shell, and is covered (US5-1)', () => {
  assert.deepEqual(select(['packages/mission-ui/test/button.test.ts']), sel(['mission-shell', 'mission-ui'], { browser: MU_BOTH }));
});

test('a mission-ui test helper selects mission-ui (unit and perf) and mission-shell (US5-2)', () => {
  assert.deepEqual(select(['packages/mission-ui/test/support/fixtures.ts']), sel(['mission-shell', 'mission-ui'], { browser: MU_BOTH }));
});

test('packages/mission-ui/test/** counts as a test file (test_pathspec)', () => {
  assert.ok(PATHSPEC.includes(':(glob)packages/mission-ui/test/**'), PATHSPEC.join(' '));
});

test('a mission-ui source change alone selects mission-shell only and logs both packages as source-only (US5-5)', () => {
  assert.deepEqual(select(['packages/mission-ui/src/elements/sk-phase-bar/sk-phase-bar.ts']), sel(['mission-shell'], { notSelected: SOURCE_ONLY }));
});

test('a vendor/ocelle source change alone selects mission-shell and studio-rules and logs both packages as source-only (US5-5)', () => {
  assert.deepEqual(select(['vendor/ocelle/elements/dist/index.js']), sel(['mission-shell', 'studio-rules'], { notSelected: SOURCE_ONLY }));
});

test('a shared input alone selects every non-browser suite and no browser project, logged as shared input only (US5-8)', () => {
  assert.deepEqual(select(['tooling/speckit/bin/story-test.sh', 'pnpm-lock.yaml']), sel(ALL_AND_RULES, { shared: ['tooling/speckit/bin/story-test.sh', 'pnpm-lock.yaml'], notSelected: SHARED_ONLY }));
});

test('a shared input with a mission-ui test selects mission-ui with every non-browser suite, not mission-shell unit (US5-8)', () => {
  assert.deepEqual(select(['package.json', 'packages/mission-ui/test/button.test.ts']), sel([...ALL, 'mission-ui'], { shared: ['package.json'], browser: MU_BOTH, notSelected: [entry('mission-shell', 'shared input only')] }));
});

test('a mission-ui source change with one of its tests selects mission-ui; mission-shell unit stays source-only (US5-6)', () => {
  assert.deepEqual(select(['packages/mission-ui/src/a.ts', 'packages/mission-ui/test/a.test.ts']), sel(['mission-shell', 'mission-ui'], { browser: MU_BOTH, notSelected: MS_SOURCE_ONLY }));
});

test('a source-only mission-ui change wins over a shared input in the not-selected reason, for both packages', () => {
  assert.deepEqual(select(['package.json', 'packages/mission-ui/src/a.ts']).browser_not_selected, SOURCE_ONLY);
});

test('a Node-only change selects no browser project and no not-selected entry (US5-5)', () => {
  assert.deepEqual(select(['scripts/hygiene/rules.test.mjs']), sel(['node']));
});

test('a mission-shell change selects no mission-ui browser project and no mission-ui entry', () => {
  assert.deepEqual(select(['packages/mission-shell/src/core/math.ts']), sel(['mission-shell'], { notSelected: MS_SOURCE_ONLY }));
});

test('a mission-ui *.spec.ts stays uncovered; its *.test.ts are covered', () => {
  const got = select(['packages/mission-ui/test/visual.spec.ts', 'packages/mission-ui/test/b.test.ts']);
  assert.deepEqual(got.uncovered, ['packages/mission-ui/test/visual.spec.ts']);
  assert.deepEqual(got.browser, { ...NO_BROWSER, ...MU_BOTH });
});

test('a deleted mission-ui test selects mission-ui by its path and is never uncovered', () => {
  const p = 'packages/mission-ui/test/old.test.ts';
  assert.deepEqual(select([p], { deleted: [p] }), sel(['mission-shell', 'mission-ui'], { browser: MU_BOTH }));
});

// ---- the transition flag on (specs/032 plan D3 rule 3, US5 scenarios 9-11; analysis I3, U1): passed to select() as
// a parameter, so the committed constant stays false ----
const on = (paths, opts = {}) => select(paths, { browserSelectsSource: true, ...opts });

test('flag on: a mission-ui source change selects mission-ui (unit, perf) and mission-shell with unit, and no source-only (US5-9)', () => {
  const got = on(['packages/mission-ui/src/elements/sk-phase-bar/sk-phase-bar.ts']);
  assert.ok(got.suites.includes('mission-ui'), `suites has no mission-ui: ${JSON.stringify(got)}`);
  assert.deepEqual(got, sel(['mission-shell', 'mission-ui'], { browser: { ...MU_BOTH, ...MS_UNIT } }));
});

test('flag on: a vendor/ocelle change selects mission-ui and mission-shell with unit and studio-rules, and no source-only (US5-9)', () => {
  assert.deepEqual(on(['vendor/ocelle/elements/dist/index.js']), sel(['mission-shell', 'mission-ui', 'studio-rules'], { browser: { ...MU_BOTH, ...MS_UNIT } }));
});

test('flag on: a mission-shell source change selects mission-shell with unit and not mission-ui (US5-10)', () => {
  assert.deepEqual(on(['packages/mission-shell/src/core/math.ts']), sel(['mission-shell'], { browser: MS_UNIT }));
});

test('flag on: a mission-shell logic test also selects unit (any path under the mission-shell directories)', () => {
  assert.deepEqual(on(['packages/mission-shell/test/logic/a.test.ts']), sel(['mission-shell'], { browser: MS_UNIT }));
});

test('flag on: a mission-ui test selects mission-ui and mission-shell with unit', () => {
  assert.deepEqual(on(['packages/mission-ui/test/a.test.ts']), sel(['mission-shell', 'mission-ui'], { browser: { ...MU_BOTH, ...MS_UNIT } }));
});

test('flag on: a shared input alone still selects every non-browser suite and no browser project, shared input only for both (US5-11)', () => {
  assert.deepEqual(on(['pnpm-lock.yaml']), sel(ALL_AND_RULES, { shared: ['pnpm-lock.yaml'], notSelected: SHARED_ONLY }));
  assert.deepEqual(on(['tooling/speckit/bin/story-suites.mjs']), sel(ALL, { shared: ['tooling/speckit/bin/story-suites.mjs'], notSelected: SHARED_ONLY }));
});

test('a deleted test file of the rules package selects studio-rules and is not uncovered', () => {
  const gone = 'packages/studio-rules/test/logic/hidden.test.mjs';
  assert.deepEqual(select([gone], { deleted: [gone] }), sel(['studio-rules']));
});

test('flag on: a shared input with mission-shell source selects unit; mission-ui is logged as shared input only', () => {
  assert.deepEqual(on(['package.json', 'packages/mission-shell/src/a.ts']), sel(ALL, { shared: ['package.json'], browser: MS_UNIT, notSelected: [entry('mission-ui', 'shared input only')] }));
});

test('flag on: source-only never arises', () => {
  for (const p of ['packages/mission-ui/src/a.ts', 'vendor/ocelle/VENDOR.json', 'packages/mission-shell/src/a.ts', 'packages/mission-shell/package.json']) {
    const got = on([p, 'package.json']);
    assert.equal(got.browser_not_selected.some((e) => e.reason === 'source-only'), false, `${p}: ${JSON.stringify(got.browser_not_selected)}`);
  }
});

test('flag on: a Node-only change selects no browser project', () => {
  assert.deepEqual(on(['scripts/hygiene/rules.test.mjs']), sel(['node']));
});

test('the flag parameter defaults to the constant: passing false gives what passing nothing gives', () => {
  assert.deepEqual(select(['packages/mission-shell/src/a.ts'], { browserSelectsSource: false }), sel(['mission-shell'], { notSelected: MS_SOURCE_ONLY }));
  for (const paths of [['packages/mission-ui/src/a.ts'], ['packages/mission-shell/src/a.ts'], ['pnpm-lock.yaml'], ['packages/mission-shell/test/stream.test.ts']]) {
    assert.deepEqual(select(paths, { browserSelectsSource: false }), select(paths), paths.join(' '));
  }
});

// ---- the node suite's gate self-tests (specs/032 plan D11, contracts/story-suites.md rules 6 and 7; US5-12) ----
test('a changed gate self-test selects node with gates and is covered (US5-12)', () => {
  assert.deepEqual(select(['gates/no-io.selftest.ts']), sel(['node'], { gates: true }));
});

test('a changed gate fixture or the gates config selects node with gates', () => {
  assert.deepEqual(select(['gates/fixtures/no-io/fetch.ts.txt']), sel(['node'], { gates: true }));
  assert.deepEqual(select(['gates/vitest.config.ts']), sel(['node'], { gates: true }));
  assert.deepEqual(select(['gates/plants/contract/plant.json']), sel(['node'], { gates: true }));
});

test('a deleted gate self-test selects node with gates and is never uncovered', () => {
  assert.deepEqual(select(['gates/markdown-lint.selftest.ts'], { deleted: ['gates/markdown-lint.selftest.ts'] }), sel(['node'], { gates: true }));
});

test('a shared input alone leaves gates false, with the flag off and on', () => {
  assert.equal(select(['pnpm-lock.yaml']).gates, false);
  assert.equal(on(['pnpm-lock.yaml']).gates, false);
});

test('a gate self-test next to a shared input selects every non-browser suite with gates', () => {
  assert.deepEqual(select(['package.json', 'gates/data-driven.selftest.ts']), sel(ALL, { shared: ['package.json'], notSelected: SHARED_ONLY, gates: true }));
});

// ---- ignored paths and the empty selection (US3-6) ----
test('knowledge/speckit-flows/runs/ is ignored', () => {
  assert.deepEqual(select(['knowledge/speckit-flows/runs/014-story-test-ts-suites.md']), sel([]));
});

test('a docs-only change and an empty change both give the empty selection', () => {
  assert.deepEqual(select(['docs/development-workflow.md', 'README.md']), sel([]));
  assert.deepEqual(select([]), sel([]));
});

test('every suite is listed once, in the order node, contract, cargo, mission-shell, mission-ui, studio-rules', () => {
  const got = select(['packages/mission-shell/src/a.ts', 'crates/studio-core/src/lib.rs', 'scripts/contract/check.mjs', 'scripts/x.mjs', 'scripts/y.mjs', 'packages/studio-rules/src/a.ts', 'packages/studio-rules/src/b.ts', 'packages/mission-ui/test/a.test.ts']);
  const every = [...ALL, 'mission-ui', 'studio-rules'];
  assert.deepEqual(got.suites, every);
  assert.deepEqual(mod.SUITES, every);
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
  // The vendored library is also what the rules package is built from (specs/030 plan D17).
  for (const d of closure) {
    const want = d.startsWith('vendor/ocelle/') ? ['mission-shell', 'studio-rules'] : ['mission-shell'];
    assert.deepEqual(select([`${d}/src/x.ts`]).suites, want, d);
  }
  // The browser mapping over the same directories: with the flag on, a source path of any of them selects mission-shell
  // `unit` (plan D3 rule 3); mission-ui's browser projects follow mission-ui's paths only.
  for (const d of closure) {
    const got = select([`${d}/src/x.ts`], { browserSelectsSource: true });
    assert.deepEqual(got.browser['mission-shell'], ['unit'], d);
    assert.deepEqual(got.browser['mission-ui'], d === 'packages/mission-shell' ? [] : ['unit', 'perf'], d);
  }
});

// The browser and gates mappings against the vitest configs (FR-008, analysis E6): every include of the browser
// configs lies in its package's browser test set, mission-shell's `unit` leaves out test/logic/** which `logic`
// includes, every tracked mission-shell *.test.ts maps to exactly one of `logic` and `unit`, and the gates mapping is
// gates/vitest.config.ts's include list.
const configProjects = (rel) => {
  const text = readFileSync(join(root, rel), 'utf8');
  const strings = (body) => [...(body ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
  return text.split(/name: '/).slice(1).map((chunk) => ({
    name: chunk.slice(0, chunk.indexOf("'")),
    include: strings(/include: \[([^\]]*)\]/.exec(chunk)?.[1]),
    exclude: strings(/exclude: \[([^\]]*)\]/.exec(chunk)?.[1]),
  }));
};
const trackedUnder = (glob) => execFileSync('git', ['ls-files', '--', glob], { cwd: root, encoding: 'utf8', env: storyEnv() }).split('\n').filter(Boolean);

test('drift guard: the browser mapping follows the vitest configs: mission-shell unit (test/**/*.test.ts without test/logic/**) and logic, and mission-ui under test/', () => {
  const projects = Object.fromEntries(configProjects('packages/mission-shell/vitest.config.ts').map((p) => [p.name, p]));
  assert.deepEqual(projects.unit?.include, ['test/**/*.test.ts'], JSON.stringify(projects));
  assert.ok(projects.unit?.exclude.includes('test/logic/**'), JSON.stringify(projects.unit));
  assert.deepEqual(projects.logic?.include, ['test/logic/**/*.test.ts'], JSON.stringify(projects));
  const files = trackedUnder(':(glob)packages/mission-shell/test/**/*.test.ts');
  assert.ok(files.length > 0, 'no tracked mission-shell test file');
  for (const f of files) {
    const got = select([f]);
    const logic = f.startsWith('packages/mission-shell/test/logic/');
    assert.deepEqual(got.browser['mission-shell'], logic ? [] : ['unit'], f);
    assert.deepEqual(got.uncovered, [], f);
  }
  // mission-ui: every project include lies under test/, and every tracked test file selects both mission-ui tools.
  const mu = configProjects('packages/mission-ui/vitest.config.ts');
  assert.deepEqual(mu.map((p) => p.name), ['unit', 'perf']);
  for (const p of mu) for (const inc of p.include) assert.ok(inc.startsWith('test/'), `${p.name}: ${inc} is outside the browser test set packages/mission-ui/test/**`);
  for (const f of trackedUnder(':(glob)packages/mission-ui/test/**/*.test.ts')) {
    const got = select([f]);
    assert.deepEqual(got.browser['mission-ui'], ['unit', 'perf'], f);
    assert.deepEqual(got.uncovered, [], f);
  }
});

test("drift guard: the gates mapping is gates/vitest.config.ts's include list, and every tracked self-test it includes is covered", () => {
  const text = readFileSync(join(root, 'gates/vitest.config.ts'), 'utf8');
  const include = [...(/include: \[([^\]]*)\]/.exec(text)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
  assert.ok(include.length > 0, 'gates/vitest.config.ts has no include list');
  assert.deepEqual(mod.GATES_INCLUDE, include, 'story-suites.mjs exports no GATES_INCLUDE equal to the gates config include list');
  const files = trackedUnder(':(glob)gates/*.selftest.ts');
  assert.ok(files.length >= 3, files.join(' '));
  for (const f of files) assert.deepEqual(select([f]), sel(['node'], { gates: true }), f);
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
  assert.equal(r.stdout.trim(), '{"suites":["mission-shell"],"uncovered":[],"shared":[],"browser":{"mission-ui":[],"mission-shell":["unit"]},"browser_not_selected":[],"gates":false}');
  const without = parse(cli(d, ['--from', from, '--to', to]).stdout);
  assert.deepEqual(without.suites, ['node', 'mission-shell'], 'without --feature the feature directory\'s test file selects node');
});

// --feature is trimmed of trailing slashes without a backtracking regex (round-8 OP-03, SonarCloud S8786).
const featureRange = () => {
  const d = cliRepo();
  const from = git(d, 'rev-parse', 'HEAD').trim();
  const to = commit(d, { 'specs/001-x/check.test.mjs': 'export {};\n', 'specs/001-xy/check.test.mjs': 'export {};\n' });
  return { d, from, to };
};

test('CLI: a --feature value ending in several slashes drops the feature directory', () => {
  const { d, from, to } = featureRange();
  const files = (feature) => {
    const r = cli(d, ['--from', from, '--to', to, '--feature', feature]);
    assert.equal(r.status, 0, quote(r.stderr));
    return parse(r.stdout);
  };
  const plain = files('specs/001-x');
  assert.deepEqual(files('specs/001-x///'), plain, 'trailing slashes select what the plain value selects');
  assert.deepEqual(files('specs/001-x/'), plain, 'one trailing slash selects what the plain value selects');
});

test('CLI: the --feature exclusion drops only the feature directory, not a sibling sharing its prefix', () => {
  const { d, from, to } = featureRange();
  const removed = commit(d, {}, ['specs/001-x/check.test.mjs']);
  const dropped = parse(cli(d, ['--from', to, '--to', removed, '--feature', 'specs/001-x//']).stdout);
  assert.deepEqual(dropped, sel([]), 'a deletion inside the feature directory is dropped');
  const r = cli(d, ['--from', from, '--to', to, '--feature', 'specs/001-xy//']);
  assert.equal(r.status, 0, quote(r.stderr));
  assert.deepEqual(parse(r.stdout).suites, ['node'], 'specs/001-x/check.test.mjs is outside specs/001-xy and still selects node');
  const both = parse(cli(d, ['--from', from, '--to', to, '--feature', 'specs/001-x//']).stdout);
  assert.deepEqual(both.suites, ['node'], 'specs/001-xy/check.test.mjs is not inside specs/001-x and still selects node');
});

test('CLI: a --feature value with a long run of slashes inside it is trimmed in linear time', () => {
  const { d, from, to } = featureRange();
  // A slash run not at the end makes /\/+$/ backtrack quadratically (seconds at this length); a linear trim is
  // milliseconds. The value matches no path, so the selection is the one without --feature.
  const feature = `specs${'/'.repeat(120000)}001-x`;
  const r = spawnSync(process.execPath, [CLI, '--from', from, '--to', to, '--feature', feature], { cwd: d, encoding: 'utf8', env: storyEnv(), timeout: 3000 });
  assert.equal(r.signal, null, `story-suites.mjs did not finish within 3 s on a ${feature.length}-character --feature value`);
  assert.equal(r.status, 0, quote(r.stderr));
  assert.deepEqual(parse(r.stdout), parse(cli(d, ['--from', from, '--to', to]).stdout));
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

test('CLI: a range changing a mission-ui test prints the browser projects; a mission-ui source change prints source-only', () => {
  const d = cliRepo();
  const from = git(d, 'rev-parse', 'HEAD').trim();
  const to = commit(d, { 'packages/mission-ui/test/a.test.ts': 'export {};\n' });
  const r = cli(d, ['--from', from, '--to', to]);
  assert.equal(r.status, 0, quote(r.stderr));
  assert.deepEqual(parse(r.stdout), sel(['mission-shell', 'mission-ui'], { browser: MU_BOTH }));
  const src = commit(d, { 'packages/mission-ui/src/a.ts': 'export {};\n' });
  assert.deepEqual(parse(cli(d, ['--from', to, '--to', src]).stdout), sel(['mission-shell'], { notSelected: SOURCE_ONLY }));
});

test('CLI: the output follows the committed constant; no option or environment variable turns the flag on (ARCH-003)', () => {
  const d = cliRepo();
  const from = git(d, 'rev-parse', 'HEAD').trim();
  const to = commit(d, { 'packages/mission-ui/src/a.ts': 'export {};\n' });
  for (const env of [{}, { BROWSER_SELECTS_SOURCE: 'true', STORY_BROWSER_SELECTS_SOURCE: '1' }]) {
    const r = spawnSync(process.execPath, [CLI, '--from', from, '--to', to], { cwd: d, encoding: 'utf8', env: storyEnv(env) });
    assert.equal(r.status, 0, quote(r.stderr));
    assert.deepEqual(parse(r.stdout), sel(['mission-shell'], { notSelected: SOURCE_ONLY }), JSON.stringify(env));
  }
  const opt = cli(d, ['--from', from, '--to', to, '--browser-selects-source', 'true']);
  assert.equal(opt.status, 2, quote(opt.stdout + opt.stderr));
  assert.equal(opt.stdout, '', 'a selection was printed for an unknown option');
  // The flag is one committed line, the default of select()'s parameter, and the module reads no environment.
  const text = readFileSync(CLI, 'utf8');
  assert.equal((text.match(/^export const BROWSER_SELECTS_SOURCE = false;$/gm) ?? []).length, 1, 'the flag line is not there exactly once');
  assert.equal(/BROWSER_SELECTS_SOURCE\s*=\s*true/.test(text), false, 'the flag is set to true somewhere');
  assert.equal(/process\.env/.test(text), false, 'story-suites.mjs reads the environment (ARCH-003: nothing but the constant sets the flag)');
});

test('CLI: a range changing a gate self-test prints node with gates true, the file covered', () => {
  const d = cliRepo();
  const from = git(d, 'rev-parse', 'HEAD').trim();
  const to = commit(d, { 'gates/no-io.selftest.ts': 'export {};\n' });
  const r = cli(d, ['--from', from, '--to', to]);
  assert.equal(r.status, 0, quote(r.stderr));
  assert.deepEqual(parse(r.stdout), sel(['node'], { gates: true }));
});

test('CLI: a range changing a mission-shell test outside test/logic/ prints mission-shell unit', () => {
  const d = cliRepo();
  const from = git(d, 'rev-parse', 'HEAD').trim();
  const to = commit(d, { 'packages/mission-shell/test/stream.test.ts': 'export {};\n' });
  const r = cli(d, ['--from', from, '--to', to]);
  assert.equal(r.status, 0, quote(r.stderr));
  assert.deepEqual(parse(r.stdout), sel(['mission-shell'], { browser: MS_UNIT }));
});

// common.sh's story_use_selection (specs/032 plan D3 "Plumbing"): the new keys reach the runner's variables, and a
// selection without them is refused.
const COMMON_SH = join(root, 'tooling/speckit/extensions/story/scripts/common.sh');
const useSelection = (json) => spawnSync('bash', ['-c', 'source "$1"; set +e; story_use_selection "$2" || { echo "refused"; exit 0; }; printf "%s\\n--\\n%s\\n--\\n%s\\n--\\n%s" "$story_sel_required" "$story_sel_browser" "$story_sel_browser_skipped" "${story_sel_gates-unset}"', '_', COMMON_SH, json], { cwd: root, encoding: 'utf8', env: storyEnv() });

test('common.sh: story_use_selection turns browser, browser_not_selected and gates into STORY_TEST_BROWSER, STORY_TEST_BROWSER_SKIPPED and STORY_TEST_GATES', () => {
  const json = JSON.stringify({ ...sel(['node', 'mission-shell', 'mission-ui'], { browser: { ...MU_BOTH, ...MS_UNIT }, notSelected: [{ package: 'mission-shell', reason: 'source-only' }, { package: 'x', reason: 'shared input only' }], gates: true }) });
  const r = useSelection(json);
  assert.equal(r.stdout, 'node,mission-shell,mission-ui\n--\nmission-ui:unit,mission-ui:perf,mission-shell:unit\n--\nmission-shell\tsource-only\nx\tshared input only\n--\n1', quote(r.stdout + r.stderr));
  const off = useSelection(JSON.stringify(sel(['node'])));
  assert.equal(off.stdout, 'node\n--\n\n--\n\n--\n', quote(off.stdout + off.stderr));
});

test('common.sh: a selection without svelte_only is used; svelte_only is no longer parsed or exported', () => {
  assert.equal(useSelection(JSON.stringify(sel(['mission-shell'], { browser: MS_UNIT }))).stdout.split('\n')[0], 'mission-shell');
  const common = readFileSync(COMMON_SH, 'utf8');
  assert.equal(/svelte_only|SVELTE_ONLY/.test(common), false, 'common.sh still names svelte_only or STORY_TEST_SVELTE_ONLY');
  assert.match(common, /STORY_TEST_GATES="\$story_sel_gates"/, 'story_run_tests_at does not export STORY_TEST_GATES');
});

test('common.sh: story_use_selection refuses a selection without browser, browser_not_selected or gates, or a gates that is no boolean', () => {
  assert.equal(useSelection(JSON.stringify({ ...sel(['node']), gates: 'yes' })).stdout.trim(), 'refused', 'a non-boolean gates was used');
  const full = sel(['node']);
  assert.notEqual(useSelection(JSON.stringify(full)).stdout.trim(), 'refused', 'the full selection (no svelte_only) was refused');
  for (const key of ['browser', 'browser_not_selected', 'gates']) {
    const { [key]: _drop, ...rest } = full;
    void _drop;
    assert.equal(useSelection(JSON.stringify(rest)).stdout.trim(), 'refused', `a selection without ${key} was used`);
  }
  const common = readFileSync(COMMON_SH, 'utf8');
  assert.match(common, /STORY_TEST_BROWSER="\$story_sel_browser"/, 'story_run_tests_at does not export STORY_TEST_BROWSER');
  assert.match(common, /STORY_TEST_BROWSER_SKIPPED="\$story_sel_browser_skipped"/, 'story_run_tests_at does not export STORY_TEST_BROWSER_SKIPPED');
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

// git runs from the first of route-implementer.mjs's GIT_LOCATIONS that exists, never from PATH (round-9 OP-04,
// SonarCloud S4036), as in landing-record.mjs and profile-scorecard.mjs. cli(argv, { gitBin }) takes the git to run.
const cliWithGit = (d, args, gitBin) => {
  const code = `const m = await import(${JSON.stringify(pathToFileURL(CLI).href)});
if (typeof m.cli !== 'function') { process.stderr.write('story-suites.mjs exports no cli(argv, { gitBin })\\n'); process.exit(99); }
m.cli(JSON.parse(process.argv[1]), { gitBin: JSON.parse(process.argv[2]) });`;
  return spawnSync(process.execPath, ['--input-type=module', '-e', code, JSON.stringify(args), JSON.stringify(gitBin)], { cwd: d, encoding: 'utf8', env: storyEnv() });
};
// A directory holding a planted `git` that only leaves a marker and fails; returns { dir, marker }.
function plantedGit() {
  const dir = mkdtempSync(join(tmpdir(), 'planted-git-'));
  temps.push(dir);
  const marker = join(dir, 'called');
  writeFileSync(join(dir, 'git'), `#!/bin/sh\necho "$*" >> '${marker}'\nexit 1\n`);
  chmodSync(join(dir, 'git'), 0o755);
  return { dir, marker };
}
const range = () => {
  const d = cliRepo();
  const from = git(d, 'rev-parse', 'HEAD').trim();
  return { d, from, to: commit(d, { 'docs/a.md': '# A\n' }) };
};

test('CLI: a git found first on PATH is not the one run', () => {
  const { d, from, to } = range();
  const planted = plantedGit();
  const r = spawnSync(process.execPath, [CLI, '--from', from, '--to', to], { cwd: d, encoding: 'utf8', env: storyEnv({ PATH: `${planted.dir}${delimiter}${process.env.PATH}` }) });
  assert.ok(!existsSync(planted.marker), `the git on PATH ran: ${existsSync(planted.marker) ? readFileSync(planted.marker, 'utf8') : ''}`);
  assert.equal(r.status, 0, quote(r.stdout + r.stderr));
  assert.deepEqual(parse(r.stdout), sel([]));
});

test('CLI: the injected git is the one run', () => {
  const { d, from, to } = range();
  const planted = plantedGit();
  const r = cliWithGit(d, ['--from', from, '--to', to], join(planted.dir, 'git'));
  assert.ok(existsSync(planted.marker), `the injected git did not run: ${quote(r.stdout + r.stderr)}`);
  assert.equal(r.status, 2, quote(r.stdout + r.stderr));
  assert.equal(r.stdout, '', 'no selection is printed');
});

test('CLI: without a git in the fixed locations it refuses with exit 2 and prints no selection', () => {
  const { d, from, to } = range();
  const r = cliWithGit(d, ['--from', from, '--to', to], null);
  assert.equal(r.status, 2, quote(r.stdout + r.stderr));
  assert.equal(r.stdout, '');
  assert.equal(r.stderr, 'story-suites: git not found in /usr/bin, /usr/local/bin, /opt/homebrew/bin, /bin\n');
});

// ---- FR-016: Rust compile-red on base (plan D12, contracts/story-suites.md, exit-mapping.md) ----
// The pure `compileRed(base, scaffold, overlaid, added)` over recorded runner result files (data-model.md "Run result
// file", the cargo entry) and `countBase(base, scaffold, verdicts)` (O5 a). Operator scope amendments 1, 4 and 5 and
// fork decision PLAN-FRESH-2-004 b: per test binary.
const compileRed = (...args) => {
  assert.equal(typeof mod.compileRed, 'function', 'tooling/speckit/bin/story-suites.mjs exports no compileRed(base, scaffold, overlaid, added)');
  return mod.compileRed(...args);
};
const countBase = (...args) => {
  assert.equal(typeof mod.countBase, 'function', 'tooling/speckit/bin/story-suites.mjs exports no countBase(base, scaffold, verdicts)');
  return mod.countBase(...args);
};
const A = 'crates/fx/tests/a.rs';
const B = 'crates/fx/tests/b.rs';
const COMMON = 'crates/fx/tests/common/mod.rs';
const FLAKY = 'crates/fz/tests/flaky.rs';
const NEW_T = 'crates/fn/tests/a.rs';
const pkgOf = (src) => src.split('/')[1];
const bin = (src) => ({ package: pkgOf(src), src });
// One build error as the runner records it.
const err = (code, files = [A], targets = files) => ({ code, files, targets });
const binExe = (name, files = [A], pkg = 'fx') => ({ code: null, bin_exe: name, package: pkg, files, targets: files });
// The base run: the cargo suite's entry (exit 2 on a build failure) and other suites' entries.
const baseRun = (cargo, others = {}) => ({ suites: { ...others, cargo: { exit: 2, build_errors: [], unattributed: 0, orphan_tests: [], ...cargo } } });
// The scaffold run: the cargo suite after a successful build, with its test binaries and the failing ones.
const scaffoldRun = (failed, { exit = failed.length ? 1 : 0, targets = [A, B, FLAKY, ...failed], others = {} } = {}) => ({
  suites: { ...others, cargo: { exit, test_targets: [...new Set(targets)].map(bin), failed_binaries: failed.map(bin), unattributed: 0, orphan_tests: [] } },
});
const NONE = { bins: [], packages: [] };
const accepted = (v, re) => {
  assert.equal(v?.accepted, true, JSON.stringify(v));
  if (re) assert.match(v.reason, re);
};
const refused = (v, re) => {
  assert.equal(v?.accepted, false, JSON.stringify(v));
  assert.equal(typeof v.reason, 'string', JSON.stringify(v));
  if (re) assert.match(v.reason, re);
};

for (const code of ['E0425', 'E0412', 'E0433', 'E0599', 'E0432']) {
  test(`compileRed: ${code} in an overlaid test whose own binary fails on the scaffold is accepted, with the code and file`, () => {
    const v = compileRed(baseRun({ build_errors: [err(code)] }), scaffoldRun([A]), [A], NONE);
    accepted(v, /^rust compile-red: unresolved items in overlaid tests/);
    assert.ok(v.reason.includes(code) && v.reason.includes(A), v.reason);
  });
}

test('compileRed: an error in a test module included by two targets is accepted when both binaries fail on the scaffold', () => {
  const v = compileRed(baseRun({ build_errors: [err('E0425', [COMMON], [A, B])] }), scaffoldRun([A, B]), [COMMON, A, B], NONE);
  accepted(v, /rust compile-red/);
});

for (const [name, base, overlaid, re] of [
  ['a syntax error (codeless, counted in unattributed)', baseRun({ unattributed: 1 }), [A], /without a code|unattributed/],
  ['an error without a primary span (unattributed)', baseRun({ build_errors: [err('E0425')], unattributed: 1 }), [A], /without a code|unattributed/],
  ['a type mismatch (E0308) alone', baseRun({ build_errors: [err('E0308')] }), [A], /E0308/],
  ['E0308 next to E0425', baseRun({ build_errors: [err('E0425'), err('E0308', [B])] }), [A, B], /E0308/],
  ['another code (E0277)', baseRun({ build_errors: [err('E0277')] }), [A], /E0277/],
  ['an error located in src/', baseRun({ build_errors: [err('E0425', ['crates/fx/src/lib.rs'], [A])] }), [A], /crates\/fx\/src\/lib\.rs/],
  ['an error in src/ even when the path is overlaid', baseRun({ build_errors: [err('E0425', ['crates/fx/src/lib.rs'], [A])] }), [A, 'crates/fx/src/lib.rs'], /crates\/fx\/src\/lib\.rs/],
  ['an error in a test file the phase did not overlay', baseRun({ build_errors: [err('E0425', [B], [B])] }), [A], /crates\/fx\/tests\/b\.rs/],
  ['an error with no file', baseRun({ build_errors: [err('E0425', [], [A])] }), [A], null],
  ['a codeless error that is no CARGO_BIN_EXE error', baseRun({ build_errors: [{ code: null, files: [A], targets: [A] }] }), [A], null],
  ['a cargo exit 2 with no build error and no orphan test (a test run that failed otherwise)', baseRun({ build_errors: undefined, test_targets: [bin(A)], failed_binaries: [] }), [A], null],
]) {
  test(`compileRed: ${name} is refused`, () => {
    refused(compileRed(base, scaffoldRun([A, B]), overlaid, NONE), re);
  });
}

test('compileRed: a base run whose cargo suite did not give 2 is not accepted', () => {
  refused(compileRed({ suites: { cargo: { exit: 1, test_targets: [bin(A)], failed_binaries: [bin(A)], orphan_tests: [], unattributed: 0 } } }, scaffoldRun([A]), [A], NONE));
  refused(compileRed({ suites: { node: { exit: 2 } } }, scaffoldRun([A]), [A], NONE));
});

for (const [name, scaffold, re] of [
  ['no scaffold', null, /scaffold/],
  ['a scaffold whose cargo suite gave 0', scaffoldRun([]), /scaffold/],
  ['a scaffold whose cargo suite gave 2', { suites: { cargo: { exit: 2, build_errors: [err('E0425')], unattributed: 0, orphan_tests: [] } } }, /scaffold/],
  ['a scaffold whose cargo suite gave 0 next to a red Node test (US5-9)', scaffoldRun([], { others: { node: { exit: 1 } } }), /scaffold/],
  ['a scaffold on which only a non-overlaid binary fails (#62, US5-10)', scaffoldRun([FLAKY]), /crates\/fx\/tests\/a\.rs/],
  ['a scaffold on which only a doc-test fails (cargo 1, no failed binary)', scaffoldRun([], { exit: 1 }), /crates\/fx\/tests\/a\.rs/],
  ['a scaffold on which one of the two targets of a module error passes', scaffoldRun([A]), /crates\/fx\/tests\/b\.rs/],
]) {
  test(`compileRed: ${name} is refused`, () => {
    refused(compileRed(baseRun({ build_errors: [err('E0425', [COMMON], [A, B])] }), scaffold, [A, B, COMMON], NONE), re);
  });
}

// Operator scope amendment 4: the codeless CARGO_BIN_EXE_<name> error for a bin target the phase adds.
test('compileRed: CARGO_BIN_EXE_<name> for a binary the phase adds to the same package is accepted', () => {
  const v = compileRed(baseRun({ build_errors: [binExe('fxbin')] }), scaffoldRun([A]), [A], { bins: [{ package: 'fx', name: 'fxbin' }], packages: [] });
  accepted(v, /rust compile-red/);
  assert.ok(v.reason.includes('fxbin') && v.reason.includes(A), v.reason);
});

test('compileRed: CARGO_BIN_EXE_<name> next to E0425 is accepted when the binary is added and the binary fails on the scaffold', () => {
  const v = compileRed(baseRun({ build_errors: [err('E0425'), binExe('fxbin', [B])] }), scaffoldRun([A, B]), [A, B], { bins: [{ package: 'fx', name: 'fxbin' }], packages: [] });
  accepted(v);
});

for (const [name, added] of [
  ['a binary present on base (not added)', NONE],
  ['a binary missing at HEAD (only another binary added)', { bins: [{ package: 'fx', name: 'other' }], packages: [] }],
  ['a binary of the same name added to another package', { bins: [{ package: 'fy', name: 'fxbin' }], packages: [] }],
]) {
  test(`compileRed: CARGO_BIN_EXE_<name> for ${name} is refused, naming the binary`, () => {
    refused(compileRed(baseRun({ build_errors: [binExe('fxbin')] }), scaffoldRun([A]), [A], added), /fxbin/);
  });
}

test('compileRed: CARGO_BIN_EXE_<name> for an added binary is refused when no scaffold exists', () => {
  refused(compileRed(baseRun({ build_errors: [binExe('fxbin')] }), null, [A], { bins: [{ package: 'fx', name: 'fxbin' }], packages: [] }), /scaffold/);
});

// Operator scope amendment 5: overlaid tests of a crate the phase adds (no workspace member on base).
const ADDED_FN = { bins: [], packages: [{ name: 'fn', dir: 'crates/fn' }] };
test('compileRed: an orphan test of a package the phase adds is accepted when its binary fails on the scaffold, naming the file', () => {
  const v = compileRed(baseRun({ orphan_tests: [NEW_T], build_errors: undefined, test_targets: [bin(A)], failed_binaries: [] }), scaffoldRun([NEW_T]), [NEW_T], ADDED_FN);
  accepted(v, /^rust new package: overlaid tests of a package the phase adds/);
  assert.ok(v.reason.includes(NEW_T), v.reason);
});

test('compileRed: an orphan module file (no target root) is accepted when a binary of its package fails on the scaffold', () => {
  const mod = 'crates/fn/tests/common/mod.rs';
  const v = compileRed(baseRun({ orphan_tests: [NEW_T, mod] }), scaffoldRun([NEW_T]), [NEW_T, mod], ADDED_FN);
  accepted(v, /rust new package/);
});

test('compileRed: accepted build errors and accepted orphan tests together give both reasons', () => {
  const v = compileRed(baseRun({ build_errors: [err('E0425')], orphan_tests: [NEW_T] }), scaffoldRun([A, NEW_T]), [A, NEW_T], ADDED_FN);
  accepted(v, /rust compile-red/);
  assert.match(v.reason, /rust new package/);
});

for (const [name, scaffold, added, re] of [
  ['its binary passes on the scaffold', scaffoldRun([A], { targets: [A, NEW_T] }), ADDED_FN, /crates\/fn\/tests\/a\.rs/],
  ['there is no scaffold', null, ADDED_FN, /crates\/fn\/tests\/a\.rs/],
  ['the scaffold cargo suite gave 0', scaffoldRun([], { targets: [A, NEW_T] }), ADDED_FN, /crates\/fn\/tests\/a\.rs/],
  ['its package is not one the phase adds', scaffoldRun([NEW_T]), NONE, /crates\/fn\/tests\/a\.rs/],
]) {
  test(`compileRed: an orphan test is refused when ${name}, naming the file`, () => {
    refused(compileRed(baseRun({ orphan_tests: [NEW_T] }), scaffold, [NEW_T], added), re);
  });
}

test('compileRed: a path outside the worktree is never written into the reason (null instead)', () => {
  const outside = join(tmpdir(), 'elsewhere/x.rs');
  const v = compileRed(baseRun({ build_errors: [err('E0425', [outside], [A])] }), scaffoldRun([A]), [A], NONE);
  refused(v, /null/);
  assert.equal(v.reason.includes(tmpdir()), false, v.reason);
});

// countBase (O5 a): 1 only when every suite that gave 2 is accepted by its own rule and every other gave 0 or 1.
const yes = (reason) => ({ accepted: true, reason });
const no = (reason) => ({ accepted: false, reason });
const counted = (v, exit, reasons) => {
  assert.equal(v?.exit, exit, JSON.stringify(v));
  assert.ok(Array.isArray(v.reasons), JSON.stringify(v));
  for (const r of reasons) assert.ok(v.reasons.some((x) => x.includes(r)), `${r} in ${JSON.stringify(v.reasons)}`);
};
const SCAFFOLD = scaffoldRun([A]);

test('countBase: an accepted cargo compile-red alone counts 1 with its reason', () => {
  counted(countBase(baseRun({ build_errors: [err('E0425')] }), SCAFFOLD, { cargo: yes('rust compile-red: x') }), 1, ['rust compile-red: x']);
});

test('countBase: an accepted cargo compile-red next to a red node suite counts 1', () => {
  counted(countBase(baseRun({}, { node: { exit: 1 } }), SCAFFOLD, { cargo: yes('rust compile-red: x') }), 1, ['rust compile-red: x']);
});

test('countBase: an accepted cargo compile-red next to an unaccepted unusable node suite stays 2', () => {
  counted(countBase(baseRun({}, { node: { exit: 2 } }), SCAFFOLD, { cargo: yes('rust compile-red: x') }), 2, ['node']);
  counted(countBase(baseRun({}, { node: { exit: 2 } }), SCAFFOLD, { cargo: yes('rust compile-red: x'), node: no('node: refused y') }), 2, ['node: refused y']);
});

test('countBase: cargo and node both accepted by their own rules count 1 with both reasons (O5 a)', () => {
  counted(countBase(baseRun({}, { node: { exit: 2 } }), SCAFFOLD, { cargo: yes('rust compile-red: x'), node: yes('missing relative module in overlaid tests: y') }), 1, ['rust compile-red: x', 'missing relative module']);
});

test('countBase: a refused cargo verdict stays 2 with the refusal reason', () => {
  counted(countBase(baseRun({ build_errors: [err('E0308')] }), SCAFFOLD, { cargo: no('cargo: E0308 refused') }), 2, ['cargo: E0308 refused']);
});

test('countBase: a suite that gave 2 with no verdict stays 2', () => {
  counted(countBase(baseRun({ build_errors: [err('E0425')] }), SCAFFOLD, {}), 2, ['cargo']);
});

test('countBase: no result file, no suites, or no suite that gave 2 stays 2 (the raw 2 came from outside the suites)', () => {
  counted(countBase(null, SCAFFOLD, { cargo: yes('r') }), 2, []);
  counted(countBase({ suites: {} }, SCAFFOLD, { cargo: yes('r') }), 2, []);
  counted(countBase({ suites: { node: { exit: 1 } } }, SCAFFOLD, { cargo: yes('r') }), 2, []);
});

test('countBase: no scaffold stays 2', () => {
  counted(countBase(baseRun({ build_errors: [err('E0425')] }), null, { cargo: yes('rust compile-red: x') }), 2, ['scaffold']);
});

const msBase = (tools) => ({ suites: { 'mission-shell': { exit: 2, tools } } });
test('countBase: mission-shell tools count separately, each 2 tool accepted under its own key', () => {
  const tools = { svelte_check: { exit: 2, files: {}, outside: [] }, logic: { exit: 1, unhandled: [], files: {}, outside: [] } };
  counted(countBase(msBase(tools), SCAFFOLD, { 'mission-shell.svelte_check': yes('missing relative module in overlaid tests: z') }), 1, ['missing relative module']);
  counted(countBase(msBase(tools), SCAFFOLD, { 'mission-shell.logic': yes('r') }), 2, []);
});

test('countBase: any outside entry keeps the run at 2, even with every 2 accepted (R1-04)', () => {
  const tools = {
    svelte_check: { exit: 2, files: {}, outside: [{ file: null, exit: 2, signals: ['other'] }] },
    logic: { exit: 0, unhandled: [], files: {}, outside: [] },
  };
  counted(countBase(msBase(tools), SCAFFOLD, { 'mission-shell.svelte_check': yes('r'), 'mission-shell': yes('r') }), 2, ['outside']);
  const tools1 = { svelte_check: { exit: 2, files: {}, outside: [] }, logic: { exit: 1, unhandled: [], files: {}, outside: [{ file: null, exit: 1, signals: [] }] } };
  counted(countBase(msBase(tools1), SCAFFOLD, { 'mission-shell.svelte_check': yes('r') }), 2, ['outside']);
});

// ---- FR-018: missing relative module on base (plan D14, contracts/story-suites.md, exit-mapping.md; operator scope
// amendments 2 (ii) and 3, answers O3 and O5) ----
// The pure `moduleRed(base, scaffold, overlaid, existsAt)` over recorded runner result files (data-model.md "Run
// result file": the per-file `node`/`contract` entries and the mission-shell tools). `existsAt(commit, path)` answers
// for the commits 'base', 'head' and 'scaffold' from a recorded table, as tdd-check.sh backs it with git cat-file.
// Its verdicts use countBase's keys: `node`, `contract`, `mission-shell.svelte_check`, `mission-shell.logic`.
const moduleRed = (...args) => {
  assert.equal(typeof mod.moduleRed, 'function', 'tooling/speckit/bin/story-suites.mjs exports no moduleRed(base, scaffold, overlaid, existsAt)');
  return mod.moduleRed(...args);
};
const at = (table) => (commit, path) => (table[commit] ?? []).includes(path);
const noAbs = (v) => {
  const text = JSON.stringify(v);
  assert.equal(/"\/|\s\/[^\s]|[A-Za-z]:\\/.test(text.replace(/\.\.\//g, '')), false, `an absolute path in ${text}`);
};

// Node: an overlaid *.test.mjs imports ../lib/new.mjs, which the scaffold adds.
const NT = 'test/new.test.mjs';
const NEW = 'lib/new.mjs';
const nodeErr = (over = {}) => ({ specifier: '../lib/new.mjs', importer: NT, resolved: NEW, own_process: true, ...over });
const nodeFile = (exit, signals = [], errors = []) => ({ exit, signals, module_errors: errors });
const nodeBase = (files, { id = 'node', outside, others = {} } = {}) => ({
  suites: { ...others, [id]: { exit: Math.max(0, ...Object.values(files).map((f) => f.exit)), files, ...(outside ? { outside } : {}) } },
});
const NODE_BASE = nodeBase({ [NT]: nodeFile(2, ['module-not-found'], [nodeErr()]), 'test/old.test.mjs': nodeFile(0) });
const nodeScaffold = (exit = 1, id = 'node', file = NT) => ({ suites: { [id]: { exit, files: { [file]: nodeFile(exit) } } } });
const NODE_AT = at({ base: [], head: [NEW], scaffold: [NEW] });

test('moduleRed: a Node import of a relative module absent at base, present at HEAD, red on the scaffold is accepted', () => {
  const v = moduleRed(NODE_BASE, nodeScaffold(), [NT], NODE_AT);
  accepted(v?.node, /^missing relative module in overlaid tests/);
  assert.ok(v.node.reason.includes(NT) && v.node.reason.includes('../lib/new.mjs'), v.node.reason);
  noAbs(v);
});

test('moduleRed: the contract suite is judged under its own key', () => {
  const CT = 'scripts/contract/new.test.mjs';
  const base = nodeBase({ [CT]: nodeFile(2, ['module-not-found'], [nodeErr({ specifier: '../../lib/new.mjs', importer: CT })]) }, { id: 'contract' });
  const v = moduleRed(base, nodeScaffold(1, 'contract', CT), [CT], NODE_AT);
  accepted(v?.contract, /^missing relative module in overlaid tests/);
  assert.equal(v.node, undefined, JSON.stringify(v));
});

// The rules package's suite is judged by the rule of `node`, under its own key (specs/030 contracts/story-suite.md).
const RT = 'packages/studio-rules/test/logic/new.test.mjs';
const RNEW = 'packages/studio-rules/src/logic/new.mjs';
const rulesErr = (over = {}) => nodeErr({ specifier: '../../src/logic/new.mjs', importer: RT, resolved: RNEW, ...over });
const rulesBase = (file) => nodeBase({ [RT]: file }, { id: 'studio-rules' });
const RULES_BASE = rulesBase(nodeFile(2, ['module-not-found'], [rulesErr()]));
const RULES_AT = at({ base: [], head: [RNEW], scaffold: [RNEW] });

test('moduleRed: the studio-rules suite is judged under its own key by the rule of node, and countBase counts it 1', () => {
  const scaffold = nodeScaffold(1, 'studio-rules', RT);
  const v = moduleRed(RULES_BASE, scaffold, [RT], RULES_AT);
  accepted(v?.['studio-rules'], /^missing relative module in overlaid tests/);
  assert.ok(v['studio-rules'].reason.includes(RT), v['studio-rules'].reason);
  assert.equal(v.node, undefined, JSON.stringify(v));
  noAbs(v);
  counted(countBase(RULES_BASE, scaffold, v), 1, ['missing relative module in overlaid tests']);
});

for (const [name, base, opts, re] of [
  ['a missing package', rulesBase(nodeFile(2, ['missing-package'])), {}, /missing-package/],
  ['an error in a child process', rulesBase(nodeFile(2, ['module-not-found'], [rulesErr({ own_process: false })])), {}, /child process/],
  ['a module present at base already', RULES_BASE, { exists: at({ base: [RNEW], head: [RNEW], scaffold: [RNEW] }) }, /base/],
  ['the file passing on the scaffold', RULES_BASE, { scaffold: nodeScaffold(0, 'studio-rules', RT) }, /scaffold/],
  ['no scaffold', RULES_BASE, { scaffold: null }, /scaffold/],
]) {
  test(`moduleRed: studio-rules refuses ${name}, as node does`, () => {
    const scaffold = 'scaffold' in opts ? opts.scaffold : nodeScaffold(1, 'studio-rules', RT);
    const v = moduleRed(base, scaffold, [RT], opts.exists ?? RULES_AT);
    refused(v?.['studio-rules'], re);
    assert.match(v['studio-rules'].reason, /^studio-rules: /);
    noAbs(v);
  });
}

for (const [name, base, opts, re] of [
  ['a bare package (signal missing-package)', nodeBase({ [NT]: nodeFile(2, ['missing-package']) }), {}, /missing-package/],
  ['a bare specifier recorded as a module error', nodeBase({ [NT]: nodeFile(2, ['module-not-found'], [nodeErr({ specifier: 'story-absent-pkg' })]) }), {}, /story-absent-pkg/],
  ['an error raised for an import in a source file', nodeBase({ [NT]: nodeFile(2, ['module-not-found'], [nodeErr({ importer: 'src/use.mjs', specifier: './new.mjs', resolved: 'src/new.mjs' })]) }), { exists: { head: ['src/new.mjs'] } }, /src\/use\.mjs/],
  ['a module missing at HEAD too', NODE_BASE, { exists: { head: [] } }, /HEAD/],
  ['a module present at base already', NODE_BASE, { exists: { base: [NEW], head: [NEW] } }, /base/],
  ['no scaffold', NODE_BASE, { scaffold: null }, /scaffold/],
  ['the file passing on the scaffold', NODE_BASE, { scaffold: nodeScaffold(0) }, /scaffold/],
  ['the file unusable on the scaffold', NODE_BASE, { scaffold: nodeScaffold(2) }, /scaffold/],
  ['an error in a child process (own_process false)', nodeBase({ [NT]: nodeFile(2, ['module-not-found'], [nodeErr({ own_process: false })]) }), {}, /child process/],
  ['a module-not-found line with no hook record (signal other)', nodeBase({ [NT]: nodeFile(2, ['other']) }), {}, /other/],
  ['module-not-found next to another signal', nodeBase({ [NT]: nodeFile(2, ['module-not-found', 'syntax'], [nodeErr()]) }), {}, /syntax/],
  ['a CommonJS module-not-found error', nodeBase({ [NT]: nodeFile(2, ['commonjs-module-not-found']) }), {}, /commonjs-module-not-found/],
  ['a skipped file', nodeBase({ [NT]: nodeFile(2, ['skipped']) }), {}, /skipped/],
  ['module-not-found with no module error recorded', nodeBase({ [NT]: nodeFile(2, ['module-not-found'], []) }), {}, /no module error/],
  ['a resolved path outside the worktree (null)', nodeBase({ [NT]: nodeFile(2, ['module-not-found'], [nodeErr({ resolved: null })]) }), {}, /null/],
  ['an outside[] entry in the suite (R1-04)', nodeBase({ [NT]: nodeFile(2, ['module-not-found'], [nodeErr()]) }, { outside: [{ file: null, exit: 1, signals: [] }] }), {}, /outside/],
  ['a suite that gave 2 with no file that gave 2', { suites: { node: { exit: 2, files: { [NT]: nodeFile(1) } } } }, {}, /no file/],
]) {
  test(`moduleRed: Node refuses ${name}`, () => {
    const scaffold = 'scaffold' in opts ? opts.scaffold : nodeScaffold();
    const v = moduleRed(base, scaffold, [NT], opts.exists ? at({ base: [], scaffold: [NEW], ...opts.exists }) : NODE_AT);
    refused(v?.node, re);
    assert.match(v.node.reason, /^node: /);
    noAbs(v);
  });
}

test('moduleRed: Node refuses an importer that is not overlaid even when it is a test file', () => {
  refused(moduleRed(NODE_BASE, nodeScaffold(), ['test/other.test.mjs'], NODE_AT)?.node, /test\/new\.test\.mjs/);
});

test('moduleRed: Node gives no verdict for a suite that did not give 2', () => {
  const v = moduleRed({ suites: { node: { exit: 1, files: { [NT]: nodeFile(1) } } } }, nodeScaffold(), [NT], NODE_AT);
  assert.equal(v?.node, undefined, JSON.stringify(v));
});

// vitest `logic` and svelte-check TS2307 (O3 a): candidates, not one resolved path.
const MSP = 'packages/mission-shell';
const LT = `${MSP}/test/logic/new.test.ts`;
const CORE = `${MSP}/src/core/new`;
const cands = (p) => [p, `${p}.ts`, `${p}.tsx`, `${p}/index.ts`];
const tsErr = (over = {}) => ({ specifier: '../../src/core/new', importer: LT, candidates: cands(CORE), ...over });
const msFile = (exit, signals = [], errors) => ({ exit, signals, ...(errors ? { module_errors: errors } : {}) });
const msRun = ({ logic = {}, sc = {}, unhandled = [], problems, logicOutside = [], scOutside = [] } = {}) => {
  const worst = (files, extra = 0) => Math.max(extra, 0, ...Object.values(files).map((f) => f.exit));
  const lg = { exit: worst(logic, unhandled.length ? 2 : 0), unhandled, files: logic, outside: logicOutside };
  const scTool = { exit: worst(sc, problems ? 2 : 0), files: sc, outside: scOutside, ...(problems ? { problems } : {}) };
  return { suites: { 'mission-shell': { exit: Math.max(lg.exit, scTool.exit), tools: { svelte_check: scTool, logic: lg } } } };
};
const MS_BASE = msRun({
  logic: { [LT]: msFile(2, ['module-not-found'], [tsErr()]), [`${MSP}/test/logic/old.test.ts`]: msFile(0) },
  sc: { [LT]: msFile(2, ['module-not-found'], [tsErr()]) },
});
// The scaffold: the file fails only at runtime (a failed vitest assertion, no diagnostic).
const MS_SCAFFOLD = msRun({ logic: { [LT]: msFile(1), [`${MSP}/test/logic/old.test.ts`]: msFile(0) } });
const MS_AT = at({ base: [], head: [`${CORE}.ts`], scaffold: [`${CORE}.ts`] });
const LOGIC = 'mission-shell.logic';
const SC = 'mission-shell.svelte_check';

test('moduleRed: vitest logic and svelte-check TS2307 for an extensionless specifier with a .ts candidate at HEAD are both accepted', () => {
  const v = moduleRed(MS_BASE, MS_SCAFFOLD, [LT], MS_AT);
  accepted(v?.[LOGIC], /^missing relative module in overlaid tests/);
  accepted(v?.[SC], /^missing relative module in overlaid tests/);
  for (const k of [LOGIC, SC]) assert.ok(v[k].reason.includes(LT) && v[k].reason.includes('../../src/core/new'), v[k].reason);
  assert.deepEqual(Object.keys(v).sort(), [SC, LOGIC].sort(), 'moduleRed emits exactly the mission-shell keys countBase reads');
  noAbs(v);
});

test('moduleRed: vitest logic with a .js specifier is accepted through its .ts candidate', () => {
  const spec = '../../src/core/new.js';
  const err = tsErr({ specifier: spec, candidates: [`${CORE}.js`, `${CORE}.ts`, `${CORE}.tsx`] });
  const base = msRun({ logic: { [LT]: msFile(2, ['module-not-found'], [err]) } });
  accepted(moduleRed(base, MS_SCAFFOLD, [LT], MS_AT)?.[LOGIC], /missing relative module/);
});

test('moduleRed: svelte-check TS2307 in a type test outside test/logic is accepted through its own diagnostic on the scaffold', () => {
  const TT = `${MSP}/test/types/label.test.ts`;
  const err = { specifier: '../../src/core/label.js', importer: TT, candidates: [`${MSP}/src/core/label.js`, `${MSP}/src/core/label.ts`, `${MSP}/src/core/label.tsx`] };
  const base = msRun({ sc: { [TT]: msFile(2, ['module-not-found'], [err]) } });
  const scaffold = msRun({ sc: { [TT]: msFile(1) } });
  const v = moduleRed(base, scaffold, [TT], at({ base: [], head: [`${MSP}/src/core/label.ts`] }));
  accepted(v?.[SC], /missing relative module/);
  assert.equal(v[LOGIC], undefined, 'logic did not give 2 and gets no verdict');
});

for (const [name, base, opts, re] of [
  ['a bare package', msRun({ logic: { [LT]: msFile(2, ['missing-package']) } }), {}, /missing-package/],
  ['an error from a source file', msRun({ logic: { [LT]: msFile(2, ['module-not-found'], [tsErr({ importer: `${MSP}/src/core/a.ts`, specifier: './new' })]) } }), {}, /src\/core\/a\.ts/],
  ['no candidate at HEAD', MS_BASE, { exists: { head: [] } }, /HEAD/],
  ['a candidate present at base', MS_BASE, { exists: { base: [`${CORE}.tsx`], head: [`${CORE}.ts`] } }, /base/],
  ['no scaffold', MS_BASE, { scaffold: null }, /scaffold/],
  ['a file-level error on the scaffold', MS_BASE, { scaffold: msRun({ logic: { [LT]: msFile(2, ['other']) } }) }, /scaffold/],
  ['a non-empty logic.unhandled[]', msRun({ logic: { [LT]: msFile(2, ['module-not-found'], [tsErr()]) }, unhandled: ['Error: boom'] }), {}, /unhandled/],
  ['a file that is not overlaid', MS_BASE, { overlaid: [] }, /overlaid/],
  ['module-not-found with no module error recorded', msRun({ logic: { [LT]: msFile(2, ['module-not-found']) } }), {}, /no module error/],
  ['an outside[] entry (R1-04)', msRun({ logic: { [LT]: msFile(2, ['module-not-found'], [tsErr()]) }, logicOutside: [{ file: null, exit: 1, signals: [] }] }), {}, /outside/],
]) {
  test(`moduleRed: vitest logic refuses ${name}`, () => {
    const scaffold = 'scaffold' in opts ? opts.scaffold : MS_SCAFFOLD;
    const v = moduleRed(base, scaffold, opts.overlaid ?? [LT], opts.exists ? at({ base: [], scaffold: [], ...opts.exists }) : MS_AT);
    refused(v?.[LOGIC], re);
    assert.match(v[LOGIC].reason, /^mission-shell logic: /);
    noAbs(v);
  });
}

for (const [name, base, opts, re] of [
  ['a bare package', msRun({ sc: { [LT]: msFile(2, ['missing-package']) } }), {}, /missing-package/],
  ['a diagnostic in a source file', msRun({ sc: { [`${MSP}/src/core/a.ts`]: msFile(2, ['other']) } }), {}, /src\/core\/a\.ts/],
  ['a module missing at HEAD (no candidate exists)', msRun({ sc: { [LT]: msFile(2, ['module-not-found'], [tsErr()]) } }), { exists: { head: [] } }, /HEAD/],
  ['no scaffold', msRun({ sc: { [LT]: msFile(2, ['module-not-found'], [tsErr()]) } }), { scaffold: null }, /scaffold/],
  ['a scaffold whose mission-shell suite is not 1', msRun({ sc: { [LT]: msFile(2, ['module-not-found'], [tsErr()]) } }), { scaffold: msRun({ logic: { [LT]: msFile(0) } }) }, /scaffold/],
  ['a scaffold on which the file is not red', msRun({ sc: { [LT]: msFile(2, ['module-not-found'], [tsErr()]) } }), { scaffold: msRun({ logic: { [LT]: msFile(0), [`${MSP}/test/logic/other.test.ts`]: msFile(1) } }) }, /scaffold/],
  ['another unresolved-set code (signal other)', msRun({ sc: { [LT]: msFile(2, ['other']) } }), {}, /other/],
  ['a tool-level problem next to the TS2307', msRun({ sc: { [LT]: msFile(2, ['module-not-found'], [tsErr()]) }, problems: ['COMPLETED counts 2 diagnostics, 1 parsed'] }), {}, /COMPLETED/],
  ['an outside[] entry (R1-04)', msRun({ sc: { [LT]: msFile(2, ['module-not-found'], [tsErr()]) }, scOutside: [{ file: null, exit: 2, signals: ['other'] }] }), {}, /outside/],
]) {
  test(`moduleRed: svelte-check TS2307 refuses ${name}`, () => {
    const scaffold = 'scaffold' in opts ? opts.scaffold : MS_SCAFFOLD;
    const v = moduleRed(base, scaffold, [LT], opts.exists ? at({ base: [], scaffold: [], ...opts.exists }) : MS_AT);
    refused(v?.[SC], re);
    assert.match(v[SC].reason, /^mission-shell svelte_check: /);
    noAbs(v);
  });
}

// countBase over moduleRed's and compileRed's verdicts (O5 a, analysis U4).
test('countBase: a cargo compile-red and a Node import error, each accepted by its own rule, count 1 with both reasons', () => {
  const base = baseRun({ build_errors: [err('E0425')] }, { node: NODE_BASE.suites.node });
  const scaffold = { suites: { ...scaffoldRun([A]).suites, ...nodeScaffold().suites } };
  const verdicts = { cargo: compileRed(base, scaffold, [A, NT], NONE), ...moduleRed(base, scaffold, [A, NT], NODE_AT) };
  counted(countBase(base, scaffold, verdicts), 1, ['rust compile-red', 'missing relative module in overlaid tests']);
});

test('countBase: an accepted Node import error next to a contract suite no rule accepts stays 2', () => {
  const base = nodeBase({ [NT]: nodeFile(2, ['module-not-found'], [nodeErr()]) }, { others: { contract: { exit: 2, files: { 'scripts/contract/c.test.mjs': nodeFile(2, ['syntax']) } } } });
  const verdicts = moduleRed(base, nodeScaffold(), [NT], NODE_AT);
  accepted(verdicts?.node);
  counted(countBase(base, nodeScaffold(), verdicts), 2, ['contract']);
});

test('countBase: both mission-shell tools accepted by moduleRed count 1; the logic tool refused for an unhandled error keeps it 2', () => {
  counted(countBase(MS_BASE, MS_SCAFFOLD, moduleRed(MS_BASE, MS_SCAFFOLD, [LT], MS_AT)), 1, ['missing relative module in overlaid tests']);
  const unhandled = msRun({ logic: { [LT]: msFile(2, ['module-not-found'], [tsErr()]) }, sc: { [LT]: msFile(2, ['module-not-found'], [tsErr()]) }, unhandled: ['Error: boom'] });
  counted(countBase(unhandled, MS_SCAFFOLD, moduleRed(unhandled, MS_SCAFFOLD, [LT], MS_AT)), 2, ['unhandled']);
});
