// tdd-check.sh and red.sh in fixture repositories with a stub test_command.
// - Exit-code contract of tdd-check.sh (review N4 on PR #47). The workflow and units.sh read the status from
//   tdd-check.json, so the default exit is 0 whatever the status; `--strict` is for a caller that reads the exit code
//   alone, and exits 1 on "fail" or "unavailable".
// - The judge is the committed tooling (FR-017, plan D1): uncommitted tooling makes both scripts "unavailable", and
//   both record the tooling tree id. The caller's selection, test-file filter and Node preload never reach a worktree
//   run (FR-009). Every child environment comes from lib/story-env.mjs (D1).
// Split (specs/028-hygiene-leg-cpu, plan D9): the selection tests are in tdd-check-selection.test.mjs and the
// counted-exit tests (plan D12, D14) in tdd-check-counted-exit.test.mjs; the shared fixtures are in
// lib/tdd-check-fixtures.mjs.
// Run: node --test tooling/speckit/test/tdd-check.test.mjs
import assert from 'node:assert/strict';
import { appendFileSync, existsSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { storyEnv } from './lib/story-env.mjs';
import { git, json, lastLine, phaseDir, phaseFixture, fixture, red, report, root, run, status, temps } from './lib/tdd-check-fixtures.mjs';

after(() => temps.forEach((d) => rmSync(d, { recursive: true, force: true })));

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
