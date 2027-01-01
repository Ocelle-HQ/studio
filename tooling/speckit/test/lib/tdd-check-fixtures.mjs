// Shared fixtures of the tdd-check.sh and red.sh tests (tdd-check.test.mjs, tdd-check-selection.test.mjs and
// tdd-check-counted-exit.test.mjs), moved here unchanged from tdd-check.test.mjs when it was split
// (specs/028-hygiene-leg-cpu, plan D9). Each test file removes the temporary directories in `temps` after its run.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { storyEnv } from './story-env.mjs';

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
export const temps = [];

export function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', env: storyEnv({ GIT_CONFIG_NOSYSTEM: '1' }) }); // NOSONAR S4036: PATH trusted as for node; test-only
}

// A repo with the installed story extension and an op whose phase 1 was never started (no base.sha): status "fail".
export function fixture() {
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
export const STUB = `#!/usr/bin/env bash
echo "stub only=\${STORY_TEST_ONLY-unset} files=\${STORY_TEST_NODE_FILES-unset} options=\${NODE_OPTIONS-unset} tooling=\${STORY_TOOLING:+set}"
if [ -f impl.txt ]; then exit 0; fi
if ls ./*.test.mjs >/dev/null 2>&1; then exit 1; fi
exit 0
`;

// A started phase: the stub test command in the installed config, base.sha at the base commit, a tests-only red
// commit (a.test.mjs) and, with `green`, the implementation commit (impl.txt) on top.
export function phaseFixture({ green = true } = {}) {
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

export const run = (d, args, env = {}) => spawnSync('bash', ['.specify/extensions/story/scripts/tdd-check.sh', ...args], { cwd: d, encoding: 'utf8', env: storyEnv(env) }); // NOSONAR S4036: PATH trusted as for node; test-only
export const red = (d, env = {}) => spawnSync('bash', ['.specify/extensions/story/scripts/red.sh', '1', 'phase'], { cwd: d, encoding: 'utf8', env: storyEnv(env) }); // NOSONAR S4036: PATH trusted as for node; test-only
export const phaseDir = (d) => join(d, 'ops/001-a/reviews/phase-1');
export const json = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return { unparsed: text };
  }
};
export const report = (d) => json(readFileSync(join(phaseDir(d), 'tdd-check.json'), 'utf8'));
export const status = (d) => report(d).status;
export const lastLine = (text) => text.trim().split('\n').pop() ?? '';

export const commitFiles = (d, files, message, remove = []) => {
  for (const [p, text] of Object.entries(files)) {
    mkdirSync(dirname(join(d, p)), { recursive: true });
    writeFileSync(join(d, p), text);
  }
  for (const p of remove) git(d, 'rm', '-q', p);
  git(d, 'add', '-A');
  git(d, 'commit', '-q', '-m', message);
  return git(d, 'rev-parse', 'HEAD').trim();
};
export const NODE_TEST = "import { test } from 'node:test';\ntest('a', () => {});\n";
export const RUST_TEST = '#[test]\nfn a() {}\n';
export const logOf = (d, name) => (existsSync(join(phaseDir(d), name)) ? readFileSync(join(phaseDir(d), name), 'utf8') : '');
