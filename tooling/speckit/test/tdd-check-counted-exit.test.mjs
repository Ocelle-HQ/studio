// tdd-check.sh's counted exit of the final tests on base (FR-016, plan D12) and with a missing relative module on base
// (FR-018, plan D14), in fixture repositories with a stub runner that serves recorded result files. Moved from
// tdd-check.test.mjs when it was split (specs/028-hygiene-leg-cpu, plan D9); the shared fixtures are in
// lib/tdd-check-fixtures.mjs.
// Run: node --test tooling/speckit/test/tdd-check-counted-exit.test.mjs
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { commitFiles, fixture, git, logOf, phaseDir, report, root, run, RUST_TEST, temps } from './lib/tdd-check-fixtures.mjs';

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
function d14Fixture({ test: testPath, testText, scaffoldFiles, greenFiles, results, baseFiles = {} }) {
  const d = fixture();
  const cfg = join(d, '.specify/extensions/story/story-config.yml');
  writeFileSync(cfg, readFileSync(cfg, 'utf8').replace(/^test_command:.*$/m, 'test_command: "bash stub-result.sh"').replace(/^setup_command:.*$/m, 'setup_command: ""'));
  writeFileSync(join(d, 'stub-result.sh'), RESULT_STUB);
  for (const [p, text] of Object.entries(baseFiles)) {
    mkdirSync(dirname(join(d, p)), { recursive: true });
    writeFileSync(join(d, p), text);
  }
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

// ---- countBase for a suite with its own files and tools (specs/032 plan D11, contracts/exit-mapping.md "tdd-check
// base run", data-model.md; T026): the node suite with the gates tool is judged in parts, on recorded results ----
const suitesModule = await import(pathToFileURL(join(root, 'tooling/speckit/bin/story-suites.mjs')).href).catch(() => ({}));
const countBase = (...args) => {
  assert.equal(typeof suitesModule.countBase, 'function', 'story-suites.mjs exports no countBase(base, scaffold, verdicts)');
  return suitesModule.countBase(...args);
};
const D11_NODE_T = 'tooling/x.test.mjs';
const D11_GATE_T = 'gates/x.selftest.ts';
// The base run's node entry: its own files' exit and the gates tool's exit (as the runner records them).
const nodeWithGates = (filesExit, gatesExit) => ({
  suites: {
    node: {
      exit: Math.max(filesExit, gatesExit),
      files: { [D11_NODE_T]: { exit: filesExit, signals: filesExit === 2 ? ['module-not-found'] : [], module_errors: [] } },
      tools: { gates: { exit: gatesExit, unhandled: [], files: { [D11_GATE_T]: { exit: gatesExit, signals: gatesExit === 2 ? ['module-not-found'] : [] } }, outside: [] } },
    },
  },
});
const GATES_SCAFFOLD = { suites: { node: { exit: 1 } } };
const accepts = (reason) => ({ accepted: true, reason });

test('countBase (D11): node files 2 with an accepted node verdict and gates 0 count 1 with the node reason', () => {
  assert.deepEqual(countBase(nodeWithGates(2, 0), GATES_SCAFFOLD, { node: accepts('node files accepted') }), { exit: 1, reasons: ['node files accepted'] });
});

test('countBase (D11): a part that gave 2 without its own accepting verdict keeps the suite 2 (gates 2 with no node.gates verdict; files 2 with only node.gates accepted)', () => {
  const gatesOnly = countBase(nodeWithGates(0, 2), GATES_SCAFFOLD, { node: accepts('a node verdict does not cover gates') });
  assert.equal(gatesOnly.exit, 2, JSON.stringify(gatesOnly));
  assert.ok(gatesOnly.reasons.some((r) => /node gates/.test(r)), JSON.stringify(gatesOnly));
  const filesJudged = countBase(nodeWithGates(2, 2), GATES_SCAFFOLD, { 'node.gates': accepts('gates accepted') });
  assert.equal(filesJudged.exit, 2, `the files' 2 was not judged: ${JSON.stringify(filesJudged)}`);
  assert.ok(filesJudged.reasons.some((r) => /^node: gave 2/.test(r)), JSON.stringify(filesJudged));
});

test('countBase (D11): node files 2 and gates 2, both accepted under node and node.gates, count 1 with every reason', () => {
  assert.deepEqual(countBase(nodeWithGates(2, 2), GATES_SCAFFOLD, { node: accepts('node files accepted'), 'node.gates': accepts('gates accepted') }), { exit: 1, reasons: ['node files accepted', 'gates accepted'] });
});

// Review round 1, R1-01: the node files part's own 2 when no file entry gave 2 ("no files ran" writes `files: {}`; a
// mapping that wrote no result leaves no `files`) is refused with a reason, never covered by a `node.gates` verdict.
const nodeFilesTwoNoEntry = (shape) => ({
  suites: {
    node: {
      exit: 2,
      ...shape,
      tools: { gates: { exit: 2, unhandled: [], files: { [D11_GATE_T]: { exit: 2, signals: ['module-not-found'] } }, outside: [] } },
    },
  },
});
for (const [name, shape] of [
  ['files: {} (no files ran)', { files: {} }],
  ['no files (the node mapping wrote no result)', {}],
  ['files: {} with the files part recorded as 2', { files: {}, files_exit: 2 }],
  ['no files with the files part recorded as 2', { files_exit: 2 }],
]) {
  test(`countBase (D11, R1-01): node files part 2 with no file at 2, ${name}, gates 2 and only node.gates accepted stays 2`, () => {
    const got = countBase(nodeFilesTwoNoEntry(shape), GATES_SCAFFOLD, { 'node.gates': accepts('gates accepted') });
    assert.equal(got.exit, 2, JSON.stringify(got));
    assert.ok(got.reasons.some((r) => /^node: the files part gave 2 with no file that gave 2/.test(r)), JSON.stringify(got));
  });
}

test('countBase (D11, R1-01): a files part recorded as 0 or 1 with gates 2 accepted under node.gates counts 1', () => {
  for (const filesExit of [0, 1]) {
    const base = { suites: { node: { exit: 2, files_exit: filesExit, files: { [D11_NODE_T]: { exit: filesExit, signals: [], module_errors: [] } }, tools: nodeFilesTwoNoEntry({}).suites.node.tools } } };
    assert.deepEqual(countBase(base, GATES_SCAFFOLD, { 'node.gates': accepts('gates accepted') }), { exit: 1, reasons: ['gates accepted'] });
  }
});

test('countBase (D11, R1-01): a files part recorded as 2 whose file entries gave no 2 is refused even with node accepted', () => {
  const base = { suites: { node: { exit: 2, files_exit: 2, files: { [D11_NODE_T]: { exit: 0, signals: [], module_errors: [] } }, tools: { gates: { exit: 0, unhandled: [], files: {}, outside: [] } } } } };
  const got = countBase(base, GATES_SCAFFOLD, { node: accepts('node accepted') });
  assert.equal(got.exit, 2, JSON.stringify(got));
  assert.ok(got.reasons.some((r) => /^node: the files part gave 2 with no file that gave 2/.test(r)), JSON.stringify(got));
});

test('countBase (D11, R1-01): mission-shell, a suite with tools only, is still judged per tool', () => {
  const base = { suites: { 'mission-shell': { exit: 2, tools: { logic: { exit: 2, files: {} }, svelte_check: { exit: 0 } } } } };
  assert.deepEqual(countBase(base, GATES_SCAFFOLD, { 'mission-shell.logic': accepts('logic accepted') }), { exit: 1, reasons: ['logic accepted'] });
});

// ---- FR-018 for the browser tools and the gate self-tests (specs/032 FR-018, plan D7, D12; T032) ----
// moduleRed and countBase on recorded results: the accepted case per tool (mission-ui unit and perf, mission-shell
// unit, node gates) and every refused case of spec 014 FR-018, each on a result shaped as the runner records it.
const moduleRed = (...args) => {
  assert.equal(typeof suitesModule.moduleRed, 'function', 'story-suites.mjs exports no moduleRed(base, scaffold, overlaid, existsAt)');
  return suitesModule.moduleRed(...args);
};
const tsCands = (p) => [p, `${p}.ts`, `${p}.tsx`, `${p}/index.ts`];
const D7 = {
  'mission-ui.unit': { suite: 'mission-ui', tool: 'unit', other: 'perf', file: 'packages/mission-ui/test/clamp.test.ts', specifier: '../src/clamp', module: 'packages/mission-ui/src/clamp.ts', candidates: tsCands('packages/mission-ui/src/clamp') },
  'mission-ui.perf': { suite: 'mission-ui', tool: 'perf', other: 'unit', file: 'packages/mission-ui/test/clamp.perf.test.ts', specifier: '../src/clamp', module: 'packages/mission-ui/src/clamp.ts', candidates: tsCands('packages/mission-ui/src/clamp') },
  'mission-shell.unit': { suite: 'mission-shell', tool: 'unit', file: 'packages/mission-shell/test/clamp.test.ts', specifier: '../src/clamp', module: 'packages/mission-shell/src/clamp.ts', candidates: tsCands('packages/mission-shell/src/clamp') },
  'node.gates': { suite: 'node', tool: 'gates', file: 'gates/clamp.selftest.ts', specifier: './rules/clamp.mjs', module: 'gates/rules/clamp.mjs', candidates: ['gates/rules/clamp.mjs', 'gates/rules/clamp.mts'] },
};
const STARTED = { started: true, pinned: '1200', launched: '1200', cause: null };
const vtool = (exit, files, extra = {}) => ({ exit, cause: null, unhandled: [], files, outside: [], ...extra });
// One suite's entry with the tool under test as `tool` gives it and every other part of the suite at 0.
function d7Suite(key, tool, { browser = STARTED, exit = 2 } = {}) {
  const c = D7[key];
  if (c.suite === 'node') return { exit, files_exit: 0, files: { 'a.test.mjs': { exit: 0, signals: [], module_errors: [] } }, tools: { gates: tool } };
  const tools = c.suite === 'mission-ui'
    ? { [c.tool]: tool, [c.other]: vtool(0, { [`packages/mission-ui/test/add${c.other === 'perf' ? '.perf' : ''}.test.ts`]: { exit: 0, signals: [] } }) }
    : { svelte_check: { exit: 0, files: {}, outside: [] }, logic: vtool(0, {}), unit: tool };
  if (c.suite === 'mission-shell') delete tools.logic.cause;
  return { exit, browser, tools };
}
// The base run: the tool's test file 2 on a missing relative module (`error` and `entry` override the record).
function d7Base(key, { error = {}, entry = {}, tool = {}, browser, file } = {}) {
  const c = D7[key];
  const f = file ?? c.file;
  const rec = vtool(2, { [f]: { exit: 2, signals: ['module-not-found'], module_errors: [{ specifier: c.specifier, importer: f, candidates: c.candidates, ...error }], ...entry } }, tool);
  return { suites: { [c.suite]: d7Suite(key, rec, { browser }) } };
}
// The scaffold run: the same file a failed assertion (exit 1) unless `fileExit` says otherwise.
function d7Scaffold(key, { fileExit = 1, file } = {}) {
  const c = D7[key];
  const f = file ?? c.file;
  return { suites: { [c.suite]: d7Suite(key, vtool(fileExit, { [f]: { exit: fileExit, signals: [] } }), { exit: fileExit }) } };
}
// The module the phase adds: at the scaffold and HEAD, not at base (`at` overrides).
const d7Exists = (key, at = {}) => (commit, p) => {
  const c = D7[key];
  const present = { base: false, scaffold: true, head: true, ...at };
  return p === c.module && present[commit] === true;
};
const d7Judge = (key, { base = d7Base(key), scaffold = d7Scaffold(key), overlaid = [D7[key].file], exists = d7Exists(key) } = {}) => moduleRed(base, scaffold, overlaid, exists)[key];

for (const key of Object.keys(D7)) {
  test(`moduleRed (FR-018, D7): ${key} accepts an overlaid test file's missing relative module the phase adds, red on the scaffold; countBase counts 1`, () => {
    const base = d7Base(key);
    const scaffold = d7Scaffold(key);
    const verdicts = moduleRed(base, scaffold, [D7[key].file], d7Exists(key));
    assert.equal(verdicts[key]?.accepted, true, JSON.stringify(verdicts));
    assert.match(verdicts[key].reason, /^missing relative module in overlaid tests/);
    assert.ok(verdicts[key].reason.includes(D7[key].file), verdicts[key].reason);
    assert.deepEqual(countBase(base, scaffold, verdicts), { exit: 1, reasons: [verdicts[key].reason] });
  });
}

// Every refused case of spec 014 FR-018, with the tool it is checked on, the inputs and the reason it must give.
const D7_REFUSED = [
  ['a bare package', 'mission-ui.unit', { base: d7Base('mission-ui.unit', { error: { specifier: 'clamp-lib' } }) }, /bare package/],
  ['a bare package', 'node.gates', { base: d7Base('node.gates', { error: { specifier: 'clamp-lib' } }) }, /bare package/],
  ['an import error raised for a source file', 'mission-ui.perf', { base: d7Base('mission-ui.perf', { error: { importer: 'packages/mission-ui/src/index.ts' } }) }, /importer/],
  ['an import error raised for a source file', 'mission-shell.unit', { base: d7Base('mission-shell.unit', { error: { importer: 'packages/mission-shell/src/index.ts' } }) }, /importer/],
  ['no candidate at HEAD', 'mission-shell.unit', { exists: d7Exists('mission-shell.unit', { head: false }) }, /no candidate .* exists at HEAD/],
  ['no candidate at HEAD', 'mission-ui.unit', { exists: d7Exists('mission-ui.unit', { head: false }) }, /no candidate .* exists at HEAD/],
  ['a candidate at base', 'node.gates', { exists: d7Exists('node.gates', { base: true }) }, /exists at base already/],
  ['a candidate at base', 'mission-ui.perf', { exists: d7Exists('mission-ui.perf', { base: true }) }, /exists at base already/],
  ['no scaffold', 'mission-ui.unit', { scaffold: null }, /no scaffold\.sha/],
  ['no scaffold', 'node.gates', { scaffold: null }, /no scaffold\.sha/],
  ['not red on the scaffold (passes there)', 'mission-shell.unit', { scaffold: d7Scaffold('mission-shell.unit', { fileExit: 0 }) }, /on the scaffold/],
  ['not red on the scaffold (a file-level error there)', 'mission-ui.perf', { scaffold: d7Scaffold('mission-ui.perf', { fileExit: 2 }) }, /on the scaffold/],
  ['not red on the scaffold (passes there)', 'node.gates', { scaffold: d7Scaffold('node.gates', { fileExit: 0 }) }, /on the scaffold/],
  ['an unhandled error in the run', 'mission-ui.unit', { base: d7Base('mission-ui.unit', { tool: { unhandled: ['Error: boom'] } }) }, /unhandled/],
  ['an unhandled error in the run', 'node.gates', { base: d7Base('node.gates', { tool: { unhandled: ['Error: boom'] } }) }, /unhandled/],
  ['an unhandled error in the run', 'mission-shell.unit', { base: d7Base('mission-shell.unit', { tool: { unhandled: ['Error: boom'] } }) }, /unhandled/],
  ['the browser not started', 'mission-ui.unit', { base: d7Base('mission-ui.unit', { browser: { started: false, pinned: null, launched: null, cause: 'no-browser' } }) }, /browser/],
  ['the browser not started (no browser record)', 'mission-ui.perf', { base: d7Base('mission-ui.perf', { browser: null }) }, /browser/],
  ['the browser disconnected', 'mission-shell.unit', { base: d7Base('mission-shell.unit', { browser: { ...STARTED, cause: 'disconnected' } }) }, /browser/],
  ['a non-array unhandled (a string)', 'mission-ui.unit', { base: d7Base('mission-ui.unit', { tool: { unhandled: 'Error: boom' } }) }, /unhandled/],
  ['a missing unhandled', 'mission-shell.unit', { base: d7Base('mission-shell.unit', { tool: { unhandled: undefined } }) }, /unhandled/],
  ['a non-array unhandled (an object)', 'node.gates', { base: d7Base('node.gates', { tool: { unhandled: {} } }) }, /unhandled/],
  ['a tool record with cause timeout', 'mission-ui.unit', { base: d7Base('mission-ui.unit', { tool: { cause: 'timeout' } }) }, /timeout/],
  ['a tool record with cause timeout', 'mission-shell.unit', { base: d7Base('mission-shell.unit', { tool: { cause: 'timeout' } }) }, /timeout/],
  ['another unusable signal in the file', 'mission-ui.unit', { base: d7Base('mission-ui.unit', { entry: { signals: ['module-not-found', 'disconnected'] } }) }, /signals/],
  ['a file that is not overlaid', 'mission-ui.unit', { overlaid: [] }, /not an overlaid/],
  ['a mission-ui file that is not a test file', 'mission-ui.unit', { base: d7Base('mission-ui.unit', { file: 'packages/mission-ui/test/helpers/clamp.ts' }), scaffold: d7Scaffold('mission-ui.unit', { file: 'packages/mission-ui/test/helpers/clamp.ts' }), overlaid: ['packages/mission-ui/test/helpers/clamp.ts'] }, /not an overlaid/],
  ['a mission-shell test/logic/ file under unit', 'mission-shell.unit', { base: d7Base('mission-shell.unit', { file: 'packages/mission-shell/test/logic/clamp.test.ts' }), scaffold: d7Scaffold('mission-shell.unit', { file: 'packages/mission-shell/test/logic/clamp.test.ts' }), overlaid: ['packages/mission-shell/test/logic/clamp.test.ts'] }, /not an overlaid/],
  ['a gate self-test gates/vitest.config.ts does not include', 'node.gates', { base: d7Base('node.gates', { file: 'gates/sub/clamp.selftest.ts' }), scaffold: d7Scaffold('node.gates', { file: 'gates/sub/clamp.selftest.ts' }), overlaid: ['gates/sub/clamp.selftest.ts'] }, /not an overlaid/],
];
for (const [name, key, inputs, why] of D7_REFUSED) {
  test(`moduleRed (FR-018, D7): ${key} refuses ${name}, with a reason`, () => {
    const v = d7Judge(key, inputs);
    assert.equal(v?.accepted, false, JSON.stringify(v));
    assert.match(v.reason, why, v.reason);
    assert.ok(v.reason.startsWith(key.replace('.', ' ')), `the reason names the tool: ${v.reason}`);
  });
}

test('moduleRed (FR-018, D7): an unhandled error in the other mission-ui tool keeps the run 2 while the file\'s own tool is accepted', () => {
  const base = d7Base('mission-ui.unit');
  base.suites['mission-ui'].tools.perf = vtool(2, {}, { unhandled: ['Error: boom'] });
  const scaffold = d7Scaffold('mission-ui.unit');
  const verdicts = moduleRed(base, scaffold, [D7['mission-ui.unit'].file], d7Exists('mission-ui.unit'));
  assert.equal(verdicts['mission-ui.unit']?.accepted, true, JSON.stringify(verdicts));
  assert.equal(verdicts['mission-ui.perf']?.accepted, false, JSON.stringify(verdicts));
  assert.match(verdicts['mission-ui.perf'].reason, /unhandled/);
  assert.equal(countBase(base, scaffold, verdicts).exit, 2);
});

// The importer: vite writes it relative to the tool's working directory, the package directory for the browser tools
// and the repository root for gates; it is normalised to a worktree-relative path before the overlay comparison.
for (const [key, importer] of [
  ['mission-ui.unit', 'test/clamp.test.ts'],
  ['mission-ui.unit', './test/clamp.test.ts'],
  ['mission-ui.perf', 'packages/mission-ui/test/../test/clamp.perf.test.ts'],
  ['mission-shell.unit', 'test/clamp.test.ts'],
  ['node.gates', './gates/clamp.selftest.ts'],
]) {
  test(`moduleRed (FR-018, D7): ${key} normalises the importer ${importer} to the test file and accepts it`, () => {
    const v = d7Judge(key, { base: d7Base(key, { error: { importer } }) });
    assert.equal(v?.accepted, true, JSON.stringify(v));
  });
}
for (const [key, importer] of [
  ['node.gates', 'clamp.selftest.ts'],
  ['mission-ui.unit', '../mission-shell/test/clamp.test.ts'],
  ['mission-ui.unit', '../../../outside/clamp.test.ts'],
  ['mission-shell.unit', '/abs/packages/mission-shell/test/clamp.test.ts'],
]) {
  test(`moduleRed (FR-018, D7): ${key} refuses the importer ${importer}, which does not normalise to the test file`, () => {
    const v = d7Judge(key, { base: d7Base(key, { error: { importer } }) });
    assert.equal(v?.accepted, false, JSON.stringify(v));
    assert.match(v.reason, /importer/);
    assert.equal(v.reason.includes('/abs/'), false, `no absolute path in the reason: ${v.reason}`);
  });
}

test('moduleRed (FR-018, analysis E5): svelte-check\'s TS2307 for a mission-shell unit test file counts under the svelte-check conditions, with the unit assertion red on the scaffold', () => {
  const c = D7['mission-shell.unit'];
  const err = { specifier: c.specifier, importer: c.file, candidates: c.candidates };
  const base = d7Base('mission-shell.unit');
  base.suites['mission-shell'].tools.svelte_check = { exit: 2, files: { [c.file]: { exit: 2, signals: ['module-not-found'], module_errors: [err] } }, outside: [] };
  const scaffold = d7Scaffold('mission-shell.unit');
  const verdicts = moduleRed(base, scaffold, [c.file], d7Exists('mission-shell.unit'));
  assert.equal(verdicts['mission-shell.svelte_check']?.accepted, true, JSON.stringify(verdicts));
  assert.equal(verdicts['mission-shell.unit']?.accepted, true, JSON.stringify(verdicts));
  const counted = countBase(base, scaffold, verdicts);
  assert.equal(counted.exit, 1, JSON.stringify(counted));
  assert.equal(counted.reasons.length, 2, JSON.stringify(counted));
});

test('moduleRed (FR-018, D7): a mission-shell logic record with a non-array unhandled is refused', () => {
  for (const unhandled of ['Error: boom', undefined, { message: 'boom' }]) {
    const base = lgBase();
    base.suites['mission-shell'].tools.logic.unhandled = unhandled;
    const v = moduleRed(base, LG_SCAFFOLD, [LOGIC_T], (commit, p) => commit !== 'base' && p === `${CORE_NEW}.ts`)['mission-shell.logic'];
    assert.equal(v?.accepted, false, `unhandled ${JSON.stringify(unhandled)}: ${JSON.stringify(v)}`);
    assert.match(v.reason, /unhandled/);
  }
});

test('countBase (D12): a browser tool record with cause timeout is refused even under an accepting verdict', () => {
  for (const key of ['mission-ui.unit', 'mission-ui.perf', 'mission-shell.unit']) {
    const base = d7Base(key, { tool: { cause: 'timeout', files: {} } });
    const got = countBase(base, d7Scaffold(key), { [key]: accepts(`${key} accepted`) });
    assert.equal(got.exit, 2, `${key}: ${JSON.stringify(got)}`);
    assert.ok(got.reasons.some((r) => /timeout/.test(r)), `${key}: ${JSON.stringify(got)}`);
  }
});

// ---- FR-017 (#194): a workspace-package deep import on base (specs/032 plan D8, US7, SC-006; T039) ----
// moduleRed on recorded results, with the workspace members at HEAD (name -> directory, from HEAD's
// pnpm-workspace.yaml and member manifests) as its fifth argument: one accepted case per error source (node and
// contract ERR_MODULE_NOT_FOUND, mission-shell logic, mission-ui unit and perf, mission-shell unit, svelte-check TS2307)
// and one per refused case, each on a result shaped as the runner records it and each naming its error source. The
// refused cases together use every error source.
const WS_MEMBERS = { '@fx/lib': 'packages/lib', '@moes-media/mission-ui': 'packages/mission-ui', '@moes-media/mission-shell': 'packages/mission-shell' };
const MU_DEEP = '@moes-media/mission-ui/src/contract/settings/index';
const MS_DEEP = '@moes-media/mission-shell/src/core/deep';
const WS = {
  node: { label: 'node', file: 'test/deep.test.mjs', specifier: '@fx/lib/src/value.mjs', pkg: 'packages/lib', module: 'packages/lib/src/value.mjs' },
  contract: { label: 'contract', file: 'scripts/contract/deep.test.mjs', specifier: '@fx/lib/src/value.mjs', pkg: 'packages/lib', module: 'packages/lib/src/value.mjs' },
  'mission-shell.logic': { label: 'mission-shell logic', file: 'packages/mission-shell/test/logic/deep.test.ts', specifier: MU_DEEP, pkg: 'packages/mission-ui', module: 'packages/mission-ui/src/contract/settings/index.ts' },
  'mission-ui.unit': { label: 'mission-ui unit', file: 'packages/mission-ui/test/deep.test.ts', specifier: MS_DEEP, pkg: 'packages/mission-shell', module: 'packages/mission-shell/src/core/deep.ts' },
  'mission-ui.perf': { label: 'mission-ui perf', file: 'packages/mission-ui/test/deep.perf.test.ts', specifier: MS_DEEP, pkg: 'packages/mission-shell', module: 'packages/mission-shell/src/core/deep.ts' },
  'mission-shell.unit': { label: 'mission-shell unit', file: 'packages/mission-shell/test/deep.test.ts', specifier: MU_DEEP, pkg: 'packages/mission-ui', module: 'packages/mission-ui/src/contract/settings/index.ts' },
  'mission-shell.svelte_check': { label: 'mission-shell svelte_check', file: 'packages/mission-shell/test/logic/support/deep.check.ts', specifier: MU_DEEP, pkg: 'packages/mission-ui', module: 'packages/mission-ui/src/contract/settings/index.ts' },
};
// The subpath's TypeScript candidates inside the package directory (the runner computes them, spec 014 D14).
const wsCands = (c) => tsCands(`${c.pkg}/${c.specifier.split('/').slice(2).join('/').replace(/\.mjs$/, '')}`);
// The module error the runner records for the file: Node's {specifier, importer, resolved, own_process}, vitest's and
// svelte-check's {specifier, importer, candidates}.
function wsError(key, over = {}) {
  const c = WS[key];
  const e = key === 'node' || key === 'contract'
    ? { specifier: c.specifier, importer: c.file, resolved: c.module, own_process: true }
    : { specifier: c.specifier, importer: c.file, candidates: wsCands(c) };
  return { ...e, ...over };
}
// The base run: the source's file 2 with the single signal module-not-found and the module error; every other part 0.
function wsBase(key, over = {}) {
  const c = WS[key];
  const entry = { exit: 2, signals: ['module-not-found'], module_errors: [wsError(key, over)] };
  if (key === 'node' || key === 'contract') return { suites: { [key]: { exit: 2, files: { [c.file]: entry } } } };
  if (key === 'mission-shell.logic') return { suites: { 'mission-shell': { exit: 2, tools: { svelte_check: { exit: 0, files: {}, outside: [] }, logic: { exit: 2, unhandled: [], files: { [c.file]: entry }, outside: [] } } } } };
  if (key === 'mission-shell.svelte_check') return { suites: { 'mission-shell': { exit: 2, tools: { svelte_check: { exit: 2, files: { [c.file]: entry }, outside: [] }, logic: { exit: 0, unhandled: [], files: {}, outside: [] } } } } };
  return { suites: { [key.split('.')[0]]: d7Suite(key, vtool(2, { [c.file]: entry })) } };
}
// The scaffold run: the same file a failed assertion (exit 1) unless `fileExit` says otherwise.
function wsScaffold(key, { fileExit = 1 } = {}) {
  const c = WS[key];
  const entry = { exit: fileExit, signals: fileExit === 2 ? ['other'] : [], module_errors: [] };
  if (key === 'node' || key === 'contract') return { suites: { [key]: { exit: fileExit, files: { [c.file]: entry } } } };
  const tool = key === 'mission-shell.svelte_check' ? 'svelte_check' : 'logic';
  if (key === 'mission-shell.logic' || key === 'mission-shell.svelte_check') {
    const tools = { svelte_check: { exit: 0, files: {}, outside: [] }, logic: { exit: 0, unhandled: [], files: {}, outside: [] } };
    tools[tool] = { ...tools[tool], exit: fileExit, files: { [c.file]: entry } };
    return { suites: { 'mission-shell': { exit: fileExit, tools } } };
  }
  return { suites: { [key.split('.')[0]]: d7Suite(key, vtool(fileExit, { [c.file]: entry }), { exit: fileExit }) } };
}
// The deep target the phase adds (at the scaffold and HEAD, not at base) and the package's manifest (at every commit).
const wsExists = (key, { at = {}, pkgAt = {} } = {}) => (commit, p) => {
  const c = WS[key];
  const target = { base: false, scaffold: true, head: true, ...at };
  const manifest = { base: true, scaffold: true, head: true, ...pkgAt };
  if (p === c.module) return target[commit] === true;
  if (p === `${c.pkg}/package.json`) return manifest[commit] === true;
  return false;
};
const wsJudge = (key, { base = wsBase(key), scaffold = wsScaffold(key), overlaid = [WS[key].file], exists = wsExists(key), members = WS_MEMBERS } = {}) => moduleRed(base, scaffold, overlaid, exists, members)[key];

for (const key of Object.keys(WS)) {
  test(`moduleRed (FR-017, D8): ${key} counts an overlaid test file's workspace-package deep import whose target the phase adds as red (workspace-deep); countBase counts 1`, () => {
    const c = WS[key];
    const base = wsBase(key);
    const scaffold = wsScaffold(key);
    const verdicts = moduleRed(base, scaffold, [c.file], wsExists(key), WS_MEMBERS);
    assert.equal(verdicts[key]?.accepted, true, JSON.stringify(verdicts));
    assert.match(verdicts[key].reason, /workspace-deep/, verdicts[key].reason);
    assert.ok(verdicts[key].reason.includes(c.file) && verdicts[key].reason.includes(c.specifier), verdicts[key].reason);
    assert.deepEqual(countBase(base, scaffold, verdicts), { exit: 1, reasons: [verdicts[key].reason] });
  });
}

// Every refused case of spec FR-017 (SC-006), with its error source, the inputs and the reason it must give.
const WS_REFUSED = [
  ['a package that is not a workspace member at HEAD', 'node', { base: wsBase('node', { specifier: 'left-pad/lib/x.mjs' }) }, /not a workspace member/],
  ['a package-root import of a workspace member', 'mission-ui.unit', { base: wsBase('mission-ui.unit', { specifier: '@moes-media/mission-shell' }) }, /package-root import/],
  ['a target absent at HEAD', 'mission-ui.perf', { exists: wsExists('mission-ui.perf', { at: { head: false } }) }, /no candidate .* exists at HEAD/],
  ['a target present at base', 'mission-shell.logic', { exists: wsExists('mission-shell.logic', { at: { base: true } }) }, /exists at base already/],
  ['a package absent at base', 'mission-shell.unit', { exists: wsExists('mission-shell.unit', { pkgAt: { base: false } }) }, /workspace package packages\/mission-ui is absent at base/],
  ['no scaffold', 'mission-shell.svelte_check', { scaffold: null }, /no scaffold\.sha/],
  ['a file not red on the scaffold', 'contract', { scaffold: wsScaffold('contract', { fileExit: 0 }) }, /on the scaffold/],
  ['an import error raised for a source file', 'mission-ui.unit', { base: wsBase('mission-ui.unit', { importer: 'packages/mission-ui/src/index.ts' }) }, /importer/],
  ['a child-process error (own_process false)', 'node', { base: wsBase('node', { own_process: false }) }, /child process/],
  ['a target outside the package directory', 'contract', { base: wsBase('contract', { resolved: 'packages/other/src/value.mjs' }) }, /not inside the workspace package packages\/lib/],
  ['a subpath that leaves the package', 'node', { base: wsBase('node', { specifier: '@fx/lib/../other/value.mjs' }) }, /subpath/],
  ['no workspace members given (null: the HEAD manifests unreadable, fails closed)', 'mission-shell.logic', { members: null }, /not a workspace member/],
];
for (const [name, key, inputs, why] of WS_REFUSED) {
  test(`moduleRed (FR-017, D8): ${key} refuses ${name} with a workspace-deep reason, naming the source`, () => {
    const v = wsJudge(key, inputs);
    assert.equal(v?.accepted, false, JSON.stringify(v));
    assert.match(v.reason, why, v.reason);
    assert.ok(v.reason.startsWith(WS[key].label), `the reason names the source: ${v.reason}`);
  });
}

test('moduleRed (FR-017, SC-006): the refused cases together use every error source', () => {
  const used = new Set(WS_REFUSED.map(([, key]) => key));
  assert.deepEqual([...Object.keys(WS)].filter((k) => !used.has(k)), []);
  // The rule itself: a refused workspace-deep case of each source gives a reason that names workspace-deep evidence.
  for (const key of Object.keys(WS)) {
    const v = wsJudge(key, { exists: wsExists(key, { pkgAt: { base: false } }) });
    assert.equal(v?.accepted, false, `${key}: ${JSON.stringify(v)}`);
    assert.match(v.reason, /absent at base/, `${key}: ${v.reason}`);
  }
});

test('moduleRed (FR-017): a relative-module miss and a workspace-deep miss in the same node file both count, with both kinds in the reason', () => {
  const c = WS.node;
  const base = wsBase('node');
  base.suites.node.files[c.file].module_errors.push({ specifier: '../lib/new.mjs', importer: c.file, resolved: 'lib/new.mjs', own_process: true });
  const exists = (commit, p) => wsExists('node')(commit, p) || (p === 'lib/new.mjs' && commit !== 'base');
  const v = moduleRed(base, wsScaffold('node'), [c.file], exists, WS_MEMBERS).node;
  assert.equal(v?.accepted, true, JSON.stringify(v));
  assert.match(v.reason, /missing relative module in overlaid tests/);
  assert.match(v.reason, /workspace-deep/);
});

// tdd-check with the stub runner: the workspace members come from HEAD's pnpm-workspace.yaml and member manifests, not
// from base's. The base commit has packages/lib (its manifest present at base, condition 3) but lists it in its
// workspace only at HEAD, or the other way round.
const WS_LIB = '{\n  "name": "@fx/lib",\n  "version": "0.0.0",\n  "type": "module"\n}\n';
// pnpm-workspace.yaml is a shared input, so the phase selects every non-browser suite: the recorded runs give each of
// the others 0.
const wsWithOthers = (result) => ({ suites: { ...result.suites, contract: { exit: 0, files: {} }, cargo: { exit: 0 }, 'mission-shell': { exit: 0, tools: {} }, 'studio-rules': { exit: 0, files: {} } } });
const WS_PHASE = {
  test: WS.node.file,
  testText: "import { test } from 'node:test';\nimport { value } from '@fx/lib/src/value.mjs';\ntest('v', () => { value(); });\n",
  scaffoldFiles: { 'packages/lib/src/value.mjs': 'export const value = () => 0;\n' },
  results: { base: [2, wsWithOthers(wsBase('node'))], scaffold: [1, wsWithOthers(wsScaffold('node'))] },
};
test('FR-017 in tdd-check: a workspace member by HEAD\'s pnpm-workspace.yaml (not base\'s) with the deep target added gives pass and the counted 1', () => {
  const fx = d14Fixture({
    ...WS_PHASE,
    baseFiles: { 'pnpm-workspace.yaml': 'packages:\n  - apps/*\n', 'packages/lib/package.json': WS_LIB },
    greenFiles: { 'packages/lib/src/value.mjs': 'export const value = () => 7;\n', 'pnpm-workspace.yaml': "packages:\n  - apps/*\n  - 'packages/*'\n" },
  });
  const rep = d12Check(fx);
  assert.equal(rep.status, 'pass', JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_exit, 2, JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_counted, 1, JSON.stringify(rep));
  assert.match(rep.final_tests_on_base_reason ?? '', /workspace-deep/);
  noAbsolutePath(fx);
});

test('FR-017 in tdd-check: a package listed in base\'s workspace but not in HEAD\'s gives fail, the counted 2 and "not a workspace member"', () => {
  const fx = d14Fixture({
    ...WS_PHASE,
    baseFiles: { 'pnpm-workspace.yaml': 'packages:\n  - packages/*\n', 'packages/lib/package.json': WS_LIB },
    greenFiles: { 'packages/lib/src/value.mjs': 'export const value = () => 7;\n', 'pnpm-workspace.yaml': 'packages:\n  - apps/*\n' },
  });
  const rep = d12Check(fx);
  assert.equal(rep.status, 'fail', JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_counted, 2, JSON.stringify(rep));
  assert.match(rep.final_tests_on_base_reason ?? '', /not a workspace member/);
  noAbsolutePath(fx);
});
