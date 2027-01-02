// tdd-check.sh and red.sh in fixture repositories with a stub test_command: the tooling tree both record, the
// caller's environment that reaches neither (FR-009), the selection (plan D4, FR-008, US3) and the setup overlay
// (D3), the uncovered files and the empty selection passed on to the real runner (US3-4, US3-6), and a selection that
// fails. Moved from tdd-check.test.mjs when it was split (specs/028-hygiene-leg-cpu, plan D9); the shared fixtures are
// in lib/tdd-check-fixtures.mjs.
// Run: node --test tooling/speckit/test/tdd-check-selection.test.mjs
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import {
  commitFiles, fixture, git, json, lastLine, logOf, NODE_TEST, phaseDir, phaseFixture, red, report, run, RUST_TEST, temps,
} from './lib/tdd-check-fixtures.mjs';

after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

test('red.sh records the tooling tree in its JSON and as tooling=<tree> on the red-commits line', () => {
  const { d, red: sha, tree } = phaseFixture({ green: false });
  const r = red(d);
  const out = json(lastLine(r.stdout));
  assert.equal(out.recorded, true, r.stdout + r.stderr);
  assert.equal(out.tooling_tree, tree);
  assert.equal(readFileSync(join(phaseDir(d), 'red-commits'), 'utf8'), `phase ${sha} tooling=${tree}\n`);
});

test('tdd-check.sh records tooling_tree and accepts both a red.sh line with tooling= and an old two-field line', () => {
  const { d, red: sha, tree } = phaseFixture({ green: false });
  red(d);
  writeFileSync(join(d, 'impl.txt'), 'done\n');
  git(d, 'add', 'impl.txt');
  git(d, 'commit', '-q', '-m', 'feat: green');
  run(d, ['1']);
  const withTree = report(d);
  assert.equal(withTree.status, 'pass', JSON.stringify(withTree));
  assert.equal(withTree.tooling_tree, tree);

  writeFileSync(join(phaseDir(d), 'red-commits'), `phase ${sha}\n`);
  run(d, ['1']);
  const old = report(d);
  assert.equal(old.status, 'pass', JSON.stringify(old));
  assert.equal(old.tooling_tree, tree);
});

// ---- FR-009: the caller's environment does not reach the worktree runs (D1) ----
test("the caller's STORY_TEST_ONLY, STORY_TEST_NODE_FILES and NODE_OPTIONS reach neither tdd-check's nor red.sh's runs", () => {
  const { d } = phaseFixture({ green: false });
  const caller = { STORY_TEST_ONLY: 'node', STORY_TEST_NODE_FILES: 'a.test.mjs', NODE_OPTIONS: '--no-warnings' };
  red(d, caller);
  const redLog = readFileSync(join(phaseDir(d), 'red-phase.log'), 'utf8');
  assert.match(redLog, /stub only=unset files=unset options=unset tooling=set/, redLog);
  writeFileSync(join(d, 'impl.txt'), 'done\n');
  git(d, 'add', 'impl.txt');
  git(d, 'commit', '-q', '-m', 'feat: green');
  run(d, ['1'], caller);
  for (const log of ['check-red-phase.log', 'check-final-tests-on-base.log', 'check-head.log']) {
    const text = readFileSync(join(phaseDir(d), log), 'utf8');
    assert.match(text, /stub only=unset files=unset options=unset tooling=set/, `${log}: ${text}`);
  }
});

// ---- the selection (plan D4, FR-008, US3) and the setup overlay (D3), with a selecting stub runner ----
// The stub prints what the flow gave it, then "runs" only the selected suites: node is red while a root *.test.mjs
// exists without impl.txt, cargo while a crates/*/tests/*.rs exists without it. Without a selection it is unusable,
// as the runner is in a flow run that names no suite. With STUB_CALLS set it appends the commit of every invocation;
// with STUB_FLAKE set, the first cargo run at a commit that has impl.txt fails once on the #62 test (FR-010).
const SEL_STUB = `#!/usr/bin/env bash
one() { printf '%s' "$1" | tr '\\n' ' ' | sed 's/ *$//'; }
echo "stub required=\${STORY_TEST_REQUIRED-unset} uncovered=$(one "\${STORY_TEST_UNCOVERED-unset}") setup_overlay=$(one "\${STORY_TEST_SETUP_OVERLAY-unset}") overlay=$(one "\${STORY_TEST_OVERLAY-unset}")"
echo "stub test sees: pkg=$(cat package.json 2>/dev/null | tr -d '\\n ') lock=$(cat pnpm-lock.yaml 2>/dev/null | tr -d '\\n ') old=$(test -f packages/old/package.json && echo present || echo absent) new=$(test -f packages/new/package.json && echo present || echo absent)"
sha=$(git rev-parse HEAD)
earlier=0
if [ -n "\${STUB_CALLS:-}" ]; then earlier=$(grep -c "^$sha$" "$STUB_CALLS" 2>/dev/null); echo "$sha" >> "$STUB_CALLS"; fi
[ -n "\${STORY_TEST_REQUIRED+x}" ] || { echo "stub: no selection"; exit 2; }
red=0
for s in $(printf '%s' "$STORY_TEST_REQUIRED" | tr ',' ' '); do
  case "$s" in
    node) if ls ./*.test.mjs >/dev/null 2>&1 && [ ! -f impl.txt ]; then red=1; fi ;;
    cargo)
      if ls crates/*/tests/*.rs >/dev/null 2>&1 && [ ! -f impl.txt ]; then red=1; fi
      if [ -n "\${STUB_FLAKE:-}" ] && [ -f impl.txt ] && [ "$earlier" = 0 ]; then
        echo "test supervisor::tests::a_child_that_has_exited_beats_a_ready_future ... FAILED"
        echo "test result: FAILED. 41 passed; 1 failed"
        red=1
      fi ;;
  esac
done
exit "$red"
`;

// A started phase with the selecting stub as test_command and no setup: the base commit, base.sha, nothing else.
function selFixture({ setup = '' } = {}) {
  const d = fixture();
  const cfg = join(d, '.specify/extensions/story/story-config.yml');
  writeFileSync(cfg, readFileSync(cfg, 'utf8')
    .replace(/^test_command:.*$/m, 'test_command: "bash stub-sel.sh"')
    .replace(/^setup_command:.*$/m, `setup_command: ${setup || '""'}`));
  writeFileSync(join(d, 'stub-sel.sh'), SEL_STUB);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'selecting stub test command');
  const base = git(d, 'rev-parse', 'HEAD').trim();
  mkdirSync(phaseDir(d), { recursive: true });
  writeFileSync(join(phaseDir(d), 'base.sha'), `${base}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: phase 1 base');
  return { d, base };
}
const requiredIn = (text) => {
  const m = /^stub required=(\S*)/m.exec(text);
  return m ? m[1].split(',').filter(Boolean).sort() : null;
};

test('tdd-check computes one selection (base..HEAD) and every worktree of the check runs with it', () => {
  const { d } = selFixture();
  commitFiles(d, { 'a.test.mjs': NODE_TEST }, 'test: red');
  red(d);
  commitFiles(d, { 'impl.txt': 'done\n', 'crates/k/src/lib.rs': 'pub fn k() {}\n' }, 'feat: green');
  run(d, ['1']);
  const logs = ['check-red-phase.log', 'check-final-tests-on-base.log', 'check-head.log'];
  for (const log of logs) assert.deepEqual(requiredIn(logOf(d, log)), ['cargo', 'node'], `${log}: ${logOf(d, log)}`);
  assert.equal(report(d).status, 'pass', JSON.stringify(report(d)));
});

test('red.sh selects from base.sha to the red commit, not to a later HEAD (US3-5)', () => {
  const { d } = selFixture();
  commitFiles(d, { 'a.test.mjs': NODE_TEST }, 'test: red');
  const out = json(lastLine(red(d).stdout));
  assert.equal(out.recorded, true, JSON.stringify(out));
  assert.deepEqual(requiredIn(logOf(d, 'red-phase.log')), ['node'], logOf(d, 'red-phase.log'));
});

test("a red commit whose red test is outside tdd-check's selection fails the check: it is re-run and not red there (US3-5)", () => {
  const { d } = selFixture();
  const sha = commitFiles(d, { 'crates/k/tests/t.rs': RUST_TEST }, 'test: red (cargo)');
  const out = json(lastLine(red(d).stdout));
  assert.equal(out.recorded, true, `${JSON.stringify(out)} ${logOf(d, 'red-phase.log')}`);
  assert.deepEqual(requiredIn(logOf(d, 'red-phase.log')), ['cargo']);
  commitFiles(d, { 'a.test.mjs': NODE_TEST }, 'test: replace the cargo test', ['crates/k/tests/t.rs']);
  commitFiles(d, { 'impl.txt': 'done\n' }, 'feat: green');
  run(d, ['1']);
  const rep = report(d);
  assert.equal(rep.status, 'fail', JSON.stringify(rep));
  assert.deepEqual(requiredIn(logOf(d, 'check-red-phase.log')), ['node'], logOf(d, 'check-red-phase.log'));
  assert.ok(rep.problems.includes(`red commit phase (${sha}): tests pass, so they were not red`), JSON.stringify(rep.problems));
});

test('#62 (FR-010, US4): a cargo test that fails once at HEAD is status fail, head_exit 1, named in check-head.log, with one run per worktree', () => {
  const { d } = selFixture();
  const sha = commitFiles(d, { 'crates/k/tests/t.rs': RUST_TEST }, 'test: red (cargo)');
  writeFileSync(join(phaseDir(d), 'red-commits'), `phase ${sha}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: red commit');
  const head = commitFiles(d, { 'impl.txt': 'done\n', 'crates/k/src/lib.rs': 'pub fn k() {}\n' }, 'feat: green');
  const calls = join(mkdtempSync(join(tmpdir(), 'stub-calls-')), 'calls');
  temps.push(dirname(calls));
  writeFileSync(calls, '');
  run(d, ['1'], { STUB_CALLS: calls, STUB_FLAKE: '1' });
  const rep = report(d);
  assert.equal(rep.status, 'fail', JSON.stringify(rep));
  assert.equal(rep.head_exit, 1, JSON.stringify(rep));
  assert.equal(rep.red_commits?.[0]?.exit_code, 1, JSON.stringify(rep));
  assert.match(logOf(d, 'check-head.log'), /supervisor::tests::a_child_that_has_exited_beats_a_ready_future \.\.\. FAILED/);
  const runs = readFileSync(calls, 'utf8').split('\n').filter(Boolean);
  assert.equal(runs.length, 3, `one run each for the red commit, the base and HEAD: ${runs.join(' ')}`);
  assert.equal(new Set(runs).size, 3, 'a worktree ran twice');
  assert.equal(runs.filter((r) => r === head).length, 1, 'HEAD was re-run');
});

// D3: the base run installs with HEAD's manifests and lockfile and tests with the base commit's. A stub pnpm on PATH
// stands in for the install (story-setup.sh with the main checkout's version), printing the manifests it sees.
const PNPM_STUB = `#!/usr/bin/env bash
case "$1" in
  --version) echo 11.18.0; exit 0 ;;
  install) echo "stub pnpm install sees: pkg=$(cat package.json | tr -d '\\n ') lock=$(cat pnpm-lock.yaml | tr -d '\\n ') old=$(test -f packages/old/package.json && echo present || echo absent) new=$(test -f packages/new/package.json && echo present || echo absent)"; exit 0 ;;
esac
for a in "$@"; do [ "$a" = run ] && { echo "$0"; exit 0; }; done
exit 0
`;

test('D3: base runs set up with HEAD\'s lockfile and manifests (a deleted workspace package.json too) and test with the base commit\'s', () => {
  const { d } = selFixture({ setup: 'bash "${STORY_TOOLING:-tooling/speckit/bin}/story-setup.sh"' });
  const binDir = mkdtempSync(join(tmpdir(), 'stub-pnpm-'));
  temps.push(binDir);
  writeFileSync(join(binDir, 'pnpm'), PNPM_STUB);
  execFileSync('chmod', ['+x', join(binDir, 'pnpm')]);
  const env = { PATH: `${binDir}:${process.env.PATH}` };
  commitFiles(d, {
    'package.json': '{"name":"fx","private":true,"version":"0.0.1-base"}\n',
    'pnpm-lock.yaml': 'lock-base\n',
    'packages/old/package.json': '{"name":"old"}\n',
  }, 'chore: workspace before the phase');
  // The phase base moves to this commit: the manifests above are the code from before the phase.
  writeFileSync(join(phaseDir(d), 'base.sha'), `${git(d, 'rev-parse', 'HEAD').trim()}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: phase 1 base');
  commitFiles(d, {
    'package.json': '{"name":"fx","private":true,"version":"0.0.2-head"}\n',
    'pnpm-lock.yaml': 'lock-head\n',
    'packages/new/package.json': '{"name":"new"}\n',
  }, 'chore: dependencies', ['packages/old/package.json']);
  commitFiles(d, { 'a.test.mjs': NODE_TEST }, 'test: red');
  const rec = json(lastLine(red(d, env).stdout));
  assert.equal(rec.recorded, true, JSON.stringify(rec));
  commitFiles(d, { 'impl.txt': 'done\n' }, 'feat: green');
  run(d, ['1'], env);
  const base = logOf(d, 'check-final-tests-on-base.log');
  assert.match(base, /stub pnpm install sees: pkg=\{"name":"fx","private":true,"version":"0\.0\.2-head"\} lock=lock-head old=absent new=present/, base);
  assert.match(base, /stub test sees: pkg=\{"name":"fx","private":true,"version":"0\.0\.1-base"\} lock=lock-base old=present new=absent/, base);
  assert.match(base, /^stub required=\S* uncovered=\S* setup_overlay=.*packages\/new\/package\.json/m, base);
  const head = logOf(d, 'check-head.log');
  assert.match(head, /stub pnpm install sees: .*version":"0\.0\.2-head".* old=absent new=present/, head);
  assert.match(head, /stub test sees: .*version":"0\.0\.2-head".* old=absent new=present/, head);
  assert.equal(report(d).status, 'pass', JSON.stringify(report(d)));
});

// ---- the flow passes the selection's uncovered files and an empty selection on to the real runner (US3-4, US3-6;
// phase 3 review R1-01) ----
// The fixture's test_command is the real story-test.sh (no setup), and its base commit tracks a passing node test
// (keep.test.mjs). An uncovered file and an empty selection stop the runner before any suite, so no suite runs here.
// Were the flow to drop STORY_TEST_UNCOVERED, the uncovered file would go unnamed; were it to leave
// STORY_TEST_REQUIRED unset for an empty selection, the runner would make a hand run and pass on keep.test.mjs.
function realFixture() {
  const d = fixture();
  const cfg = join(d, '.specify/extensions/story/story-config.yml');
  writeFileSync(cfg, readFileSync(cfg, 'utf8').replace(/^setup_command:.*$/m, 'setup_command: ""'));
  writeFileSync(join(d, 'keep.test.mjs'), NODE_TEST);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'real runner, a passing node test');
  const base = git(d, 'rev-parse', 'HEAD').trim();
  mkdirSync(phaseDir(d), { recursive: true });
  writeFileSync(join(phaseDir(d), 'base.sha'), `${base}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: phase 1 base');
  return { d, base };
}
const UNCOVERED = 'apps/storybook/tests/a.spec.ts';
const namesUncovered = (text) => assert.match(text, /^story-test: uncovered test file: apps\/storybook\/tests\/a\.spec\.ts /m, text);
const emptySelection = (text) => assert.match(text, /^story-test: unusable: empty selection/m, text);
const noSuiteRan = (text) => {
  assert.doesNotMatch(text, /^story-test: hand run:/m, text);
  assert.doesNotMatch(text, /^story-test: run set:/m, text);
};

test('red.sh: a red commit that adds an uncovered test file gives the runner STORY_TEST_UNCOVERED naming it, exit 2, not recorded (US3-4)', () => {
  const { d } = realFixture();
  commitFiles(d, { [UNCOVERED]: "test('a', () => {});\n" }, 'test: red (uncovered)');
  const out = json(lastLine(red(d).stdout));
  assert.equal(out.exit_code, 2, JSON.stringify(out));
  assert.equal(out.recorded, false, JSON.stringify(out));
  assert.equal(existsSync(join(phaseDir(d), 'red-commits')), false, 'red-commits was written');
  const log = logOf(d, 'red-phase.log');
  namesUncovered(log);
  noSuiteRan(log);
});

test('tdd-check: a phase that adds an uncovered test file gives every run STORY_TEST_UNCOVERED naming it, and fails with head_exit 2 (US3-4)', () => {
  const { d } = realFixture();
  const sha = commitFiles(d, { [UNCOVERED]: "test('a', () => {});\n" }, 'test: red (uncovered)');
  writeFileSync(join(phaseDir(d), 'red-commits'), `phase ${sha}\n`);
  commitFiles(d, { 'impl.txt': 'done\n' }, 'feat: green');
  run(d, ['1']);
  const rep = report(d);
  assert.equal(rep.status, 'fail', JSON.stringify(rep));
  assert.equal(rep.head_exit, 2, JSON.stringify(rep));
  assert.equal(rep.red_commits?.[0]?.exit_code, 2, JSON.stringify(rep));
  assert.equal(rep.final_tests_on_base_exit, 2, JSON.stringify(rep));
  for (const name of ['check-red-phase.log', 'check-final-tests-on-base.log', 'check-head.log']) {
    namesUncovered(logOf(d, name));
    noSuiteRan(logOf(d, name));
  }
});

for (const [name, caller] of [['', {}], [" with the caller's STORY_TEST_SUITES=node", { STORY_TEST_SUITES: 'node' }]]) {
  test(`red.sh: a docs-only commit gives the runner an empty selection${name}: exit 2, no hand run, not recorded (US3-6)`, () => {
    const { d } = realFixture();
    commitFiles(d, { 'docs/x.md': '# x\n' }, 'docs: only');
    const out = json(lastLine(red(d, caller).stdout));
    assert.equal(out.exit_code, 2, JSON.stringify(out));
    assert.equal(out.recorded, false, JSON.stringify(out));
    const log = logOf(d, 'red-phase.log');
    emptySelection(log);
    noSuiteRan(log);
  });
}

test("tdd-check: a docs-only phase gives every run an empty selection, also with the caller's STORY_TEST_SUITES: head_exit 2, no hand run (US3-6)", () => {
  const { d } = realFixture();
  const sha = commitFiles(d, { 'docs/x.md': '# x\n' }, 'docs: only');
  writeFileSync(join(phaseDir(d), 'red-commits'), `phase ${sha}\n`);
  commitFiles(d, { 'docs/y.md': '# y\n' }, 'docs: more');
  run(d, ['1'], { STORY_TEST_SUITES: 'node' });
  const rep = report(d);
  assert.equal(rep.status, 'fail', JSON.stringify(rep));
  assert.equal(rep.head_exit, 2, JSON.stringify(rep));
  assert.equal(rep.red_commits?.[0]?.exit_code, 2, JSON.stringify(rep));
  for (const name of ['check-red-phase.log', 'check-head.log']) {
    emptySelection(logOf(d, name));
    noSuiteRan(logOf(d, name));
  }
});

// ---- a selection that fails is unavailable, never a run without a selection (phase 3 design note 3, review R1-02) ----
const NO_SUCH_BASE = 'f'.repeat(40);

test('red.sh: an unresolvable base.sha makes the selection fail: status unavailable, exit 2, nothing recorded, no run', () => {
  const { d } = phaseFixture({ green: false });
  writeFileSync(join(phaseDir(d), 'base.sha'), `${NO_SUCH_BASE}\n`);
  const r = red(d);
  const out = json(lastLine(r.stdout));
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.equal(out.status, 'unavailable', r.stdout + r.stderr);
  assert.match(out.reason ?? '', /selection/, r.stdout);
  assert.equal(existsSync(join(phaseDir(d), 'red-commits')), false, 'red-commits was written');
  assert.equal(existsSync(join(phaseDir(d), 'red-phase.log')), false, 'the tests ran');
});

test('tdd-check: an unresolvable base.sha makes the selection fail: status unavailable naming the selection, no run', () => {
  const { d, red: sha } = phaseFixture();
  writeFileSync(join(phaseDir(d), 'base.sha'), `${NO_SUCH_BASE}\n`);
  writeFileSync(join(phaseDir(d), 'red-commits'), `phase ${sha}\n`);
  const r = run(d, ['1']);
  assert.equal(r.status, 0, r.stderr);
  const rep = report(d);
  assert.equal(rep.status, 'unavailable', JSON.stringify(rep));
  assert.ok((rep.problems ?? []).some((p) => /selection/.test(p)), JSON.stringify(rep.problems));
  assert.equal(existsSync(join(phaseDir(d), 'check-head.log')), false, 'the tests ran');
  assert.equal(run(d, ['1', '--strict']).status, 1, '--strict exits 1 on unavailable');
});
