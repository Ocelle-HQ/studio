// tdd-check.sh's counted exit of the final tests on base (FR-016, plan D12) and with a missing relative module on base
// (FR-018, plan D14), in fixture repositories with a stub runner that serves recorded result files. Moved from
// tdd-check.test.mjs when it was split (specs/028-hygiene-leg-cpu, plan D9); the shared fixtures are in
// lib/tdd-check-fixtures.mjs.
// Run: node --test tooling/speckit/test/tdd-check-counted-exit.test.mjs
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { commitFiles, fixture, git, logOf, phaseDir, report, run, RUST_TEST, temps } from './lib/tdd-check-fixtures.mjs';

after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

// ---- FR-016 in tdd-check (plan D12, analysis C8 and CA1): the counted exit of the final tests on base ----
// A stub runner serves recorded result files: for the commit its worktree is at, it copies `<sha>.json` from
// STUB_RESULTS to STORY_TEST_RESULT (when the flow set one) and exits with `<sha>.exit`. A stub `cargo` on PATH
// serves `cargo metadata` from STUB_META's `<sha>.json` (the bin targets and workspace members T045 reads in the base
// and HEAD worktrees). `@WT@` stands for the worktree, as real cargo prints absolute paths. No real cargo runs.
const RESULT_STUB = `#!/usr/bin/env bash
sha=$(git rev-parse HEAD)
echo "stub result=\${STORY_TEST_RESULT:+set} overlay=$(printf '%s' "\${STORY_TEST_OVERLAY-unset}" | tr '\\n' ' ')"
if [ -n "\${STORY_TEST_RESULT:-}" ] && [ -f "$STUB_RESULTS/$sha.json" ]; then cp "$STUB_RESULTS/$sha.json" "$STORY_TEST_RESULT"; fi
exit "$(cat "$STUB_RESULTS/$sha.exit" 2>/dev/null || echo 2)"
`;
const META_STUB = `#!/usr/bin/env bash
if [ "$1" = metadata ]; then
  f="$STUB_META/$(git rev-parse HEAD).json"
  [ -f "$f" ] || { echo "error: stub: no metadata for this commit" >&2; exit 101; }
  sed "s#@WT@#$PWD#g" "$f"; exit 0
fi
echo "error: stub cargo: only metadata is served" >&2; exit 101
`;
const K_TEST = 'crates/k/tests/t.rs';
const N_TEST = 'crates/n/tests/t.rs';
// cargo metadata --no-deps for members [{dir, bins[]}].
const meta = (members) => JSON.stringify({
  packages: members.map(({ dir, bins = [] }) => ({
    name: dir.split('/').pop(), version: '0.1.0', id: `path+file://@WT@/${dir}#0.1.0`, manifest_path: `@WT@/${dir}/Cargo.toml`,
    targets: [{ kind: ['lib'], name: dir.split('/').pop(), src_path: `@WT@/${dir}/src/lib.rs` }, ...bins.map((b) => ({ kind: ['bin'], name: b, src_path: `@WT@/${dir}/src/bin/${b}.rs` }))],
  })),
  workspace_members: members.map(({ dir }) => `path+file://@WT@/${dir}#0.1.0`), target_directory: '@WT@/target', version: 1, workspace_root: '@WT@',
});
const cargoBase = (cargo) => ({ suites: { cargo: { exit: 2, build_errors: [], unattributed: 0, orphan_tests: [], ...cargo } } });
const cargoScaffold = (failed, targets = failed) => ({ suites: { cargo: { exit: failed.length ? 1 : 0, test_targets: targets.map((src) => ({ package: src.split('/')[1], src })), failed_binaries: failed.map((src) => ({ package: src.split('/')[1], src })), unattributed: 0, orphan_tests: [] } } });

// A started phase whose commits are: base, scaffold (scaffold.sha), red commit (`test`, recorded in red-commits),
// green. `results` maps base/scaffold/red/head to [exit, result file or null]; `metas` maps base/head to members.
function d12Fixture({ test: testPath = K_TEST, results, metas = { base: [{ dir: 'crates/k' }], head: [{ dir: 'crates/k' }] }, scaffold = true }) {
  const d = fixture();
  const cfg = join(d, '.specify/extensions/story/story-config.yml');
  writeFileSync(cfg, readFileSync(cfg, 'utf8').replace(/^test_command:.*$/m, 'test_command: "bash stub-result.sh"').replace(/^setup_command:.*$/m, 'setup_command: ""'));
  writeFileSync(join(d, 'stub-result.sh'), RESULT_STUB);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'result stub test command');
  const shas = { base: git(d, 'rev-parse', 'HEAD').trim() };
  mkdirSync(phaseDir(d), { recursive: true });
  writeFileSync(join(phaseDir(d), 'base.sha'), `${shas.base}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: phase 1 base');
  if (scaffold) {
    shas.scaffold = commitFiles(d, { 'crates/k/src/lib.rs': 'pub fn k() -> u32 { 0 }\n' }, 'chore: scaffold');
    writeFileSync(join(phaseDir(d), 'scaffold.sha'), `${shas.scaffold}\n`);
  }
  shas.red = commitFiles(d, { [testPath]: RUST_TEST }, 'test: red');
  writeFileSync(join(phaseDir(d), 'red-commits'), `phase ${shas.red}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: red commit');
  shas.head = commitFiles(d, { 'crates/k/src/lib.rs': 'pub fn k() -> u32 { 1 }\n' }, 'feat: green');
  const store = mkdtempSync(join(tmpdir(), 'stub-results-'));
  const metaDir = mkdtempSync(join(tmpdir(), 'stub-meta-'));
  const binDir = mkdtempSync(join(tmpdir(), 'stub-cargo-'));
  temps.push(store, metaDir, binDir);
  for (const [k, [exit, result]] of Object.entries({ red: [1, null], head: [0, null], ...results })) {
    if (!shas[k]) continue;
    writeFileSync(join(store, `${shas[k]}.exit`), String(exit));
    if (result) writeFileSync(join(store, `${shas[k]}.json`), JSON.stringify(result));
  }
  for (const [k, members] of Object.entries(metas)) writeFileSync(join(metaDir, `${shas[k]}.json`), meta(members));
  writeFileSync(join(binDir, 'cargo'), META_STUB);
  execFileSync('chmod', ['755', join(binDir, 'cargo')]);
  return { d, shas, env: { STUB_RESULTS: store, STUB_META: metaDir, PATH: `${binDir}:${process.env.PATH}` } };
}
const d12Check = (fx) => {
  run(fx.d, ['1'], fx.env);
  return report(fx.d);
};
const noAbsolutePath = (fx) => {
  const text = readFileSync(join(phaseDir(fx.d), 'tdd-check.json'), 'utf8');
  assert.equal(text.includes(fx.d), false, `tdd-check.json holds the fixture path: ${text}`);
  assert.equal(text.includes(tmpdir()), false, `tdd-check.json holds a temporary path: ${text}`);
};

test('D12: an accepted compile-red on base with a red scaffold gives pass, the raw exit 2, the counted 1 and the reason', () => {
  const fx = d12Fixture({ results: { base: [2, cargoBase({ build_errors: [{ code: 'E0425', files: [K_TEST], targets: [K_TEST] }] })], scaffold: [1, cargoScaffold([K_TEST])] } });
  const rep = d12Check(fx);
  assert.equal(rep.status, 'pass', JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_exit, 2, JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_counted, 1, JSON.stringify(rep));
  assert.match(rep.final_tests_on_base_reason ?? '', /^rust compile-red: unresolved items in overlaid tests/);
  assert.ok(rep.final_tests_on_base_reason.includes('E0425') && rep.final_tests_on_base_reason.includes(K_TEST), rep.final_tests_on_base_reason);
  assert.equal(rep.final_tests_on_scaffold_exit, 1);
  assert.match(logOf(fx.d, 'check-final-tests-on-base.log'), /^stub result=set overlay=crates\/k\/tests\/t\.rs/m);
  noAbsolutePath(fx);
});

test('D12: a refused compile-red (E0308) gives fail, the counted 2 and its reason in the problems', () => {
  const fx = d12Fixture({ results: { base: [2, cargoBase({ build_errors: [{ code: 'E0308', files: [K_TEST], targets: [K_TEST] }] })], scaffold: [1, cargoScaffold([K_TEST])] } });
  const rep = d12Check(fx);
  assert.equal(rep.status, 'fail', JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_exit, 2);
  assert.equal(rep.final_tests_on_base_counted, 2, JSON.stringify(rep));
  assert.match(rep.final_tests_on_base_reason ?? '', /E0308/);
  assert.ok(rep.problems.some((p) => p.startsWith('final tests on base: unusable red evidence (exit 2') && p.includes('E0308')), JSON.stringify(rep.problems));
  noAbsolutePath(fx);
});

test('D12: a compile-red with no scaffold gives fail, the counted 2 and a reason naming the scaffold', () => {
  const fx = d12Fixture({ scaffold: false, results: { base: [2, cargoBase({ build_errors: [{ code: 'E0425', files: [K_TEST], targets: [K_TEST] }] })] } });
  const rep = d12Check(fx);
  assert.equal(rep.status, 'fail', JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_counted, 2, JSON.stringify(rep));
  assert.match(rep.final_tests_on_base_reason ?? '', /scaffold/);
});

test('D12: a raw base exit of 1 is counted as itself, with no reason (the rule does not apply)', () => {
  const fx = d12Fixture({ results: { base: [1, cargoScaffold([K_TEST])], scaffold: [1, cargoScaffold([K_TEST])] } });
  const rep = d12Check(fx);
  assert.equal(rep.status, 'pass', JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_exit, 1);
  assert.equal(rep.final_tests_on_base_counted, 1, JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_reason, null, JSON.stringify(rep));
});

test('D12: a base exit 2 with no result file stays 2 (fail)', () => {
  const fx = d12Fixture({ results: { base: [2, null], scaffold: [1, cargoScaffold([K_TEST])] } });
  const rep = d12Check(fx);
  assert.equal(rep.status, 'fail', JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_counted, 2, JSON.stringify(rep));
  assert.equal(typeof rep.final_tests_on_base_reason, 'string', JSON.stringify(rep));
});

test('D12: CARGO_BIN_EXE_<name> for a bin target cargo metadata shows at HEAD and not at base is accepted (amendment 4)', () => {
  const fx = d12Fixture({
    results: { base: [2, cargoBase({ build_errors: [{ code: null, bin_exe: 'kbin', package: 'k', files: [K_TEST], targets: [K_TEST] }] })], scaffold: [1, cargoScaffold([K_TEST])] },
    metas: { base: [{ dir: 'crates/k' }], head: [{ dir: 'crates/k', bins: ['kbin'] }] },
  });
  const rep = d12Check(fx);
  assert.equal(rep.status, 'pass', JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_counted, 1, JSON.stringify(rep));
  assert.ok(rep.final_tests_on_base_reason.includes('kbin'), rep.final_tests_on_base_reason);
  noAbsolutePath(fx);
});

test('D12: CARGO_BIN_EXE_<name> for a bin target cargo metadata shows on base too is refused', () => {
  const fx = d12Fixture({
    results: { base: [2, cargoBase({ build_errors: [{ code: null, bin_exe: 'kbin', package: 'k', files: [K_TEST], targets: [K_TEST] }] })], scaffold: [1, cargoScaffold([K_TEST])] },
    metas: { base: [{ dir: 'crates/k', bins: ['kbin'] }], head: [{ dir: 'crates/k', bins: ['kbin'] }] },
  });
  const rep = d12Check(fx);
  assert.equal(rep.status, 'fail', JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_counted, 2, JSON.stringify(rep));
  assert.match(rep.final_tests_on_base_reason ?? '', /kbin/);
});

test('D12: an orphan test of a package cargo metadata shows only at HEAD is accepted when its binary fails on the scaffold (amendment 5)', () => {
  const fx = d12Fixture({
    test: N_TEST,
    results: { base: [2, cargoBase({ build_errors: undefined, orphan_tests: [N_TEST], test_targets: [], failed_binaries: [] })], scaffold: [1, cargoScaffold([N_TEST])] },
    metas: { base: [{ dir: 'crates/k' }], head: [{ dir: 'crates/k' }, { dir: 'crates/n' }] },
  });
  const rep = d12Check(fx);
  assert.equal(rep.status, 'pass', JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_counted, 1, JSON.stringify(rep));
  assert.match(rep.final_tests_on_base_reason ?? '', /^rust new package: overlaid tests of a package the phase adds/);
  assert.ok(rep.final_tests_on_base_reason.includes(N_TEST), rep.final_tests_on_base_reason);
  noAbsolutePath(fx);
});

test('D12: a path outside the worktree in a base result file reaches tdd-check.json as null, never as the path', () => {
  const outside = join(tmpdir(), 'story-elsewhere/x.rs');
  const fx = d12Fixture({ results: { base: [2, cargoBase({ build_errors: [{ code: 'E0425', files: [outside], targets: [K_TEST] }] })], scaffold: [1, cargoScaffold([K_TEST])] } });
  const rep = d12Check(fx);
  assert.equal(rep.final_tests_on_base_counted, 2, JSON.stringify(rep));
  assert.match(rep.final_tests_on_base_reason ?? '', /null/);
  noAbsolutePath(fx);
});

// ---- FR-018 in tdd-check (plan D14, analysis C8): the counted exit with a missing relative module on base ----
// The stub runner above serves the recorded base and scaffold result files (STUB_RESULTS). The existence data tdd-check
// passes to moduleRed comes from the fixture's own commits, which the test writes: the module is added by the scaffold
// commit (present at the scaffold and HEAD, absent at base). No worktree is looked into to decide the case.
const NODE_T = 'test/new.test.mjs';
const LOGIC_T = 'packages/mission-shell/test/logic/new.test.ts';
const CORE_NEW = 'packages/mission-shell/src/core/new';
function d14Fixture({ test: testPath, testText, scaffoldFiles, greenFiles, results }) {
  const d = fixture();
  const cfg = join(d, '.specify/extensions/story/story-config.yml');
  writeFileSync(cfg, readFileSync(cfg, 'utf8').replace(/^test_command:.*$/m, 'test_command: "bash stub-result.sh"').replace(/^setup_command:.*$/m, 'setup_command: ""'));
  writeFileSync(join(d, 'stub-result.sh'), RESULT_STUB);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'result stub test command');
  const shas = { base: git(d, 'rev-parse', 'HEAD').trim() };
  mkdirSync(phaseDir(d), { recursive: true });
  writeFileSync(join(phaseDir(d), 'base.sha'), `${shas.base}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: phase 1 base');
  shas.scaffold = commitFiles(d, scaffoldFiles, 'chore: scaffold');
  writeFileSync(join(phaseDir(d), 'scaffold.sha'), `${shas.scaffold}\n`);
  shas.red = commitFiles(d, { [testPath]: testText }, 'test: red');
  writeFileSync(join(phaseDir(d), 'red-commits'), `phase ${shas.red}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: red commit');
  shas.head = commitFiles(d, greenFiles, 'feat: green');
  const store = mkdtempSync(join(tmpdir(), 'stub-results-'));
  temps.push(store);
  for (const [k, [exit, result]] of Object.entries({ red: [1, null], head: [0, null], ...results })) {
    writeFileSync(join(store, `${shas[k]}.exit`), String(exit));
    if (result) writeFileSync(join(store, `${shas[k]}.json`), JSON.stringify(result));
  }
  return { d, shas, env: { STUB_RESULTS: store } };
}
const nodeRun = (exit, file, errors) => ({ suites: { node: { exit, files: { [file]: { exit, signals: exit === 2 ? ['module-not-found'] : [], module_errors: errors ?? [] } } } } });
const nodeMiss = (resolved) => ({ specifier: `../${resolved}`, importer: NODE_T, resolved, own_process: true });
const NODE_PHASE = {
  test: NODE_T,
  testText: "import { test } from 'node:test';\nimport { value } from '../lib/new.mjs';\ntest('v', () => { value(); });\n",
  scaffoldFiles: { 'lib/new.mjs': 'export const value = () => 0;\n' },
  greenFiles: { 'lib/new.mjs': 'export const value = () => 7;\n' },
};

test('D14: an accepted Node relative-module miss on base with a red scaffold gives pass, the raw exit 2, the counted 1 and the reason', () => {
  const fx = d14Fixture({ ...NODE_PHASE, results: { base: [2, nodeRun(2, NODE_T, [nodeMiss('lib/new.mjs')])], scaffold: [1, nodeRun(1, NODE_T)] } });
  const rep = d12Check(fx);
  assert.equal(rep.status, 'pass', JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_exit, 2, JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_counted, 1, JSON.stringify(rep));
  assert.match(rep.final_tests_on_base_reason ?? '', /^missing relative module in overlaid tests/);
  assert.ok(rep.final_tests_on_base_reason.includes(NODE_T), rep.final_tests_on_base_reason);
  noAbsolutePath(fx);
});

test('D14: a Node miss whose module no commit of the phase adds (absent at HEAD) gives fail and the counted 2', () => {
  const fx = d14Fixture({ ...NODE_PHASE, results: { base: [2, nodeRun(2, NODE_T, [nodeMiss('lib/absent.mjs')])], scaffold: [1, nodeRun(1, NODE_T)] } });
  const rep = d12Check(fx);
  assert.equal(rep.status, 'fail', JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_counted, 2, JSON.stringify(rep));
  assert.match(rep.final_tests_on_base_reason ?? '', /lib\/absent\.mjs.*HEAD|HEAD.*lib\/absent\.mjs/);
  noAbsolutePath(fx);
});

const lgErr = { specifier: '../../src/core/new', importer: LOGIC_T, candidates: [CORE_NEW, `${CORE_NEW}.ts`, `${CORE_NEW}.tsx`, `${CORE_NEW}/index.ts`] };
const msResult = ({ exit, logic, sc = {}, unhandled = [] }) => ({
  suites: { 'mission-shell': { exit, tools: { svelte_check: { exit: Math.max(0, ...Object.values(sc).map((f) => f.exit)), files: sc, outside: [] }, logic: { exit: Math.max(unhandled.length ? 2 : 0, ...Object.values(logic).map((f) => f.exit)), unhandled, files: logic, outside: [] } } } },
});
const LOGIC_PHASE = {
  test: LOGIC_T,
  testText: "import { expect, it } from 'vitest';\nimport { value } from '../../src/core/new';\n\nit('v', () => {\n  expect(value()).toBe(7);\n});\n",
  scaffoldFiles: { [`${CORE_NEW}.ts`]: 'export const value = (): number => 0;\n' },
  greenFiles: { [`${CORE_NEW}.ts`]: 'export const value = (): number => 7;\n' },
};
const lgBase = (unhandled = []) => msResult({
  exit: 2,
  unhandled,
  logic: { [LOGIC_T]: { exit: 2, signals: ['module-not-found'], module_errors: [lgErr] } },
  sc: { [LOGIC_T]: { exit: 2, signals: ['module-not-found'], module_errors: [lgErr] } },
});
const LG_SCAFFOLD = msResult({ exit: 1, logic: { [LOGIC_T]: { exit: 1, signals: [] } } });

test('D14: an accepted vitest logic import error (and its TS2307) on base with a red scaffold gives pass and the counted 1', () => {
  const fx = d14Fixture({ ...LOGIC_PHASE, results: { base: [2, lgBase()], scaffold: [1, LG_SCAFFOLD] } });
  const rep = d12Check(fx);
  assert.equal(rep.status, 'pass', JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_exit, 2, JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_counted, 1, JSON.stringify(rep));
  assert.match(rep.final_tests_on_base_reason ?? '', /^missing relative module in overlaid tests/);
  assert.ok(rep.final_tests_on_base_reason.includes(LOGIC_T), rep.final_tests_on_base_reason);
  noAbsolutePath(fx);
});

test('D14: the same vitest import error next to a non-empty logic.unhandled[] gives fail and the counted 2', () => {
  const fx = d14Fixture({ ...LOGIC_PHASE, results: { base: [2, lgBase(['Error: boom'])], scaffold: [1, LG_SCAFFOLD] } });
  const rep = d12Check(fx);
  assert.equal(rep.status, 'fail', JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_counted, 2, JSON.stringify(rep));
  assert.match(rep.final_tests_on_base_reason ?? '', /unhandled/);
  noAbsolutePath(fx);
});
