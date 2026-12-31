// #63 reproduction (FR-011, SC-002, plan D9): in a detached worktree of this repository's HEAD, made at the place
// story_run_tests_at makes it (D2: on the main checkout's filesystem, no node_modules ancestor), the configured
// setup_command installs the Node dependencies offline, and the configured test_command runs the two hygiene tests
// that #63 judged without `yaml`: both run and pass, nothing is skipped, and the gate self-tests do not run (specs/032
// T022: STORY_TEST_NODE_FILES never runs the node suite's gates tool, and the runner logs it). Needs the warm pnpm store and cargo cache,
// so it is in test:story-flow (D13); without them it fails, it never skips.
// Run: node --test tooling/speckit/test/story-test-worktree.test.mjs
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { storyEnv } from './lib/story-env.mjs';

// The runner must never run this file inside its own reproduction: STORY_TEST_NODE_FILES limits the nested run to
// the two hygiene files. A runner that ignores the filter would recurse; this marker turns that into a failure.
const NESTED = 'STORY_REPRO_NESTED';
const HYGIENE = ['scripts/hygiene/cargo-pins.test.mjs', 'scripts/hygiene/rust-toolchain.test.mjs'];

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', env: storyEnv() });
let wt = null;
after(() => {
  if (!wt) return;
  spawnSync('git', ['worktree', 'remove', '--force', wt], { cwd: root, env: storyEnv() });
  rmSync(wt, { recursive: true, force: true });
});

// D2's location rule: the system temp directory when it is on the main checkout's device, otherwise a hidden
// sibling of the main checkout; never below a node_modules.
function worktreeDir() {
  const main = dirname(git(root, 'rev-parse', '--path-format=absolute', '--git-common-dir').trim());
  const sameDevice = statSync(tmpdir()).dev === statSync(main).dev;
  return sameDevice ? mkdtempSync(join(tmpdir(), 'story-wt-')) : mkdtempSync(join(dirname(main), '.story-wt.'));
}

function ancestorsWithNodeModules(dir) {
  const out = [];
  for (let d = dirname(dir); ; d = dirname(d)) {
    if (existsSync(join(d, 'node_modules'))) out.push(d);
    if (dirname(d) === d) return out;
  }
}

const configValue = (key) => {
  const text = readFileSync(join(root, '.specify/extensions/story/story-config.yml'), 'utf8');
  const v = (new RegExp(`^${key}:[ \\t]*(.*)$`, 'm').exec(text)?.[1] ?? '').trim();
  return v.length >= 2 && v.startsWith('"') && v.endsWith('"') ? v.slice(1, -1) : v;
};

// Output quoted in an assertion message is defanged, so a failure here is never read as a missing package or a
// module error of this file by the runner that runs it.
const quote = (text) => text.replace(/Cannot find|ERR_MODULE_NOT_FOUND|MODULE_NOT_FOUND|SyntaxError|SKIPPED/g, (m) => `<${m}>`).slice(-4000);

test('the two #63 hygiene files run and pass in a fresh worktree after setup, and nothing is skipped', () => {
  assert.equal(process.env[NESTED], undefined, 'the runner ran this reproduction inside itself: STORY_TEST_NODE_FILES was not honoured');
  wt = worktreeDir();
  assert.deepEqual(ancestorsWithNodeModules(wt), [], 'the worktree location has a node_modules ancestor');
  git(root, 'worktree', 'add', '--quiet', '--detach', wt, 'HEAD');
  const pnpmVersion = execFileSync('pnpm', ['--version'], { cwd: root, encoding: 'utf8', env: storyEnv() }).trim();

  const setup = spawnSync('bash', ['-c', configValue('setup_command')], {
    cwd: wt, encoding: 'utf8', env: storyEnv({ STORY_PNPM_VERSION: pnpmVersion }),
  });
  assert.equal(setup.status, 0, `setup_command failed: ${quote(setup.stdout + setup.stderr)}`);
  assert.ok(existsSync(join(wt, 'node_modules/yaml/package.json')), 'setup did not install yaml into the worktree');

  const tests = spawnSync('bash', ['-c', configValue('test_command')], {
    cwd: wt,
    encoding: 'utf8',
    env: storyEnv({ STORY_TEST_ONLY: 'node', STORY_TEST_NODE_FILES: HYGIENE.join(' '), [NESTED]: '1' }),
  });
  const out = tests.stdout + tests.stderr;
  assert.doesNotMatch(out, /SKIPPED/, quote(out));
  assert.match(out, /story-test: node: ran 2 of 2 files/, quote(out));
  for (const f of HYGIENE) assert.match(out, new RegExp(`story-test: node: ${f.replace(/[.]/g, '\\.')} exit 0`), quote(out));
  // specs/032 plan D2, D11 (T022): this tree has gates/vitest.config.ts, yet STORY_TEST_NODE_FILES runs only the files
  // it names, never the gates tool, and says so.
  assert.ok(existsSync(join(wt, 'gates/vitest.config.ts')), 'the worktree has no gates/vitest.config.ts');
  assert.ok(out.split('\n').includes('story-test: gate self-tests not run (STORY_TEST_NODE_FILES)'), quote(out));
  assert.doesNotMatch(out, /story-test: node: gates:/, quote(out));
  assert.equal(tests.status, 0, quote(out));
});
