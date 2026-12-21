// tdd-check.sh and red.sh in fixture repositories with a stub test_command.
// - Exit-code contract of tdd-check.sh (review N4 on PR #47). The workflow and units.sh read the status from
//   tdd-check.json, so the default exit is 0 whatever the status; `--strict` is for a caller that reads the exit code
//   alone, and exits 1 on "fail" or "unavailable".
// - The judge is the committed tooling (FR-017, plan D1): uncommitted tooling makes both scripts "unavailable", and
//   both record the tooling tree id. The caller's selection, test-file filter and Node preload never reach a worktree
//   run (FR-009). Every child environment comes from lib/story-env.mjs (D1).
// Run: node --test tooling/speckit/test/tdd-check.test.mjs
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, appendFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { storyEnv } from './lib/story-env.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const temps = [];
after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', env: storyEnv({ GIT_CONFIG_NOSYSTEM: '1' }) });
}

// A repo with the installed story extension and an op whose phase 1 was never started (no base.sha): status "fail".
function fixture() {
  const d = mkdtempSync(join(tmpdir(), 'tdd-check-'));
  temps.push(d);
  git(d, 'init', '-q', '-b', 'main');
  git(d, 'config', 'user.name', 'T');
  git(d, 'config', 'user.email', 't@example.invalid');
  git(d, 'config', 'commit.gpgsign', 'false');
  for (const p of ['.specify/scripts', '.specify/extensions/story', 'tooling/speckit/bin']) cpSync(join(root, p), join(d, p), { recursive: true });
  mkdirSync(join(d, 'ops/001-a'), { recursive: true });
  writeFileSync(join(d, '.specify/feature.json'), '{"feature_directory": "ops/001-a"}\n');
  writeFileSync(join(d, 'ops/001-a/tasks.md'), '# Tasks\n');
  writeFileSync(join(d, 'ops/001-a/plan.md'), '# Plan\n');
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'base');
  return d;
}

// The stub test command: it prints what reached it from the caller, then passes once impl.txt exists, and fails
// (an assertion red, exit 1) while a test file exists without it.
const STUB = `#!/usr/bin/env bash
echo "stub only=\${STORY_TEST_ONLY-unset} files=\${STORY_TEST_NODE_FILES-unset} options=\${NODE_OPTIONS-unset} tooling=\${STORY_TOOLING:+set}"
if [ -f impl.txt ]; then exit 0; fi
if ls ./*.test.mjs >/dev/null 2>&1; then exit 1; fi
exit 0
`;

// A started phase: the stub test command in the installed config, base.sha at the base commit, a tests-only red
// commit (a.test.mjs) and, with `green`, the implementation commit (impl.txt) on top.
function phaseFixture({ green = true } = {}) {
  const d = fixture();
  const cfg = join(d, '.specify/extensions/story/story-config.yml');
  const text = readFileSync(cfg, 'utf8')
    .replace(/^test_command:.*$/m, 'test_command: "bash stub-test.sh"')
    .replace(/^setup_command:.*$/m, 'setup_command: ""');
  writeFileSync(cfg, text);
  writeFileSync(join(d, 'stub-test.sh'), STUB);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'stub test command');
  const base = git(d, 'rev-parse', 'HEAD').trim();
  mkdirSync(join(d, 'ops/001-a/reviews/phase-1'), { recursive: true });
  writeFileSync(join(d, 'ops/001-a/reviews/phase-1/base.sha'), `${base}\n`);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', 'docs: phase 1 base');
  writeFileSync(join(d, 'a.test.mjs'), "import { test } from 'node:test';\ntest('a', () => {});\n");
  git(d, 'add', 'a.test.mjs');
  git(d, 'commit', '-q', '-m', 'test: red');
  const red = git(d, 'rev-parse', 'HEAD').trim();
  if (green) {
    writeFileSync(join(d, 'impl.txt'), 'done\n');
    git(d, 'add', 'impl.txt');
    git(d, 'commit', '-q', '-m', 'feat: green');
  }
  return { d, base, red, tree: git(d, 'rev-parse', 'HEAD:tooling/speckit/bin').trim() };
}

const run = (d, args, env = {}) => spawnSync('bash', ['.specify/extensions/story/scripts/tdd-check.sh', ...args], { cwd: d, encoding: 'utf8', env: storyEnv(env) });
const red = (d, env = {}) => spawnSync('bash', ['.specify/extensions/story/scripts/red.sh', '1', 'phase'], { cwd: d, encoding: 'utf8', env: storyEnv(env) });
const phaseDir = (d) => join(d, 'ops/001-a/reviews/phase-1');
const json = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return { unparsed: text };
  }
};
const report = (d) => json(readFileSync(join(phaseDir(d), 'tdd-check.json'), 'utf8'));
const status = (d) => report(d).status;
const lastLine = (text) => text.trim().split('\n').pop() ?? '';

test('by default a failing check exits 0 and records status fail', () => {
  const d = fixture();
  const r = run(d, ['1']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(status(d), 'fail');
});

test('--strict exits 1 on a failing check and still records it', () => {
  const d = fixture();
  const r = run(d, ['1', '--strict']);
  assert.equal(r.status, 1, r.stderr);
  assert.equal(status(d), 'fail');
  assert.match(r.stdout, /"status":"fail"/);
});

// ---- FR-017: committed tooling only (D1) ----
const dirtyCases = {
  'a modified tracked file under tooling/speckit': (d) => {
    appendFileSync(join(d, 'tooling/speckit/bin/story-test.sh'), '# local edit\n');
    return 'tooling/speckit/bin/story-test.sh';
  },
  'a staged new file under tooling/speckit': (d) => {
    writeFileSync(join(d, 'tooling/speckit/bin/extra.sh'), 'exit 0\n');
    git(d, 'add', 'tooling/speckit/bin/extra.sh');
    return 'tooling/speckit/bin/extra.sh';
  },
  'an untracked file under .specify/extensions/story': (d) => {
    writeFileSync(join(d, '.specify/extensions/story/scripts/extra.sh'), 'exit 0\n');
    return '.specify/extensions/story/scripts/extra.sh';
  },
};

for (const [name, dirty] of Object.entries(dirtyCases)) {
  test(`tdd-check.sh reports unavailable with ${name}, naming the path`, () => {
    const { d } = phaseFixture();
    const path = dirty(d);
    const r = run(d, ['1']);
    assert.equal(r.status, 0, r.stderr);
    const rep = report(d);
    assert.equal(rep.status, 'unavailable', JSON.stringify(rep));
    assert.ok((rep.problems ?? []).some((p) => p.includes(path)), `problems name ${path}: ${JSON.stringify(rep.problems)}`);
  });

  test(`red.sh reports unavailable with ${name} and records nothing`, () => {
    const { d } = phaseFixture({ green: false });
    dirty(d);
    const r = red(d);
    assert.equal(json(lastLine(r.stdout)).status, 'unavailable', r.stdout + r.stderr);
    assert.equal(existsSync(join(phaseDir(d), 'red-commits')), false, 'red-commits was written');
  });
}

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

// ---- nested runs (PLAN-CORRECTNESS-1-003) ----
test("the runner's own tests pass with STORY_TEST_REQUIRED, STORY_TEST_UNCOVERED and STORY_TOOLING set in the parent", () => {
  const r = spawnSync(process.execPath, ['--test', join(root, 'tooling/speckit/test/story-test-exit.test.mjs')], {
    cwd: root,
    encoding: 'utf8',
    env: storyEnv({
      STORY_TEST_REQUIRED: 'cargo',
      STORY_TEST_UNCOVERED: 'packages/x/a.test.ts',
      STORY_TOOLING: join(tmpdir(), 'story-no-such-tooling'),
    }),
  });
  const summary = r.stdout.split('\n').filter((l) => /^# (pass|fail|tests)/.test(l)).join(' ');
  assert.equal(r.status, 0, `story-test-exit.test.mjs under a parent flow environment: ${summary}`);
});
